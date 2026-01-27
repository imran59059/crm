const express = require('express');
const router = express.Router();
const inventoryController = require('../controllers/inventoryController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');
const setTenantContext = require('../middleware/tenantContext');
const { validate, addProductSchema } = require('../validators/schemas');

router.use(authMiddleware);
router.use(setTenantContext);

// STEP 7: Add Product
router.post('/products', rbacMiddleware('manage_users'), validate(addProductSchema), inventoryController.addProduct);

module.exports = router;
