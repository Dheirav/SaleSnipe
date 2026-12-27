const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { parseRupees } = require('../src/backend/stores/price');
const flipkart = require('../src/backend/stores/flipkart');
const vijaysales = require('../src/backend/stores/vijaysales');

const fixture = (name) => fs.readFileSync(path.join(__dirname, 'fixtures', `${name}.html`), 'utf8');

test('rupee amounts, including lakh grouping', () => {
  assert.equal(parseRupees('₹1,29,999'), 129999);
  assert.equal(parseRupees('₹1,00,000'), 100000);
  assert.equal(parseRupees('₹1,299'), 1299);
  assert.equal(parseRupees('Rs. 499'), 499);
  assert.equal(parseRupees('999'), 999);
  assert.equal(parseRupees('OMR 15.368'), null);
  assert.equal(parseRupees('$20'), null);
  assert.equal(parseRupees('77% off'), null);
});

for (const store of [flipkart, vijaysales]) {
  test(`${store.label}: reads real listings from a saved page`, () => {
    const offers = store.parse(fixture(store.name));
    assert.equal(offers.length, 4);
    for (const o of offers) {
      assert.match(o.storeProductId, /^[A-Z0-9]+$/);
      assert.match(o.title, /airdopes/i);
      assert.ok(o.price >= 300 && o.price <= 10000, `price ${o.price}`);
      assert.ok(o.mrp === null || o.mrp > o.price);
      assert.ok(o.url.startsWith(`https://www.${store.name}.com/`));
    }
    assert.equal(new Set(offers.map((o) => o.storeProductId)).size, 4);
  });

  test(`${store.label}: a page it cannot read is an error, not an empty result`, () => {
    assert.throws(() => store.parse('<html><body><div>new design</div></body></html>'), { name: 'LayoutChangedError' });
  });
}

test('the Flipkart ID is the product ID, not the search position', () => {
  const [first] = flipkart.parse(fixture('flipkart'));
  assert.ok(first.url.endsWith(`?pid=${first.storeProductId}`));
});
