-- 1. Make tenant_id nullable so we can have global rules
ALTER TABLE scoring_rules ALTER COLUMN tenant_id DROP NOT NULL;

-- 2. Insert some System-wide Default Rules (Global)
INSERT INTO scoring_rules (rule_name, field_name, condition, value, points, is_active)
VALUES 
('Valid Email Format', 'email', 'contains', '@', 5, true),
('Professional Website', 'website', 'not_empty', '', 10, true),
('Has Company Details', 'company_name', 'not_empty', '', 10, true),
('Global Industry Bonus: Tech', 'industry', 'contains', 'Technology', 15, true)
ON CONFLICT DO NOTHING;
