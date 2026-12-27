const { Schema, model } = require('mongoose');

// One physical product. Prices live on its offers, never here.
const productSchema = new Schema({
  key: { type: String, required: true, unique: true },
  brand: { type: String, required: true, index: true },
  title: { type: String, required: true },
  image: { type: String, default: '' },
  // When the other stores were last searched for this model.
  soughtAt: { type: Date, default: null },
}, { timestamps: true });

module.exports = model('Product', productSchema);
