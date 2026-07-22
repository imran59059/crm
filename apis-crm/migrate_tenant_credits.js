const pool = require('./src/config/database');

const migrateCreditsToTenant = async () => {
    try {
        console.log('⏳ Starting Tenant Credits Migration...');

        const query = `
            BEGIN;

            -- 1. Add is_platform_admin to users
            ALTER TABLE users ADD COLUMN IF NOT EXISTS is_platform_admin BOOLEAN DEFAULT false;

            -- 2. Drop user_credits and create tenant_credits
            DROP TABLE IF EXISTS user_credits CASCADE;
            
            CREATE TABLE IF NOT EXISTS tenant_credits (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                tenant_id UUID NOT NULL UNIQUE REFERENCES tenants(id) ON DELETE CASCADE,
                credit_balance INTEGER NOT NULL DEFAULT 0,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            -- 3. Modify credit_logs to link to tenant_id
            -- Since existing data might be broken, we can clear credit_logs or add tenant_id
            -- We'll clear the table to be safe since it's dev, and add tenant_id.
            TRUNCATE TABLE credit_logs;

            ALTER TABLE credit_logs ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE;
            ALTER TABLE credit_logs ALTER COLUMN tenant_id SET NOT NULL;
            
            -- Keep user_id in credit_logs as optional (who triggered the log)
            ALTER TABLE credit_logs ALTER COLUMN user_id DROP NOT NULL;

            COMMIT;
        `;

        await pool.query(query);
        console.log('✅ Migration to Tenant Credits completed successfully.');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error during migration:', error);
        process.exit(1);
    }
};

migrateCreditsToTenant();
