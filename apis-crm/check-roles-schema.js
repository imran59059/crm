const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function checkRolesSchema() {
    try {
        console.log('🔍 Checking roles table schema...\n');

        const result = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'roles'
      ORDER BY ordinal_position
    `);

        console.log('📋 Current columns in roles table:\n');
        result.rows.forEach(col => {
            console.log(`   ${col.column_name.padEnd(20)} ${col.data_type.padEnd(30)} ${col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL'}`);
        });

        // Check if updated_at exists
        const hasUpdatedAt = result.rows.some(col => col.column_name === 'updated_at');
        const hasDescription = result.rows.some(col => col.column_name === 'description');

        console.log('\n📊 Missing columns:');
        if (!hasUpdatedAt) console.log('   ❌ updated_at');
        if (!hasDescription) console.log('   ❌ description');

        if (!hasUpdatedAt || !hasDescription) {
            console.log('\n⚠️  Need to add missing columns!');
        } else {
            console.log('\n✅ All required columns exist');
        }

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

checkRolesSchema();
