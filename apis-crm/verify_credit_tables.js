const pool = require('./src/config/database');

const verifyTables = async () => {
    try {
        const query = `
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name IN ('user_credits', 'credit_logs', 'service_pricing');
        `;
        const res = await pool.query(query);
        console.log("Found tables:", res.rows.map(r => r.table_name));
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};

verifyTables();
