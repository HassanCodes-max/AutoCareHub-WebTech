const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { env } = require('../config/env');

function notFound(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let error = err;

  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    error = new ApiError(400, details[0]?.message || 'Validation failed', { code: 'VALIDATION_ERROR', details });
  } else if (err instanceof mongoose.Error.CastError) {
    error = new ApiError(400, `Invalid value for ${err.path}.`);
  } else if (err && err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    const messages = {
      email: 'An account with this email already exists.',
      registrationNumber: 'You already have a vehicle with this registration number.',
    };
    error = new ApiError(409, messages[field] || `Duplicate value for ${field}.`, { code: 'DUPLICATE' });
  } else if (err && err.type === 'entity.parse.failed') {
    error = new ApiError(400, 'Request body is not valid JSON.');
  } else if (!(err instanceof ApiError)) {
    console.error(err);
    error = new ApiError(500, env.isProduction ? 'Something went wrong on the server.' : err.message || 'Server error');
  }

  const body = { success: false, message: error.message };
  if (error.code) body.code = error.code;
  if (error.details) body.details = error.details;
  res.status(error.statusCode || 500).json(body);
}

module.exports = { notFound, errorHandler };
