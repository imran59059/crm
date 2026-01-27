const { Pool } = require('pg');
require('dotenv').config({ path: 'd:/Development/wazo/crm/crm/apis-crm/.env' });

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function migrate() {
    const client = await pool.connect();
    try {
        console.log('Starting migration...');

        // Create lead_scores table
        await client.query(`
      CREATE TABLE IF NOT EXISTS lead_scores (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL REFERENCES tenants(id),
          lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
          agent_id UUID REFERENCES users(id),
          framework_type VARCHAR(20) NOT NULL,
          score INT NOT NULL DEFAULT 0,
          data JSONB NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      )
    `);

        // Add scoring columns to leads table
        await client.query('ALTER TABLE leads ADD COLUMN IF NOT EXISTS current_score INT DEFAULT 0');
        await client.query('ALTER TABLE leads ADD COLUMN IF NOT EXISTS lead_quality VARCHAR(20) DEFAULT \'cold\'');

        // Add indices
        await client.query('CREATE INDEX IF NOT EXISTS idx_lead_scores_lead_id ON lead_scores(lead_id)');
        await client.query('CREATE INDEX IF NOT EXISTS idx_leads_current_score ON leads(current_score)');

        console.log('Migration completed successfully.');
    } catch (error) {
        console.error('Migration failed:', error.message);
    } finally {
        client.release();
        await pool.end();
    }
}

migrate();
