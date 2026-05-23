-- =============================================
-- 足霸電商 Cloudflare D1 資料庫 Schema
-- =============================================

-- 後台帳號
CREATE TABLE IF NOT EXISTS admin_users (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  username    TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role        TEXT NOT NULL CHECK(role IN ('cto','pm','ops','warehouse')),
  display_name TEXT,
  is_active   INTEGER DEFAULT 1,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  last_login  DATETIME
);

-- 商品
CREATE TABLE IF NOT EXISTS products (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  name        TEXT NOT NULL,
  price       INTEGER NOT NULL CHECK(price > 0),
  category    TEXT DEFAULT 'general',
  sizes       TEXT DEFAULT '[]',    -- JSON array: ["36","37","38","39","40"]
  status      TEXT DEFAULT 'draft' CHECK(status IN ('draft','active','inactive')),
  yupoo_url   TEXT,
  sort_order  INTEGER DEFAULT 0,
  sales_count INTEGER DEFAULT 0,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 商品圖片
CREATE TABLE IF NOT EXISTS product_images (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  product_id  TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  r2_key      TEXT NOT NULL,
  original_url TEXT,               -- 原始 Yupoo 圖片 URL
  sort_order  INTEGER DEFAULT 0,
  is_cover    INTEGER DEFAULT 0,   -- 1 = 封面圖
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 客戶
CREATE TABLE IF NOT EXISTS customers (
  id               TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  phone            TEXT UNIQUE NOT NULL,
  name             TEXT,
  default_address  TEXT,
  order_count      INTEGER DEFAULT 0,
  no_pickup_count  INTEGER DEFAULT 0,
  is_blacklisted   INTEGER DEFAULT 0,
  blacklist_reason TEXT,
  blacklisted_by   TEXT,           -- admin_users.id
  blacklisted_at   DATETIME,
  created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 訂單
CREATE TABLE IF NOT EXISTS orders (
  id               TEXT PRIMARY KEY,   -- ZB-YYYYMMDD-XXXX
  customer_id      TEXT REFERENCES customers(id),
  receiver_name    TEXT NOT NULL,
  receiver_phone   TEXT NOT NULL,
  receiver_address TEXT NOT NULL,
  total_amount     INTEGER NOT NULL CHECK(total_amount > 0),
  status           TEXT DEFAULT 'pending' CHECK(status IN (
                     'pending','packing','shipping',
                     'completed','no_pickup','returned'
                   )),
  note             TEXT,
  idempotency_key  TEXT UNIQUE,        -- 防重複建單
  created_at       DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at       DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 訂單明細
CREATE TABLE IF NOT EXISTS order_items (
  id           TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  order_id     TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id   TEXT REFERENCES products(id),
  product_name TEXT NOT NULL,          -- 快照商品名稱（防改名影響歷史）
  size         TEXT,
  quantity     INTEGER NOT NULL CHECK(quantity > 0),
  unit_price   INTEGER NOT NULL CHECK(unit_price > 0),
  subtotal     INTEGER NOT NULL
);

-- 每日營收快照
CREATE TABLE IF NOT EXISTS daily_revenue (
  date           TEXT PRIMARY KEY,     -- YYYY-MM-DD
  total_orders   INTEGER DEFAULT 0,
  gross_amount   INTEGER DEFAULT 0,
  refund_amount  INTEGER DEFAULT 0,
  net_amount     INTEGER DEFAULT 0,    -- gross - refund
  updated_at     DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 首頁輪播
CREATE TABLE IF NOT EXISTS banners (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  r2_key      TEXT NOT NULL,
  link_url    TEXT,
  sort_order  INTEGER DEFAULT 0,
  is_active   INTEGER DEFAULT 1,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 系統設定（key-value）
CREATE TABLE IF NOT EXISTS settings (
  key         TEXT PRIMARY KEY,
  value       TEXT NOT NULL,
  is_secret   INTEGER DEFAULT 0,      -- 1 = 敏感值，顯示時遮蔽
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 操作審計日誌
CREATE TABLE IF NOT EXISTS audit_logs (
  id          TEXT PRIMARY KEY DEFAULT (lower(hex(randomblob(8)))),
  admin_id    TEXT REFERENCES admin_users(id),
  action      TEXT NOT NULL,          -- 'order.status_change', 'customer.blacklist', etc.
  target_type TEXT,                   -- 'order', 'customer', 'product'
  target_id   TEXT,
  detail      TEXT,                   -- JSON 描述變更內容
  ip          TEXT,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- =============================================
-- 索引
-- =============================================
CREATE INDEX IF NOT EXISTS idx_products_status ON products(status);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(receiver_phone);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_audit_target ON audit_logs(target_type, target_id);

-- =============================================
-- 預設後台帳號（密碼請上線前修改）
-- =============================================
INSERT OR IGNORE INTO admin_users (id, username, password_hash, role, display_name) VALUES
  ('admin-panda-001',  'panda',   'CHANGE_ME_BCRYPT_HASH', 'cto',       '熊貓'),
  ('admin-fox-001',    'fox',     'CHANGE_ME_BCRYPT_HASH', 'pm',        '狐狸'),
  ('admin-parrot-001', 'parrot',  'CHANGE_ME_BCRYPT_HASH', 'ops',       '鸚鵡'),
  ('admin-dog-001',    'dog',     'CHANGE_ME_BCRYPT_HASH', 'warehouse', '狗狗');

-- =============================================
-- 預設系統設定
-- =============================================
INSERT OR IGNORE INTO settings (key, value, is_secret) VALUES
  ('site_name',              '足霸',     0),
  ('line_channel_token',     '',          1),
  ('line_channel_secret',    '',          1),
  ('line_id',                '',          0),
  ('blacklist_threshold',    '3',         0),
  ('order_rate_limit',       '5',         0);
