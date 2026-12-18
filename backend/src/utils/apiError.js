'use strict';

class ApiError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    this.details = undefined;
    Error.captureStackTrace(this, ApiError);
  }

  withDetails(details) {
    this.details = details;
    return this;
  }
}

const badRequest = (message) => new ApiError(400, message);
const unauthorized = (message = 'Not authenticated') => new ApiError(401, message);
const forbidden = (message = 'Not allowed') => new ApiError(403, message);
const notFound = (message = 'Resource not found') => new ApiError(404, message);

module.exports = { ApiError, badRequest, unauthorized, forbidden, notFound };
