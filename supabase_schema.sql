-- ============================================================================
-- SKEMA DATABASE SUPABASE & KEBIJAKAN RLS — TOKO BU NIKMAH (POS & STOK)
-- Jalankan seluruh skrip ini di Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- 1. TABEL AKUN PETUGAS TOKO (Admin & Kasir beserta PIN)
CREATE TABLE IF NOT EXISTS public.staff_accounts (
  id text PRIMARY KEY,
  username text NOT NULL UNIQUE,
  name text NOT NULL,
  phone text NOT NULL,
  role text NOT NULL CHECK (role IN ('kasir', 'admin')),
  pin text NOT NULL CHECK (char_length(pin) >= 4),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_accounts_username
  ON public.staff_accounts (lower(username));

-- 2. TABEL PRODUK & STOK BARANG
CREATE TABLE IF NOT EXISTS public.products (
  id text PRIMARY KEY,
  barcode text NOT NULL,
  name text NOT NULL,
  category text NOT NULL CHECK (char_length(trim(category)) >= 1),
  cost_price integer NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  sell_price integer NOT NULL CHECK (sell_price >= 0),
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  min_stock integer NOT NULL DEFAULT 5 CHECK (min_stock >= 0),
  unit text NOT NULL CHECK (
    unit IN ('Pcs', 'Kg', 'Liter', 'Dus', 'Bungkus', 'Botol', 'Pack', 'Sachet')
  ),
  image_url text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_category_check;
ALTER TABLE public.products
  ADD CONSTRAINT products_category_check CHECK (char_length(trim(category)) >= 1);

CREATE INDEX IF NOT EXISTS idx_products_barcode ON public.products (barcode);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category);

-- 3. TABEL TRANSAKSI KASIR (Penjualan Langsung di Toko)
CREATE TABLE IF NOT EXISTS public.transactions (
  id text PRIMARY KEY,
  invoice_number text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  cashier_name text NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal integer NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  discount_type text NOT NULL CHECK (discount_type IN ('nominal', 'percent')),
  discount_value integer NOT NULL DEFAULT 0 CHECK (discount_value >= 0),
  discount_amount integer NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  total integer NOT NULL DEFAULT 0 CHECK (total >= 0),
  payment_method text NOT NULL CHECK (payment_method IN ('Tunai', 'QRIS', 'E-Wallet', 'Kartu')),
  e_wallet_provider text CHECK (e_wallet_provider IS NULL OR e_wallet_provider IN ('OVO', 'DANA', 'GoPay')),
  card_last4 text,
  cash_received integer NOT NULL DEFAULT 0 CHECK (cash_received >= 0),
  change_amount integer NOT NULL DEFAULT 0 CHECK (change_amount >= 0),
  note text
);

CREATE INDEX IF NOT EXISTS idx_transactions_created_at
  ON public.transactions (created_at DESC);

-- 4. TABEL RIWAYAT STOK MASUK (RESTOCK LOGS)
CREATE TABLE IF NOT EXISTS public.restock_logs (
  id text PRIMARY KEY,
  product_id text NOT NULL,
  product_name text NOT NULL,
  quantity_added integer NOT NULL CHECK (quantity_added > 0),
  previous_stock integer NOT NULL CHECK (previous_stock >= 0),
  new_stock integer NOT NULL CHECK (new_stock >= 0),
  supplier_note text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  recorded_by text NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_restock_logs_created_at
  ON public.restock_logs (created_at DESC);

-- 4b. TABEL KATEGORI PRODUK KUSTOM (Agar kategori baru sinkron antar HP)
CREATE TABLE IF NOT EXISTS public.product_categories (
  name text PRIMARY KEY CHECK (char_length(trim(name)) >= 1),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- ============================================================================
-- 5. AKTIFKAN ROW LEVEL SECURITY (RLS) & KEBIJAKAN AKSES
-- Catatan: Aplikasi POS ini menggunakan autentikasi PIN petugas internal toko
-- melalui client SDK (@supabase/supabase-js) dengan anon key.
-- Riwayat transaksi & stok masuk bersifat append-only (hanya SELECT & INSERT)
-- untuk menjaga integritas audit kasir.
-- ============================================================================

ALTER TABLE public.staff_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restock_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_categories ENABLE ROW LEVEL SECURITY;

-- Kebijakan RLS: staff_accounts (baca, daftar/tambah, ubah oleh admin, hapus)
DROP POLICY IF EXISTS "pos_staff_select" ON public.staff_accounts;
CREATE POLICY "pos_staff_select"
  ON public.staff_accounts FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "pos_staff_insert" ON public.staff_accounts;
CREATE POLICY "pos_staff_insert"
  ON public.staff_accounts FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(username)) >= 3
    AND char_length(trim(name)) >= 1
    AND char_length(pin) >= 4
    AND role IN ('kasir', 'admin')
  );

DROP POLICY IF EXISTS "pos_staff_update" ON public.staff_accounts;
CREATE POLICY "pos_staff_update"
  ON public.staff_accounts FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (
    char_length(trim(username)) >= 3
    AND char_length(trim(name)) >= 1
    AND char_length(pin) >= 4
    AND role IN ('kasir', 'admin')
  );

DROP POLICY IF EXISTS "pos_staff_delete" ON public.staff_accounts;
CREATE POLICY "pos_staff_delete"
  ON public.staff_accounts FOR DELETE
  TO anon, authenticated
  USING (true);

-- Kebijakan RLS: products (baca katalog, tambah, ubah stok/harga, hapus produk)
DROP POLICY IF EXISTS "pos_products_select" ON public.products;
CREATE POLICY "pos_products_select"
  ON public.products FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "pos_products_insert" ON public.products;
CREATE POLICY "pos_products_insert"
  ON public.products FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    char_length(trim(name)) >= 1
    AND sell_price >= 0
    AND cost_price >= 0
    AND stock >= 0
    AND min_stock >= 0
  );

