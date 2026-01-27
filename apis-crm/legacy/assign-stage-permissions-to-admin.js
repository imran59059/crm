const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function assignStagePermissionsToAdmin() {
    try {
        console.log('🔍 Assigning stage permissions to Admin role...\n');

        // Get Admin role ID
        const roleResult = await pool.query(
            "SELECT id, name FROM roles WHERE name = 'Admin'"
        );

        if (roleResult.rows.length === 0) {
            console.log('❌ Admin role not found!');
            await pool.end();
            return;
        }

        const adminRoleId = roleResult.rows[0].id;
        console.log(`✅ Found Admin role: ${adminRoleId}\n`);

        // Get all stage permissions
        const permissionsResult = await pool.query(
            "SELECT id, slug FROM permissions WHERE slug LIKE '%stage%'"
        );

        console.log(`📋 Found ${permissionsResult.rows.length} stage permissions:\n`);

        for (const perm of permissionsResult.rows) {
            // Check if already assigned
            const checkResult = await pool.query(
                'SELECT role_id FROM role_permissions WHERE role_id = $1 AND permission_id = $2',
                [adminRoleId, perm.id]
            );

            if (checkResult.rows.length === 0) {
                // Assign permission to Admin role
                await pool.query(
                    'INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2)',
                    [adminRoleId, perm.id]
                );
                console.log(`   ✅ Assigned: ${perm.slug}`);
            } else {
                console.log(`   ⏭️  Already assigned: ${perm.slug}`);
            }
        }

        console.log('\n✅ Stage permissions assigned to Admin role successfully!\n');

        await pool.end();
    } catch (error) {
        console.error('❌ Error:', error.message);
        await pool.end();
        process.exit(1);
    }
}

assignStagePermissionsToAdmin();
