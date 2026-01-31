const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
const tenantId = 'ea130902-9067-4844-88da-e2f100bf975b';
async function check() {
    const res = await pool.query("SELECT COUNT(*) FROM leads WHERE tenant_id = $1 AND status = 'qualified' AND disqualified_at IS NOT NULL", [tenantId]);
    console.log("Qualified but Disqualified count:", res.rows[0].count);
    await pool.end();
}
check();
