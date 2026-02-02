const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
async function work() {
    try {
        const tid = '88888888-8888-4888-a888-888888888888'; // Tenant check

        // 1. Check leads with their current status
        const leads = await pool.query("SELECT id, status, first_name FROM leads ORDER BY created_at DESC LIMIT 20");
        console.log('Recent Leads Status:', leads.rows);

        // 2. Check if there are any leads marked as converted but having different internal status
        const convertedCheck = await pool.query("SELECT status, count(*) FROM leads GROUP BY status");
        console.log('Leads Status Distribution:', convertedCheck.rows);

        // 3. Check Audit Logs for a specific lead to see the transition during conversion
        if (leads.rows.length > 0) {
            const leadId = leads.rows[0].id;
            const logs = await pool.query("SELECT * FROM audit_logs WHERE entity_id = $1 ORDER BY created_at ASC", [leadId]);
            console.log(`Logs for Lead ${leadId}:`, logs.rows.map(l => ({ from: l.old_values?.status, to: l.new_values?.status, action: l.action })));
        }

    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}
work();
