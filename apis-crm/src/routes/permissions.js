const express = require('express');
const router = express.Router();
const permissionController = require('../controllers/permissionController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');
const setTenantContext = require('../middleware/tenantContext');
const Joi = require('joi');
const { validate } = require('../validators/schemas');

router.use(authMiddleware);
router.use(setTenantContext);

// Validation schemas
const grantRevokeSchema = Joi.object({
    permission_slug: Joi.string().required(),
});

// Routes
router.get('/', rbacMiddleware('manage_users'), permissionController.getAllPermissions);
router.get('/users/:id', rbacMiddleware('manage_users'), permissionController.getUserPermissions);
router.post('/users/:id/grant', rbacMiddleware('manage_users'), validate(grantRevokeSchema), permissionController.grantPermission);
router.post('/users/:id/revoke', rbacMiddleware('manage_users'), validate(grantRevokeSchema), permissionController.revokePermission);

module.exports = router;
