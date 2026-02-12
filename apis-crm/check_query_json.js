const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
const tenantId = 'ea130902-9067-4844-88da-e2f100bf975b';
async function check() {
    const query = `
        SELECT 
            l.source,
            COUNT(l.id) as total_leads,
            SUM(CASE WHEN LOWER(ls.label) LIKE '%won%' OR LOWER(ls.value) LIKE '%won%' OR LOWER(ls.label) LIKE '%convert%' OR LOWER(l.status) LIKE '%won%' OR LOWER(l.status) LIKE '%convert%' THEN 1 ELSE 0 END) as converted_leads
        FROM leads l
        LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
        WHERE l.tenant_id = $1
        GROUP BY l.source
    `;
    const res = await pool.query(query, [tenantId]);
    console.log(JSON.stringify(res.rows, null, 2));
    await pool.end();
}
check();
