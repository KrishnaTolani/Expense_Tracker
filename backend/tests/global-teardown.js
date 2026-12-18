'use strict';

const fs = require('fs');
const path = require('path');

const URI_FILE = path.resolve(__dirname, '.mongo-uri');

module.exports = async function globalTeardown() {
  if (global.__MONGOD__) {
    await global.__MONGOD__.stop();
  }
  if (fs.existsSync(URI_FILE)) {
    fs.unlinkSync(URI_FILE);
  }
};
