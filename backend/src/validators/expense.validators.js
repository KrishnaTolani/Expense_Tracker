'use strict';

const { body } = require('express-validator');
const { CATEGORIES } = require('../models/Expense');

const amountRules = body('amount')
  .exists().withMessage('Amount is required')
  .bail()
  .isFloat({ min: 0.01, max: 1000000 })
  .withMessage('Amount must be a number between 0.01 and 1000000');

const categoryRules = body('category')
  .exists().withMessage('Category is required')
  .bail()
  .isIn(CATEGORIES)
  .withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`);

const dateRules = body('date')
  .exists().withMessage('Date is required')
  .bail()
  .isISO8601({ strict: true })
  .withMessage('Date must be a valid ISO date');

const noteRules = body('note')
  .optional({ values: 'falsy' })
  .trim()
  .isLength({ max: 200 })
  .withMessage('Note must be at most 200 characters');

const createRules = [amountRules, categoryRules, dateRules, noteRules];

// For updates every field is optional, but if present it must be valid.
const updateRules = [
  body('amount').optional({ values: 'falsy' }).isFloat({ min: 0.01, max: 1000000 }).withMessage('Amount must be between 0.01 and 1000000'),
  body('category').optional({ values: 'falsy' }).isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('date').optional({ values: 'falsy' }).isISO8601({ strict: true }).withMessage('Date must be a valid ISO date'),
  noteRules,
  body().custom((value) => {
    const allowed = ['amount', 'category', 'date', 'note'];
    const unknown = Object.keys(value || {}).filter((k) => !allowed.includes(k));
    if (unknown.length > 0) {
      throw new Error(`Unknown fields: ${unknown.join(', ')}`);
    }
    return true;
  })
];

module.exports = { createRules, updateRules };
