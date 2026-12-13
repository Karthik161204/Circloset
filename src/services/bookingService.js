// CIRCLOSET 2.0 — Concurrency-Safe Booking, Handover, Cancellation & Late-Return Service
const { withTransaction, logAudit, iso, DEFAULT_CFG } = require('../db');
const { isValidIsoDate, sanitizeText } = require('../security');

const BLOCKING_STATUSES = [
  'Requested', 'Accepted', 'Payment Pending', 'Confirmed',
  'Ready for Pickup', 'Picked Up', 'Active', 'Return Pending'
];

function getCfg(db) {
  const row = db.prepare('SELECT value FROM system_settings WHERE key = ?').get('cfg');
  if (!row) return { ...DEFAULT_CFG };
  try { return { ...DEFAULT_CFG, ...JSON.parse(row.value) }; } catch { return { ...DEFAULT_CFG }; }
}

function addDays(dateStr, n) {
  const d = new Date(dateStr + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function daysBetween(startStr, endStr) {
  const a = new Date(startStr + 'T00:00:00Z').getTime();
  const b = new Date(endStr + 'T00:00:00Z').getTime();
  return Math.round((b - a) / 86400000) + 1;
}

function addNotification(db, userId, type, message, linkRoute = 'bookings', linkParam = '', pushEvent = null) {
  const now = new Date().toISOString();
  const info = db.prepare('INSERT INTO notifications (user_id, type, message, link_route, link_param, is_read, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)')
    .run(userId, type, message, linkRoute, String(linkParam || ''), now);
  if (pushEvent) {
    pushEvent(userId, 'notification', { id: info.lastInsertRowid, type, message, linkRoute, linkParam, createdAt: now });
  }
}

function expireStaleBookings(db, pushEvent = null) {
  const nowMs = Date.now();
  const stale = db.prepare(`SELECT * FROM bookings WHERE status IN ('Requested','Payment Pending') AND expires_at IS NOT NULL AND expires_at <= ?`).all(nowMs);
  if (!stale.length) return 0;
  const nowIso = new Date().toISOString();
  withTransaction(db, () => {
    for (const b of stale) {
      db.prepare(`UPDATE bookings SET status = 'Expired', updated_at = ? WHERE id = ?`).run(nowIso, b.id);
      addNotification(db, b.renter_id, 'booking', `Booking ${b.id} expired and reserved dates were released.`, 'bookings', b.id, pushEvent);
      logAudit(db, 'system', 'BOOKING_EXPIRED', 'booking', b.id);
    }
  });
  return stale.length;
}

function checkAvailability(db, itemId, startDate, endDate, excludeBookingId = null) {
  const item = db.prepare('SELECT * FROM clothing_listings WHERE id = ?').get(itemId);
  if (!item || !item.is_live || item.is_paused || !item.is_approved) {
    return { available: false, reason: 'Listing is currently unavailable' };
  }
  const blocked = JSON.parse(item.blocked_ranges || '[]');
  for (const [bs, be] of blocked) {
    if (startDate <= be && endDate >= bs) {
      return { available: false, reason: `Blocked dates (${bs} to ${be})` };
    }
  }
  const cfg = getCfg(db);
  const buffer = Math.max(0, Number(cfg.cleaningBufferDays) || 0);
  const placeholders = BLOCKING_STATUSES.map(() => '?').join(',');
  const existing = db.prepare(`SELECT id, start_date, end_date FROM bookings WHERE item_id = ? AND status IN (${placeholders})`).all(itemId, ...BLOCKING_STATUSES);
  for (const b of existing) {
    if (excludeBookingId && b.id === excludeBookingId) continue;
    const bEndWithBuf = addDays(b.end_date, buffer);
    const reqEndWithBuf = addDays(endDate, buffer);
    if (startDate <= bEndWithBuf && reqEndWithBuf >= b.start_date) {
      return { available: false, reason: `Overlaps existing booking or cleaning buffer (${b.start_date} to ${bEndWithBuf})` };
    }
  }
  return { available: true, item };
}

function calculatePricing(item, user, days, fulfillment, cfg) {
  const rent = item.price_per_day * days;
  const rate = user.plus_member ? cfg.feePlus : cfg.fee;
  const platformFee = Math.round(rent * rate / 100);
  const deliveryFee = fulfillment === 'delivery' && !user.plus_member ? cfg.del : 0;
  const deposit = item.deposit_amount;
  return { rent, platformFee, deliveryFee, deposit, total: rent + platformFee + deliveryFee + deposit, rate };
}

function createBooking(db, renter, payload, pushEvent = null) {
  const { itemId, startDate, endDate, fulfillment = 'pickup', pickupSlot = '10:00 AM - 12:00 PM', idempotencyKey = null } = payload;
  if (!isValidIsoDate(startDate) || !isValidIsoDate(endDate)) {
    const e = new Error('Invalid start or end date'); e.status = 400; throw e;
  }
  if (startDate < iso(0) || endDate < startDate) {
    const e = new Error('Rental dates must be from today onwards and end date >= start date'); e.status = 400; throw e;
  }
  const days = daysBetween(startDate, endDate);
  if (days < 1 || days > 30) {
    const e = new Error('Rental duration must be between 1 and 30 days'); e.status = 400; throw e;
  }

  expireStaleBookings(db, pushEvent);

  return withTransaction(db, () => {
    if (idempotencyKey) {
      const dup = db.prepare('SELECT * FROM bookings WHERE idempotency_key = ?').get(idempotencyKey);
      if (dup) return dup;
    }

    const avail = checkAvailability(db, Number(itemId), startDate, endDate);
    if (!avail.available) {
      const e = new Error(avail.reason); e.status = 409; throw e;
    }
    const item = avail.item;
    if (item.owner_id === renter.id) {
      const e = new Error('You cannot rent your own listing'); e.status = 403; throw e;
    }

    const cfg = getCfg(db);
    const pricing = calculatePricing(item, renter, days, fulfillment, cfg);
    const id = 'CC-' + (24300 + db.prepare('SELECT COUNT(*) AS c FROM bookings').get().c + Math.floor(Math.random() * 90));
    const now = new Date().toISOString();
    const expiresAt = Date.now() + (cfg.bookingExpiryMinutes || 30) * 60000;

    db.prepare(`INSERT INTO bookings
      (id, item_id, renter_id, lender_id, start_date, end_date, days, rent_amount, platform_fee, delivery_fee, deposit_amount, total_amount, fulfillment, pickup_slot, status, idempotency_key, expires_at, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Requested', ?, ?, ?, ?)`)
      .run(id, item.id, renter.id, item.owner_id, startDate, endDate, days, pricing.rent, pricing.platformFee, pricing.deliveryFee, pricing.deposit, pricing.total, fulfillment === 'delivery' ? 'delivery' : 'pickup', sanitizeText(pickupSlot, 60), idempotencyKey || null, expiresAt, now, now);

    addNotification(db, item.owner_id, 'request', `${renter.name} requested "${item.title}" (${startDate} to ${endDate})`, 'wardrobe', id, pushEvent);
    addNotification(db, renter.id, 'booking', `Booking request ${id} submitted for "${item.title}"`, 'bookings', id, pushEvent);
    logAudit(db, renter.id, 'BOOKING_CREATED', 'booking', id, { itemId: item.id, startDate, endDate, total: pricing.total });

    return db.prepare('SELECT * FROM bookings WHERE id = ?').get(id);
  });
}

function acceptBooking(db, lender, bookingId, pushEvent = null) {
  return withTransaction(db, () => {
    const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!b) { const e = new Error('Booking not found'); e.status = 404; throw e; }
    if (b.lender_id !== lender.id && lender.role !== 'Admin') { const e = new Error('Forbidden'); e.status = 403; throw e; }
    if (b.status !== 'Requested') { const e = new Error(`Cannot accept booking in status ${b.status}`); e.status = 400; throw e; }

    const avail = checkAvailability(db, b.item_id, b.start_date, b.end_date, b.id);
    if (!avail.available) { const e = new Error(avail.reason); e.status = 409; throw e; }

    const cfg = getCfg(db);
    const now = new Date().toISOString();
    const payExpires = Date.now() + (cfg.bookingExpiryMinutes || 30) * 60000;
    db.prepare(`UPDATE bookings SET status = 'Payment Pending', expires_at = ?, updated_at = ? WHERE id = ?`).run(payExpires, now, b.id);
    addNotification(db, b.renter_id, 'booking', `Booking ${b.id} accepted! Complete payment within ${cfg.bookingExpiryMinutes || 30} mins to confirm.`, 'bookings', b.id, pushEvent);
    logAudit(db, lender.id, 'BOOKING_ACCEPTED', 'booking', b.id);
    return db.prepare('SELECT * FROM bookings WHERE id = ?').get(b.id);
  });
}

function rejectBooking(db, lender, bookingId, pushEvent = null) {
  return withTransaction(db, () => {
    const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!b) { const e = new Error('Booking not found'); e.status = 404; throw e; }
    if (b.lender_id !== lender.id && lender.role !== 'Admin') { const e = new Error('Forbidden'); e.status = 403; throw e; }
    if (!['Requested', 'Accepted', 'Payment Pending'].includes(b.status)) {
      const e = new Error(`Cannot reject booking in status ${b.status}`); e.status = 400; throw e;
    }
    const now = new Date().toISOString();
    db.prepare(`UPDATE bookings SET status = 'Rejected', updated_at = ? WHERE id = ?`).run(now, b.id);
    addNotification(db, b.renter_id, 'booking', `Booking ${b.id} was declined by the lender.`, 'bookings', b.id, pushEvent);
    logAudit(db, lender.id, 'BOOKING_REJECTED', 'booking', b.id);
    return db.prepare('SELECT * FROM bookings WHERE id = ?').get(b.id);
  });
}

