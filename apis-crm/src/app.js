const express = require('express');
const cors = require('cors');
const config = require('./config/config');
const { errorHandler } = require('./utils/errorHandler');

// Import Routes
const systemRoutes = require('./routes/system');
const emailTraceRoutes = require('./routes/emailTrace');
const authRoutes = require('./routes/auth');
const configRoutes = require('./routes/config');
const userRoutes = require('./routes/users');
const inventoryRoutes = require('./routes/inventory');
const salesRoutes = require('./routes/sales');
const marketingRoutes = require('./routes/marketing');
const leadRoutes = require('./routes/leads');
const creditRoutes = require('./routes/credits'); // NEW
const contactRoutes = require('./routes/contacts'); // NEW
const activityRoutes = require('./routes/activities');
const supportRoutes = require('./routes/support');
const adminRoutes = require('./routes/admin');
const customerRoutes = require('./routes/customers');
const scoringRoutes = require('./routes/scoring');
const statusRoutes = require('./routes/statuses');
const auditRoutes = require('./routes/audit');
const bullBoardAdapter = require('./config/bullBoard');

const app = express();

// Middleware
app.use(cors({
  origin: [
    'https://alpha.crm.wazo.one',
    'https://www.alpha.crm.wazo.one',
    'https://main.d3a1d5ganvrhmx.amplifyapp.com',
    'http://localhost:3000',
    'http://192.168.1.17:3000',
    'http://192.168.1.17:5000',
    'http://172.20.10.4:3000',
    'http://172.20.10.4:5000',
    'http://10.168.59.72:5000',
    'http://192.168.1.31:3000',
    'http://192.168.1.31:3001',
    'http://192.168.1.31:5000',
    'http://127.0.0.1:3000'
  ],
  credentials: true
}));
app.use(express.json({ limit: config.requestBodyLimit }));
app.use(express.urlencoded({ extended: true, limit: config.requestBodyLimit }));

// Health Check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'CRM API is running',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/system', systemRoutes);
app.use('/api/email', emailTraceRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/config', configRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tenants', require('./routes/tenants')); // NEW
app.use('/api/permissions', require('./routes/permissions')); // NEW
app.use('/api/roles', require('./routes/roles')); // NEW - Role Management
app.use('/api/inventory', inventoryRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/marketing', marketingRoutes);
app.use('/api/credits', creditRoutes); // NEW
app.use('/api/leads', leadRoutes);
app.use('/api/contacts', contactRoutes); // NEW
app.use('/api/activities', activityRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/companies', require('./routes/companies'));
app.use('/api/person', require('./routes/person'));
app.use('/api/scoring', scoringRoutes);
app.use('/api/statuses', statusRoutes);
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/smtp', require('./routes/smtp'));
app.use('/api/sequences', require('./routes/sequences'));
app.use('/api/audit', auditRoutes);

// Monitoring - Bull-board
app.use('/admin/queues', bullBoardAdapter.getRouter());

// 404 Handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
});

// Global Error Handler
app.use(errorHandler);

module.exports = app;
