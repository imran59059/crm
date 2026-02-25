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
        console.log('Creating Lead Lists and Campaign Targets tables...');

        // 1. Create lead_lists table
        await pool.query(`
      CREATE TABLE IF NOT EXISTS lead_lists (
        id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
        tenant_id uuid NOT NULL,
        name character varying(100) NOT NULL,
        description text,
        created_by uuid,
        created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
        updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP
      )
    `);

        // 2. Create lead_list_members table
        await pool.query(`
      CREATE TABLE IF NOT EXISTS lead_list_members (
        id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
        list_id uuid NOT NULL REFERENCES lead_lists(id) ON DELETE CASCADE,
        lead_id uuid NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
        created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(list_id, lead_id)
      )
    `);

        // 3. Create campaign_targets table
        // target_type: 'LeadList', 'ContactList', 'Lead', 'Contact'
        await pool.query(`
      CREATE TABLE IF NOT EXISTS campaign_targets (
        id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
        tenant_id uuid NOT NULL,
        campaign_id uuid NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
        target_id uuid NOT NULL,
        target_type character varying(50) NOT NULL, 
        created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(campaign_id, target_id, target_type)
      )
    `);

        console.log('Migration completed successfully.');
    } catch (err) {
        console.error('Migration failed:', err.message);
    } finally {
        await pool.end();
    }
}

migrate();
