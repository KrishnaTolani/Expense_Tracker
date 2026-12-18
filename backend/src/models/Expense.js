'use strict';

const mongoose = require('mongoose');

const CATEGORIES = [
  'Food',
  'Transport',
  'Housing',
  'Utilities',
  'Health',
  'Entertainment',
  'Shopping',
  'Education',
  'Other'
];

const expenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than 0'],
      max: [1_000_000, 'Amount is unrealistically large']
    },
    category: {
      type: String,
      enum: { values: CATEGORIES, message: 'Unsupported category' },
      required: [true, 'Category is required']
    },
    date: {
      type: Date,
      required: [true, 'Date is required']
    },
    note: {
      type: String,
      trim: true,
      maxlength: [200, 'Note must be at most 200 characters'],
      default: ''
    }
  },
  { timestamps: true }
);

expenseSchema.index({ user: 1, date: -1 });
expenseSchema.index({ user: 1, category: 1 });

expenseSchema.set('toJSON', {
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.user; // internal owner reference, not part of the API contract
    return ret;
  }
});

module.exports = { Expense: mongoose.model('Expense', expenseSchema), CATEGORIES };
