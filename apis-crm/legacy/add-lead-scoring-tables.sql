-- Create lead_scores table to store granular framework data
CREATE TABLE IF NOT EXISTS lead_scores (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    lead_id UUID NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    agent_id UUID REFERENCES users(id),
    framework_type VARCHAR(20) NOT NULL, -- 'BANT', 'CHAMP', 'MANUAL'
    score INT NOT NULL DEFAULT 0,
    data JSONB NOT NULL, -- Stores granular answers
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Add scoring columns to leads table for quick access
ALTER TABLE leads ADD COLUMN IF NOT EXISTS current_score INT DEFAULT 0;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS lead_quality VARCHAR(20) DEFAULT 'cold'; -- 'hot', 'warm', 'cold'

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_lead_scores_lead_id ON lead_scores(lead_id);
CREATE INDEX IF NOT EXISTS idx_leads_current_score ON leads(current_score);
