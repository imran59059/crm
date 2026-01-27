-- Add campaign_id column to leads table
ALTER TABLE leads ADD COLUMN IF NOT EXISTS campaign_id UUID;
