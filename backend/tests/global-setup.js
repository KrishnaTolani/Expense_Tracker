'use strict';

/**
 * Jest global setup: boots an in-memory MongoDB and exposes its URI to the
 * test workers through a temp file (process.env mutations made here do not
 * propagate to workers, files do).
 */
const fs = require('fs');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

const URI_FILE = path.resolve(__dirname, '.mongo-uri');

module.exports = async function globalSetup() {
  const mongod = await MongoMemoryServer.create();
  global.__MONGOD__ = mongod;
  fs.writeFileSync(URI_FILE, mongod.getUri('spendwise-test'));
  process.env.MONGO_URI = mongod.getUri('spendwise-test');
};
