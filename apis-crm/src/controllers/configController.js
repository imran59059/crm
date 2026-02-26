const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');

const createRole = async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { name, description, permission_ids } = req.body;
    const { tenant_id, id: user_id } = req.user;

    await client.query('BEGIN');

    const roleResult = await client.query(
      `INSERT INTO roles (tenant_id, name, description)
       VALUES ($1, $2, $3) RETURNING id`,
      [tenant_id, name, description]
    );

    const role_id = roleResult.rows[0].id;

    if (permission_ids && permission_ids.length > 0) {
      for (const perm_id of permission_ids) {
        await client.query(
          `INSERT INTO role_permissions (role_id, permission_id)
           VALUES ($1, $2)`,
          [role_id, perm_id]
        );
      }
    }

    await client.query('COMMIT');

    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'roles',
      entity_id: role_id,
      new_values: { name, permission_ids },
    });

    return res.status(201).json({
      success: true,
      message: 'Role created successfully',
      data: { role_id, name },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

const createPipeline = async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { name, stages, is_default } = req.body;
    const { tenant_id, id: user_id } = req.user;

    await client.query('BEGIN');

    const pipelineResult = await client.query(
      `INSERT INTO pipelines (tenant_id, name, is_default)
       VALUES ($1, $2, $3) RETURNING id`,
      [tenant_id, name, is_default || false]
    );

    const pipeline_id = pipelineResult.rows[0].id;

    if (stages && stages.length > 0) {
      for (const stage of stages) {
        await client.query(
          `INSERT INTO pipeline_stages (tenant_id, pipeline_id, name, win_probability, position)
           VALUES ($1, $2, $3, $4, $5)`,
          [tenant_id, pipeline_id, stage.name, stage.win_probability || 0, stage.position]
        );
      }
    }

    await client.query('COMMIT');

    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'pipelines',
      entity_id: pipeline_id,
      new_values: { name, stages },
    });

    return res.status(201).json({
      success: true,
      message: 'Pipeline created successfully',
      data: { pipeline_id, name },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

const createCustomField = async (req, res, next) => {
  try {
    const { module, field_name, field_label, field_type, options, is_required } = req.body;
    const { tenant_id, id: user_id } = req.user;

    const result = await pool.query(
      `INSERT INTO custom_field_definitions 
       (tenant_id, module, field_name, field_label, field_type, options, is_required)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [tenant_id, module, field_name, field_label, field_type, options ? JSON.stringify(options) : null, is_required || false]
    );

    const field_id = result.rows[0].id;

    await auditLogger({
      tenant_id,
      user_id,
      action: 'CREATE',
      entity_table: 'custom_field_definitions',
      entity_id: field_id,
      new_values: { module, field_name },
    });

    return res.status(201).json({
      success: true,
      message: 'Custom field created',
      data: { field_id, field_name },
    });
  } catch (error) {
    next(error);
  }
};

const getPublicApiConfig = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;

    const result = await pool.query(
      'SELECT public_api_key FROM tenants WHERE id = $1',
      [tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'Tenant not found' });
    }

    const { public_api_key } = result.rows[0];
    const baseUrl = `${req.protocol}://${req.get('host')}/api/leads/public`;

    return res.json({
      success: true,
      data: {
        public_api_key,
        apiUrl: public_api_key ? `${baseUrl}/${public_api_key}` : null
      }
    });
  } catch (error) {
    next(error);
  }
};

const generatePublicApiKey = async (req, res, next) => {
  try {
    const { tenant_id, id: user_id } = req.user;

    // Check if a key already exists to determine if this is a rotation
    const oldKeyRes = await pool.query('SELECT public_api_key FROM tenants WHERE id = $1', [tenant_id]);
    const isRotation = oldKeyRes.rows.length > 0 && oldKeyRes.rows[0].public_api_key !== null;

    const result = await pool.query(
      `UPDATE tenants 
       SET public_api_key = gen_random_uuid(),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 
       RETURNING public_api_key`,
      [tenant_id]
    );

    const newKey = result.rows[0].public_api_key;

    await auditLogger({
      tenant_id,
      user_id,
      action: isRotation ? 'ROTATE_API_KEY' : 'GENERATE_API_KEY',
      entity_table: 'tenants',
      entity_id: tenant_id,
      new_values: { action: isRotation ? 'ROTATE_PUBLIC_API_KEY' : 'GENERATE_PUBLIC_API_KEY' },
    });

    const baseUrl = `${req.protocol}://${req.get('host')}/api/leads/public`;

    return res.json({
      success: true,
      message: `Public API Key ${isRotation ? 'rotated' : 'generated'} successfully`,
      data: {
        public_api_key: newKey,
        apiUrl: `${baseUrl}/${newKey}`
      }
    });
  } catch (error) {
    next(error);
  }
};

const revokePublicApiKey = async (req, res, next) => {
  try {
    const { tenant_id, id: user_id } = req.user;

    await pool.query(
      `UPDATE tenants 
       SET public_api_key = NULL,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1`,
      [tenant_id]
    );

    await auditLogger({
      tenant_id,
      user_id,
      action: 'REVOKE_API_KEY',
      entity_table: 'tenants',
      entity_id: tenant_id,
      new_values: { action: 'REVOKE_PUBLIC_API_KEY' },
    });

    return res.json({
      success: true,
      message: 'Public API Key revoked successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createRole,
  createPipeline,
  createCustomField,
  getPublicApiConfig,
  generatePublicApiKey,
  revokePublicApiKey,
};
