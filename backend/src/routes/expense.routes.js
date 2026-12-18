'use strict';

const express = require('express');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { createRules, updateRules } = require('../validators/expense.validators');
const { CATEGORIES } = require('../models/Expense');
const {
  listExpenses,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
  summary
} = require('../controllers/expense.controller');

const router = express.Router();

router.use(requireAuth);

router.get('/', listExpenses);
router.get('/summary', summary);
router.get('/categories', (_req, res) => res.json({ data: CATEGORIES }));
router.post('/', createRules, validate, createExpense);
router.get('/:id', getExpense);
router.put('/:id', updateRules, validate, updateExpense);
router.delete('/:id', deleteExpense);

module.exports = router;
