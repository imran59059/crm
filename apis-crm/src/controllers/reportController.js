const pool = require('../config/database');

/**
 * Leads Master Report Controller
 * Handles various types of lead-related reports
 */
const getLeadsReport = async (req, res, next) => {
    try {
        const { tenant_id } = req.user;
        const { type, startDate, endDate } = req.query;

        let resultData = {};

        switch (type) {
            case 'lead-sources': {
                const sourcesQuery = `
                    SELECT DISTINCT source 
                    FROM leads 
                    WHERE tenant_id = $1 AND source IS NOT NULL
                    ORDER BY source ASC
                `;
                const sourcesRes = await pool.query(sourcesQuery, [tenant_id]);
                resultData = sourcesRes.rows.map(r => r.source);
                break;
            }
            case 'lead-owners': {
                const ownersQuery = `
                    SELECT DISTINCT u.id, u.first_name, u.last_name
                    FROM leads l
                    JOIN users u ON l.owner_id = u.id
                    WHERE l.tenant_id = $1
                    ORDER BY u.first_name ASC, u.last_name ASC
                `;
                const ownersRes = await pool.query(ownersQuery, [tenant_id]);
                resultData = ownersRes.rows.map(r => ({
                    id: r.id,
                    name: `${r.first_name} ${r.last_name}`.trim()
                }));
                break;
            }
            case 'source-performance': {
                // Lead volume, qualified and converted count by source
                const { qualifiedStatus, sources, owner } = req.query;
                const sourceParams = [tenant_id];
                let paramIndex = 2;
                let dateClause = '';
                let filterClause = '';
                let ownerClause = '';

                if (startDate) {
                    dateClause += ` AND l.created_at >= $${paramIndex++}`;
                    sourceParams.push(startDate);
                }
                if (endDate) {
                    dateClause += ` AND l.created_at <= $${paramIndex++}`;
                    sourceParams.push(endDate);
                }

                if (sources) {
                    const sourcesArray = Array.isArray(sources) ? sources : [sources];
                    if (sourcesArray.length > 0 && !sourcesArray.includes('All Sources')) {
                        filterClause += ` AND l.source = ANY($${paramIndex++})`;
                        sourceParams.push(sourcesArray);
                    }
                }

                if (owner && owner !== 'All Owners') {
                    ownerClause += ` AND l.owner_id = $${paramIndex++}`;
                    sourceParams.push(owner);
                }

                let qualifiedCriteria = "LOWER(ls.label) LIKE '%qualif%' OR LOWER(ls.value) LIKE '%qualif%' OR LOWER(ls.label) LIKE '%mql%' OR LOWER(ls.label) LIKE '%sql%' OR LOWER(l.status) LIKE '%qualif%' OR LOWER(l.status) LIKE '%mql%' OR LOWER(l.status) LIKE '%sql%' OR LOWER(l.status) LIKE '%interest%' OR LOWER(l.status) LIKE '%poten%'";
                if (qualifiedStatus) {
                    qualifiedCriteria = `l.status = $${paramIndex++}`;
                    sourceParams.push(qualifiedStatus);
                }

                const sourceQuery = `
                    SELECT 
                        l.source,
                        COUNT(l.id) as total_leads,
                        SUM(CASE WHEN ${qualifiedCriteria} THEN 1 ELSE 0 END) as qualified_leads,
                        SUM(CASE WHEN LOWER(ls.label) LIKE '%won%' OR LOWER(ls.value) LIKE '%won%' OR LOWER(ls.label) LIKE '%convert%' OR LOWER(ls.label) LIKE '%close%' OR LOWER(ls.label) LIKE '%own%' OR LOWER(l.status) LIKE '%won%' OR LOWER(l.status) LIKE '%convert%' OR LOWER(l.status) LIKE '%close%' OR LOWER(l.status) LIKE '%own%' OR LOWER(l.status) LIKE '%sale%' THEN 1 ELSE 0 END) as converted_leads
                    FROM leads l
                    LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    WHERE l.tenant_id = $1
                    ${dateClause}
                    ${filterClause}
                    ${ownerClause}
                    GROUP BY l.source
                    ORDER BY total_leads DESC
                `;

                const sourceRes = await pool.query(sourceQuery, sourceParams);
                resultData = sourceRes.rows;
                break;
            }

            case 'aging':
                // Lead count by aging buckets
                const agingQuery = `
                    SELECT 
                        CASE 
                            WHEN created_at >= CURRENT_TIMESTAMP - INTERVAL '2 days' THEN '0-2 days'
                            WHEN created_at >= CURRENT_TIMESTAMP - INTERVAL '7 days' THEN '3-7 days'
                            WHEN created_at >= CURRENT_TIMESTAMP - INTERVAL '14 days' THEN '8-14 days'
                            ELSE '15+ days'
                        END as bucket,
                        COUNT(*) as count
                    FROM leads
                    WHERE tenant_id = $1 AND status != 'converted'
                    GROUP BY bucket
                    ORDER BY bucket
                `;
                const agingRes = await pool.query(agingQuery, [tenant_id]);
                resultData = agingRes.rows;
                break;

            case 'status-distribution':
                // Current status breakdown with labels and colors
                const statusQuery = `
                    SELECT 
                        l.status as status_value,
                        ls.label,
                        ls.color,
                        COUNT(l.id) as count
                    FROM leads l
                    LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    WHERE l.tenant_id = $1
                    GROUP BY l.status, ls.label, ls.color
                    ORDER BY count DESC
                `;
                const statusRes = await pool.query(statusQuery, [tenant_id]);
                resultData = statusRes.rows;
                break;

            case 'trend': {
                // Daily lead volume trend broken down by source
                const { sources, owner } = req.query;
                const trendParams = [tenant_id];
                let tParamIndex = 2;
                let tDateClause = '';
                let tSourceClause = '';
                let tOwnerClause = '';

                if (startDate) {
                    tDateClause += ` AND created_at >= $${tParamIndex++}`;
                    trendParams.push(startDate);
                }
                if (endDate) {
                    tDateClause += ` AND created_at <= $${tParamIndex++}`;
                    trendParams.push(endDate);
                }
                if (sources) {
                    const sourcesArray = Array.isArray(sources) ? sources : [sources];
                    if (sourcesArray.length > 0 && !sourcesArray.includes('All Sources')) {
                        tSourceClause += ` AND source = ANY($${tParamIndex++})`;
                        trendParams.push(sourcesArray);
                    }
                }
                if (owner && owner !== 'All Owners') {
                    tOwnerClause += ` AND owner_id = $${tParamIndex++}`;
                    trendParams.push(owner);
                }

                const trendQuery = `
                    SELECT 
                        DATE_TRUNC('day', created_at) as date,
                        source,
                        COUNT(*) as count
                    FROM leads
                    WHERE tenant_id = $1
                    ${tDateClause}
                    ${tSourceClause}
                    ${tOwnerClause}
                    GROUP BY date, source
                    ORDER BY date ASC
                `;

                const trendRes = await pool.query(trendQuery, trendParams);
                resultData = trendRes.rows;
                break;
            }

            case 'funnel': {
                const { startDate, endDate, sources, owner } = req.query;
                const filterParams = [tenant_id, startDate || '1970-01-01', endDate || '9999-12-31'];
                let pIndex = 4;
                let filterClause = '';

                if (sources) {
                    const sourcesArray = Array.isArray(sources) ? sources : [sources];
                    if (sourcesArray.length > 0 && !sourcesArray.includes('All Sources')) {
                        filterClause += ` AND l.source = ANY($${pIndex++})`;
                        filterParams.push(sourcesArray);
                    }
                }
                if (owner && owner !== 'All Owners') {
                    filterClause += ` AND l.owner_id = $${pIndex++}`;
                    filterParams.push(owner);
                }

                // 1. Get ordered stages with tenant overrides
                const stagesQuery = `
                    SELECT 
                        ls.value, 
                        COALESCE(lso.custom_label, ls.label) as label, 
                        COALESCE(lso.custom_color, ls.color) as color, 
                        ls.order_index 
                    FROM lead_statuses ls
                    LEFT JOIN lead_status_overrides lso ON ls.id = lso.status_id AND lso.tenant_id = $1
                    WHERE (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    AND COALESCE(lso.is_active, ls.is_active) = true
                    ORDER BY ls.order_index ASC
                `;
                const stagesRes = await pool.query(stagesQuery, [tenant_id]);
                const stages = stagesRes.rows;

                // 2. Get all leads that were either CREATED in this period OR had a STATUS CHANGE in this period
                const leadsRes = await pool.query(`
                    SELECT DISTINCT l.id, l.status 
                    FROM leads l
                    LEFT JOIN audit_logs al ON al.entity_id = l.id AND al.entity_table = 'leads'
                    WHERE l.tenant_id = $1
                    AND (
                        (l.created_at >= $2 AND l.created_at <= $3) -- Created in period
                        OR 
                        (al.created_at >= $2 AND al.created_at <= $3 AND (al.new_values ? 'status' OR al.old_values ? 'status' OR al.action = 'CONVERT')) -- Touched in period
                    )
                    ${filterClause}
                `, filterParams);

                const leadIds = leadsRes.rows.map(r => r.id);
                const leadCurrentStatus = {};
                leadsRes.rows.forEach(r => {
                    let s = r.status;
                    if (s === 'converted') s = 'won';
                    leadCurrentStatus[r.id] = s;
                });

                if (leadIds.length === 0) {
                    resultData = { stages: stages.map(s => ({ id: s.value, label: s.label, color: s.color || "#64748b", count: 0, avgTime: "N/A" })) };
                    break;
                }

                // 4. Get all status changes for these specific leads
                const historyRes = await pool.query(`
                    SELECT entity_id, old_values->>'status' as from_status, new_values->>'status' as to_status, created_at
                    FROM audit_logs
                    WHERE tenant_id = $1 AND entity_table = 'leads' AND entity_id = ANY($2)
                    AND (new_values ? 'status' OR old_values ? 'status')
                    ORDER BY created_at ASC
                `, [tenant_id, leadIds]);

                const leadHistory = {}; // leadId -> Set of statuses visited
                const stageDurations = {};
                const lastEntry = {};

                const firstStageValue = stages.length > 0 ? stages[0].value : null;

                // Initialize: Every lead has visited at least its current status
                leadIds.forEach(id => {
                    let current = leadCurrentStatus[id];
                    // Fuzzy mapping for common variants
                    if (current === 'converted') current = 'won';

                    leadHistory[id] = new Set([current]);
                    if (firstStageValue) leadHistory[id].add(firstStageValue);
                });

                historyRes.rows.forEach(log => {
                    const leadId = log.entity_id;
                    if (!leadHistory[leadId]) return;

                    const time = new Date(log.created_at);

                    if (log.from_status) {
                        let fs = log.from_status;
                        if (fs === 'converted') fs = 'won';
                        leadHistory[leadId].add(fs);
                    }
                    if (log.to_status) {
                        let ts = log.to_status;
                        if (ts === 'converted') ts = 'won';
                        leadHistory[leadId].add(ts);
                    }

                    if (log.from_status && lastEntry[leadId] && lastEntry[leadId].status === log.from_status) {
                        const duration = (time - lastEntry[leadId].time) / (1000 * 60 * 60 * 24);
                        let fs = log.from_status;
                        if (fs === 'converted') fs = 'won';
                        if (!stageDurations[fs]) stageDurations[fs] = [];
                        stageDurations[fs].push(duration);
                    }
                    if (log.to_status) {
                        let ts = log.to_status;
                        if (ts === 'converted') ts = 'won';
                        lastEntry[leadId] = { status: ts, time: time };
                    }
                });

                // 5. Aggregate counts with path intelligence
                const finalStages = stages.map((s, idx) => {
                    let count = 0;
                    const labelLower = s.label.toLowerCase();
                    const valLower = s.value.toLowerCase();
                    const isWon = valLower === 'won' || valLower === 'converted' || labelLower.includes('won') || labelLower.includes('converted');
                    const isLost = valLower === 'lost' || labelLower.includes('lost') || labelLower.includes('disqualified');
                    const isTerminal = isWon || isLost;

                    leadIds.forEach(id => {
                        // Method 1: Explicitly visited
                        if (leadHistory[id].has(s.value)) {
                            count++;
                        }
                        // Method 2: Reached a later stage on the linear path
                        else if (!isTerminal) {
                            const currentStatusValue = leadCurrentStatus[id];
                            const currentS = stages.find(st => st.value === currentStatusValue);
                            if (currentS && currentS.order_index > s.order_index) {
                                count++;
                            }
                        }
                    });

                    let avgTime = "N/A";
                    if (stageDurations[s.value] && stageDurations[s.value].length > 0) {
                        const avg = stageDurations[s.value].reduce((a, b) => a + b, 0) / stageDurations[s.value].length;
                        avgTime = avg.toFixed(1) + " days";
                    }

                    return {
                        id: s.value,
                        label: s.label,
                        color: s.color || "#64748b",
                        count: count,
                        avgTime: avgTime,
                        is_won: isWon,
                        is_lost: isLost,
                        is_terminal: isTerminal
                    };
                });

                resultData = { stages: finalStages };
                break;
            }

            default:
                // Return a summary if no specific type is requested
                const summaryQuery = `
                    SELECT 
                        COUNT(*) as total_leads,
                        COUNT(CASE WHEN lead_quality = 'hot' THEN 1 END) as hot_leads,
                        COUNT(CASE WHEN status = 'new' THEN 1 END) as new_leads,
                        COUNT(CASE WHEN status = 'converted' THEN 1 END) as converted_leads
                    FROM leads
                    WHERE tenant_id = $1
                `;
                const summaryRes = await pool.query(summaryQuery, [tenant_id]);
                resultData = summaryRes.rows[0];
        }

        res.json({
            success: true,
            type: type || 'summary',
            data: resultData
        });

    } catch (error) {
        next(error);
    }
};

module.exports = {
    getLeadsReport
};
