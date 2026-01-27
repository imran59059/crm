const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { validate, registerTenantSchema, loginSchema } = require('../validators/schemas');

// STEP 2: Tenant Registration
router.post('/register-tenant', validate(registerTenantSchema), authController.registerTenant);

// STEP 3: Login
router.post('/login', validate(loginSchema), authController.login);

module.exports = router;
