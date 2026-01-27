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
        'create_contact', 'view_contact', 'edit_contact', 'delete_contact', 
        'import_contact', 'export_contact',
        
        -- Companies (all)
        'create_company', 'view_company', 'edit_company', 'delete_company',
        'import_company', 'export_company',
        
        -- Deals (all)
        'create_deal', 'view_deal', 'edit_deal', 'delete_deal',
        'import_deal', 'export_deal',
        
        -- Leads (all)
        'create_lead', 'view_lead', 'edit_lead', 'delete_lead',
        'assign_lead', 'convert_lead', 'import_lead', 'export_lead',
        
        -- Tasks (all)
        'create_task', 'view_task', 'edit_task', 'delete_task',
        
        -- Campaigns (all)
        'create_campaign', 'view_campaign', 'edit_campaign', 'delete_campaign',
        
        -- Tickets (all)
        'create_ticket', 'view_ticket', 'edit_ticket', 'delete_ticket', 'close_ticket',
        
        -- Products (all)
        'create_product', 'view_product', 'edit_product', 'delete_product',
        
        -- Pipelines (view, edit only)
        'view_pipeline', 'edit_pipeline',
        
        -- Reports (view only)
        'view_reports',
        
        -- Users (view, edit only - no create/delete)
        'view_user', 'edit_user',
        
        -- Roles (view only)
        'view_role',
        
        -- Documents (all)
        'upload_document', 'view_document', 'edit_document', 'delete_document', 'share_document',
        
        -- Email (all)
        'send_email', 'view_email', 'create_email_template', 'use_email_template',
        
        -- Calendar (all)
        'create_event', 'view_event', 'edit_event', 'delete_event', 'view_calendar',
        
        -- Notes (all)
        'create_note', 'view_note', 'edit_note', 'delete_note'
    );

    -- ============================================
    -- MEMBER ROLE - Basic permissions
    -- ============================================
    INSERT INTO role_permissions (role_id, permission_id)
    SELECT member_role_id, id FROM permissions
    WHERE slug IN (
        -- Contacts (view, create only)
        'create_contact', 'view_contact', 'edit_contact',
        
        -- Companies (view only)
        'view_company',
        
        -- Deals (view, create, edit)
        'create_deal', 'view_deal', 'edit_deal',
        
        -- Leads (view, create, edit)
        'create_lead', 'view_lead', 'edit_lead',
        
        -- Tasks (all except delete)
        'create_task', 'view_task', 'edit_task',
        
        -- Campaigns (view only)
        'view_campaign',
        
        -- Tickets (create, view, edit)
        'create_ticket', 'view_ticket', 'edit_ticket',
        
        -- Products (view only)
        'view_product',
        
        -- Pipelines (view only)
        'view_pipeline',
        
        -- Reports (view only)
        'view_reports',
        
        -- Documents (view, upload)
        'upload_document', 'view_document',
        
        -- Email (send, view, use templates)
        'send_email', 'view_email', 'use_email_template',
        
        -- Calendar (all)
        'create_event', 'view_event', 'edit_event', 'delete_event', 'view_calendar',
        
        -- Notes (all)
        'create_note', 'view_note', 'edit_note', 'delete_note'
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
