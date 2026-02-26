const pool = require('./src/config/database');

async function debugSequence() {
    try {
        const seqRes = await pool.query('SELECT id, name FROM email_sequences ORDER BY updated_at DESC LIMIT 1');
        const seq = seqRes.rows[0];
        console.log(`Sequence: ${seq.name} (${seq.id})`);

        const steps = await pool.query('SELECT * FROM sequence_steps WHERE sequence_id = $1 ORDER BY order_index', [seq.id]);
        console.log('Steps:');
        steps.rows.forEach(s => {
            console.log(`- Step ${s.order_index}: ${s.step_type} (ID: ${s.id})`);
        });

        const enrollments = await pool.query(`
            SELECT se.id, se.lead_id, se.status, se.current_step_id, c.email 
            FROM sequence_enrollments se 
            LEFT JOIN contacts c ON se.lead_id = c.id 
            WHERE se.sequence_id = $1
        `, [seq.id]);

        console.log('Enrollments:');
        enrollments.rows.forEach(e => {
            console.log(`- ${e.email || e.lead_id}: Status=${e.status}, CurrentStepID=${e.current_step_id}`);
        });

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

debugSequence();
