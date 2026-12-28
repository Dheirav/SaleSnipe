const jwt = require('jsonwebtoken');
const { isValidObjectId } = require('mongoose');
const config = require('../config');

// Express 4 does not catch rejected promises by itself.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const fail = (status, message) => Object.assign(new Error(message), { status });

function requireId(value) {
  if (typeof value !== 'string' || !isValidObjectId(value)) throw fail(400, 'Invalid ID');
  return value;
}

function requireUser(req, res, next) {
  const token = req.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  try {
    req.userId = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }).id;
    next();
  } catch {
    next(fail(401, 'Please log in'));
  }
}

// Small in-memory limit, enough for a single server.
function rateLimit({ max, windowMs }) {
  const hits = new Map();
  setInterval(() => hits.clear(), windowMs).unref();
  return (req, res, next) => {
    const count = (hits.get(req.ip) || 0) + 1;
    hits.set(req.ip, count);
    if (count > max) return next(fail(429, 'Too many attempts. Try again in a few minutes.'));
    next();
  };
}

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

module.exports = { wrap, fail, requireId, requireUser, rateLimit, escapeRegex };
