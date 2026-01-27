-- ============================================
-- Update View Permissions to Plural Form
-- ============================================
-- This makes permissions more intuitive:
-- view_contact → view_contacts (viewing list of contacts)
-- ============================================

BEGIN;

-- Update all view_* permissions to plural
UPDATE permissions SET slug = 'view_contacts', description = 'View contacts list' WHERE slug = 'view_contact';
UPDATE permissions SET slug = 'view_companies', description = 'View companies list' WHERE slug = 'view_company';
UPDATE permissions SET slug = 'view_deals', description = 'View deals list' WHERE slug = 'view_deal';
UPDATE permissions SET slug = 'view_leads', description = 'View leads list' WHERE slug = 'view_lead';
UPDATE permissions SET slug = 'view_tasks', description = 'View tasks list' WHERE slug = 'view_task';
UPDATE permissions SET slug = 'view_campaigns', description = 'View campaigns list' WHERE slug = 'view_campaign';
UPDATE permissions SET slug = 'view_tickets', description = 'View tickets list' WHERE slug = 'view_ticket';
UPDATE permissions SET slug = 'view_products', description = 'View products list' WHERE slug = 'view_product';
UPDATE permissions SET slug = 'view_pipelines', description = 'View pipelines list' WHERE slug = 'view_pipeline';
UPDATE permissions SET slug = 'view_users', description = 'View users list' WHERE slug = 'view_user';
UPDATE permissions SET slug = 'view_roles', description = 'View roles list' WHERE slug = 'view_role';
UPDATE permissions SET slug = 'view_documents', description = 'View documents list' WHERE slug = 'view_document';
UPDATE permissions SET slug = 'view_emails', description = 'View emails list' WHERE slug = 'view_email';
UPDATE permissions SET slug = 'view_events', description = 'View events list' WHERE slug = 'view_event';
UPDATE permissions SET slug = 'view_notes', description = 'View notes list' WHERE slug = 'view_note';

COMMIT;

-- Verification
SELECT slug, description FROM permissions WHERE slug LIKE 'view_%' ORDER BY slug;
