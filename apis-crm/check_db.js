const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'crm_4',
    user: 'postgres',
    password: '123456'
});

async function check() {
    try {
        console.log("--- Total Leads ---");
        const total = await pool.query('SELECT COUNT(*) FROM leads');
        console.log(total.rows[0]);

        console.log("\n--- Breakdown by Source, Status, Quality ---");
        const breakdown = await pool.query(`
            SELECT 
                source, 
                status, 
                lead_quality, 
                COUNT(*) as count 
            FROM leads 
            GROUP BY source, status, lead_quality 
            ORDER BY source
        `);
        console.table(breakdown.rows);

        console.log("\n--- Qualification Check (Using current logic) ---");
        const qualified = await pool.query(`
            SELECT 
                source,
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE lead_quality IN ('warm', 'hot') OR status IN ('qualified', 'mql', 'sql', 'converted')) as qualified
            FROM leads
            GROUP BY source
        `);
        console.table(qualified.rows);

    } catch (err) {
        console.error(err);
    } finally {
        await pool.end();
    }
}

check();
