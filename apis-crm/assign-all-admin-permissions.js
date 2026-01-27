const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function assignPermissionsToAllAdmins() {
    try {
        console.log('🚀 Assigning permissions to ALL Admin roles (multi-tenant)...\n');

        // Get all Admin roles
        const adminRoles = await pool.query("SELECT id, tenant_id FROM roles WHERE name = 'Admin'");

        console.log(`📋 Found ${adminRoles.rows.length} Admin roles across tenants\n`);

        for (const role of adminRoles.rows) {
            console.log(`   Processing Admin role: ${role.id.substring(0, 8)}... (tenant: ${role.tenant_id || 'N/A'})`);

            // Assign all permissions to this Admin role
            await pool.query(`
        INSERT INTO role_permissions (role_id, permission_id)
        SELECT $1, id FROM permissions
        ON CONFLICT (role_id, permission_id) DO NOTHING
      `, [role.id]);
        }

        console.log('\n✅ All permissions assigned to all Admin roles!\n');

        // Verify
        const summary = await pool.query(`
      SELECT r.name, r.tenant_id, COUNT(rp.permission_id) as perm_count
      FROM roles r
      LEFT JOIN role_permissions rp ON r.id = rp.role_id
      WHERE r.name IN ('Admin', 'IT', 'Sales Manager')
      GROUP BY r.id, r.name, r.tenant_id
      ORDER BY r.name, r.tenant_id
    `);

        console.log('📊 Permissions per role:\n');
        summary.rows.forEach(row => {
            console.log(`   ${row.name} (tenant: ${row.tenant_id || 'N/A'}): ${row.perm_count} permissions`);
        });

    } catch (error) {
        console.error('❌ Error:', error.message);
        console.log('\nNote: If you see "duplicate key" error, it means permissions are already assigned.');
    } finally {
        await pool.end();
    }
}

assignPermissionsToAllAdmins();
