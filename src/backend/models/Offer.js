const { Schema, model } = require('mongoose');

// One listing on one store, identified by the store's own product ID.
const offerSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true, index: true },
  store: { type: String, required: true },
  storeProductId: { type: String, required: true },
  title: { type: String, required: true },
  url: { type: String, required: true },
  image: { type: String, default: '' },
  price: { type: Number, required: true, min: 1 },
  mrp: { type: Number, default: null },
  inStock: { type: Boolean, default: true },
  history: [{ _id: false, price: Number, at: Date }],
  checkedAt: { type: Date, required: true },
});
offerSchema.index({ store: 1, storeProductId: 1 }, { unique: true });

module.exports = model('Offer', offerSchema);
