const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'crm_4',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '123456'
});

async function main() {
  try {
    console.log('Adding column "sub_status" to "leads" table if not exists...');
    await pool.query(`
      ALTER TABLE leads 
      ADD COLUMN IF NOT EXISTS sub_status VARCHAR(50);
    `);
    console.log('Column "sub_status" added successfully!');
  } catch (err) {
    console.error('Error adding column:', err);
  } finally {
    await pool.end();
  }
}

main();
