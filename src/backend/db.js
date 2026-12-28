const mongoose = require('mongoose');
const config = require('./config');

// Fails fast and says what to do, because a stopped database is the usual cause.
async function connect() {
  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000, connectTimeoutMS: 5000 });
  } catch (err) {
    const where = config.mongoUri.replace(/\/\/[^@/]*@/, '//');
    throw new Error(`Cannot reach MongoDB at ${where}. Is it running? See "Setup" in README.md.\n(${err.message})`);
  }
}

module.exports = { connect };
