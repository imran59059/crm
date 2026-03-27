const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');

const calculateScore = (framework, data) => {
    let score = 0;

    const getScore = (val) => {
        const num = parseFloat(val);
        return (!isNaN(num) && isFinite(num)) ? num : 0;
    };

    if (framework === 'BANT') {
        // If legacy string values are present, map them (optional fallback), otherwise sum numbers
        if (['YES', 'IN_PROGRESS', 'NO'].includes(data.budget)) {
            if (data.budget === 'YES') score += 25;
            if (data.budget === 'IN_PROGRESS') score += 15;
            if (data.authority === 'DECISION_MAKER') score += 25;
            if (data.authority === 'INFLUENCER') score += 15;
            if (data.need === 'CRITICAL') score += 25;
            if (data.need === 'MODERATE') score += 15;
            if (data.timeline === 'IMMEDIATE') score += 25;
            if (data.timeline === 'NEXT_3_MONTHS') score += 15;
        } else {
            // Manual point entry
            score += getScore(data.budget);
            score += getScore(data.authority);
            score += getScore(data.need);
            score += getScore(data.timeline);
        }
    } else if (framework === 'CHAMP') {
        if (['SEVERE', 'MODERATE', 'NONE'].includes(data.challenges)) {
            if (data.challenges === 'SEVERE') score += 30;
            if (data.challenges === 'MODERATE') score += 20;
            if (data.authority === 'DECISION_MAKER') score += 20;
            if (data.authority === 'INFLUENCER') score += 10;
            if (data.money === 'AVAILABLE') score += 30;
            if (data.money === 'ALLOCATING') score += 20;
            if (data.priority === 'HIGH') score += 20;
            if (data.priority === 'MEDIUM') score += 10;
        } else {
            // Manual point entry
            score += getScore(data.challenges);
            score += getScore(data.authority);
            score += getScore(data.money);
            score += getScore(data.priority);
        }
    } else if (framework === 'MANUAL') {
        // Sum of custom criteria scores
        if (data.criteria && Array.isArray(data.criteria)) {
            score = data.criteria.reduce((sum, item) => sum + (item.points || 0), 0);
        }
    }

    // Cap at 100
    return Math.min(score, 100);
};

const getLeadQuality = (score) => {
    if (score >= 80) return 'hot';
    if (score >= 40) return 'warm';
    return 'cold';
};

const evaluateLeadRules = async (client, tenant_id, lead_id) => {
    // 1. Fetch lead data
    const leadResult = await client.query('SELECT * FROM leads WHERE id = $1 AND tenant_id = $2 AND deleted_at IS NULL', [lead_id, tenant_id]);
    if (leadResult.rows.length === 0) return 0;
    const lead = leadResult.rows[0];

    // 2. Fetch active rules (Tenant-specific + Global with Overrides)
    const rulesResult = await client.query(
        `SELECT 
            sr.*, 
            sro.is_active as override_active, 
            sro.points_override 
         FROM scoring_rules sr
         LEFT JOIN scoring_rule_overrides sro ON sr.id = sro.rule_id AND sro.tenant_id = $1
         WHERE (sr.tenant_id = $1 OR sr.tenant_id IS NULL) 
         AND sr.is_active = true`,
        [tenant_id]
    );

    const matchedRules = [];
    let totalScore = 0;
    for (const rule of rulesResult.rows) {
        // Respect tenant-specific override for global rules
        const isActive = rule.tenant_id === null ? (rule.override_active !== false) : rule.is_active;
        if (!isActive) continue;

        const points = rule.tenant_id === null && rule.points_override !== null ? rule.points_override : rule.points;
        const val = lead[rule.field_name];
        // Ensure we handle missing fields gracefully
        if (val === undefined || val === null) continue;

        let match = false;
        const leadVal = String(val).toLowerCase().trim();
        const ruleVal = String(rule.value || '').toLowerCase().trim();

        switch (rule.condition) {
            case 'equals':
                match = leadVal === ruleVal;
                break;
            case 'contains':
                match = leadVal.includes(ruleVal);
                break;
            case 'not_empty':
                match = leadVal !== '';
                break;
            case 'matches_regex':
                try {
                    const regex = new RegExp(rule.value, 'i');
                    match = regex.test(leadVal);
                } catch (e) {
                    console.error(`Invalid regex in rule ${rule.id}:`, e.message);
                }
                break;
        }

        if (match) {
            totalScore += parseFloat(points) || 0;
            matchedRules.push({
                rule_name: rule.rule_name,
                points: points,
                field: rule.field_name
            });
        }
    }

    return {
        score: Math.min(Math.max(parseFloat(totalScore) || 0, 0), 100),
        matchedRules
    };
};