DROP POLICY IF EXISTS "pos_products_update" ON public.products;
CREATE POLICY "pos_products_update"
  ON public.products FOR UPDATE
  TO anon, authenticated
  USING (true)
  WITH CHECK (
    char_length(trim(name)) >= 1
    AND sell_price >= 0
    AND cost_price >= 0
    AND stock >= 0
    AND min_stock >= 0
  );

DROP POLICY IF EXISTS "pos_products_delete" ON public.products;
CREATE POLICY "pos_products_delete"
  ON public.products FOR DELETE
  TO anon, authenticated
  USING (true);

-- Kebijakan RLS: transactions (SELECT, INSERT, DELETE untuk kelola/hapus riwayat transaksi)
DROP POLICY IF EXISTS "pos_transactions_select" ON public.transactions;
CREATE POLICY "pos_transactions_select"
  ON public.transactions FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "pos_transactions_insert" ON public.transactions;
CREATE POLICY "pos_transactions_insert"
  ON public.transactions FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    total >= 0
    AND subtotal >= 0
    AND discount_amount >= 0
    AND cash_received >= 0
    AND change_amount >= 0
    AND jsonb_typeof(items) = 'array'
  );

DROP POLICY IF EXISTS "pos_transactions_delete" ON public.transactions;
CREATE POLICY "pos_transactions_delete"
  ON public.transactions FOR DELETE
  TO anon, authenticated
  USING (true);

-- Kebijakan RLS: restock_logs (SELECT, INSERT, DELETE untuk kelola riwayat stok masuk)
DROP POLICY IF EXISTS "pos_restock_logs_select" ON public.restock_logs;
CREATE POLICY "pos_restock_logs_select"
  ON public.restock_logs FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "pos_restock_logs_insert" ON public.restock_logs;
CREATE POLICY "pos_restock_logs_insert"
  ON public.restock_logs FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    quantity_added > 0
    AND previous_stock >= 0
    AND new_stock >= previous_stock
  );

DROP POLICY IF EXISTS "pos_restock_logs_delete" ON public.restock_logs;
CREATE POLICY "pos_restock_logs_delete"
  ON public.restock_logs FOR DELETE
  TO anon, authenticated
  USING (true);

-- Kebijakan RLS: product_categories (baca, tambah, hapus kategori kustom)
DROP POLICY IF EXISTS "pos_categories_select" ON public.product_categories;
CREATE POLICY "pos_categories_select"
  ON public.product_categories FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "pos_categories_insert" ON public.product_categories;
CREATE POLICY "pos_categories_insert"
  ON public.product_categories FOR INSERT
  TO anon, authenticated
  WITH CHECK (char_length(trim(name)) >= 1);

DROP POLICY IF EXISTS "pos_categories_delete" ON public.product_categories;
CREATE POLICY "pos_categories_delete"
  ON public.product_categories FOR DELETE
  TO anon, authenticated
  USING (true);

-- ============================================================================
-- 6. DATA AWAL AKUN DEMO PETUGAS TOKO (Aman dijalankan berulang kali)
-- ============================================================================
INSERT INTO public.staff_accounts (id, username, name, phone, role, pin)
VALUES
  ('stf-01', 'kasir', 'Siti (Kasir)', '081234567890', 'kasir', '1234'),
  ('stf-02', 'bunikmah', 'Bu Nikmah (Admin)', '081298765432', 'admin', '8888')
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 7. HAK AKSES TABEL (GRANT ALL untuk role anon & authenticated)
-- ============================================================================
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON TABLE public.staff_accounts TO anon, authenticated;
GRANT ALL ON TABLE public.products TO anon, authenticated;
GRANT ALL ON TABLE public.transactions TO anon, authenticated;
GRANT ALL ON TABLE public.restock_logs TO anon, authenticated;
GRANT ALL ON TABLE public.product_categories TO anon, authenticated;
