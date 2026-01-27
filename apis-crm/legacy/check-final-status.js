const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function checkFinalStatus() {
    try {
        console.log('📊 FINAL STATUS CHECK\n');
        console.log('='.repeat(50) + '\n');

        // Check permissions count
        const permCount = await pool.query('SELECT COUNT(*) FROM permissions');
        console.log(`✅ Total Permissions: ${permCount.rows[0].count}\n`);

        // Check role permissions
        const rolePerms = await pool.query(`
      SELECT r.name, r.tenant_id, COUNT(rp.permission_id) as perm_count
      FROM roles r
      LEFT JOIN role_permissions rp ON r.id = rp.role_id
      GROUP BY r.id, r.name, r.tenant_id
      ORDER BY r.name, r.tenant_id
    `);

        console.log('📋 Permissions per Role:\n');
        rolePerms.rows.forEach(row => {
            const tenantInfo = row.tenant_id ? row.tenant_id.substring(0, 8) + '...' : 'N/A';
            console.log(`   ${row.name.padEnd(15)} (tenant: ${tenantInfo}): ${row.perm_count} permissions`);
        });

        console.log('\n' + '='.repeat(50));
        console.log('\n✅ Permissions reset complete!');
        console.log('🚀 You can now test the permission matrix UI\n');

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

checkFinalStatus();
