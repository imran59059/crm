const express = require('express');
const router = express.Router();
const contactController = require('../controllers/contactController');
const authMiddleware = require('../middleware/auth');
const setTenantContext = require('../middleware/tenantContext');
const { validate } = require('../validators/schemas');
const Joi = require('joi');

router.use(authMiddleware);
router.use(setTenantContext);

// Validation schemas
const createContactListSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  description: Joi.string().allow('').optional(),
});

const updateContactListSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional(),
  description: Joi.string().allow('').optional(),
});

const createContactSchema = Joi.object({
  first_name: Joi.string().min(1).max(100).required(),
  last_name: Joi.string().min(1).max(100).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().max(50).optional().allow('', null),
  position: Joi.string().max(100).optional().allow('', null),
  customer_id: Joi.string().uuid().optional().allow(null),
  is_vip: Joi.boolean().optional(),
  list_ids: Joi.array().items(Joi.string().uuid()).optional(),
});

const updateContactSchema = Joi.object({
  first_name: Joi.string().min(1).max(100).optional(),
  last_name: Joi.string().min(1).max(100).optional(),
  email: Joi.string().email().optional().allow('', null),
  phone: Joi.string().max(50).optional().allow('', null),
  position: Joi.string().max(100).optional().allow('', null),
  customer_id: Joi.string().uuid().optional().allow(null),
  is_vip: Joi.boolean().optional(),
  list_ids: Joi.array().items(Joi.string().uuid()).optional(),
});

// Contact List Routes
router.post('/lists', validate(createContactListSchema), contactController.createContactList);
router.get('/lists', contactController.getContactLists);
router.patch('/lists/:id', validate(updateContactListSchema), contactController.updateContactList);
router.delete('/lists/:id', contactController.deleteContactList);

// Contact Routes - with RBAC protection
const rbacMiddleware = require('../middleware/rbac');

router.get('/stats', contactController.getContactStats);
router.get('/', contactController.getContacts); // view_contacts permission checked in controller

// Export contacts (Needs to be above :id)
router.get('/export', rbacMiddleware('export_contacts'), contactController.exportContacts);

router.get('/:id', contactController.getContact); // view_contacts permission checked in controller
router.post('/', rbacMiddleware('create_contact'), validate(createContactSchema), contactController.createContact);
router.patch('/:id', rbacMiddleware('edit_contact'), validate(updateContactSchema), contactController.updateContact);
router.delete('/:id', rbacMiddleware('delete_contact'), contactController.deleteContact);

// Bulk
router.post('/bulk-delete', rbacMiddleware('delete_contact'), contactController.bulkDeleteContacts);

module.exports = router;
