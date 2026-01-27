const pool = require('../config/database');
const auditLogger = require('../utils/auditLogger');

// Get user's permissions (from role + custom grants/revokes)
exports.getUserPermissions = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { tenant_id } = req.user;

        // Get user's role permissions
        const rolePerms = await pool.query(
            `SELECT DISTINCT p.id, p.slug, p.description, 'role' as source
       FROM users u
       JOIN roles r ON u.role_id = r.id
       JOIN role_permissions rp ON r.id = rp.role_id
       JOIN permissions p ON rp.permission_id = p.id
       WHERE u.id = $1 AND u.tenant_id = $2`,
            [id, tenant_id]
        );

        // Get user's custom permissions (GRANT/REVOKE)
        const customPerms = await pool.query(
            `SELECT p.id, p.slug, p.description, ucp.action as source
       FROM user_custom_permissions ucp
       JOIN permissions p ON ucp.permission_id = p.id
       WHERE ucp.user_id = $1
       ORDER BY ucp.created_at DESC`,
            [id]
        );

        // Build final permissions list
        const permissions = {};

        // Add role permissions
        rolePerms.rows.forEach(perm => {
            permissions[perm.slug] = {
                ...perm,
                name: perm.slug.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                source: 'role'
            };
        });

        // Apply custom permissions (GRANT adds, REVOKE removes)
        customPerms.rows.forEach(perm => {
            if (perm.source === 'GRANT') {
                permissions[perm.slug] = {
                    ...perm,
                    name: perm.slug.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                    source: 'custom_grant'
                };
            } else if (perm.source === 'REVOKE') {
                delete permissions[perm.slug];
            }
        });

        return res.json({
            success: true,
            data: Object.values(permissions),
        });
    } catch (error) {
        next(error);
    }
};

// Grant custom permission to user
exports.grantPermission = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { permission_slug } = req.body;
        const { tenant_id, id: granter_id } = req.user;

        // Get permission ID
        const permResult = await pool.query(
            'SELECT id FROM permissions WHERE slug = $1',
            [permission_slug]
        );

        if (permResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Permission not found',
            });
        }

        const permission_id = permResult.rows[0].id;

        // Insert or update custom permission
        await pool.query(
            `INSERT INTO user_custom_permissions (user_id, permission_id, action)
       VALUES ($1, $2, 'GRANT')
       ON CONFLICT (user_id, permission_id) 
       DO UPDATE SET action = 'GRANT', created_at = CURRENT_TIMESTAMP`,
            [id, permission_id]
        );

        await auditLogger({
            tenant_id,
            user_id: granter_id,
            action: 'GRANT_PERMISSION',
            entity_table: 'user_custom_permissions',
            entity_id: id,
            new_values: { permission_slug, action: 'GRANT' },
        });

        return res.json({
            success: true,
            message: 'Permission granted successfully',
        });
    } catch (error) {
        next(error);
    }
};

// Revoke custom permission from user
exports.revokePermission = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { permission_slug } = req.body;
        const { tenant_id, id: revoker_id } = req.user;

        // Get permission ID
        const permResult = await pool.query(
            'SELECT id FROM permissions WHERE slug = $1',
            [permission_slug]
        );

        if (permResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Permission not found',
            });
        }

        const permission_id = permResult.rows[0].id;

        // Insert or update custom permission to REVOKE
        await pool.query(
            `INSERT INTO user_custom_permissions (user_id, permission_id, action)
       VALUES ($1, $2, 'REVOKE')
       ON CONFLICT (user_id, permission_id) 
       DO UPDATE SET action = 'REVOKE', created_at = CURRENT_TIMESTAMP`,
            [id, permission_id]
        );

        await auditLogger({
            tenant_id,
            user_id: revoker_id,
            action: 'REVOKE_PERMISSION',
            entity_table: 'user_custom_permissions',
            entity_id: id,
            new_values: { permission_slug, action: 'REVOKE' },
        });

        return res.json({
            success: true,
            message: 'Permission revoked successfully',
        });
    } catch (error) {
        next(error);
    }
};

// Get all available permissions
exports.getAllPermissions = async (req, res, next) => {
    try {
        const result = await pool.query(
            `SELECT id, slug, description
       FROM permissions
       ORDER BY slug`
        );

        // Add name and category fields dynamically
        const permissions = result.rows.map(p => ({
            ...p,
            name: p.slug.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
            category: p.slug.split('_')[0].replace(/\b\w/g, l => l.toUpperCase())
        }));

        // Group by category
        const grouped = {};
        permissions.forEach(perm => {
            const category = perm.category || 'Other';
            if (!grouped[category]) {
                grouped[category] = [];
            }
            grouped[category].push(perm);
        });

        return res.json({
            success: true,
            data: permissions,
            grouped,
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    getUserPermissions: exports.getUserPermissions,
    grantPermission: exports.grantPermission,
    revokePermission: exports.revokePermission,
    getAllPermissions: exports.getAllPermissions,
};
