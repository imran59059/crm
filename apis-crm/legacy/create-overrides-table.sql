-- Create table for tenant-specific overrides of global rules
CREATE TABLE IF NOT EXISTS scoring_rule_overrides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    rule_id UUID NOT NULL REFERENCES scoring_rules(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    points_override INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, rule_id)
);
