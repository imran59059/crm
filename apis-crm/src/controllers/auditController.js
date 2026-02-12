const pool = require('../config/database');

/**
 * Get Audit Logs with filtering
 */
const getAuditLogs = async (req, res, next) => {
    try {
        const { tenant_id } = req.user;
        const {
            action,
            entity_table,
            user_id,
            start_date,
            end_date,
            search,
            limit = 50,
            offset = 0
        } = req.query;

        let query = `
            SELECT 
                al.*,
                COALESCE(u.first_name || ' ' || u.last_name, 'Unknown User') as user_name,
                u.email as user_email
            FROM audit_logs al
            LEFT JOIN users u ON al.user_id = u.id
            WHERE al.tenant_id = $1
        `;

        const params = [tenant_id];
        let paramIndex = 2;

        if (action && action !== 'All Actions') {
            query += ` AND al.action = $${paramIndex++}`;
            params.push(action);
        }

        if (entity_table) {
            query += ` AND al.entity_table = $${paramIndex++}`;
            params.push(entity_table);
        }

        if (user_id && user_id !== 'All Users') {
            query += ` AND al.user_id = $${paramIndex++}`;
            params.push(user_id);
        }

        if (start_date) {
            query += ` AND al.created_at >= $${paramIndex++}`;
            params.push(start_date);
        }

        if (end_date) {
            query += ` AND al.created_at <= $${paramIndex++}`;
            params.push(end_date);
        }

        if (search) {
            query += ` AND (
                al.entity_table ILIKE $${paramIndex} OR 
                al.action ILIKE $${paramIndex} OR
                u.first_name ILIKE $${paramIndex} OR
                u.last_name ILIKE $${paramIndex}
            )`;
            params.push(`%${search}%`);
            paramIndex++;
        }

        query += ` ORDER BY al.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
        params.push(limit, offset);

        const result = await pool.query(query, params);

        res.json({
            success: true,
            data: result.rows,
            count: result.rows.length
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getAuditLogs
};
