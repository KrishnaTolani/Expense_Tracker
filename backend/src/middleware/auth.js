'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { unauthorized } = require('../utils/apiError');

/**
 * Extracts the JWT from the Authorization header (Bearer token), verifies it
 * and attaches the matching user document to req.user. 401 otherwise.
 */
async function requireAuth(req, _res, next) {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw unauthorized('Missing or malformed Authorization header');
    }

    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      throw unauthorized('Token is invalid or expired');
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      throw unauthorized('User no longer exists');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { requireAuth };
