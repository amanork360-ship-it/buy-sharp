-- TɔSharp Complete Supabase Schema
-- Paste this into Supabase Dashboard -> SQL Editor -> New Query -> Run

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Shops Table
CREATE TABLE IF NOT EXISTS shops (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES auth.users(id),
  name text NOT NULL,
  slug text UNIQUE NOT NULL,
  logo_url text DEFAULT '/shop-logo.svg',
  cover_url text,
  tagline text,
  description text,
  whatsapp_phone text NOT NULL,
  delivery_fee_ghs numeric(10,2) DEFAULT 0,
  is_open boolean DEFAULT true,
  paystack_subaccount_code text,
  settlement_bank text,
  account_number text,
  platform_fee_pct numeric(5,2) DEFAULT 3.00,
  created_at timestamptz DEFAULT now()
);

-- 2. Products Table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  name text NOT NULL,
  category text NOT NULL,
  description text DEFAULT '',
  price_ghs numeric(10,2) NOT NULL,
  image_url text DEFAULT '',
  in_stock boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

-- 3. Orders Table
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id uuid NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
  order_number integer NOT NULL,
  customer_name text NOT NULL,
  customer_phone text NOT NULL,
  fulfillment text NOT NULL DEFAULT 'delivery',
  landmark text DEFAULT '',
  status text NOT NULL DEFAULT 'pending',
  payment_status text NOT NULL DEFAULT 'pending',
  payment_method text NOT NULL DEFAULT 'mtn_momo',
  total_ghs numeric(10,2) NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  accepted_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

-- 4. Payments Table
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  reference text UNIQUE NOT NULL,
  amount_ghs numeric(10,2) NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  channel text,
  paid_at timestamptz,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

-- 5. Enable Row Level Security (with public read for storefronts & authenticated vendor writes)
ALTER TABLE shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read shops" ON shops FOR SELECT USING (true);
CREATE POLICY "Public read products" ON products FOR SELECT USING (true);
CREATE POLICY "Authenticated manage shops" ON shops FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Authenticated manage products" ON products FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Public read orders" ON orders FOR SELECT USING (true);
CREATE POLICY "Authenticated manage orders" ON orders FOR ALL USING (auth.role() = 'authenticated');
CREATE POLICY "Public read payments" ON payments FOR SELECT USING (true);

-- 6. Seed Demo Shop (Ama's Kitchen)
INSERT INTO shops (id, name, slug, whatsapp_phone, tagline, is_open)
VALUES (
  'a0000000-0000-0000-0000-000000000001',
  'Ama''s Kitchen',
  'amas-kitchen',
  '0244123456',
  'Home-style Ghanaian meals, paid & ready',
  true
) ON CONFLICT (slug) DO NOTHING;

-- 7. Seed Demo Products
INSERT INTO products (id, shop_id, name, category, description, price_ghs, image_url, in_stock)
VALUES
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Jollof & Grilled Chicken', 'Rice Dishes', 'Smoky party jollof with spiced grilled chicken and coleslaw.', 55.00, 'https://images.unsplash.com/photo-1604329760661-e71dc83f8f26?w=600&q=80', true),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Waakye Special', 'Rice Dishes', 'Waakye with beef, egg, gari, spaghetti, and shito.', 45.00, 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80', true),
  ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'Fried Rice & Fish', 'Rice Dishes', 'Veggie fried rice served with crispy tilapia.', 60.00, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600&q=80', true),
  ('b0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000001', 'Extra Shito', 'Extras', 'Rich homemade black pepper sauce.', 5.00, 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?w=600&q=80', true)
ON CONFLICT (id) DO NOTHING;
