'use strict';

const { validationResult } = require('express-validator');
const { badRequest } = require('../utils/apiError');

/**
 * Runs after express-validator chains and converts any validation errors
 * into a single 400 response with a field -> messages map.
 */
function validate(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }
  const errors = {};
  for (const issue of result.array()) {
    errors[issue.path] = issue.msg;
  }
  return next(badRequest('Validation failed').withDetails(errors));
}

module.exports = validate;
