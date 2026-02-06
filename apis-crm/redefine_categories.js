const pool = require('./src/config/database');

async function redefineCategories() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        console.log('Dropping existing constraint...');
        await client.query(`
            ALTER TABLE pipeline_stages 
            DROP CONSTRAINT IF EXISTS pipeline_stages_stage_category_check
        `);

        console.log('Remapping categories to Open, Closed Won, Closed Lost...');

        // Map Won -> Closed Won
        await client.query(`
            UPDATE pipeline_stages 
            SET stage_category = 'Closed Won' 
            WHERE stage_category IN ('Won', 'Closed Won') OR name ILIKE 'Won' OR name ILIKE 'Closed Won' OR name ILIKE 'Success'
        `);

        // Map Lost -> Closed Lost
        await client.query(`
            UPDATE pipeline_stages 
            SET stage_category = 'Closed Lost' 
            WHERE stage_category IN ('Lost', 'Closed Lost') OR name ILIKE 'Lost' OR name ILIKE 'Closed Lost' OR name ILIKE 'Failed' OR name ILIKE 'Cancelled'
        `);

        // Map everything else -> Open
        await client.query(`
            UPDATE pipeline_stages 
            SET stage_category = 'Open' 
            WHERE stage_category NOT IN ('Closed Won', 'Closed Lost') OR stage_category IS NULL
        `);

        console.log('Adding new CHECK constraint...');
        await client.query(`
            ALTER TABLE pipeline_stages 
            ADD CONSTRAINT pipeline_stages_stage_category_check 
            CHECK (stage_category IN ('Open', 'Closed Won', 'Closed Lost'))
        `);

        console.log('Updating default value...');
        await client.query(`
            ALTER TABLE pipeline_stages 
            ALTER COLUMN stage_category SET DEFAULT 'Open'
        `);

        await client.query('COMMIT');
        console.log('✅ Categories redefined successfully to Open, Closed Won, Closed Lost.');
        process.exit(0);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Failed:', error);
        process.exit(1);
    } finally {
        client.release();
    }
}

redefineCategories();
