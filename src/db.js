// CIRCLOSET 2.0 — Shared SQLite Database Layer (PostgreSQL-compatible schema)
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { hashPassword } = require('./security');

const pad = n => String(n).padStart(2, '0');
const iso = (o = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + o);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const AREAS_SEED = [
  ['Velachery', 12.976, 80.221, 'Velachery MRTS Station, Gate 1'],
  ['Tambaram', 12.925, 80.127, 'Tambaram Railway Station, East Entrance'],
  ['Anna Nagar', 13.085, 80.210, 'Anna Nagar Tower Metro, Gate 2'],
  ['T. Nagar', 13.041, 80.234, 'Panagal Park Main Gate'],
  ['Adyar', 13.006, 80.257, 'Adyar Gate Junction, Main Road'],
  ['Chromepet', 12.951, 80.146, 'Chromepet Bus Terminus, GST Road'],
  ['Pallavaram', 12.967, 80.149, 'Pallavaram Flyover Metro Point'],
  ['Guindy', 13.007, 80.221, 'Guindy Metro Station, Gate 1'],
  ['Porur', 13.038, 80.157, 'Porur Junction, Near Bus Stop'],
  ['OMR', 12.912, 80.227, 'OMR Thoraipakkam Toll Plaza Meetup']
];

const CATS_SEED = [
  'Shirts', 'T-shirts', 'Trousers', 'Dresses', 'Sarees',
  'Kurtis', 'Jackets', 'Ethnic Wear', 'Party Wear', 'Wedding Wear', 'Accessories'
];

const OWNERS_SEED = [
  { id: 'u1', n: 'Meera S.', area: 'Velachery', v: 1, ret: 98 },
  { id: 'u2', n: 'Arjun K.', area: 'Guindy', v: 1, ret: 96 },
  { id: 'u3', n: 'Divya R.', area: 'Anna Nagar', v: 1, ret: 100 },
  { id: 'u4', n: 'Karthik V.', area: 'T. Nagar', v: 1, ret: 94 },
  { id: 'u5', n: 'Lakshmi N.', area: 'Adyar', v: 1, ret: 99 },
  { id: 'u6', n: 'Rahul M.', area: 'Tambaram', v: 0, ret: 91 },
  { id: 'u7', n: 'Sneha P.', area: 'Porur', v: 1, ret: 97 },
  { id: 'u8', n: 'Vignesh T.', area: 'OMR', v: 1, ret: 95 },
  { id: 'u9', n: 'Anitha B.', area: 'Chromepet', v: 1, ret: 100 },
  { id: 'u10', n: 'Farhan A.', area: 'Pallavaram', v: 1, ret: 93 }
];

const OCC_MAP = {
  W: 'Wedding', I: 'Interview', P: 'Party', C: 'College Event',
  F: 'Festival', S: 'Photoshoot', O: 'Formal Event', D: 'Casual'
};

