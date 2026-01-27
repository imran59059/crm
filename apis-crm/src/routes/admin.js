const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');
const setTenantContext = require('../middleware/tenantContext');
const { validate, customPermissionSchema } = require('../validators/schemas');

router.use(authMiddleware);
router.use(setTenantContext);

// STEP 18: Grant/Revoke Custom Permission
router.post('/users/:id/custom-permissions', rbacMiddleware('manage_users'), validate(customPermissionSchema), adminController.manageCustomPermission);

// STEP 19: View Audit Logs
router.get('/audit-logs', rbacMiddleware('view_reports'), adminController.getAuditLogs);

module.exports = router;
