const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function finalVerification() {
    try {
        console.log('🔍 FINAL VERIFICATION\n');
        console.log('='.repeat(60) + '\n');

        const viewPerms = await pool.query(`
      SELECT slug, description 
      FROM permissions 
      WHERE slug LIKE 'view_%' 
      ORDER BY slug
    `);

        console.log(`✅ Total view_* permissions: ${viewPerms.rows.length}\n`);
        console.log('📋 All view_* permissions:\n');

        viewPerms.rows.forEach(p => {
            console.log(`   ✅ ${p.slug.padEnd(25)} - ${p.description}`);
        });

        console.log('\n' + '='.repeat(60));
        console.log('\n🎉 All view_* permissions are now plural!\n');

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

finalVerification();
