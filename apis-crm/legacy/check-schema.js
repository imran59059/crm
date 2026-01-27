const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function checkSchema() {
    try {
        // Check table structure
        const tableInfo = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'user_custom_permissions'
      ORDER BY ordinal_position
    `);

        console.log('\n=== user_custom_permissions TABLE STRUCTURE ===');
        console.table(tableInfo.rows);

        // Check constraints
        const constraints = await pool.query(`
      SELECT constraint_name, constraint_type
      FROM information_schema.table_constraints
      WHERE table_name = 'user_custom_permissions'
    `);

        console.log('\n=== CONSTRAINTS ===');
        console.table(constraints.rows);

        // Check indexes
        const indexes = await pool.query(`
      SELECT indexname, indexdef
      FROM pg_indexes
      WHERE tablename = 'user_custom_permissions'
    `);

        console.log('\n=== INDEXES ===');
        console.table(indexes.rows);

    } catch (error) {
        console.error('Error:', error.message);
    } finally {
        await pool.end();
    }
}

checkSchema();
