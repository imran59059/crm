const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function analyzePermissions() {
    try {
        console.log('=== CURRENT PERMISSIONS IN DATABASE ===\n');

        const result = await pool.query(`
      SELECT slug, description
      FROM permissions
      ORDER BY slug
    `);

        console.log(`Total permissions: ${result.rows.length}\n`);

        // Group by resource
        const grouped = {};
        result.rows.forEach(perm => {
            const parts = perm.slug.split('_');
            const action = parts[0];
            const resource = parts.slice(1).join('_');

            if (!grouped[resource]) {
                grouped[resource] = [];
            }
            grouped[resource].push({ action, slug: perm.slug, description: perm.description });
        });

        // Display grouped
        Object.keys(grouped).sort().forEach(resource => {
            console.log(`\n📦 ${resource.toUpperCase()}`);
            grouped[resource].forEach(p => {
                console.log(`   ${p.action.padEnd(10)} - ${p.slug}`);
            });
        });

        console.log('\n\n=== PERMISSION BREAKDOWN BY ACTION ===\n');

        const byAction = {};
        result.rows.forEach(perm => {
            const action = perm.slug.split('_')[0];
            if (!byAction[action]) {
                byAction[action] = 0;
            }
            byAction[action]++;
        });

        Object.keys(byAction).sort().forEach(action => {
            console.log(`${action.padEnd(15)} : ${byAction[action]} permissions`);
        });

    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        await pool.end();
    }
}

analyzePermissions();
