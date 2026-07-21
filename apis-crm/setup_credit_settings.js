const pool = require('./src/config/database');

const query = `
CREATE TABLE IF NOT EXISTS credit_settings (
    key VARCHAR(255) PRIMARY KEY, 
    value VARCHAR(255) NOT NULL, 
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO credit_settings (key, value) VALUES ('EXCHANGE_RATE', '1') ON CONFLICT (key) DO NOTHING;
`;

pool.query(query).then(() => {
    console.log('Settings created');
    process.exit(0);
}).catch(console.error);
