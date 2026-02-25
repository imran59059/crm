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

// Export leads (Needs to be above :id)
router.get('/export', rbacMiddleware('export_leads'), leadController.exportLeads);

// Get single lead by ID
router.get('/:id', rbacMiddleware('view_leads'), leadController.getLeadById);

// STEP 11: Create Lead
router.post('/', rbacMiddleware('create_lead'), validate(createLeadSchema), leadController.createLead);

// Update lead status
router.patch('/:id/status', rbacMiddleware('edit_lead'), leadController.updateLeadStatus);

// STEP 12: Convert Lead 🔥
router.post('/:id/convert', rbacMiddleware('convert_lead'), validate(convertLeadSchema), leadController.convertLead);

// Bulk import leads
router.post('/import', rbacMiddleware('create_lead'), leadController.bulkImportLeads);

// Bulk update leads status
router.patch('/bulk-status', rbacMiddleware('edit_lead'), leadController.bulkUpdateLeadsStatus);

// Bulk delete leads
router.post('/bulk-delete', rbacMiddleware('delete_lead'), leadController.bulkDeleteLeads);

// Export leads
router.get('/export', rbacMiddleware('export_leads'), leadController.exportLeads);

// Lead Lists
router.get('/lists', rbacMiddleware('view_leads'), leadController.getLeadLists);
router.post('/lists', rbacMiddleware('create_lead'), leadController.createLeadList);
router.put('/lists/:id', rbacMiddleware('edit_lead'), leadController.updateLeadList);
router.delete('/lists/:id', rbacMiddleware('delete_lead'), leadController.deleteLeadList);

module.exports = router;
