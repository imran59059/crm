const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');
const setTenantContext = require('../middleware/tenantContext');
const { validate } = require('../validators/schemas');
const Joi = require('joi');

router.use(authMiddleware);
router.use(setTenantContext);

// Validation schema
const createCompanySchema = Joi.object({
  name: Joi.string().min(2).max(255).required(),
  industry: Joi.string().max(100).optional(),
  employees: Joi.number().integer().min(0).optional(),
  website: Joi.string().uri().max(255).optional(),
  revenue: Joi.number().min(0).optional(),
  address: Joi.string().optional(),
  city: Joi.string().max(100).optional(),
  country: Joi.string().max(100).optional(),
});

// Routes
router.post('/', validate(createCompanySchema), companyController.createCompany);
router.get('/industries', companyController.getIndustries);
router.get('/', companyController.getCompanies);
router.get('/:id', companyController.getCompanyById);

module.exports = router;
