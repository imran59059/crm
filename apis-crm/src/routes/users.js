const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');
const setTenantContext = require('../middleware/tenantContext');
const { validate, addUserSchema } = require('../validators/schemas');
const Joi = require('joi');

router.use(authMiddleware);
router.use(setTenantContext);

// Validation schemas
const updateUserSchema = Joi.object({
  first_name: Joi.string().max(100).optional(),
  last_name: Joi.string().max(100).optional(),
  role_id: Joi.string().uuid().optional(),
  avatar: Joi.string().uri().optional(),
});

const updateUserStatusSchema = Joi.object({
  is_active: Joi.boolean().required(),
});

// Routes
router.post('/', rbacMiddleware('manage_users'), validate(addUserSchema), userController.addUser);
router.get('/', rbacMiddleware('manage_users'), userController.getUsers);
router.get('/:id', rbacMiddleware('manage_users'), userController.getUserById);
router.put('/:id', rbacMiddleware('manage_users'), validate(updateUserSchema), userController.updateUser);
router.delete('/:id', rbacMiddleware('manage_users'), userController.deleteUser);
router.patch('/:id/status', rbacMiddleware('manage_users'), validate(updateUserStatusSchema), userController.updateUserStatus);

module.exports = router;
