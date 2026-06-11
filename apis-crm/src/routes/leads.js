const express = require('express');
const router = express.Router();
const leadController = require('../controllers/leadController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');
const setTenantContext = require('../middleware/tenantContext');
const { validate, createLeadSchema, createPublicLeadSchema, convertLeadSchema } = require('../validators/schemas');

// Public route for website lead creation (No auth required)
router.post('/public/:tenant_id', validate(createPublicLeadSchema), leadController.createPublicLead);

router.use(authMiddleware);
router.use(setTenantContext);

// Get all leads
router.get('/', rbacMiddleware('view_leads'), leadController.getLeads);

// Export leads
router.get('/export', rbacMiddleware('export_leads'), leadController.exportLeads);

// Lead Lists static routes (Must be above /:id)
router.get('/lists', rbacMiddleware('view_leads'), leadController.getLeadLists);
router.post('/lists', rbacMiddleware('create_lead'), leadController.createLeadList);

// Bulk operations (Must be above /:id to prevent collisions with PATCH /:id, etc.)
router.post('/import', rbacMiddleware('create_lead'), leadController.bulkImportLeads);
router.patch('/bulk-status', rbacMiddleware('edit_lead'), leadController.bulkUpdateLeadsStatus);
router.post('/bulk-delete', rbacMiddleware('delete_lead'), leadController.bulkDeleteLeads);
router.patch('/bulk-assign', rbacMiddleware('assign_lead'), leadController.bulkAssignLeads);
router.post('/bulk-list-add', rbacMiddleware('edit_lead'), leadController.bulkAddLeadsToList);

// Create Lead (POST /)
router.post('/', rbacMiddleware('create_lead'), validate(createLeadSchema), leadController.createLead);

// Lead Lists parameterized routes
router.put('/lists/:id', rbacMiddleware('edit_lead'), leadController.updateLeadList);
router.delete('/lists/:id', rbacMiddleware('delete_lead'), leadController.deleteLeadList);

// Get single lead by ID (Parameterized GET must be below all specific GET routes)
router.get('/:id', rbacMiddleware('view_leads'), leadController.getLeadById);

// Update lead details & status
router.put('/:id', rbacMiddleware('edit_lead'), leadController.updateLead);
router.patch('/:id', rbacMiddleware('edit_lead'), leadController.updateLead);
router.patch('/:id/status', rbacMiddleware('edit_lead'), leadController.updateLeadStatus);

// Convert Lead
router.post('/:id/convert', rbacMiddleware('convert_lead'), validate(convertLeadSchema), leadController.convertLead);

module.exports = router;
