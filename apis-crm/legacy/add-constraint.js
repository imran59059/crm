const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function addConstraint() {
    try {
        console.log('Adding UNIQUE constraint to user_custom_permissions...');

        await pool.query(`
      ALTER TABLE user_custom_permissions
      ADD CONSTRAINT user_custom_permissions_user_permission_unique
      UNIQUE (user_id, permission_id)
    `);

        console.log('✅ UNIQUE constraint added successfully!');
        console.log('   Constraint: (user_id, permission_id)');

    } catch (error) {
        if (error.code === '42P07') {
            console.log('⚠️  Constraint already exists');
        } else {
            console.error('❌ Error:', error.message);
        }
    } finally {
        await pool.end();
    }
}

addConstraint();
