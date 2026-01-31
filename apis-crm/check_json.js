const { Pool } = require('pg');

const pool = new Pool({
    host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456'
});

const tenantId = 'ea130902-9067-4844-88da-e2f100bf975b';

async function check() {
    const res = await pool.query("SELECT source, status, lead_quality, COUNT(*) FROM leads WHERE tenant_id = $1 GROUP BY source, status, lead_quality", [tenantId]);
    console.log(JSON.stringify(res.rows, null, 2));
    await pool.end();
}
check();
