const { rateLimit } = require('express-rate-limit');
const ErrorResponse = require('../utils/ErrorResponse');

const handler = (message) => (req, res, next) =>
  next(new ErrorResponse(message, 429));

const baseOptions = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
};

// Brute-force protection for POST /api/auth: only failed attempts count
const createLoginLimiter = ({ windowMs = 15 * 60 * 1000, limit = 10 } = {}) =>
  rateLimit({
    ...baseOptions,
    windowMs,
    limit,
    skipSuccessfulRequests: true,
    handler: handler('Too many failed login attempts, try again later'),
  });

// Generous per-client limit for everything else (API, static files, index.html)
const createGlobalLimiter = ({ windowMs = 60 * 1000, limit = 1000 } = {}) =>
  rateLimit({
    ...baseOptions,
    windowMs,
    limit,
    handler: handler('Too many requests, try again later'),
  });

module.exports = {
  createLoginLimiter,
  createGlobalLimiter,
  loginLimiter: createLoginLimiter(),
  globalLimiter: createGlobalLimiter(),
};
