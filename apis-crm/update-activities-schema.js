const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'crm_4',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '123456',
});

async function updateActivitiesSchema() {
  try {
    console.log('Updating activities schema...');
    
    // Check if ticket_id already exists
    const checkResult = await pool.query(`
      SELECT column_name 
      FROM information_schema.columns 
      WHERE table_name = 'activities' AND column_name = 'ticket_id'
    `);

    if (checkResult.rowCount === 0) {
      console.log('Adding ticket_id column to activities table...');
      await pool.query(`
        ALTER TABLE activities ADD COLUMN ticket_id UUID;
      `);
      console.log('ticket_id column added successfully.');
    } else {
      console.log('ticket_id column already exists.');
    }

  } catch (error) {
    console.error('Error updating activities schema:', error);
  } finally {
    await pool.end();
  }
}

updateActivitiesSchema();
