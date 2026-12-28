const stores = require('../stores');
const { openBrowser } = require('../stores/browser');
const { saveOffer } = require('./ingest');
const Offer = require('../models/Offer');
const Product = require('../models/Product');
const FetchRun = require('../models/FetchRun');
const config = require('../config');

let running = false;
const pause = () => new Promise((r) => setTimeout(r, config.pauseMs));

// Models seen on only some stores. Generic searches rank differently on each
// store, so without this step few products would ever be comparable.
async function gaps(limit) {
  if (limit <= 0) return []; // to MongoDB, a limit of 0 means no limit
  const rows = await Offer.aggregate([
    { $group: { _id: '$product', stores: { $addToSet: '$store' } } },
    { $match: { [`stores.${stores.length - 1}`]: { $exists: false } } },
  ]);
  const have = new Map(rows.map((r) => [String(r._id), r.stores]));
  const products = await Product.find({ _id: { $in: rows.map((r) => r._id) } })
    .sort({ soughtAt: 1, key: 1 }).limit(limit);
  return products.map((product) => ({
    product,
    missing: stores.filter((s) => !have.get(String(product._id)).includes(s.name)),
  }));
}

// True when no fetch, from here or from `npm run refresh`, has been recorded lately.
async function isDue(maxAgeMs = 6 * 60 * 60 * 1000, now = Date.now()) {
  return !(await FetchRun.exists({ at: { $gte: new Date(now - maxAgeMs) } }));
}

// Visits the stores and records how each visit went.
async function refresh({ queries = config.queries, gapFill = config.gapFill, open = openBrowser, log = console.log } = {}) {
  if (running) return { skipped: true };
  running = true;
  const summary = { ok: 0, failed: 0, offers: 0 };
  const blocked = new Set();
  let browser;

  async function visit(store, query) {
    if (blocked.has(store.name)) return;
    try {
      let html;
      try {
        html = await browser.html(store.searchUrl(query));
      } catch (err) {
        if (err.name === 'BlockedError') throw err;
        await pause(); // one retry, for a dropped connection or a slow page
        html = await browser.html(store.searchUrl(query));
      }
      let saved = 0;
      for (const listing of store.parse(html)) if (await saveOffer(listing)) saved += 1;
      await FetchRun.create({ store: store.name, query, ok: true, count: saved });
      summary.ok += 1;
      summary.offers += saved;
      log(`${store.name} "${query}": ${saved} offers`);
    } catch (err) {
      await FetchRun.create({ store: store.name, query, ok: false, count: 0, error: `${err.name}: ${err.message}`.slice(0, 300) });
      summary.failed += 1;
      log(`${store.name} "${query}" FAILED ${err.name}: ${err.message.slice(0, 160)}`);
      // Stop asking a store that has refused us until the next run.
      if (err.name === 'BlockedError') blocked.add(store.name);
    }
    await pause();
  }

  try {
    browser = await open();
    for (const [i, query] of queries.entries()) {
      log(`search ${i + 1} of ${queries.length}`);
      for (const store of stores) await visit(store, query);
    }
    const wanted = await gaps(gapFill);
    for (const [i, { product, missing }] of wanted.entries()) {
      log(`gap ${i + 1} of ${wanted.length}: ${product.key}`);
      for (const store of missing) await visit(store, product.key);
      product.soughtAt = new Date();
      await product.save();
    }
    return summary;
  } finally {
    await browser?.close();
    running = false;
  }
}

module.exports = { refresh, isDue };
