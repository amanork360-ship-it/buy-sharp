-- Add new columns to shops
ALTER TABLE shops ADD COLUMN IF NOT EXISTS cover_url text;
ALTER TABLE shops ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE shops ADD COLUMN IF NOT EXISTS delivery_fee_ghs numeric(10,2) DEFAULT 0;
ALTER TABLE shops ADD COLUMN IF NOT EXISTS is_open boolean DEFAULT true;

-- Add timing columns to orders
ALTER TABLE orders ADD COLUMN IF NOT EXISTS accepted_at timestamptz;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS completed_at timestamptz;
