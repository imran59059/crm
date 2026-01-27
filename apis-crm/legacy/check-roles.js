const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function checkRoles() {
    try {
        const result = await pool.query('SELECT id, name FROM roles ORDER BY name');
        console.log('📋 Roles in database:\n');
        result.rows.forEach(row => {
            console.log(`   ID: ${row.id}`);
            console.log(`   Name: "${row.name}"\n`);
        });

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

checkRoles();