const SEED_ITEMS = [
  ['Emerald Green Anarkali', 'Wedding Wear', 'M', 'Biba', '#1f7a5a', 'WFCO', 'Elegant', 'Excellent', 2, 650, 1500, 'Velachery', 4.8, 42, 0, 'F', 3200, [[14, 16]], 'Floor-length embroidered Anarkali with matching dupatta. Ideal for sangeet and weddings.'],
  ['Tailored Black Blazer', 'Jackets', 'L', 'Zara', '#1c1c1c', 'IOSP', 'Formal', 'Excellent', 3, 450, 1500, 'Guindy', 4.7, 31, 1, 'U', 4500, [], 'Structured single-breasted black blazer with satin lapel lining.'],
  ['Designer Bridal Lehenga', 'Wedding Wear', 'S', 'Libas', '#b03a48', 'WF', 'Traditional', 'Like New', 1, 900, 3000, 'Anna Nagar', 4.9, 57, 2, 'F', 12000, [[1, 3]], 'Crimson & gold zari work lehenga set with net dupatta and stitched blouse.'],
  ['Cream Silk Sherwani', 'Ethnic Wear', 'XL', 'Manyavar', '#e5d8b8', 'WF', 'Traditional', 'Excellent', 4, 750, 2500, 'T. Nagar', 4.6, 24, 3, 'M', 8500, [], 'Classic ivory-cream raw silk sherwani with antique buttons and churidar.'],
  ['Royal Blue Kanjivaram Saree', 'Sarees', 'Free', 'Nalli', '#1f3d7a', 'WFC', 'Traditional', 'Excellent', 5, 550, 2000, 'Adyar', 4.9, 63, 4, 'F', 7500, [], 'Pure mulberry silk Kanjivaram saree with temple border.'],
  ['Pastel Pink Georgette Saree', 'Sarees', 'Free', 'Sangria', '#e8b4bc', 'CPF', 'Elegant', 'Good', 6, 350, 1200, 'Porur', 4.5, 19, 6, 'F', 2400, [], 'Lightweight pastel georgette saree with subtle sequin border.'],
  ['Navy Slim-Fit Suit', 'Party Wear', 'M', 'Raymond', '#1b2a49', 'IOW', 'Formal', 'Like New', 2, 800, 3000, 'Anna Nagar', 4.8, 28, 7, 'M', 9500, [], 'Two-piece navy wool-blend suit with tailored trousers.'],
  ['Mustard Cotton Silk Kurti', 'Kurtis', 'L', 'Fabindia', '#d9a520', 'FCD', 'Traditional', 'Excellent', 3, 300, 1000, 'Tambaram', 4.6, 22, 5, 'F', 2800, [], 'Breathable handloom cotton-silk kurti with block print detailing.'],
  ['Wine Velvet Evening Gown', 'Party Wear', 'M', 'Mango', '#6b1f3a', 'PSW', 'Elegant', 'Excellent', 4, 850, 2500, 'T. Nagar', 4.7, 26, 2, 'F', 7000, [[6, 8]], 'Rich wine velvet floor-length gown for cocktail nights and receptions.'],
  ['Sage Green Cocktail Dress', 'Dresses', 'S', 'AND', '#7d9b76', 'PSC', 'Modern', 'Like New', 1, 500, 1500, 'Adyar', 4.8, 35, 8, 'F', 3600, [], 'Pleated midi cocktail dress in sage green.'],
  ['Ivory Kurta with Nehru Jacket', 'Kurtis', 'M', 'Manyavar', '#efe6d5', 'WFC', 'Elegant', 'Excellent', 3, 500, 1800, 'Velachery', 4.5, 18, 3, 'M', 4500, [], 'Crisp ivory kurta paired with a textured woven Nehru jacket.'],
  ['Oxford Crisp White Shirt', 'Shirts', 'M', 'Marks & Spencer', '#f5f5f2', 'IOD', 'Formal', 'Like New', 2, 220, 700, 'OMR', 4.7, 29, 7, 'M', 2600, [], '100% Egyptian cotton formal white shirt, freshly steamed.'],
  ['Linen Olive Casual Shirt', 'Shirts', 'L', 'Linen Club', '#5e6b4c', 'DCD', 'Modern', 'Excellent', 2, 240, 800, 'Chromepet', 4.6, 16, 8, 'M', 2400, [], 'Breezy Chennai-friendly pure linen shirt in olive green.'],
  ['Oversized Vintage Graphic Tee', 'T-shirts', 'L', 'H&M', '#2d3138', 'DCP', 'Modern', 'Good', 1, 150, 500, 'Velachery', 4.5, 14, 0, 'U', 1499, [], 'Heavyweight cotton streetwear tee for campus fests.'],
  ['Sage Relaxed Polo T-shirt', 'T-shirts', 'M', 'Uniqlo', '#6d8270', 'DC', 'Modern', 'Like New', 2, 180, 600, 'Pallavaram', 4.7, 19, 9, 'M', 1990, [], 'Airism breathable knit polo for smart-casual meetups.'],
  ['Pleated Charcoal Trousers', 'Trousers', 'M', 'Zara', '#36393f', 'IOD', 'Formal', 'Excellent', 2, 280, 900, 'Guindy', 4.8, 25, 1, 'U', 3200, [], 'High-rise pleated tailored trousers that pair effortlessly with shirts or blazers.'],
  ['Beige Linen Chino Trousers', 'Trousers', 'L', 'Massimo Dutti', '#c9bc9c', 'DOC', 'Modern', 'Like New', 3, 300, 1000, 'Adyar', 4.7, 17, 4, 'M', 4200, [], 'Tailored summer-weight linen chinos in warm sand beige.'],
  ['Denim Trucker Jacket', 'Jackets', 'M', 'Levi\'s', '#3c5a78', 'DCP', 'Modern', 'Excellent', 4, 350, 1100, 'OMR', 4.8, 27, 7, 'U', 4500, [], 'Classic medium-wash denim jacket for evening outings.'],
  ['Lavender Chiffon Midi Dress', 'Dresses', 'XS', 'Only', '#b9a6d6', 'PSC', 'Modern', 'Excellent', 3, 400, 1200, 'T. Nagar', 4.5, 14, 2, 'F', 2900, [], 'Flowy lavender chiffon wrap dress with flutter sleeves.'],
  ['Polki Necklace & Jhumka Set', 'Accessories', 'Free', 'Voylla', '#c9a24a', 'WFS', 'Traditional', 'Excellent', 2, 250, 1500, 'Velachery', 4.8, 39, 0, 'F', 3500, [], 'Handcrafted kundan-polki choker with matching jhumkas.'],
  ['Gold Zari Kanchipuram Saree', 'Sarees', 'Free', 'Pothys', '#c9a24a', 'WF', 'Traditional', 'Excellent', 4, 700, 2500, 'Tambaram', 4.9, 48, 8, 'F', 12500, [], 'Heirloom-grade gold zari border Kanchipuram silk saree.'],
  ['Teal Sharara Festive Set', 'Ethnic Wear', 'L', 'W for Woman', '#1b6f7a', 'WPF', 'Elegant', 'Good', 5, 600, 1800, 'Guindy', 4.6, 17, 6, 'F', 4200, [], 'Embroidered short kurti with flared sharara pants.']
];

