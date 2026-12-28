// Needs a MongoDB to talk to: MONGODB_TEST_URI=mongodb://127.0.0.1:27017/salesnipe_test npm test
const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');

const uri = process.env.MONGODB_TEST_URI;
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
process.env.EMAIL_HOST = '';

describe('API, ingest and alerts', { skip: !uri && 'MONGODB_TEST_URI is not set' }, () => {
  const mongoose = require('mongoose');
  const { createApp } = require('../src/backend/app');
  const { saveOffer, rematch } = require('../src/backend/services/ingest');
  const { checkAlerts } = require('../src/backend/services/alerts');
  const Offer = require('../src/backend/models/Offer');
  const Product = require('../src/backend/models/Product');
  let server, base, token, productId;

  const listing = (store, id, price, extra = {}) => ({
    store, storeProductId: id, price, mrp: 4990, inStock: true, image: '',
    title: 'boAt Airdopes 311 Pro Truly Wireless', url: `https://example.com/${id}`, ...extra,
  });
  const call = async (path, { method = 'GET', body, auth = token } = {}) => {
    const res = await fetch(`${base}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', ...(auth && { Authorization: `Bearer ${auth}` }) },
      body: body && JSON.stringify(body),
    });
    return { status: res.status, body: await res.json() };
  };

  before(async () => {
    await mongoose.connect(uri);
    await mongoose.connection.db.dropDatabase();
    await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
    server = createApp().listen(0);
    base = `http://127.0.0.1:${server.address().port}/api`;
  });
  after(async () => {
    server.close();
    await mongoose.disconnect();
  });

  test('two stores become one product with the cheaper one first', async () => {
    await saveOffer(listing('flipkart', 'F1', 1099));
    await saveOffer(listing('vijaysales', 'V1', 999));
    const { body } = await call('/products?q=311+pro');
    assert.equal(body.total, 1);
    assert.equal(body.items[0].lowestStore, 'vijaysales');
    assert.equal(body.items[0].saving, 100);
    productId = body.items[0].id;
  });

  test('a very wide price gap is flagged, not sold as a saving', async () => {
    const title = 'boAt Airdopes 999 Truly Wireless';
    await saveOffer(listing('flipkart', 'W1', 26900, { title }));
    await saveOffer(listing('vijaysales', 'W2', 12900, { title }));
    const [item] = (await call('/products?q=999')).body.items;
    assert.equal(item.suspect, true);
    assert.equal(item.saving, 0);
    await Offer.deleteMany({ storeProductId: /^W/ });
    await Product.deleteOne({ key: 'boat airdopes 999' });
  });

  test('rematch moves stored listings and drops what no longer qualifies', async () => {
    await saveOffer(listing('flipkart', 'R1', 999, { title: 'boAt Airdopes 888 Truly Wireless' }));
    const offer = await Offer.findOne({ storeProductId: 'R1' });
    offer.title = 'boAt Airdopes 889 Truly Wireless';
    await offer.save();
    assert.equal((await rematch()).moved, 1);
    assert.equal(await Product.countDocuments({ key: 'boat airdopes 888' }), 0);
    offer.title = 'boAt Buds Max Over-Ear';
    await Offer.updateOne({ storeProductId: 'R1' }, { title: offer.title });
    assert.equal((await rematch()).removed, 1);
    assert.equal(await Product.countDocuments({ key: 'boat airdopes 889' }), 0);
  });

  test('long names and a double submit get an answer, not a crash', async () => {
    const register = (body) => call('/auth/register', { method: 'POST', body: { name: 'B', password: 'password123', ...body } });
    assert.equal((await register({ email: 'long@example.com', name: 'n'.repeat(81) })).status, 400);
    const both = await Promise.all([1, 2].map(() => register({ email: 'twice@example.com' })));
    assert.deepEqual(both.map((r) => r.status).sort(), [201, 400]);
  });

  test('a fetch is due only when none was recorded lately', async () => {
    const { isDue } = require('../src/backend/services/refresh');
    const FetchRun = require('../src/backend/models/FetchRun');
    await FetchRun.deleteMany({});
    assert.equal(await isDue(), true);
    await FetchRun.create({ store: 'flipkart', query: 'x', ok: true, count: 0 });
    assert.equal(await isDue(), false);
    assert.equal(await isDue(1000, Date.now() + 5000), true);
  });

  test('history records the first price and every change, large ones too', async () => {
    await saveOffer(listing('flipkart', 'F1', 1099));
    await saveOffer(listing('flipkart', 'F1', 399));
    const offer = await Offer.findOne({ storeProductId: 'F1' });
    assert.deepEqual(offer.history.map((h) => h.price), [1099, 399]);
  });

  test('a second listing never takes over another listing', async () => {
    await saveOffer(listing('flipkart', 'F2', 40, { title: 'boAt Airdopes 141 Truly Wireless' }));
    assert.equal((await Offer.findOne({ storeProductId: 'F1' })).price, 399);
    assert.equal(await Product.countDocuments(), 2);
  });

  test('search text is not treated as a pattern', async () => {
    const { status, body } = await call('/products?q=(a%2B)%2B%24');
    assert.equal(status, 200);
    assert.equal(body.total, 0);
  });

  test('accounts: register, and one message for both login failures', async () => {
    const made = await call('/auth/register', { method: 'POST', body: { name: 'A', email: 'a@example.com', password: 'password123' } });
    assert.equal(made.status, 201);
    token = made.body.token;
    const wrong = await call('/auth/login', { method: 'POST', body: { email: 'a@example.com', password: 'nope-nope' } });
    const unknown = await call('/auth/login', { method: 'POST', body: { email: 'b@example.com', password: 'nope-nope' } });
    assert.deepEqual(wrong, unknown);
    const injected = await call('/auth/login', { method: 'POST', body: { email: { $ne: null }, password: 'password123' } });
    assert.equal(injected.status, 401);
  });

  test('watchlist and alerts can be set, replaced and deleted', async () => {
    assert.equal((await call(`/me/watchlist/${productId}`, { method: 'PUT', auth: null })).status, 401);
    await call(`/me/watchlist/${productId}`, { method: 'PUT' });
    await call(`/me/alerts/${productId}`, { method: 'PUT', body: { targetPrice: 300 } });
    let { body } = await call(`/me/alerts/${productId}`, { method: 'PUT', body: { targetPrice: 500 } });
    assert.equal(body.alerts.length, 1);
    assert.equal(body.alerts[0].targetPrice, 500);
    assert.deepEqual(body.watchlist, [productId]);
    ({ body } = await call(`/me/alerts/${productId}`, { method: 'DELETE' }));
    assert.equal(body.alerts.length, 0);
  });

  test('nobody can write a price over the API', async () => {
    const res = await call(`/products/${productId}/update-price`, { method: 'POST', body: { price: 1 } });
    assert.equal(res.status, 404);
  });

  test('a failed alert email is retried, a sent one is not repeated', async () => {
    await call(`/me/alerts/${productId}`, { method: 'PUT', body: { targetPrice: 500 } });
    const quiet = () => {};
    const down = { sendMail: async () => { throw new Error('refused'); } };
    const sentMail = [];
    const up = { sendMail: async (m) => sentMail.push(m) };
    assert.deepEqual(await checkAlerts({ transport: down, log: quiet }), { sent: 0, failed: 1 });
    assert.deepEqual(await checkAlerts({ transport: up, log: quiet }), { sent: 1, failed: 0 });
    assert.deepEqual(await checkAlerts({ transport: up, log: quiet }), { sent: 0, failed: 0 });
    assert.match(sentMail[0].subject, /₹399/);
  });

  test('a blocked store is recorded and not asked again in the same run', async () => {
    const { refresh } = require('../src/backend/services/refresh');
    const config = require('../src/backend/config');
    const FetchRun = require('../src/backend/models/FetchRun');
    config.pauseMs = 0;
    let visits = 0;
    const open = async () => ({
      html: async (url) => {
        visits += 1;
        if (url.includes('flipkart')) throw Object.assign(new Error('HTTP 403'), { name: 'BlockedError' });
        return '<html><body>changed</body></html>';
      },
      close: async () => {},
    });
    const result = await refresh({ queries: ['a', 'b'], gapFill: 0, open, log: () => {} });
    // Flipkart once (then left alone); Vijay Sales once per query.
    assert.equal(visits, 3);
    assert.equal(result.failed, 3);
    assert.equal(await FetchRun.countDocuments({ ok: false }), 3);
  });
});
