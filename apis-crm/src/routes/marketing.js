const express = require('express');
const router = express.Router();
const marketingController = require('../controllers/marketingController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');
const setTenantContext = require('../middleware/tenantContext');
const { validate, createCampaignSchema } = require('../validators/schemas');

router.use(authMiddleware);
router.use(setTenantContext);

// STEP 10: Create Campaign
router.post('/campaigns', rbacMiddleware('manage_campaigns'), validate(createCampaignSchema), marketingController.createCampaign);

module.exports = router;