// Helper to log scoring history
const logScoringHistory = async (client, tenant_id, lead_id, agent_id, framework_type, score, data) => {
    await client.query(
        `INSERT INTO lead_scores (tenant_id, lead_id, agent_id, framework_type, score, data)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [tenant_id, lead_id, agent_id, framework_type, score, JSON.stringify(data)]
    );
};

// Helper to calculate aggregate score (Average of Automated + BANT + CHAMP)
const calculateAggregateScore = async (client, tenant_id, lead_id) => {
    // 1. Fetch latest score for each framework
    // We want the latest entry for each distinct framework_type
    const latestScoresRes = await client.query(
        `SELECT DISTINCT ON (framework_type) framework_type, score
         FROM lead_scores
         WHERE lead_id = $1 AND tenant_id = $2
         ORDER BY framework_type, created_at DESC`,
        [lead_id, tenant_id]
    );

    const scores = {
        AUTOMATED: 0,
        BANT: 0,
        CHAMP: 0
    };

    latestScoresRes.rows.forEach(row => {
        if (scores.hasOwnProperty(row.framework_type)) {
            scores[row.framework_type] = row.score;
        }
    });

    // Formula: Sum of active frameworks / Number of active frameworks
    // We only include frameworks that have a score > 0 to avoid penalizing leads for missing data.
    let totalScore = 0;
    let activeFrameworks = 0;

    Object.values(scores).forEach(score => {
        const numScore = parseFloat(score);
        if (numScore > 0) {
            totalScore += numScore;
            activeFrameworks++;
        }
    });

    const finalScore = activeFrameworks > 0 ? Math.round(totalScore / activeFrameworks) : 0;
    const quality = getLeadQuality(finalScore);

    // Update lead
    await client.query(
        `UPDATE leads SET current_score = $1, lead_quality = $2, last_scored_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP
         WHERE id = $3`,
        [finalScore, quality, lead_id]
    );

    return { finalScore, quality };
};

// Internal helper to recalculate all automated leads for a tenant
const recalculateForAllLeads = async (client, tenant_id) => {
    const leadsRes = await client.query(
        'SELECT id, scoring_type FROM leads WHERE tenant_id = $1',
        [tenant_id]
    );
    for (const lead of leadsRes.rows) {
        const { score, matchedRules } = await evaluateLeadRules(client, tenant_id, lead.id);

        await client.query('BEGIN');

        // 1. ALWAYS log history for automated rules
        await logScoringHistory(client, tenant_id, lead.id, null, 'AUTOMATED', score, { rules: matchedRules });

        // 2. Calculate Aggregate Score and Update Lead
        await calculateAggregateScore(client, tenant_id, lead.id);

        await client.query('COMMIT');
    }
};

const addLeadScore = async (req, res, next) => {
    const client = await pool.connect();
    try {
        const { id: lead_id } = req.params;
        const { framework_type, data } = req.body;
        const { tenant_id, id: agent_id } = req.user;

        const score = calculateScore(framework_type, data);

        await client.query('BEGIN');

        // 1. Insert into lead_scores history
        await client.query(
            `INSERT INTO lead_scores (tenant_id, lead_id, agent_id, framework_type, score, data)
       VALUES ($1, $2, $3, $4, $5, $6)`,
            [tenant_id, lead_id, agent_id, framework_type, score, JSON.stringify(data)]
        );

        // 2. Calculate Final Score (Aggregate) and Update Lead
        const { finalScore, quality } = await calculateAggregateScore(client, tenant_id, lead_id);

        await client.query('COMMIT');

        await auditLogger({
            tenant_id,
            user_id: agent_id,
            action: 'UPDATE',
            entity_table: 'leads',
            entity_id: lead_id,
            new_values: { framework_type, score, finalScore, quality },
        });

        return res.status(201).json({
            success: true,
            message: 'Lead score updated successfully',
            data: {
                score, // The score for this specific action
                finalScore, // The new aggregate score
                quality,
                framework_type
            }
        });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

const getLeadScoreHistory = async (req, res, next) => {
    try {
        const { id: lead_id } = req.params;
        const { tenant_id } = req.user;

        const result = await pool.query(
            `SELECT ls.*, u.first_name as agent_name 
       FROM lead_scores ls
       LEFT JOIN users u ON ls.agent_id = u.id
       WHERE ls.lead_id = $1 AND ls.tenant_id = $2
       ORDER BY ls.created_at DESC`,
            [lead_id, tenant_id]
        );

        return res.json({
            success: true,
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
};

// --- Scoring Rules CRUD ---

const getScoringRules = async (req, res, next) => {
    try {
        const { tenant_id } = req.user;
        const result = await pool.query(
            `SELECT 
                sr.*, 
                sro.is_active as override_active, 
                sro.points_override 
             FROM scoring_rules sr
             LEFT JOIN scoring_rule_overrides sro ON sr.id = sro.rule_id AND sro.tenant_id = $1
             WHERE sr.tenant_id = $1 OR sr.tenant_id IS NULL 
             ORDER BY (sr.tenant_id IS NULL) DESC, sr.created_at DESC`,
            [tenant_id]
        );

        // Map overrides to the main object for easier UI handling
        const data = result.rows.map(row => ({
            ...row,
            is_active: row.tenant_id === null ? (row.override_active !== false) : row.is_active,
            points: row.tenant_id === null && row.points_override !== null ? row.points_override : row.points,
            is_global: row.tenant_id === null
        }));

        res.json({ success: true, data });
    } catch (error) {
        next(error);
    }
};

const createScoringRule = async (req, res, next) => {
    try {
        const { tenant_id } = req.user;
        const { rule_name, field_name, condition, value, points, is_active } = req.body;

        const result = await pool.query(
            `INSERT INTO scoring_rules (tenant_id, rule_name, field_name, condition, value, points, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
            [tenant_id, rule_name, field_name, condition, value, points, is_active !== false]
        );

        // Auto-recalculate after creation
        await recalculateForAllLeads(pool, tenant_id);

        res.status(201).json({ success: true, data: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

const updateScoringRule = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id } = req.user;
        const { rule_name, field_name, condition, value, points, is_active } = req.body;

        const result = await pool.query(
            `UPDATE scoring_rules 
       SET rule_name = $1, field_name = $2, condition = $3, value = $4, points = $5, is_active = $6, updated_at = CURRENT_TIMESTAMP
       WHERE id = $7 AND tenant_id = $8 RETURNING *`,
            [rule_name, field_name, condition, value, points, is_active, id, tenant_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Rule not found' });
        }

        // Auto-recalculate after update
        await recalculateForAllLeads(pool, tenant_id);

        res.json({ success: true, data: result.rows[0] });
    } catch (error) {
        next(error);
    }
};

const deleteScoringRule = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id } = req.user;

        const result = await pool.query(
            'DELETE FROM scoring_rules WHERE id = $1 AND tenant_id = $2 RETURNING id',
            [id, tenant_id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Rule not found' });
        }

        // Auto-recalculate after deletion
        await recalculateForAllLeads(pool, tenant_id);

        res.json({ success: true, message: 'Rule deleted successfully' });
    } catch (error) {
        next(error);
    }
};

