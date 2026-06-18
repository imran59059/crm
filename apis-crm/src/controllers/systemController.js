const pool = require('../config/database');

// ========== STEP 1: Seed Permissions ==========
exports.seedPermissions = async (req, res, next) => {
  try {
    const permissions = [
      // 1. Leads Management
      { slug: 'view_leads', description: 'View leads list and details' },
      { slug: 'create_lead', description: 'Create new leads' },
      { slug: 'edit_lead', description: 'Edit existing leads' },
      { slug: 'delete_lead', description: 'Delete leads' },
      { slug: 'convert_lead', description: 'Convert leads to contacts/customers' },
      { slug: 'import_leads', description: 'Import leads from CSV/Excel' },
      { slug: 'assign_lead', description: 'Assign leads to other users' },

      // 2. Contacts Management
      { slug: 'view_contacts', description: 'View contacts list' },
      { slug: 'create_contact', description: 'Create new contact' },
      { slug: 'edit_contact', description: 'Edit contact details' },
      { slug: 'delete_contact', description: 'Delete contact' },

      // 3. Customers Management
      { slug: 'view_customers', description: 'View customers list' },
      { slug: 'create_customer', description: 'Create new customer' },
      { slug: 'edit_customer', description: 'Edit customer details' },
      { slug: 'delete_customer', description: 'Delete customer' },

      // 4. Sales & Deals (Pipeline)
      { slug: 'view_deals', description: 'View deals pipeline' },
      { slug: 'create_deal', description: 'Create new deals' },
      { slug: 'edit_deal', description: 'Edit deal details' },
      { slug: 'delete_deal', description: 'Delete deals' },
      { slug: 'move_deal_stage', description: 'Change deal stage (drag & drop)' },
      { slug: 'view_others_deals', description: 'View deals assigned to other users' },
      { slug: 'view_all_deals', description: 'View all deals across the system' },
      { slug: 'create_all_deals', description: 'Create deals for any user' },
      { slug: 'edit_all_deals', description: 'Edit any deal in the system' },
      { slug: 'delete_all_deals', description: 'Delete any deal in the system' },
      { slug: 'manage_all_deals', description: 'Manage/move any deal in the system' },
      { slug: 'assign_all_deals', description: 'Assign any deal to other users' },

      // 5. Activities & Tasks
      { slug: 'view_activities', description: 'View activity logs' },
      { slug: 'log_activity', description: 'Log new calls, meetings, or notes' },
      { slug: 'edit_activity', description: 'Edit logged activities' },
      { slug: 'manage_tasks', description: 'Create, edit, and complete tasks' },

      // 6. Inventory & Products
      { slug: 'view_products', description: 'View product inventory' },
      { slug: 'manage_inventory', description: 'Add or remove products' },
      { slug: 'manage_pricing', description: 'Edit product prices' },

      // 7. Marketing
      { slug: 'manage_campaigns', description: 'Create and manage marketing campaigns' },

      // 8. Support (Tickets)
      { slug: 'view_tickets', description: 'View support tickets' },
      { slug: 'reply_ticket', description: 'Reply to support tickets' },
      { slug: 'close_ticket', description: 'Close resolved tickets' },
      { slug: 'delete_ticket', description: 'Delete tickets' },

      // 9. Admin & System Configuration
      { slug: 'manage_users', description: 'Add, remove, or edit staff users' },
      { slug: 'manage_roles', description: 'Create roles and assign permissions' },
      { slug: 'manage_pipelines', description: 'Configure sales pipeline stages' },
      { slug: 'manage_billing', description: 'Access billing and subscription settings' },
      { slug: 'manage_settings', description: 'Manage global system settings' },
      { slug: 'view_audit_logs', description: 'View system audit logs' },
      { slug: 'view_reports', description: 'View analytics and reports' },
      { slug: 'export_data', description: 'Export data (Leads, Deals, Contacts)' },
      { slug: 'delete_records', description: 'General permission to delete records' },
    ];

    let newCount = 0;
    for (const perm of permissions) {
      const result = await pool.query(
        `INSERT INTO permissions (slug, description) 
         VALUES ($1, $2) 
         ON CONFLICT (slug) DO UPDATE 
         SET description = EXCLUDED.description
         RETURNING id`, // Update description if slug exists
        [perm.slug, perm.description]
      );
      if (result.rowCount > 0) newCount++;
    }

    return res.status(201).json({
      success: true,
      message: 'Permissions seeded successfully',
      total_permissions: permissions.length,
      updated_or_inserted: newCount
    });
  } catch (error) {
    next(error);
  }
};

// ========== Get All Permissions ==========
exports.getPermissions = async (req, res, next) => {
  try {
    const result = await pool.query(
      'SELECT id, slug, description FROM permissions ORDER BY slug ASC'
    );

    return res.json({
      success: true,
      count: result.rows.length,
      data: result.rows,
    });
  } catch (error) {
    next(error);
  }
};
