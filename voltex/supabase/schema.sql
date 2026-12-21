-- VOLTEX E-COMMERCE DATABASE SCHEMA
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. PROFILES (extends auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL UNIQUE,
  phone TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. CATEGORIES
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. PRODUCTS
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  description TEXT NOT NULL,
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  compare_at_price NUMERIC(10, 2) CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  stock_quantity INTEGER NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
  sizes TEXT[] NOT NULL DEFAULT ARRAY['S', 'M', 'L', 'XL'],
  colors TEXT[] NOT NULL DEFAULT ARRAY['Black'],
  image_url TEXT NOT NULL,
  gallery_urls TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. DISCOUNT CODES
CREATE TABLE IF NOT EXISTS public.discount_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE,
  description TEXT DEFAULT '',
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
  discount_value NUMERIC(10, 2) NOT NULL CHECK (discount_value > 0),
  min_order_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0),
  max_uses INTEGER,
  uses_count INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. ORDERS
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending_payment' CHECK (
    status IN ('pending_payment', 'confirmed', 'in_production', 'shipped', 'delivered', 'cancelled')
  ),
  subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
  discount_code TEXT,
  discount_amount NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  shipping_cost NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (shipping_cost >= 0),
  total NUMERIC(10, 2) NOT NULL CHECK (total >= 0),
  shipping_name TEXT NOT NULL,
  shipping_email TEXT NOT NULL,
  shipping_phone TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  shipping_city TEXT NOT NULL,
  shipping_postal_code TEXT NOT NULL,
  shipping_country TEXT NOT NULL DEFAULT 'Brazil',
  tracking_code TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. ORDER ITEMS
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  product_image TEXT NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  selected_size TEXT NOT NULL,
  selected_color TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. CUSTOM CLOTHING REQUESTS
CREATE TABLE IF NOT EXISTS public.custom_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_number TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  garment_type TEXT NOT NULL,
  size TEXT NOT NULL,
  color_preference TEXT NOT NULL,
  fabric_preference TEXT DEFAULT '',
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  budget NUMERIC(10, 2),
  description TEXT NOT NULL,
  reference_image_url TEXT,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (
    status IN ('submitted', 'reviewing', 'quoted', 'approved', 'in_production', 'completed', 'rejected')
  ),
  quoted_price NUMERIC(10, 2),
  admin_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- INDEXES
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products(is_featured) WHERE is_featured = TRUE;
CREATE INDEX IF NOT EXISTS idx_orders_user ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_custom_orders_user ON public.custom_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_custom_orders_status ON public.custom_orders(status);

-- HELPER FUNCTIONS & TRIGGERS
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'customer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER trg_custom_orders_updated_at BEFORE UPDATE ON public.custom_orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ROW LEVEL SECURITY (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discount_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.custom_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id OR public.is_admin());
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id) WITH CHECK (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));
CREATE POLICY "Admins can update any profile" ON public.profiles FOR UPDATE USING (public.is_admin());

CREATE POLICY "Public can view categories" ON public.categories FOR SELECT USING (TRUE);
CREATE POLICY "Admins manage categories" ON public.categories FOR ALL USING (public.is_admin());

CREATE POLICY "Public can view active products" ON public.products FOR SELECT USING (is_active = TRUE OR public.is_admin());
CREATE POLICY "Admins manage products" ON public.products FOR ALL USING (public.is_admin());

CREATE POLICY "Admins manage discount codes" ON public.discount_codes FOR ALL USING (public.is_admin());

CREATE POLICY "Users view own orders" ON public.orders FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users insert own orders" ON public.orders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins update orders" ON public.orders FOR UPDATE USING (public.is_admin());

CREATE POLICY "Users view own order items" ON public.order_items FOR SELECT USING (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_admin()))
);
CREATE POLICY "Users insert own order items" ON public.order_items FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
);

CREATE POLICY "Users view own custom orders" ON public.custom_orders FOR SELECT USING (auth.uid() = user_id OR public.is_admin());
CREATE POLICY "Users insert own custom orders" ON public.custom_orders FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins update custom orders" ON public.custom_orders FOR UPDATE USING (public.is_admin());

