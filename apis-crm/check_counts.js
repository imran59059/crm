const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
const tenantId = 'ea130902-9067-4844-88da-e2f100bf975b';
async function check() {
    const q1 = await pool.query("SELECT COUNT(*) FROM leads WHERE status = 'qualified'", []);
    const q2 = await pool.query("SELECT COUNT(*) FROM leads WHERE status = '''qualified'''", []);
    console.log("Status = qualified (no quotes):", q1.rows[0].count);
    console.log("Status = 'qualified' (with quotes):", q2.rows[0].count);

    const q3 = await pool.query("SELECT COUNT(*) FROM leads WHERE lead_quality = 'warm'", []);
    const q4 = await pool.query("SELECT COUNT(*) FROM leads WHERE lead_quality = '''warm'''", []);
    console.log("Quality = warm (no quotes):", q3.rows[0].count);
    console.log("Quality = 'warm' (with quotes):", q4.rows[0].count);
    await pool.end();
}
check();