function cancelBooking(db, actor, bookingId, pushEvent = null) {
  return withTransaction(db, () => {
    const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!b) { const e = new Error('Booking not found'); e.status = 404; throw e; }
    const isRenter = b.renter_id === actor.id;
    const isLender = b.lender_id === actor.id;
    if (!isRenter && !isLender && actor.role !== 'Admin') { const e = new Error('Forbidden'); e.status = 403; throw e; }
    if (!['Requested', 'Accepted', 'Payment Pending', 'Confirmed', 'Ready for Pickup'].includes(b.status)) {
      const e = new Error(`Cannot cancel booking in status ${b.status}`); e.status = 400; throw e;
    }

    const cfg = getCfg(db);
    const paid = db.prepare(`SELECT * FROM payments WHERE booking_id = ? AND status LIKE 'Paid%'`).get(b.id);
    let cancellationFee = 0;
    let refundAmount = 0;
    if (paid) {
      const hoursUntilStart = (new Date(b.start_date + 'T09:00:00Z').getTime() - Date.now()) / 3600000;
      if (isRenter && hoursUntilStart < (cfg.cancellationWindowHours || 24)) {
        cancellationFee = Math.round(b.rent_amount * (cfg.lateCancellationFeePct || 20) / 100);
      }
      refundAmount = Math.max(0, paid.total_amount - cancellationFee);
      if (refundAmount > 0) {
        const refId = 'REF-' + Date.now() + '-' + Math.floor(Math.random() * 100);
        db.prepare('INSERT INTO refunds (id, booking_id, payment_id, user_id, amount, reason, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .run(refId, b.id, paid.id, b.renter_id, refundAmount, isLender ? 'Cancelled by lender (100% refund)' : 'Booking cancelled', 'Processed (Demo)', new Date().toISOString());
      }
    }

    const now = new Date().toISOString();
    db.prepare(`UPDATE bookings SET status = 'Cancelled', cancellation_fee = ?, updated_at = ? WHERE id = ?`).run(cancellationFee, now, b.id);
    const otherId = isRenter ? b.lender_id : b.renter_id;
    addNotification(db, otherId, 'booking', `Booking ${b.id} was cancelled.${refundAmount ? ` Refund: ₹${refundAmount}.` : ''}`, 'bookings', b.id, pushEvent);
    logAudit(db, actor.id, 'BOOKING_CANCELLED', 'booking', b.id, { cancellationFee, refundAmount });
    return { booking: db.prepare('SELECT * FROM bookings WHERE id = ?').get(b.id), cancellationFee, refundAmount };
  });
}

