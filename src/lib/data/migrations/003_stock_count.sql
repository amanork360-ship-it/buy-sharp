-- Add exact stock_count to products for inventory quantity tracking
ALTER TABLE products ADD COLUMN IF NOT EXISTS stock_count integer DEFAULT 10;
