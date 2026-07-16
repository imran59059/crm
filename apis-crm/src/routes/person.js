const express = require('express');
const router = express.Router();
const personController = require('../controllers/personController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');
const setTenantContext = require('../middleware/tenantContext');

router.use(authMiddleware);
router.use(setTenantContext);

// Search persons (POST /api/person/search)
router.post('/search', rbacMiddleware('view_leads'), personController.searchPerson);

module.exports = router;
