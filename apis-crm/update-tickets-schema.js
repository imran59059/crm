const pool = require('./src/config/database');

async function updateTicketsSchema() {
  const client = await pool.connect();
  try {
    console.log('Starting tickets schema update...');

    // Add new columns if they don't exist
    await client.query(`
      ALTER TABLE tickets
      ADD COLUMN IF NOT EXISTS ticket_number VARCHAR(100) UNIQUE,
      ADD COLUMN IF NOT EXISTS source VARCHAR(50) DEFAULT 'Manual',
      ADD COLUMN IF NOT EXISTS category VARCHAR(100),
      ADD COLUMN IF NOT EXISTS product_id UUID,
      ADD COLUMN IF NOT EXISTS created_by UUID,
      ADD COLUMN IF NOT EXISTS closed_at TIMESTAMP WITH TIME ZONE;
    `);

    console.log('Successfully updated tickets schema!');
  } catch (error) {
    console.error('Error updating tickets schema:', error);
  } finally {
    client.release();
    process.exit(0);
  }
}

updateTicketsSchema();
