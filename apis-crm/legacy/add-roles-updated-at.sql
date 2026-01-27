-- Add missing updated_at column to roles table

ALTER TABLE roles 
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Update existing rows to have updated_at same as created_at
UPDATE roles 
SET updated_at = created_at 
WHERE updated_at IS NULL;

-- Verify
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'roles' 
ORDER BY ordinal_position;
