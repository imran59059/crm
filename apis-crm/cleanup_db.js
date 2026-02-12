const pool = require('./src/config/database');

async function cleanup() {
    try {
        console.log('Starting database cleanup...');

        // Drop column
        await pool.query('ALTER TABLE lead_statuses DROP COLUMN IF EXISTS status_category');
        console.log('Dropped status_category column.');

        // Drop enum type
        await pool.query('DROP TYPE IF EXISTS status_category_enum');
        console.log('Dropped status_category_enum type.');

        console.log('Database cleanup completed successfully.');
    } catch (error) {
        console.error('Cleanup failed:', error);
    } finally {
        await pool.end();
    }
}

cleanup();
