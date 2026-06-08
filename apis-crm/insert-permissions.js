const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

const permissions = [
    // 1. CONTACTS (6)
    ['create_contact', 'Create new contacts'],
    ['view_contact', 'View contact details'],
    ['edit_contact', 'Update contact information'],
    ['delete_contact', 'Delete contacts'],
    ['import_contact', 'Bulk import contacts'],
    ['export_contact', 'Export contact data'],

    // 2. COMPANIES (6)
    ['create_company', 'Create new companies'],
    ['view_company', 'View company details'],
    ['edit_company', 'Update company information'],
    ['delete_company', 'Delete companies'],
    ['import_company', 'Bulk import companies'],
    ['export_company', 'Export company data'],

    // 3. DEALS (12)
    ['create_deal', 'Create new deals'],
    ['view_deal', 'View deal details'],
    ['edit_deal', 'Update deal information'],
    ['delete_deal', 'Delete deals'],
    ['import_deal', 'Bulk import deals'],
    ['export_deal', 'Export deal data'],
    ['view_all_deals', 'View all deals across the system'],
    ['create_all_deals', 'Create deals for any user'],
    ['edit_all_deals', 'Edit any deal in the system'],
    ['delete_all_deals', 'Delete any deal in the system'],
    ['manage_all_deals', 'Manage/move any deal in the system'],
    ['assign_all_deals', 'Assign any deal to other users'],

    // 4. LEADS (8)
    ['create_lead', 'Create new leads'],
    ['view_lead', 'View lead details'],
    ['edit_lead', 'Update lead information'],
    ['delete_lead', 'Delete leads'],
    ['assign_lead', 'Assign leads to users'],
    ['convert_lead', 'Convert leads to contacts/deals'],
    ['import_lead', 'Bulk import leads'],
    ['export_lead', 'Export lead data'],

    // 5. TASKS (4)
    ['create_task', 'Create tasks'],
    ['view_task', 'View tasks'],
    ['edit_task', 'Update tasks'],
    ['delete_task', 'Delete tasks'],

    // 6. CAMPAIGNS (4)
    ['create_campaign', 'Create marketing campaigns'],
    ['view_campaign', 'View campaign details'],
    ['edit_campaign', 'Update campaigns'],
    ['delete_campaign', 'Delete campaigns'],

    // 7. TICKETS (5)
    ['create_ticket', 'Create support tickets'],
    ['view_ticket', 'View ticket details'],
    ['edit_ticket', 'Update tickets'],
    ['delete_ticket', 'Delete tickets'],
    ['close_ticket', 'Close/resolve tickets'],

    // 8. PRODUCTS (4)
    ['create_product', 'Create products'],
    ['view_product', 'View product catalog'],
    ['edit_product', 'Update products'],
    ['delete_product', 'Delete products'],

    // 9. PIPELINES (4)
    ['create_pipeline', 'Create sales pipelines'],
    ['view_pipeline', 'View pipelines'],
    ['edit_pipeline', 'Update pipelines'],
    ['delete_pipeline', 'Delete pipelines'],

    // 10. REPORTS (1)
    ['view_reports', 'View reports'],

    // 11. USERS (5)
    ['create_user', 'Create new users'],
    ['view_user', 'View user profiles'],
    ['edit_user', 'Update user information'],
    ['delete_user', 'Delete users'],
    ['manage_users', 'Full user management'],

    // 12. ROLES (5)
    ['create_role', 'Create roles'],
    ['view_role', 'View roles'],
    ['edit_role', 'Update roles'],
    ['delete_role', 'Delete roles'],
    ['manage_roles', 'Full role management'],

    // 13. SETTINGS (4)
    ['manage_settings', 'Manage system settings'],
    ['manage_integrations', 'Manage third-party integrations'],
    ['manage_billing', 'Manage billing & subscriptions'],
    ['view_audit_logs', 'View audit logs'],

    // 14. DOCUMENTS (5)
    ['upload_document', 'Upload documents'],
    ['view_document', 'View documents'],
    ['edit_document', 'Update documents'],
    ['delete_document', 'Delete documents'],
    ['share_document', 'Share documents'],

    // 15. EMAIL (4)
    ['send_email', 'Send emails'],
    ['view_email', 'View email history'],
    ['create_email_template', 'Create email templates'],
    ['use_email_template', 'Use email templates'],

    // 16. CALENDAR (5)
    ['create_event', 'Create calendar events'],
    ['view_event', 'View events'],
    ['edit_event', 'Update events'],
    ['delete_event', 'Delete events'],
    ['view_calendar', 'View calendar'],

    // 17. NOTES (4)
    ['create_note', 'Add notes'],
    ['view_note', 'View notes'],
    ['edit_note', 'Update notes'],
    ['delete_note', 'Delete notes']
];

async function insertPermissions() {
    try {
        console.log(`🚀 Inserting ${permissions.length} permissions...\n`);

        let inserted = 0;
        for (const [slug, description] of permissions) {
            await pool.query(
                'INSERT INTO permissions (slug, description) VALUES ($1, $2)',
                [slug, description]
            );
            inserted++;
            process.stdout.write('.');
            if (inserted % 10 === 0) {
                console.log(` ${inserted}`);
            }
        }

        console.log(`\n\n✅ Successfully inserted ${inserted} permissions!`);

        // Verify
        const result = await pool.query('SELECT COUNT(*) FROM permissions');
        console.log(`📊 Total permissions in database: ${result.rows[0].count}`);

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

insertPermissions();