// Two-sided physical handover confirmation
function confirmHandover(db, actor, bookingId, pushEvent = null) {
  return withTransaction(db, () => {
    const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!b) { const e = new Error('Booking not found'); e.status = 404; throw e; }
    const isLender = b.lender_id === actor.id;
    const isRenter = b.renter_id === actor.id;
    if (!isLender && !isRenter) { const e = new Error('Forbidden'); e.status = 403; throw e; }

    const now = new Date().toISOString();
    if (isLender) {
      if (!['Confirmed', 'Ready for Pickup'].includes(b.status)) {
        const e = new Error(`Lender cannot confirm handover in status ${b.status}`); e.status = 400; throw e;
      }
      db.prepare(`UPDATE bookings SET lender_handover_ok = 1, status = 'Picked Up', updated_at = ? WHERE id = ?`).run(now, b.id);
      addNotification(db, b.renter_id, 'booking', `Lender handed over item for ${b.id}. Please confirm receipt.`, 'bookings', b.id, pushEvent);
      logAudit(db, actor.id, 'LENDER_HANDOVER_CONFIRMED', 'booking', b.id);
    } else {
      if (!['Picked Up', 'Confirmed', 'Ready for Pickup'].includes(b.status) || !b.lender_handover_ok) {
        const e = new Error('Lender must confirm handover first before renter confirms receipt'); e.status = 400; throw e;
      }
      db.prepare(`UPDATE bookings SET renter_receipt_ok = 1, status = 'Active', updated_at = ? WHERE id = ?`).run(now, b.id);
      addNotification(db, b.lender_id, 'booking', `Renter confirmed receipt for ${b.id}. Rental is now Active.`, 'wardrobe', b.id, pushEvent);
      logAudit(db, actor.id, 'RENTER_RECEIPT_CONFIRMED', 'booking', b.id);
    }
    return db.prepare('SELECT * FROM bookings WHERE id = ?').get(b.id);
  });
}