const triggerRecalculate = async (req, res, next) => {
    const client = await pool.connect();
    try {
        const { tenant_id } = req.user;

        // Fetch all leads for this tenant that are NOT manually scored
        const leadsRes = await client.query(
            'SELECT id FROM leads WHERE tenant_id = $1 AND (scoring_type = \'automated\' OR scoring_type IS NULL)',
            [tenant_id]
        );
        const leads = leadsRes.rows;

        await client.query('BEGIN');

        for (const lead of leads) {
            const { score, matchedRules } = await evaluateLeadRules(client, tenant_id, lead.id);

            // 1. Log the automated score history
            await logScoringHistory(client, tenant_id, lead.id, null, 'AUTOMATED', score, { rules: matchedRules });

            // 2. Calculate Aggregate Score and Update Lead (this handles current_score and lead_quality)
            await calculateAggregateScore(client, tenant_id, lead.id);
        }

        await client.query('COMMIT');
        res.json({ success: true, message: `Recalculated scores for ${leads.length} leads` });
    } catch (error) {
        await client.query('ROLLBACK');
        next(error);
    } finally {
        client.release();
    }
};

const toggleGlobalRule = async (req, res, next) => {
    try {
        const { rule_id } = req.params;
        const { is_active, points_override } = req.body;
        const { tenant_id } = req.user;

        // Upsert override preference
        await pool.query(
            `INSERT INTO scoring_rule_overrides (tenant_id, rule_id, is_active, points_override)
             VALUES ($1, $2, $3, $4)
             ON CONFLICT (tenant_id, rule_id) 
             DO UPDATE SET is_active = EXCLUDED.is_active, points_override = EXCLUDED.points_override, updated_at = CURRENT_TIMESTAMP`,
            [tenant_id, rule_id, is_active, points_override]
        );

        await recalculateForAllLeads(pool, tenant_id);

        res.json({ success: true, message: 'Global rule preference updated' });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    addLeadScore,
    getLeadScoreHistory,
    evaluateLeadRules,
    getScoringRules,
    createScoringRule,
    updateScoringRule,
    deleteScoringRule,
    triggerRecalculate,
    getLeadQuality,
    toggleGlobalRule,
    logScoringHistory
};
