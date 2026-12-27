// Re-applies matching rules and overrides to stored listings: npm run rematch
const mongoose = require('mongoose');
const config = require('../src/backend/config');
const { rematch } = require('../src/backend/services/ingest');

(async () => {
  await mongoose.connect(config.mongoUri);
  console.log(await rematch());
  await mongoose.disconnect();
})().catch((err) => { console.error(err); process.exit(1); });
