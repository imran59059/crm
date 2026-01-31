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
            case 'source-performance':
                // Lead volume, qualified and converted count by source
                const sourceQuery = `
                    SELECT 
                        l.source,
                        COUNT(l.id) as total_leads,
                        SUM(CASE WHEN LOWER(ls.label) LIKE '%qualif%' OR LOWER(ls.value) LIKE '%qualif%' OR LOWER(ls.label) LIKE '%mql%' OR LOWER(ls.label) LIKE '%sql%' THEN 1 ELSE 0 END) as qualified_leads,
                        SUM(CASE WHEN LOWER(ls.label) LIKE '%won%' OR LOWER(ls.value) LIKE '%won%' OR LOWER(ls.label) LIKE '%convert%' THEN 1 ELSE 0 END) as converted_leads
                    FROM leads l
                    LEFT JOIN lead_statuses ls ON l.status = ls.value AND (ls.tenant_id = $1 OR ls.tenant_id IS NULL)
                    WHERE l.tenant_id = $1
                    ${startDate ? 'AND l.created_at >= $2' : ''}
                    ${endDate ? 'AND l.created_at <= $3' : ''}
                    GROUP BY l.source
                    ORDER BY total_leads DESC
                `;
                const sourceParams = [tenant_id];
                if (startDate) sourceParams.push(startDate);
                if (endDate) sourceParams.push(endDate);

                const sourceRes = await pool.query(sourceQuery, sourceParams);
                resultData = sourceRes.rows;
                break;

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

            case 'trend':
                // Daily lead volume trend broken down by source
                const trendQuery = `
                    SELECT 
                        DATE_TRUNC('day', created_at) as date,
                        source,
                        COUNT(*) as count
                    FROM leads
                    WHERE tenant_id = $1
                    ${startDate ? 'AND created_at >= $2' : ''}
                    ${endDate ? 'AND created_at <= $3' : ''}
                    GROUP BY date, source
                    ORDER BY date ASC
                `;
                const trendParams = [tenant_id];
                if (startDate) trendParams.push(startDate);
                if (endDate) trendParams.push(endDate);

                const trendRes = await pool.query(trendQuery, trendParams);
                resultData = trendRes.rows;
                break;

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
