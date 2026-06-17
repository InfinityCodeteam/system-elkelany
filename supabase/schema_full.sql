-- ============================================================
--  Curtain Store POS — Complete Database Schema
--  نظام نقطة بيع محل الستائر — سكيما كاملة من الصفر
--  شغّل هذا الملف كله دفعة واحدة في Supabase SQL Editor
-- ============================================================


-- =========================================================
-- 0. EXTENSIONS
-- =========================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- =========================================================
-- 1. TABLES  (مرتّبة حسب الـ dependencies)
-- =========================================================

-- ─── الأصناف ─────────────────────────────────────────────
CREATE TABLE categories (
  id         UUID        DEFAULT uuid_generate_v4() PRIMARY KEY,
  name       TEXT        NOT NULL UNIQUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ─── المنتجات ─────────────────────────────────────────────
CREATE TABLE products (
  id             UUID           DEFAULT uuid_generate_v4() PRIMARY KEY,
  name           TEXT           NOT NULL,
  category_id    UUID           REFERENCES categories(id) ON DELETE SET NULL,

  buy_price      NUMERIC(12, 2) NOT NULL DEFAULT 0,
  sell_price     NUMERIC(12, 2) NOT NULL DEFAULT 0,

  -- عشري لدعم الأمتار والكيلو
  stock_quantity NUMERIC(12, 3) NOT NULL DEFAULT 0,

  -- piece | meter | kg | custom
  unit_type      TEXT           NOT NULL DEFAULT 'piece'
                   CHECK (unit_type IN ('piece', 'meter', 'kg', 'custom')),
  unit_label     TEXT           DEFAULT NULL,   -- اسم الوحدة عند custom
  image_url      TEXT           DEFAULT NULL,   -- رابط صورة (GitHub raw)

  created_at     TIMESTAMPTZ    DEFAULT NOW(),
  updated_at     TIMESTAMPTZ    DEFAULT NOW()
);

-- ─── العملاء ──────────────────────────────────────────────
CREATE TABLE customers (
  id         UUID           DEFAULT uuid_generate_v4() PRIMARY KEY,
  name       TEXT           NOT NULL,
  phone      TEXT           DEFAULT '',
  notes      TEXT           DEFAULT '',
  -- موجب = مدين للمتجر | سالب = دائن (له فلوس عند المتجر)
  balance    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ    DEFAULT NOW()
);

-- ─── الفواتير ──────────────────────────────────────────────
CREATE TABLE sales (
  id               UUID           DEFAULT uuid_generate_v4() PRIMARY KEY,
  customer_id      UUID           REFERENCES customers(id) ON DELETE SET NULL,
  customer_name    TEXT           NOT NULL DEFAULT 'زبون عابر',

  total_price      NUMERIC(12, 2) NOT NULL DEFAULT 0,   -- إجمالي الفاتورة
  total_profit     NUMERIC(12, 2) NOT NULL DEFAULT 0,   -- إجمالي الربح
  previous_balance NUMERIC(12, 2) NOT NULL DEFAULT 0,   -- رصيد العميل قبل الفاتورة
  amount_paid      NUMERIC(12, 2) NOT NULL DEFAULT 0,   -- مدفوع في وقت البيع

  created_by       TEXT           NOT NULL,
  created_at       TIMESTAMPTZ    DEFAULT NOW()
);

-- ─── بنود الفاتورة ────────────────────────────────────────
CREATE TABLE sale_items (
  id         UUID           DEFAULT uuid_generate_v4() PRIMARY KEY,
  sale_id    UUID           NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  product_id UUID           REFERENCES products(id) ON DELETE SET NULL,

  quantity   NUMERIC(12, 3) NOT NULL DEFAULT 1,
  price      NUMERIC(12, 2) NOT NULL,
  profit     NUMERIC(12, 2) NOT NULL DEFAULT 0,

  created_at TIMESTAMPTZ    DEFAULT NOW()
);

-- ─── حركات المخزون ────────────────────────────────────────
CREATE TABLE stock_movements (
  id              UUID           DEFAULT uuid_generate_v4() PRIMARY KEY,
  product_id      UUID           REFERENCES products(id) ON DELETE SET NULL,

  type            TEXT           NOT NULL
                    CHECK (type IN ('SALE', 'STOCK_IN', 'STOCK_OUT')),

  quantity        NUMERIC(12, 3) NOT NULL,
  unit_price      NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_price     NUMERIC(12, 2) NOT NULL DEFAULT 0,

  created_by      TEXT           NOT NULL,
  note            TEXT           DEFAULT NULL,
  related_sale_id UUID           REFERENCES sales(id) ON DELETE SET NULL,

  created_at      TIMESTAMPTZ    DEFAULT NOW()
);

-- ─── معاملات العملاء ─────────────────────────────────────
-- هذا الجدول يأتي بعد sales لأنه يرجع إليه
CREATE TABLE customer_transactions (
  id              UUID           DEFAULT uuid_generate_v4() PRIMARY KEY,
  customer_id     UUID           NOT NULL REFERENCES customers(id) ON DELETE CASCADE,

  -- SALE | PAYMENT | CHARGE
  type            TEXT           NOT NULL
                    CHECK (type IN ('SALE', 'PAYMENT', 'CHARGE')),

  amount          NUMERIC(12, 2) NOT NULL,
  note            TEXT           DEFAULT '',
  created_by      TEXT           NOT NULL DEFAULT 'Admin',
  related_sale_id UUID           REFERENCES sales(id) ON DELETE SET NULL,

  created_at      TIMESTAMPTZ    DEFAULT NOW()
);


-- =========================================================
-- 2. INDEXES
-- =========================================================

CREATE INDEX idx_products_category   ON products             (category_id);
CREATE INDEX idx_products_unit       ON products             (unit_type);
CREATE INDEX idx_sales_customer      ON sales                (customer_id);
CREATE INDEX idx_sales_created_at    ON sales                (created_at DESC);
CREATE INDEX idx_sales_created_by    ON sales                (created_by);
CREATE INDEX idx_items_sale          ON sale_items           (sale_id);
CREATE INDEX idx_items_product       ON sale_items           (product_id);
CREATE INDEX idx_stock_product       ON stock_movements      (product_id);
CREATE INDEX idx_stock_type          ON stock_movements      (type);
CREATE INDEX idx_stock_created_at    ON stock_movements      (created_at DESC);
CREATE INDEX idx_ctrans_customer     ON customer_transactions (customer_id);
CREATE INDEX idx_ctrans_created_at   ON customer_transactions (created_at DESC);


-- =========================================================
-- 3. ROW LEVEL SECURITY
-- =========================================================

ALTER TABLE categories            ENABLE ROW LEVEL SECURITY;
ALTER TABLE products              ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers             ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items            ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements       ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_transactions ENABLE ROW LEVEL SECURITY;

-- categories: الكل يقرأ | الأدمن فقط يكتب
CREATE POLICY "cat_sel" ON categories FOR SELECT USING (true);
CREATE POLICY "cat_ins" ON categories FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "cat_upd" ON categories FOR UPDATE USING     (auth.role() = 'authenticated');
CREATE POLICY "cat_del" ON categories FOR DELETE USING     (auth.role() = 'authenticated');

-- products: الكل يقرأ | الأدمن فقط يكتب
CREATE POLICY "prd_sel" ON products FOR SELECT USING (true);
CREATE POLICY "prd_ins" ON products FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "prd_upd" ON products FOR UPDATE USING     (auth.role() = 'authenticated');
CREATE POLICY "prd_del" ON products FOR DELETE USING     (auth.role() = 'authenticated');

-- customers: الكل يقرأ | الأدمن فقط يكتب
CREATE POLICY "cus_sel" ON customers FOR SELECT USING (true);
CREATE POLICY "cus_ins" ON customers FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "cus_upd" ON customers FOR UPDATE USING     (auth.role() = 'authenticated');
CREATE POLICY "cus_del" ON customers FOR DELETE USING     (auth.role() = 'authenticated');

-- sales: الكل يقرأ ويدرج | الأدمن فقط يحذف
CREATE POLICY "sal_sel" ON sales FOR SELECT USING (true);
CREATE POLICY "sal_ins" ON sales FOR INSERT WITH CHECK (true);
CREATE POLICY "sal_del" ON sales FOR DELETE USING (auth.role() = 'authenticated');

-- sale_items: الكل يقرأ ويدرج
CREATE POLICY "itm_sel" ON sale_items FOR SELECT USING (true);
CREATE POLICY "itm_ins" ON sale_items FOR INSERT WITH CHECK (true);

-- stock_movements: الكل يقرأ ويدرج
CREATE POLICY "stk_sel" ON stock_movements FOR SELECT USING (true);
CREATE POLICY "stk_ins" ON stock_movements FOR INSERT WITH CHECK (true);

-- customer_transactions: الكل يقرأ ويدرج (الكاشير يسجّل دفعات عبر RPC)
CREATE POLICY "ctx_sel" ON customer_transactions FOR SELECT USING (true);
CREATE POLICY "ctx_ins" ON customer_transactions FOR INSERT WITH CHECK (true);


-- =========================================================
-- 4. RPC FUNCTIONS  (SECURITY DEFINER = تتجاوز RLS)
-- =========================================================

-- حذف النسخ القديمة من الدوال (بكل signatures المحتملة)
DROP FUNCTION IF EXISTS create_sale(text, numeric, numeric, text, jsonb);
DROP FUNCTION IF EXISTS create_sale(text, numeric, numeric, text, jsonb, uuid);
DROP FUNCTION IF EXISTS create_sale(text, numeric, numeric, text, jsonb, uuid, numeric);
DROP FUNCTION IF EXISTS create_stock_in(uuid, integer, numeric, text, text);
DROP FUNCTION IF EXISTS create_stock_in(uuid, numeric, numeric, text, text);
DROP FUNCTION IF EXISTS create_stock_out(uuid, integer, numeric, text, text);
DROP FUNCTION IF EXISTS create_stock_out(uuid, numeric, numeric, text, text);
DROP FUNCTION IF EXISTS record_customer_payment(uuid, numeric, text, text);
DROP FUNCTION IF EXISTS record_customer_charge(uuid, numeric, text, text);

-- ─────────────────────────────────────────────────────────
-- create_sale: فاتورة + مخزون + رصيد عميل في عملية واحدة
-- ─────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION create_sale(
  p_customer_name TEXT,
  p_total_price   NUMERIC,
  p_total_profit  NUMERIC,
  p_created_by    TEXT,
  p_items         JSONB,
  p_customer_id   UUID    DEFAULT NULL,
  p_amount_paid   NUMERIC DEFAULT 0
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_sale_id      UUID;
  v_item         JSONB;
  v_prev_balance NUMERIC := 0;
  v_paid         NUMERIC;
BEGIN
  v_paid := COALESCE(p_amount_paid, 0);

  -- رصيد العميل قبل الفاتورة
  IF p_customer_id IS NOT NULL THEN
    SELECT COALESCE(balance, 0) INTO v_prev_balance
      FROM customers WHERE id = p_customer_id;
  END IF;

  -- إنشاء الفاتورة
  INSERT INTO sales (
    customer_name, customer_id,
    total_price, total_profit,
    previous_balance, amount_paid,
    created_by
  ) VALUES (
    p_customer_name, p_customer_id,
    p_total_price, p_total_profit,
    v_prev_balance, v_paid,
    p_created_by
  )
  RETURNING id INTO v_sale_id;

  -- بنود الفاتورة + تحديث المخزون + تسجيل الحركة
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items) LOOP

    INSERT INTO sale_items (sale_id, product_id, quantity, price, profit)
    VALUES (
      v_sale_id,
      (v_item->>'product_id')::UUID,
      (v_item->>'quantity')::NUMERIC,
      (v_item->>'price')::NUMERIC,
      (v_item->>'profit')::NUMERIC
    );

    UPDATE products
       SET stock_quantity = stock_quantity - (v_item->>'quantity')::NUMERIC,
           updated_at     = NOW()
     WHERE id = (v_item->>'product_id')::UUID;

    INSERT INTO stock_movements (
      product_id, type,
      quantity, unit_price, total_price,
      created_by, related_sale_id, note
    ) VALUES (
      (v_item->>'product_id')::UUID, 'SALE',
      (v_item->>'quantity')::NUMERIC,
      (v_item->>'price')::NUMERIC,
      (v_item->>'total')::NUMERIC,
      p_created_by, v_sale_id, 'فاتورة مبيعات'
    );

  END LOOP;

  -- تحديث رصيد العميل
  IF p_customer_id IS NOT NULL THEN

    UPDATE customers
       SET balance = balance + p_total_price - v_paid
     WHERE id = p_customer_id;

    INSERT INTO customer_transactions (
      customer_id, type, amount, note, created_by, related_sale_id
    ) VALUES (
      p_customer_id, 'SALE', p_total_price,
      'فاتورة #' || v_sale_id::TEXT,
      p_created_by, v_sale_id
    );

    IF v_paid > 0 THEN
      INSERT INTO customer_transactions (
        customer_id, type, amount, note, created_by, related_sale_id
      ) VALUES (
        p_customer_id, 'PAYMENT', v_paid,
        'دفعة عند الفاتورة',
        p_created_by, v_sale_id
      );
    END IF;

  END IF;

  RETURN v_sale_id;
END;
$$;

-- ─────────────────────────────────────────────────────────
-- create_stock_in: إضافة كمية للمخزون
-- ─────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION create_stock_in(
  p_product_id UUID,
  p_quantity   NUMERIC,
  p_unit_price NUMERIC,
  p_created_by TEXT,
  p_note       TEXT
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_id UUID;
BEGIN
  IF p_quantity <= 0 THEN
    RAISE EXCEPTION 'الكمية يجب أن تكون أكبر من صفر';
  END IF;

  UPDATE products
     SET stock_quantity = stock_quantity + p_quantity,
         updated_at     = NOW()
   WHERE id = p_product_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'المنتج غير موجود';
  END IF;

  INSERT INTO stock_movements (
    product_id, type,
    quantity, unit_price, total_price,
    created_by, note
  ) VALUES (
    p_product_id, 'STOCK_IN',
    p_quantity, p_unit_price, p_unit_price * p_quantity,
    p_created_by, p_note
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- ─────────────────────────────────────────────────────────
-- create_stock_out: خصم كمية من المخزون
-- ─────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION create_stock_out(
  p_product_id UUID,
  p_quantity   NUMERIC,
  p_unit_price NUMERIC,
  p_created_by TEXT,
  p_note       TEXT
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_id          UUID;
  v_current_qty NUMERIC;
BEGIN
  IF p_quantity <= 0 THEN
    RAISE EXCEPTION 'الكمية يجب أن تكون أكبر من صفر';
  END IF;

  SELECT stock_quantity INTO v_current_qty
    FROM products WHERE id = p_product_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'المنتج غير موجود';
  END IF;

  IF v_current_qty < p_quantity THEN
    RAISE EXCEPTION 'المخزون غير كافٍ — المتاح: %', v_current_qty;
  END IF;

  UPDATE products
     SET stock_quantity = stock_quantity - p_quantity,
         updated_at     = NOW()
   WHERE id = p_product_id;

  INSERT INTO stock_movements (
    product_id, type,
    quantity, unit_price, total_price,
    created_by, note
  ) VALUES (
    p_product_id, 'STOCK_OUT',
    p_quantity, p_unit_price, p_unit_price * p_quantity,
    p_created_by, p_note
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- ─────────────────────────────────────────────────────────
-- record_customer_payment: دفعة من العميل (تُخفّض المديونية)
-- ─────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION record_customer_payment(
  p_customer_id UUID,
  p_amount      NUMERIC,
  p_note        TEXT,
  p_created_by  TEXT
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_id UUID;
BEGIN
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'المبلغ يجب أن يكون أكبر من صفر';
  END IF;

  UPDATE customers SET balance = balance - p_amount WHERE id = p_customer_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'العميل غير موجود';
  END IF;

  INSERT INTO customer_transactions (
    customer_id, type, amount, note, created_by
  ) VALUES (
    p_customer_id, 'PAYMENT', p_amount, p_note, p_created_by
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- ─────────────────────────────────────────────────────────
-- record_customer_charge: إضافة مديونية يدوية
-- ─────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION record_customer_charge(
  p_customer_id UUID,
  p_amount      NUMERIC,
  p_note        TEXT,
  p_created_by  TEXT
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER
AS $$
DECLARE
  v_id UUID;
BEGIN
  IF p_amount <= 0 THEN
    RAISE EXCEPTION 'المبلغ يجب أن يكون أكبر من صفر';
  END IF;

  UPDATE customers SET balance = balance + p_amount WHERE id = p_customer_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'العميل غير موجود';
  END IF;

  INSERT INTO customer_transactions (
    customer_id, type, amount, note, created_by
  ) VALUES (
    p_customer_id, 'CHARGE', p_amount, p_note, p_created_by
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;


-- =========================================================
-- 5. PERMISSIONS
-- =========================================================

GRANT EXECUTE ON FUNCTION create_sale             TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_stock_in         TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_stock_out        TO anon, authenticated;
GRANT EXECUTE ON FUNCTION record_customer_payment TO anon, authenticated;
GRANT EXECUTE ON FUNCTION record_customer_charge  TO anon, authenticated;


-- =========================================================
-- 6. SAMPLE DATA  (احذف هذا القسم في الإنتاج)
-- =========================================================

INSERT INTO categories (name) VALUES
  ('ستائر شيفون'),
  ('ستائر بلاك اوت'),
  ('ستائر مخمل'),
  ('ستائر كتان'),
  ('رول بلايند'),
  ('إكسسوارات')
ON CONFLICT (name) DO NOTHING;

WITH cat AS (SELECT id, name FROM categories)
INSERT INTO products (name, category_id, buy_price, sell_price, stock_quantity, unit_type)
SELECT p.pname, cat.id, p.buy, p.sell, p.qty, p.unit
FROM (VALUES
  ('شيفون أبيض 150 سم',      'ستائر شيفون',    80,  150, 40,  'piece'),
  ('بلاك اوت رمادي 150 سم',  'ستائر بلاك اوت', 120, 220, 25,  'piece'),
  ('مخمل بوردو 150 سم',      'ستائر مخمل',     200, 380, 15,  'piece'),
  ('كتان بيج 150 سم',        'ستائر كتان',     110, 210, 35,  'piece'),
  ('رول بلايند أبيض',        'رول بلايند',     160, 300, 20,  'piece'),
  ('قضيب ستارة 2 متر',       'إكسسوارات',       45,  90, 50,  'piece'),
  ('حلقات ستارة 10 قطعة',   'إكسسوارات',        15,  35, 80,  'piece'),
  ('قماش شيفون بالمتر',      'ستائر شيفون',     25,  55, 200, 'meter'),
  ('قماش بلاك اوت بالمتر',  'ستائر بلاك اوت',  40,  85, 150, 'meter'),
  ('قضبان ألومنيوم بالمتر',  'إكسسوارات',       18,  40, 100, 'meter')
) AS p(pname, cat_name, buy, sell, qty, unit)
JOIN cat ON cat.name = p.cat_name
ON CONFLICT DO NOTHING;

INSERT INTO customers (name, phone, notes) VALUES
  ('محمد أحمد',    '01012345678', 'عميل منتظم'),
  ('سارة محمود',   '01198765432', ''),
  ('خالد إبراهيم', '01234567890', 'يفضّل المخمل')
ON CONFLICT DO NOTHING;


-- =========================================================
-- ✅ انتهى — قاعدة البيانات جاهزة
-- =========================================================
