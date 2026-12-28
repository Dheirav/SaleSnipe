const { Schema, model } = require('mongoose');
const bcrypt = require('bcryptjs');

const alertSchema = new Schema({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  targetPrice: { type: Number, required: true, min: 1 },
  // Set only after an email is accepted, so a failed send is retried.
  notifiedAt: { type: Date, default: null },
});

const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, select: false },
  watchlist: [{ type: Schema.Types.ObjectId, ref: 'Product' }],
  alerts: [alertSchema],
}, { timestamps: true });

userSchema.pre('save', async function hashPassword() {
  if (this.isModified('password')) this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.matches = function matches(password) {
  return bcrypt.compare(password, this.password);
};

module.exports = model('User', userSchema);
