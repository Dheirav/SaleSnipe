// Re-applies matching rules and overrides to stored listings: npm run rematch
const mongoose = require('mongoose');
const { connect } = require('../src/backend/db');
const { rematch } = require('../src/backend/services/ingest');

(async () => {
  await connect();
  console.log(await rematch());
  await mongoose.disconnect();
})().catch((err) => { console.error(err.message); process.exit(1); });
