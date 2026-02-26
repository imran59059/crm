const express = require('express');
const router = express.Router();
const emailTraceController = require('../controllers/emailTraceController');

router.get('/logo/:id', emailTraceController.EmailTrace);
router.get('/logo/sequence/:enrollment_id/:step_id', emailTraceController.SequenceOpenTrace);

module.exports = router;