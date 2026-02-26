const express = require('express');
const router = express.Router();
const marketingController = require('../controllers/marketingController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');
const setTenantContext = require('../middleware/tenantContext');
const { validate, createCampaignSchema, updateCampaignSchema } = require('../validators/schemas');

router.use(authMiddleware);
router.use(setTenantContext);

// STEP 10: Create Campaign
router.post('/campaigns', rbacMiddleware('manage_campaigns'), validate(createCampaignSchema), marketingController.createCampaign);
router.get('/campaigns', rbacMiddleware('view_campaigns'), marketingController.getCampaigns);
router.get('/campaigns/:id', rbacMiddleware('view_campaigns'), marketingController.getCampaignById);
router.put('/campaigns/:id', rbacMiddleware('manage_campaigns'), validate(updateCampaignSchema), marketingController.updateCampaign);
router.delete('/campaigns/:id', rbacMiddleware('manage_campaigns'), marketingController.deleteCampaign);

// Campaign Targets
router.get('/target-options', rbacMiddleware('manage_campaigns'), marketingController.getTargetOptions);
router.get('/campaigns/:id/targets', rbacMiddleware('view_campaigns'), marketingController.getCampaignTargets);
router.post('/campaigns/:id/targets', rbacMiddleware('manage_campaigns'), marketingController.addCampaignTarget);
router.post('/campaigns/:id/bulk-targets', rbacMiddleware('manage_campaigns'), marketingController.bulkAddCampaignTargets);
router.delete('/campaigns/:id/targets/:target_id', rbacMiddleware('manage_campaigns'), marketingController.removeCampaignTarget);

module.exports = router;
