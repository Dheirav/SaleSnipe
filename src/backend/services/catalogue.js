const { productName } = require('../names');
const Offer = require('../models/Offer');

// A price nobody has re-checked for three days is shown, but never wins.
const STALE_MS = 72 * 60 * 60 * 1000;
// A gap this large more often means two different models than a real saving.
const SUSPECT_RATIO = 1.6;

// Turns a product's offers into the comparison: the best listing per store.
function summarise(product, offers, now = Date.now()) {
  const fresh = (o) => now - new Date(o.checkedAt).getTime() < STALE_MS;
  const usable = (o) => o.inStock && fresh(o);
  const best = new Map();
  const order = (a, b) => Number(usable(b)) - Number(usable(a)) || a.price - b.price;
  for (const offer of [...offers].sort(order)) {
    if (!best.has(offer.store)) best.set(offer.store, offer);
  }
  const perStore = [...best.values()].sort(order);
  const available = perStore.filter(usable);
  const lowest = available[0] || null;
  const highest = available.at(-1) || null;
  const suspect = available.length > 1 && highest.price > lowest.price * SUSPECT_RATIO;
  return {
    id: String(product._id),
    title: productName(product.title),
    brand: product.brand,
    image: perStore.find((o) => o.image)?.image || product.image,
    lowestPrice: lowest?.price ?? null,
    lowestStore: lowest?.store ?? null,
    saving: available.length > 1 && !suspect ? highest.price - lowest.price : 0,
    suspect,
    stores: perStore.map((o) => ({
      store: o.store, listing: o.storeProductId, price: o.price, mrp: o.mrp, inStock: o.inStock, stale: !fresh(o),
      title: o.title, url: o.url, checkedAt: o.checkedAt,
    })),
  };
}

async function summaries(products) {
  const offers = await Offer.find({ product: { $in: products.map((p) => p._id) } }).lean();
  const byProduct = {};
  for (const o of offers) (byProduct[o.product] ||= []).push(o);
  return products.map((p) => summarise(p, byProduct[p._id] || []));
}

module.exports = { summarise, summaries };
