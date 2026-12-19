const { validationResult } = require('express-validator');
const ApiError = require('../utils/ApiError');

const DEFAULT_MESSAGE = 'Invalid value';

// Runs after express-validator chains and turns failures into one 400 response.
// Only one message is kept per field, preferring our own message over the library default.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();

  const byField = new Map();
  for (const e of result.array()) {
    const current = byField.get(e.path);
    if (!current || (current === DEFAULT_MESSAGE && e.msg !== DEFAULT_MESSAGE)) byField.set(e.path, e.msg);
  }
  const details = [...byField].map(([field, message]) => ({ field, message }));
  return next(new ApiError(400, details[0].message, { code: 'VALIDATION_ERROR', details }));
}

module.exports = validate;
