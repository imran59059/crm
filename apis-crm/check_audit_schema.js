const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
async function work() {
    try {
        const cols = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'audit_logs' ORDER BY ordinal_position");
        console.log('Audit Logs columns:', cols.rows);
    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}
work();
