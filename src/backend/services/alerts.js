const nodemailer = require('nodemailer');
const User = require('../models/User');
require('../models/Product'); // populated below
const Offer = require('../models/Offer');
const config = require('../config');
const { productName, storeName } = require('../names');

// A price nobody has re-checked for two days should not trigger an email.
const FRESH_MS = 48 * 60 * 60 * 1000;

function mailer() {
  const { host, port, secure, user, pass } = config.mail;
  if (!host) return null;
  return nodemailer.createTransport({
    host, port, secure,
    auth: user ? { user, pass } : undefined,
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,
  });
}

const rupees = (n) => `₹${n.toLocaleString('en-IN')}`;

async function checkAlerts({ transport = mailer(), now = new Date(), log = console.log } = {}) {
  const result = { sent: 0, failed: 0 };
  const users = await User.find({ 'alerts.0': { $exists: true } }).populate('alerts.product');
  for (const user of users) {
    for (const alert of user.alerts) {
      if (!alert.product) continue;
      const best = await Offer.findOne({
        product: alert.product._id, inStock: true, checkedAt: { $gte: new Date(now - FRESH_MS) },
      }).sort({ price: 1 });
      if (!best) continue;

      // Once the price is back above the target, the alert can fire again.
      if (best.price > alert.targetPrice) { alert.notifiedAt = null; continue; }
      if (alert.notifiedAt) continue;
      if (!transport) { result.failed += 1; continue; }

      try {
        await transport.sendMail({
          from: config.mail.from,
          to: user.email,
          subject: `${productName(alert.product.title)} is now ${rupees(best.price)}`,
          text: `Hello ${user.name},\n\n${best.title}\nis ${rupees(best.price)} at ${storeName(best.store)}, at or below your target of ${rupees(alert.targetPrice)}.\n\n${best.url}\n`,
        });
        alert.notifiedAt = now;
        result.sent += 1;
      } catch (err) {
        result.failed += 1;
        log(`alert email failed: ${err.message}`);
      }
    }
    await user.save();
  }
  if (!transport && result.failed) log(`${result.failed} alerts due, but EMAIL_HOST is not set`);
  return result;
}

module.exports = { checkAlerts };
