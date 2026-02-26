const pool = require('./src/config/database');

async function debugEnrollment() {
    try {
        console.log('--- ENROLLMENT DEBUG ---');

        // 1. Get latest sequence
        const seqRes = await pool.query('SELECT id, name FROM email_sequences ORDER BY updated_at DESC LIMIT 1');
        if (seqRes.rows.length === 0) {
            console.log('No sequences found.');
            process.exit(0);
        }
        const seq = seqRes.rows[0];
        console.log(`Checking Sequence: ${seq.name} (${seq.id})`);

        // 2. Count current enrollments
        const enrollCount = await pool.query('SELECT COUNT(*) FROM sequence_enrollments WHERE sequence_id = $1', [seq.id]);
        console.log(`Total Enrollments in DB for this sequence: ${enrollCount.rows[0].count}`);

        // 3. Check contact status
        const details = await pool.query(`
            SELECT se.lead_id, se.status, se.created_at, c.email 
            FROM sequence_enrollments se
            LEFT JOIN contacts c ON se.lead_id = c.id
            WHERE se.sequence_id = $1
            ORDER BY se.created_at DESC
        `, [seq.id]);

        console.log('Recent Enrollments:');
        details.rows.forEach(r => {
            console.log(`- ${r.email || 'Lead ID: ' + r.lead_id}: ${r.status} (Enrolled at: ${r.created_at})`);
        });

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

debugEnrollment();
