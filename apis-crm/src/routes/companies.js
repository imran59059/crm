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

module.exports = router;
