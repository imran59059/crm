const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
async function work() {
    try {
        const res = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
        console.log(res.rows.map(r => r.table_name));
    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}
work();
