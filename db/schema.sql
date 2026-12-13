-- CIRCLOSET 2.0 — PostgreSQL Relational Database Schema
-- Hyperlocal Clothing Sharing & Rental Platform (Chennai Pilot)

CREATE TABLE IF NOT EXISTS localities (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) UNIQUE NOT NULL,
  lat DOUBLE PRECISION NOT NULL,
  lng DOUBLE PRECISION NOT NULL,
  meetup_point VARCHAR(200) NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(160) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'Both' CHECK (role IN ('Renter','Lender','Both','Admin')),
  area VARCHAR(80) NOT NULL DEFAULT 'Velachery',
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  suspended BOOLEAN NOT NULL DEFAULT FALSE,
  plus_member BOOLEAN NOT NULL DEFAULT FALSE,
  on_time_rate INTEGER NOT NULL DEFAULT 100,
  notif_prefs JSONB NOT NULL DEFAULT '{"inApp":true,"email":false,"sms":false}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS profiles (
  user_id VARCHAR(64) PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  preferred_size VARCHAR(10) DEFAULT 'M',
  chest_cm INTEGER,
  waist_cm INTEGER,
  hip_cm INTEGER,
  height_cm INTEGER,
  pickup_pref VARCHAR(20) DEFAULT 'pickup',
  service_areas JSONB NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS sessions (
  token VARCHAR(128) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  csrf_token VARCHAR(128) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) UNIQUE NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS clothing_listings (
  id SERIAL PRIMARY KEY,
  owner_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(120) NOT NULL,
  category VARCHAR(80) NOT NULL,
  size VARCHAR(16) NOT NULL,
  brand VARCHAR(80) NOT NULL DEFAULT '—',
  color_hex VARCHAR(16) NOT NULL DEFAULT '#234d36',
  occasions JSONB NOT NULL DEFAULT '[]',
  style VARCHAR(40) NOT NULL DEFAULT 'Modern',
  condition VARCHAR(40) NOT NULL DEFAULT 'Excellent',
  clean_days_ago INTEGER NOT NULL DEFAULT 0,
  price_per_day INTEGER NOT NULL CHECK (price_per_day >= 50),
  deposit_amount INTEGER NOT NULL DEFAULT 0,
  mrp INTEGER NOT NULL DEFAULT 0,
  area VARCHAR(80) NOT NULL,
  service_areas JSONB NOT NULL DEFAULT '[]',
  gender VARCHAR(4) NOT NULL DEFAULT 'U',
  description TEXT NOT NULL DEFAULT '',
  measurements JSONB NOT NULL DEFAULT '{}',
  images JSONB NOT NULL DEFAULT '[]',
  blocked_ranges JSONB NOT NULL DEFAULT '[]',
  rating NUMERIC(3,2) NOT NULL DEFAULT 4.80,
  rental_count INTEGER NOT NULL DEFAULT 0,
  is_live BOOLEAN NOT NULL DEFAULT TRUE,
  is_paused BOOLEAN NOT NULL DEFAULT FALSE,
  is_approved BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_listings_area_cat ON clothing_listings(area, category, is_live, is_paused);
CREATE INDEX IF NOT EXISTS idx_listings_owner ON clothing_listings(owner_id);

CREATE TABLE IF NOT EXISTS bookings (
  id VARCHAR(40) PRIMARY KEY,
  item_id INTEGER NOT NULL REFERENCES clothing_listings(id),
  renter_id VARCHAR(64) NOT NULL REFERENCES users(id),
  lender_id VARCHAR(64) NOT NULL REFERENCES users(id),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  days INTEGER NOT NULL,
  rent_amount INTEGER NOT NULL,
  platform_fee INTEGER NOT NULL,
  delivery_fee INTEGER NOT NULL DEFAULT 0,
  deposit_amount INTEGER NOT NULL,
  total_amount INTEGER NOT NULL,
  fulfillment VARCHAR(20) NOT NULL DEFAULT 'pickup',
  pickup_slot VARCHAR(60) DEFAULT '10:00 AM - 12:00 PM',
  status VARCHAR(30) NOT NULL DEFAULT 'Requested',
  lender_handover_ok BOOLEAN NOT NULL DEFAULT FALSE,
  renter_receipt_ok BOOLEAN NOT NULL DEFAULT FALSE,
  renter_return_ok BOOLEAN NOT NULL DEFAULT FALSE,
  lender_return_ok BOOLEAN NOT NULL DEFAULT FALSE,
  late_fee INTEGER NOT NULL DEFAULT 0,
  cancellation_fee INTEGER NOT NULL DEFAULT 0,
  idempotency_key VARCHAR(128) UNIQUE,
  expires_at TIMESTAMPTZ,
  reviewed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bookings_item_dates ON bookings(item_id, start_date, end_date, status);
CREATE INDEX IF NOT EXISTS idx_bookings_renter ON bookings(renter_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_lender ON bookings(lender_id, status);

CREATE TABLE IF NOT EXISTS payments (
  id VARCHAR(64) PRIMARY KEY,
  booking_id VARCHAR(40) NOT NULL REFERENCES bookings(id),
  user_id VARCHAR(64) NOT NULL REFERENCES users(id),
  provider VARCHAR(40) NOT NULL DEFAULT 'demo',
  method VARCHAR(40) NOT NULL DEFAULT 'UPI',
  rental_amount INTEGER NOT NULL,
  deposit_amount INTEGER NOT NULL,
  platform_fee INTEGER NOT NULL,
  total_amount INTEGER NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Pending',
  idempotency_key VARCHAR(128) UNIQUE,
  gateway_ref VARCHAR(120),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS refunds (
  id VARCHAR(64) PRIMARY KEY,
  booking_id VARCHAR(40) NOT NULL REFERENCES bookings(id),
  payment_id VARCHAR(64) REFERENCES payments(id),
  user_id VARCHAR(64) NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL,
  reason VARCHAR(160) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Processed (Demo)',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payouts (
  id VARCHAR(64) PRIMARY KEY,
  booking_id VARCHAR(40) NOT NULL REFERENCES bookings(id),
  lender_id VARCHAR(64) NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS wishlist (
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  item_id INTEGER NOT NULL REFERENCES clothing_listings(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, item_id)
);

CREATE TABLE IF NOT EXISTS collections (
  id VARCHAR(64) PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(80) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS collection_items (
  collection_id VARCHAR(64) NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
  item_id INTEGER NOT NULL REFERENCES clothing_listings(id) ON DELETE CASCADE,
  PRIMARY KEY (collection_id, item_id)
);

CREATE TABLE IF NOT EXISTS threads (
  id VARCHAR(64) PRIMARY KEY,
  item_id INTEGER REFERENCES clothing_listings(id) ON DELETE SET NULL,
  booking_id VARCHAR(40) REFERENCES bookings(id) ON DELETE SET NULL,
  title VARCHAR(160) NOT NULL,
  user_a VARCHAR(64) NOT NULL REFERENCES users(id),
  user_b VARCHAR(64) NOT NULL REFERENCES users(id),
  unread_a INTEGER NOT NULL DEFAULT 0,
  unread_b INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  thread_id VARCHAR(64) NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
  sender_id VARCHAR(64) NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id VARCHAR(64) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type VARCHAR(40) NOT NULL DEFAULT 'info',
  message TEXT NOT NULL,
  link_route VARCHAR(40),
  link_param VARCHAR(64),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifs_user ON notifications(user_id, is_read);

CREATE TABLE IF NOT EXISTS reviews (
  id SERIAL PRIMARY KEY,
  booking_id VARCHAR(40) UNIQUE NOT NULL REFERENCES bookings(id),
  item_id INTEGER NOT NULL REFERENCES clothing_listings(id),
  reviewer_id VARCHAR(64) NOT NULL REFERENCES users(id),
  lender_id VARCHAR(64) NOT NULL REFERENCES users(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  reply TEXT DEFAULT '',
  reported BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reports (
  id SERIAL PRIMARY KEY,
  reporter_id VARCHAR(64) REFERENCES users(id),
  type VARCHAR(60) NOT NULL,
  target_ref VARCHAR(80) NOT NULL,
  item_title VARCHAR(160) NOT NULL,
  note TEXT NOT NULL,
  claim_amount INTEGER NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'Open',
  resolution_note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS system_settings (
  key VARCHAR(80) PRIMARY KEY,
  value JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  actor_id VARCHAR(64),
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_id VARCHAR(80),
  details JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
