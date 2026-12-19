const rateLimit = require('express-rate-limit');

const message = (text) => ({ success: false, message: text });

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: message('Too many requests. Please try again in a few minutes.'),
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: message('Too many login or registration attempts. Please wait 15 minutes and try again.'),
});

// Applied after `protect`, so the limit is per user account rather than per IP.
const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 15,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: (req) => String(req.user._id),
  message: message('You are sending messages too quickly. Please wait a minute and try again.'),
});

module.exports = { apiLimiter, authLimiter, aiLimiter };
