const { Pool } = require('pg');
const fs = require('fs');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function executeSQLFile() {
    const client = await pool.connect();

    try {
        console.log('🚀 Executing reset-permissions.sql...\n');

        // Read SQL file
        const sql = fs.readFileSync('./reset-permissions.sql', 'utf8');

        // Start transaction
        await client.query('BEGIN');

        // Execute each statement
        const statements = sql
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0 && !s.startsWith('--'));

        let executed = 0;
        for (const stmt of statements) {
            if (stmt.startsWith('DELETE') || stmt.startsWith('INSERT') || stmt.startsWith('ALTER')) {
                await client.query(stmt);
                executed++;
                if (stmt.startsWith('INSERT')) {
                    process.stdout.write('.');
                }
            }
        }

        await client.query('COMMIT');

        console.log(`\n\n✅ Executed ${executed} statements successfully`);

        // Verify
        const count = await client.query('SELECT COUNT(*) FROM permissions');
        console.log(`📊 Total permissions: ${count.rows[0].count}`);

        if (count.rows[0].count === '77') {
            console.log('✅ SUCCESS! All 77 permissions inserted.');
        }

    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Error:', error.message);
        console.log('Stack:', error.stack);
    } finally {
        client.release();
        await pool.end();
    }
}

executeSQLFile();
