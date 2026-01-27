const pool = require('./src/config/database');
const fs = require('fs');
const path = require('path');

async function runMigration() {
    try {
        const sqlPath = path.join(__dirname, 'setup-dynamic-statuses.sql');
        const sql = fs.readFileSync(sqlPath, 'utf8');

        console.log('Running migration: Dynamic Lead Statuses...');
        await pool.query(sql);
        console.log('✅ Migration successful!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Migration failed:', error.message);
        process.exit(1);
    }
}

runMigration();
