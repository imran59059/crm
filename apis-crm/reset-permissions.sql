-- ============================================
-- SAFE PERMISSIONS RESET SCRIPT
-- ============================================
-- WARNING: This will delete all existing permissions and role assignments
-- Only run this in development or with proper backup
-- ============================================

-- Step 1: Backup current state (optional - uncomment to use)
-- CREATE TABLE permissions_backup AS SELECT * FROM permissions;
-- CREATE TABLE role_permissions_backup AS SELECT * FROM role_permissions;
-- CREATE TABLE user_custom_permissions_backup AS SELECT * FROM user_custom_permissions;

-- Step 2: Delete dependent data first (to avoid foreign key errors)
DELETE FROM user_custom_permissions;
DELETE FROM role_permissions;

-- Step 3: Delete all existing permissions
DELETE FROM permissions;

-- Step 4: Reset sequence (if using serial/auto-increment)
ALTER SEQUENCE permissions_id_seq RESTART WITH 1;

-- ============================================
-- INSERT NEW STANDARDIZED PERMISSIONS
-- ============================================

-- 1. CONTACTS MANAGEMENT (6 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_contact', 'Create new contacts'),
('view_contact', 'View contact details'),
('edit_contact', 'Update contact information'),
('delete_contact', 'Delete contacts'),
('import_contact', 'Bulk import contacts'),
('export_contact', 'Export contact data');

-- 2. COMPANIES/ACCOUNTS (6 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_company', 'Create new companies'),
('view_company', 'View company details'),
('edit_company', 'Update company information'),
('delete_company', 'Delete companies'),
('import_company', 'Bulk import companies'),
('export_company', 'Export company data');

-- 3. DEALS/OPPORTUNITIES (12 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_deal', 'Create new deals'),
('view_deal', 'View deal details'),
('edit_deal', 'Update deal information'),
('delete_deal', 'Delete deals'),
('import_deal', 'Bulk import deals'),
('export_deal', 'Export deal data'),
('view_all_deals', 'View all deals across the system'),
('create_all_deals', 'Create deals for any user'),
('edit_all_deals', 'Edit any deal in the system'),
('delete_all_deals', 'Delete any deal in the system'),
('manage_all_deals', 'Manage/move any deal in the system'),
('assign_all_deals', 'Assign any deal to other users');

-- 4. LEADS (8 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_lead', 'Create new leads'),
('view_lead', 'View lead details'),
('edit_lead', 'Update lead information'),
('delete_lead', 'Delete leads'),
('assign_lead', 'Assign leads to users'),
('convert_lead', 'Convert leads to contacts/deals'),
('import_lead', 'Bulk import leads'),
('export_lead', 'Export lead data');

-- 5. TASKS & ACTIVITIES (4 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_task', 'Create tasks'),
('view_task', 'View tasks'),
('edit_task', 'Update tasks'),
('delete_task', 'Delete tasks');

-- 6. CAMPAIGNS (4 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_campaign', 'Create marketing campaigns'),
('view_campaign', 'View campaign details'),
('edit_campaign', 'Update campaigns'),
('delete_campaign', 'Delete campaigns');

-- 7. TICKETS/SUPPORT (5 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_ticket', 'Create support tickets'),
('view_ticket', 'View ticket details'),
('edit_ticket', 'Update tickets'),
('delete_ticket', 'Delete tickets'),
('close_ticket', 'Close/resolve tickets');

-- 8. PRODUCTS & PRICING (4 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_product', 'Create products'),
('view_product', 'View product catalog'),
('edit_product', 'Update products'),
('delete_product', 'Delete products');

-- 9. PIPELINES & SALES PROCESS (4 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_pipeline', 'Create sales pipelines'),
('view_pipeline', 'View pipelines'),
('edit_pipeline', 'Update pipelines'),
('delete_pipeline', 'Delete pipelines');

-- 10. REPORTS & ANALYTICS (1 permission)
INSERT INTO permissions (slug, description) VALUES
('view_reports', 'View reports');

-- 11. USER & TEAM MANAGEMENT (5 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_user', 'Create new users'),
('view_user', 'View user profiles'),
('edit_user', 'Update user information'),
('delete_user', 'Delete users'),
('manage_users', 'Full user management');

-- 12. ROLES & PERMISSIONS (5 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_role', 'Create roles'),
('view_role', 'View roles'),
('edit_role', 'Update roles'),
('delete_role', 'Delete roles'),
('manage_roles', 'Full role management');

-- 13. SYSTEM & SETTINGS (4 permissions)
INSERT INTO permissions (slug, description) VALUES
('manage_settings', 'Manage system settings'),
('manage_integrations', 'Manage third-party integrations'),
('manage_billing', 'Manage billing & subscriptions'),
('view_audit_logs', 'View audit logs');

-- 14. DOCUMENTS & FILES (5 permissions)
INSERT INTO permissions (slug, description) VALUES
('upload_document', 'Upload documents'),
('view_document', 'View documents'),
('edit_document', 'Update documents'),
('delete_document', 'Delete documents'),
('share_document', 'Share documents');

-- 15. EMAIL & COMMUNICATION (4 permissions)
INSERT INTO permissions (slug, description) VALUES
('send_email', 'Send emails'),
('view_email', 'View email history'),
('create_email_template', 'Create email templates'),
('use_email_template', 'Use email templates');

-- 16. CALENDAR & SCHEDULING (5 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_event', 'Create calendar events'),
('view_event', 'View events'),
('edit_event', 'Update events'),
('delete_event', 'Delete events'),
('view_calendar', 'View calendar');

-- 17. NOTES & COMMENTS (4 permissions)
INSERT INTO permissions (slug, description) VALUES
('create_note', 'Add notes'),
('view_note', 'View notes'),
('edit_note', 'Update notes'),
('delete_note', 'Delete notes');

-- ============================================
-- VERIFICATION
-- ============================================
-- Check total count (should be 77)
SELECT COUNT(*) as total_permissions FROM permissions;

-- List all permissions
SELECT id, slug, description FROM permissions ORDER BY slug;

-- ============================================
-- NEXT STEP: Re-assign permissions to roles
-- ============================================
-- After running this script, you need to run setup-roles.sql
-- to assign these permissions to your roles (Admin, Manager, Member, etc.)
