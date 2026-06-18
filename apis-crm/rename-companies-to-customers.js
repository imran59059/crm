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
  const client = await pool.connect();
  try {
    console.log('Starting migration: Renaming companies to customers...');
    await client.query('BEGIN');

    // 1. Rename table
    console.log('Renaming table "companies" to "customers"...');
    await client.query('ALTER TABLE companies RENAME TO customers;');

    // 2. Rename columns and foreign key constraints
    console.log('Renaming column "company_id" to "customer_id" in table "contacts"...');
    await client.query('ALTER TABLE contacts RENAME COLUMN company_id TO customer_id;');
    await client.query('ALTER TABLE contacts RENAME CONSTRAINT contacts_company_id_fkey TO contacts_customer_id_fkey;');

    console.log('Renaming column "company_id" to "customer_id" in table "deals"...');
    await client.query('ALTER TABLE deals RENAME COLUMN company_id TO customer_id;');
    await client.query('ALTER TABLE deals RENAME CONSTRAINT deals_company_id_fkey TO deals_customer_id_fkey;');

    console.log('Renaming column "company_id" to "customer_id" in table "activities"...');
    await client.query('ALTER TABLE activities RENAME COLUMN company_id TO customer_id;');
    await client.query('ALTER TABLE activities RENAME CONSTRAINT activities_company_id_fkey TO activities_customer_id_fkey;');

    console.log('Renaming column "company_id" to "customer_id" in table "tasks"...');
    await client.query('ALTER TABLE tasks RENAME COLUMN company_id TO customer_id;');
    await client.query('ALTER TABLE tasks RENAME CONSTRAINT tasks_company_id_fkey TO tasks_customer_id_fkey;');

    // Commit transaction
    await client.query('COMMIT');
    console.log('Migration completed successfully!');
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Migration failed, rolled back changes:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

main();
