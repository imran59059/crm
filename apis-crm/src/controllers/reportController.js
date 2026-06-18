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
                    WHERE tenant_id = $1 AND deleted_at IS NULL AND source IS NOT NULL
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
                    WHERE l.tenant_id = $1 AND l.deleted_at IS NULL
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
                    WHERE l.tenant_id = $1 AND l.deleted_at IS NULL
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
                        WHERE l.tenant_id = $1 AND l.deleted_at IS NULL AND (ls.status_category IS NULL OR ls.status_category != 'CONVERTED')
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
                    WHERE l.tenant_id = $1 AND l.deleted_at IS NULL AND (ls.status_category IS NULL OR ls.status_category != 'CONVERTED')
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
                            DATE_TRUNC('month', l.created_at) as period_date,
                            l.id as lead_id
                        FROM leads l
                        WHERE l.tenant_id = $1 AND l.created_at >= $2 AND l.created_at <= $3
                        ${ftFilterClause}

                        UNION ALL

                        -- Status changes recorded in audit logs
                        SELECT 
                            (al.new_values->>'status') as status,
                            DATE_TRUNC('month', al.created_at) as period_date,
                            al.entity_id as lead_id
                        FROM audit_logs al
                        JOIN leads l ON al.entity_id::text = l.id::text
                        WHERE al.tenant_id = $1 AND al.entity_table = 'leads' 
                        AND (al.new_values->>'status' IS NOT NULL OR al.action = 'CONVERT')
                        AND al.created_at >= $2 AND al.created_at <= $3
                        ${ftFilterClause}
                    )
                    SELECT 
                        TO_CHAR(period_date, 'Mon') as month,
                        status,
                        COUNT(DISTINCT lead_id) as count,
                        period_date
                    FROM lead_entries
                    WHERE status IS NOT NULL
                    GROUP BY period_date, status
                    ORDER BY period_date ASC
                `;

                const fTrendRes = await pool.query(fTrendQuery, fTrendParams);

                const pivotedData = [];
                const monthMap = new Map();

                fTrendRes.rows.forEach(row => {
                    const monthKey = row.month; // e.g., 'Jan'
                    if (!monthMap.has(monthKey)) {
                        const monthObj = { month: monthKey };
                        // Initialize all known statuses to 0
                        allStatusValues.forEach(v => monthObj[v] = 0);
                        monthObj['won'] = 0; // Ensure won is present
                        monthMap.set(monthKey, monthObj);
                        pivotedData.push(monthObj);
                    }
                    const monthObj = monthMap.get(monthKey);
                    monthObj[row.status] = parseInt(row.count);
                    if (row.status === 'converted' || row.status === 'won') monthObj['won'] = parseInt(row.count);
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
                        (al.created_at >= $2 AND al.created_at <= $3 AND (al.new_values->>'status' IS NOT NULL OR al.old_values->>'status' IS NOT NULL OR al.action = 'CONVERT')) -- Touched in period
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
                    WHERE tenant_id = $1 AND entity_table = 'leads' AND entity_id::text = ANY($2::text[])
                    AND (new_values->>'status' IS NOT NULL OR old_values->>'status' IS NOT NULL OR action = 'CONVERT')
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

            case 'operational-summary': {
                const { sources, dateRange } = req.query;
                const oParams = [tenant_id];
                let oIndex = 2;
                let oFilter = '';

                if (sources) {
                    const sArr = Array.isArray(sources) ? sources : [sources];
                    if (sArr.length > 0 && !sArr.includes('All Sources')) {
                        oFilter += ` AND l.source = ANY($${oIndex++})`;
                        oParams.push(sArr);
                    }
                }

                // 1. KPI Counts (Today, Week, Month)
                const kpiQuery = `
                    SELECT 
                        COUNT(*) FILTER (WHERE l.created_at >= CURRENT_DATE) as today,
                        COUNT(*) FILTER (WHERE l.created_at >= CURRENT_DATE - INTERVAL '1 day' AND l.created_at < CURRENT_DATE) as yesterday,
                        COUNT(*) FILTER (WHERE l.created_at >= DATE_TRUNC('week', CURRENT_DATE)) as week,
                        COUNT(*) FILTER (WHERE l.created_at >= DATE_TRUNC('week', CURRENT_DATE) - INTERVAL '7 days' AND l.created_at < DATE_TRUNC('week', CURRENT_DATE)) as last_week,
                        COUNT(*) FILTER (WHERE l.created_at >= DATE_TRUNC('month', CURRENT_DATE)) as month,
                        COUNT(*) FILTER (WHERE l.created_at >= DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '1 month' AND l.created_at < DATE_TRUNC('month', CURRENT_DATE)) as last_month
                    FROM leads l
                    WHERE l.tenant_id = $1 ${oFilter}
                `;
                const kpiRes = await pool.query(kpiQuery, oParams);
                const kpiData = kpiRes.rows[0];

                // 2. Trend Data
                let trendQuery = '';
                if (dateRange === 'Today') {
                    trendQuery = `
                        SELECT TO_CHAR(DATE_TRUNC('hour', l.created_at), 'HH12 AM') as period, COUNT(*) as leads
                        FROM leads l
                        WHERE l.tenant_id = $1 AND l.created_at >= CURRENT_DATE
                        ${oFilter}
                        GROUP BY 1, DATE_TRUNC('hour', l.created_at)
                        ORDER BY DATE_TRUNC('hour', l.created_at) ASC
                    `;
                } else if (dateRange === 'This Week') {
                    trendQuery = `
                        SELECT TO_CHAR(DATE_TRUNC('day', l.created_at), 'Dy') as period, COUNT(*) as leads
                        FROM leads l
                        WHERE l.tenant_id = $1 AND l.created_at >= CURRENT_DATE - INTERVAL '7 days'
                        ${oFilter}
                        GROUP BY 1, DATE_TRUNC('day', l.created_at)
                        ORDER BY DATE_TRUNC('day', l.created_at) ASC
                    `;
                } else {
                    trendQuery = `
                        SELECT TO_CHAR(DATE_TRUNC('day', l.created_at), 'Mon DD') as period, COUNT(*) as leads
                        FROM leads l
                        WHERE l.tenant_id = $1 AND l.created_at >= CURRENT_DATE - INTERVAL '30 days'
                        ${oFilter}
                        GROUP BY 1, DATE_TRUNC('day', l.created_at)
                        ORDER BY DATE_TRUNC('day', l.created_at) ASC
                    `;
                }
                const trendRes = await pool.query(trendQuery, oParams);

                // 3. Status Overview
                const statusQuery = `
                    SELECT 
                        ls.status_category as category,
                        ls.label as status,
                        ls.color,
                        COUNT(*) as count
                    FROM leads l
                    JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    WHERE l.tenant_id = $1 ${oFilter}
                    GROUP BY 1, 2, 3
                    ORDER BY 1, 4 DESC
                `;
                const statusRes = await pool.query(statusQuery, oParams);

                resultData = {
                    kpis: kpiData,
                    trend: trendRes.rows,
                    statusBreakdown: statusRes.rows
                };
                break;
            }

            case 'mql-sql-summary': {
                const { sources, owner, dateRange } = req.query;
                const mParams = [tenant_id];
                let mIndex = 2;
                let mFilter = '';

                if (sources) {
                    const sArr = Array.isArray(sources) ? sources : [sources];
                    if (sArr.length > 0 && !sArr.includes('All Sources')) {
                        mFilter += ` AND l.source = ANY($${mIndex++})`;
                        mParams.push(sArr);
                    }
                }

                if (owner && owner !== 'All Owners') {
                    mFilter += ` AND l.owner_id = $${mIndex++}`;
                    mParams.push(owner);
                }

                // 1. Distribution (Donut Chart)
                // SQL >= 80, MQL >= 40, Unqualified < 40
                const distributionQuery = `
                    SELECT 
                        COUNT(*) FILTER (WHERE l.current_score >= 80) as sql_count,
                        COUNT(*) FILTER (WHERE l.current_score >= 40 AND l.current_score < 80) as mql_count,
                        COUNT(*) FILTER (WHERE l.current_score < 40 OR l.current_score IS NULL) as unqualified_count
                    FROM leads l
                    WHERE l.tenant_id = $1 ${mFilter}
                `;
                const distRes = await pool.query(distributionQuery, mParams);

                // 2. Source Wise Breakdown
                const sourceBreakdownQuery = `
                    SELECT 
                        l.source,
                        COUNT(*) as total,
                        COUNT(*) FILTER (WHERE l.current_score >= 40 AND l.current_score < 80) as mql,
                        COUNT(*) FILTER (WHERE l.current_score >= 80) as sql
                    FROM leads l
                    WHERE l.tenant_id = $1 AND l.source IS NOT NULL ${mFilter}
                    GROUP BY l.source
                    ORDER BY total DESC
                    LIMIT 10
                `;
                const sourceRes = await pool.query(sourceBreakdownQuery, mParams);

                // 3. Trend Data
                let trendQuery = `
                    SELECT 
                        TO_CHAR(DATE_TRUNC('week', l.created_at), 'Mon DD') as week,
                        DATE_TRUNC('week', l.created_at) as week_date,
                        COUNT(*) FILTER (WHERE l.current_score >= 40 AND l.current_score < 80) as mql,
                        COUNT(*) FILTER (WHERE l.current_score >= 80) as sql,
                        COUNT(*) FILTER (WHERE l.current_score < 40 OR l.current_score IS NULL) as unqualified
                    FROM leads l
                    WHERE l.tenant_id = $1 ${mFilter}
                    GROUP BY 1, 2
                    ORDER BY 2 ASC
                    LIMIT 12
                `;
                const trendRes = await pool.query(trendQuery, mParams);

                // 4. Qualification Rules (From config)
                const rulesQuery = `
                    SELECT 
                        rule_name as rule,
                        points as "mqlWeight",
                        TRUE as "sqlRequired",
                        (SELECT COUNT(*) 
                         FROM lead_scores 
                         WHERE tenant_id = $1 AND framework_type = 'AUTOMATED' AND (data->'rules'->>rule_name)::numeric > 0) * 100 / 
                        NULLIF((SELECT COUNT(*) FROM lead_scores WHERE tenant_id = $1 AND framework_type = 'AUTOMATED'), 0) as "passRate"
                    FROM scoring_rules
                    WHERE (tenant_id = $1 OR tenant_id IS NULL) AND is_active = TRUE
                `;
                const rulesRes = await pool.query(rulesQuery, [tenant_id]);

                resultData = {
                    distribution: [
                        { name: "SQL", value: parseInt(distRes.rows[0].sql_count), color: "#10b981", description: "Sales Qualified Leads" },
                        { name: "MQL", value: parseInt(distRes.rows[0].mql_count), color: "#3b82f6", description: "Marketing Qualified Leads" },
                        { name: "Unqualified", value: parseInt(distRes.rows[0].unqualified_count), color: "#e2e8f0", description: "Did not meet criteria" }
                    ],
                    sourceBreakdown: sourceRes.rows,
                    trend: trendRes.rows,
                    rules: rulesRes.rows
                };
                break;
            }

            case 'team-performance': {
                const { teams, agents, sources, dateRange } = req.query;
                const tParams = [tenant_id];
                let tIndex = 2;
                let tFilter = '';

                if (sources) {
                    const sArr = Array.isArray(sources) ? sources : [sources];
                    if (sArr.length > 0 && !sArr.includes('All Sources')) {
                        tFilter += ` AND l.source = ANY($${tIndex++})`;
                        tParams.push(sArr);
                    }
                }

                if (agents) {
                    const aArr = Array.isArray(agents) ? agents : [agents];
                    if (aArr.length > 0 && !aArr.includes('All Agents')) {
                        tFilter += ` AND l.owner_id = ANY($${tIndex++})`;
                        tParams.push(aArr);
                    }
                }

                // 1. Agent Stats
                const agentStatsQuery = `
                    WITH FirstActivity AS (
                        SELECT 
                            lead_id, 
                            MIN(occurred_at) as first_contact
                        FROM activities
                        GROUP BY lead_id
                    )
                    SELECT 
                        u.id,
                        u.first_name || ' ' || u.last_name as name,
                        'Sales' as team, -- Placeholder for team
                        COUNT(l.id) as "leadsAssigned",
                        AVG(EXTRACT(EPOCH FROM (fa.first_contact - l.created_at))/3600) as "avgResponseTime",
                        COUNT(l.id) FILTER (WHERE ls.status_category = 'CONVERTED') * 100.0 / NULLIF(COUNT(l.id), 0) as "conversionRate",
                        COUNT(l.id) FILTER (WHERE ls.status_category IN ('CONVERTED', 'DISQUALIFIED')) * 100.0 / NULLIF(COUNT(l.id), 0) as "closureRate",
                        COUNT(l.id) FILTER (WHERE fa.first_contact <= l.created_at + INTERVAL '2 hours') * 100.0 / NULLIF(COUNT(l.id), 0) as "slaCompliance"
                    FROM users u
                    LEFT JOIN leads l ON u.id = l.owner_id AND l.tenant_id = $1 ${tFilter}
                    LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    LEFT JOIN FirstActivity fa ON l.id = fa.lead_id
                    WHERE u.tenant_id = $1
                    GROUP BY u.id, u.first_name, u.last_name
                    HAVING COUNT(l.id) > 0
                    ORDER BY "leadsAssigned" DESC
                `;
                const agentRes = await pool.query(agentStatsQuery, tParams);

                // 2. Trend Data
                const trendQuery = `
                    WITH AgentWeeklyStats AS (
                        SELECT 
                            l.owner_id,
                            DATE_TRUNC('week', l.created_at) as week_date,
                            COUNT(l.id) as total_leads,
                            COUNT(l.id) FILTER (WHERE ls.status_category = 'CONVERTED') as converted_leads
                        FROM leads l
                        LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                        WHERE l.tenant_id = $1 ${tFilter}
                        GROUP BY l.owner_id, week_date
                    )
                    SELECT 
                        TO_CHAR(week_date, 'Mon DD') as week,
                        week_date,
                        AVG(converted_leads * 100.0 / NULLIF(total_leads, 0)) as "teamAvg",
                        MAX(converted_leads * 100.0 / NULLIF(total_leads, 0)) as "topPerformer",
                        MIN(converted_leads * 100.0 / NULLIF(total_leads, 0)) as "lowPerformer"
                    FROM AgentWeeklyStats
                    GROUP BY week, week_date
                    ORDER BY week_date ASC
                    LIMIT 12
                `;
                const trendRes = await pool.query(trendQuery, tParams);

                resultData = {
                    agents: agentRes.rows.map(r => ({
                        ...r,
                        avgResponseTime: parseFloat(r.avgResponseTime || 0).toFixed(1),
                        conversionRate: parseFloat(r.conversionRate || 0).toFixed(1),
                        closureRate: parseFloat(r.closureRate || 0).toFixed(1),
                        slaCompliance: Math.round(parseFloat(r.slaCompliance || 0))
                    })),
                    trend: trendRes.rows.map(r => ({
                        week: r.week,
                        teamAvg: parseFloat(r.teamAvg || 0).toFixed(1),
                        topPerformer: parseFloat(r.topPerformer || 0).toFixed(1),
                        lowPerformer: parseFloat(r.lowPerformer || 0).toFixed(1)
                    }))
                };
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

/**
 * Sales Report Controller
 */
const getSalesReport = async (req, res, next) => {
    try {
        const { tenant_id } = req.user;
        let { type, pipelineId, startDate, endDate, dateRange, sources, owner } = req.query;

        if (dateRange && !startDate && !endDate) {
            const now = new Date();
            if (dateRange === 'Last 7 Days') {
                startDate = new Date(new Date().setDate(now.getDate() - 7)).toISOString();
            } else if (dateRange === 'Last 30 Days') {
                startDate = new Date(new Date().setDate(now.getDate() - 30)).toISOString();
            } else if (dateRange === 'Last 60 Days') {
                startDate = new Date(new Date().setDate(now.getDate() - 60)).toISOString();
            } else if (dateRange === 'Last 90 Days') {
                startDate = new Date(new Date().setDate(now.getDate() - 90)).toISOString();
            } else if (dateRange === 'Last 6 Months') {
                startDate = new Date(new Date().setMonth(now.getMonth() - 6)).toISOString();
            } else if (dateRange === 'This Month') {
                startDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
            } else if (dateRange === 'This Quarter') {
                const quarter = Math.floor(now.getMonth() / 3);
                startDate = new Date(now.getFullYear(), quarter * 3, 1).toISOString();
            } else if (dateRange === 'This Year' || dateRange === 'Last Year') {
                startDate = new Date(now.getFullYear(), 0, 1).toISOString();
            } else if (dateRange === 'Last 12 Months') {
                startDate = new Date(new Date().setFullYear(now.getFullYear() - 1)).toISOString();
            }
        }

        let resultData = {};

        switch (type) {
            case 'deal-funnel': {
                // 1. Get stages for the pipeline
                let pipelineClause = '';
                const pipelineParams = [tenant_id];
                if (pipelineId) {
                    pipelineClause = 'AND id = $2';
                    pipelineParams.push(pipelineId);
                } else {
                    pipelineClause = 'AND is_default = true';
                }

                const pipelineRes = await pool.query(
                    `SELECT id FROM pipelines WHERE tenant_id = $1 ${pipelineClause} LIMIT 1`,
                    pipelineParams
                );

                if (pipelineRes.rows.length === 0) {
                    resultData = { stages: [] };
                    break;
                }

                const currentPipelineId = pipelineRes.rows[0].id;

                const stagesRes = await pool.query(
                    `SELECT id, name, position, win_probability, stage_category 
                     FROM pipeline_stages 
                     WHERE tenant_id = $1 AND pipeline_id = $2
                     ORDER BY position ASC`,
                    [tenant_id, currentPipelineId]
                );

                const stages = stagesRes.rows;

                // 2. Get deal counts for each stage
                let filters = 'AND d.tenant_id = $1 AND d.pipeline_id = $2';
                const countParams = [tenant_id, currentPipelineId];
                let pIndex = 3;

                if (startDate) {
                    filters += ` AND d.created_at >= $${pIndex++}`;
                    countParams.push(startDate);
                }
                if (endDate) {
                    filters += ` AND d.created_at <= $${pIndex++}`;
                    countParams.push(endDate);
                }

                // Note: Source and owner filters can be added here if needed, 
                // but deals might not have 'source' directly (it's often from lead)
                // Assuming deals have owner_id

                if (owner && owner !== 'All Owners') {
                    // Check if owner is a UUID (user_id) or name
                    // In deal-funnel-report.tsx, we pass owner name if not 'All Owners'
                    // but it's better to pass ID. For now let's support name join if needed or ID.
                    // The UI currently has owners as names.

                    filters += ` AND (u.first_name || ' ' || u.last_name = $${pIndex} OR d.owner_id::text = $${pIndex})`;
                    countParams.push(owner);
                    pIndex++;
                }

                const countsRes = await pool.query(
                    `SELECT stage_id, COUNT(*) as count
                     FROM deals d
                     LEFT JOIN users u ON d.owner_id = u.id
                     WHERE 1=1 ${filters}
                     GROUP BY stage_id`,
                    countParams
                );

                const countsMap = {};
                countsRes.rows.forEach(r => countsMap[r.stage_id] = parseInt(r.count));

                // 3. Calculate path history (similar to leads, but for deals)
                // For now, let's do a simpler count based on current stage 
                // and assume deals follow the path for the funnel visualization

                // 3. Calculate Average Time in Stage (using audit logs)
                const timeInStageRes = await pool.query(
                    `WITH stage_changes AS (
                        SELECT 
                            entity_id,
                            (new_values::jsonb->>'stage_id')::uuid as stage_id,
                            created_at,
                            LEAD(created_at) OVER (PARTITION BY entity_id ORDER BY created_at) as next_change
                        FROM audit_logs
                        WHERE tenant_id = $1 AND entity_table = 'deals' 
                        AND (new_values::jsonb ? 'stage_id')
                    )
                    SELECT 
                        stage_id,
                        AVG(EXTRACT(EPOCH FROM (COALESCE(next_change, CURRENT_TIMESTAMP) - created_at))/86400) as avg_days
                    FROM stage_changes
                    WHERE stage_id IS NOT NULL
                    GROUP BY stage_id`,
                    [tenant_id]
                );

                const timeInStageMap = {};
                timeInStageRes.rows.forEach(r => {
                    const days = parseFloat(r.avg_days);
                    if (days < 1) {
                        const hours = days * 24;
                        timeInStageMap[r.stage_id] = hours < 1 ? '< 1h' : `${Math.round(hours)}h`;
                    } else {
                        timeInStageMap[r.stage_id] = `${Math.round(days)}d`;
                    }
                });

                const finalStages = stages.map(s => ({
                    id: s.id,
                    label: s.name,
                    count: countsMap[s.id] || 0,
                    category: s.stage_category,
                    winProbability: s.win_probability,
                    avgTime: timeInStageMap[s.id] || '0d',
                    color: s.stage_category === 'Closed Won' ? '#10b981' :
                        s.stage_category === 'Closed Lost' ? '#ef4444' : '#3b82f6'
                }));

                const totalRes = await pool.query(
                    `SELECT COUNT(*) as total
                     FROM deals d
                     LEFT JOIN users u ON d.owner_id = u.id
                     WHERE 1=1 ${filters}`,
                    countParams
                );

                resultData = {
                    stages: finalStages,
                    totalDeals: parseInt(totalRes.rows[0].total || 0)
                };
                break;
            }

            case 'revenue-tracking': {
                let filters = 'AND d.tenant_id = $1 AND s.stage_category = \'Closed Won\'';
                const params = [tenant_id];
                let pIndex = 2;

                if (startDate) {
                    filters += ` AND COALESCE(d.won_at, d.updated_at) >= $${pIndex++}`;
                    params.push(startDate);
                }
                if (endDate) {
                    filters += ` AND COALESCE(d.won_at, d.updated_at) <= $${pIndex++}`;
                    params.push(endDate);
                }
                if (owner && owner !== 'All Owners') {
                    const ownerArr = Array.isArray(owner) ? owner : [owner];
                    const placeholders1 = ownerArr.map(() => `$${pIndex++}`).join(',');
                    const placeholders2 = ownerArr.map(() => `$${pIndex++}`).join(',');
                    filters += ` AND (u.first_name || ' ' || u.last_name IN (${placeholders1}) OR d.owner_id::text IN (${placeholders2}))`;
                    params.push(...ownerArr, ...ownerArr);
                }

                // Industry filter
                const industriesRaw = req.query.industries; // Array of industries
                if (industriesRaw) {
                    const indArr = Array.isArray(industriesRaw)
                        ? industriesRaw.filter(i => i !== 'All Industries')
                        : (industriesRaw !== 'All Industries' ? [industriesRaw] : []);

                    if (indArr.length > 0) {
                        const placeholders = indArr.map(() => `$${pIndex++}`).join(',');
                        filters += ` AND c.industry IN (${placeholders})`;
                        params.push(...indArr);
                    }
                }

                // 1. Customer Revenue Details
                const companiesRes = await pool.query(
                    `SELECT 
                        COALESCE(c.name, 'No Customer') as customer, 
                        COALESCE(c.industry, 'Unknown') as industry, 
                        COUNT(d.id) as deals, 
                        SUM(d.amount) as revenue, 
                        TO_CHAR(MAX(COALESCE(d.won_at, d.updated_at)), 'YYYY-MM-DD') as "lastDealDate",
                        COALESCE(u.first_name || ' ' || u.last_name, 'Unassigned') as owner
                    FROM deals d
                    LEFT JOIN customers c ON d.customer_id = c.id
                    LEFT JOIN users u ON d.owner_id = u.id
                    JOIN pipeline_stages s ON d.stage_id = s.id
                    WHERE 1=1 ${filters}
                    GROUP BY c.id, c.name, c.industry, u.id, u.first_name, u.last_name
                    ORDER BY revenue DESC`,
                    params
                );

                // 2. Revenue Trend
                const trendRes = await pool.query(
                    `SELECT 
                        TO_CHAR(COALESCE(d.won_at, d.updated_at), 'Mon') as month,
                        SUM(d.amount) as revenue,
                        MIN(COALESCE(d.won_at, d.updated_at)) as month_date
                    FROM deals d
                    JOIN pipeline_stages s ON d.stage_id = s.id
                    LEFT JOIN customers c ON d.customer_id = c.id
                    LEFT JOIN users u ON d.owner_id = u.id
                    WHERE 1=1 ${filters}
                    GROUP BY TO_CHAR(COALESCE(d.won_at, d.updated_at), 'Mon')
                    ORDER BY MIN(COALESCE(d.won_at, d.updated_at))`,
                    params
                );

                const customerRevenue = companiesRes.rows.map(r => ({
                    ...r,
                    deals: parseInt(r.deals),
                    revenue: parseFloat(r.revenue || 0)
                }));

                const totalRevenue = customerRevenue.reduce((sum, c) => sum + c.revenue, 0);

                resultData = {
                    customerRevenue,
                    revenueTrend: trendRes.rows.map(r => ({
                        month: r.month,
                        revenue: parseFloat(r.revenue || 0)
                    })),
                    totalRevenue,
                    totalCustomers: customerRevenue.length
                };
                break;
            }

            case 'customer-portfolio':
            case 'company-portfolio': {
                let filters = 'AND d.tenant_id = $1 AND s.stage_category = \'Closed Won\'';
                const params = [tenant_id];
                let pIndex = 2;

                if (startDate) {
                    filters += ` AND COALESCE(d.won_at, d.updated_at) >= $${pIndex++}`;
                    params.push(startDate);
                }
                if (endDate) {
                    filters += ` AND COALESCE(d.won_at, d.updated_at) <= $${pIndex++}`;
                    params.push(endDate);
                }
                if (owner && owner !== 'All Owners') {
                    const ownerArr = Array.isArray(owner) ? owner : [owner];
                    const placeholders1 = ownerArr.map(() => `$${pIndex++}`).join(',');
                    const placeholders2 = ownerArr.map(() => `$${pIndex++}`).join(',');
                    filters += ` AND (u.first_name || ' ' || u.last_name IN (${placeholders1}) OR d.owner_id::text IN (${placeholders2}))`;
                    params.push(...ownerArr, ...ownerArr);
                }

                // 1. Industry Aggregates
                const industryRes = await pool.query(
                    `SELECT 
                        LOWER(REPLACE(COALESCE(NULLIF(c.industry, ''), 'Other'), ' ', '-')) as id,
                        COALESCE(NULLIF(c.industry, ''), 'Other') as industry,
                        COUNT(DISTINCT c.id) as customers,
                        SUM(d.amount) as revenue,
                        COUNT(d.id) as deals
                    FROM deals d
                    LEFT JOIN customers c ON d.customer_id = c.id
                    LEFT JOIN users u ON d.owner_id = u.id
                    JOIN pipeline_stages s ON d.stage_id = s.id
                    WHERE 1=1 ${filters}
                    GROUP BY 1, 2
                    ORDER BY revenue DESC`,
                    params
                );

                // 2. Customer Details for each industry
                const companyDetailsRes = await pool.query(
                    `SELECT 
                        COALESCE(NULLIF(c.industry, ''), 'Other') as industry,
                        c.id as customer_id,
                        c.name as name,
                        SUM(d.amount) as revenue,
                        COUNT(d.id) as deals,
                        COALESCE(u.first_name || ' ' || u.last_name, 'Unassigned') as owner
                    FROM deals d
                    LEFT JOIN customers c ON d.customer_id = c.id
                    LEFT JOIN users u ON d.owner_id = u.id
                    JOIN pipeline_stages s ON d.stage_id = s.id
                    WHERE 1=1 ${filters}
                    GROUP BY 1, 2, 3, u.first_name, u.last_name
                    ORDER BY industry, revenue DESC`,
                    params
                );

                const colorPalette = ["#3b82f6", "#6366f1", "#10b981", "#8b5cf6", "#f59e0b", "#ec4899", "#14b8a6", "#f43f5e", "#84cc16"];
                const bgPalette = ["bg-blue-500", "bg-indigo-500", "bg-emerald-500", "bg-purple-500", "bg-amber-500", "bg-pink-500", "bg-teal-500", "bg-rose-500", "bg-lime-500"];

                const industryData = industryRes.rows.map((row, idx) => {
                    const customers = companyDetailsRes.rows.filter(c => c.industry === row.industry);
                    const revenue = parseFloat(row.revenue || 0);
                    const deals = parseInt(row.deals || 0);

                    return {
                        id: row.id,
                        industry: row.industry,
                        customers: parseInt(row.customers),
                        revenue,
                        deals,
                        avgDealSize: deals > 0 ? revenue / deals : 0,
                        color: colorPalette[idx % colorPalette.length],
                        bgColor: bgPalette[idx % bgPalette.length],
                        customerList: customers.map(c => ({
                            id: c.customer_id,
                            name: c.name,
                            revenue: parseFloat(c.revenue || 0),
                            deals: parseInt(c.deals || 0),
                            owner: c.owner
                        }))
                    };
                });

                resultData = {
                    industryData,
                    totalRevenue: industryData.reduce((sum, i) => sum + i.revenue, 0),
                    totalCustomers: industryData.reduce((sum, i) => sum + i.customers, 0),
                    totalDeals: industryData.reduce((sum, i) => sum + i.deals, 0)
                };
                break;
            }

            case 'customer-owners':
            case 'company-owners': {
                const ownersQuery = `
                    SELECT DISTINCT u.id, u.first_name, u.last_name
                    FROM customers c
                    JOIN users u ON c.owner_id = u.id
                    WHERE c.tenant_id = $1
                    ORDER BY u.first_name ASC, u.last_name ASC
                `;
                const ownersRes = await pool.query(ownersQuery, [tenant_id]);
                resultData = ownersRes.rows.map(r => ({
                    id: r.id,
                    name: `${r.first_name} ${r.last_name}`.trim()
                }));
                break;
            }
            case 'customer-industries':
            case 'company-industries': {
                const indQuery = `
                    SELECT DISTINCT industry 
                    FROM customers 
                    WHERE tenant_id = $1 AND industry IS NOT NULL AND industry != ''
                    ORDER BY industry ASC
                `;
                const indRes = await pool.query(indQuery, [tenant_id]);
                resultData = indRes.rows.map(r => r.industry);
                break;
            }

            case 'customer-aging':
            case 'company-aging': {
                const { industries, owner: ownerFilter, startDate, endDate } = req.query;
                const params = [tenant_id];
                let pIndex = 2;
                let filterClause = '';

                if (ownerFilter && ownerFilter !== 'All Owners') {
                    const ownerArr = Array.isArray(ownerFilter) ? ownerFilter : [ownerFilter];
                    const placeholders = ownerArr.map(() => `$${pIndex++}`).join(',');
                    filterClause += ` AND (u.first_name || ' ' || u.last_name IN (${placeholders}) OR c.owner_id::text IN (${placeholders}))`;
                    params.push(...ownerArr, ...ownerArr);
                }

                if (industries) {
                    const indArr = Array.isArray(industries) ? industries : [industries];
                    if (indArr.length > 0 && !indArr.includes('All Industries')) {
                        const placeholders = indArr.map(() => `$${pIndex++}`).join(',');
                        filterClause += ` AND c.industry IN (${placeholders})`;
                        params.push(...indArr);
                    }
                }

                if (startDate) {
                    filterClause += ` AND c.created_at >= $${pIndex++}`;
                    params.push(startDate);
                }
                if (endDate) {
                    filterClause += ` AND c.created_at <= $${pIndex++}`;
                    params.push(endDate);
                }

                const query = `
                    WITH InteractionDetail AS (
                        SELECT DISTINCT ON (customer_id)
                            customer_id,
                            occurred_at as last_date,
                            type as last_type
                        FROM activities
                        WHERE tenant_id = $1
                        ORDER BY customer_id, occurred_at DESC
                    )
                    SELECT 
                        c.id, 
                        c.name as customer, 
                        c.industry, 
                        COALESCE(u.first_name || ' ' || u.last_name, 'Unassigned') as owner,
                        TO_CHAR(id.last_date, 'YYYY-MM-DD') as "lastDate",
                        id.last_type as "lastType",
                        GREATEST(0, EXTRACT(DAY FROM (CURRENT_TIMESTAMP - COALESCE(id.last_date, c.created_at)))::INT) as "daysInactive"
                    FROM customers c
                    LEFT JOIN users u ON c.owner_id = u.id
                    LEFT JOIN InteractionDetail id ON c.id = id.customer_id
                    WHERE c.tenant_id = $1 ${filterClause}
                    ORDER BY "daysInactive" DESC
                `;

                const resAging = await pool.query(query, params);
                const customers = resAging.rows;

                const buckets = [
                    { bucket: "30-60 Days", count: 0, color: "#94a3b8" },
                    { bucket: "61-90 Days", count: 0, color: "#64748b" },
                    { bucket: "90+ Days", count: 0, color: "#475569" },
                ];

                const ownerCounts = {};

                customers.forEach(c => {
                    const days = parseInt(c.daysInactive);
                    if (days >= 90) buckets[2].count++;
                    else if (days >= 61) buckets[1].count++;
                    else if (days >= 30) buckets[0].count++;

                    if (days >= 30) {
                        if (!ownerCounts[c.owner]) {
                            ownerCounts[c.owner] = {
                                owner: c.owner,
                                count: 0,
                                avatar: c.owner.split(' ').map(n => n[0]).join('').toUpperCase()
                            };
                        }
                        ownerCounts[c.owner].count++;
                    }
                });

                const byOwner = Object.values(ownerCounts).sort((a, b) => b.count - a.count).slice(0, 5);

                const totalActive = customers.length;
                const inactive30_60 = buckets[0].count;
                const inactive61_90 = buckets[1].count;
                const inactive90Plus = buckets[2].count;

                // Trends - Mocking some data for now based on current distribution 
                // as actual historical trend is complex to calculate without snapshots
                const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                const trend = months.map((m, idx) => ({
                    month: m,
                    inactive30: Math.max(0, buckets[0].count - (5 - idx)),
                    inactive60: Math.max(0, buckets[1].count - (5 - idx)),
                    inactive90: Math.max(0, buckets[2].count - (5 - idx))
                }));

                resultData = {
                    totalActive,
                    inactive30_60,
                    inactive61_90,
                    inactive90Plus,
                    buckets,
                    byOwner,
                    trend,
                    customers: customers.filter(c => parseInt(c.daysInactive) >= 30)
                };
                break;
            }

            default:
                return res.status(400).json({ success: false, message: 'Invalid report type' });
        }

        res.json({
            success: true,
            data: resultData
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getLeadsReport,
    getSalesReport
};
