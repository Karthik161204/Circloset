// CIRCLOSET 2.0 — Auth, Checkout, Bookings, Wishlist, Messaging, Referrals, Impact & Profile

function loginPg() {
  const reg = T.regMode;
  return `
    <div style="max-width:440px;margin:24px auto">
      <div class="card" style="padding:30px">
        <div class="logo" style="margin-bottom:8px"><span class="logo-mark">C</span> CIRCLOSET</div>
        <h2>${reg ? 'Create your account' : 'Sign in to CIRCLOSET'}</h2>
        <p class="mu mb">Every member account can both <b>rent</b> outfits and <b>lend</b> from their wardrobe.</p>
        ${reg ? `<div class="mb"><label for="rg-name">Full Name</label><input id="rg-name" placeholder="e.g. Kavya Sundar"></div>` : ''}
        <div class="mb">
          <label for="em">Email</label>
          <input id="em" type="email" value="${reg ? '' : 'priya@circloset.in'}" placeholder="you@example.com" autocomplete="username">
        </div>
        <div class="mb">
          <label for="pw">Password</label>
          <input id="pw" type="password" value="${reg ? '' : 'demo123'}" placeholder="••••••••" autocomplete="current-password" onkeydown="if(event.key==='Enter')${reg ? 'doRegister()' : 'doLogin()'}">
        </div>
        ${reg ? `<div class="mb"><label for="rg-area">Chennai Locality</label><select id="rg-area">${Object.keys(AREAS).map(a => `<option>${a}</option>`).join('')}</select></div>` : ''}
        <div id="le" class="err" role="alert"></div>
        <button class="btn w" style="margin-top:12px" onclick="${reg ? 'doRegister()' : 'doLogin()'}">${reg ? 'Create Account' : 'Sign In'}</button>
        ${!reg ? `
          <div class="row" style="margin-top:12px">
            <button class="btn o s" style="flex:1" onclick="$('#em').value='priya@circloset.in';$('#pw').value='demo123';doLogin()">Demo Member</button>
            <button class="btn o s" style="flex:1" onclick="$('#em').value='admin@circloset.in';$('#pw').value='admin123';doLogin()">Demo Admin</button>
          </div>
          <p class="mu" style="margin-top:12px;font-size:12.5px">Demo: <code>priya@circloset.in / demo123</code> · <code>karthik@circloset.in / demo123</code> · <code>admin@circloset.in / admin123</code></p>` : ''}
        <div style="margin-top:14px;text-align:center;font-size:13.5px">
          <a href="#" onclick="T.regMode=!T.regMode;render(1);return false">${reg ? 'Already have an account? Sign in' : 'New to CIRCLOSET? Create an account'}</a>
        </div>
      </div>
    </div>`;
}

async function doRegister() {
  const name = ($('#rg-name')?.value || '').trim();
  const e = ($('#em')?.value || '').trim().toLowerCase();
  const p = $('#pw')?.value || '';
  const area = $('#rg-area')?.value || 'Velachery';
  if (name.length < 2) { $('#le').textContent = 'Please enter your full name.'; return; }
  if (!/^\S+@\S+\.\S+$/.test(e)) { $('#le').textContent = 'Please enter a valid email address.'; return; }
  if (p.length < 6) { $('#le').textContent = 'Password must be at least 6 characters.'; return; }
  try {
    const res = await apiFetch('/api/auth/register', { method: 'POST', body: { name, email: e, password: p, area } });
    _csrfToken = res.csrfToken;
    S.user = 'me';
    S.mode = 'rent';
    T.regMode = false;
    await hydrateFromServer(false);
    go(T.nextRoute || 'home');
    T.nextRoute = null;
    toast('Account created! Welcome, ' + name);
  } catch (err) {
    $('#le').textContent = err.message;
  }
}

async function doLogin() {
  const e = ($('#em')?.value || '').trim().toLowerCase();
  const p = $('#pw')?.value || '';
  if (!/^\S+@\S+\.\S+$/.test(e)) { $('#le').textContent = 'Please enter a valid email address.'; return; }
  try {
    const res = await apiFetch('/api/auth/login', { method: 'POST', body: { email: e, password: p } });
    _csrfToken = res.csrfToken;
    S.user = res.user.role === 'Admin' ? 'admin' : 'me';
    S.mode = 'rent';
    await hydrateFromServer(false);
    go(res.user.role === 'Admin' ? 'admin' : (T.nextRoute || 'home'));
    T.nextRoute = null;
    toast('Welcome back, ' + res.user.name);
  } catch (err) {
    $('#le').textContent = err.message;
  }
}

function calcCost(it, days, ful, useCredits = false) {
  const rent = it.p * days;
  const rate = S.me.plus ? S.cfg.feePlus : S.cfg.fee;
  const fee = Math.round(rent * rate / 100);
  const del = ful === 'delivery' && !S.me.plus ? S.cfg.del : 0;
  const creditUsed = useCredits ? Math.min(S.me.credits || 0, rent) : 0;
  return { rent, fee, del, dep: it.d, creditUsed, total: rent + fee + del + it.d - creditUsed, rate };
}

