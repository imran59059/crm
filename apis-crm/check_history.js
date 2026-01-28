const pool = require('./src/config/database');

async function check() {
    try {
        console.log("--- Schema Verification ---");
        const leadsCols = await pool.query(`
            SELECT column_name FROM information_schema.columns 
            WHERE table_name = 'leads' 
            AND column_name IN ('disqualification_reason', 'disqualified_at')
        `);
        leadsCols.rows.forEach(r => console.log(`Leads Table Column: ${r.column_name}`));

        console.log("\n--- Audit Logs (Last 48 Hours Summary) ---");
        const logs = await pool.query(`
            SELECT created_at::date as date, action, entity_table, COUNT(*) 
            FROM audit_logs 
            WHERE created_at >= NOW() - INTERVAL '2 days'
            GROUP BY created_at::date, action, entity_table
            ORDER BY date DESC, count DESC
        `);
        logs.rows.forEach(r => console.log(`${r.date.toISOString().split('T')[0]} | ${r.action} on ${r.entity_table} | Count: ${r.count}`));

    } catch (err) {
        console.error(err);
    } finally {
        process.exit();
    }
}

check();
