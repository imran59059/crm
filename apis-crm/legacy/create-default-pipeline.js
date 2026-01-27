const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function createDefaultPipelineForTenant() {
    try {
        // Get the latest tenant (your new one)
        const tenantResult = await pool.query(
            'SELECT id, name, subdomain FROM tenants ORDER BY created_at DESC LIMIT 1'
        );

        if (tenantResult.rows.length === 0) {
            console.log('❌ No tenant found!');
            await pool.end();
            return;
        }

        const tenant = tenantResult.rows[0];
        console.log(`\n🏢 Creating pipeline for tenant:`);
        console.log(`   Company: ${tenant.name}`);
        console.log(`   Subdomain: ${tenant.subdomain}`);
        console.log(`   Tenant ID: ${tenant.id}\n`);

        // Check if pipeline already exists
        const existingPipeline = await pool.query(
            'SELECT id FROM pipelines WHERE tenant_id = $1',
            [tenant.id]
        );

        if (existingPipeline.rows.length > 0) {
            console.log('✅ Pipeline already exists for this tenant!\n');
            await pool.end();
            return;
        }

        // Create default pipeline
        const pipelineResult = await pool.query(
            `INSERT INTO pipelines (tenant_id, name, is_default) 
       VALUES ($1, $2, $3) 
       RETURNING id, name`,
            [tenant.id, 'Sales Pipeline', true]
        );

        const pipelineId = pipelineResult.rows[0].id;
        console.log(`✅ Created pipeline: ${pipelineResult.rows[0].name}\n`);

        // Create default stages
        const stages = [
            { name: 'Lead', position: 0, win_probability: 10 },
            { name: 'Qualified', position: 1, win_probability: 25 },
            { name: 'Proposal', position: 2, win_probability: 50 },
            { name: 'Negotiation', position: 3, win_probability: 75 },
            { name: 'Closed Won', position: 4, win_probability: 100 },
        ];

        console.log('📊 Creating default stages:\n');

        for (const stage of stages) {
            await pool.query(
                `INSERT INTO pipeline_stages (tenant_id, pipeline_id, name, position, win_probability) 
         VALUES ($1, $2, $3, $4, $5)`,
                [tenant.id, pipelineId, stage.name, stage.position, stage.win_probability]
            );
            console.log(`   ✅ ${stage.name} (Position: ${stage.position}, Win Probability: ${stage.win_probability}%)`);
        }

        console.log('\n🎉 Default pipeline and stages created successfully!\n');
        console.log('Now refresh your Deals page - it should work!\n');

        await pool.end();
    } catch (error) {
        console.error('❌ Error:', error.message);
        await pool.end();
        process.exit(1);
    }
}

createDefaultPipelineForTenant();
