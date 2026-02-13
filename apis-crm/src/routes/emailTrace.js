const express = require('express');
const router = express.Router();
const emailTraceController = require('../controllers/emailTraceController');

router.get('/logo/:id', emailTraceController.EmailTrace);

module.exports = router;