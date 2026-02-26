const pool = require('./src/config/database');

async function checkEmails() {
    try {
        const seqRes = await pool.query('SELECT id FROM email_sequences ORDER BY updated_at DESC LIMIT 1');
        const seqId = seqRes.rows[0].id;

        const enrollments = await pool.query(`
            SELECT se.lead_id, c.email as contact_email, l.email as lead_email, c.first_name, c.last_name
            FROM sequence_enrollments se
            LEFT JOIN contacts c ON se.lead_id = c.id
            LEFT JOIN leads l ON se.lead_id = l.id
            WHERE se.sequence_id = $1
        `, [seqId]);

        console.log('--- EMAIL AUDIT ---');
        enrollments.rows.forEach(r => {
            console.log(`LeadID: ${r.lead_id}`);
            console.log(`  Contact Email: ${r.contact_email}`);
            console.log(`  Lead Email: ${r.lead_email}`);
            console.log(`  Name: ${r.first_name} ${r.last_name}`);
        });

        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

checkEmails();
