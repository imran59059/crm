const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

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
        console.log('Starting Advanced Lead Scoring migration...');

        const sqlPath = path.join(__dirname, 'add-advanced-scoring.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        await client.query('BEGIN');
        await client.query(sql);
        await client.query('COMMIT');

        console.log('Migration completed successfully.');

        // Check columns to verify
        const res = await client.query(`
            SELECT column_name, data_type 
            FROM information_schema.columns 
            WHERE table_name = 'leads' AND column_name IN ('last_scored_at', 'scoring_type');
        `);
        console.log('Leads table columns updated:', res.rows);

        const resRules = await client.query(`
            SELECT table_name FROM information_schema.tables WHERE table_name = 'scoring_rules';
        `);
        console.log('Scoring rules table exists:', resRules.rows.length > 0);

    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Migration failed:', err);
    } finally {
        client.release();
        await pool.end();
    }
}

migrate();
