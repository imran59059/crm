const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

async function assignSalesManagerPermissions() {
    try {
        console.log('🔧 Assigning proper permissions to Sales Manager roles...\n');

        // Get all Sales Manager roles
        const salesManagerRoles = await pool.query(
            "SELECT id, tenant_id FROM roles WHERE name = 'Sales Manager'"
        );

        console.log(`📋 Found ${salesManagerRoles.rows.length} Sales Manager roles\n`);

        // Define Sales Manager permissions (typical sales role)
        const salesPermissions = [
            // Contacts - Full access
            'view_contacts', 'create_contact', 'edit_contact', 'delete_contact', 'import_contact', 'export_contact',

            // Companies - Full access
            'view_companies', 'create_company', 'edit_company', 'delete_company', 'import_company', 'export_company',

            // Deals - Full access
            'view_deals', 'create_deal', 'edit_deal', 'delete_deal', 'import_deal', 'export_deal',
            'view_all_deals', 'create_all_deals', 'edit_all_deals', 'delete_all_deals', 'manage_all_deals', 'assign_all_deals',

            // Leads - Full access
            'view_leads', 'create_lead', 'edit_lead', 'delete_lead', 'assign_lead', 'convert_lead', 'import_lead', 'export_lead',

            // Tasks - Full access
            'view_tasks', 'create_task', 'edit_task', 'delete_task',

            // Campaigns - View only
            'view_campaigns',

            // Products - View only
            'view_products',

            // Pipelines - View only
            'view_pipelines',

            // Reports - View
            'view_reports',

            // Documents - View, upload
            'view_documents', 'upload_document',

            // Email - Send, view
            'send_email', 'view_emails', 'use_email_template',

            // Calendar - Full access
            'view_calendar', 'create_event', 'view_events', 'edit_event', 'delete_event',

            // Notes - Full access
            'view_notes', 'create_note', 'edit_note', 'delete_note',
        ];

        console.log(`📝 Will assign ${salesPermissions.length} permissions to each Sales Manager\n`);

        for (const role of salesManagerRoles.rows) {
            console.log(`   Processing Sales Manager role: ${role.id.substring(0, 8)}... (tenant: ${role.tenant_id.substring(0, 8)}...)`);

            // Delete existing permissions
            await pool.query('DELETE FROM role_permissions WHERE role_id = $1', [role.id]);

            // Get permission IDs
            const permIds = await pool.query(
                'SELECT id FROM permissions WHERE slug = ANY($1)',
                [salesPermissions]
            );

            // Insert new permissions
            for (const perm of permIds.rows) {
                await pool.query(
                    'INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
                    [role.id, perm.id]
                );
            }

            console.log(`   ✅ Assigned ${permIds.rows.length} permissions`);
        }

        console.log('\n✅ All Sales Manager roles updated!\n');

        // Verify
        const summary = await pool.query(`
      SELECT r.name, r.tenant_id, COUNT(rp.permission_id) as perm_count
      FROM roles r
      LEFT JOIN role_permissions rp ON r.id = rp.role_id
      WHERE r.name = 'Sales Manager'
      GROUP BY r.id, r.name, r.tenant_id
      ORDER BY r.tenant_id
    `);

        console.log('📊 Verification:\n');
        summary.rows.forEach(row => {
            console.log(`   ${row.name} (tenant: ${row.tenant_id.substring(0, 8)}...): ${row.perm_count} permissions`);
        });

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

assignSalesManagerPermissions();
