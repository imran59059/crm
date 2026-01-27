const pool = require('../config/database');

const rbacMiddleware = (requiredPermission) => {
  return async (req, res, next) => {
    try {
      const { role_id, id: user_id, is_super_admin } = req.user;

      // Super Admin bypasses all checks
      if (is_super_admin) {
        return next();
      }

      // Check role permissions
      const roleCheck = await pool.query(
        `SELECT EXISTS(
          SELECT 1 FROM role_permissions rp
          JOIN permissions p ON rp.permission_id = p.id
          WHERE rp.role_id = $1 AND p.slug = $2
        ) as has_permission`,
        [role_id, requiredPermission]
      );

      if (roleCheck.rows[0].has_permission) {
        return next();
      }

      // Check custom user permissions (GRANT/REVOKE)
      const customCheck = await pool.query(
        `SELECT action FROM user_custom_permissions ucp
         JOIN permissions p ON ucp.permission_id = p.id
         WHERE ucp.user_id = $1 AND p.slug = $2
         ORDER BY ucp.created_at DESC LIMIT 1`,
        [user_id, requiredPermission]
      );

      if (customCheck.rows.length > 0 && customCheck.rows[0].action === 'GRANT') {
        return next();
      }

      return res.status(403).json({
        success: false,
        message: 'Permission denied',
        required: requiredPermission,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: 'RBAC check failed',
        error: error.message,
      });
    }
  };
};

module.exports = rbacMiddleware;
