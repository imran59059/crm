const pool = require('./src/config/database');

async function fixCategories() {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        console.log('Fetching all stages...');
        const res = await client.query('SELECT id, name, stage_category FROM pipeline_stages');

        for (const row of res.rows) {
            let newCat = 'Discovery';
            const name = (row.name || '').toLowerCase();

            if (name.includes('won')) newCat = 'Won';
            else if (name.includes('lost')) newCat = 'Lost';
            else if (name.includes('negotiation')) newCat = 'Negotiation';
            else if (name.includes('demo') || name.includes('proposal') || name.includes('qualified')) newCat = 'Evaluation';

            // If it already has a "valid" category but in wrong case/format, fix it
            const currentCat = (row.stage_category || '').toLowerCase();
            if (['discovery', 'evaluation', 'negotiation', 'won', 'lost'].includes(currentCat)) {
                newCat = currentCat.charAt(0).toUpperCase() + currentCat.slice(1);
            }

            await client.query('UPDATE pipeline_stages SET stage_category = $1 WHERE id = $2', [newCat, row.id]);
        }

        console.log('Adding CHECK constraint...');
        await client.query(`
            ALTER TABLE pipeline_stages 
            DROP CONSTRAINT IF EXISTS pipeline_stages_stage_category_check
        `);

        await client.query(`
            ALTER TABLE pipeline_stages 
            ADD CONSTRAINT pipeline_stages_stage_category_check 
            CHECK (stage_category IN ('Discovery', 'Evaluation', 'Negotiation', 'Won', 'Lost'))
        `);

        await client.query(`
            ALTER TABLE pipeline_stages 
            ALTER COLUMN stage_category SET DEFAULT 'Discovery'
        `);

        await client.query('COMMIT');
        console.log('✅ Constants enforced successfully');
        process.exit(0);
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Failed:', error);
        process.exit(1);
    } finally {
        client.release();
    }
}

fixCategories();