-- STORAGE BUCKET
INSERT INTO storage.buckets (id, name, public)
VALUES ('custom-designs', 'custom-designs', TRUE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Authenticated users upload custom designs"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'custom-designs' AND (storage.foldername(name))[1] = auth.uid()::text);

CREATE POLICY "Public read custom designs"
ON storage.objects FOR SELECT
USING (bucket_id = 'custom-designs');

CREATE POLICY "Users delete own custom designs"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'custom-designs' AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin()));

-- SEED DATA
INSERT INTO public.categories (name, slug, description) VALUES
  ('Outerwear', 'outerwear', 'Structured jackets, bombers, and technical overcoats.'),
  ('Tops', 'tops', 'Heavyweight tees, knitwear, and oversized silhouettes.'),
  ('Bottoms', 'bottoms', 'Tailored cargos, wide-leg trousers, and raw denim.'),
  ('Accessories', 'accessories', 'Leather goods, hardware, and utilitarian essentials.')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.products (category_id, name, slug, description, price, compare_at_price, stock_quantity, sizes, colors, image_url, is_featured, is_active) VALUES
  ((SELECT id FROM public.categories WHERE slug = 'outerwear'), 'Obsidian Bomber Jacket', 'obsidian-bomber-jacket', 'Matte heavyweight nylon shell with quilted tonal lining, brushed gunmetal zip hardware, and relaxed architectural shoulders.', 240.00, 290.00, 18, ARRAY['S','M','L','XL'], ARRAY['Black','Charcoal'], 'https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=900&q=80', TRUE, TRUE),
  ((SELECT id FROM public.categories WHERE slug = 'outerwear'), 'Monolith Wool Overcoat', 'monolith-wool-overcoat', 'Double-breasted charcoal overcoat tailored from heavyweight brushed wool blend with concealed horn buttons.', 380.00, NULL, 9, ARRAY['S','M','L','XL'], ARRAY['Charcoal','Black'], 'https://images.unsplash.com/photo-1539533018447-63fcce2678e3?auto=format&fit=crop&w=900&q=80', TRUE, TRUE),
  ((SELECT id FROM public.categories WHERE slug = 'tops'), 'Noir Heavyweight Tee', 'noir-heavyweight-tee', '320 GSM combed cotton boxy tee with dropped shoulders, thick ribbed collar, and tonal VOLTEX neck tape.', 58.00, NULL, 45, ARRAY['XS','S','M','L','XL'], ARRAY['Black','Washed Grey','Bone'], 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80', TRUE, TRUE),
  ((SELECT id FROM public.categories WHERE slug = 'accessories'), 'Carbon Leather Weekender', 'carbon-leather-weekender', 'Full-grain pebbled matte black leather duffle with reinforced straps, suede interior lining, and matte steel feet.', 310.00, 350.00, 7, ARRAY['ONE SIZE'], ARRAY['Black'], 'https://images.unsplash.com/photo-1548036328-c9fa89d128fa?auto=format&fit=crop&w=900&q=80', TRUE, TRUE),
  ((SELECT id FROM public.categories WHERE slug = 'tops'), 'Shadow Merino Knit', 'shadow-merino-knit', 'Fine-gauge merino wool crewneck sweater engineered for structured drape and cold-weather layering.', 145.00, NULL, 22, ARRAY['S','M','L','XL'], ARRAY['Obsidian','Slate'], 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=900&q=80', FALSE, TRUE),
  ((SELECT id FROM public.categories WHERE slug = 'bottoms'), 'Tactical Pleated Trouser', 'tactical-pleated-trouser', 'Wide-leg matte gabardine trousers featuring hidden ankle drawcords and reinforced utility welt pockets.', 135.00, NULL, 28, ARRAY['S','M','L','XL'], ARRAY['Black','Ash'], 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=900&q=80', FALSE, TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.discount_codes (code, description, discount_type, discount_value, min_order_amount, is_active) VALUES
  ('VOLTEX10', '10% off your first order', 'percentage', 10.00, 50.00, TRUE),
  ('DROP25', '$25 off orders over $150', 'fixed', 25.00, 150.00, TRUE)
ON CONFLICT (code) DO NOTHING;
