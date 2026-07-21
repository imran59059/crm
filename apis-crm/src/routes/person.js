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

// Enrich person (POST /api/person/enrich)
router.post('/enrich', rbacMiddleware('view_leads'), personController.enrichPerson);

// Search Prospeo Person (POST /api/person/search-prospeo)
router.post('/search-prospeo', rbacMiddleware('view_leads'), personController.searchProspeoPerson);

module.exports = router;
