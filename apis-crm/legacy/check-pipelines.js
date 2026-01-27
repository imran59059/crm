const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function checkPipelines() {
    try {
        console.log('🔍 Checking pipelines in database...\n');

        // Check pipelines
        const pipelinesResult = await pool.query(
            'SELECT id, name, is_default FROM pipelines ORDER BY created_at'
        );

        console.log(`📋 Found ${pipelinesResult.rows.length} pipeline(s):\n`);

        if (pipelinesResult.rows.length === 0) {
            console.log('❌ No pipelines found! Creating default pipeline...\n');

            // Create default pipeline
            const newPipeline = await pool.query(
                `INSERT INTO pipelines (name, description, is_default) 
         VALUES ($1, $2, $3) 
         RETURNING id, name`,
                ['Sales Pipeline', 'Default sales pipeline', true]
            );

            console.log(`✅ Created pipeline: ${newPipeline.rows[0].name}\n`);

            // Create default stages
            const stages = [
                { name: 'Lead', position: 0, win_probability: 10 },
                { name: 'Qualified', position: 1, win_probability: 25 },
                { name: 'Proposal', position: 2, win_probability: 50 },
                { name: 'Negotiation', position: 3, win_probability: 75 },
                { name: 'Closed Won', position: 4, win_probability: 100 },
            ];

            console.log('Creating default stages...\n');

            for (const stage of stages) {
                await pool.query(
                    `INSERT INTO pipeline_stages (pipeline_id, name, position, win_probability) 
           VALUES ($1, $2, $3, $4)`,
                    [newPipeline.rows[0].id, stage.name, stage.position, stage.win_probability]
                );
                console.log(`  ✅ Created stage: ${stage.name} (${stage.win_probability}%)`);
            }

            console.log('\n✅ Default pipeline and stages created!\n');
        } else {
            pipelinesResult.rows.forEach(pipeline => {
                console.log(`  • ${pipeline.name} ${pipeline.is_default ? '(Default)' : ''}`);
            });
            console.log('');
        }

        // Check stages
        const stagesResult = await pool.query(
            `SELECT ps.name, ps.position, ps.win_probability, p.name as pipeline_name
       FROM pipeline_stages ps
       JOIN pipelines p ON ps.pipeline_id = p.id
       ORDER BY p.name, ps.position`
        );

        console.log(`📊 Found ${stagesResult.rows.length} stage(s):\n`);
        stagesResult.rows.forEach(stage => {
            console.log(`  • ${stage.pipeline_name} → ${stage.name} (Position: ${stage.position}, Win: ${stage.win_probability}%)`);
        });

        await pool.end();
    } catch (error) {
        console.error('❌ Error:', error.message);
        await pool.end();
        process.exit(1);
    }
}

checkPipelines();
