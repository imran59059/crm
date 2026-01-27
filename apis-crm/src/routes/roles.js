const express = require('express');
const router = express.Router();
const roleController = require('../controllers/roleController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');

// All routes require authentication
router.use(authMiddleware);

// Role CRUD - all require manage_roles permission
router.get('/', rbacMiddleware('manage_roles'), roleController.getRoles);
router.post('/', rbacMiddleware('manage_roles'), roleController.createRole);
router.get('/:id', rbacMiddleware('manage_roles'), roleController.getRoleById);
router.put('/:id', rbacMiddleware('manage_roles'), roleController.updateRole);
router.delete('/:id', rbacMiddleware('manage_roles'), roleController.deleteRole);

// Role permissions
router.get('/:id/permissions', rbacMiddleware('manage_roles'), roleController.getRolePermissions);
router.post('/:id/permissions', rbacMiddleware('manage_roles'), roleController.assignPermission);
router.delete('/:id/permissions/:permission_slug', rbacMiddleware('manage_roles'), roleController.revokePermission);

// Role users
router.get('/:id/users', rbacMiddleware('manage_roles'), roleController.getRoleUsers);

module.exports = router;
