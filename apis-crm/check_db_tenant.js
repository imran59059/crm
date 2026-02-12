const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost',
    port: 5432,
    database: 'crm_4',
    user: 'postgres',
    password: '123456'
});

const tenantId = 'ea130902-9067-4844-88da-e2f100bf975b';

async function check() {
    try {
        console.log(`--- Leads for Tenant: ${tenantId} ---`);
        const total = await pool.query('SELECT COUNT(*) FROM leads WHERE tenant_id = $1', [tenantId]);
        console.log("Total:", total.rows[0].count);

        console.log("\n--- Source Breakdown ---");
        const breakdown = await pool.query(`
            SELECT 
                COALESCE(source, 'Unknown') as source,
                status,
                lead_quality,
                COUNT(*) as count
            FROM leads 
            WHERE tenant_id = $1
            GROUP BY source, status, lead_quality
            ORDER BY source
        `, [tenantId]);
        console.table(breakdown.rows);

        console.log("\n--- Qualification Summary (CURRENT LOGIC) ---");
        // Logic: lead_quality IN ('warm', 'hot') OR status IN ('qualified', 'mql', 'sql', 'converted')
        const qualified = await pool.query(`
            SELECT 
                COALESCE(source, 'Unknown') as source,
                COUNT(*) as total,
                COUNT(*) FILTER (WHERE lead_quality IN ('warm', 'hot') OR status IN ('qualified', 'mql', 'sql', 'converted')) as qualified
            FROM leads
            WHERE tenant_id = $1
            GROUP BY source
            ORDER BY total DESC
        `, [tenantId]);
        console.table(qualified.rows);

    } catch (err) {
        console.error(err);
    } finally {
        await pool.end();
    }
}

check();
