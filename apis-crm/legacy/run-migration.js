const pool = require('./src/config/database');
const fs = require('fs');
const path = require('path');

async function runMigration() {
    try {
        const sqlPath = path.join(__dirname, 'add-campaign-id.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        console.log('Running migration: ADD campaign_id...');
        await pool.query(sql);
        console.log('✅ Migration successful!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
}

runMigration();
