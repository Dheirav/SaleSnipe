// Fetches the tracked queries from both stores once, then checks alerts.
const mongoose = require('mongoose');
const config = require('../src/backend/config');
const { refresh } = require('../src/backend/services/refresh');
const { checkAlerts } = require('../src/backend/services/alerts');

(async () => {
  await mongoose.connect(config.mongoUri);
  const queries = process.argv.slice(2);
  console.log(await refresh(queries.length ? { queries } : {}));
  console.log(await checkAlerts());
  await mongoose.disconnect();
})().catch((err) => { console.error(err); process.exit(1); });
