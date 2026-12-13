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

function doRegister() {
  const name = ($('#rg-name')?.value || '').trim();
  const e = ($('#em')?.value || '').trim().toLowerCase();
  const p = $('#pw')?.value || '';
  const area = $('#rg-area')?.value || 'Velachery';
  if (name.length < 2) { $('#le').textContent = 'Please enter your full name.'; return; }
  if (!/^\S+@\S+\.\S+$/.test(e)) { $('#le').textContent = 'Please enter a valid email address.'; return; }
  if (p.length < 4) { $('#le').textContent = 'Password must be at least 4 characters.'; return; }
  if (S.users.some(u => u.email.toLowerCase() === e)) { $('#le').textContent = 'An account with this email already exists.'; return; }
  const id = 'u-' + Date.now();
  const newUser = {
    id, name, email: e, pass: p, role: 'Both', area, v: 1, ret: 98, suspended: false, plus: 0,
    refCode: name.slice(0, 4).toUpperCase().replace(/[^A-Z]/g, 'U') + '-CC',
    credits: 0, meas: { prefSize: 'M', chest: 92, waist: 76, hip: 98, height: 165 }, joined: iso(0)
  };
  S.users.push(newUser);
  S.user = 'me';
  S.mode = 'rent';
  S.me = Object.assign({}, newUser);
  T.regMode = false;
  S.route = T.nextRoute || 'home';
  T.nextRoute = null;
  save();
  toast('Account created! Welcome, ' + name);
  render();
}

function doLogin() {
  const e = ($('#em')?.value || '').trim().toLowerCase();
  const p = $('#pw')?.value || '';
  if (!/^\S+@\S+\.\S+$/.test(e)) { $('#le').textContent = 'Please enter a valid email address.'; return; }
  const u = S.users.find(x => x.email && x.email.toLowerCase() === e && x.pass === p);
  if (!u) { $('#le').textContent = 'Incorrect email or password.'; return; }
  if (u.suspended) { $('#le').textContent = 'This account has been suspended by Admin.'; return; }
  if (u.id === 'admin') {
    S.user = 'admin';
    S.route = 'admin';
  } else {
    S.user = 'me';
    S.mode = S.mode || 'rent';
    S.me = Object.assign(S.me, {
      id: u.id, name: u.name, email: u.email, area: u.area || 'Velachery',
      plus: u.plus || 0, refCode: u.refCode || 'MEMBER-CC', credits: u.credits || 0,
      meas: u.meas || S.me.meas
    });
    S.route = T.nextRoute || 'home';
    T.nextRoute = null;
  }
  save();
  toast('Welcome back, ' + (S.user === 'admin' ? 'Admin' : S.me.name));
  render();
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
  T.co = { id, ful: 'pickup', ag: false, fail: false, useCredits: false, err: '' };
  go('checkout', id);
}

