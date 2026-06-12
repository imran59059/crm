const express = require('express');
const router = express.Router();
const sequenceController = require('../controllers/sequenceController');
const authMiddleware = require('../middleware/auth');
const setTenantContext = require('../middleware/tenantContext');
const rbacMiddleware = require('../middleware/rbac');

router.use(authMiddleware);
router.use(setTenantContext);

// Sequence Management
router.get('/', rbacMiddleware('view_campaigns'), sequenceController.getSequences);
router.post('/', rbacMiddleware('manage_campaigns'), sequenceController.createSequence);
router.get('/:id', rbacMiddleware('view_campaigns'), sequenceController.getSequenceById);
router.get('/:id/analytics', rbacMiddleware('view_campaigns'), sequenceController.getSequenceAnalytics);
router.put('/:id', rbacMiddleware('manage_campaigns'), sequenceController.updateSequence);
router.delete('/:id', rbacMiddleware('manage_campaigns'), sequenceController.deleteSequence);

// Enrollment
router.post('/enroll', rbacMiddleware('manage_campaigns'), sequenceController.enrollLead);
router.post('/bulk-enroll', rbacMiddleware('manage_campaigns'), sequenceController.bulkEnroll);
router.get('/leads/:leadId/enrollments', rbacMiddleware('view_campaigns'), sequenceController.getLeadEnrollments);
router.delete('/enrollments/:enrollmentId', rbacMiddleware('manage_campaigns'), sequenceController.deleteEnrollment);

module.exports = router;
