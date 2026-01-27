const express = require('express');
const router = express.Router();
const scoringController = require('../controllers/scoringController');
const authMiddleware = require('../middleware/auth');
const setTenantContext = require('../middleware/tenantContext');

// Lead scoring routes
router.use(authMiddleware);
router.use(setTenantContext);

// Scoring Rules
router.get('/rules', scoringController.getScoringRules);
router.post('/rules', scoringController.createScoringRule);
router.put('/rules/:id', scoringController.updateScoringRule);
router.delete('/rules/:id', scoringController.deleteScoringRule);
router.post('/recalculate', scoringController.triggerRecalculate);
router.patch('/rules/global/:rule_id', scoringController.toggleGlobalRule);

router.post('/:id/score', scoringController.addLeadScore);
router.get('/:id/score', scoringController.getLeadScoreHistory);

module.exports = router;
