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
