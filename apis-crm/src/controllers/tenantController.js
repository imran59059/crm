const pool = require('../config/database');

const tenantController = {
  async getAllTenants(req, res, next) {
    try {
      // Check if user is platform admin
      if (!req.user.is_platform_admin) {
        return res.status(403).json({ success: false, message: 'Forbidden. Platform Admin only.' });
      }

      const query = `
        SELECT t.id, t.name, t.subdomain, t.plan, t.status, 
               COALESCE(tc.credit_balance, 0) as credit_balance
        FROM tenants t
        LEFT JOIN tenant_credits tc ON t.id = tc.tenant_id
        ORDER BY t.name ASC
      `;
      const result = await pool.query(query);

      res.status(200).json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      console.error('Error fetching tenants:', error);
      next(error);
    }
  }
};

module.exports = tenantController;
