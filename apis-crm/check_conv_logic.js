const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
const tenantId = 'ea130902-9067-4844-88da-e2f100bf975b';
async function check() {
    const res = await pool.query(`
        SELECT 
            status, 
            COUNT(*) as count,
            (LOWER(status) LIKE '%won%' OR LOWER(status) LIKE '%convert%') as matches_logic
        FROM leads 
        WHERE tenant_id = $1 
        GROUP BY status
    `, [tenantId]);
    console.table(res.rows);
    await pool.end();
}
check();
