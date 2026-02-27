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
  industry: Joi.string().max(100).allow('', null).optional(),
  employees: Joi.number().integer().min(0).allow(null, '').optional(),
  website: Joi.string().max(255).allow('', null).optional(),
  revenue: Joi.number().min(0).allow(null, '').optional(),
  address: Joi.string().allow('', null).optional(),
  city: Joi.string().max(100).allow('', null).optional(),
  country: Joi.string().max(100).allow('', null).optional(),
});

// Routes
router.post('/', validate(createCompanySchema), companyController.createCompany);
router.get('/industries', companyController.getIndustries);
router.get('/', companyController.getCompanies);
router.get('/:id', companyController.getCompanyById);
router.patch('/:id', validate(createCompanySchema), companyController.updateCompany);
router.delete('/:id', companyController.deleteCompany);

module.exports = router;
