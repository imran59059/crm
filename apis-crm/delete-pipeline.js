const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function deletePipeline() {
    try {
        // Get the latest tenant
        const tenantResult = await pool.query(
            'SELECT id, name FROM tenants ORDER BY created_at DESC LIMIT 1'
        );

        if (tenantResult.rows.length === 0) {
            console.log('❌ No tenant found!');
            await pool.end();
            return;
        }

        const tenant = tenantResult.rows[0];
        console.log(`\n🗑️  Deleting pipeline for tenant: ${tenant.name}\n`);

        // Delete pipeline (CASCADE will delete stages and deals)
        const result = await pool.query(
            'DELETE FROM pipelines WHERE tenant_id = $1 RETURNING name',
            [tenant.id]
        );

        if (result.rowCount > 0) {
            console.log(`✅ Deleted ${result.rowCount} pipeline(s):`);
            result.rows.forEach(row => {
                console.log(`   • ${row.name}`);
            });
        } else {
            console.log('⚠️  No pipelines found for this tenant');
        }

        console.log('\n✅ Done!\n');

        await pool.end();
    } catch (error) {
        console.error('❌ Error:', error.message);
        await pool.end();
        process.exit(1);
    }
}

deletePipeline();
