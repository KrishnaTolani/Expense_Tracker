'use strict';

const { Expense } = require('../models/Expense');
const { badRequest, notFound, forbidden } = require('../utils/apiError');

/**
 * Lists the signed-in user's expenses with optional filters:
 *   category (exact), from/to (ISO dates), search (substring of note),
 *   page/limit (pagination), sort (date|amount|createdAt, prefix - for desc).
 */
async function listExpenses(req, res, next) {
  try {
    const { category, from, to, search, page, limit, sort } = req.query;

    const filter = { user: req.user._id };
    if (category) filter.category = category;
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = new Date(from);
      if (to) filter.date.$lte = new Date(to);
      if (Number.isNaN(filter.date.$gte?.getTime())) throw badRequest('Invalid "from" date');
      if (Number.isNaN(filter.date.$lte?.getTime())) throw badRequest('Invalid "to" date');
    }
    if (search) {
      filter.note = { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    }

    const pageSize = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const currentPage = Math.max(Number(page) || 1, 1);

    const sortMap = {
      date: { date: -1, createdAt: -1 },
      amount: { amount: -1 },
      createdAt: { createdAt: -1 }
    };
    const sortOption = sortMap[sort] || sortMap.date;

    const [items, total] = await Promise.all([
      Expense.find(filter)
        .sort(sortOption)
        .skip((currentPage - 1) * pageSize)
        .limit(pageSize),
      Expense.countDocuments(filter)
    ]);

    res.json({
      data: items,
      pagination: {
        page: currentPage,
        limit: pageSize,
        total,
        totalPages: Math.max(Math.ceil(total / pageSize), 1)
      }
    });
  } catch (err) {
    next(err);
  }
}

async function getExpense(req, res, next) {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense || expense.user.toString() !== req.user._id.toString()) {
      throw notFound('Expense not found');
    }
    res.json({ data: expense });
  } catch (err) {
    next(err);
  }
}

async function createExpense(req, res, next) {
  try {
    const expense = await Expense.create({ ...req.body, user: req.user._id });
    res.status(201).json({ data: expense });
  } catch (err) {
    next(err);
  }
}

async function updateExpense(req, res, next) {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense || expense.user.toString() !== req.user._id.toString()) {
      throw notFound('Expense not found');
    }

    const { amount, category, date, note } = req.body;
    if (amount !== undefined) expense.amount = amount;
    if (category !== undefined) expense.category = category;
    if (date !== undefined) expense.date = date;
    if (note !== undefined) expense.note = note;

    await expense.save();
    res.json({ data: expense });
  } catch (err) {
    next(err);
  }
}

async function deleteExpense(req, res, next) {
  try {
    const expense = await Expense.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id
    });
    if (!expense) throw notFound('Expense not found');
    res.json({ data: expense });
  } catch (err) {
    next(err);
  }
}

/**
 * Aggregated statistics for the dashboard:
 * - total amount + count of all expenses
 * - spend grouped by category
 * - monthly totals for the last 6 months (including empty months)
 */
async function summary(req, res, next) {
  try {
    const userId = req.user._id;

    const [totals, byCategory, monthly] = await Promise.all([
      Expense.aggregate([
        { $match: { user: userId } },
        { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } }
      ]),
      Expense.aggregate([
        { $match: { user: userId } },
        { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
        { $sort: { total: -1 } }
      ]),
      Expense.aggregate([
        {
          $match: {
            user: userId,
            date: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 5, 1)) }
          }
        },
        {
          $group: {
            _id: {
              year: { $year: '$date' },
              month: { $month: '$date' }
            },
            total: { $sum: '$amount' }
          }
        },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
        { $limit: 12 }
      ])
    ]);

    res.json({
      data: {
        total: totals[0]?.total ?? 0,
        count: totals[0]?.count ?? 0,
        byCategory: byCategory.map((row) => ({ category: row._id, total: row.total, count: row.count })),
        monthly: monthly.map((row) => ({
          year: row._id.year,
          month: row._id.month,
          total: row.total
        }))
      }
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listExpenses,
  getExpense,
  createExpense,
  updateExpense,
  deleteExpense,
  summary
};
