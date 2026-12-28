const { Schema, model } = require('mongoose');

// The reliability record: what each store returned, and why when it did not.
const fetchRunSchema = new Schema({
  store: String,
  query: String,
  ok: Boolean,
  count: Number,
  error: String,
  at: { type: Date, default: Date.now, index: true },
});

module.exports = model('FetchRun', fetchRunSchema);
