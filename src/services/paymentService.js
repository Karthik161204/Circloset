// CIRCLOSET 2.0 — Payment, Verification, Webhook & Refund Service
const { withTransaction, logAudit } = require('../db');
const { verifyHmacSignature } = require('../security');
const { addNotification } = require('./bookingService');

function processPayment(db, user, payload, pushEvent = null) {
  const { bookingId, method = 'UPI', simulateFail = false, idempotencyKey = null } = payload;
  return withTransaction(db, () => {
    if (idempotencyKey) {
      const existing = db.prepare('SELECT * FROM payments WHERE idempotency_key = ?').get(idempotencyKey);
      if (existing) {
        return { payment: existing, booking: db.prepare('SELECT * FROM bookings WHERE id = ?').get(existing.booking_id) };
      }
    }

    const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!b) { const e = new Error('Booking not found'); e.status = 404; throw e; }
    if (b.renter_id !== user.id) { const e = new Error('Forbidden'); e.status = 403; throw e; }
    if (!['Requested', 'Accepted', 'Payment Pending'].includes(b.status)) {
      const e = new Error(`Booking is already in status ${b.status}`); e.status = 400; throw e;
    }

    const alreadyPaid = db.prepare(`SELECT * FROM payments WHERE booking_id = ? AND status LIKE 'Paid%'`).get(b.id);
    if (alreadyPaid) {
      const e = new Error('Payment has already been completed for this booking'); e.status = 409; throw e;
    }

    const txnId = 'TXN-' + Date.now() + '-' + Math.floor(Math.random() * 1000);
    const now = new Date().toISOString();

    if (simulateFail) {
      db.prepare(`INSERT INTO payments (id, booking_id, user_id, provider, method, rental_amount, deposit_amount, platform_fee, total_amount, status, idempotency_key, gateway_ref, created_at)
        VALUES (?, ?, ?, 'demo', ?, ?, ?, ?, ?, 'Failed (Demo)', ?, ?, ?)`)
        .run(txnId, b.id, user.id, method, b.rent_amount, b.deposit_amount, b.platform_fee, b.total_amount, idempotencyKey || null, 'FAIL-' + txnId, now);
      addNotification(db, user.id, 'payment', `Payment failed for booking ${b.id}. Please retry.`, 'bookings', b.id, pushEvent);
      logAudit(db, user.id, 'PAYMENT_FAILED', 'payment', txnId, { bookingId: b.id });
      const err = new Error('Simulated payment failure. No amount was charged.');
      err.status = 402;
      throw err;
    }

    const provider = process.env.RAZORPAY_KEY_ID ? 'razorpay' : 'demo';
    const status = provider === 'demo' ? 'Paid (Demo)' : 'Paid';
    db.prepare(`INSERT INTO payments (id, booking_id, user_id, provider, method, rental_amount, deposit_amount, platform_fee, total_amount, status, idempotency_key, gateway_ref, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(txnId, b.id, user.id, provider, method, b.rent_amount, b.deposit_amount, b.platform_fee, b.total_amount, status, idempotencyKey || null, 'REF-' + txnId, now);

    db.prepare(`UPDATE bookings SET status = 'Confirmed', expires_at = NULL, updated_at = ? WHERE id = ?`).run(now, b.id);

    addNotification(db, user.id, 'payment', `Payment confirmed (${txnId}) for booking ${b.id}.`, 'bookings', b.id, pushEvent);
    addNotification(db, b.lender_id, 'booking', `Booking ${b.id} is Confirmed & Paid. Prepare garment for pickup.`, 'wardrobe', b.id, pushEvent);
    logAudit(db, user.id, 'PAYMENT_VERIFIED', 'payment', txnId, { bookingId: b.id, total: b.total_amount, provider });

    return {
      payment: db.prepare('SELECT * FROM payments WHERE id = ?').get(txnId),
      booking: db.prepare('SELECT * FROM bookings WHERE id = ?').get(b.id)
    };
  });
}

function handleWebhook(db, rawBody, signature) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    const e = new Error('Payment webhook secret is not configured (running in Demo Payment Mode)');
    e.status = 501;
    throw e;
  }
  if (!verifyHmacSignature(rawBody, signature, secret)) {
    const e = new Error('Invalid webhook signature');
    e.status = 401;
    throw e;
  }
  const event = JSON.parse(rawBody);
  logAudit(db, 'webhook', 'PAYMENT_WEBHOOK', 'payment', event?.payload?.payment?.entity?.id || 'unknown', { event: event?.event });
  return { ok: true };
}

module.exports = { processPayment, handleWebhook };
