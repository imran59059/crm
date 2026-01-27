-- Create scoring_rules table
CREATE TABLE IF NOT EXISTS scoring_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    rule_name VARCHAR(255) NOT NULL,
    field_name VARCHAR(100) NOT NULL,
    condition VARCHAR(50) NOT NULL, -- 'equals', 'contains', 'not_empty', 'matches_regex'
    value VARCHAR(255),
    points INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add indices for scoring_rules
CREATE INDEX IF NOT EXISTS idx_scoring_rules_tenant_id ON scoring_rules(tenant_id);

-- Update leads table to track scoring metadata
ALTER TABLE leads ADD COLUMN IF NOT EXISTS last_scored_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS scoring_type VARCHAR(20) DEFAULT 'automated'; -- 'automated', 'manual'

-- Trigger to update updated_at for scoring_rules
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_scoring_rules_updated_at') THEN
        CREATE TRIGGER update_scoring_rules_updated_at
        BEFORE UPDATE ON scoring_rules
        FOR EACH ROW
        EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;
