const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function deleteManageStagesPermission() {
    try {
        console.log('🗑️  Deleting manage_stages permission...\n');

        // First, delete from role_permissions
        const rolePermResult = await pool.query(
            `DELETE FROM role_permissions 
       WHERE permission_id IN (SELECT id FROM permissions WHERE slug = 'manage_stages')
       RETURNING role_id`
        );

        console.log(`✅ Removed from ${rolePermResult.rowCount} role(s)\n`);

        // Then delete the permission itself
        const permResult = await pool.query(
            "DELETE FROM permissions WHERE slug = 'manage_stages' RETURNING slug, description"
        );

        if (permResult.rowCount > 0) {
            console.log(`✅ Deleted permission: ${permResult.rows[0].slug}`);
            console.log(`   Description: ${permResult.rows[0].description}\n`);
        } else {
            console.log('⚠️  Permission not found (already deleted?)\n');
        }

        // Show remaining stage permissions
        const remainingResult = await pool.query(
            "SELECT slug, description FROM permissions WHERE slug LIKE '%stage%' ORDER BY slug"
        );

        console.log('📋 Remaining stage permissions:');
        remainingResult.rows.forEach(row => {
            console.log(`   • ${row.slug} - ${row.description}`);
        });

        console.log('\n✅ Cleanup complete!\n');

        await pool.end();
    } catch (error) {
        console.error('❌ Error:', error.message);
        await pool.end();
        process.exit(1);
    }
}

deleteManageStagesPermission();
