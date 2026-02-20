const pool = require('./src/config/database');
async function check() {
    const res = await pool.query("SELECT data_type FROM information_schema.columns WHERE table_name = 'sequence_enrollments' AND column_name = 'id'");
    console.log(JSON.stringify(res.rows));
    process.exit(0);
}
check();
