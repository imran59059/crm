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

                let qualifiedCriteria = "ls.status_category IN ('CONVERTED', 'WORKING')"; // Standard qualification
                if (qualifiedStatus) {
                    qualifiedCriteria = `l.status = $${paramIndex++}`;
                    sourceParams.push(qualifiedStatus);
                }

                const sourceQuery = `
                    SELECT 
                        l.source,
                        COUNT(l.id) as total_leads,
                        SUM(CASE WHEN ${qualifiedCriteria} THEN 1 ELSE 0 END) as qualified_leads,
                        SUM(CASE WHEN ls.status_category = 'CONVERTED' THEN 1 ELSE 0 END) as converted_leads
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

            case 'aging-performance': {
                const { sources, owner, status } = req.query;
                const aParams = [tenant_id];
                let aIndex = 2;
                let aFilter = '';

                if (sources) {
                    const sArr = Array.isArray(sources) ? sources : [sources];
                    if (sArr.length > 0 && !sArr.includes('All Sources')) {
                        aFilter += ` AND l.source = ANY($${aIndex++})`;
                        aParams.push(sArr);
                    }
                }
                if (owner) {
                    const oArr = Array.isArray(owner) ? owner : [owner];
                    if (oArr.length > 0 && !oArr.includes('All Owners')) {
                        aFilter += ` AND l.owner_id = ANY($${aIndex++})`;
                        aParams.push(oArr);
                    }
                }
                if (status) {
                    const stArr = Array.isArray(status) ? status : [status];
                    if (stArr.length > 0 && !stArr.includes('All Statuses')) {
                        aFilter += ` AND l.status = ANY($${aIndex++})`;
                        aParams.push(stArr);
                    }
                }

                // Query 1: Buckets
                const bucketQuery = `
                    SELECT bucket, leads FROM (
                        SELECT 
                            CASE 
                                WHEN l.created_at >= CURRENT_TIMESTAMP - INTERVAL '2 days' THEN '0-2 days'
                                WHEN l.created_at >= CURRENT_TIMESTAMP - INTERVAL '7 days' THEN '3-7 days'
                                WHEN l.created_at >= CURRENT_TIMESTAMP - INTERVAL '14 days' THEN '8-14 days'
                                ELSE '15+ days'
                            END as bucket,
                            COUNT(*) as leads
                        FROM leads l
                        LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                        WHERE l.tenant_id = $1 AND (ls.status_category IS NULL OR ls.status_category != 'CONVERTED')
                        ${aFilter}
                        GROUP BY 1
                    ) s
                    ORDER BY CASE 
                        WHEN bucket = '0-2 days' THEN 1
                        WHEN bucket = '3-7 days' THEN 2
                        WHEN bucket = '8-14 days' THEN 3
                        ELSE 4
                    END
                `;

                const ownerAgingQuery = `
                    SELECT 
                        COALESCE(NULLIF(TRIM(CONCAT(u.first_name, ' ', u.last_name)), ''), 'Unassigned') as owner,
                        SUM(CASE WHEN l.created_at <= CURRENT_TIMESTAMP - INTERVAL '7 days' THEN 1 ELSE 0 END) as "aged7Plus",
                        SUM(CASE WHEN l.created_at <= CURRENT_TIMESTAMP - INTERVAL '15 days' THEN 1 ELSE 0 END) as "aged15Plus"
                    FROM leads l
                    LEFT JOIN users u ON l.owner_id = u.id
                    LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    WHERE l.tenant_id = $1 AND (ls.status_category IS NULL OR ls.status_category != 'CONVERTED')
                    ${aFilter}
                    GROUP BY u.id, u.first_name, u.last_name
                    ORDER BY "aged15Plus" DESC
                `;

                const [bRes, oRes] = await Promise.all([
                    pool.query(bucketQuery, aParams),
                    pool.query(ownerAgingQuery, aParams)
                ]);

                resultData = {
                    buckets: bRes.rows,
                    byOwner: oRes.rows.map(r => ({
                        owner: r.owner,
                        aged7Plus: parseInt(r.aged7Plus || 0),
                        aged15Plus: parseInt(r.aged15Plus || 0)
                    }))
                };
                break;
            }

            case 'aging-stale': {
                const { sources, owner, status } = req.query;
                const asParams = [tenant_id];
                let asIndex = 2;
                let asFilter = '';

                if (sources) {
                    const sArr = Array.isArray(sources) ? sources : [sources];
                    if (sArr.length > 0 && !sArr.includes('All Sources')) {
                        asFilter += ` AND l.source = ANY($${asIndex++})`;
                        asParams.push(sArr);
                    }
                }
                if (owner) {
                    const oArr = Array.isArray(owner) ? owner : [owner];
                    if (oArr.length > 0 && !oArr.includes('All Owners')) {
                        asFilter += ` AND l.owner_id = ANY($${asIndex++})`;
                        asParams.push(oArr);
                    }
                }
                if (status) {
                    const stArr = Array.isArray(status) ? status : [status];
                    if (stArr.length > 0 && !stArr.includes('All Statuses')) {
                        asFilter += ` AND l.status = ANY($${asIndex++})`;
                        asParams.push(stArr);
                    }
                }

                const staleQuery = `
                    SELECT 
                        l.id,
                        l.first_name || ' ' || l.last_name as name,
                        l.source,
                        COALESCE(NULLIF(TRIM(CONCAT(u.first_name, ' ', u.last_name)), ''), 'Unassigned') as owner,
                        ls.label as status,
                        EXTRACT(DAY FROM (CURRENT_TIMESTAMP - l.created_at))::INT as age,
                        TO_CHAR(l.updated_at, 'YYYY-MM-DD') as last_activity
                    FROM leads l
                    LEFT JOIN users u ON l.owner_id = u.id
                    LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    WHERE l.tenant_id = $1 
                    AND l.created_at <= CURRENT_TIMESTAMP - INTERVAL '15 days'
                    AND (ls.status_category IS NULL OR ls.status_category != 'CONVERTED')
                    ${asFilter}
                    ORDER BY age DESC
                    LIMIT 100
                `;

                const staleRes = await pool.query(staleQuery, asParams);
                resultData = staleRes.rows;
                break;
            }

            case 'aging':
                // Keeping original one for backward compatibility if any, but our new UI will use performance and stale
                const agingQuery = `
                    SELECT bucket, count FROM (
                        SELECT 
                            CASE 
                                WHEN l.created_at >= CURRENT_TIMESTAMP - INTERVAL '2 days' THEN '0-2 days'
                                WHEN l.created_at >= CURRENT_TIMESTAMP - INTERVAL '7 days' THEN '3-7 days'
                                WHEN l.created_at >= CURRENT_TIMESTAMP - INTERVAL '14 days' THEN '8-14 days'
                                ELSE '15+ days'
                            END as bucket,
                            COUNT(*) as count
                        FROM leads l
                        LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                        WHERE l.tenant_id = $1 AND (ls.status_category IS NULL OR ls.status_category != 'CONVERTED')
                        GROUP BY 1
                    ) s
                    ORDER BY CASE 
                        WHEN bucket = '0-2 days' THEN 1
                        WHEN bucket = '3-7 days' THEN 2
                        WHEN bucket = '8-14 days' THEN 3
                        ELSE 4
                    END
                `;
                const agingRes = await pool.query(agingQuery, [tenant_id]);
                resultData = agingRes.rows;
                break;

            case 'aging-trend': {
                const { sources, owner, status } = req.query;
                const atParams = [tenant_id];
                let atIndex = 2;
                let atFilter = '';

                if (sources) {
                    const sArr = Array.isArray(sources) ? sources : [sources];
                    if (sArr.length > 0 && !sArr.includes('All Sources')) {
                        atFilter += ` AND l.source = ANY($${atIndex++})`;
                        atParams.push(sArr);
                    }
                }
                if (owner) {
                    const oArr = Array.isArray(owner) ? owner : [owner];
                    if (oArr.length > 0 && !oArr.includes('All Owners')) {
                        atFilter += ` AND l.owner_id = ANY($${atIndex++})`;
                        atParams.push(oArr);
                    }
                }
                if (status) {
                    const stArr = Array.isArray(status) ? status : [status];
                    if (stArr.length > 0 && !stArr.includes('All Statuses')) {
                        atFilter += ` AND l.status = ANY($${atIndex++})`;
                        atParams.push(stArr);
                    }
                }

                const trendQuery = `
                    SELECT 
                        TO_CHAR(DATE_TRUNC('week', l.created_at), 'Mon DD') as week,
                        DATE_TRUNC('week', l.created_at) as week_date,
                        SUM(CASE WHEN l.created_at <= CURRENT_TIMESTAMP - INTERVAL '7 days' THEN 1 ELSE 0 END) as "aged7Plus",
                        SUM(CASE WHEN l.created_at <= CURRENT_TIMESTAMP - INTERVAL '15 days' THEN 1 ELSE 0 END) as "aged15Plus"
                    FROM leads l
                    LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    WHERE l.tenant_id = $1 AND (ls.status_category IS NULL OR ls.status_category != 'CONVERTED')
                    ${atFilter}
                    GROUP BY 1, 2
                    ORDER BY 2 ASC
                    LIMIT 12
                `;

                const trendRes = await pool.query(trendQuery, atParams);
                resultData = trendRes.rows.map(r => ({
                    week: r.week,
                    aged7Plus: parseInt(r.aged7Plus),
                    aged15Plus: parseInt(r.aged15Plus)
                }));
                break;
            }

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
                    tDateClause += ` AND l.created_at >= $${tParamIndex++}`;
                    trendParams.push(startDate);
                }
                if (endDate) {
                    tDateClause += ` AND l.created_at <= $${tParamIndex++}`;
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
                        DATE_TRUNC('day', l.created_at) as date,
                        l.source,
                        COUNT(*) as count
                    FROM leads l
                    WHERE tenant_id = $1
                    ${tDateClause}
                    ${tSourceClause}
                    ${tOwnerClause}
                    GROUP BY 1, 2
                    ORDER BY 1 ASC
                `;

                const trendRes = await pool.query(trendQuery, trendParams);
                resultData = trendRes.rows;
                break;
            }

            case 'funnel-trend': {
                const { startDate, endDate, sources, owner } = req.query;
                const fTrendParams = [tenant_id, startDate || '1970-01-01', endDate || '9999-12-31'];
                let ftIndex = 4;
                let ftFilterClause = '';

                if (sources) {
                    const sourcesArray = Array.isArray(sources) ? sources : [sources];
                    if (sourcesArray.length > 0 && !sourcesArray.includes('All Sources')) {
                        ftFilterClause += ` AND l.source = ANY($${ftIndex++})`;
                        fTrendParams.push(sourcesArray);
                    }
                }
                if (owner && owner !== 'All Owners') {
                    ftFilterClause += ` AND l.owner_id = $${ftIndex++}`;
                    fTrendParams.push(owner);
                }

                // Get all active statuses to initialize pivoted data
                const stRes = await pool.query(`
                    SELECT value FROM lead_statuses 
                    WHERE (tenant_id = $1 OR tenant_id IS NULL) AND is_active = true
                `, [tenant_id]);
                const allStatusValues = stRes.rows.map(r => r.value);

                const fTrendQuery = `
                    WITH lead_entries AS (
                        -- Initial stage entries (when lead was created)
                        SELECT 
                            l.status,
                            DATE_TRUNC('month', l.created_at) as month,
                            l.id as lead_id
                        FROM leads l
                        WHERE l.tenant_id = $1 AND l.created_at >= $2 AND l.created_at <= $3
                        ${ftFilterClause}

                        UNION ALL

                        -- Status changes recorded in audit logs
                        SELECT 
                            al.new_values->>'status' as status,
                            DATE_TRUNC('month', al.created_at) as month,
                            al.entity_id as lead_id
                        FROM audit_logs al
                        JOIN leads l ON al.entity_id = l.id
                        WHERE al.tenant_id = $1 AND al.entity_table = 'leads' 
                        AND (al.new_values ? 'status' OR al.action = 'CONVERT')
                        AND al.created_at >= $2 AND al.created_at <= $3
                        ${ftFilterClause}
                    )
                    SELECT 
                        TO_CHAR(month, 'Mon') as month,
                        status,
                        COUNT(DISTINCT lead_id) as count,
                        month as month_date
                    FROM lead_entries
                    WHERE status IS NOT NULL
                    GROUP BY month, status
                    ORDER BY month_date ASC
                `;

                const fTrendRes = await pool.query(fTrendQuery, fTrendParams);

                const pivotedData = [];
                const monthMap = new Map();

                fTrendRes.rows.forEach(row => {
                    if (!monthMap.has(row.month)) {
                        const monthObj = { month: row.month };
                        // Initialize all known statuses to 0
                        allStatusValues.forEach(v => monthObj[v] = 0);
                        monthObj['won'] = 0; // Ensure won is present
                        monthMap.set(row.month, monthObj);
                        pivotedData.push(monthObj);
                    }
                    const monthObj = monthMap.get(row.month);
                    monthObj[row.status] = parseInt(row.count);
                    if (row.status === 'converted') monthObj['won'] = parseInt(row.count);
                });

                resultData = pivotedData;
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
                        ls.order_index,
                        ls.status_category 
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
                    SELECT DISTINCT l.id, l.status, l.created_at 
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
                    SELECT entity_id, old_values->>'status' as from_status, new_values->>'status' as to_status, action, created_at
                    FROM audit_logs
                    WHERE tenant_id = $1 AND entity_table = 'leads' AND entity_id = ANY($2)
                    AND (new_values ? 'status' OR old_values ? 'status' OR action = 'CONVERT')
                    ORDER BY created_at ASC
                `, [tenant_id, leadIds]);

                const leadHistory = {}; // leadId -> Set of statuses visited
                const stageDurations = {};
                const lastEntry = {};

                const firstStageValue = stages.length > 0 ? stages[0].value : null;

                // Initialize: Every lead has visited at least its current status
                const leadCreationTimes = {};
                leadsRes.rows.forEach(idRow => {
                    const lDate = new Date(idRow.created_at);
                    leadCreationTimes[idRow.id] = lDate;
                    let current = leadCurrentStatus[idRow.id];

                    // CRITICAL: Initialize history with current and starting stage
                    leadHistory[idRow.id] = new Set();
                    if (current) leadHistory[idRow.id].add(current);
                    if (firstStageValue) leadHistory[idRow.id].add(firstStageValue);
                });

                historyRes.rows.forEach(log => {
                    const leadId = log.entity_id;
                    if (!leadHistory[leadId]) return;

                    const time = new Date(log.created_at);
                    let fs = log.from_status;
                    let ts = log.to_status;

                    // Handle Conversion action
                    if (log.action === 'CONVERT' && !ts) ts = 'won';

                    if (fs === 'converted') fs = 'won';
                    if (ts === 'converted') ts = 'won';

                    // Update path history
                    if (fs) leadHistory[leadId].add(fs);
                    if (ts) leadHistory[leadId].add(ts);

                    // If this is the first log/change we see, anchor the duration from lead creation
                    if (!lastEntry[leadId]) {
                        // Use the provided 'from' status or assume the system's first stage
                        let initialStatus = fs || firstStageValue;
                        if (initialStatus) {
                            const duration = (time - leadCreationTimes[leadId]) / (1000 * 60 * 60 * 24);
                            if (duration >= 0) {
                                if (!stageDurations[initialStatus]) stageDurations[initialStatus] = [];
                                stageDurations[initialStatus].push(duration);
                            }
                        }
                    } else if (fs && lastEntry[leadId].status === fs) {
                        const duration = (time - lastEntry[leadId].time) / (1000 * 60 * 60 * 24);
                        if (duration >= 0) {
                            if (!stageDurations[fs]) stageDurations[fs] = [];
                            stageDurations[fs].push(duration);
                        }
                    }

                    if (ts) {
                        lastEntry[leadId] = { status: ts, time: time };
                    }
                });

                // Optional: For leads still in their current stage, count time until now/endDate
                const reportEndDate = endDate ? new Date(endDate) : new Date();
                leadIds.forEach(id => {
                    const last = lastEntry[id] || { status: firstStageValue, time: leadCreationTimes[id] };
                    if (last && last.status && last.status !== 'won' && last.status !== 'lost') {
                        const duration = (reportEndDate - last.time) / (1000 * 60 * 60 * 24);
                        if (duration > 0) {
                            if (!stageDurations[last.status]) stageDurations[last.status] = [];
                            stageDurations[last.status].push(duration);
                        }
                    }
                });

                // 5. Aggregate counts with path intelligence
                const finalStages = stages.map((s, idx) => {
                    let count = 0;
                    const isWon = s.status_category === 'CONVERTED';
                    const isLost = s.status_category === 'DISQUALIFIED' || s.status_category === 'UNQUALIFIED';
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

                    let avgTime = null;
                    if (stageDurations[s.value] && stageDurations[s.value].length > 0) {
                        avgTime = stageDurations[s.value].reduce((a, b) => a + b, 0) / stageDurations[s.value].length;
                    }

                    return {
                        id: s.value,
                        label: s.label,
                        color: s.color || "#64748b",
                        count: count,
                        avgTime: avgTime,
                        category: s.status_category,
                        is_won: isWon,
                        is_lost: isLost,
                        is_terminal: isTerminal
                    };
                });

                resultData = { stages: finalStages };
                break;
            }

            case 'conversion-performance': {
                const { sources, owner } = req.query;
                const cParams = [tenant_id, startDate || '1970-01-01', endDate || '9999-12-31'];
                let cIndex = 4;
                let cFilter = '';

                if (sources) {
                    const sArr = Array.isArray(sources) ? sources : [sources];
                    if (sArr.length > 0 && !sArr.includes('All Sources')) {
                        cFilter += ` AND l.source = ANY($${cIndex++})`;
                        cParams.push(sArr);
                    }
                }
                if (owner && owner !== 'All Owners') {
                    cFilter += ` AND l.owner_id = $${cIndex++}`;
                    cParams.push(owner);
                }

                // Query 1: By Source
                const sourcePerfQuery = `
                    SELECT 
                        l.source,
                        COUNT(l.id) as leads,
                        SUM(CASE WHEN ls.status_category = 'CONVERTED' THEN 1 ELSE 0 END) as opportunities
                    FROM leads l
                    LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    WHERE l.tenant_id = $1 AND l.created_at >= $2 AND l.created_at <= $3
                    ${cFilter}
                    GROUP BY l.source
                    ORDER BY leads DESC
                `;

                // Query 2: By Agent
                const agentPerfQuery = `
                    SELECT 
                        CONCAT(u.first_name, ' ', u.last_name) as agent,
                        COUNT(l.id) as leads,
                        SUM(CASE WHEN ls.status_category = 'CONVERTED' THEN 1 ELSE 0 END) as opportunities
                    FROM leads l
                    JOIN users u ON l.owner_id = u.id
                    LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    WHERE l.tenant_id = $1 AND l.created_at >= $2 AND l.created_at <= $3
                    ${cFilter}
                    GROUP BY u.id, u.first_name, u.last_name
                    ORDER BY leads DESC
                `;

                // Query 3: By Source AND Agent (for table)
                const combinedPerfQuery = `
                    SELECT 
                        l.source,
                        CONCAT(u.first_name, ' ', u.last_name) as agent,
                        COUNT(l.id) as leads,
                        SUM(CASE WHEN ls.status_category = 'CONVERTED' THEN 1 ELSE 0 END) as opportunities
                    FROM leads l
                    JOIN users u ON l.owner_id = u.id
                    LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    WHERE l.tenant_id = $1 AND l.created_at >= $2 AND l.created_at <= $3
                    ${cFilter}
                    GROUP BY l.source, u.id, u.first_name, u.last_name
                    ORDER BY leads DESC
                `;

                const [sRes, aRes, cRes] = await Promise.all([
                    pool.query(sourcePerfQuery, cParams),
                    pool.query(agentPerfQuery, cParams),
                    pool.query(combinedPerfQuery, cParams)
                ]);

                // Map results to include conversionRate
                const mapRow = r => ({
                    ...r,
                    leads: parseInt(r.leads),
                    opportunities: parseInt(r.opportunities),
                    conversionRate: r.leads > 0 ? parseFloat(((r.opportunities / r.leads) * 100).toFixed(1)) : 0
                });

                resultData = {
                    bySource: sRes.rows.map(mapRow),
                    byAgent: aRes.rows.map(mapRow),
                    bySourceAndAgent: cRes.rows.map(mapRow)
                };
                break;
            }

            case 'conversion-trend': {
                const { sources, owner } = req.query;
                const ctParams = [tenant_id, startDate || '1970-01-01', endDate || '9999-12-31'];
                let ctIndex = 4;
                let ctFilter = '';

                if (sources) {
                    const sArr = Array.isArray(sources) ? sources : [sources];
                    if (sArr.length > 0 && !sArr.includes('All Sources')) {
                        ctFilter += ` AND l.source = ANY($${ctIndex++})`;
                        ctParams.push(sArr);
                    }
                }
                if (owner && owner !== 'All Owners') {
                    ctFilter += ` AND l.owner_id = $${ctIndex++}`;
                    ctParams.push(owner);
                }

                const trendQuery = `
                    SELECT 
                        TO_CHAR(DATE_TRUNC('month', l.created_at), 'Mon') as period,
                        DATE_TRUNC('month', l.created_at) as period_date,
                        COUNT(l.id) as leads,
                        SUM(CASE WHEN ls.status_category = 'CONVERTED' THEN 1 ELSE 0 END) as opportunities
                    FROM leads l
                    LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    WHERE l.tenant_id = $1 AND l.created_at >= $2 AND l.created_at <= $3
                    ${ctFilter}
                    GROUP BY period, period_date
                    ORDER BY period_date ASC
                `;

                const trendRes = await pool.query(trendQuery, ctParams);
                resultData = trendRes.rows.map(r => ({
                    period: r.period,
                    conversionRate: r.leads > 0 ? parseFloat(((parseInt(r.opportunities) / parseInt(r.leads)) * 100).toFixed(1)) : 0
                }));
                break;
            }

            default:
                // Return a summary if no specific type is requested
                const summaryQuery = `
                    SELECT 
                        COUNT(*) as total_leads,
                        COUNT(CASE WHEN lead_quality = 'hot' THEN 1 END) as hot_leads,
                        COUNT(CASE WHEN ls.status_category = 'OPEN' THEN 1 END) as new_leads,
                        COUNT(CASE WHEN ls.status_category = 'CONVERTED' THEN 1 END) as converted_leads
                    FROM leads l
                    LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    WHERE l.tenant_id = $1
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
