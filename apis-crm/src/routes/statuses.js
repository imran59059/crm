const express = require('express');
const router = express.Router();
const statusController = require('../controllers/statusController');
const auth = require('../middleware/auth');

router.use(auth);

router.get('/', statusController.getLeadStatuses);
router.post('/', statusController.createLeadStatus);
router.put('/:id', statusController.updateLeadStatus);
router.delete('/:id', statusController.deleteLeadStatus);

module.exports = router;
