const express = require('express');
const router = express.Router();
const salesController = require('../controllers/salesController');
const authMiddleware = require('../middleware/auth');
const rbacMiddleware = require('../middleware/rbac');
const setTenantContext = require('../middleware/tenantContext');
const { validate, setSalesGoalSchema, createDealSchema, addDealProductSchema, updateDealStageSchema } = require('../validators/schemas');

router.use(authMiddleware);
router.use(setTenantContext);

// STEP 9: Set Sales Goals
router.post('/goals', rbacMiddleware('manage_users'), validate(setSalesGoalSchema), salesController.setSalesGoal);
router.get('/owners', rbacMiddleware('view_deals'), salesController.getAvailableOwners);

// STEP 13: Create Deal
router.get('/deals', rbacMiddleware('view_deals'), salesController.getDeals);
router.post('/deals', rbacMiddleware('create_deal'), validate(createDealSchema), salesController.createDeal);

// STEP 14: Add Products to Deal
router.post('/deals/:id/items', rbacMiddleware('create_deal'), validate(addDealProductSchema), salesController.addDealProducts);

// Pipelines & Stages
router.get('/pipelines', rbacMiddleware('view_deals'), salesController.getPipelines);
router.post('/pipelines', rbacMiddleware('create_deal'), salesController.createPipeline);
router.put('/pipelines/:id', rbacMiddleware('create_deal'), salesController.updatePipeline);
router.post('/pipelines/:pipelineId/stages', rbacMiddleware('create_stage'), salesController.createPipelineStage);
router.put('/pipelines/stages/:id', rbacMiddleware('edit_stage'), salesController.updatePipelineStage);
router.delete('/pipelines/stages/:id', rbacMiddleware('delete_stage'), salesController.deletePipelineStage);

// STEP 16: Update Deal Stage
router.patch('/deals/:id/stage', rbacMiddleware(['create_deal', 'manage_all_deals', 'move_own_deals', 'edit_all_deals', 'edit_deal']), validate(updateDealStageSchema), salesController.updateDealStage);

// Export
router.get('/deals/export', rbacMiddleware('export_deals'), salesController.exportDeals);

// General Deal Management
router.get('/deals/:id', rbacMiddleware('view_deals'), salesController.getDealById);
router.put('/deals/:id', rbacMiddleware(['edit_deal', 'edit_all_deals', 'assign_deal', 'assign_all_deals']), salesController.updateDeal);
router.delete('/deals/:id', rbacMiddleware(['delete_deal', 'delete_all_deals']), salesController.deleteDeal);

module.exports = router;
