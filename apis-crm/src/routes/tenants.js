const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth');
const tenantController = require('../controllers/tenantController');

// All tenant routes require authentication
router.use(authMiddleware);

// Get all tenants (Platform Admin only)
router.get('/', tenantController.getAllTenants);

module.exports = router;
