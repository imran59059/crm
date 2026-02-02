const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
async function work() {
    try {
        const res = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name = 'users'");
        console.log('Columns in users:', res.rows.map(r => r.column_name));

        const tables = await pool.query("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'");
        console.log('Tables:', tables.rows.map(r => r.table_name));

        const sample = await pool.query("SELECT owner_id, owner_name FROM leads WHERE owner_id IS NOT NULL LIMIT 1");
        console.log('Sample lead owner:', sample.rows[0]);

    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}
work();
