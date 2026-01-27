const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');

const manageCustomPermission = async (req, res, next) => {
  try {
    const { id: target_user_id } = req.params;
    const { permission_id, action } = req.body;
    const { tenant_id, id: admin_user_id } = req.user;

    const result = await pool.query(
      `INSERT INTO user_custom_permissions (user_id, permission_id, action)
       VALUES ($1, $2, $3) RETURNING id`,
      [target_user_id, permission_id, action]
    );

    await auditLogger({
      tenant_id,
      user_id: admin_user_id,
      action: 'PERMISSION_CHANGE',
      entity_table: 'user_custom_permissions',
      entity_id: result.rows[0].id,
      new_values: { target_user_id, permission_id, action },
    });

    return res.json({
      success: true,
      message: `Permission ${action.toLowerCase()}ed successfully`,
    });
  } catch (error) {
    next(error);
  }
};

const getAuditLogs = async (req, res, next) => {
  try {
    const { user_id, entity_table, action, date, limit = 50, offset = 0 } = req.query;
    const { tenant_id } = req.user;

    let query = `
      SELECT al.*, u.email as user_email
      FROM audit_logs al
      LEFT JOIN users u ON al.user_id = u.id
      WHERE al.tenant_id = $1
    `;

    const params = [tenant_id];
    let paramIndex = 2;

    if (user_id) {
      query += ` AND al.user_id = $${paramIndex++}`;
      params.push(user_id);
    }

    if (entity_table) {
      query += ` AND al.entity_table = $${paramIndex++}`;
      params.push(entity_table);
    }

    if (action) {
      query += ` AND al.action = $${paramIndex++}`;
      params.push(action);
    }

    if (date) {
      query += ` AND DATE(al.created_at) = $${paramIndex++}`;
      params.push(date);
    }

    query += ` ORDER BY al.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    return res.json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  manageCustomPermission,
  getAuditLogs,
};
