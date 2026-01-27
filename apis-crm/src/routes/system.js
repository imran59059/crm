const express = require('express');
const router = express.Router();
const systemController = require('../controllers/systemController');

// STEP 1: Seed Permissions (Public - Run Once)
router.post('/seed-permissions', systemController.seedPermissions);

// Get all permissions
router.get('/permissions', systemController.getPermissions);

module.exports = router;
