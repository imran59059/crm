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

        breakdown.rows.forEach(row => {
            console.log(`Source: ${row.source.padEnd(20)} | Status: ${row.status.padEnd(10)} | Quality: ${row.lead_quality.padEnd(10)} | Count: ${row.count}`);
        });

    } catch (err) {
        console.error(err);
    } finally {
        await pool.end();
    }
}

check();
