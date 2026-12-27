const mongoose = require('mongoose');
const cron = require('node-cron');
const config = require('./config');
const { createApp } = require('./app');
const { refresh } = require('./services/refresh');
const { checkAlerts } = require('./services/alerts');

async function main() {
  if (!config.jwtSecret || config.jwtSecret.length < 32) {
    throw new Error('Set JWT_SECRET to at least 32 random characters (see .env.example)');
  }
  await mongoose.connect(config.mongoUri);
  createApp().listen(config.port, () => console.log(`SaleSnipe on http://localhost:${config.port}`));

  cron.schedule(config.refreshCron, async () => {
    try {
      console.log('refresh:', await refresh());
      console.log('alerts:', await checkAlerts());
    } catch (err) {
      console.error('scheduled refresh failed:', err);
    }
  });
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
