const jwt = require('jsonwebtoken');
const { env } = require('../config/env');

// `tv` (token version) lets the server revoke every issued token by incrementing user.tokenVersion.
function generateToken(user) {
  return jwt.sign({ id: String(user._id), tv: user.tokenVersion || 0 }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn,
  });
}

module.exports = { generateToken };
