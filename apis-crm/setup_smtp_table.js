const pool = require('./src/config/database');

const createSmtpTable = async () => {
    try {
        const query = `
      CREATE TABLE IF NOT EXISTS smtp_configs (
        id SERIAL PRIMARY KEY,
        tenant_id INTEGER NOT NULL DEFAULT 1,
        provider_name VARCHAR(100),
        smtp_host VARCHAR(255) NOT NULL,
        smtp_port INTEGER NOT NULL,
        smtp_user VARCHAR(255) NOT NULL,
        smtp_pass TEXT NOT NULL,
        from_email VARCHAR(255) NOT NULL,
        from_name VARCHAR(255),
        encryption VARCHAR(20) DEFAULT 'tls',
        is_active BOOLEAN DEFAULT true,
        is_default BOOLEAN DEFAULT false,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
      );
    `;
        await pool.query(query);
        console.log('✅ smtp_configs table created or already exists.');
        process.exit(0);
    } catch (error) {
        console.error('❌ Error creating smtp_configs table:', error);
        process.exit(1);
    }
};

createSmtpTable();
