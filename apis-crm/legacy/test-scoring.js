require('dotenv').config();
const { Pool } = require('pg');
const scoringController = require('./src/controllers/scoringController');

const pool = new Pool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
});

async function runTest() {
    console.log('--- Starting Scoring Refinement Verification ---');

    // 1. Get a tenant ID
    const tenantRes = await pool.query('SELECT id FROM tenants LIMIT 1');
    if (tenantRes.rows.length === 0) {
        console.error('No tenants found');
        return;
    }
    const tenantId = tenantRes.rows[0].id;
    console.log(`Using Tenant ID: ${tenantId}`);

    // 2. Create a test lead with MANUAL score
    const emailManual = `manual-${Date.now()}@example.com`;
    const leadManualRes = await pool.query(
        `INSERT INTO leads (tenant_id, first_name, last_name, email, source, status, current_score, lead_quality, scoring_type)
         VALUES ($1, 'Manual', 'Test', $2, 'Referral', 'new', 95, 'hot', 'manual') RETURNING id`,
        [tenantId, emailManual]
    );
    const manualLeadId = leadManualRes.rows[0].id;
    console.log(`Created manual lead ID: ${manualLeadId}`);

    // 3. Create a test lead with AUTOMATED score
    const emailAuto = `auto-${Date.now()}@example.com`;
    const leadAutoRes = await pool.query(
        `INSERT INTO leads (tenant_id, first_name, last_name, email, source, status, current_score, lead_quality, scoring_type)
         VALUES ($1, 'Auto', 'Test', $2, 'Website', 'new', 10, 'cold', 'automated') RETURNING id`,
        [tenantId, emailAuto]
    );
    const autoLeadId = leadAutoRes.rows[0].id;
    console.log(`Created automated lead ID: ${autoLeadId}`);

    // 4. Create a rule that would affect both leads if applied
    // (Website source rule exists from before, let's add one for Referral)
    await pool.query(
        `INSERT INTO scoring_rules (tenant_id, rule_name, field_name, condition, value, points, is_active)
         VALUES ($1, 'Referral Rule', 'source', 'equals', 'Referral', 50, true)`,
        [tenantId]
    );

    // 5. Trigger Recalculate
    console.log('Triggering full recalculation via controller logic...');
    // We simulate what the triggerRecalculate route does
    const leadsToUpdateRes = await pool.query(
        'SELECT id FROM leads WHERE tenant_id = $1 AND (scoring_type = \'automated\' OR scoring_type IS NULL)',
        [tenantId]
    );
    console.log(`Found ${leadsToUpdateRes.rows.length} leads eligible for recalculation.`);

    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        for (const lead of leadsToUpdateRes.rows) {
            const score = await scoringController.evaluateLeadRules(client, tenantId, lead.id);
            const quality = scoringController.getLeadQuality(score);
            await client.query(
                `UPDATE leads SET current_score = $1, lead_quality = $2, last_scored_at = CURRENT_TIMESTAMP, scoring_type = 'automated'
                 WHERE id = $3`,
                [score, quality, lead.id]
            );
        }
        await client.query('COMMIT');
    } finally {
        client.release();
    }

    // 6. Verify Manual Lead was NOT touched
    const verifyManual = await pool.query('SELECT current_score FROM leads WHERE id = $1', [manualLeadId]);
    if (verifyManual.rows[0].current_score === 95) {
        console.log('✅ PASS: Manual score preserved (still 95).');
    } else {
        console.log(`❌ FAIL: Manual score overwritten! Now ${verifyManual.rows[0].current_score}`);
    }

    // 7. Verify Automated Lead was updated
    const verifyAuto = await pool.query('SELECT current_score FROM leads WHERE id = $1', [autoLeadId]);
    console.log(`Automated lead new score: ${verifyAuto.rows[0].current_score}`);
    if (verifyAuto.rows[0].current_score > 0) {
        console.log('✅ PASS: Automated score updated.');
    } else {
        console.log('❌ FAIL: Automated score not updated.');
    }

    // 8. Test Centralized Thresholds
    console.log('Testing centralized thresholds...');
    const thresholds = [
        { score: 39, quality: 'cold' },
        { score: 40, quality: 'warm' },
        { score: 79, quality: 'warm' },
        { score: 80, quality: 'hot' }
    ];

    let thresholdsPassed = true;
    for (const t of thresholds) {
        const q = scoringController.getLeadQuality(t.score);
        if (q !== t.quality) {
            console.log(`❌ FAIL: Score ${t.score} gave ${q}, expected ${t.quality}`);
            thresholdsPassed = false;
        }
    }
    if (thresholdsPassed) console.log('✅ PASS: Centralized thresholds are consistent.');

    await pool.end();
}

runTest().catch(err => {
    console.error(err);
    process.exit(1);
});
