// CIRCLOSET 2.0 — HTTP REST API, SSE Real-Time Push & Static Server
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { createDb, logAudit } = require('./db');
const {
  hashPassword, verifyPassword, generateToken, parseCookies,
  checkRateLimit, setSecurityHeaders, sanitizeText, isValidEmail
} = require('./security');
const {
  BLOCKING_STATUSES, getCfg, expireStaleBookings, checkAvailability,
  createBooking, acceptBooking, rejectBooking, cancelBooking,
  confirmHandover, confirmReturn, addNotification
} = require('./services/bookingService');
const { processPayment, handleWebhook } = require('./services/paymentService');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json'
};

function createApp(customDbPath = null) {
  const db = createDb(customDbPath);
  const sseClients = new Map(); // userId -> Set<res>
  const publicRoot = path.join(__dirname, '..', 'public');

  function pushEvent(userId, event, data) {
    const set = sseClients.get(userId);
    if (!set) return;
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const res of set) {
      try { res.write(payload); } catch (_) {}
    }
  }

  function json(res, status, data) {
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(data));
  }

  function readBody(req, maxBytes = 2_000_000) {
    return new Promise((resolve, reject) => {
      let size = 0;
      const chunks = [];
      req.on('data', c => {
        size += c.length;
        if (size > maxBytes) {
          const e = new Error('Payload too large'); e.status = 413; reject(e); req.destroy();
        } else chunks.push(c);
      });
      req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
      req.on('error', reject);
    });
  }

  function getAuth(req) {
    const cookies = parseCookies(req);
    const authHdr = req.headers.authorization || '';
    const bearer = authHdr.startsWith('Bearer ') ? authHdr.slice(7).trim() : null;
    const token = bearer || cookies.circloset_sid;
    if (!token) return null;
    const sess = db.prepare('SELECT * FROM sessions WHERE token = ? AND expires_at > ?').get(token, Date.now());
    if (!sess) return null;
    // CSRF check for cookie-based mutations
    if (!bearer && cookies.circloset_sid && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
      const csrf = req.headers['x-csrf-token'];
      if (!csrf || csrf !== sess.csrf_token) return { csrfFailed: true };
    }
    const user = db.prepare('SELECT id, name, email, role, area, verified, suspended, plus_member, on_time_rate, notif_prefs, created_at FROM users WHERE id = ?').get(sess.user_id);
    if (!user || user.suspended) return null;
    return { user, session: sess };
  }

  function formatListing(row, userMap) {
    const u = userMap.get(row.owner_id);
    return {
      id: row.id,
      ownerId: row.owner_id,
      o: u ? u.name : 'Member',
      t: row.title,
      c: row.category,
      s: row.size,
      b: row.brand,
      col: row.color_hex,
      occ: JSON.parse(row.occasions || '[]'),
      st: row.style,
      cd: row.condition,
      clean: row.clean_days_ago,
      p: row.price_per_day,
      d: row.deposit_amount,
      mrp: row.mrp,
      area: row.area,
      serviceAreas: JSON.parse(row.service_areas || '[]'),
      g: row.gender,
      desc: row.description,
      meas: JSON.parse(row.measurements || '{}'),
      imgs: JSON.parse(row.images || '[]'),
      blk: JSON.parse(row.blocked_ranges || '[]'),
      r: row.rating,
      n: row.rental_count,
      live: row.is_live,
      off: row.is_paused,
      ok: row.is_approved,
      j: 0.8
    };
  }

  function formatBooking(b, userMap) {
    return {
      id: b.id,
      item: b.item_id,
      renterId: b.renter_id,
      renter: userMap.get(b.renter_id)?.name || 'Renter',
      lenderId: b.lender_id,
      lender: userMap.get(b.lender_id)?.name || 'Lender',
      start: b.start_date,
      end: b.end_date,
      days: b.days,
      rent: b.rent_amount,
      fee: b.platform_fee,
      del: b.delivery_fee,
      dep: b.deposit_amount,
      total: b.total_amount,
      ful: b.fulfillment,
      pickupSlot: b.pickup_slot,
      status: b.status,
      lenderHandoverOk: !!b.lender_handover_ok,
      renterReceiptOk: !!b.renter_receipt_ok,
      renterReturnOk: !!b.renter_return_ok,
      lenderReturnOk: !!b.lender_return_ok,
      lateFee: b.late_fee,
      cancellationFee: b.cancellation_fee,
      expiresAt: b.expires_at,
      rv: b.reviewed,
      created: b.created_at
    };
  }

  async function handleApi(req, res, urlPath, query) {
    const ip = req.socket.remoteAddress || 'local';
    if (!checkRateLimit(ip)) {
      return json(res, 429, { error: 'Too many requests. Please slow down.' });
    }

    const auth = getAuth(req);
    if (auth && auth.csrfFailed) {
      return json(res, 403, { error: 'Invalid or missing CSRF token' });
    }
    const me = auth ? auth.user : null;
    const requireAuth = () => {
      if (!me) { const e = new Error('Authentication required'); e.status = 401; throw e; }
      return me;
    };
    const requireAdmin = () => {
      requireAuth();
      if (me.role !== 'Admin') { const e = new Error('Admin access required'); e.status = 403; throw e; }
      return me;
    };

    try {
      // SSE Events Stream
      if (req.method === 'GET' && urlPath === '/api/events') {
        if (!me) return json(res, 401, { error: 'Unauthorized' });
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          Connection: 'keep-alive'
        });
        res.write(`event: connected\ndata: ${JSON.stringify({ userId: me.id })}\n\n`);
        if (!sseClients.has(me.id)) sseClients.set(me.id, new Set());
        sseClients.get(me.id).add(res);
        req.on('close', () => {
          const set = sseClients.get(me.id);
          if (set) set.delete(res);
        });
        return;
      }

      // Auth: Register
      if (req.method === 'POST' && urlPath === '/api/auth/register') {
        const body = JSON.parse(await readBody(req) || '{}');
        const name = sanitizeText(body.name, 80);
        const email = sanitizeText(body.email, 160).toLowerCase();
        const password = String(body.password || '');
        const area = sanitizeText(body.area || 'Velachery', 60);
        if (name.length < 2) return json(res, 400, { error: 'Name must be at least 2 characters' });
        if (!isValidEmail(email)) return json(res, 400, { error: 'Valid email is required' });
        if (password.length < 6) return json(res, 400, { error: 'Password must be at least 6 characters' });
        if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
          return json(res, 409, { error: 'An account with this email already exists' });
        }
        const id = 'u-' + Date.now() + '-' + Math.floor(Math.random() * 100);
        const now = new Date().toISOString();
        db.prepare('INSERT INTO users (id, name, email, password_hash, role, area, verified, on_time_rate, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, 100, ?)')
          .run(id, name, email, hashPassword(password), 'Both', area, now);
        db.prepare('INSERT INTO profiles (user_id) VALUES (?)').run(id);

        const token = generateToken(24);
        const csrf = generateToken(16);
        const expiresAt = Date.now() + 7 * 86400000;
        db.prepare('INSERT INTO sessions (token, user_id, csrf_token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
          .run(token, id, csrf, expiresAt, Date.now());
        logAudit(db, id, 'USER_REGISTERED', 'user', id, { email, area });

        res.setHeader('Set-Cookie', `circloset_sid=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 86400}`);
        return json(res, 201, {
          token,
          csrfToken: csrf,
          user: { id, name, email, role: 'Both', area, verified: 1, plus: 0 }
        });
      }

      // Auth: Login
      if (req.method === 'POST' && urlPath === '/api/auth/login') {
        const body = JSON.parse(await readBody(req) || '{}');
        const email = sanitizeText(body.email, 160).toLowerCase();
        const password = String(body.password || '');
        const u = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
        if (!u || !verifyPassword(password, u.password_hash)) {
          return json(res, 401, { error: 'Incorrect email or password' });
        }
        if (u.suspended) {
          return json(res, 403, { error: 'This account has been suspended by Admin' });
        }
        const token = generateToken(24);
        const csrf = generateToken(16);
        const expiresAt = Date.now() + 7 * 86400000;
        db.prepare('INSERT INTO sessions (token, user_id, csrf_token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
          .run(token, u.id, csrf, expiresAt, Date.now());
        logAudit(db, u.id, 'USER_LOGIN', 'user', u.id);

        res.setHeader('Set-Cookie', `circloset_sid=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${7 * 86400}`);
        return json(res, 200, {
          token,
          csrfToken: csrf,
          user: { id: u.id, name: u.name, email: u.email, role: u.role, area: u.area, verified: u.verified, plus: u.plus_member }
        });
      }

      // Auth: Logout
      if (req.method === 'POST' && urlPath === '/api/auth/logout') {
        if (auth && auth.session) {
          db.prepare('DELETE FROM sessions WHERE token = ?').run(auth.session.token);
        }
        res.setHeader('Set-Cookie', 'circloset_sid=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
        return json(res, 200, { ok: true });
      }

      // Auth: Me
      if (req.method === 'GET' && urlPath === '/api/auth/me') {
        if (!me) return json(res, 200, { user: null });
        const prof = db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(me.id);
        return json(res, 200, { user: me, profile: prof, csrfToken: auth.session.csrf_token });
      }

      // Bootstrap (Public + Authenticated State)
      if (req.method === 'GET' && urlPath === '/api/bootstrap') {
        expireStaleBookings(db, pushEvent);
        const allUsers = db.prepare('SELECT id, name, role, area, verified, suspended, plus_member, on_time_rate, created_at FROM users').all();
        const userMap = new Map(allUsers.map(u => [u.id, u]));
        const localities = db.prepare('SELECT * FROM localities').all();
        const categories = db.prepare('SELECT name FROM categories ORDER BY id').all().map(c => c.name);
        const cfg = getCfg(db);

        const itemRows = db.prepare('SELECT * FROM clothing_listings ORDER BY id DESC').all();
        const items = itemRows.map(r => formatListing(r, userMap));

        // Blocking date ranges (only dates, no private user info) for calendar display
        const blkPlaceholders = BLOCKING_STATUSES.map(() => '?').join(',');
        const activeRanges = db.prepare(`SELECT item_id, start_date, end_date FROM bookings WHERE status IN (${blkPlaceholders})`).all(...BLOCKING_STATUSES);
        const rangesByItem = new Map();
        for (const r of activeRanges) {
          if (!rangesByItem.has(r.item_id)) rangesByItem.set(r.item_id, []);
          rangesByItem.get(r.item_id).push([r.start_date, r.end_date]);
        }
        for (const it of items) {
          const activeR = rangesByItem.get(it.id) || [];
          it.activeBookings = activeR;
        }

        const reviews = db.prepare('SELECT r.*, u.name AS reviewer_name, l.name AS lender_name, i.title AS item_title FROM reviews r JOIN users u ON r.reviewer_id = u.id JOIN users l ON r.lender_id = l.id JOIN clothing_listings i ON r.item_id = i.id ORDER BY r.id DESC').all()
          .map(r => ({ id: r.id, b: r.booking_id, itemId: r.item_id, itemTitle: r.item_title, by: r.reviewer_name, byId: r.reviewer_id, toOwner: r.lender_name, rating: r.rating, comment: r.comment, reply: r.reply, reported: !!r.reported, date: r.created_at.slice(0, 10), verified: true }));

        const posts = db.prepare('SELECT p.*, u.name AS author_name FROM posts p JOIN users u ON p.author_id = u.id WHERE p.removed = 0 ORDER BY p.id DESC').all()
          .map(p => ({
            id: p.id, authorId: p.author_id, authorName: p.author_name, area: p.area,
            title: p.title, tip: p.tip, itemId: p.item_id, img: p.image, likes: p.likes,
            date: p.created_at.slice(0, 10),
            comments: db.prepare('SELECT author_name AS by, body AS text, created_at AS time FROM post_comments WHERE post_id = ? ORDER BY id').all(p.id)
          }));

        const resp = {
          csrfToken: auth ? auth.session.csrf_token : null,
          user: me ? (me.role === 'Admin' ? 'admin' : 'me') : null,
          me: me ? { ...me, plus: me.plus_member, meas: db.prepare('SELECT * FROM profiles WHERE user_id = ?').get(me.id) || {} } : null,
          localities, categories, cfg, items, reviews, posts,
          usersPublic: allUsers.map(u => ({ id: u.id, name: u.name, area: u.area, v: u.verified, ret: u.on_time_rate, role: u.role })),
          bookings: [], payments: [], refunds: [], payouts: [], favs: [], collections: [], threads: [], notifs: [], reports: [], auditLogs: []
        };

        if (me) {
          if (me.role === 'Admin') {
            resp.users = db.prepare('SELECT id, name, email, role, area, verified AS v, suspended, plus_member, on_time_rate AS ret, created_at FROM users').all();
            resp.bookings = db.prepare('SELECT * FROM bookings ORDER BY created_at DESC').all().map(b => formatBooking(b, userMap));
            resp.payments = db.prepare('SELECT * FROM payments ORDER BY created_at DESC').all();
            resp.refunds = db.prepare('SELECT * FROM refunds ORDER BY created_at DESC').all();
            resp.payouts = db.prepare('SELECT * FROM payouts ORDER BY created_at DESC').all();
            resp.reports = db.prepare('SELECT * FROM reports ORDER BY id DESC').all();
            resp.auditLogs = db.prepare('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100').all();
          } else {
            resp.bookings = db.prepare('SELECT * FROM bookings WHERE renter_id = ? OR lender_id = ? ORDER BY created_at DESC').all(me.id, me.id).map(b => formatBooking(b, userMap));
            resp.payments = db.prepare('SELECT * FROM payments WHERE user_id = ? ORDER BY created_at DESC').all(me.id);
            resp.refunds = db.prepare('SELECT * FROM refunds WHERE user_id = ? ORDER BY created_at DESC').all(me.id);
            resp.payouts = db.prepare('SELECT * FROM payouts WHERE lender_id = ? ORDER BY created_at DESC').all(me.id);
            resp.favs = db.prepare('SELECT item_id FROM wishlist WHERE user_id = ?').all(me.id).map(w => w.item_id);
            resp.collections = db.prepare('SELECT * FROM collections WHERE user_id = ?').all(me.id).map(c => ({
              id: c.id, name: c.name,
              items: db.prepare('SELECT item_id FROM collection_items WHERE collection_id = ?').all(c.id).map(ci => ci.item_id)
            }));
            resp.threads = db.prepare('SELECT * FROM threads WHERE user_a = ? OR user_b = ? ORDER BY updated_at DESC').all(me.id, me.id).map(th => ({
              id: th.id,
              participants: [th.user_a, th.user_b],
              participantNames: { [th.user_a]: userMap.get(th.user_a)?.name || 'Member', [th.user_b]: userMap.get(th.user_b)?.name || 'Member' },
              itemId: th.item_id,
              itemTitle: th.title,
              bookingId: th.booking_id,
              unreadFor: { [th.user_a]: th.unread_a, [th.user_b]: th.unread_b },
              msgs: db.prepare('SELECT sender_id AS fromId, body AS text, created_at AS time FROM messages WHERE thread_id = ? ORDER BY id').all(th.id)
            }));
            resp.notifs = db.prepare('SELECT id, user_id AS userId, type, message AS m, link_route AS linkRoute, link_param AS linkParam, is_read AS read, created_at AS t FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50').all(me.id);
          }
        }
        return json(res, 200, resp);
      }

      // Items: Check Availability
      const availMatch = urlPath.match(/^\/api\/items\/(\d+)\/check-availability$/);
      if (req.method === 'POST' && availMatch) {
        const body = JSON.parse(await readBody(req) || '{}');
        const result = checkAvailability(db, Number(availMatch[1]), body.startDate, body.endDate);
        return json(res, 200, { available: result.available, reason: result.reason || null });
      }

      // Items: Create Listing
      if (req.method === 'POST' && urlPath === '/api/items') {
        requireAuth();
        const body = JSON.parse(await readBody(req) || '{}');
        const title = sanitizeText(body.t, 120);
        const category = sanitizeText(body.c, 80);
        const size = sanitizeText(body.s, 16);
        const area = sanitizeText(body.area, 60);
        const price = Number(body.p);
        const deposit = Math.max(0, Number(body.d) || 0);
        const occasions = Array.isArray(body.occ) ? body.occ : [];
        if (!title || !category || !size || !area || !price || price < 50 || !occasions.length) {
          return json(res, 400, { error: 'Title, category, size, locality, price (₹50+), and at least one occasion are required.' });
        }
        // Duplicate listing prevention for same owner
        const dup = db.prepare('SELECT id FROM clothing_listings WHERE owner_id = ? AND LOWER(title) = LOWER(?) AND category = ? AND size = ? AND is_live = 1').get(me.id, title, category, size);
        if (dup) {
          return json(res, 409, { error: 'You already have an active listing with the same title, category, and size.' });
        }
        // Validate images (data URI size & type)
        const imgs = Array.isArray(body.imgs) ? body.imgs.slice(0, 3) : [];
        for (const img of imgs) {
          if (typeof img !== 'string' || (!img.startsWith('data:image/') && !img.startsWith('http'))) {
            return json(res, 400, { error: 'Invalid image format' });
          }
          if (img.length > 650000) return json(res, 400, { error: 'Image file size too large (max ~450KB each)' });
        }

        const now = new Date().toISOString();
        const info = db.prepare(`INSERT INTO clothing_listings
          (owner_id, title, category, size, brand, color_hex, occasions, style, condition, price_per_day, deposit_amount, mrp, area, service_areas, description, measurements, images, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .run(me.id, title, category, size, sanitizeText(body.b || '—', 60), sanitizeText(body.col || '#234d36', 16), JSON.stringify(occasions), sanitizeText(body.st || 'Modern', 40), sanitizeText(body.cd || 'Excellent', 40), price, deposit, price * 8, area, JSON.stringify(body.serviceAreas || [area]), sanitizeText(body.desc || '', 500), JSON.stringify(body.meas || {}), JSON.stringify(imgs), now);

        addNotification(db, me.id, 'listing', `Your listing "${title}" is now live!`, 'wardrobe', info.lastInsertRowid, pushEvent);
        logAudit(db, me.id, 'LISTING_CREATED', 'listing', info.lastInsertRowid, { title, price });
        return json(res, 201, { id: info.lastInsertRowid });
      }

      // Items: Update / Pause
      const itemPatchMatch = urlPath.match(/^\/api\/items\/(\d+)$/);
      if (req.method === 'PATCH' && itemPatchMatch) {
        requireAuth();
        const itemId = Number(itemPatchMatch[1]);
        const item = db.prepare('SELECT * FROM clothing_listings WHERE id = ?').get(itemId);
        if (!item) return json(res, 404, { error: 'Listing not found' });
        if (item.owner_id !== me.id && me.role !== 'Admin') return json(res, 403, { error: 'Forbidden' });
        const body = JSON.parse(await readBody(req) || '{}');
        db.prepare(`UPDATE clothing_listings SET
          title = COALESCE(?, title),
          category = COALESCE(?, category),
          size = COALESCE(?, size),
          brand = COALESCE(?, brand),
          condition = COALESCE(?, condition),
          price_per_day = COALESCE(?, price_per_day),
          deposit_amount = COALESCE(?, deposit_amount),
          area = COALESCE(?, area),
          description = COALESCE(?, description),
          is_paused = COALESCE(?, is_paused)
          WHERE id = ?`)
          .run(body.t ?? null, body.c ?? null, body.s ?? null, body.b ?? null, body.cd ?? null, body.p !== undefined ? Number(body.p) : null, body.d !== undefined ? Number(body.d) : null, body.area ?? null, body.desc ?? null, body.off !== undefined ? (body.off ? 1 : 0) : null, itemId);
        logAudit(db, me.id, 'LISTING_UPDATED', 'listing', itemId);
        return json(res, 200, { ok: true });
      }

      // Items: Delete (prevent deletion if active bookings exist!)
      if (req.method === 'DELETE' && itemPatchMatch) {
        requireAuth();
        const itemId = Number(itemPatchMatch[1]);
        const item = db.prepare('SELECT * FROM clothing_listings WHERE id = ?').get(itemId);
        if (!item) return json(res, 404, { error: 'Listing not found' });
        if (item.owner_id !== me.id && me.role !== 'Admin') return json(res, 403, { error: 'Forbidden' });
        const placeholders = BLOCKING_STATUSES.map(() => '?').join(',');
        const activeBk = db.prepare(`SELECT id FROM bookings WHERE item_id = ? AND status IN (${placeholders})`).get(itemId, ...BLOCKING_STATUSES);
        if (activeBk) {
          return json(res, 409, { error: `Cannot delete listing while booking ${activeBk.id} is active. Pause the listing or resolve bookings first.` });
        }
        db.prepare('UPDATE clothing_listings SET is_live = 0 WHERE id = ?').run(itemId);
        logAudit(db, me.id, 'LISTING_DELETED', 'listing', itemId);
        return json(res, 200, { ok: true });
      }

      // Bookings: Create
      if (req.method === 'POST' && urlPath === '/api/bookings') {
        requireAuth();
        const body = JSON.parse(await readBody(req) || '{}');
        const booking = createBooking(db, me, body, pushEvent);
        return json(res, 201, { booking });
      }

      // Booking Actions
      const bkAction = urlPath.match(/^\/api\/bookings\/([^/]+)\/(accept|reject|cancel|handover|return)$/);
      if (req.method === 'POST' && bkAction) {
        requireAuth();
        const [, bookingId, action] = bkAction;
        if (action === 'accept') return json(res, 200, { booking: acceptBooking(db, me, bookingId, pushEvent) });
        if (action === 'reject') return json(res, 200, { booking: rejectBooking(db, me, bookingId, pushEvent) });
        if (action === 'cancel') return json(res, 200, cancelBooking(db, me, bookingId, pushEvent));
        if (action === 'handover') return json(res, 200, { booking: confirmHandover(db, me, bookingId, pushEvent) });
        if (action === 'return') return json(res, 200, { booking: confirmReturn(db, me, bookingId, pushEvent) });
      }

      // Payments
      if (req.method === 'POST' && urlPath === '/api/payments/create') {
        requireAuth();
        const body = JSON.parse(await readBody(req) || '{}');
        const result = processPayment(db, me, body, pushEvent);
        return json(res, 200, result);
      }
      if (req.method === 'POST' && urlPath === '/api/payments/webhook') {
        const raw = await readBody(req);
        const sig = req.headers['x-razorpay-signature'] || '';
        return json(res, 200, handleWebhook(db, raw, sig));
      }

      // Wishlist & Collections
      if (req.method === 'POST' && urlPath === '/api/wishlist/toggle') {
        requireAuth();
        const { itemId } = JSON.parse(await readBody(req) || '{}');
        const exists = db.prepare('SELECT 1 FROM wishlist WHERE user_id = ? AND item_id = ?').get(me.id, Number(itemId));
        if (exists) db.prepare('DELETE FROM wishlist WHERE user_id = ? AND item_id = ?').run(me.id, Number(itemId));
        else db.prepare('INSERT INTO wishlist (user_id, item_id) VALUES (?, ?)').run(me.id, Number(itemId));
        return json(res, 200, { saved: !exists });
      }
      if (req.method === 'POST' && urlPath === '/api/collections') {
        requireAuth();
        const { name } = JSON.parse(await readBody(req) || '{}');
        const n = sanitizeText(name, 60);
        if (!n) return json(res, 400, { error: 'Collection name required' });
        const id = 'col-' + Date.now();
        db.prepare('INSERT INTO collections (id, user_id, name) VALUES (?, ?, ?)').run(id, me.id, n);
        return json(res, 201, { id, name: n, items: [] });
      }
      const colMatch = urlPath.match(/^\/api\/collections\/([^/]+)$/);
      if (req.method === 'PATCH' && colMatch) {
        requireAuth();
        const { name } = JSON.parse(await readBody(req) || '{}');
        db.prepare('UPDATE collections SET name = ? WHERE id = ? AND user_id = ?').run(sanitizeText(name, 60), colMatch[1], me.id);
        return json(res, 200, { ok: true });
      }
      if (req.method === 'DELETE' && colMatch) {
        requireAuth();
        db.prepare('DELETE FROM collections WHERE id = ? AND user_id = ?').run(colMatch[1], me.id);
        return json(res, 200, { ok: true });
      }
      const colItemMatch = urlPath.match(/^\/api\/collections\/([^/]+)\/items(?:\/(\d+))?$/);
      if (colItemMatch) {
        requireAuth();
        const col = db.prepare('SELECT * FROM collections WHERE id = ? AND user_id = ?').get(colItemMatch[1], me.id);
        if (!col) return json(res, 404, { error: 'Collection not found' });
        if (req.method === 'POST') {
          const { itemId } = JSON.parse(await readBody(req) || '{}');
          db.prepare('INSERT OR IGNORE INTO collection_items (collection_id, item_id) VALUES (?, ?)').run(col.id, Number(itemId));
          return json(res, 200, { ok: true });
        }
        if (req.method === 'DELETE' && colItemMatch[2]) {
          db.prepare('DELETE FROM collection_items WHERE collection_id = ? AND item_id = ?').run(col.id, Number(colItemMatch[2]));
          return json(res, 200, { ok: true });
        }
      }

      // Messaging (strictly participant-only)
      if (req.method === 'POST' && urlPath === '/api/threads') {
        requireAuth();
        const body = JSON.parse(await readBody(req) || '{}');
        const peerId = sanitizeText(body.peerId, 64);
        const itemId = body.itemId ? Number(body.itemId) : null;
        const bookingId = body.bookingId ? sanitizeText(body.bookingId, 40) : null;
        const text = sanitizeText(body.text, 500);
        if (!peerId || peerId === me.id || !text) return json(res, 400, { error: 'Valid recipient and message required' });
        const peer = db.prepare('SELECT id, name FROM users WHERE id = ?').get(peerId);
        if (!peer) return json(res, 404, { error: 'Recipient not found' });

        let th = db.prepare('SELECT * FROM threads WHERE ((user_a = ? AND user_b = ?) OR (user_a = ? AND user_b = ?)) AND COALESCE(item_id, 0) = COALESCE(?, 0)')
          .get(me.id, peerId, peerId, me.id, itemId);
        const now = new Date().toISOString();
        if (!th) {
          const item = itemId ? db.prepare('SELECT title FROM clothing_listings WHERE id = ?').get(itemId) : null;
          const thId = 't-' + Date.now();
          db.prepare('INSERT INTO threads (id, item_id, booking_id, title, user_a, user_b, unread_a, unread_b, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, 1, ?)')
            .run(thId, itemId, bookingId, item ? item.title : 'General Inquiry', me.id, peerId, now);
          th = db.prepare('SELECT * FROM threads WHERE id = ?').get(thId);
        } else {
          const col = th.user_a === peerId ? 'unread_a' : 'unread_b';
          db.prepare(`UPDATE threads SET ${col} = ${col} + 1, updated_at = ? WHERE id = ?`).run(now, th.id);
        }
        db.prepare('INSERT INTO messages (thread_id, sender_id, body, created_at) VALUES (?, ?, ?, ?)').run(th.id, me.id, text, now);
        addNotification(db, peerId, 'message', `New message from ${me.name}: "${text.slice(0, 40)}"`, 'messages', th.id, pushEvent);
        pushEvent(peerId, 'message', { threadId: th.id, fromId: me.id, fromName: me.name, text });
        return json(res, 201, { threadId: th.id });
      }

      const thMsgMatch = urlPath.match(/^\/api\/threads\/([^/]+)\/(messages|read)$/);
      if (req.method === 'POST' && thMsgMatch) {
        requireAuth();
        const [, thId, act] = thMsgMatch;
        const th = db.prepare('SELECT * FROM threads WHERE id = ?').get(thId);
        if (!th) return json(res, 404, { error: 'Conversation not found' });
        if (th.user_a !== me.id && th.user_b !== me.id) {
          return json(res, 403, { error: 'You are not a participant in this conversation' });
        }
        if (act === 'read') {
          const col = th.user_a === me.id ? 'unread_a' : 'unread_b';
          db.prepare(`UPDATE threads SET ${col} = 0 WHERE id = ?`).run(thId);
          return json(res, 200, { ok: true });
        }
        const { text } = JSON.parse(await readBody(req) || '{}');
        const clean = sanitizeText(text, 500);
        if (!clean) return json(res, 400, { error: 'Message cannot be empty' });
        const now = new Date().toISOString();
        const peerId = th.user_a === me.id ? th.user_b : th.user_a;
        const peerCol = th.user_a === peerId ? 'unread_a' : 'unread_b';
        db.prepare('INSERT INTO messages (thread_id, sender_id, body, created_at) VALUES (?, ?, ?, ?)').run(thId, me.id, clean, now);
        db.prepare(`UPDATE threads SET ${peerCol} = ${peerCol} + 1, updated_at = ? WHERE id = ?`).run(now, thId);
        addNotification(db, peerId, 'message', `New message from ${me.name} about "${th.title}"`, 'messages', thId, pushEvent);
        pushEvent(peerId, 'message', { threadId: thId, fromId: me.id, fromName: me.name, text: clean });
        return json(res, 201, { ok: true });
      }

      // Notifications
      if (req.method === 'POST' && urlPath === '/api/notifications/read-all') {
        requireAuth();
        db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(me.id);
        return json(res, 200, { ok: true });
      }
      const notifMatch = urlPath.match(/^\/api\/notifications\/(\d+)$/);
      if (req.method === 'PATCH' && notifMatch) {
        requireAuth();
        db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(Number(notifMatch[1]), me.id);
        return json(res, 200, { ok: true });
      }

      // Reviews (only for completed bookings by the renter)
      if (req.method === 'POST' && urlPath === '/api/reviews') {
        requireAuth();
        const { bookingId, rating, comment } = JSON.parse(await readBody(req) || '{}');
        const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
        if (!b || b.renter_id !== me.id) return json(res, 403, { error: 'Forbidden' });
        if (b.status !== 'Returned') return json(res, 400, { error: 'Only completed rentals can be reviewed' });
        if (b.reviewed) return json(res, 409, { error: 'Review already submitted' });
        const rVal = Math.min(5, Math.max(1, Number(rating) || 5));
        const now = new Date().toISOString();
        db.prepare('INSERT INTO reviews (booking_id, item_id, reviewer_id, lender_id, rating, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .run(b.id, b.item_id, me.id, b.lender_id, rVal, sanitizeText(comment, 400), now);
        db.prepare('UPDATE bookings SET reviewed = 1 WHERE id = ?').run(b.id);
        addNotification(db, b.lender_id, 'review', `${me.name} left a ${rVal}★ review on booking ${b.id}`, 'wardrobe', b.id, pushEvent);
        return json(res, 201, { ok: true });
      }

      // Profile
      if (req.method === 'PATCH' && urlPath === '/api/profile') {
        requireAuth();
        const body = JSON.parse(await readBody(req) || '{}');
        if (body.area) db.prepare('UPDATE users SET area = ? WHERE id = ?').run(sanitizeText(body.area, 60), me.id);
        if (body.plus !== undefined) db.prepare('UPDATE users SET plus_member = ? WHERE id = ?').run(body.plus ? 1 : 0, me.id);
        if (body.notifPrefs) db.prepare('UPDATE users SET notif_prefs = ? WHERE id = ?').run(JSON.stringify(body.notifPrefs), me.id);
        db.prepare(`UPDATE profiles SET
          preferred_size = COALESCE(?, preferred_size),
          chest_cm = COALESCE(?, chest_cm),
          waist_cm = COALESCE(?, waist_cm),
          hip_cm = COALESCE(?, hip_cm),
          height_cm = COALESCE(?, height_cm)
          WHERE user_id = ?`)
          .run(body.prefSize ?? null, body.chest ?? null, body.waist ?? null, body.hip ?? null, body.height ?? null, me.id);
        return json(res, 200, { ok: true });
      }

      // Community Posts & Reports
      if (req.method === 'POST' && urlPath === '/api/posts') {
        requireAuth();
        const { title, tip, itemId, img } = JSON.parse(await readBody(req) || '{}');
        if (!title || !tip) return json(res, 400, { error: 'Title and tip required' });
        const info = db.prepare('INSERT INTO posts (author_id, area, title, tip, item_id, image, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
          .run(me.id, me.area, sanitizeText(title, 100), sanitizeText(tip, 400), itemId ? Number(itemId) : null, img || null, new Date().toISOString());
        return json(res, 201, { id: info.lastInsertRowid });
      }
      const postAct = urlPath.match(/^\/api\/posts\/(\d+)\/(like|comment)$/);
      if (req.method === 'POST' && postAct) {
        const post = db.prepare('SELECT * FROM posts WHERE id = ?').get(Number(postAct[1]));
        if (!post) return json(res, 404, { error: 'Post not found' });
        if (postAct[2] === 'like') {
          db.prepare('UPDATE posts SET likes = likes + 1 WHERE id = ?').run(post.id);
          return json(res, 200, { ok: true });
        }
        requireAuth();
        const { text } = JSON.parse(await readBody(req) || '{}');
        db.prepare('INSERT INTO post_comments (post_id, author_name, body, created_at) VALUES (?, ?, ?, ?)').run(post.id, me.name, sanitizeText(text, 300), new Date().toISOString());
        return json(res, 201, { ok: true });
      }

      if (req.method === 'POST' && urlPath === '/api/reports') {
        const body = JSON.parse(await readBody(req) || '{}');
        const info = db.prepare('INSERT INTO reports (reporter_id, type, target_ref, item_title, note, created_at) VALUES (?, ?, ?, ?, ?, ?)')
          .run(me ? me.id : null, sanitizeText(body.type, 60), sanitizeText(body.targetRef, 80), sanitizeText(body.itemTitle, 140), sanitizeText(body.note, 500), new Date().toISOString());
        addNotification(db, 'admin', 'report', `New ${body.type} report submitted`, 'admin', info.lastInsertRowid, pushEvent);
        return json(res, 201, { id: info.lastInsertRowid });
      }

      // Admin Routes
      const admUser = urlPath.match(/^\/api\/admin\/users\/([^/]+)$/);
      if (req.method === 'PATCH' && admUser) {
        requireAdmin();
        const body = JSON.parse(await readBody(req) || '{}');
        if (body.verified !== undefined) db.prepare('UPDATE users SET verified = ? WHERE id = ?').run(body.verified ? 1 : 0, admUser[1]);
        if (body.suspended !== undefined && admUser[1] !== 'admin') db.prepare('UPDATE users SET suspended = ? WHERE id = ?').run(body.suspended ? 1 : 0, admUser[1]);
        logAudit(db, me.id, 'ADMIN_USER_UPDATE', 'user', admUser[1], body);
        return json(res, 200, { ok: true });
      }
      const admItem = urlPath.match(/^\/api\/admin\/items\/(\d+)$/);
      if (req.method === 'PATCH' && admItem) {
        requireAdmin();
        const body = JSON.parse(await readBody(req) || '{}');
        if (body.live !== undefined) db.prepare('UPDATE clothing_listings SET is_live = ? WHERE id = ?').run(body.live ? 1 : 0, Number(admItem[1]));
        logAudit(db, me.id, 'ADMIN_LISTING_UPDATE', 'listing', admItem[1], body);
        return json(res, 200, { ok: true });
      }
      const admRep = urlPath.match(/^\/api\/admin\/reports\/(\d+)$/);
      if (req.method === 'PATCH' && admRep) {
        requireAdmin();
        const body = JSON.parse(await readBody(req) || '{}');
        db.prepare('UPDATE reports SET status = ?, resolution_note = ? WHERE id = ?').run(sanitizeText(body.status, 30), sanitizeText(body.resolutionNote || '', 300), Number(admRep[1]));
        logAudit(db, me.id, 'ADMIN_REPORT_UPDATED', 'report', admRep[1], body);
        return json(res, 200, { ok: true });
      }
      if (req.method === 'PATCH' && urlPath === '/api/admin/settings') {
        requireAdmin();
        const body = JSON.parse(await readBody(req) || '{}');
        const nextCfg = { ...getCfg(db), ...body };
        db.prepare('INSERT OR REPLACE INTO system_settings (key, value) VALUES (?, ?)').run('cfg', JSON.stringify(nextCfg));
        logAudit(db, me.id, 'ADMIN_SETTINGS_UPDATED', 'settings', 'cfg', body);
        return json(res, 200, { cfg: nextCfg });
      }
      if (req.method === 'POST' && urlPath === '/api/admin/categories') {
        requireAdmin();
        const { name } = JSON.parse(await readBody(req) || '{}');
        const n = sanitizeText(name, 60);
        if (!n) return json(res, 400, { error: 'Category name required' });
        db.prepare('INSERT OR IGNORE INTO categories (name) VALUES (?)').run(n);
        logAudit(db, me.id, 'ADMIN_CATEGORY_ADDED', 'category', n);
        return json(res, 201, { ok: true });
      }
      const admCatDel = urlPath.match(/^\/api\/admin\/categories\/([^/]+)$/);
      if (req.method === 'DELETE' && admCatDel) {
        requireAdmin();
        const name = decodeURIComponent(admCatDel[1]);
        db.prepare('DELETE FROM categories WHERE name = ?').run(name);
        logAudit(db, me.id, 'ADMIN_CATEGORY_DELETED', 'category', name);
        return json(res, 200, { ok: true });
      }

      return json(res, 404, { error: 'API endpoint not found' });
    } catch (err) {
      const status = err.status || 500;
      if (status >= 500) console.error('[API ERROR]', req.method, urlPath, err.message);
      return json(res, status, { error: status >= 500 ? 'Internal server error' : err.message });
    }
  }

  const server = http.createServer((req, res) => {
    setSecurityHeaders(res);
    const parsedUrl = new URL(req.url, 'http://localhost');
    const urlPath = parsedUrl.pathname;

    if (urlPath.startsWith('/api/')) {
      return handleApi(req, res, urlPath, parsedUrl.searchParams);
    }

    let filePath = path.normalize(path.join(publicRoot, decodeURIComponent(urlPath === '/' ? 'index.html' : urlPath)));
    if (!filePath.startsWith(publicRoot)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }
    if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
      filePath = path.join(filePath, 'index.html');
    }
    fs.readFile(filePath, (err, data) => {
      if (err) {
        res.writeHead(200, { 'Content-Type': MIME['.html'] });
        return fs.createReadStream(path.join(publicRoot, 'index.html')).pipe(res);
      }
      res.writeHead(200, { 'Content-Type': MIME[path.extname(filePath)] || 'application/octet-stream' });
      res.end(data);
    });
  });

  return { server, db };
}

module.exports = { createApp };
