const router = require('express').Router();
const User = require('../models/User');
const Product = require('../models/Product');
const { summaries } = require('../services/catalogue');
const { wrap, fail, requireId, requireUser } = require('./helpers');

router.use(requireUser);

async function load(req) {
  const user = await User.findById(req.userId);
  if (!user) throw fail(401, 'Please log in');
  return user;
}

async function view(user) {
  const ids = [...new Set([...user.watchlist, ...user.alerts.map((a) => a.product)].map(String))];
  const items = await summaries(await Product.find({ _id: { $in: ids } }).lean());
  return {
    watchlist: user.watchlist.map(String),
    alerts: user.alerts.map((a) => ({ productId: String(a.product), targetPrice: a.targetPrice, notifiedAt: a.notifiedAt })),
    products: items,
  };
}

async function product(id) {
  if (!(await Product.exists({ _id: requireId(id) }))) throw fail(404, 'Product not found');
  return id;
}

router.get('/', wrap(async (req, res) => res.json(await view(await load(req)))));

router.put('/watchlist/:id', wrap(async (req, res) => {
  const user = await load(req);
  user.watchlist.addToSet(await product(req.params.id));
  await user.save();
  res.json(await view(user));
}));

router.delete('/watchlist/:id', wrap(async (req, res) => {
  const user = await load(req);
  user.watchlist.pull(requireId(req.params.id));
  await user.save();
  res.json(await view(user));
}));

// One alert per product: setting it again replaces the target.
router.put('/alerts/:id', wrap(async (req, res) => {
  const targetPrice = req.body?.targetPrice;
  if (typeof targetPrice !== 'number' || !(targetPrice >= 1 && targetPrice <= 10_000_000)) {
    throw fail(400, 'Enter a target price in rupees');
  }
  const user = await load(req);
  const id = await product(req.params.id);
  user.alerts = user.alerts.filter((a) => String(a.product) !== id);
  user.alerts.push({ product: id, targetPrice });
  await user.save();
  res.json(await view(user));
}));

router.delete('/alerts/:id', wrap(async (req, res) => {
  const user = await load(req);
  const id = requireId(req.params.id);
  user.alerts = user.alerts.filter((a) => String(a.product) !== id);
  await user.save();
  res.json(await view(user));
}));

module.exports = router;
