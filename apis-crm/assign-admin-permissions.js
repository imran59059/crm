const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function assignPermissionsToAdmin() {
    try {
        console.log('🚀 Assigning all permissions to Admin role...\n');

        // Get first Admin role ID
        const adminRole = await pool.query("SELECT id FROM roles WHERE name = 'Admin' LIMIT 1");

        if (adminRole.rows.length === 0) {
            console.log('❌ No Admin role found!');
            return;
        }

        const adminId = adminRole.rows[0].id;
        console.log(`✅ Found Admin role: ${adminId}\n`);

        // Assign all permissions to Admin
        await pool.query(`
      INSERT INTO role_permissions (role_id, permission_id)
      SELECT $1, id FROM permissions
    `, [adminId]);

        console.log('✅ All permissions assigned to Admin!\n');

        // Verify
        const count = await pool.query(`
      SELECT COUNT(*) FROM role_permissions WHERE role_id = $1
    `, [adminId]);

        console.log(`📊 Admin now has ${count.rows[0].count} permissions`);

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

assignPermissionsToAdmin();
