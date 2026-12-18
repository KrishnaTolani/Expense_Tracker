'use strict';

const request = require('supertest');
const mongoose = require('mongoose');
const { createApp } = require('../src/app');

const app = createApp();

async function connectDb() {
  await mongoose.connect(process.env.MONGO_URI);
}

async function disconnectDb() {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
}

async function clearCollections() {
  const { collections } = mongoose.connection;
  for (const name of Object.keys(collections)) {
    await collections[name].deleteMany({});
  }
}

/** Registers a fresh user (unique email) and returns { user, token, auth }. */
async function registerUser(prefix = 'user') {
  const email = `${prefix}-${Date.now()}-${Math.random().toString(16).slice(2)}@test.dev`;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'Passw0rd123' });

  if (res.status !== 201) {
    throw new Error(`register failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return {
    user: res.body.user,
    token: res.body.token,
    auth: { Authorization: `Bearer ${res.body.token}` }
  };
}

/** Creates an expense for the given auth header and returns the API payload. */
async function createExpense(auth, overrides = {}) {
  const payload = {
    amount: 25.5,
    category: 'Food',
    date: '2026-12-01T10:00:00.000Z',
    note: 'Lunch',
    ...overrides
  };
  const res = await request(app).post('/api/expenses').set(auth).send(payload);
  if (res.status !== 201) {
    throw new Error(`createExpense failed: ${res.status} ${JSON.stringify(res.body)}`);
  }
  return res.body.data;
}

module.exports = { app, connectDb, disconnectDb, clearCollections, registerUser, createExpense };
