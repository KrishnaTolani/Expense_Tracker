'use strict';

const express = require('express');
const validate = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { registerRules, loginRules } = require('../validators/auth.validators');
const { register, login, me } = require('../controllers/auth.controller');

const router = express.Router();

router.post('/register', registerRules, validate, register);
router.post('/login', loginRules, validate, login);
router.get('/me', requireAuth, me);

module.exports = router;
