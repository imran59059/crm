const pool = require('./src/config/database');
async function setupLogs() {
    try {
        await pool.query(`
      CREATE TABLE IF NOT EXISTS sequence_logs (
        id SERIAL PRIMARY KEY,
        enrollment_id UUID REFERENCES sequence_enrollments(id) ON DELETE CASCADE,
        step_id UUID REFERENCES sequence_steps(id),
        event_type VARCHAR(50), -- opened
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
        console.log('✅ Created sequence_logs table');
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}
setupLogs();
