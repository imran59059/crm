const pool = require('./src/config/database');

async function migrate() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        console.log('Adding stage_category to pipeline_stages...');
        await client.query(`
            ALTER TABLE pipeline_stages 
            ADD COLUMN IF NOT EXISTS stage_category VARCHAR(50) DEFAULT 'QUALIFICATION'
        `);

        console.log('Adding tracking columns to deals...');
        await client.query(`
            ALTER TABLE deals 
            ADD COLUMN IF NOT EXISTS won_at TIMESTAMP,
            ADD COLUMN IF NOT EXISTS lost_at TIMESTAMP,
            ADD COLUMN IF NOT EXISTS loss_reason TEXT
        `);

        console.log('Creating deal_stage_history table...');
        await client.query(`
            CREATE TABLE IF NOT EXISTS deal_stage_history (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id UUID NOT NULL,
                deal_id UUID NOT NULL REFERENCES deals(id) ON DELETE CASCADE,
                old_stage_id UUID REFERENCES pipeline_stages(id),
                new_stage_id UUID NOT NULL REFERENCES pipeline_stages(id),
                moved_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                moved_by UUID REFERENCES users(id)
            )
        `);

        await client.query('COMMIT');
        console.log('✅ Migration successful');
        process.exit(0);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Migration failed:', error);
        process.exit(1);
    } finally {
        client.release();
    }
}

migrate();
