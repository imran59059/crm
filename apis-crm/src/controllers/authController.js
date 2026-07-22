const pool = require('../config/database');
const bcrypt = require('bcryptjs');
const { generateToken } = require('../utils/jwt');
const auditLogger = require('../utils/auditLogger');

// ========== STEP 2: Register Tenant ==========
exports.registerTenant = async (req, res, next) => {
  const client = await pool.connect();

  try {
    const { company_name, email, password } = req.body;

    await client.query('BEGIN');

    // Check if email exists
    const existingUser = await client.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({
        success: false,
        message: 'Email already registered',
      });
    }

    // Create subdomain
    const subdomain = company_name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .substring(0, 20);

    // 1. Insert Tenant
    const tenantResult = await client.query(
      `INSERT INTO tenants (name, subdomain, plan, status)
       VALUES ($1, $2, 'free', 'active')
       RETURNING id`,
      [company_name, subdomain]
    );

    const tenant_id = tenantResult.rows[0].id;

    // 2. Create Default "Admin" Role with ALL Permissions
    const roleResult = await client.query(
      `INSERT INTO roles (tenant_id, name, description)
       VALUES ($1, 'Admin', 'Tenant Administrator with full access')
       RETURNING id`,
      [tenant_id]
    );

    const admin_role_id = roleResult.rows[0].id;

    // 3. Get all permission IDs and assign to Admin role
    const permissionsResult = await client.query(
      'SELECT id FROM permissions'
    );

    for (const perm of permissionsResult.rows) {
      await client.query(
        `INSERT INTO role_permissions (role_id, permission_id)
         VALUES ($1, $2)`,
        [admin_role_id, perm.id]
      );
    }

    // 4. Hash Password
    const password_hash = await bcrypt.hash(password, 10);

    // 5. Create Admin User WITH role_id
    const userResult = await client.query(
      `INSERT INTO users (tenant_id, email, password_hash, first_name, role_id, is_active)
       VALUES ($1, $2, $3, $4, $5, TRUE)
       RETURNING id, email, first_name`,
      [tenant_id, email, password_hash, company_name, admin_role_id]
    );

    await client.query('COMMIT');

    await auditLogger({
      tenant_id,
      user_id: userResult.rows[0].id,
      action: 'TENANT_REGISTER',
      entity_table: 'tenants',
      entity_id: tenant_id,
      new_values: { company_name, email, subdomain }
    });

    return res.status(201).json({
      success: true,
      message: 'Tenant registered successfully',
      data: {
        tenant_id,
        user: userResult.rows[0],
        subdomain: `${subdomain}.crm.com`,
        role: 'Admin (Full Access)',
      },
    });
  } catch (error) {
    await client.query('ROLLBACK');
    next(error);
  } finally {
    client.release();
  }
};

// ========== STEP 3: Login ==========
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const sanitizedEmail = email.trim().toLowerCase();

    // Get user with role and tenant info
    const result = await pool.query(
      `SELECT u.id, u.tenant_id, u.email, u.password_hash, u.role_id, 
              u.first_name, u.last_name,
              u.is_super_admin, u.is_platform_admin, u.is_active, 
              t.name as tenant_name,
              r.name as role_name
       FROM users u
       LEFT JOIN tenants t ON u.tenant_id = t.id
       LEFT JOIN roles r ON u.role_id = r.id
       WHERE LOWER(u.email) = $1`,
      [sanitizedEmail]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      await auditLogger({
        tenant_id: user.tenant_id,
        user_id: user.id,
        action: 'LOGIN_FAILURE',
        entity_table: 'users',
        entity_id: user.id,
        new_values: { email: sanitizedEmail, reason: 'Account suspended' },
        user_agent: req.headers['user-agent'],
        ip_address: req.ip
      });
      return res.status(403).json({
        success: false,
        message: 'Account suspended',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);

    if (!isMatch) {
      await auditLogger({
        tenant_id: user.tenant_id,
        user_id: user.id,
        action: 'LOGIN_FAILURE',
        entity_table: 'users',
        entity_id: user.id,
        new_values: { email: sanitizedEmail, reason: 'Invalid password' },
        user_agent: req.headers['user-agent'],
        ip_address: req.ip
      });
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    // Get user permissions
    let permissions = [];

    if (user.is_super_admin) {
      // Super admin gets all permissions
      const allPerms = await pool.query('SELECT slug FROM permissions');
      permissions = allPerms.rows.map(p => p.slug);
    } else if (user.role_id) {
      // Get role permissions
      const rolePerms = await pool.query(
        `SELECT DISTINCT p.slug 
         FROM role_permissions rp
         JOIN permissions p ON rp.permission_id = p.id
         WHERE rp.role_id = $1`,
        [user.role_id]
      );
      permissions = rolePerms.rows.map(p => p.slug);

      // Apply custom user permissions (GRANT/REVOKE)
      const customPerms = await pool.query(
        `SELECT p.slug, ucp.action
         FROM user_custom_permissions ucp
         JOIN permissions p ON ucp.permission_id = p.id
         WHERE ucp.user_id = $1
         ORDER BY ucp.created_at DESC`,
        [user.id]
      );

      // Process custom permissions
      const customPermMap = {};
      customPerms.rows.forEach(cp => {
        customPermMap[cp.slug] = cp.action;
      });

      // Apply GRANT (add new) and REVOKE (remove existing)
      Object.keys(customPermMap).forEach(slug => {
        if (customPermMap[slug] === 'GRANT' && !permissions.includes(slug)) {
          permissions.push(slug);
        } else if (customPermMap[slug] === 'REVOKE') {
          permissions = permissions.filter(p => p !== slug);
        }
      });
    }

    // Update last login
    await pool.query(
      'UPDATE users SET last_login = CURRENT_TIMESTAMP WHERE id = $1',
      [user.id]
    );

    await auditLogger({
      tenant_id: user.tenant_id,
      user_id: user.id,
      action: 'LOGIN_SUCCESS',
      entity_table: 'users',
      entity_id: user.id,
      user_agent: req.headers['user-agent'],
      ip_address: req.ip
    });

    // Generate JWT token
    const token = generateToken({
      user_id: user.id,
      tenant_id: user.tenant_id,
      role_id: user.role_id,
      is_super_admin: user.is_super_admin,
      is_platform_admin: user.is_platform_admin,
    });

    return res.json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user.id,
          email: user.email,
          first_name: user.first_name,
          last_name: user.last_name,
          tenant_id: user.tenant_id,
          tenant_name: user.tenant_name,
          role: user.role_name || (user.is_platform_admin ? 'Platform Admin' : (user.is_super_admin ? 'Super Admin' : 'No Role')),
          is_platform_admin: user.is_platform_admin,
          permissions: permissions.sort(),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ========== Logout ==========
exports.logout = async (req, res, next) => {
  try {
    const { tenant_id, id: user_id } = req.user;

    await auditLogger({
      tenant_id,
      user_id,
      action: 'LOGOUT',
      entity_table: 'users',
      entity_id: user_id,
      user_agent: req.headers['user-agent'],
      ip_address: req.ip
    });

    return res.json({
      success: true,
      message: 'Logged out successfully'
    });
  } catch (error) {
    next(error);
  }
};

