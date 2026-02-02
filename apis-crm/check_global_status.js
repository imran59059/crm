const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
async function check() {
    const res = await pool.query("SELECT status, COUNT(*) FROM leads GROUP BY status", []);
    console.table(res.rows);
    await pool.end();
}
check();
