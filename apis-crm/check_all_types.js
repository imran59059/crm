const pool = require('./src/config/database');
async function check() {
    const res = await pool.query("SELECT table_name, column_name, data_type FROM information_schema.columns WHERE table_name IN ('email_sequences', 'sequence_steps', 'sequence_enrollments') AND column_name = 'id'");
    console.log(JSON.stringify(res.rows, null, 2));
    process.exit(0);
}
check();
