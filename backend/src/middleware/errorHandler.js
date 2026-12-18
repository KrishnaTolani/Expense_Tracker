'use strict';

const env = require('../config/env');
const { ApiError } = require('../utils/apiError');

function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars -- Express error handlers need 4 args
function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details;

  // Mongoose: invalid ObjectId in a URL param
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  }

  // Mongoose schema validation failures
  if (err.name === 'ValidationError' && err.errors) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.fromEntries(
      Object.entries(err.errors).map(([field, e]) => [field, e.message])
    );
  }

  // Mongo duplicate key (e.g. registering with an existing email)
  if (err.code === 11000) {
    statusCode = 409;
    message = 'A record with this value already exists';
    details = { email: 'Email is already registered' };
  }

  if (statusCode >= 500) {
    console.error('[error]', err.stack || err);
  }

  const body = { error: { message } };
  if (details) body.error.details = details;
  if (env.nodeEnv === 'development' && statusCode >= 500 && err.stack) {
    body.error.stack = err.stack;
  }

  res.status(statusCode).json(body);
}

module.exports = { notFoundHandler, errorHandler };
