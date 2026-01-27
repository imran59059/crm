const pool = require('../config/database');

const setTenantContext = async (req, res, next) => {
  try {
    // Super Admin doesn't need tenant context
    if (req.user.is_super_admin) {
      return next();
    }

    const tenant_id = req.user.tenant_id;

    if (!tenant_id) {
      return res.status(403).json({
        success: false,
        message: 'Tenant ID missing',
      });
    }

    // Set PostgreSQL session variable for RLS
    await pool.query(`SET app.current_tenant_id = '${tenant_id}'`);

    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: 'Tenant context setup failed',
      error: error.message,
    });
  }
};

module.exports = setTenantContext;
