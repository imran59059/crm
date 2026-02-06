const pool = require('./src/config/database');

async function checkSchema() {
    try {
        console.log('--- pipeline_stages table ---');
        const stagesRes = await pool.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'pipeline_stages'
        `);
        console.table(stagesRes.rows);

        console.log('\n--- deals table ---');
        const dealsRes = await pool.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'deals'
        `);
        console.table(dealsRes.rows);

        process.exit(0);
    } catch (error) {
        console.error('Error:', error);
        process.exit(1);
    }
}

checkSchema();
