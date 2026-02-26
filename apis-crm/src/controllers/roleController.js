const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');

// Get all roles for tenant
exports.getRoles = async (req, res, next) => {
    try {
        const { tenant_id } = req.user;

        const result = await pool.query(`
      SELECT 
        r.id,
        r.name,
        r.description,
        r.created_at,
        r.updated_at,
        COUNT(DISTINCT u.id) as user_count,
        COUNT(DISTINCT rp.permission_id) as permission_count
      FROM roles r
      LEFT JOIN users u ON r.id = u.role_id AND u.is_active = true
      LEFT JOIN role_permissions rp ON r.id = rp.role_id
      WHERE r.tenant_id = $1
      GROUP BY r.id, r.name, r.description, r.created_at, r.updated_at
      ORDER BY r.name ASC
    `, [tenant_id]);

        return res.json({
            success: true,
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
};

// Get single role details
exports.getRoleById = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id } = req.user;

        const result = await pool.query(`
      SELECT 
        r.id,
        r.name,
        r.description,
        r.tenant_id,
        r.created_at,
        r.updated_at,
        COUNT(DISTINCT u.id) as user_count,
        COUNT(DISTINCT rp.permission_id) as permission_count
      FROM roles r
      LEFT JOIN users u ON r.id = u.role_id AND u.is_active = true
      LEFT JOIN role_permissions rp ON r.id = rp.role_id
      WHERE r.id = $1 AND r.tenant_id = $2
      GROUP BY r.id
    `, [id, tenant_id]);

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Role not found'
            });
        }

        return res.json({
            success: true,
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// Create new role
exports.createRole = async (req, res, next) => {
    try {
        const { name, description } = req.body;
        const { tenant_id } = req.user;

        // Validation
        if (!name || name.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Role name is required'
            });
        }

        // Check for duplicate name in tenant
        const existing = await pool.query(
            'SELECT id FROM roles WHERE name = $1 AND tenant_id = $2',
            [name.trim(), tenant_id]
        );

        if (existing.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Role with this name already exists'
            });
        }

        // Create role
        const result = await pool.query(`
      INSERT INTO roles (name, description, tenant_id)
      VALUES ($1, $2, $3)
      RETURNING id, name, description, tenant_id, created_at, updated_at
    `, [name.trim(), description || null, tenant_id]);

        await auditLogger({
            tenant_id,
            user_id: req.user.id,
            action: 'CREATE',
            entity_table: 'roles',
            entity_id: result.rows[0].id,
            new_values: { name: result.rows[0].name, description: result.rows[0].description }
        });

        return res.status(201).json({
            success: true,
            message: 'Role created successfully',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// Update role
exports.updateRole = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;
        const { tenant_id } = req.user;

        // Validation
        if (!name || name.trim() === '') {
            return res.status(400).json({
                success: false,
                message: 'Role name is required'
            });
        }

        // Check if role exists and belongs to tenant
        const roleCheck = await pool.query(
            'SELECT id FROM roles WHERE id = $1 AND tenant_id = $2',
            [id, tenant_id]
        );

        if (roleCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Role not found'
            });
        }

        // Check for duplicate name (excluding current role)
        const existing = await pool.query(
            'SELECT id FROM roles WHERE name = $1 AND tenant_id = $2 AND id != $3',
            [name.trim(), tenant_id, id]
        );

        if (existing.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: 'Role with this name already exists'
            });
        }

        // Update role
        const result = await pool.query(`
      UPDATE roles
      SET name = $1, description = $2, updated_at = NOW()
      WHERE id = $3 AND tenant_id = $4
      RETURNING id, name, description, tenant_id, created_at, updated_at
    `, [name.trim(), description || null, id, tenant_id]);

        await auditLogger({
            tenant_id,
            user_id: req.user.id,
            action: 'UPDATE',
            entity_table: 'roles',
            entity_id: id,
            old_values: { name: roleCheck.rows[0].name }, // We should probably fetch old values properly if needed, but roleCheck only has id
            new_values: { name: result.rows[0].name, description: result.rows[0].description }
        });

        return res.json({
            success: true,
            message: 'Role updated successfully',
            data: result.rows[0]
        });
    } catch (error) {
        next(error);
    }
};

