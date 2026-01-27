const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function checkStatus() {
    try {
        const result = await pool.query('SELECT COUNT(*) as count FROM permissions');
        console.log(`\n📊 Current permissions count: ${result.rows[0].count}`);

        if (result.rows[0].count === '77') {
            console.log('✅ SUCCESS! All 77 permissions inserted correctly.');
        } else if (result.rows[0].count === '0') {
            console.log('⚠️  No permissions found. Reset may have failed.');
        } else {
            console.log(`⚠️  Expected 77, found ${result.rows[0].count}`);
        }

        // Show sample permissions
        const sample = await pool.query('SELECT slug FROM permissions ORDER BY slug LIMIT 10');
        console.log('\n📝 Sample permissions:');
        sample.rows.forEach(row => console.log(`   - ${row.slug}`));

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

checkStatus();
