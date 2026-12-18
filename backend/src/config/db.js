'use strict';

const mongoose = require('mongoose');
const env = require('./env');

async function connectDb() {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri);
  const { host, name } = mongoose.connection;
  console.log(`[db] connected to ${host}/${name}`);
}

mongoose.connection.on('error', (err) => {
  console.error('[db] connection error:', err.message);
});

module.exports = { connectDb, mongoose };
