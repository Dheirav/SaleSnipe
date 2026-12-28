// Fetches the tracked queries from both stores once, then checks alerts.
const mongoose = require('mongoose');
const { connect } = require('../src/backend/db');
const { refresh } = require('../src/backend/services/refresh');
const { checkAlerts } = require('../src/backend/services/alerts');

(async () => {
  await connect();
  const queries = process.argv.slice(2);
  console.log(await refresh(queries.length ? { queries } : {}));
  console.log(await checkAlerts());
  await mongoose.disconnect();
})().catch((err) => { console.error(err.message); process.exit(1); });
