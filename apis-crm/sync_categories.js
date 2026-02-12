const pool = require('./src/config/database');

async function syncCategoriesByName() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        console.log('Fetching all pipeline stages...');
        const res = await client.query('SELECT id, name FROM pipeline_stages');

        console.log(`Processing ${res.rows.length} stages...`);

        for (const row of res.rows) {
            const name = (row.name || '').toLowerCase();
            let category = 'Discovery'; // Default

            // Mapping Logic based on Name
            if (name.includes('won') || name.includes('closed won') || name.includes('success')) {
                category = 'Won';
            } else if (name.includes('lost') || name.includes('closed lost') || name.includes('failed') || name.includes('cancelled')) {
                category = 'Lost';
            } else if (name.includes('negotiation') || name.includes('contract') || name.includes('closing')) {
                category = 'Negotiation';
            } else if (
                name.includes('demo') ||
                name.includes('proposal') ||
                name.includes('evaluation') ||
                name.includes('presentation') ||
                name.includes('qualified') ||
                name.includes('progress') ||
                name.includes('completed') // For generic todo-like pipelines
            ) {
                category = 'Evaluation';
            } else if (
                name.includes('discovery') ||
                name.includes('prospecting') ||
                name.includes('qualification') ||
                name.includes('initial') ||
                name.includes('contacted') ||
                name.includes('new') ||
                name.includes('todo') ||
                name.includes('open')
            ) {
                category = 'Discovery';
            }

            await client.query(
                'UPDATE pipeline_stages SET stage_category = $1 WHERE id = $2',
                [category, row.id]
            );
            console.log(`Updated: "${row.name}" -> ${category}`);
        }

        await client.query('COMMIT');
        console.log('✅ Stage categories synchronized successfully by name.');
        process.exit(0);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Sync failed:', error);
        process.exit(1);
    } finally {
        client.release();
    }
}

syncCategoriesByName();
