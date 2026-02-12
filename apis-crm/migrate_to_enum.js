const pool = require('./src/config/database');

async function migrateToEnum() {
    try {
        console.log('Starting migration to ENUM...');

        // 1. Create the ENUM type
        await pool.query(`
            DO $$ BEGIN
                CREATE TYPE status_category_enum AS ENUM (
                    'OPEN', 
                    'WORKING', 
                    'DISQUALIFIED', 
                    'CONVERTED', 
                    'ON_HOLD_NURTURING', 
                    'UNQUALIFIED'
                );
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);
        console.log('ENUM type created.');

        // 2. Change column type
        // Note: Using 'USING status_category::status_category_enum' handles the conversion
        await pool.query(`
            ALTER TABLE lead_statuses 
            ALTER COLUMN status_category DROP DEFAULT,
            ALTER COLUMN status_category TYPE status_category_enum USING status_category::status_category_enum,
            ALTER COLUMN status_category SET DEFAULT 'OPEN';
        `);
        console.log('Column status_category changed to status_category_enum.');

        process.exit(0);
    } catch (e) {
        console.error('Migration failed:', e);
        process.exit(1);
    }
}

migrateToEnum();
