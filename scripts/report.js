// Evidence, straight from the database:
//   node scripts/report.js            fetch reliability and price age per store
//   node scripts/report.js matches    every cross-store match, to check by hand
const mongoose = require('mongoose');
const config = require('../src/backend/config');
const FetchRun = require('../src/backend/models/FetchRun');
const Offer = require('../src/backend/models/Offer');
const Product = require('../src/backend/models/Product');

(async () => {
  await mongoose.connect(config.mongoUri);
  if (process.argv[2] === 'matches') {
    let n = 0;
    for (const product of await Product.find().sort({ key: 1 }).lean()) {
      const offers = await Offer.find({ product: product._id }).sort({ store: 1 }).lean();
      if (new Set(offers.map((o) => o.store)).size < 2) continue;
      n += 1;
      console.log(`\n${n}. ${product.key}`);
      for (const o of offers) console.log(`   ${o.store.padEnd(10)} ₹${String(o.price).padEnd(6)} ${o.storeProductId.padEnd(18)} ${o.title.slice(0, 90)}`);
    }
    console.log(`\n${n} products on more than one store, of ${await Product.countDocuments()}`);
  } else {
    const runs = await FetchRun.aggregate([{ $group: {
      _id: '$store', runs: { $sum: 1 }, ok: { $sum: { $cond: ['$ok', 1, 0] } },
      offers: { $sum: '$count' }, first: { $min: '$at' }, last: { $max: '$at' },
    } }, { $sort: { _id: 1 } }]);
    const ist = (d) => d.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
    for (const r of runs) {
      console.log(`${r._id}: ${r.ok} of ${r.runs} fetches succeeded (${Math.round((100 * r.ok) / r.runs)}%), ${ist(r.first)} to ${ist(r.last)} IST`);
      const fails = await FetchRun.find({ store: r._id, ok: false }).sort({ at: -1 }).limit(3).lean();
      for (const f of fails) console.log(`   failed ${ist(f.at)} "${f.query}": ${f.error}`);
      const stale = await Offer.countDocuments({ store: r._id, checkedAt: { $lt: new Date(Date.now() - 24 * 3600e3) } });
      console.log(`   ${await Offer.countDocuments({ store: r._id })} offers, ${stale} not checked in the last 24 hours`);
    }
    if (!runs.length) console.log('No fetches recorded yet. Run: npm run refresh');
  }
  await mongoose.disconnect();
})().catch((err) => { console.error(err); process.exit(1); });
