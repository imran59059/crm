-- Sample Role Setup Script for CRM
-- This script creates common roles with appropriate permissions

-- ============================================
-- 1. ADMIN ROLE (Full Access)
-- ============================================
INSERT INTO roles (tenant_id, name, description)
VALUES ('YOUR_TENANT_ID_HERE', 'Admin', 'Full system access with all permissions')
ON CONFLICT DO NOTHING;

-- Assign ALL permissions to Admin role
INSERT INTO role_permissions (role_id, permission_id)
SELECT 
  (SELECT id FROM roles WHERE name = 'Admin' AND tenant_id = 'YOUR_TENANT_ID_HERE'),
  id
FROM permissions
ON CONFLICT DO NOTHING;

-- ============================================
-- 2. SALES MANAGER ROLE
-- ============================================
INSERT INTO roles (tenant_id, name, description)
VALUES ('YOUR_TENANT_ID_HERE', 'Sales Manager', 'Can manage sales, deals, contacts, and companies')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT 
  (SELECT id FROM roles WHERE name = 'Sales Manager' AND tenant_id = 'YOUR_TENANT_ID_HERE'),
  id
FROM permissions
WHERE slug IN (
  -- Dashboard & Reports
  'view_deals', 'view_contacts', 'view_companies', 'view_reports',
  
  -- Contacts Management
  'view_contacts', 'create_contact', 'edit_contact', 'delete_contact',
  
  -- Companies Management
  'view_companies', 'create_company', 'edit_company', 'delete_company',
  
  -- Deals Management
  'view_deals', 'create_deal', 'edit_deal', 'delete_deal', 'move_deal_stage', 'view_others_deals',
  'view_all_deals', 'create_all_deals', 'edit_all_deals', 'delete_all_deals', 'manage_all_deals', 'assign_all_deals',
  
  -- Leads Management
  'view_leads', 'create_lead', 'edit_lead', 'delete_lead', 'assign_lead', 'convert_lead', 'import_leads',
  
  -- Activities
  'view_activities', 'edit_activity', 'log_activity',
  
  -- Products & Pricing
  'view_products', 'manage_pricing',
  
  -- Tasks
  'manage_tasks',
  
  -- Pipelines
  'manage_pipelines'
)
ON CONFLICT DO NOTHING;

-- ============================================
-- 3. SALES REPRESENTATIVE ROLE
-- ============================================
INSERT INTO roles (tenant_id, name, description)
VALUES ('YOUR_TENANT_ID_HERE', 'Sales Representative', 'Can manage own contacts, deals, and leads')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT 
  (SELECT id FROM roles WHERE name = 'Sales Representative' AND tenant_id = 'YOUR_TENANT_ID_HERE'),
  id
FROM permissions
WHERE slug IN (
  -- View access
  'view_deals', 'view_contacts', 'view_companies', 'view_leads',
  
  -- Contacts
  'create_contact', 'edit_contact',
  
  -- Companies
  'create_company', 'edit_company',
  
  -- Deals
  'create_deal', 'edit_deal', 'move_deal_stage',
  
  -- Leads
  'create_lead', 'edit_lead', 'convert_lead',
  
  -- Activities
  'view_activities', 'log_activity',
  
  -- Products
  'view_products',
  
  -- Tasks
  'manage_tasks'
)
ON CONFLICT DO NOTHING;

-- ============================================
-- 4. MARKETING MANAGER ROLE
-- ============================================
INSERT INTO roles (tenant_id, name, description)
VALUES ('YOUR_TENANT_ID_HERE', 'Marketing Manager', 'Can manage campaigns, leads, and contacts')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT 
  (SELECT id FROM roles WHERE name = 'Marketing Manager' AND tenant_id = 'YOUR_TENANT_ID_HERE'),
  id
FROM permissions
WHERE slug IN (
  -- Dashboard
  'view_contacts', 'view_leads', 'view_reports',
  
  -- Campaigns
  'manage_campaigns',
  
  -- Contacts
  'view_contacts', 'create_contact', 'edit_contact',
  
  -- Leads
  'view_leads', 'create_lead', 'edit_lead', 'import_leads', 'assign_lead',
  
  -- Activities
  'view_activities', 'log_activity',
  
  -- Export
  'export_data'
)
ON CONFLICT DO NOTHING;

-- ============================================
-- 5. SUPPORT AGENT ROLE
-- ============================================
INSERT INTO roles (tenant_id, name, description)
VALUES ('YOUR_TENANT_ID_HERE', 'Support Agent', 'Can manage tickets and view customer information')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT 
  (SELECT id FROM roles WHERE name = 'Support Agent' AND tenant_id = 'YOUR_TENANT_ID_HERE'),
  id
FROM permissions
WHERE slug IN (
  -- Tickets
  'view_tickets', 'reply_ticket', 'close_ticket',
  
  -- View customer info
  'view_contacts', 'view_companies',
  
  -- Activities
  'view_activities', 'log_activity'
)
ON CONFLICT DO NOTHING;

-- ============================================
-- 6. VIEWER ROLE (Read-Only)
-- ============================================
INSERT INTO roles (tenant_id, name, description)
VALUES ('YOUR_TENANT_ID_HERE', 'Viewer', 'Read-only access to view data')
ON CONFLICT DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT 
  (SELECT id FROM roles WHERE name = 'Viewer' AND tenant_id = 'YOUR_TENANT_ID_HERE'),
  id
FROM permissions
WHERE slug IN (
  'view_deals', 'view_contacts', 'view_companies', 'view_leads', 
  'view_activities', 'view_products', 'view_tickets', 'view_reports'
)
ON CONFLICT DO NOTHING;

-- ============================================
-- HOW TO USE:
-- ============================================
-- 1. Replace 'YOUR_TENANT_ID_HERE' with your actual tenant ID
-- 2. Run this script in your PostgreSQL database
-- 3. Assign roles to users:
--    UPDATE users SET role_id = (SELECT id FROM roles WHERE name = 'Sales Manager' AND tenant_id = 'YOUR_TENANT_ID_HERE')
--    WHERE email = 'user@example.com';
-- 4. User will see sidebar menus based on their role permissions after login
