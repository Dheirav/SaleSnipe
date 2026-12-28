const router = require('express').Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const config = require('../config');
const { wrap, fail, requireUser, rateLimit } = require('./helpers');

const limit = rateLimit({ max: 20, windowMs: 10 * 60 * 1000 });

// Only strings are accepted, so a query object cannot be passed to the database.
const text = (v) => (typeof v === 'string' ? v.trim() : '');

const session = (user) => ({
  token: jwt.sign({ id: user.id }, config.jwtSecret, { expiresIn: '7d' }),
  user: { id: user.id, name: user.name, email: user.email },
});

router.post('/register', limit, wrap(async (req, res) => {
  const name = text(req.body?.name);
  const email = text(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!name) throw fail(400, 'Enter your name');
  if (name.length > 80) throw fail(400, 'Name can be at most 80 characters');
  if (!/^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw fail(400, 'Enter a valid email address');
  if (password.length < 8) throw fail(400, 'Password needs at least 8 characters');
  // bcrypt silently ignores everything past 72 bytes.
  if (Buffer.byteLength(password) > 72) throw fail(400, 'Password can be at most 72 characters');
  const taken = () => fail(400, 'Could not register with that email');
  if (await User.exists({ email })) throw taken();
  // Two submits can both pass the check above; the unique index catches the second.
  const user = await User.create({ name, email, password }).catch((err) => { throw err.code === 11000 ? taken() : err; });
  res.status(201).json(session(user));
}));

router.post('/login', limit, wrap(async (req, res) => {
  const email = text(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const user = email && await User.findOne({ email }).select('+password');
  // One message for both cases, so it does not reveal which emails exist.
  if (!user || !(await user.matches(password))) throw fail(401, 'Wrong email or password');
  res.json(session(user));
}));

router.get('/me', requireUser, wrap(async (req, res) => {
  const user = await User.findById(req.userId);
  if (!user) throw fail(401, 'Please log in');
  res.json({ user: { id: user.id, name: user.name, email: user.email } });
}));

module.exports = router;
