const Product = require('../models/Product');
const Offer = require('../models/Offer');
const User = require('../models/User');
const { identify, isEarbuds } = require('../matching');
const overrides = require('../matchOverrides.json');

const productFor = (key, brand, title, image) => Product.findOneAndUpdate(
  { key },
  { $setOnInsert: { key, brand, title, image } },
  { upsert: true, returnDocument: 'after' },
);

// Saves one store listing. A listing keeps its product once assigned, unless an
// override moves it, so a reworded title cannot split its price history.
async function saveOffer(listing, at = new Date()) {
  const { store, storeProductId } = listing;
  listing = { ...listing, title: listing.title.replace(/[\s\uFFFD]+/g, ' ').trim() };
  const forced = overrides[`${store}:${storeProductId}`];
  let offer = await Offer.findOne({ store, storeProductId });

  if (!offer || forced) {
    if (!offer && !isEarbuds(listing.title)) return null;
    const found = identify(listing.title);
    // A listing whose brand or model cannot be read has nothing to be compared
    // with, and on these stores it is mostly unbranded stock, so it is left out.
    if (!found && !forced) return null;
    const key = forced || found.key;
    const brand = found?.brand || key.split(' ')[0];
    const product = await productFor(key, brand, forced || `${found.brand} ${found.model}`, listing.image);
    if (!offer) offer = new Offer({ store, storeProductId, product: product._id });
    else offer.product = product._id;
  }

  const last = offer.history.at(-1);
  if (!last || last.price !== listing.price) offer.history.push({ price: listing.price, at });
  offer.set({
    title: listing.title,
    url: listing.url,
    image: listing.image,
    price: listing.price,
    mrp: listing.mrp,
    inStock: listing.inStock,
    checkedAt: at,
  });
  await offer.save();
  return offer;
}

// Re-applies the matching rules and overrides to what is already stored, so a
// rule change does not need the stores to be fetched again.
async function rematch() {
  const result = { moved: 0, removed: 0 };
  const left = new Map(); // old product -> where its listings went
  for (const offer of await Offer.find()) {
    const forced = overrides[`${offer.store}:${offer.storeProductId}`];
    const found = isEarbuds(offer.title) ? identify(offer.title) : null;
    const from = String(offer.product);
    if (!found && !forced) {
      await offer.deleteOne();
      left.set(from, left.get(from) || null);
      result.removed += 1;
      continue;
    }
    const key = forced || found.key;
    const product = await productFor(key, found?.brand || key.split(' ')[0], forced || `${found.brand} ${found.model}`, offer.image);
    if (String(product._id) === from) continue;
    offer.product = product._id;
    await offer.save();
    left.set(from, product._id);
    result.moved += 1;
  }
  // Drop products that lost every listing, taking watches and alerts along.
  for (const [from, to] of left) {
    if (await Offer.exists({ product: from })) continue;
    for (const user of await User.find({ $or: [{ watchlist: from }, { 'alerts.product': from }] })) {
      user.watchlist = user.watchlist.flatMap((id) => (String(id) !== from ? [id] : to ? [to] : []));
      user.alerts = user.alerts.filter((a) => String(a.product) !== from || to);
      for (const a of user.alerts) if (String(a.product) === from) a.product = to;
      await user.save();
    }
    await Product.deleteOne({ _id: from });
  }
  return result;
}

module.exports = { saveOffer, rematch };