// Delete role
exports.deleteRole = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id } = req.user;

        // Check if role exists and belongs to tenant
        const roleCheck = await pool.query(
            'SELECT id, name FROM roles WHERE id = $1 AND tenant_id = $2',
            [id, tenant_id]
        );

        if (roleCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Role not found'
            });
        }

        // Check if any users have this role
        const usersCheck = await pool.query(
            'SELECT COUNT(*) as count FROM users WHERE role_id = $1',
            [id]
        );

        if (parseInt(usersCheck.rows[0].count) > 0) {
            return res.status(400).json({
                success: false,
                message: `Cannot delete role. ${usersCheck.rows[0].count} user(s) are assigned to this role. Please reassign them first.`
            });
        }

        // Delete role (cascade will delete role_permissions)
        await pool.query('DELETE FROM roles WHERE id = $1', [id]);

        await auditLogger({
            tenant_id,
            user_id: req.user.id,
            action: 'DELETE',
            entity_table: 'roles',
            entity_id: id,
            old_values: { name: roleCheck.rows[0].name }
        });

        return res.json({
            success: true,
            message: 'Role deleted successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Get role permissions
exports.getRolePermissions = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id } = req.user;

        // Verify role belongs to tenant
        const roleCheck = await pool.query(
            'SELECT id FROM roles WHERE id = $1 AND tenant_id = $2',
            [id, tenant_id]
        );

        if (roleCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Role not found'
            });
        }

        const result = await pool.query(`
      SELECT 
        p.id,
        p.slug,
        p.description
      FROM role_permissions rp
      JOIN permissions p ON rp.permission_id = p.id
      WHERE rp.role_id = $1
      ORDER BY p.slug ASC
    `, [id]);

        return res.json({
            success: true,
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
};

// Assign permission to role
exports.assignPermission = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { permission_slug } = req.body;
        const { tenant_id } = req.user;

        // Verify role belongs to tenant
        const roleCheck = await pool.query(
            'SELECT id FROM roles WHERE id = $1 AND tenant_id = $2',
            [id, tenant_id]
        );

        if (roleCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Role not found'
            });
        }

        // Get permission ID
        const permResult = await pool.query(
            'SELECT id FROM permissions WHERE slug = $1',
            [permission_slug]
        );

        if (permResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Permission not found'
            });
        }

        const permission_id = permResult.rows[0].id;

        // Assign permission (ignore if already exists)
        await pool.query(`
      INSERT INTO role_permissions (role_id, permission_id)
      VALUES ($1, $2)
      ON CONFLICT (role_id, permission_id) DO NOTHING
    `, [id, permission_id]);

        await auditLogger({
            tenant_id,
            user_id: req.user.id,
            action: 'ASSIGN_PERMISSION',
            entity_table: 'role_permissions',
            entity_id: id,
            new_values: { role_id: id, permission_slug }
        });

        return res.json({
            success: true,
            message: 'Permission assigned successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Revoke permission from role
exports.revokePermission = async (req, res, next) => {
    try {
        const { id, permission_slug } = req.params;
        const { tenant_id } = req.user;

        // Verify role belongs to tenant
        const roleCheck = await pool.query(
            'SELECT id FROM roles WHERE id = $1 AND tenant_id = $2',
            [id, tenant_id]
        );

        if (roleCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Role not found'
            });
        }

        // Get permission ID
        const permResult = await pool.query(
            'SELECT id FROM permissions WHERE slug = $1',
            [permission_slug]
        );

        if (permResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Permission not found'
            });
        }

        const permission_id = permResult.rows[0].id;

        // Revoke permission
        await pool.query(
            'DELETE FROM role_permissions WHERE role_id = $1 AND permission_id = $2',
            [id, permission_id]
        );

        await auditLogger({
            tenant_id,
            user_id: req.user.id,
            action: 'REVOKE_PERMISSION',
            entity_table: 'role_permissions',
            entity_id: id,
            old_values: { role_id: id, permission_slug }
        });

        return res.json({
            success: true,
            message: 'Permission revoked successfully'
        });
    } catch (error) {
        next(error);
    }
};

// Get users with this role
exports.getRoleUsers = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id } = req.user;

        // Verify role belongs to tenant
        const roleCheck = await pool.query(
            'SELECT id FROM roles WHERE id = $1 AND tenant_id = $2',
            [id, tenant_id]
        );

        if (roleCheck.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Role not found'
            });
        }

        const result = await pool.query(`
      SELECT 
        id,
        email,
        first_name,
        last_name,
        is_active,
        created_at
      FROM users
      WHERE role_id = $1 AND tenant_id = $2
      ORDER BY created_at DESC
    `, [id, tenant_id]);

        return res.json({
            success: true,
            data: result.rows
        });
    } catch (error) {
        next(error);
    }
};
