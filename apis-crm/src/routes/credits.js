const express = require('express');
const router = express.Router();
const requireAuth = require('../middleware/auth');
const creditController = require('../controllers/creditController');

// Helper to check if user is admin (assuming req.user.role or similar exists)
// Adapt this check based on how your system defines admins
const requireAdmin = (req, res, next) => {
    if (!req.user || !req.user.is_super_admin) { // Check check_users_schema.js shows is_super_admin exists
        return res.status(403).json({ success: false, message: 'Forbidden: Admin access required.' });
    }
    next();
};

// GET /api/credits/balance
router.get('/balance', requireAuth, creditController.getBalance);

// POST /api/credits/recharge
router.post('/recharge', requireAuth, requireAdmin, creditController.rechargeCredits);

module.exports = router;
