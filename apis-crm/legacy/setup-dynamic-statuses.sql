-- 1. Create lead_statuses table
CREATE TABLE IF NOT EXISTS lead_statuses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE, -- NULL for global/system statuses
    label VARCHAR(50) NOT NULL,
    value VARCHAR(50) NOT NULL,
    color VARCHAR(20) DEFAULT '#64748b',
    order_index INT DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, value)
);

-- 2. Create lead_status_overrides for global statuses
CREATE TABLE IF NOT EXISTS lead_status_overrides (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
    status_id UUID NOT NULL REFERENCES lead_statuses(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    custom_label VARCHAR(50),
    custom_color VARCHAR(20),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(tenant_id, status_id)
);

-- 3. Seed Global Default Statuses
INSERT INTO lead_statuses (label, value, color, order_index)
VALUES 
('New', 'new', '#3b82f6', 1),
('Contacted', 'contacted', '#f59e0b', 2),
('Qualified', 'qualified', '#10b981', 3),
('Lost', 'lost', '#ef4444', 4),
('Won', 'won', '#8b5cf6', 5)
ON CONFLICT (tenant_id, value) WHERE tenant_id IS NULL DO NOTHING;