function checkout() {
  const c = T.co;
  if (!c) { go('explore'); return ''; }
  const it = S.items.find(i => i.id == c.id);
  const sl = S.sel[c.id] || { s: S.q.start, d: S.q.days };
  const k = calcCost(it, sl.d, c.ful, c.useCredits);
  const e = addd(sl.s, sl.d - 1);
  return `
    ${stepper(3)}
    <h2>Checkout</h2>
    <div class="g2" style="align-items:start">
      <div>
        <div class="card mb">
          <h3>Pickup or Delivery</h3>
          <div style="margin-top:10px;display:grid;gap:8px">
            <label style="font-weight:500"><input type="radio" name="fu" ${c.ful === 'pickup' ? 'checked' : ''} onchange="T.co.ful='pickup';render(1)"> Public Meetup Point (${esc(PICK[it.area] || it.area)}) — Free</label>
            <label style="font-weight:500"><input type="radio" name="fu" ${c.ful === 'delivery' ? 'checked' : ''} onchange="T.co.ful='delivery';render(1)"> Doorstep Delivery — ${S.me.plus ? '<b>Free with Plus</b>' : fmt(S.cfg.del)}</label>
          </div>
        </div>
        ${(S.me.credits || 0) > 0 ? `
          <div class="card mb">
            <h3>Referral Credits</h3>
            <label style="font-weight:500;margin-top:6px"><input type="checkbox" ${c.useCredits ? 'checked' : ''} onchange="T.co.useCredits=this.checked;render(1)"> Redeem ${fmt(S.me.credits)} CIRCLOSET credits</label>
          </div>` : ''}
        <div class="card mb">
          <h3>Payment (Prototype Simulation)</h3>
          <p class="mu mb">No real card or UPI transaction occurs in this demo.</p>
          <select id="pm" aria-label="Payment method"><option>UPI</option><option>Debit / Credit Card</option><option>Net Banking</option></select>
          <label style="font-weight:500;margin-top:12px"><input type="checkbox" ${c.fail ? 'checked' : ''} onchange="T.co.fail=this.checked"> Demo: simulate payment failure</label>
        </div>
        <label style="font-weight:500"><input type="checkbox" id="ag" ${c.ag ? 'checked' : ''} onchange="T.co.ag=this.checked"> I agree to the digital rental agreement, return deadline (${df(e)}, 8:00 PM) and damage policy.</label>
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
          ${k.creditUsed ? `<tr><td>Referral credit</td><td align="right" style="color:var(--green)">−${fmt(k.creditUsed)}</td></tr>` : ''}
          <tr><td><b>Refundable Deposit</b><div class="mu">Returned after inspection</div></td><td align="right"><b style="color:var(--green)">${fmt(k.dep)}</b></td></tr>
          <tr><td class="big">Total</td><td align="right" class="big">${fmt(k.total)}</td></tr>
        </table>
        <p class="mu mb" style="margin-top:10px">Buying new costs ~${fmt(it.mrp)}. You save ~${fmt(Math.max(0, it.mrp - k.rent - k.fee))}.</p>
        <button class="btn w" id="pb" onclick="pay()">Submit Booking Request · ${fmt(k.total)}</button>
      </div>
    </div>`;
}

