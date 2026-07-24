const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');
const setTenantContext = require('../middleware/tenantContext');

router.use(authMiddleware);
router.use(setTenantContext);

// Search companies (POST /api/companies/search)
router.post('/search', rbacMiddleware('view_leads'), companyController.searchCompanies);

// Enrich company (POST /api/companies/enrich)
router.post('/enrich', rbacMiddleware('view_leads'), companyController.enrichCompany);

module.exports = router;