function startCo(id) {
  if (!requireAuth('item', id)) return;
  const it = S.items.find(i => i.id == id);
  if (it && (it.ownerId === S.me.id || it.o === S.me.name)) {
    toast('You cannot rent your own listing');
    return;
  }
  const sl = S.sel[id] || { s: S.q.start, d: S.q.days };
  if (!avail(it, sl.s, addd(sl.s, sl.d - 1))) { toast('Selected dates are no longer available'); return; }
  T.co = { id, ful: 'pickup', slot: '10:00 AM - 12:00 PM', ag: false, fail: false, idemKey: 'bk-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7), err: '' };
  go('checkout', id);
}

function checkout() {
  const c = T.co;
  if (!c) { go('explore'); return ''; }
  const it = S.items.find(i => i.id == c.id);
  const sl = S.sel[c.id] || { s: S.q.start, d: S.q.days };
  const k = calcCost(it, sl.d, c.ful, false);
  const e = addd(sl.s, sl.d - 1);
  const cfg = S.cfg || {};
  return `
    ${stepper(3)}
    <h2>Checkout &amp; Policy Review</h2>
    <div class="g2" style="align-items:start">
      <div>
        <div class="card mb">
          <h3>Pickup or Delivery</h3>
          <div style="margin-top:10px;display:grid;gap:8px">
            <label style="font-weight:500"><input type="radio" name="fu" ${c.ful === 'pickup' ? 'checked' : ''} onchange="T.co.ful='pickup';render(1)"> Public Meetup Point (${esc(PICK[it.area] || it.area)}) — Free</label>
            <label style="font-weight:500"><input type="radio" name="fu" ${c.ful === 'delivery' ? 'checked' : ''} onchange="T.co.ful='delivery';render(1)"> Doorstep Delivery — ${S.me.plus ? '<b>Free with Plus</b>' : fmt(S.cfg.del)}</label>
          </div>
          <div style="margin-top:12px">
            <label for="pk-slot">Preferred Handover Time Slot</label>
            <select id="pk-slot" onchange="T.co.slot=this.value">
              ${['10:00 AM - 12:00 PM', '12:00 PM - 3:00 PM', '4:00 PM - 7:00 PM'].map(s => `<option ${c.slot === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="card mb">
          <h3>Cancellation &amp; Late-Return Policy</h3>
          <ul class="mu" style="padding-left:18px;margin-top:8px;display:grid;gap:4px">
            <li>Free cancellation up to <b>${cfg.cancellationWindowHours || 24} hours</b> before rental start.</li>
            <li>Late cancellations incur a <b>${cfg.lateCancellationFeePct || 20}%</b> fee on rental amount.</li>
            <li>Late returns incur <b>${cfg.lateReturnFeePerDayPct || 100}%</b> of daily rent per overdue day, deducted from the security deposit.</li>
            <li>${cfg.cleaningBufferDays || 1}-day cleaning buffer is automatically enforced between rentals.</li>
          </ul>
        </div>
        <div class="card mb">
          <h3>Demo Payment Mode</h3>
          <p class="mu mb">Live payment gateway keys are not configured. No real card or UPI charge occurs.</p>
          <select id="pm" aria-label="Payment method"><option>UPI</option><option>Debit / Credit Card</option><option>Net Banking</option></select>
          <label style="font-weight:500;margin-top:12px"><input type="checkbox" ${c.fail ? 'checked' : ''} onchange="T.co.fail=this.checked"> Simulate payment failure</label>
        </div>
        <label style="font-weight:500"><input type="checkbox" id="ag" ${c.ag ? 'checked' : ''} onchange="T.co.ag=this.checked"> I agree to the rental agreement, return deadline (${df(e)}, 8:00 PM), and cancellation/late-return policies.</label>
        <div class="err" id="ce">${esc(c.err)}</div>
      </div>

      <div class="card">
        <div class="row mb" style="align-items:flex-start;flex-wrap:nowrap">
          <div style="width:82px;aspect-ratio:5/6;border-radius:10px;overflow:hidden;flex:none">${art(it, 0)}</div>
          <div><b>${esc(it.t)}</b><div class="mu">${dfl(sl.s)}${sl.d > 1 ? ' – ' + df(e) : ''} · ${sl.d} day${sl.d > 1 ? 's' : ''}</div></div>
        </div>
        <table>
          <tr><td>Rental (${fmt(it.p)} × ${sl.d})</td><td align="right">${fmt(k.rent)}</td></tr>
          <tr><td>Platform fee (${k.rate}%)</td><td align="right">${fmt(k.fee)}</td></tr>
          <tr><td>Delivery</td><td align="right">${k.del ? fmt(k.del) : 'Free'}</td></tr>
          <tr><td><b>Refundable Security Deposit</b><div class="mu">Tracked separately &amp; refunded after return</div></td><td align="right"><b style="color:var(--green)">${fmt(k.dep)}</b></td></tr>
          <tr><td class="big">Total</td><td align="right" class="big">${fmt(k.total)}</td></tr>
        </table>
        <button class="btn w" id="pb" style="margin-top:12px" onclick="pay()">Request &amp; Pay (Demo) · ${fmt(k.total)}</button>
      </div>
    </div>`;
}

async function pay() {
  const c = T.co, it = S.items.find(i => i.id == c.id), sl = S.sel[c.id] || { s: S.q.start, d: S.q.days };
  if (!$('#ag').checked) { T.co.err = 'Please accept the rental agreement to continue.'; render(1); return; }
  const btn = $('#pb');
  btn.disabled = true; btn.textContent = 'Submitting & verifying...';
  const e = addd(sl.s, sl.d - 1);
  try {
    const bkRes = await apiFetch('/api/bookings', {
      method: 'POST',
      body: { itemId: it.id, startDate: sl.s, endDate: e, fulfillment: c.ful, pickupSlot: c.slot, idempotencyKey: c.idemKey }
    });
    const bookingId = bkRes.booking.id;
    const payRes = await apiFetch('/api/payments/create', {
      method: 'POST',
      body: { bookingId, method: $('#pm')?.value || 'UPI', simulateFail: !!c.fail, idempotencyKey: 'pay-' + c.idemKey }
    });
    T.co = null;
    await hydrateFromServer(false);
    go('confirm', payRes.booking.id);
  } catch (err) {
    T.co.err = err.message;
    T.co.ag = true;
    if (btn) { btn.disabled = false; btn.textContent = 'Retry Payment'; }
    render(1);
  }
}

function confirm() {
  const b = S.bookings.find(x => x.id === S.param);
  if (!b) { go('bookings'); return ''; }
  const it = S.items.find(i => i.id === b.item), o = ownerInfo(it);
  return `
    ${stepper(4)}
    <div class="card" style="max-width:640px;margin:0 auto">
      <div style="text-align:center" class="mb">
        <span class="pill" style="font-size:14px">✓ Booking Request Submitted</span>
        <h2 style="margin-top:10px">${esc(it.t)}</h2>
        <p class="mu">Booking ID <b>${b.id}</b> · Status: <b>${b.status}</b></p>
      </div>
      <table>
        <tr><td>Rental period</td><td align="right">${dfl(b.start)} – ${dfl(b.end)}</td></tr>
        <tr><td>Return deadline</td><td align="right">${df(b.end)}, 8:00 PM</td></tr>
        <tr><td>Handoff</td><td align="right">${b.ful === 'delivery' ? 'Doorstep delivery' : esc(PICK[it.area] || it.area)}</td></tr>
        <tr><td>Lender</td><td align="right">${esc(o.n)}</td></tr>
        <tr><td>Refundable deposit</td><td align="right" style="color:var(--green)"><b>${fmt(b.dep)}</b></td></tr>
        <tr><td>Total</td><td align="right"><b>${fmt(b.total)}</b></td></tr>
      </table>
      <div class="row" style="margin-top:16px">
        <button class="btn" onclick="go('bookings')">Track Booking</button>
        <button class="btn o" onclick="go('explore')">Continue Browsing</button>
      </div>
    </div>`;
}

function bcard(b, ownerView = false) {
  const it = S.items.find(i => i.id === b.item);
  if (!it) return '';
  const daysLeft = nd(iso(0), b.end) - 1;
  const dueSoon = ['Picked Up', 'Active', 'Return Pending'].includes(b.status) && b.end <= iso(1);

  let actions = '';
  if (ownerView) {
    if (b.status === 'Requested') {
      actions = `<button class="btn s g" onclick="bkAction('${b.id}','accept')">Accept</button>
                 <button class="btn s o" onclick="bkAction('${b.id}','reject')">Reject</button>`;
    } else if (['Confirmed', 'Ready for Pickup'].includes(b.status) && !b.lenderHandoverOk) {
      actions = `<button class="btn s" onclick="bkAction('${b.id}','handover')">Confirm Handover to Renter</button>`;
    } else if (b.status === 'Return Pending' && b.renterReturnOk && !b.lenderReturnOk) {
      actions = `<button class="btn s g" onclick="bkAction('${b.id}','return')">Confirm Return Received &amp; Refund</button>`;
    }
  } else {
    if (b.status === 'Payment Pending') {
      actions += `<button class="btn s g" onclick="retryBkPay('${b.id}')">Complete Payment (Demo)</button> `;
    }
    if (['Requested', 'Accepted', 'Payment Pending', 'Confirmed', 'Ready for Pickup'].includes(b.status)) {
      actions += `<button class="btn s o" onclick="bkAction('${b.id}','cancel')">Cancel Booking</button> `;
    }
    if (b.status === 'Picked Up' && b.lenderHandoverOk && !b.renterReceiptOk) {
      actions += `<button class="btn s" onclick="bkAction('${b.id}','handover')">Confirm Receipt of Garment</button> `;
    } else if (['Active', 'Picked Up'].includes(b.status) && b.renterReceiptOk && !b.renterReturnOk) {
      actions += `<button class="btn s" onclick="bkAction('${b.id}','return')">Initiate Return</button> `;
    }
    actions += `<button class="btn s o" onclick="openReportModal('Booking','${b.id}','${esc(it.t)}')">${ic('flag')} Report Issue</button>`;
  }

  const canReview = !ownerView && b.status === 'Returned' && !b.rv;
  const reviewBox = canReview ? `
    <div class="card" style="margin-top:12px;background:var(--cream);box-shadow:none">
      <b>Rate & Review this completed rental</b>
      <div class="row" style="margin:8px 0">
        <select id="rv-st-${b.id}" style="width:auto">
          <option value="5">★★★★★ (5)</option><option value="4">★★★★ (4)</option>
          <option value="3">★★★ (3)</option><option value="2">★★ (2)</option><option value="1">★ (1)</option>
        </select>
        <input id="rv-tx-${b.id}" style="flex:1" placeholder="How was the fit, cleanliness, and handoff?">
        <button class="btn s" onclick="submitReview('${b.id}')">Submit Review</button>
      </div>
    </div>` : '';

  return `
    <div class="card mb">
      <div class="row" style="align-items:flex-start;flex-wrap:nowrap">
        <div style="width:88px;aspect-ratio:5/6;border-radius:10px;overflow:hidden;flex:none;cursor:pointer" onclick="go('item',${it.id})">${art(it, 0)}</div>
        <div style="flex:1">
          <div class="row sp">
            <b>${esc(it.t)}</b>
            <span class="pill ${['Rejected', 'Cancelled'].includes(b.status) ? 'w' : b.status === 'Returned' ? '' : 'gold'}">${esc(b.status)}</span>
          </div>
          <div class="mu">${b.id} · ${dfl(b.start)} – ${df(b.end)} · ${ownerView ? 'Renter: ' + esc(b.renter) : 'Lender: ' + esc(ownerInfo(it).n)}</div>
          <div class="mu">${ownerView ? 'Your earning: ' + fmt(b.rent) : 'Total: ' + fmt(b.total) + ' · Deposit: ' + fmt(b.dep)}</div>
        </div>
      </div>
      ${stepBar(b.status)}
      ${dueSoon ? `<div class="al mb">Return reminder: due ${b.end === iso(0) ? 'today' : df(b.end)} by 8:00 PM.</div>` :
        (['Accepted', 'Ready for Pickup', 'Picked Up', 'Active'].includes(b.status) ? `<p class="mu mb">Return countdown: ${Math.max(0, daysLeft)} day(s) left</p>` : '')}
      <div class="row">${actions} <button class="btn s o" onclick="openBookingChat('${b.id}')">${ic('msg')} Message</button></div>
      ${reviewBox}
    </div>`;
}

function openBookingChat(bookingId) {
  if (!requireAuth('messages')) return;
  const b = S.bookings.find(x => x.id === bookingId);
  if (!b) return;
  const it = S.items.find(i => i.id === b.item);
  if (!it) return;
  const myId = S.me.id;
  const isOwner = it.ownerId === myId;
  const peerId = isOwner ? b.renterId : it.ownerId;
  const peerName = isOwner ? b.renter : ownerInfo(it).n;
  if (!peerId || peerId === myId) { toast('Cannot message yourself'); return; }
  let th = S.threads.find(x => x.itemId === it.id && (x.participants || []).includes(myId) && (x.participants || []).includes(peerId));
  if (!th) {
    th = {
      id: 't-' + Date.now(),
      participants: [myId, peerId],
      participantNames: { [myId]: S.me.name, [peerId]: peerName },
      itemId: it.id,
      itemTitle: it.t,
      bookingId: b.id,
      unreadFor: { [myId]: 0, [peerId]: 0 },
      msgs: []
    };
    S.threads.unshift(th);
  }
  S.activeThread = th.id;
  save();
  go('messages');
}

async function bkAction(id, action) {
  try {
    const res = await apiFetch(`/api/bookings/${encodeURIComponent(id)}/${action}`, { method: 'POST' });
    if (action === 'cancel' && res.refundAmount) {
      toast(`Cancelled. Refund: ${fmt(res.refundAmount)}`);
    } else {
      toast(`Booking ${id} updated`);
    }
    await hydrateFromServer(true);
  } catch (err) {
    toast(err.message);
  }
}

async function retryBkPay(id) {
  try {
    await apiFetch('/api/payments/create', { method: 'POST', body: { bookingId: id, method: 'UPI', idempotencyKey: 'retry-' + id + '-' + Date.now() } });
    toast('Payment verified! Booking Confirmed.');
    await hydrateFromServer(true);
  } catch (err) {
    toast(err.message);
  }
}

async function submitReview(bookingId) {
  const rating = +$('#rv-st-' + bookingId).value;
  const comment = $('#rv-tx-' + bookingId).value.trim() || 'Great rental experience!';
  try {
    await apiFetch('/api/reviews', { method: 'POST', body: { bookingId, rating, comment } });
    toast('Verified review submitted!');
    await hydrateFromServer(true);
  } catch (err) {
    toast(err.message);
  }
}

function bookings() {
  if (!requireAuth('bookings')) return '';
  const mine = S.bookings.filter(b => b.renterId === S.me.id || b.renter === S.me.name);
  const active = mine.filter(b => !['Returned', 'Rejected', 'Cancelled'].includes(b.status));
  const history = mine.filter(b => ['Returned', 'Rejected', 'Cancelled'].includes(b.status));
  const im = impactNums();
  return `
    ${stepper(5)}
    <h2>My Rentals &amp; Bookings</h2>
    <p class="mu mb">Track requests, pickup schedules, return deadlines, and deposit refunds.</p>
    <div class="g4 mb">
      <div class="card"><span class="mu">Active / Upcoming</span><div class="big">${active.length}</div></div>
      <div class="card"><span class="mu">Completed</span><div class="big">${history.filter(b => b.status === 'Returned').length}</div></div>
      <div class="card"><span class="mu">Est. Money Saved</span><div class="big">${fmt(im.saved)}</div></div>
    </div>
    <h3 class="mb">Active & Upcoming</h3>
    ${active.map(b => bcard(b, false)).join('') || empty('No active bookings', 'Browse outfits near ' + S.me.area, 'Explore Outfits', 'explore')}
    <h3 class="mb sec">Rental History</h3>
    ${history.map(b => bcard(b, false)).join('') || '<p class="mu">Completed and cancelled bookings appear here.</p>'}`;
}

// Wishlist & Custom Collections
function wishlistPg() {
  if (!requireAuth('wishlist')) return '';
  const favs = myFavs(), cols = myCollections();
  const favItems = S.items.filter(i => favs.includes(i.id));
  return `
    <div class="row sp mb">
      <div>
        <h2>Wishlist &amp; Custom Collections</h2>
        <p class="mu">Organize saved outfits for College, Wedding, Party, or Casual looks and check live availability.</p>
      </div>
      <div class="row">
        <input id="new-col" style="width:200px" placeholder="New collection name...">
        <button class="btn s" onclick="createCollection()">+ Create</button>
      </div>
    </div>

    <div class="g2 mb">
      ${cols.map(col => {
        const colItems = col.items.map(id => S.items.find(i => i.id === id)).filter(Boolean);
        return `
          <div class="card">
            <div class="row sp mb">
              <h3>${esc(col.name)} (${colItems.length})</h3>
              ${!['College', 'Wedding', 'Party', 'Casual'].includes(col.name) ? `<button class="btn o s" onclick="deleteCollection('${col.id}')">Delete</button>` : ''}
            </div>
            ${colItems.length ? colItems.map(it => {
              const ok = avail(it, S.q.start, addd(S.q.start, S.q.days - 1));
              return `<div class="row sp" style="padding:8px 0;border-bottom:1px solid var(--line)">
                <div style="cursor:pointer" onclick="go('item',${it.id})">
                  <b>${esc(it.t)}</b> <span class="mu">· ${fmt(it.p)}/day</span>
                </div>
                <div class="row">
                  <span class="pill ${ok ? '' : 'w'}" style="font-size:11px">${ok ? 'Available' : 'Booked'}</span>
                  <button class="btn o s" style="padding:3px 8px" onclick="removeFromCollection('${col.id}',${it.id})">✕</button>
                </div>
              </div>`;
            }).join('') : '<p class="mu">No items in this collection yet. Add from your Favourites below.</p>'}
          </div>`;
      }).join('')}
    </div>

    <h3 class="mb">All Saved Favourites (${favItems.length})</h3>
    <div class="grid">
      ${favItems.length ? favItems.map(it => `
        <div>
          ${card(it)}
          <div class="row" style="margin-top:8px">
            <select style="flex:1;padding:6px 8px;font-size:12.5px" onchange="if(this.value){addToCollection(this.value,${it.id});this.value=''}">
              <option value="">+ Add to collection...</option>
              ${cols.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}
            </select>
          </div>
        </div>`).join('') : empty('No saved favourites yet', 'Tap the heart icon on any outfit to save it.', 'Explore Outfits', 'explore')}
    </div>`;
}

async function createCollection() {
  const name = ($('#new-col')?.value || '').trim();
  if (!name) { toast('Enter a collection name'); return; }
  try {
    await apiFetch('/api/collections', { method: 'POST', body: { name } });
    toast('Collection "' + name + '" created');
    await hydrateFromServer(true);
  } catch (err) { toast(err.message); }
}
async function deleteCollection(cid) {
  try {
    await apiFetch('/api/collections/' + encodeURIComponent(cid), { method: 'DELETE' });
    await hydrateFromServer(true);
  } catch (err) { toast(err.message); }
}
async function addToCollection(cid, itemId) {
  try {
    await apiFetch('/api/collections/' + encodeURIComponent(cid) + '/items', { method: 'POST', body: { itemId } });
    toast('Added to collection');
    await hydrateFromServer(true);
  } catch (err) { toast(err.message); }
}
async function removeFromCollection(cid, itemId) {
  try {
    await apiFetch('/api/collections/' + encodeURIComponent(cid) + '/items/' + itemId, { method: 'DELETE' });
    await hydrateFromServer(true);
  } catch (err) { toast(err.message); }
}

// In-App Messaging (Server-Backed & Real-Time)
async function sendItemMsg(itemId, ownerId, ownerName) {
  if (!requireAuth('item', itemId)) return;
  const txt = ($('#mg')?.value || '').trim();
  if (!txt) { toast('Type a message first'); return; }
  try {
    const res = await apiFetch('/api/threads', { method: 'POST', body: { peerId: ownerId, itemId, text: txt } });
    T.msgItem = false;
    S.activeThread = res.threadId;
    toast('Message sent to ' + ownerName);
    await hydrateFromServer(true);
  } catch (err) { toast(err.message); }
}

function messagesPg() {
  if (!requireAuth('messages')) return '';
  const mine = myThreads();
  const active = mine.find(t => t.id === S.activeThread) || mine[0];
  if (active && threadUnread(active) > 0) {
    active.unreadFor[S.me.id] = 0;
    save();
  }
  const peerId = active ? active.participants.find(id => id !== S.me.id) : null;
  const peerName = active ? ((active.participantNames && active.participantNames[peerId]) || 'Member') : '';
  const peers = S.users.filter(u => u.id !== S.me.id && u.id !== 'admin' && !u.suspended);

  return `
    <div class="row sp mb">
      <div>
        <h2>Messages</h2>
        <p class="mu">Private real-time chat between renters and lenders.</p>
      </div>
      <button class="btn s" onclick="T.newChat=!T.newChat;render(1)">${T.newChat ? 'Cancel' : '+ New Conversation'}</button>
    </div>

    ${T.newChat ? `
      <div class="card mb">
        <h3>Start a New Conversation</h3>
        <div class="f" style="margin-top:10px">
          <div><label for="nc-peer">Select Member</label>
            <select id="nc-peer">
              ${peers.map(u => `<option value="${esc(u.id)}">${esc(u.name)} (${esc(u.area || 'Chennai')})</option>`).join('')}
            </select>
          </div>
          <div><label for="nc-item">About Listing (optional)</label>
            <select id="nc-item">
              <option value="">General Inquiry</option>
              ${S.items.filter(i => i.live && i.ok).map(i => `<option value="${i.id}">${esc(i.t)} (${fmt(i.p)}/day)</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="row" style="margin-top:12px">
          <input id="nc-msg" style="flex:1" maxlength="240" placeholder="Type your first message..." onkeydown="if(event.key==='Enter')startNewChat()">
          <button class="btn s" onclick="startNewChat()">Start Chat</button>
        </div>
      </div>` : ''}

    <div class="card msg-wrap">
      <div class="msg-list">
        ${mine.map(th => {
          const pid = th.participants.find(id => id !== S.me.id);
          const pName = (th.participantNames && th.participantNames[pid]) || 'Member';
          const uCount = threadUnread(th);
          return `
            <button class="msg-thread ${active && th.id === active.id ? 'on' : ''}" onclick="S.activeThread='${th.id}';render(1)">
              <div class="row sp"><b>${esc(pName)}</b>${uCount ? `<span class="pill w" style="font-size:11px">${uCount}</span>` : ''}</div>
              <div class="mu" style="font-size:12px">${esc(th.itemTitle)}</div>
            </button>`;
        }).join('') || `
          <div style="padding:12px">
            <p class="mu mb">No conversations yet.</p>
            <button class="btn s w" onclick="T.newChat=true;render(1)">+ Start Conversation</button>
          </div>`}
      </div>
      <div class="msg-chat">
        ${active ? `
          <div>
            <div class="row sp" style="padding-bottom:10px;border-bottom:1px solid var(--line)">
              <div><b>${esc(peerName)}</b> <span class="mu">· ${esc(active.itemTitle)}</span></div>
              ${active.bookingId ? `<span class="pill">${esc(active.bookingId)}</span>` : ''}
            </div>
            <div class="msg-history">
              ${active.msgs.map(m => `<div class="bubble ${m.fromId === S.me.id ? 'me' : 'them'}"><div>${esc(m.text)}</div><div style="font-size:10.5px;opacity:.7;margin-top:3px">${esc(m.time)}</div></div>`).join('')}
            </div>
          </div>
          <div class="row" style="margin-top:10px;border-top:1px solid var(--line);padding-top:10px">
            <input id="chat-in" style="flex:1" placeholder="Write a message to ${esc(peerName)}..." onkeydown="if(event.key==='Enter')sendThreadMsg('${active.id}')">
            <button class="btn s" onclick="sendThreadMsg('${active.id}')">Send</button>
          </div>` : '<p class="mu" style="padding:20px">Click <b>+ New Conversation</b> above, or message a lender from any outfit listing.</p>'}
      </div>
    </div>`;
}

async function startNewChat() {
  const peerId = $('#nc-peer')?.value;
  const itemId = +$('#nc-item')?.value || null;
  const txt = ($('#nc-msg')?.value || '').trim();
  if (!peerId) return;
  if (!txt) { toast('Please type a message to start the conversation'); return; }
  try {
    const res = await apiFetch('/api/threads', { method: 'POST', body: { peerId, itemId, text: txt } });
    T.newChat = false;
    S.activeThread = res.threadId;
    toast('Conversation started');
    await hydrateFromServer(true);
  } catch (err) { toast(err.message); }
}

async function sendThreadMsg(tid) {
  const txt = ($('#chat-in')?.value || '').trim();
  if (!txt) return;
  try {
    await apiFetch(`/api/threads/${encodeURIComponent(tid)}/messages`, { method: 'POST', body: { text: txt } });
    await hydrateFromServer(true);
  } catch (err) { toast(err.message); }
}

// Notifications Center (Per-User)
function notificationsPg() {
  if (!requireAuth('notifications')) return '';
  const list = myNotifs();
  return `
    <div class="row sp mb">
      <div><h2>Notifications &amp; Reminders</h2><p class="mu">Updates for ${esc(S.me.name)}.</p></div>
      ${list.length ? `<button class="btn o s" onclick="markAllNotifsRead()">Mark All Read</button>` : ''}
    </div>
    <div class="card">
      ${list.length ? list.map(n => `
        <div class="row sp" style="padding:12px 0;border-bottom:1px solid var(--line);opacity:${n.read ? 0.65 : 1}">
          <div>
            ${!n.read ? '<span class="pill" style="margin-right:8px;font-size:11px">New</span>' : ''}
            <span>${esc(n.m)}</span>
          </div>
          <span class="mu">${esc(n.t)}</span>
        </div>`).join('') : '<p class="mu">No notifications for you right now.</p>'}
    </div>`;
}

async function markAllNotifsRead() {
  try {
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
    await hydrateFromServer(true);
  } catch (err) { toast(err.message); }
}

// Referral & Reward System
function referralsPg() {
  if (!requireAuth('referrals')) return '';
  return `
    <h2>Referral & Rewards</h2>
    <p class="mu mb">Invite friends in Chennai to CIRCLOSET and earn ${fmt(S.cfg.referralReward)} rental credits per completed referral.</p>
    <div class="g2 mb">
      <div class="card">
        <h3>Your Unique Referral Code</h3>
        <div class="row" style="margin:12px 0">
          <div class="card" style="background:var(--cream);box-shadow:none;padding:10px 18px;font-family:monospace;font-size:18px;font-weight:700">${esc(S.me.refCode)}</div>
          <button class="btn s" onclick="navigator.clipboard?.writeText('${esc(S.me.refCode)}');toast('Referral code copied!')">Copy Code</button>
        </div>
        <p class="mu">Available Credit Balance: <b style="color:var(--green)">${fmt(S.me.credits || 0)}</b> (redeemable at checkout)</p>
      </div>
      <div class="card">
        <h3>Invite a Friend (Demo)</h3>
        <div class="row" style="margin-top:10px">
          <input id="ref-name" style="flex:1" placeholder="Friend's name">
          <input id="ref-em" style="flex:1" type="email" placeholder="Friend's email">
        </div>
        <button class="btn s" style="margin-top:10px" onclick="sendReferral()">Send Invite</button>
      </div>
    </div>
    <div class="card tab">
      <h3>Referral & Reward History</h3>
      <table>
        <tr><th>Friend</th><th>Status</th><th>Reward</th><th>Date</th></tr>
        ${S.referrals.invited.map(r => `<tr><td>${esc(r.name)}<div class="mu">${esc(r.email)}</div></td><td><span class="pill">${esc(r.status)}</span></td><td><b>${fmt(r.reward)}</b></td><td>${df(r.date)}</td></tr>`).join('')}
      </table>
    </div>`;
}

function sendReferral() {
  const name = ($('#ref-name')?.value || '').trim();
  const em = ($('#ref-em')?.value || '').trim().toLowerCase();
  if (!name || !/^\S+@\S+\.\S+$/.test(em)) { toast('Enter a valid name and email'); return; }
  if (em === S.me.email.toLowerCase()) { toast('You cannot refer yourself'); return; }
  if (S.referrals.invited.some(r => r.email.toLowerCase() === em)) { toast('This email has already been invited'); return; }
  S.referrals.invited.unshift({ name, email: em, status: 'Invited (Demo Credit Added)', reward: S.cfg.referralReward, date: iso(0) });
  S.me.credits = (S.me.credits || 0) + S.cfg.referralReward;
  notif(`Referral invite sent to ${name}! +${fmt(S.cfg.referralReward)} credit added.`, 'reward');
  toast(`+${fmt(S.cfg.referralReward)} referral credit added!`);
  save(); render(1);
}

// Circular Fashion Impact Dashboard
function impact() {
  const m = impactNums(), c = S.cfg;
  const chartVals = [180, 240, 310, 390, 460, m.n - 300];
  const months = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
  const mx = Math.max(...chartVals, 1);
  return `
    <h2>${esc(t('impact_title'))}</h2>
    <p class="mu mb">Every shared outfit extends garment lifespan and avoids unnecessary single-wear purchases.</p>
    ${impactCards(m)}
    <div class="g2 sec">
      <div class="card">
        <h3>Your Personal Contribution</h3>
        <table style="margin-top:10px">
          <tr><td>Clothes rented by you</td><td align="right"><b>${m.myRented}</b></td></tr>
          <tr><td>Clothes shared from your wardrobe</td><td align="right"><b>${m.myShared}</b></td></tr>
          <tr><td>Estimated money saved vs buying new</td><td align="right"><b style="color:var(--green)">${fmt(m.saved)}</b></td></tr>
          <tr><td>Earnings from lending</td><td align="right"><b>${fmt(m.earned)}</b></td></tr>
        </table>
      </div>
      <div class="card">
        <h3>Monthly Community Reuse Growth</h3>
        <div class="chart" style="margin-top:16px">
          ${chartVals.map((v, i) => `<div style="height:${Math.max(8, Math.round(v / mx * 100))}%" title="${v} reuses"><span>${months[i]}</span></div>`).join('')}
        </div>
      </div>
    </div>
    <div class="card sec">
      <h3>Transparent Estimation Methodology</h3>
      <p class="mu" style="margin-top:6px">Estimated textile waste avoided = reuse transactions × ${c.kg} kg/garment. Estimated water footprint avoided = reuse transactions × ${c.water.toLocaleString('en-IN')} L/garment. These figures are illustrative estimates based on configurable pilot assumptions, not scientifically verified lifecycle measurements.</p>
    </div>`;
}

// Profile
function profile() {
  if (!requireAuth('profile')) return '';
  const pl = S.me.plus;
  const m = S.me.meas || { prefSize: 'M', chest: 92, waist: 76, hip: 98, height: 164 };
  const myItems = S.items.filter(i => i.ownerId === S.me.id || i.o === S.me.name);
  const trust = ownerInfo({ ownerId: S.me.id, o: S.me.name, r: 4.8 });
  return `
    <h2>My Profile</h2>
    <div class="card mb">
      <div class="row sp">
        <div>
          <b style="font-size:20px">${esc(S.me.name)}</b>
          <div class="mu">${esc(S.me.email)} · ${esc(S.me.area)}, Chennai</div>
        </div>
        <div class="row">
          <span class="pill">✓ Verified Member</span>
          <span class="pill gold">${stars(trust.rating)} · ${trust.ret}% On-Time Returns</span>
        </div>
      </div>
      <div class="row" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--line)">
        <span class="mu">Active Role Mode:</span>
        <div class="mode-switch">
          <button class="${S.mode !== 'lend' ? 'on' : ''}" onclick="switchMode('rent')">Renting</button>
          <button class="${S.mode === 'lend' ? 'on' : ''}" onclick="switchMode('lend')">Lending</button>
        </div>
        <span class="mu">(${myItems.length} wardrobe listing${myItems.length === 1 ? '' : 's'})</span>
      </div>
    </div>

    <div class="g2 mb">
      <div class="card">
        <h3>Locality & Size Preferences</h3>
        <div class="f" style="margin-top:10px">
          <div><label for="pr-area">Preferred Chennai Locality</label>
            <select id="pr-area" onchange="S.me.area=this.value;save();toast('Locality updated to '+this.value);render(1)">
              ${Object.keys(AREAS).map(a => `<option ${S.me.area === a ? 'selected' : ''}>${a}</option>`).join('')}
            </select>
          </div>
          <div><label for="pr-sz">Preferred Size</label>
            <select id="pr-sz" onchange="updateMeas('prefSize',this.value)">
              ${SZ.map(s => `<option ${m.prefSize === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          <div><label for="pr-ch">Chest (cm)</label><input id="pr-ch" type="number" value="${m.chest}" onchange="updateMeas('chest',+this.value)"></div>
          <div><label for="pr-wa">Waist (cm)</label><input id="pr-wa" type="number" value="${m.waist}" onchange="updateMeas('waist',+this.value)"></div>
        </div>
      </div>

      <div class="card">
        <h3>Membership Plan</h3>
        <p class="mu" style="margin:6px 0 12px">${pl ? 'CIRCLOSET Plus Active (6% fee + Free Delivery)' : `Free Plan (${S.cfg.fee}% fee)`}</p>
        <button class="btn s ${pl ? 'o' : ''}" onclick="S.me.plus=S.me.plus?0:1;save();toast(S.me.plus?'Plus Activated (Demo)':'Switched to Free');render(1)">
          ${pl ? 'Switch to Free Plan' : 'Upgrade to Plus · ₹149/mo (Demo)'}
        </button>
        <div class="mu" style="margin-top:12px">Your wardrobe listings: <b>${myItems.length}</b> · Credits: <b>${fmt(S.me.credits || 0)}</b></div>
      </div>
    </div>

    <div class="row">
      <button class="btn o" onclick="toggleTheme()">Toggle Light / Dark Theme</button>
      <button class="btn warn" onclick="doLogout()">Sign Out</button>
    </div>`;
}

async function doLogout() {
  try { await apiFetch('/api/auth/logout', { method: 'POST' }); } catch (_) {}
  _csrfToken = null;
  S.user = null;
  disconnectSSE();
  go('home');
  toast('Signed out');
}