// Two-sided physical return confirmation + automatic late-return fee & deposit refund
function confirmReturn(db, actor, bookingId, pushEvent = null) {
  return withTransaction(db, () => {
    const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(bookingId);
    if (!b) { const e = new Error('Booking not found'); e.status = 404; throw e; }
    const isLender = b.lender_id === actor.id;
    const isRenter = b.renter_id === actor.id;
    if (!isLender && !isRenter) { const e = new Error('Forbidden'); e.status = 403; throw e; }

    const now = new Date().toISOString();
    if (isRenter) {
      if (!['Active', 'Picked Up'].includes(b.status)) {
        const e = new Error(`Renter cannot initiate return in status ${b.status}`); e.status = 400; throw e;
      }
      db.prepare(`UPDATE bookings SET renter_return_ok = 1, status = 'Return Pending', updated_at = ? WHERE id = ?`).run(now, b.id);
      addNotification(db, b.lender_id, 'booking', `Renter initiated return for ${b.id}. Please confirm receipt of clothing.`, 'wardrobe', b.id, pushEvent);
      logAudit(db, actor.id, 'RENTER_RETURN_INITIATED', 'booking', b.id);
    } else {
      if (b.status !== 'Return Pending' || !b.renter_return_ok) {
        const e = new Error('Renter must initiate return before lender confirms receipt'); e.status = 400; throw e;
      }
      const cfg = getCfg(db);
      const today = iso(0);
      let lateDays = 0;
      if (today > b.end_date) {
        lateDays = daysBetween(b.end_date, today) - 1;
      }
      const dailyRent = Math.round(b.rent_amount / Math.max(1, b.days));
      const lateFee = Math.min(b.deposit_amount, lateDays * Math.round(dailyRent * (cfg.lateReturnFeePerDayPct || 100) / 100));
      const depositRefund = Math.max(0, b.deposit_amount - lateFee);

      db.prepare(`UPDATE bookings SET lender_return_ok = 1, status = 'Returned', late_fee = ?, updated_at = ? WHERE id = ?`).run(lateFee, now, b.id);
      db.prepare('UPDATE clothing_listings SET rental_count = rental_count + 1 WHERE id = ?').run(b.item_id);

      const paid = db.prepare(`SELECT * FROM payments WHERE booking_id = ? AND status LIKE 'Paid%'`).get(b.id);
      if (depositRefund > 0) {
        db.prepare('INSERT INTO refunds (id, booking_id, payment_id, user_id, amount, reason, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
          .run('REF-' + Date.now(), b.id, paid?.id || null, b.renter_id, depositRefund, lateFee > 0 ? `Deposit refund minus ₹${lateFee} late fee (${lateDays}d)` : 'Full security deposit refund', 'Processed (Demo)', now);
      }
      db.prepare('INSERT INTO payouts (id, booking_id, lender_id, amount, status, created_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run('PAYOUT-' + Date.now(), b.id, b.lender_id, b.rent_amount + lateFee, 'Released (Demo)', now);

      addNotification(db, b.renter_id, 'booking', `Return completed for ${b.id}! Deposit refund: ₹${depositRefund}.`, 'bookings', b.id, pushEvent);
      logAudit(db, actor.id, 'LENDER_RETURN_CONFIRMED', 'booking', b.id, { lateDays, lateFee, depositRefund });
    }
    return db.prepare('SELECT * FROM bookings WHERE id = ?').get(b.id);
  });
}

module.exports = {
  BLOCKING_STATUSES,
  getCfg,
  addDays,
  daysBetween,
  addNotification,
  expireStaleBookings,
  checkAvailability,
  calculatePricing,
  createBooking,
  acceptBooking,
  rejectBooking,
  cancelBooking,
  confirmHandover,
  confirmReturn
};
