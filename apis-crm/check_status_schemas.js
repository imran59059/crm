const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
async function work() {
    try {
        const tables = ['lead_statuses', 'lead_status_overrides'];
        for (const table of tables) {
            const res = await pool.query(`SELECT column_name, data_type FROM information_schema.columns WHERE table_name = $1`, [table]);
            console.log(`Schema for ${table}:`, res.rows);
        }

        // Sample data to understand how they are linked
        const sample_ls = await pool.query("SELECT * FROM lead_statuses LIMIT 2");
        console.log('Sample lead_statuses:', sample_ls.rows);

        const sample_lso = await pool.query("SELECT * FROM lead_status_overrides LIMIT 2");
        console.log('Sample lead_status_overrides:', sample_lso.rows);
    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}
work();
