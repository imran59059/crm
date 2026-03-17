const express = require('express');
const router = express.Router();
const supportController = require('../controllers/supportController');
const authMiddleware = require('../middleware/auth');
const setTenantContext = require('../middleware/tenantContext');
const { validate, createTicketSchema } = require('../validators/schemas');

router.use(authMiddleware);
router.use(setTenantContext);

// STEP 17: Create Ticket
router.post('/tickets', validate(createTicketSchema), supportController.createTicket);
router.get('/tickets', supportController.getAllTickets);

module.exports = router;
