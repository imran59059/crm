const app = require('./src/app');
const config = require('./src/config/config');
const pool = require('./src/config/database');

const PORT = config.port;

// Start Server
app.listen(PORT, '0.0.0.0', () => {
  console.log(`
  ╔═══════════════════════════════════════╗
  ║   🚀 CRM API Server Started           ║
  ║   📡 Port: ${PORT}                       ║
  ║   🌍 Environment: ${config.nodeEnv}    ║
  ║   📚 API Docs: http://localhost:${PORT}  ║
  ╚═══════════════════════════════════════╝
  `);
});

// Graceful Shutdown
process.on('SIGTERM', async () => {
  console.log('⏳ SIGTERM received. Shutting down gracefully...');
  await pool.end();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('\n⏳ SIGINT received. Shutting down gracefully...');
  await pool.end();
  process.exit(0);
});
