const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function runResetScript() {
    const client = await pool.connect();

    try {
        console.log('🚀 Starting permissions reset...\n');

        // Start transaction
        await client.query('BEGIN');

        console.log('📦 Step 1: Deleting dependent data...');
        await client.query('DELETE FROM user_custom_permissions');
        console.log('   ✅ Deleted user_custom_permissions');

        await client.query('DELETE FROM role_permissions');
        console.log('   ✅ Deleted role_permissions');

        console.log('\n📦 Step 2: Deleting old permissions...');
        const oldCount = await client.query('SELECT COUNT(*) FROM permissions');
        await client.query('DELETE FROM permissions');
        console.log(`   ✅ Deleted ${oldCount.rows[0].count} old permissions`);

        console.log('\n📦 Step 3: Inserting new permissions...');

        // Read and execute the reset-permissions.sql file
        const fs = require('fs');
        const resetSQL = fs.readFileSync('./reset-permissions.sql', 'utf8');

        // Extract only INSERT statements
        const insertStatements = resetSQL
            .split(';')
            .filter(stmt => stmt.trim().startsWith('INSERT INTO permissions'));

        for (const stmt of insertStatements) {
            if (stmt.trim()) {
                await client.query(stmt);
            }
        }

        const newCount = await client.query('SELECT COUNT(*) FROM permissions');
        console.log(`   ✅ Inserted ${newCount.rows[0].count} new permissions`);

        // Commit transaction
        await client.query('COMMIT');

        console.log('\n✅ SUCCESS! Permissions reset complete.');
        console.log(`\n📊 Summary:`);
        console.log(`   Old permissions: ${oldCount.rows[0].count}`);
        console.log(`   New permissions: ${newCount.rows[0].count}`);
        console.log(`\n⚠️  NEXT STEP: Run setup-role-permissions.sql to assign permissions to roles`);

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Error:', error.message);
        console.log('\n🔄 Transaction rolled back. No changes made.');
    } finally {
        client.release();
        await pool.end();
    }
}

runResetScript();
