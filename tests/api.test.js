const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/appServer');
const { expireStaleBookings } = require('../src/services/bookingService');

const pad = n => String(n).padStart(2, '0');
const iso = (o = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + o);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

describe('CIRCLOSET 2.0 End-to-End API & Concurrency Suite', () => {
  let server, db, baseUrl;
  let kaviyaToken, priyaToken, karthikToken, adminToken;
  let kaviyaItemId, bookingId;

  before(async () => {
    const app = createApp(':memory:');
    server = app.server;
    db = app.db;
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(() => {
    server.close();
    db.close();
  });

  async function req(method, path, body = null, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(baseUrl + path, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }

  it('1. Registers a new user and logs in existing demo accounts', async () => {
    const reg = await req('POST', '/api/auth/register', {
      name: 'Kaviya S', email: 'kaviya@test.in', password: 'password123', area: 'Guindy'
    });
    assert.equal(reg.status, 201);
    assert.ok(reg.data.token);
    kaviyaToken = reg.data.token;

    const priya = await req('POST', '/api/auth/login', { email: 'priya@circloset.in', password: 'demo123' });
    assert.equal(priya.status, 200);
    priyaToken = priya.data.token;

    const karthik = await req('POST', '/api/auth/login', { email: 'karthik@circloset.in', password: 'demo123' });
    assert.equal(karthik.status, 200);
    karthikToken = karthik.data.token;

    const admin = await req('POST', '/api/auth/login', { email: 'admin@circloset.in', password: 'admin123' });
    assert.equal(admin.status, 200);
    adminToken = admin.data.token;
  });

  it('2. Rejects invalid login credentials', async () => {
    const res = await req('POST', '/api/auth/login', { email: 'priya@circloset.in', password: 'wrongpassword' });
    assert.equal(res.status, 401);
  });

  it('3. Enforces role-based access control on admin endpoints', async () => {
    const res = await req('PATCH', '/api/admin/settings', { fee: 5 }, kaviyaToken);
    assert.equal(res.status, 403);
  });

  it('4. Creates listing, prevents duplicate listing, and allows update', async () => {
    const create = await req('POST', '/api/items', {
      t: 'Kaviya Silk Saree', c: 'Sarees', s: 'Free', b: 'Nalli', area: 'Guindy', p: 500, d: 1500, occ: ['Wedding']
    }, kaviyaToken);
    assert.equal(create.status, 201);
    kaviyaItemId = create.data.id;

    const dup = await req('POST', '/api/items', {
      t: 'Kaviya Silk Saree', c: 'Sarees', s: 'Free', b: 'Nalli', area: 'Guindy', p: 500, d: 1500, occ: ['Wedding']
    }, kaviyaToken);
    assert.equal(dup.status, 409);

    const patch = await req('PATCH', `/api/items/${kaviyaItemId}`, { p: 550 }, kaviyaToken);
    assert.equal(patch.status, 200);
  });

  it('5. Supports wishlist toggle and custom collections', async () => {
    const w = await req('POST', '/api/wishlist/toggle', { itemId: kaviyaItemId }, priyaToken);
    assert.equal(w.status, 200);
    assert.equal(w.data.saved, true);

    const c = await req('POST', '/api/collections', { name: 'Wedding Collection' }, priyaToken);
    assert.equal(c.status, 201);
  });

  it('6. Prevents self-renting and enforces idempotency on booking creation', async () => {
    const selfBk = await req('POST', '/api/bookings', {
      itemId: kaviyaItemId, startDate: iso(10), endDate: iso(11)
    }, kaviyaToken);
    assert.equal(selfBk.status, 403);

    const idem = 'idem-booking-1';
    const b1 = await req('POST', '/api/bookings', {
      itemId: kaviyaItemId, startDate: iso(10), endDate: iso(11), idempotencyKey: idem
    }, priyaToken);
    const b2 = await req('POST', '/api/bookings', {
      itemId: kaviyaItemId, startDate: iso(10), endDate: iso(11), idempotencyKey: idem
    }, priyaToken);
    assert.equal(b1.status, 201);
    assert.equal(b2.data.booking.id, b1.data.booking.id);
    bookingId = b1.data.booking.id;
  });

  it('7. Prevents overlapping bookings including 1-day cleaning buffer', async () => {
    const overlap = await req('POST', '/api/bookings', {
      itemId: kaviyaItemId, startDate: iso(11), endDate: iso(12)
    }, karthikToken);
    assert.equal(overlap.status, 409);

    // Cleaning buffer (iso(12) is 1 day after iso(11))
    const bufferConflict = await req('POST', '/api/bookings', {
      itemId: kaviyaItemId, startDate: iso(12), endDate: iso(13)
    }, karthikToken);
    assert.equal(bufferConflict.status, 409);
  });

  it('8. Handles simultaneous booking attempts atomically (only 1 succeeds)', async () => {
    const [r1, r2] = await Promise.all([
      req('POST', '/api/bookings', { itemId: kaviyaItemId, startDate: iso(20), endDate: iso(21) }, priyaToken),
      req('POST', '/api/bookings', { itemId: kaviyaItemId, startDate: iso(20), endDate: iso(21) }, karthikToken)
    ]);
    const statuses = [r1.status, r2.status].sort();
    assert.deepEqual(statuses, [201, 409]);
  });

  it('9. Prevents deleting listing with active bookings', async () => {
    const del = await req('DELETE', `/api/items/${kaviyaItemId}`, null, kaviyaToken);
    assert.equal(del.status, 409);
  });

  it('10. Verifies payment, handles simulated failure, and prevents duplicate payment', async () => {
    const acc = await req('POST', `/api/bookings/${bookingId}/accept`, null, kaviyaToken);
    assert.equal(acc.status, 200);
    assert.equal(acc.data.booking.status, 'Payment Pending');

    const failPay = await req('POST', '/api/payments/create', {
      bookingId, simulateFail: true, idempotencyKey: 'pay-fail-1'
    }, priyaToken);
    assert.equal(failPay.status, 402);

    const okPay = await req('POST', '/api/payments/create', {
      bookingId, method: 'UPI', idempotencyKey: 'pay-ok-1'
    }, priyaToken);
    assert.equal(okPay.status, 200);
    assert.equal(okPay.data.booking.status, 'Confirmed');

    const dupPay = await req('POST', '/api/payments/create', {
      bookingId, method: 'UPI', idempotencyKey: 'pay-ok-2'
    }, priyaToken);
    assert.equal(dupPay.status, 400);
  });

  it('11. Enforces two-sided handover and return confirmation + deposit refund', async () => {
    // Renter cannot confirm receipt before lender confirms handover
    const prematureRenter = await req('POST', `/api/bookings/${bookingId}/handover`, null, priyaToken);
    assert.equal(prematureRenter.status, 400);

    const lenderHandover = await req('POST', `/api/bookings/${bookingId}/handover`, null, kaviyaToken);
    assert.equal(lenderHandover.status, 200);
    assert.equal(lenderHandover.data.booking.status, 'Picked Up');

    const renterReceipt = await req('POST', `/api/bookings/${bookingId}/handover`, null, priyaToken);
    assert.equal(renterReceipt.status, 200);
    assert.equal(renterReceipt.data.booking.status, 'Active');

    const renterReturn = await req('POST', `/api/bookings/${bookingId}/return`, null, priyaToken);
    assert.equal(renterReturn.status, 200);
    assert.equal(renterReturn.data.booking.status, 'Return Pending');

    const lenderReturn = await req('POST', `/api/bookings/${bookingId}/return`, null, kaviyaToken);
    assert.equal(lenderReturn.status, 200);
    assert.equal(lenderReturn.data.booking.status, 'Returned');

    const boot = await req('GET', '/api/bootstrap', null, priyaToken);
    assert.ok(boot.data.refunds.some(r => r.booking_id === bookingId && r.amount === 1500));
  });

  it('12. Expires stale reservations and releases dates', async () => {
    const expBk = await req('POST', '/api/bookings', {
      itemId: kaviyaItemId, startDate: iso(25), endDate: iso(26)
    }, karthikToken);
    assert.equal(expBk.status, 201);
    db.prepare('UPDATE bookings SET expires_at = ? WHERE id = ?').run(Date.now() - 1000, expBk.data.booking.id);
    const count = expireStaleBookings(db);
    assert.ok(count >= 1);

    const rebook = await req('POST', '/api/bookings', {
      itemId: kaviyaItemId, startDate: iso(25), endDate: iso(26)
    }, priyaToken);
    assert.equal(rebook.status, 201);
  });

  it('13. Enforces messaging participant access control and creates notifications', async () => {
    const th = await req('POST', '/api/threads', {
      peerId: 'me', itemId: kaviyaItemId, text: 'Hello Priya!'
    }, kaviyaToken);
    assert.equal(th.status, 201);
    const threadId = th.data.threadId;

    // Karthik (not a participant) cannot post to Kaviya-Priya thread
    const intruder = await req('POST', `/api/threads/${threadId}/messages`, { text: 'Snooping' }, karthikToken);
    assert.equal(intruder.status, 403);

    const priyaBoot = await req('GET', '/api/bootstrap', null, priyaToken);
    assert.ok(priyaBoot.data.notifs.some(n => n.type === 'message'));
  });

  it('14. Records admin actions in audit logs', async () => {
    const adm = await req('PATCH', '/api/admin/settings', { cleaningBufferDays: 1 }, adminToken);
    assert.equal(adm.status, 200);

    const boot = await req('GET', '/api/bootstrap', null, adminToken);
    assert.ok(boot.data.auditLogs.some(l => l.action === 'ADMIN_SETTINGS_UPDATED'));
  });
});
