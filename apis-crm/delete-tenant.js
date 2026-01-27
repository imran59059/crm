const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function deleteTenant() {
    try {
        const subdomain = 'vitwotechnologysolua'; // Change this if needed

        console.log(`🔍 Searching for tenant with subdomain: ${subdomain}\n`);

        // Find the tenant
        const tenantResult = await pool.query(
            'SELECT id, company_name, subdomain FROM tenants WHERE subdomain = $1',
            [subdomain]
        );

        if (tenantResult.rows.length === 0) {
            console.log('❌ Tenant not found!');
            await pool.end();
            return;
        }

        const tenant = tenantResult.rows[0];
        console.log(`✅ Found tenant:`);
        console.log(`   ID: ${tenant.id}`);
        console.log(`   Company: ${tenant.company_name}`);
        console.log(`   Subdomain: ${tenant.subdomain}\n`);

        // WARNING: This will delete ALL data for this tenant!
        console.log('⚠️  WARNING: This will delete ALL data for this tenant including:');
        console.log('   - Users');
        console.log('   - Roles');
        console.log('   - Contacts');
        console.log('   - Companies');
        console.log('   - Deals');
        console.log('   - And all other related data\n');

        // Delete tenant (CASCADE will delete all related data)
        await pool.query('DELETE FROM tenants WHERE id = $1', [tenant.id]);

        console.log('✅ Tenant deleted successfully!\n');
        console.log('You can now register with the same subdomain again.\n');

        await pool.end();
    } catch (error) {
        console.error('❌ Error:', error.message);
        await pool.end();
        process.exit(1);
    }
}

deleteTenant();
