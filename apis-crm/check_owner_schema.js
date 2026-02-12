const { Pool } = require('pg');
const pool = new Pool({ host: 'localhost', port: 5432, database: 'crm_4', user: 'postgres', password: '123456' });
async function work() {
    try {
        const actCols = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'activities' ORDER BY ordinal_position");
        console.log('Activities columns:', actCols.rows);

        const auditCols = await pool.query("SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'audit_logs' ORDER BY ordinal_position");
        console.log('Audit Logs columns:', auditCols.rows);

        const sampleAct = await pool.query("SELECT * FROM activities LIMIT 3");
        console.log('Sample Activities:', sampleAct.rows);

        const sampleAudit = await pool.query("SELECT * FROM audit_logs LIMIT 3");
        console.log('Sample Audit Logs:', sampleAudit.rows);

    } catch (e) {
        console.error(e);
    } finally {
        await pool.end();
    }
}
work();
