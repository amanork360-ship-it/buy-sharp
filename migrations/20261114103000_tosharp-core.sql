-- TɔSharp Core Schema Migration (InsForge / PostgreSQL)
-- Apply with: npx -y @insforge/cli db migrations up --all

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. SHOPS TABLE
CREATE TABLE IF NOT EXISTS public.shops (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  logo_url TEXT,
  whatsapp_phone TEXT NOT NULL,
  tagline TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS shops_owner_id_idx ON public.shops(owner_id);
CREATE INDEX IF NOT EXISTS shops_slug_idx ON public.shops(slug);

-- 2. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  price_ghs NUMERIC(10, 2) NOT NULL CHECK (price_ghs >= 0),
  image_url TEXT,
  in_stock BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS products_shop_id_idx ON public.products(shop_id);
CREATE INDEX IF NOT EXISTS products_category_idx ON public.products(shop_id, category);

-- 3. ORDERS TABLE
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  order_number INTEGER NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  fulfillment TEXT NOT NULL CHECK (fulfillment IN ('delivery', 'pickup')),
  landmark TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'preparing' CHECK (status IN ('preparing', 'completed', 'cancelled')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid', 'failed')),
  payment_method TEXT,
  total_ghs NUMERIC(10, 2) NOT NULL CHECK (total_ghs >= 0),
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shop_id, order_number)
);

CREATE INDEX IF NOT EXISTS orders_shop_id_idx ON public.orders(shop_id);
CREATE INDEX IF NOT EXISTS orders_payment_status_idx ON public.orders(shop_id, payment_status);

-- 4. PAYMENTS AUDIT TABLE (Critical Fix 4)
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  shop_id UUID NOT NULL REFERENCES public.shops(id) ON DELETE CASCADE,
  provider TEXT NOT NULL DEFAULT 'paystack',
  reference TEXT NOT NULL UNIQUE,
  amount_ghs NUMERIC(10, 2) NOT NULL CHECK (amount_ghs >= 0),
  currency TEXT NOT NULL DEFAULT 'GHS',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed')),
  channel TEXT,
  paid_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS payments_order_id_idx ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS payments_shop_id_idx ON public.payments(shop_id);
CREATE INDEX IF NOT EXISTS payments_reference_idx ON public.payments(reference);

-- 5. ROW LEVEL SECURITY (RLS) POLICIES (Critical Fix 1)
ALTER TABLE public.shops ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- Shops policies:
-- Anyone can view shops
CREATE POLICY "shops_public_select" ON public.shops
  FOR SELECT TO anon, authenticated
  USING (true);

-- Authenticated vendors can create shops with their own owner_id
CREATE POLICY "shops_vendor_insert" ON public.shops
  FOR INSERT TO authenticated
  WITH CHECK (owner_id = (SELECT auth.uid()));

-- Only shop owners can update their shops
CREATE POLICY "shops_vendor_update" ON public.shops
  FOR UPDATE TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));

-- Products policies:
-- Anyone can view products
CREATE POLICY "products_public_select" ON public.products
  FOR SELECT TO anon, authenticated
  USING (true);

