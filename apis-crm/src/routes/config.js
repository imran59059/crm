const express = require('express');
const router = express.Router();
const configController = require('../controllers/configController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');
const setTenantContext = require('../middleware/tenantContext');
const { validate, createRoleSchema, createPipelineSchema, createCustomFieldSchema } = require('../validators/schemas');

// All config routes require authentication
router.use(authMiddleware);
router.use(setTenantContext);

// STEP 4: Create Role
router.post('/roles', rbacMiddleware('manage_users'), validate(createRoleSchema), configController.createRole);

// STEP 6: Define Pipelines
router.post('/pipelines', rbacMiddleware('manage_users'), validate(createPipelineSchema), configController.createPipeline);

// STEP 8: Custom Field Definition
router.post('/custom-fields', rbacMiddleware('manage_users'), validate(createCustomFieldSchema), configController.createCustomField);

// Public API Config
router.get('/public-api', configController.getPublicApiConfig);
router.post('/generate-public-api', configController.generatePublicApiKey);
router.delete('/revoke-public-api', configController.revokePublicApiKey);

module.exports = router;
