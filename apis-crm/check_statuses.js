const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
async function work() {
    try {
        const res = await pool.query("SELECT value, label, order_index FROM lead_statuses ORDER BY order_index");
        console.log('Lead Statuses:', res.rows);
    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}
work();