-- Only shop owners can modify products
CREATE POLICY "products_vendor_all" ON public.products
  FOR ALL TO authenticated
  USING (
    shop_id IN (SELECT id FROM public.shops WHERE owner_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    shop_id IN (SELECT id FROM public.shops WHERE owner_id = (SELECT auth.uid()))
  );

-- Orders policies:
-- Anyone (customers) can create orders
CREATE POLICY "orders_public_insert" ON public.orders
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

-- Anyone can view order receipts (for customer confirmation & sharing)
CREATE POLICY "orders_public_select" ON public.orders
  FOR SELECT TO anon, authenticated
  USING (true);

-- Shop owners can update order status (preparing -> completed)
CREATE POLICY "orders_vendor_update" ON public.orders
  FOR UPDATE TO authenticated
  USING (
    shop_id IN (SELECT id FROM public.shops WHERE owner_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    shop_id IN (SELECT id FROM public.shops WHERE owner_id = (SELECT auth.uid()))
  );

-- Payments policies:
-- Orders and payments created during checkout
CREATE POLICY "payments_public_insert" ON public.payments
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "payments_public_select" ON public.payments
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "payments_vendor_update" ON public.payments
  FOR UPDATE TO authenticated
  USING (
    shop_id IN (SELECT id FROM public.shops WHERE owner_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    shop_id IN (SELECT id FROM public.shops WHERE owner_id = (SELECT auth.uid()))
  );

-- 6. SQL GRANTS
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.shops, public.products TO anon, authenticated;
GRANT SELECT, INSERT ON public.orders, public.payments TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.shops, public.products TO authenticated;
GRANT UPDATE ON public.orders, public.payments TO authenticated;

-- 7. TIMESTAMPTZ TRIGGERS
CREATE TRIGGER shops_updated_at
  BEFORE UPDATE ON public.shops
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

CREATE TRIGGER products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

CREATE TRIGGER orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

CREATE TRIGGER payments_updated_at
  BEFORE UPDATE ON public.payments
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

-- 8. INITIAL SEED: AMA'S KITCHEN DEMO
INSERT INTO public.shops (id, name, slug, logo_url, whatsapp_phone, tagline)
VALUES (
  'a0000000-0000-0000-0000-000000000001',
  'Ama''s Kitchen',
  'amas-kitchen',
  '/shop-logo.svg',
  '0244123456',
  'Home-style Ghanaian meals, paid & ready'
)
ON CONFLICT (slug) DO UPDATE
SET name = EXCLUDED.name,
    tagline = EXCLUDED.tagline,
    whatsapp_phone = EXCLUDED.whatsapp_phone;

INSERT INTO public.products (id, shop_id, name, category, description, price_ghs, image_url, in_stock)
VALUES
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Jollof & Grilled Chicken', 'Rice Dishes', 'Smoky party jollof with juicy grilled chicken', 55.00, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=600&q=80', true),
  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001', 'Waakye Special', 'Rice Dishes', 'Waakye with wele, egg, shito & gari', 45.00, 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&q=80', true),
  ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001', 'Fried Rice & Fish', 'Rice Dishes', 'Vegetable fried rice with crispy tilapia', 60.00, 'https://images.unsplash.com/photo-1512058564366-18510be2db19?w=600&q=80', true),
  ('b0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001', 'Banku & Okro Stew', 'Rice Dishes', 'Soft banku with rich okro stew & crab', 50.00, 'https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?w=600&q=80', false),
  ('b0000000-0000-0000-0000-000000000005', 'a0000000-0000-0000-0000-000000000001', 'Large Asaana Drink', 'Drinks', 'Chilled fermented maize drink', 12.00, 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=600&q=80', true),
  ('b0000000-0000-0000-0000-000000000006', 'a0000000-0000-0000-0000-000000000001', 'Sobolo (Hibiscus)', 'Drinks', 'Sweet-spicy bissap in a bottle', 10.00, 'https://images.unsplash.com/photo-1622597467836-f3285f2131b8?w=600&q=80', true),
  ('b0000000-0000-0000-0000-000000000007', 'a0000000-0000-0000-0000-000000000001', 'Malta Guinness', 'Drinks', 'Ice-cold bottled malta', 8.00, 'https://images.unsplash.com/photo-1625772299848-391b6a87d7b3?w=600&q=80', true),
  ('b0000000-0000-0000-0000-000000000008', 'a0000000-0000-0000-0000-000000000001', 'Kelewele', 'Extras', 'Spicy fried plantain cubes', 15.00, 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=600&q=80', true),
  ('b0000000-0000-0000-0000-000000000009', 'a0000000-0000-0000-0000-000000000001', 'Extra Chicken Wings', 'Extras', '3 pieces grilled wings', 25.00, 'https://images.unsplash.com/photo-1567620832903-9fc6debc209f?w=600&q=80', true),
  ('b0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000001', 'Extra Shito', 'Extras', 'Homemade black pepper sauce', 5.00, 'https://images.unsplash.com/photo-1472476443507-c7a5948772fc?w=600&q=80', true)
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name,
    category = EXCLUDED.category,
    description = EXCLUDED.description,
    price_ghs = EXCLUDED.price_ghs,
    image_url = EXCLUDED.image_url,
    in_stock = EXCLUDED.in_stock;
