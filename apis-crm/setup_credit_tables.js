const pool = require('./src/config/database');

const createCreditTables = async () => {
    try {
        console.log('⏳ Creating credit management tables...');

        const query = `
            -- 1. user_credits table
            CREATE TABLE IF NOT EXISTS user_credits (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
                credit_balance INTEGER NOT NULL DEFAULT 0,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            -- 2. credit_logs table
            CREATE TABLE IF NOT EXISTS credit_logs (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                amount INTEGER NOT NULL,
                transaction_type VARCHAR(50) NOT NULL,
                description TEXT,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );

            -- 3. service_pricing table
            CREATE TABLE IF NOT EXISTS service_pricing (
                id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
                service_name VARCHAR(100) NOT NULL UNIQUE,
                cost_in_credits INTEGER NOT NULL,
                is_active BOOLEAN NOT NULL DEFAULT true,
                created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
            );
        `;

        await pool.query(query);
        console.log('✅ All credit management tables (user_credits, credit_logs, service_pricing) created successfully.');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error creating credit management tables:', error);
        process.exit(1);
    }
};

createCreditTables();
