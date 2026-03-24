const express = require('express');
const router = express.Router();
const supportController = require('../controllers/supportController');
const authMiddleware = require('../middleware/auth');
const setTenantContext = require('../middleware/tenantContext');
const { validate, createTicketSchema, createPublicTicketSchema } = require('../validators/schemas');

// Public route for website ticket creation (No auth required)
router.post('/public/:tenant_id', validate(createPublicTicketSchema), supportController.createPublicTicket);

router.use(authMiddleware);
router.use(setTenantContext);

// STEP 17: Create Ticket
router.post('/tickets', validate(createTicketSchema), supportController.createTicket);
router.get('/tickets', supportController.getAllTickets);
router.get('/tickets/:id', supportController.getTicketById);
router.patch('/tickets/:id', supportController.updateTicket);
router.delete('/tickets/:id', supportController.deleteTicket);
router.get('/tickets/:id/activities', supportController.getTicketActivities);

module.exports = router;
