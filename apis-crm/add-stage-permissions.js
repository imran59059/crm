const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function checkAndAddStagePermissions() {
    try {
        console.log('🔍 Checking for stage permissions...\n');

        // Check existing stage permissions
        const existingResult = await pool.query(
            "SELECT slug, description FROM permissions WHERE slug LIKE '%stage%' ORDER BY slug"
        );

        console.log('📋 Existing stage permissions:');
        if (existingResult.rows.length === 0) {
            console.log('   ❌ No stage permissions found!\n');
        } else {
            existingResult.rows.forEach(row => {
                console.log(`   ✅ ${row.slug} - ${row.description}`);
            });
            console.log('');
        }

        // Define stage permissions to add
        const stagePermissions = [
            { slug: 'view_stages', description: 'View pipeline stages' },
            { slug: 'create_stage', description: 'Create new pipeline stages' },
            { slug: 'edit_stage', description: 'Edit pipeline stages' },
            { slug: 'delete_stage', description: 'Delete pipeline stages' },
            { slug: 'manage_stages', description: 'Full access to manage pipeline stages' },
        ];

        console.log('➕ Adding new stage permissions...\n');

        for (const perm of stagePermissions) {
            // Check if permission already exists
            const checkResult = await pool.query(
                'SELECT id FROM permissions WHERE slug = $1',
                [perm.slug]
            );

            if (checkResult.rows.length === 0) {
                // Insert new permission
                await pool.query(
                    'INSERT INTO permissions (slug, description) VALUES ($1, $2)',
                    [perm.slug, perm.description]
                );
                console.log(`   ✅ Added: ${perm.slug}`);
            } else {
                console.log(`   ⏭️  Skipped (exists): ${perm.slug}`);
            }
        }

        console.log('\n✅ Stage permissions check complete!\n');

        // Show all stage permissions now
        const finalResult = await pool.query(
            "SELECT slug, description FROM permissions WHERE slug LIKE '%stage%' ORDER BY slug"
        );

        console.log('📋 All stage permissions in database:');
        finalResult.rows.forEach(row => {
            console.log(`   • ${row.slug} - ${row.description}`);
        });

        await pool.end();
    } catch (error) {
        console.error('❌ Error:', error.message);
        await pool.end();
        process.exit(1);
    }
}

checkAndAddStagePermissions();
