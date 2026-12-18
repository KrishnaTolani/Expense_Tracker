'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { badRequest, unauthorized } = require('../utils/apiError');

function issueToken(user) {
  return jwt.sign({ sub: user._id.toString() }, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn
  });
}

async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      return next(badRequest('Email is already registered').withDetails({ email: 'Email is already registered' }));
    }

    const user = await User.create({
      name,
      email,
      passwordHash: await User.hashPassword(password)
    });

    return res.status(201).json({ user: user.toSafeObject(), token: issueToken(user) });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });

    if (!user || !(await user.verifyPassword(password))) {
      return next(unauthorized('Invalid email or password'));
    }

    return res.json({ user: user.toSafeObject(), token: issueToken(user) });
  } catch (err) {
    next(err);
  }
}

function me(req, res) {
  res.json({ user: req.user.toSafeObject() });
}

module.exports = { register, login, me };
