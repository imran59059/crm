-- ============================================
-- CRM Missing Permissions - Industry Standard
-- ============================================
-- Total Current: 42 permissions
-- Total After Addition: ~127 permissions
-- ============================================

-- ============================================
-- CONTACTS - Enhanced
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('import_contacts', 'Import contacts in bulk'),
('export_contacts', 'Export contacts data'),
('merge_contact', 'Merge duplicate contacts'),
('assign_contact', 'Assign contacts to users'),
('share_contact', 'Share contacts with team members');

-- ============================================
-- COMPANIES - Enhanced
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('view_company', 'View company details'),
('import_companies', 'Import companies in bulk'),
('export_companies', 'Export companies data'),
('merge_company', 'Merge duplicate companies');

-- ============================================
-- DEALS - Enhanced
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('import_deals', 'Import deals in bulk'),
('export_deals', 'Export deals data'),
('close_deal', 'Close/win deals'),
('reopen_deal', 'Reopen closed deals'),
('assign_deal', 'Assign deals to users');

-- ============================================
-- LEADS - Enhanced
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('export_leads', 'Export leads data'),
('qualify_lead', 'Mark leads as qualified'),
('disqualify_lead', 'Mark leads as disqualified');

-- ============================================
-- TASKS & ACTIVITIES - Complete Module
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('create_task', 'Create new tasks'),
('view_tasks', 'View all tasks'),
('edit_task', 'Update task details'),
('delete_task', 'Delete tasks'),
('assign_task', 'Assign tasks to users'),
('complete_task', 'Mark tasks as complete'),
('create_activity', 'Log activities (calls, emails, meetings)'),
('delete_activity', 'Delete activity records');

-- ============================================
-- TICKETS - Enhanced
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('create_ticket', 'Create support tickets'),
('edit_ticket', 'Update ticket details'),
('assign_ticket', 'Assign tickets to agents'),
('reopen_ticket', 'Reopen closed tickets'),
('escalate_ticket', 'Escalate tickets to higher priority');

-- ============================================
-- CAMPAIGNS - Enhanced
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('create_campaign', 'Create marketing campaigns'),
('view_campaigns', 'View campaign details'),
('edit_campaign', 'Update campaign details'),
('delete_campaign', 'Delete campaigns'),
('launch_campaign', 'Launch/activate campaigns'),
('pause_campaign', 'Pause active campaigns'),
('clone_campaign', 'Duplicate existing campaigns');

-- ============================================
-- PRODUCTS - Enhanced
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('create_product', 'Create new products'),
('edit_product', 'Update product details'),
('delete_product', 'Delete products'),
('import_products', 'Import products in bulk'),
('export_products', 'Export products data');

-- ============================================
-- REPORTS & ANALYTICS
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('create_report', 'Create custom reports'),
('edit_report', 'Update report configurations'),
('delete_report', 'Delete reports'),
('export_report', 'Export report data'),
('view_dashboard', 'View analytics dashboards'),
('create_dashboard', 'Create custom dashboards'),
('share_report', 'Share reports with team members');

-- ============================================
-- DOCUMENTS & FILES
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('upload_document', 'Upload documents and files'),
('view_documents', 'View uploaded documents'),
('edit_document', 'Update document details'),
('delete_document', 'Delete documents'),
('share_document', 'Share documents with team'),
('download_document', 'Download documents');

-- ============================================
-- EMAIL & COMMUNICATION
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('send_email', 'Send emails to contacts'),
('view_emails', 'View email history'),
('create_email_template', 'Create email templates'),
('edit_email_template', 'Update email templates'),
('delete_email_template', 'Delete email templates'),
('use_email_template', 'Use email templates for sending');

-- ============================================
-- CALENDAR & SCHEDULING
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('create_event', 'Create calendar events'),
('view_calendar', 'View calendar'),
('edit_event', 'Update calendar events'),
('delete_event', 'Delete calendar events'),
('schedule_meeting', 'Schedule meetings with contacts');

-- ============================================
-- NOTES & COMMENTS
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('create_note', 'Add notes to records'),
('view_notes', 'View notes'),
('edit_note', 'Update notes'),
('delete_note', 'Delete notes');

-- ============================================
-- USERS & TEAMS - Enhanced
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('create_user', 'Create new users'),
('view_users', 'View user profiles'),
('edit_user', 'Update user information'),
('delete_user', 'Delete users'),
('deactivate_user', 'Deactivate user accounts'),
('activate_user', 'Activate user accounts'),
('reset_password', 'Reset user passwords'),
('view_team', 'View team members'),
('manage_team', 'Manage team structure');

-- ============================================
-- ROLES & PERMISSIONS - Enhanced
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('create_role', 'Create new roles'),
('view_roles', 'View all roles'),
('edit_role', 'Update role details'),
('delete_role', 'Delete roles'),
('assign_role', 'Assign roles to users');

-- ============================================
-- SYSTEM & SETTINGS - Enhanced
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('manage_email_templates', 'Manage system email templates'),
('manage_workflows', 'Manage automation workflows'),
('manage_custom_fields', 'Manage custom fields'),
('manage_tags', 'Manage tags and labels'),
('manage_api_keys', 'Manage API keys and integrations'),
('view_system_logs', 'View system activity logs'),
('manage_notifications', 'Manage notification settings');

-- ============================================
-- PIPELINES - Enhanced
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('create_pipeline', 'Create sales pipelines'),
('view_pipelines', 'View all pipelines'),
('edit_pipeline', 'Update pipeline configuration'),
('delete_pipeline', 'Delete pipelines'),
('manage_pipeline_stages', 'Manage pipeline stages');

-- ============================================
-- DATA MANAGEMENT
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('import_data', 'Import data in bulk'),
('backup_data', 'Create data backups'),
('restore_data', 'Restore data from backups');

-- ============================================
-- ADVANCED FEATURES
-- ============================================
INSERT INTO permissions (slug, description) VALUES
('view_all_records', 'View all records across the system'),
('manage_automations', 'Manage automation rules'),
('manage_webhooks', 'Manage webhook configurations'),
('view_analytics', 'View advanced analytics');

-- ============================================
-- Verification Query
-- ============================================
-- Run this to check total permissions after insertion:
-- SELECT COUNT(*) as total_permissions FROM permissions;
-- SELECT slug FROM permissions ORDER BY slug;
