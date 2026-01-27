const { Pool } = require('pg');
const fs = require('fs');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function setupRolePermissions() {
    try {
        console.log('🚀 Setting up role permissions...\n');

        const sql = fs.readFileSync('./setup-role-permissions.sql', 'utf8');
        await pool.query(sql);

        console.log('✅ Role permissions setup complete!\n');

        // Verify
        const result = await pool.query(`
      SELECT r.name, COUNT(*) as count 
      FROM roles r 
      JOIN role_permissions rp ON r.id = rp.role_id 
      GROUP BY r.name
      ORDER BY count DESC
    `);

        console.log('📊 Permissions per role:');
        result.rows.forEach(row => {
            console.log(`   ${row.name}: ${row.count} permissions`);
        });

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

setupRolePermissions();
