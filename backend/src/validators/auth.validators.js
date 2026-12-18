'use strict';

const { body } = require('express-validator');

const nameRules = body('name')
  .trim()
  .isLength({ min: 2, max: 50 })
  .withMessage('Name must be 2-50 characters');

const emailRules = body('email')
  .trim()
  .isEmail()
  .withMessage('A valid email is required')
  .normalizeEmail();

const passwordRules = body('password')
  .isLength({ min: 8, max: 72 })
  .withMessage('Password must be 8-72 characters')
  .matches(/[A-Za-z]/)
  .withMessage('Password must contain a letter')
  .matches(/\d/)
  .withMessage('Password must contain a number');

const registerRules = [nameRules, emailRules, passwordRules];
const loginRules = [emailRules, body('password').exists().withMessage('Password is required')];

module.exports = { registerRules, loginRules };
