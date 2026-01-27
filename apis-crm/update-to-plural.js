const { Pool } = require('pg');

const pool = new Pool({
    connectionString: 'postgresql://postgres:123456@localhost:5432/crm_4'
});

const updates = [
    ['view_contacts', 'View contacts list', 'view_contact'],
    ['view_companies', 'View companies list', 'view_company'],
    ['view_deals', 'View deals list', 'view_deal'],
    ['view_leads', 'View leads list', 'view_lead'],
    ['view_tasks', 'View tasks list', 'view_task'],
    ['view_campaigns', 'View campaigns list', 'view_campaign'],
    ['view_tickets', 'View tickets list', 'view_ticket'],
    ['view_products', 'View products list', 'view_product'],
    ['view_pipelines', 'View pipelines list', 'view_pipeline'],
    ['view_users', 'View users list', 'view_user'],
    ['view_roles', 'View roles list', 'view_role'],
    ['view_documents', 'View documents list', 'view_document'],
    ['view_emails', 'View emails list', 'view_email'],
    ['view_events', 'View events list', 'view_event'],
    ['view_notes', 'View notes list', 'view_note'],
];

async function updateToPlural() {
    try {
        console.log('🔄 Updating 15 view permissions to plural...\n');

        for (const [newSlug, desc, oldSlug] of updates) {
            const result = await pool.query(
                'UPDATE permissions SET slug = $1, description = $2 WHERE slug = $3',
                [newSlug, desc, oldSlug]
            );
            console.log(`✅ ${oldSlug.padEnd(20)} → ${newSlug}`);
        }

        console.log('\n✅ All 15 permissions updated successfully!\n');

        // Verify
        const verify = await pool.query(
            "SELECT slug FROM permissions WHERE slug LIKE 'view_%' ORDER BY slug"
        );

        console.log('📋 All view_* permissions:');
        verify.rows.forEach(row => console.log(`   - ${row.slug}`));

    } catch (error) {
        console.error('❌ Error:', error.message);
    } finally {
        await pool.end();
    }
}

updateToPlural();
