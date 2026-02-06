const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
async function work() {
    try {
        const res = await pool.query("SELECT * FROM audit_logs LIMIT 5");
        console.log('Audit Logs Sample:', JSON.stringify(res.rows, null, 2));
    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}
work();
