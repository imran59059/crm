const pool = require('./src/config/database');

async function checkLogs() {
    try {
        const res = await pool.query('SELECT * FROM sequence_logs ORDER BY created_at DESC LIMIT 20');
        console.log('--- SEQUENCE LOGS ---');
        res.rows.forEach(l => {
            console.log(`EnrollmentID: ${l.enrollment_id}, Event: ${l.event_type}, CreatedAt: ${l.created_at}`);
        });
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkLogs();
