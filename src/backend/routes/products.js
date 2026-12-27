const router = require('express').Router();
const Product = require('../models/Product');
const Offer = require('../models/Offer');
const { summaries } = require('../services/catalogue');
const { wrap, fail, requireId, escapeRegex } = require('./helpers');

const PAGE = 24;
const SORTS = {
  'price-asc': (a, b) => (a.lowestPrice ?? Infinity) - (b.lowestPrice ?? Infinity),
  'price-desc': (a, b) => (b.lowestPrice ?? -1) - (a.lowestPrice ?? -1),
  saving: (a, b) => b.saving - a.saving || (b.stores.length - a.stores.length),
  stores: (a, b) => b.stores.length - a.stores.length || b.saving - a.saving,
};

// Reads the database only. Searching never visits a store.
router.get('/', wrap(async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
  const brand = typeof req.query.brand === 'string' ? req.query.brand : '';
  const sort = Object.hasOwn(SORTS, req.query.sort) ? req.query.sort : 'stores';
  const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);

  const filter = {};
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length) filter.$and = words.map((w) => ({ key: new RegExp(escapeRegex(w), 'i') }));
  if (brand) filter.brand = brand;

  // The catalogue is one category and a few hundred rows, so sorting in memory is fine.
  let items = await summaries(await Product.find(filter).limit(2000).lean());
  if (req.query.compared === '1') items = items.filter((p) => p.stores.length > 1);
  items.sort(SORTS[sort]);

  res.json({
    items: items.slice((page - 1) * PAGE, page * PAGE),
    total: items.length,
    page,
    pages: Math.max(1, Math.ceil(items.length / PAGE)),
    brands: (await Product.distinct('brand')).sort(),
    lastChecked: (await Offer.findOne().sort({ checkedAt: -1 }).lean())?.checkedAt ?? null,
  });
}));

router.get('/:id', wrap(async (req, res) => {
  const product = await Product.findById(requireId(req.params.id)).lean();
  if (!product) throw fail(404, 'Product not found');
  const [summary] = await summaries([product]);
  const offers = await Offer.find({ product: product._id }).lean();
  res.json({
    product: summary,
    history: offers.map((o) => ({
      store: o.store,
      listing: o.storeProductId,
      points: [...o.history, { price: o.price, at: o.checkedAt }],
    })),
  });
}));

module.exports = router;