function pay() {
  const c = T.co, it = S.items.find(i => i.id == c.id), sl = S.sel[c.id] || { s: S.q.start, d: S.q.days };
  if (!$('#ag').checked) { T.co.err = 'Please accept the rental agreement to continue.'; render(1); return; }
  const btn = $('#pb');
  btn.disabled = true; btn.textContent = 'Processing...';
  setTimeout(() => {
    if (c.fail) {
      T.co.err = 'Simulated payment failure. Your booking was not placed.';
      T.co.ag = true;
      render(1);
      return;
    }
    const e = addd(sl.s, sl.d - 1);
    if (it.ownerId === S.me.id || it.o === S.me.name) { toast('You cannot rent your own listing'); go('item', it.id); return; }
    if (!avail(it, sl.s, e)) { toast('Dates were just booked!'); go('item', it.id); return; }
    const k = calcCost(it, sl.d, c.ful, c.useCredits);
    if (k.creditUsed > 0) S.me.credits = Math.max(0, (S.me.credits || 0) - k.creditUsed);
    const id = 'CC-' + (24250 + S.bookings.length);
    S.bookings.unshift({
      id, item: it.id, renter: S.me.name, renterId: S.me.id, start: sl.s, end: e, days: sl.d,
      rent: k.rent, dep: k.dep, fee: k.fee, del: k.del, creditUsed: k.creditUsed, total: k.total,
      status: 'Requested', created: iso(0), rv: 0, ful: c.ful, paymentStatus: 'Authorized (Demo)'
    });
    notif(`Booking request ${id} sent for "${it.t}"`, 'booking', S.me.id);
    if (it.ownerId && it.ownerId !== S.me.id) {
      notif(`${S.me.name} requested "${it.t}" (${df(sl.s)} – ${df(e)})`, 'request', it.ownerId);
    }
    T.co = null;
    go('confirm', id);
  }, 700);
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
      actions = `<button class="btn s g" onclick="setBookingStatus('${b.id}','Accepted')">Accept</button>
                 <button class="btn s o" onclick="setBookingStatus('${b.id}','Rejected')">Reject</button>`;
    } else if (b.status === 'Accepted') {
      actions = `<button class="btn s" onclick="setBookingStatus('${b.id}','Ready for Pickup')">Mark Ready for Pickup</button>`;
    } else if (b.status === 'Ready for Pickup') {
      actions = `<button class="btn s" onclick="setBookingStatus('${b.id}','Picked Up')">Confirm Picked Up</button>`;
    } else if (b.status === 'Picked Up') {
      actions = `<button class="btn s" onclick="setBookingStatus('${b.id}','Active')">Mark Active</button>`;
    } else if (b.status === 'Active') {
      actions = `<button class="btn s" onclick="setBookingStatus('${b.id}','Return Pending')">Mark Return Pending</button>`;
    } else if (b.status === 'Return Pending') {
      actions = `<button class="btn s g" onclick="setBookingStatus('${b.id}','Returned')">Confirm Returned & Refund Deposit</button>`;
    }
  } else {
    if (['Requested', 'Accepted', 'Ready for Pickup'].includes(b.status)) {
      actions = `<button class="btn s o" onclick="setBookingStatus('${b.id}','Cancelled')">Cancel Booking</button>`;
    }
    if (b.status === 'Accepted' || b.status === 'Ready for Pickup') {
      actions += ` <button class="btn s" onclick="setBookingStatus('${b.id}','Picked Up')">Simulate Pickup</button>`;
    } else if (b.status === 'Active') {
      actions += ` <button class="btn s" onclick="setBookingStatus('${b.id}','Return Pending')">Initiate Return</button>`;
    }
    actions += ` <button class="btn s o" onclick="openReportModal('Booking','${b.id}','${esc(it.t)}')">${ic('flag')} Report Issue</button>`;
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

function setBookingStatus(id, nextStatus) {
  const b = S.bookings.find(x => x.id === id);
  if (!b) return;
  b.status = nextStatus;
  const it = S.items.find(i => i.id === b.item);
  const ownerId = it?.ownerId;
  const isActorOwner = ownerId === S.me.id;
  const recipientId = isActorOwner ? b.renterId : ownerId;
  if (nextStatus === 'Returned') {
    if (it) it.n = (it.n || 0) + 1;
    notif(`Deposit ${fmt(b.dep)} refunded for ${b.id}`, 'booking', b.renterId);
  } else if (recipientId && recipientId !== S.me.id) {
    notif(`Booking ${b.id} (${it?.t || 'Item'}) is now ${nextStatus}`, 'booking', recipientId);
  }
  toast(`Booking ${b.id}: ${nextStatus}`);
  save(); render(1);
}

function submitReview(bookingId) {
  const b = S.bookings.find(x => x.id === bookingId);
  if (!b || b.status !== 'Returned') { toast('Only completed rentals can be reviewed'); return; }
  const rating = +$('#rv-st-' + bookingId).value;
  const comment = $('#rv-tx-' + bookingId).value.trim() || 'Great rental experience!';
  const it = S.items.find(i => i.id === b.item);
  b.rv = 1;
  S.reviews.unshift({
    id: Date.now(), b: b.id, itemId: it.id, itemTitle: it.t, by: S.me.name, byId: 'me',
    toOwner: ownerInfo(it).n, rating, comment, date: iso(0), verified: true, reply: '', reported: false
  });
  it.r = +((it.r * it.n + rating) / (it.n + 1)).toFixed(2);
  it.n++;
  if (it.ownerId && it.ownerId !== S.me.id) {
    notif(`${S.me.name} left a ${rating}★ review on "${it.t}"`, 'review', it.ownerId);
  }
  toast('Verified review submitted!');
  save(); render(1);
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

function createCollection() {
  const name = ($('#new-col')?.value || '').trim();
  if (!name) { toast('Enter a collection name'); return; }
  myCollections().push({ id: 'c-' + Date.now(), name, items: [] });
  save(); toast('Collection "' + name + '" created'); render(1);
}
function deleteCollection(cid) {
  const cols = myCollections();
  const idx = cols.findIndex(c => c.id === cid);
  if (idx >= 0) cols.splice(idx, 1);
  save(); render(1);
}
function addToCollection(cid, itemId) {
  const c = myCollections().find(x => x.id === cid);
  if (c && !c.items.includes(itemId)) { c.items.push(itemId); save(); toast('Added to ' + c.name); render(1); }
}
function removeFromCollection(cid, itemId) {
  const c = myCollections().find(x => x.id === cid);
  if (c) { c.items = c.items.filter(x => x !== itemId); save(); render(1); }
}

// In-App Messaging (Per-User & Real-Time)
function sendItemMsg(itemId, ownerId, ownerName) {
  if (!requireAuth('item', itemId)) return;
  const txt = ($('#mg')?.value || '').trim();
  if (!txt) { toast('Type a message first'); return; }
  const myId = S.me.id;
  if (ownerId === myId) { toast('This is your own listing'); return; }
  const it = S.items.find(i => i.id === itemId);
  let th = S.threads.find(x => x.itemId === itemId && (x.participants || []).includes(myId) && (x.participants || []).includes(ownerId));
  if (!th) {
    th = {
      id: 't-' + Date.now(),
      participants: [myId, ownerId],
      participantNames: { [myId]: S.me.name, [ownerId]: ownerName },
      itemId,
      itemTitle: it ? it.t : 'Listing',
      bookingId: null,
      unreadFor: { [myId]: 0, [ownerId]: 0 },
      msgs: []
    };
    S.threads.unshift(th);
  }
  const timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  th.msgs.push({ fromId: myId, fromName: S.me.name, text: txt, time: timeStr, ts: Date.now() });
  if (!th.unreadFor) th.unreadFor = {};
  th.unreadFor[ownerId] = (th.unreadFor[ownerId] || 0) + 1;
  T.msgItem = false;
  S.activeThread = th.id;
  notif(`New message from ${S.me.name} about "${th.itemTitle}"`, 'message', ownerId);
  toast('Message sent to ' + ownerName);
  save(); render(1);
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

function startNewChat() {
  const peerId = $('#nc-peer')?.value;
  const itemId = +$('#nc-item')?.value || 0;
  const txt = ($('#nc-msg')?.value || '').trim();
  if (!peerId) return;
  if (!txt) { toast('Please type a message to start the conversation'); return; }
  const peer = S.users.find(u => u.id === peerId);
  const it = itemId ? S.items.find(i => i.id === itemId) : null;
  const myId = S.me.id;
  let th = S.threads.find(x => (x.participants || []).includes(myId) && (x.participants || []).includes(peerId) && (x.itemId || 0) === itemId);
  if (!th) {
    th = {
      id: 't-' + Date.now(),
      participants: [myId, peerId],
      participantNames: { [myId]: S.me.name, [peerId]: peer ? peer.name : 'Member' },
      itemId,
      itemTitle: it ? it.t : 'General Inquiry',
      bookingId: null,
      unreadFor: { [myId]: 0, [peerId]: 0 },
      msgs: []
    };
    S.threads.unshift(th);
  }
  const timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  th.msgs.push({ fromId: myId, fromName: S.me.name, text: txt, time: timeStr, ts: Date.now() });
  th.unreadFor[peerId] = (th.unreadFor[peerId] || 0) + 1;
  T.newChat = false;
  S.activeThread = th.id;
  notif(`New message from ${S.me.name}: "${txt.slice(0, 40)}"`, 'message', peerId);
  toast('Conversation started with ' + (peer ? peer.name : 'Member'));
  save(); render(1);
}

function sendThreadMsg(tid) {
  const txt = ($('#chat-in')?.value || '').trim();
  if (!txt) return;
  const th = S.threads.find(x => x.id === tid);
  if (!th) return;
  const peerId = th.participants.find(id => id !== S.me.id);
  const timeStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  th.msgs.push({ fromId: S.me.id, fromName: S.me.name, text: txt, time: timeStr, ts: Date.now() });
  if (!th.unreadFor) th.unreadFor = {};
  if (peerId) {
    th.unreadFor[peerId] = (th.unreadFor[peerId] || 0) + 1;
    notif(`New message from ${S.me.name} about "${th.itemTitle}"`, 'message', peerId);
  }
  save(); render(1);
}

// Notifications Center (Per-User)
function notificationsPg() {
  if (!requireAuth('notifications')) return '';
  const list = myNotifs();
  return `
    <div class="row sp mb">
      <div><h2>Notifications &amp; Reminders</h2><p class="mu">Updates for ${esc(S.me.name)}.</p></div>
      ${list.length ? `<button class="btn o s" onclick="myNotifs().forEach(n=>n.read=true);save();render(1)">Mark All Read</button>` : ''}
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
      <button class="btn o" onclick="if(confirm('Reset all demo data to defaults?')){localStorage.removeItem('circloset2');location.reload()}">Reset Demo Data</button>
      <button class="btn warn" onclick="S.user=null;S.route='home';save();render()">Sign Out</button>
    </div>`;
}
