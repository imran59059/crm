const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: process.env.DB_PORT,
});

async function migrate() {
    try {
        console.log('Modifying campaign_targets table to support lead segments...');

        // 1. Make target_id nullable
        await pool.query('ALTER TABLE campaign_targets ALTER COLUMN target_id DROP NOT NULL');

        // 2. Add target_value column
        await pool.query(`
      ALTER TABLE campaign_targets ADD COLUMN IF NOT EXISTS target_value character varying(100)
    `);

        // 3. Drop old unique constraint if it exists (it was campaign_id, target_id, target_type)
        // We need a more flexible unique constraint
        await pool.query('ALTER TABLE campaign_targets DROP CONSTRAINT IF EXISTS campaign_targets_campaign_id_target_id_target_type_key');

        // 4. Add new unique constraint
        // Using COALESCE for target_id and target_value to handle nulls in unique check
        await pool.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_targets_unique 
      ON campaign_targets (campaign_id, target_type, COALESCE(target_id, '00000000-0000-0000-0000-000000000000'), COALESCE(target_value, ''));
    `);

        console.log('Migration completed successfully.');
    } catch (err) {
        console.error('Migration failed:', err.message);
    } finally {
        await pool.end();
    }
}

migrate();
