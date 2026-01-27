const pool = require('../config/database');

const auditLogger = async ({
  tenant_id,
  user_id,
  action,
  entity_table,
  entity_id,
  old_values = null,
  new_values = null,
  ip_address = null,
  user_agent = null,
}) => {
  try {
    await pool.query(
      `INSERT INTO audit_logs 
       (tenant_id, user_id, action, entity_table, entity_id, old_values, new_values, ip_address, user_agent)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [
        tenant_id,
        user_id,
        action,
        entity_table,
        entity_id,
        old_values ? JSON.stringify(old_values) : null,
        new_values ? JSON.stringify(new_values) : null,
        ip_address,
        user_agent,
      ]
    );
  } catch (error) {
    console.error('❌ Audit Log Error:', error.message);
    // Don't throw - audit logging should never break the main flow
  }
};

module.exports = auditLogger;
