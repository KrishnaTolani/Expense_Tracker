'use strict';

/**
 * Jest setupFiles hook: runs before any test module is loaded, so environment
 * overrides land before src/config/env.js reads them.
 */
const fs = require('fs');
const path = require('path');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
process.env.PORT = '0';

const URI_FILE = path.resolve(__dirname, '.mongo-uri');
if (fs.existsSync(URI_FILE)) {
  process.env.MONGO_URI = fs.readFileSync(URI_FILE, 'utf8').trim();
}
