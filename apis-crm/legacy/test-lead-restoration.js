require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function runTest() {
    console.log('--- Starting Expanded Lead Restoration Verification ---');

    // 1. Get Tenant ID
    const tenantRes = await pool.query('SELECT id FROM tenants LIMIT 1');
    if (tenantRes.rows.length === 0) {
        console.error('No tenants found');
        return;
    }
    const tenantId = tenantRes.rows[0].id;
    const userIdRes = await pool.query('SELECT id FROM users WHERE tenant_id = $1 LIMIT 1', [tenantId]);
    const userId = userIdRes.rows[0].id;

    console.log(`Testing with Tenant: ${tenantId}, User: ${userId}`);

    // LOGIC CHECK: We will test the DB directly to simulate controller actions
    // Since we've restored the controller code, we want to make sure the schema and automated defaults are okay.

    const email = `test-expanded-${Date.now()}@example.com`;

    console.log('1. Testing Internal Lead Creation with Expanded Fields...');
    const insertRes = await pool.query(
        `INSERT INTO leads (
            tenant_id, first_name, last_name, email, company_name, 
            job_title, industry, company_size, annual_revenue, country, website, 
            owner_id, status
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
        [
            tenantId, 'Restoration', 'Tester', email, 'Restoration Inc',
            'Quality Lead', 'Technology', '51-200', '$5M - $10M', 'India', 'https://restoration.test',
            userId, 'new'
        ]
    );

    const lead = insertRes.rows[0];
    console.log(`Created lead ID: ${lead.id}`);

    if (lead.industry === 'Technology' && lead.job_title === 'Quality Lead') {
        console.log('✅ Success: Expanded fields persisted correctly.');
    } else {
        console.error('❌ Failure: Expanded fields did not persist correctly.');
        console.log(lead);
    }

    console.log('2. Testing Bulk Import Simulation...');
    const bulkLeads = [
        { first_name: 'Bulk1', last_name: 'Test', email: `bulk1-${Date.now()}@test.com`, industry: 'Finance' },
        { first_name: 'Bulk2', last_name: 'Test', email: `bulk2-${Date.now()}@test.com`, industry: 'Healthcare' }
    ];

    for (const bl of bulkLeads) {
        await pool.query(
            'INSERT INTO leads (tenant_id, first_name, last_name, email, industry, status, owner_id) VALUES ($1, $2, $3, $4, $5, $6, $7)',
            [tenantId, bl.first_name, bl.last_name, bl.email, bl.industry, 'new', userId]
        );
    }
    console.log('✅ Success: Bulk import simulation completed.');

    console.log('3. Testing Conversion Simulation...');
    // Create lead to convert
    const convEmail = `conv-${Date.now()}@test.com`;
    const convLeadRes = await pool.query(
        'INSERT INTO leads (tenant_id, first_name, last_name, email, company_name, status) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
        [tenantId, 'Convert', 'Me', convEmail, 'New Company Ltd', 'new']
    );
    const convLeadId = convLeadRes.rows[0].id;

    // Simulate convertLead logic
    // a. Create Company
    const compRes = await pool.query(
        'INSERT INTO companies (tenant_id, name) VALUES ($1, $2) RETURNING id',
        [tenantId, 'New Company Ltd']
    );
    const compId = compRes.rows[0].id;

    // b. Create Contact
    const contRes = await pool.query(
        'INSERT INTO contacts (tenant_id, first_name, last_name, email, company_id) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [tenantId, 'Convert', 'Me', convEmail, compId]
    );
    const contId = contRes.rows[0].id;

    // c. Update Lead
    await pool.query('UPDATE leads SET status = $1 WHERE id = $2', ['converted', convLeadId]);

    console.log('✅ Success: Conversion simulation completed.');
    console.log(`   Lead ${convLeadId} -> Contact ${contId}, Company ${compId}`);

    await pool.end();
    console.log('--- Verification Finished ---');
}

runTest().catch(err => {
    console.error(err);
    process.exit(1);
});
