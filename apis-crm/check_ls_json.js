const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
const tenantId = 'ea130902-9067-4844-88da-e2f100bf975b';
async function check() {
    const res = await pool.query("SELECT * FROM lead_statuses WHERE tenant_id = $1 OR tenant_id IS NULL ORDER BY order_index", [tenantId]);
    console.log(JSON.stringify(res.rows, null, 2));
    await pool.end();
}
check();
