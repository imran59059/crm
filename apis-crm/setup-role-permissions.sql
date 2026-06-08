-- ============================================
-- ROLE PERMISSIONS SETUP
-- ============================================
-- Run this AFTER reset-permissions.sql
-- This assigns permissions to roles based on hierarchy
-- ============================================

-- Get role IDs
DO $$
DECLARE
    admin_role_id UUID;
    manager_role_id UUID;
    member_role_id UUID;
BEGIN
    -- Get role IDs
    SELECT id INTO admin_role_id FROM roles WHERE name = 'Admin';
    SELECT id INTO manager_role_id FROM roles WHERE name = 'Manager';
    SELECT id INTO member_role_id FROM roles WHERE name = 'Member';

    -- ============================================
    -- ADMIN ROLE - Full Access (All 77 permissions)
    -- ============================================
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT admin_role_id, id FROM permissions;

    -- ============================================
    -- MANAGER ROLE - Most permissions (except system admin)
    -- ============================================
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT manager_role_id, id FROM permissions
    WHERE slug IN (
        -- Contacts (all)
        'create_contact', 'view_contacts', 'edit_contact', 'delete_contact', 
        'import_contact', 'export_contact',
        
        -- Companies (all)
        'create_company', 'view_companies', 'edit_company', 'delete_company',
        'import_company', 'export_company',
        
        -- Deals (all)
        'create_deal', 'view_deals', 'edit_deal', 'delete_deal',
        'import_deal', 'export_deal',
        'view_all_deals', 'create_all_deals', 'edit_all_deals', 'delete_all_deals', 'manage_all_deals', 'assign_all_deals',
        
        -- Leads (all)
        'create_lead', 'view_leads', 'edit_lead', 'delete_lead',
        'assign_lead', 'convert_lead', 'import_lead', 'export_lead',
        
        -- Tasks (all)
        'create_task', 'view_tasks', 'edit_task', 'delete_task',
        
        -- Campaigns (all)
        'create_campaign', 'view_campaigns', 'edit_campaign', 'delete_campaign',
        
        -- Tickets (all)
        'create_ticket', 'view_tickets', 'edit_ticket', 'delete_ticket', 'close_ticket',
        
        -- Products (all)
        'create_product', 'view_products', 'edit_product', 'delete_product',
        
        -- Pipelines (view, edit only)
        'view_pipelines', 'edit_pipeline',
        
        -- Reports (view only)
        'view_reports',
        
        -- Users (view, edit only - no create/delete)
        'view_users', 'edit_user',
        
        -- Roles (view only)
        'view_roles',
        
        -- Documents (all)
        'upload_document', 'view_documents', 'edit_document', 'delete_document', 'share_document',
        
        -- Email (all)
        'send_email', 'view_emails', 'create_email_template', 'use_email_template',
        
        -- Calendar (all)
        'create_event', 'view_events', 'edit_event', 'delete_event', 'view_calendar',
        
        -- Notes (all)
        'create_note', 'view_notes', 'edit_note', 'delete_note'
    );

    -- ============================================
    -- MEMBER ROLE - Basic permissions
    -- ============================================
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT member_role_id, id FROM permissions
    WHERE slug IN (
        -- Contacts (view, create only)
        'create_contact', 'view_contacts', 'edit_contact',
        
        -- Companies (view only)
        'view_companies',
        
        -- Deals (view, create, edit)
        'create_deal', 'view_deals', 'edit_deal',
        
        -- Leads (view, create, edit)
        'create_lead', 'view_leads', 'edit_lead',
        
        -- Tasks (all except delete)
        'create_task', 'view_tasks', 'edit_task',
        
        -- Campaigns (view only)
        'view_campaigns',
        
        -- Tickets (create, view, edit)
        'create_ticket', 'view_tickets', 'edit_ticket',
        
        -- Products (view only)
        'view_products',
        
        -- Pipelines (view only)
        'view_pipelines',
        
        -- Reports (view only)
        'view_reports',
        
        -- Documents (view, upload)
        'upload_document', 'view_documents',
        
        -- Email (send, view, use templates)
        'send_email', 'view_emails', 'use_email_template',
        
        -- Calendar (all)
        'create_event', 'view_events', 'edit_event', 'delete_event', 'view_calendar',
        
        -- Notes (all)
        'create_note', 'view_notes', 'edit_note', 'delete_note'
    );

END $$;

-- ============================================
-- VERIFICATION
-- ============================================
-- Check role permissions count
SELECT 
    r.name as role_name,
    COUNT(rp.permission_id) as permission_count
FROM roles r
LEFT JOIN role_permissions rp ON r.id = rp.role_id
GROUP BY r.name
ORDER BY permission_count DESC;

-- Show permissions by role
SELECT 
    r.name as role_name,
    p.slug as permission_slug
FROM roles r
JOIN role_permissions rp ON r.id = rp.role_id
JOIN permissions p ON rp.permission_id = p.id
ORDER BY r.name, p.slug;