const DEFAULT_CFG = {
  w: { Occasion: 25, Size: 20, Budget: 20, Availability: 15, Style: 10, Distance: 10 },
  kg: 0.6,
  water: 2000,
  fee: 10,
  feePlus: 6,
  del: 80,
  cleaningBufferDays: 1,
  cancellationWindowHours: 24,
  lateCancellationFeePct: 20,
  lateReturnFeePerDayPct: 100,
  bookingExpiryMinutes: 30,
  notifChannels: { inApp: true, email: false, sms: false }
};

function createDb(customPath = null) {
  const dbPath = customPath || process.env.CIRCLOSET_DB_PATH || path.join(__dirname, '..', 'data', 'circloset.db');
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  if (dbPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS localities (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      meetup_point TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'Both',
      area TEXT NOT NULL DEFAULT 'Velachery',
      verified INTEGER NOT NULL DEFAULT 0,
      suspended INTEGER NOT NULL DEFAULT 0,
      plus_member INTEGER NOT NULL DEFAULT 0,
      on_time_rate INTEGER NOT NULL DEFAULT 100,
      notif_prefs TEXT NOT NULL DEFAULT '{"inApp":true,"email":false,"sms":false}',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS profiles (
      user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      preferred_size TEXT DEFAULT 'M',
      chest_cm INTEGER DEFAULT 92,
      waist_cm INTEGER DEFAULT 76,
      hip_cm INTEGER DEFAULT 98,
      height_cm INTEGER DEFAULT 164
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      csrf_token TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL
    );
    CREATE TABLE IF NOT EXISTS clothing_listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      size TEXT NOT NULL,
      brand TEXT NOT NULL DEFAULT '—',
      color_hex TEXT NOT NULL DEFAULT '#234d36',
      occasions TEXT NOT NULL DEFAULT '[]',
      style TEXT NOT NULL DEFAULT 'Modern',
      condition TEXT NOT NULL DEFAULT 'Excellent',
      clean_days_ago INTEGER NOT NULL DEFAULT 0,
      price_per_day INTEGER NOT NULL,
      deposit_amount INTEGER NOT NULL DEFAULT 0,
      mrp INTEGER NOT NULL DEFAULT 0,
      area TEXT NOT NULL,
      service_areas TEXT NOT NULL DEFAULT '[]',
      gender TEXT NOT NULL DEFAULT 'U',
      description TEXT NOT NULL DEFAULT '',
      measurements TEXT NOT NULL DEFAULT '{}',
      images TEXT NOT NULL DEFAULT '[]',
      blocked_ranges TEXT NOT NULL DEFAULT '[]',
      rating REAL NOT NULL DEFAULT 4.8,
      rental_count INTEGER NOT NULL DEFAULT 0,
      is_live INTEGER NOT NULL DEFAULT 1,
      is_paused INTEGER NOT NULL DEFAULT 0,
      is_approved INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_listings_live ON clothing_listings(is_live, is_paused, category, area);
    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      item_id INTEGER NOT NULL REFERENCES clothing_listings(id),
      renter_id TEXT NOT NULL REFERENCES users(id),
      lender_id TEXT NOT NULL REFERENCES users(id),
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      days INTEGER NOT NULL,
      rent_amount INTEGER NOT NULL,
      platform_fee INTEGER NOT NULL,
      delivery_fee INTEGER NOT NULL DEFAULT 0,
      deposit_amount INTEGER NOT NULL,
      total_amount INTEGER NOT NULL,
      fulfillment TEXT NOT NULL DEFAULT 'pickup',
      pickup_slot TEXT DEFAULT '10:00 AM - 12:00 PM',
      status TEXT NOT NULL DEFAULT 'Requested',
      lender_handover_ok INTEGER NOT NULL DEFAULT 0,
      renter_receipt_ok INTEGER NOT NULL DEFAULT 0,
      renter_return_ok INTEGER NOT NULL DEFAULT 0,
      lender_return_ok INTEGER NOT NULL DEFAULT 0,
      late_fee INTEGER NOT NULL DEFAULT 0,
      cancellation_fee INTEGER NOT NULL DEFAULT 0,
      idempotency_key TEXT UNIQUE,
      expires_at INTEGER,
      reviewed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_bookings_item ON bookings(item_id, start_date, end_date, status);
    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL REFERENCES bookings(id),
      user_id TEXT NOT NULL REFERENCES users(id),
      provider TEXT NOT NULL DEFAULT 'demo',
      method TEXT NOT NULL DEFAULT 'UPI',
      rental_amount INTEGER NOT NULL,
      deposit_amount INTEGER NOT NULL,
      platform_fee INTEGER NOT NULL,
      total_amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending',
      idempotency_key TEXT UNIQUE,
      gateway_ref TEXT,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS refunds (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL REFERENCES bookings(id),
      payment_id TEXT,
      user_id TEXT NOT NULL REFERENCES users(id),
      amount INTEGER NOT NULL,
      reason TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'Processed (Demo)',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS payouts (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL REFERENCES bookings(id),
      lender_id TEXT NOT NULL REFERENCES users(id),
      amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'Pending',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS wishlist (
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      item_id INTEGER NOT NULL REFERENCES clothing_listings(id) ON DELETE CASCADE,
      PRIMARY KEY (user_id, item_id)
    );
    CREATE TABLE IF NOT EXISTS collections (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS collection_items (
      collection_id TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
      item_id INTEGER NOT NULL REFERENCES clothing_listings(id) ON DELETE CASCADE,
      PRIMARY KEY (collection_id, item_id)
    );
    CREATE TABLE IF NOT EXISTS threads (
      id TEXT PRIMARY KEY,
      item_id INTEGER,
      booking_id TEXT,
      title TEXT NOT NULL,
      user_a TEXT NOT NULL REFERENCES users(id),
      user_b TEXT NOT NULL REFERENCES users(id),
      unread_a INTEGER NOT NULL DEFAULT 0,
      unread_b INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      thread_id TEXT NOT NULL REFERENCES threads(id) ON DELETE CASCADE,
      sender_id TEXT NOT NULL REFERENCES users(id),
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL DEFAULT 'info',
      message TEXT NOT NULL,
      link_route TEXT,
      link_param TEXT,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      booking_id TEXT UNIQUE NOT NULL REFERENCES bookings(id),
      item_id INTEGER NOT NULL REFERENCES clothing_listings(id),
      reviewer_id TEXT NOT NULL REFERENCES users(id),
      lender_id TEXT NOT NULL REFERENCES users(id),
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      reply TEXT DEFAULT '',
      reported INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      author_id TEXT NOT NULL REFERENCES users(id),
      area TEXT NOT NULL,
      title TEXT NOT NULL,
      tip TEXT NOT NULL,
      item_id INTEGER,
      image TEXT,
      likes INTEGER NOT NULL DEFAULT 0,
      removed INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS post_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL REFERENCES posts(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reporter_id TEXT,
      type TEXT NOT NULL,
      target_ref TEXT NOT NULL,
      item_title TEXT NOT NULL,
      note TEXT NOT NULL,
      claim_amount INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'Open',
      resolution_note TEXT DEFAULT '',
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS system_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      actor_id TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
  `);

  const count = db.prepare('SELECT COUNT(*) AS c FROM users').get().c;
  if (count === 0) seedDatabase(db);
  return db;
}

function seedDatabase(db) {
  const now = new Date().toISOString();
  const insLoc = db.prepare('INSERT INTO localities (name, lat, lng, meetup_point) VALUES (?, ?, ?, ?)');
  for (const l of AREAS_SEED) insLoc.run(...l);

  const insCat = db.prepare('INSERT INTO categories (name) VALUES (?)');
  for (const c of CATS_SEED) insCat.run(c);

  const demoHash = hashPassword('demo123');
  const adminHash = hashPassword('admin123');
  const insUser = db.prepare('INSERT INTO users (id, name, email, password_hash, role, area, verified, on_time_rate, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
  const insProf = db.prepare('INSERT INTO profiles (user_id) VALUES (?)');

  const seedUsers = [
    ['me', 'Priya Sharma', 'priya@circloset.in', demoHash, 'Both', 'Velachery', 1, 99],
    ['admin', 'CIRCLOSET Admin', 'admin@circloset.in', adminHash, 'Admin', 'T. Nagar', 1, 100],
    ['u20', 'Karthik R.', 'karthik@circloset.in', demoHash, 'Both', 'Guindy', 1, 96],
    ['u21', 'Ananya M.', 'ananya@circloset.in', demoHash, 'Both', 'Adyar', 0, 95],
    ...OWNERS_SEED.map(o => [o.id, o.n, o.n.toLowerCase().replace(/[^a-z]/g, '') + '@circloset.in', demoHash, 'Both', o.area, o.v, o.ret])
  ];
  for (const u of seedUsers) {
    insUser.run(...u, now);
    insProf.run(u[0]);
  }

  const insItem = db.prepare(`INSERT INTO clothing_listings
    (id, owner_id, title, category, size, brand, color_hex, occasions, style, condition, clean_days_ago, price_per_day, deposit_amount, mrp, area, service_areas, gender, description, measurements, images, blocked_ranges, rating, rental_count, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);

  SEED_ITEMS.forEach((r, idx) => {
    const owner = OWNERS_SEED[r[14]];
    const occs = JSON.stringify([...r[5]].map(c => OCC_MAP[c]));
    const blk = JSON.stringify(r[17].map(x => [iso(x[0]), iso(x[1])]));
    insItem.run(
      idx + 1, owner.id, r[0], r[1], r[2], r[3], r[4], occs, r[6], r[7], r[8],
      r[9], r[10], r[16], r[11], JSON.stringify([r[11]]), r[15], r[18],
      JSON.stringify({ chest: 94, waist: 78, hip: 100, length: 74 }), '[]', blk, r[12], r[13], now
    );
  });

  insItem.run(101, 'me', 'Peach Kanjivaram Silk Saree', 'Sarees', 'Free', 'Kalanjali', '#e9a48a', JSON.stringify(['Wedding', 'Festival', 'College Event']), 'Elegant', 'Excellent', 5, 450, 1500, 5200, 'Velachery', JSON.stringify(['Velachery', 'Guindy', 'Adyar']), 'F', 'Soft peach pure silk saree with delicate gold zari border.', JSON.stringify({ chest: 94, waist: 78, hip: 100, length: 550 }), '[]', '[]', 4.8, 6, now);
  insItem.run(102, 'me', 'Grey Wrap Party Dress', 'Dresses', 'M', 'Zara', '#8a8f98', JSON.stringify(['Party', 'Photoshoot']), 'Modern', 'Good', 9, 380, 1200, 3200, 'Velachery', JSON.stringify(['Velachery', 'OMR']), 'F', 'Flattering satin-finish wrap dress in slate grey.', JSON.stringify({ chest: 94, waist: 78, hip: 100, length: 120 }), '[]', '[]', 4.6, 4, now);

  const insBk = db.prepare(`INSERT INTO bookings
    (id, item_id, renter_id, lender_id, start_date, end_date, days, rent_amount, platform_fee, delivery_fee, deposit_amount, total_amount, fulfillment, status, lender_handover_ok, renter_receipt_ok, renter_return_ok, lender_return_ok, reviewed, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  insBk.run('CC-24071', 10, 'me', 'u9', iso(-21), iso(-20), 2, 1000, 100, 80, 1500, 2680, 'delivery', 'Returned', 1, 1, 1, 1, 1, now, now);
  insBk.run('CC-24118', 11, 'me', 'u4', iso(6), iso(7), 2, 1000, 100, 0, 1800, 2900, 'pickup', 'Confirmed', 0, 0, 0, 0, 0, now, now);
  insBk.run('CC-24102', 101, 'u20', 'me', iso(-1), iso(1), 3, 1350, 135, 0, 1500, 2985, 'pickup', 'Active', 1, 1, 0, 0, 0, now, now);
  insBk.run('CC-24124', 102, 'u21', 'me', iso(4), iso(5), 2, 760, 76, 0, 1200, 2036, 'pickup', 'Requested', 0, 0, 0, 0, 0, now, now);

  db.prepare('INSERT INTO payments (id, booking_id, user_id, provider, method, rental_amount, deposit_amount, platform_fee, total_amount, status, gateway_ref, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
    .run('TXN-24071', 'CC-24071', 'me', 'demo', 'UPI', 1000, 1500, 100, 2680, 'Paid (Demo)', 'DEMO-24071', now);
  db.prepare('INSERT INTO refunds (id, booking_id, payment_id, user_id, amount, reason, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run('REF-24071', 'CC-24071', 'TXN-24071', 'me', 1500, 'Security deposit returned after inspection', 'Processed (Demo)', now);

  db.prepare('INSERT INTO reviews (booking_id, item_id, reviewer_id, lender_id, rating, comment, reply, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run('CC-24071', 10, 'me', 'u9', 5, 'Spotless condition and punctual pickup at Adyar!', 'Thank you Priya!', now);

  db.prepare('INSERT INTO posts (author_id, area, title, tip, item_id, likes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run('u3', 'Anna Nagar', 'Sangeet night in rented Kanjivaram!', 'Paired a royal blue silk saree with a statement choker. Saved thousands for one evening.', 5, 14, now);

  db.prepare('INSERT INTO system_settings (key, value) VALUES (?, ?)').run('cfg', JSON.stringify(DEFAULT_CFG));
}

function withTransaction(db, fn) {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn();
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try { db.exec('ROLLBACK;'); } catch (_) {}
    throw err;
  }
}

function logAudit(db, actorId, action, entityType, entityId, details = {}) {
  db.prepare('INSERT INTO audit_logs (actor_id, action, entity_type, entity_id, details, created_at) VALUES (?, ?, ?, ?, ?, ?)')
    .run(actorId || null, action, entityType, String(entityId || ''), JSON.stringify(details), new Date().toISOString());
}

module.exports = { createDb, withTransaction, logAudit, iso, DEFAULT_CFG };
