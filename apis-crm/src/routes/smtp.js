const express = require('express');
const router = express.Router();
const smtpController = require('../controllers/smtpController');
const authMiddleware = require('../middleware/auth');
const setTenantContext = require('../middleware/tenantContext');

router.use(authMiddleware);
router.use(setTenantContext);

// Get all SMTP configs
router.get('/', smtpController.getSmtpConfigs);

// Create SMTP config
router.post('/', smtpController.createSmtpConfig);

// Update SMTP config
router.put('/:id', smtpController.updateSmtpConfig);

// Delete SMTP config
router.delete('/:id', smtpController.deleteSmtpConfig);

// Test SMTP connection (can be called before saving or as a standalone check)
router.post('/test', smtpController.testConnection);

module.exports = router;
