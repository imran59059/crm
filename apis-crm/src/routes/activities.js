const express = require('express');
const router = express.Router();
const activityController = require('../controllers/activityController');
const authMiddleware = require('../middleware/auth');
const setTenantContext = require('../middleware/tenantContext');
const { validate, logActivitySchema } = require('../validators/schemas');

router.use(authMiddleware);
router.use(setTenantContext);

// STEP 15: Log Activities
router.post('/', validate(logActivitySchema), activityController.logActivity);
router.post('/send-email', activityController.sendEmailActivity);
router.get('/lead/:lead_id', activityController.getActivitiesByLead);
router.put('/:id', activityController.updateActivity);
router.delete('/:id', activityController.deleteActivity);

module.exports = router;
