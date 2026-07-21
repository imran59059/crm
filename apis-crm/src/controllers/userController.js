const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const auditLogger = require('../utils/auditLogger');

// ========== STEP 5: Add User/Staff ==========
exports.addUser = async (req, res, next) => {
  try {
    const { email, password, first_name, last_name, role_id } = req.body;
    const { tenant_id, id: creator_id } = req.user;

    // Check if email exists
    const existingUser = await pool.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: 'Email already exists',
      });
    }

    const password_hash = await bcrypt.hash(password, 10);

    const result = await pool.query(
      `INSERT INTO users (tenant_id, email, password_hash, first_name, last_name, role_id, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE)
       RETURNING id, email, first_name, last_name, role_id, created_at`,
      [tenant_id, email, password_hash, first_name, last_name, role_id]
    );

    await auditLogger({
      tenant_id,
      user_id: creator_id,
      action: 'CREATE',
      entity_table: 'users',
      entity_id: result.rows[0].id,
      new_values: { email, first_name, last_name },
    });

    return res.status(201).json({
      success: true,
      message: 'User created successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ========== Get All Users ==========
exports.getUsers = async (req, res, next) => {
  try {
    const { tenant_id } = req.user;
    const { search, role_id, is_active, include_admins, limit = 50, offset = 0 } = req.query;

    let query = `
      SELECT u.id, u.email, u.first_name, u.last_name, u.avatar, 
             u.is_active, u.last_login, u.created_at, u.is_super_admin,
             r.name as role_name, r.id as role_id,
             COALESCE(uc.credit_balance, 0) as credit_balance
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      LEFT JOIN user_credits uc ON u.id = uc.user_id
      WHERE u.tenant_id = $1
    `;

    const params = [tenant_id];
    let paramIndex = 2;

    if (include_admins !== 'true') {
      query += ` AND u.is_super_admin = FALSE`;
    }

    if (search) {
      query += ` AND (u.email ILIKE $${paramIndex} OR u.first_name ILIKE $${paramIndex} OR u.last_name ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    if (role_id) {
      query += ` AND u.role_id = $${paramIndex++}`;
      params.push(role_id);
    }

    if (is_active !== undefined) {
      query += ` AND u.is_active = $${paramIndex++}`;
      params.push(is_active === 'true');
    }

    query += ` ORDER BY u.created_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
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

// ========== Get Single User ==========
exports.getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id } = req.user;

    const result = await pool.query(
      `SELECT u.id, u.email, u.first_name, u.last_name, u.avatar, 
              u.is_active, u.last_login, u.created_at, u.is_super_admin,
              r.name as role_name, r.id as role_id
       FROM users u
       LEFT JOIN roles r ON u.role_id = r.id
       WHERE u.id = $1 AND u.tenant_id = $2`,
      [id, tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ========== Update User ==========
exports.updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { first_name, last_name, role_id, avatar, is_super_admin } = req.body;
    const { tenant_id, id: updater_id } = req.user;

    const oldData = await pool.query(
      'SELECT first_name, last_name, role_id, is_super_admin FROM users WHERE id = $1 AND tenant_id = $2',
      [id, tenant_id]
    );

    if (oldData.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const result = await pool.query(
      `UPDATE users 
       SET first_name = COALESCE($1, first_name),
           last_name = COALESCE($2, last_name),
           role_id = COALESCE($3, role_id),
           avatar = COALESCE($4, avatar),
           is_super_admin = COALESCE($5, is_super_admin),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $6 AND tenant_id = $7
       RETURNING id, email, first_name, last_name, role_id, is_super_admin`,
      [first_name, last_name, role_id, avatar, is_super_admin, id, tenant_id]
    );

    await auditLogger({
      tenant_id,
      user_id: updater_id,
      action: 'UPDATE',
      entity_table: 'users',
      entity_id: id,
      old_values: oldData.rows[0],
      new_values: { first_name, last_name, role_id, is_super_admin },
    });

    return res.json({
      success: true,
      message: 'User updated successfully',
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};

// ========== Delete User ==========
exports.deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { tenant_id, id: deleter_id } = req.user;

    const result = await pool.query(
      'DELETE FROM users WHERE id = $1 AND tenant_id = $2 RETURNING email',
      [id, tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await auditLogger({
      tenant_id,
      user_id: deleter_id,
      action: 'DELETE',
      entity_table: 'users',
      entity_id: id,
      old_values: { email: result.rows[0].email },
    });

    return res.json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

// ========== Update User Status (Activate/Deactivate) ==========
exports.updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;
    const { tenant_id, id: updater_id } = req.user;

    const result = await pool.query(
      `UPDATE users SET is_active = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2 AND tenant_id = $3
       RETURNING id, email, is_active`,
      [is_active, id, tenant_id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    await auditLogger({
      tenant_id,
      user_id: updater_id,
      action: 'UPDATE',
      entity_table: 'users',
      entity_id: id,
      new_values: { is_active },
    });

    return res.json({
      success: true,
      message: `User ${is_active ? 'activated' : 'deactivated'} successfully`,
      data: result.rows[0],
    });
  } catch (error) {
    next(error);
  }
};
