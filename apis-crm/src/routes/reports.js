const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');
const authMiddleware = require('../middleware/auth');
const setTenantContext = require('../middleware/tenantContext');

router.use(authMiddleware);
router.use(setTenantContext);

// Lead Reports
router.get('/leads', reportController.getLeadsReport);

module.exports = router;
