// CIRCLOSET 2.0 — Lender Management Center, Admin Dashboard & Reporting System

function wardrobe() {
  if (!requireAuth('wardrobe')) return '';
  const mine = S.items.filter(i => i.ownerId === S.me.id || i.o === S.me.name);
  const bs = S.bookings.filter(b => mine.some(i => i.id === b.item));
  const req = bs.filter(b => b.status === 'Requested');
  const active = bs.filter(b => ['Accepted', 'Ready for Pickup', 'Picked Up', 'Active', 'Return Pending'].includes(b.status));
  const done = bs.filter(b => b.status === 'Returned');
  const totalEarn = done.reduce((a, b) => a + b.rent, 0) + 2150;
  const monthEarn = bs.filter(b => ['Active', 'Return Pending', 'Returned'].includes(b.status)).reduce((a, b) => a + b.rent, 0);
  const tab = S.lenderTab || 'overview';

  const tabs = [
    ['overview', 'Overview'],
    ['inventory', `My Inventory (${mine.length})`],
    ['requests', `Booking Requests (${req.length + active.length})`],
    ['earnings', 'Earnings'],
    ['reviews', 'Reviews']
  ];

  let body = '';
  if (tab === 'overview') {
    body = `
      <div class="g4 mb">
        <div class="card"><span class="mu">Total Listings</span><div class="big">${mine.length}</div></div>
        <div class="card"><span class="mu">Available Listings</span><div class="big">${mine.filter(i => i.live && !i.off).length}</div></div>
        <div class="card"><span class="mu">Currently Rented</span><div class="big">${active.length}</div></div>
        <div class="card"><span class="mu">Pending Requests</span><div class="big">${req.length}</div></div>
        <div class="card"><span class="mu">Total Earnings</span><div class="big">${fmt(totalEarn)}</div></div>
        <div class="card"><span class="mu">Monthly Earnings</span><div class="big">${fmt(monthEarn)}</div></div>
      </div>
      ${req.length ? `<h3 class="mb">Action Needed: Incoming Requests</h3>${req.map(b => bcard(b, true)).join('')}` : '<div class="al ok mb">All incoming booking requests are up to date.</div>'}
      <div class="row">
        <button class="btn" onclick="T.editId=null;go('list')">+ Add New Clothing</button>
        <button class="btn o" onclick="S.lenderTab='inventory';render(1)">Manage Inventory</button>
      </div>`;
  } else if (tab === 'inventory') {
    body = `
      <div class="row sp mb">
        <h3>My Clothing Inventory</h3>
        <button class="btn s" onclick="T.editId=null;go('list')">+ Add Clothing</button>
      </div>
      <div class="grid">
        ${mine.map(i => `
          <div>
            ${card(i)}
            <div class="row" style="margin-top:8px">
              <button class="btn s o" onclick="editItem(${i.id})">Edit</button>
              <button class="btn s o" onclick="toggleAvail(${i.id})">${i.off ? 'Activate' : 'Pause'}</button>
              <button class="btn s o" onclick="simReq(${i.id})">Demo Req</button>
              <button class="btn s warn" onclick="deleteItem(${i.id})">Delete</button>
            </div>
          </div>`).join('') || empty('No listings yet', 'List clothes sitting in your wardrobe and start earning.', '+ Add Clothing', 'list')}
      </div>`;
  } else if (tab === 'requests') {
    body = `
      <h3 class="mb">Incoming Requests (${req.length})</h3>
      ${req.map(b => bcard(b, true)).join('') || '<p class="mu mb">No pending requests.</p>'}
      <h3 class="mb sec">Active & Ongoing Rentals (${active.length})</h3>
      ${active.map(b => bcard(b, true)).join('') || '<p class="mu mb">No active rentals.</p>'}
      <h3 class="mb sec">Completed Rentals (${done.length})</h3>
      ${done.map(b => bcard(b, true)).join('') || '<p class="mu">No completed rentals yet.</p>'}`;
  } else if (tab === 'earnings') {
    const ch = [420, 780, 510, 960, 1180, monthEarn + 450];
    const mn = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
    const mx = Math.max(...ch, 1);
    body = `
      <div class="g2 mb">
        <div class="card">
          <h3>Monthly Earnings (₹)</h3>
          <div class="chart" style="margin-top:16px">
            ${ch.map((v, i) => `<div style="height:${Math.max(8, Math.round(v / mx * 100))}%" title="${fmt(v)}"><span>${mn[i]}</span></div>`).join('')}
          </div>
        </div>
        <div class="card">
          <h3>Item-Wise Performance</h3>
          ${mine.map(i => {
            const itemEarn = bs.filter(b => b.item === i.id && b.status === 'Returned').reduce((a, b) => a + b.rent, 0);
            const cnt = bs.filter(b => b.item === i.id).length;
            return `<div style="padding:8px 0;border-bottom:1px solid var(--line)" class="row sp">
              <span><b>${esc(i.t)}</b> <span class="mu">(${cnt} bookings)</span></span>
              <b>${fmt(itemEarn)}</b>
            </div>`;
          }).join('') || '<p class="mu">No items yet.</p>'}
        </div>
      </div>
      <div class="card tab">
        <h3>Transaction History</h3>
        <table>
          <tr><th>Booking</th><th>Item</th><th>Renter</th><th>Dates</th><th>Status</th><th>Earning</th></tr>
          ${bs.map(b => {
            const it = S.items.find(x => x.id === b.item);
            return `<tr><td>${b.id}</td><td>${esc(it?.t || '—')}</td><td>${esc(b.renter)}</td><td>${df(b.start)} – ${df(b.end)}</td><td><span class="pill">${esc(b.status)}</span></td><td><b>${fmt(b.rent)}</b></td></tr>`;
          }).join('') || '<tr><td colspan="6" class="mu">No transactions yet.</td></tr>'}
        </table>
      </div>`;
  } else if (tab === 'reviews') {
    const myRevs = S.reviews.filter(r => r.toOwner === S.me.name);
    body = `
      <h3>Reviews from Renters (${myRevs.length})</h3>
      ${myRevs.length ? myRevs.map(r => `
        <div class="card mb">
          <div class="row sp"><b>${esc(r.by)} · ${esc(r.itemTitle)}</b><span>${stars(r.rating)}</span></div>
          <p class="mu" style="margin:6px 0">${esc(r.comment)}</p>
          ${r.reply ? `<div class="al ok">Your reply: ${esc(r.reply)}</div>` : `
            <div class="row" style="margin-top:8px">
              <input id="rep-${r.id}" style="flex:1" placeholder="Write a polite reply...">
              <button class="btn s" onclick="replyReview(${r.id})">Reply</button>
              <button class="btn s o" onclick="reportReview(${r.id})">Report</button>
            </div>`}
        </div>`).join('') : '<p class="mu">No reviews received yet.</p>'}`;
  }

  return `
    <div class="row sp mb">
      <div><h2>Lender Management Center</h2><p class="mu">Manage inventory, approve requests, and track earnings.</p></div>
      <button class="btn" onclick="T.editId=null;go('list')">+ List Clothing</button>
    </div>
    <div class="row mb">${tabs.map(x => `<button class="ch ${tab === x[0] ? 'on' : ''}" onclick="S.lenderTab='${x[0]}';save();render(1)">${x[1]}</button>`).join('')}</div>
    ${body}`;
}

async function toggleAvail(id) {
  const i = S.items.find(x => x.id === id);
  if (!i) return;
  try {
    await apiFetch('/api/items/' + id, { method: 'PATCH', body: { off: !i.off } });
    toast(!i.off ? 'Listing paused' : 'Listing active');
    await hydrateFromServer(true);
  } catch (err) { toast(err.message); }
}
async function deleteItem(id) {
  if (!confirm('Delete this listing?')) return;
  try {
    await apiFetch('/api/items/' + id, { method: 'DELETE' });
    toast('Listing deleted');
    await hydrateFromServer(true);
  } catch (err) { toast(err.message); }
}
function editItem(id) { T.editId = id; go('list'); }
function replyReview(id) {
  const txt = ($('#rep-' + id)?.value || '').trim();
  if (!txt) return;
  const r = S.reviews.find(x => x.id === id);
  if (r) {
    r.reply = txt;
    if (r.byId && r.byId !== S.me.id) {
      notif(`${S.me.name} replied to your review on "${r.itemTitle}"`, 'review', r.byId);
    }
    save(); toast('Reply posted'); render(1);
  }
}
function simReq(id) {
  const it = S.items.find(i => i.id === id);
  const s = iso(3 + (S.bookings.length % 6)), e = addd(s, 1);
  const n = ['Ishaan V.', 'Nithya K.', 'Sanjay P.'][S.bookings.length % 3];
  if (!avail(it, s, e)) { toast('Dates already booked on this item'); return; }
  S.bookings.unshift({
    id: 'CC-' + (24280 + S.bookings.length), item: id, renter: n, renterId: 'demo-' + Date.now(),
    start: s, end: e, days: 2, rent: it.p * 2, dep: it.d, fee: Math.round(it.p * 0.2), del: 0, creditUsed: 0,
    total: it.p * 2 + it.d, status: 'Requested', created: iso(0), rv: 0, ful: 'pickup', paymentStatus: 'Pending'
  });
  notif(`${n} requested ${it.t} for ${df(s)}`, 'request');
  toast(`Simulated request from ${n}`);
  save(); render(1);
}

// Add / Edit Clothing Form
const BASE_PRICE = { Shirts: 220, 'T-shirts': 160, Trousers: 280, Dresses: 480, Sarees: 500, Kurtis: 320, Jackets: 400, 'Ethnic Wear': 580, 'Party Wear': 750, 'Wedding Wear': 850, Accessories: 250 };
const COND_MULT = { 'Like New': 1.1, Excellent: 1.0, Good: 0.85, Fair: 0.65 };

function listPg() {
  if (!requireAuth('list')) return '';
  const ed = T.editId ? S.items.find(i => i.id === T.editId) : null;
  const meas = ed?.meas || { chest: 94, waist: 78, hip: 100, length: 74 };
  const sel = (id, arr, v, l, fn = '') => `<div><label for="${id}">${l}</label><select id="${id}" ${fn ? `onchange="${fn}"` : ''}>${arr.map(a => `<option ${a === v ? 'selected' : ''}>${a}</option>`).join('')}</select></div>`;
  return `
    <h2>${ed ? 'Edit Listing: ' + esc(ed.t) : 'List Your Clothing'}</h2>
    <p class="mu mb">Your exact home address is never shown publicly.</p>
    <div class="g2" style="align-items:start">
      <div class="card">
        <div class="f">
          <div><label for="lt">Title *</label><input id="lt" maxlength="65" value="${esc(ed?.t || '')}" placeholder="e.g. Emerald Green Anarkali"></div>
          <div><label for="lb">Brand</label><input id="lb" maxlength="30" value="${esc(ed?.b || '')}" placeholder="e.g. Biba, Zara"></div>
          ${sel('lc', S.categories, ed?.c || 'Dresses', 'Category', 'sugPrice()')}
          ${sel('ls', ['Free', ...SZ], ed?.s || 'M', 'Size')}
          ${sel('ld', ['Like New', 'Excellent', 'Good', 'Fair'], ed?.cd || 'Excellent', 'Condition', 'sugPrice()')}
          ${sel('lst', ['Elegant', 'Traditional', 'Modern', 'Formal'], ed?.st || 'Elegant', 'Style')}
          <div><label for="lcol">Colour</label><input id="lcol" type="color" value="${ed?.col || '#234d36'}" style="height:44px;padding:4px"></div>
          ${sel('la', Object.keys(AREAS), ed?.area || S.me.area, 'Primary Locality')}
          <div><label for="lp">Rental Price / Day (₹) *</label><input id="lp" type="number" min="50" value="${ed?.p || ''}"></div>
          <div><label for="ldp">Security Deposit (₹)</label><input id="ldp" type="number" min="0" value="${ed?.d || ''}"></div>
          <div><label for="lm-ch">Chest (cm)</label><input id="lm-ch" type="number" value="${meas.chest}"></div>
          <div><label for="lm-wa">Waist (cm)</label><input id="lm-wa" type="number" value="${meas.waist}"></div>
          <div><label for="lm-hp">Hip (cm)</label><input id="lm-hp" type="number" value="${meas.hip}"></div>
          <div><label for="lph">Photos (up to 3)</label><input id="lph" type="file" accept="image/*" multiple></div>
        </div>
        <div style="margin-top:12px"><label for="ldesc">Description</label><textarea id="ldesc" rows="2" placeholder="Fabric, fit notes, what's included...">${esc(ed?.desc || '')}</textarea></div>
        <fieldset style="border:0;margin-top:14px">
          <legend style="font-weight:600;font-size:13px;margin-bottom:6px">Suitable Occasions *</legend>
          <div class="row">${Object.values(OCC).map(o => `<label class="ch" style="margin:0"><input type="checkbox" class="oc" value="${o}" ${(ed ? ed.occ.includes(o) : (o === 'Party' || o === 'Wedding')) ? 'checked' : ''}> ${o}</label>`).join('')}</div>
        </fieldset>
        <div id="le2" class="err" role="alert"></div>
        <div class="row" style="margin-top:16px">
          <button class="btn" onclick="publishListing()">${ed ? 'Save Changes' : 'Publish Listing'}</button>
          <button class="btn o" onclick="T.editId=null;go('wardrobe')">Cancel</button>
        </div>
      </div>
      <div class="card" id="sg"></div>
    </div>`;
}

function sugPrice() {
  const c = $('#lc')?.value || 'Dresses', cd = $('#ld')?.value || 'Excellent', sg = $('#sg');
  if (!sg) return;
  const p = Math.round((BASE_PRICE[c] || 400) * (COND_MULT[cd] || 1) / 10) * 10;
  const dep = Math.round(p * 3.2 / 100) * 100;
  sg.innerHTML = `
    <h3>Smart Pricing Guide</h3>
    <p class="mu mb">Suggested daily rental for <b>${esc(c)}</b> (${esc(cd)}): <b style="color:var(--brand)">${fmt(p)}/day</b></p>
    <table>
      <tr><td>Suggested rent</td><td align="right"><b>${fmt(p)}/day</b></td></tr>
      <tr><td>Suggested refundable deposit</td><td align="right"><b>${fmt(dep)}</b></td></tr>
      <tr><td>Est. monthly earning (3–5 rentals)</td><td align="right"><b style="color:var(--green)">${fmt(p * 3)} – ${fmt(p * 5)}</b></td></tr>
    </table>`;
  if (!$('#lp').value) $('#lp').value = p;
  if (!$('#ldp').value) $('#ldp').value = dep;
}

function publishListing() {
  const v = id => ($('#' + id)?.value || '').trim();
  const oc = $$('.oc:checked').map(x => x.value);
  const p = +v('lp');
  if (!v('lt') || !p || p < 50 || !oc.length) {
    $('#le2').textContent = 'Please provide a title, rental price (₹50+), and at least one occasion.';
    return;
  }
  const files = [...($('#lph')?.files || [])].slice(0, 3);
  const readImgs = cb => {
    if (!files.length) return cb([]);
    const out = [];
    files.forEach(f => {
      if (f.size > 450000) { out.push(null); if (out.length === files.length) cb(out.filter(Boolean)); return; }
      const r = new FileReader();
      r.onload = () => { out.push(r.result); if (out.length === files.length) cb(out.filter(Boolean)); };
      r.readAsDataURL(f);
    });
  };
  readImgs(async imgs => {
    const payload = {
      t: v('lt'), b: v('lb') || '—', c: v('lc'), s: v('ls'), cd: v('ld'), st: v('lst'),
      col: v('lcol'), area: v('la'), serviceAreas: [v('la')], p, d: +v('ldp') || Math.round(p * 3),
      occ: oc, desc: v('ldesc'), meas: { chest: +v('lm-ch') || 94, waist: +v('lm-wa') || 78, hip: +v('lm-hp') || 100, length: 74 }
    };
    if (imgs.length) payload.imgs = imgs;
    try {
      if (T.editId) {
        await apiFetch('/api/items/' + T.editId, { method: 'PATCH', body: payload });
        toast('Listing updated!');
        T.editId = null;
      } else {
        await apiFetch('/api/items', { method: 'POST', body: payload });
        toast('Listing published!');
      }
      await hydrateFromServer(false);
      S.lenderTab = 'inventory';
      go('wardrobe');
    } catch (err) {
      $('#le2').textContent = err.message;
    }
  });
}

// Reporting & Issue Resolution Modal
function openReportModal(targetType, targetId, targetLabel) {
  const root = $('#modal-root');
  if (!root) return;
  root.innerHTML = `
    <div class="modal-backdrop" onclick="if(event.target===this)closeModal()">
      <div class="modal-box" role="dialog" aria-modal="true" aria-labelledby="rep-h">
        <div class="row sp mb"><h3 id="rep-h">Report Issue — ${esc(targetLabel)}</h3><button class="icon-btn" onclick="closeModal()" aria-label="Close">${ic('x')}</button></div>
        <div class="mb"><label for="rep-type">Issue Category</label>
          <select id="rep-type">
            <option>Damaged clothing</option><option>Incorrect item description</option>
            <option>Missing item / accessory</option><option>Late return</option>
            <option>Suspicious user</option><option>Inappropriate content</option><option>Payment-related issue</option>
          </select>
        </div>
        <div class="mb"><label for="rep-note">Details *</label><textarea id="rep-note" rows="3" placeholder="Describe what happened..."></textarea></div>
        <div class="mb"><label for="rep-ev">Attach Photo Evidence (optional)</label><input id="rep-ev" type="file" accept="image/*"></div>
        <div class="row">
          <button class="btn" onclick="submitReport('${esc(targetType)}','${esc(targetId)}','${esc(targetLabel)}')">Submit Report</button>
          <button class="btn o" onclick="closeModal()">Cancel</button>
        </div>
      </div>
    </div>`;
}
function closeModal() { const r = $('#modal-root'); if (r) r.innerHTML = ''; }
async function submitReport(targetType, targetId, targetLabel) {
  const note = ($('#rep-note')?.value || '').trim();
  const type = $('#rep-type')?.value || 'Other';
  if (note.length < 5) { toast('Please provide at least a short description'); return; }
  const ev = $('#rep-ev')?.files[0];
  try {
    await apiFetch('/api/reports', {
      method: 'POST',
      body: { type, targetRef: targetType + ' #' + targetId, itemTitle: targetLabel, note: note + (ev ? ` (photo: ${ev.name})` : '') }
    });
    closeModal();
    toast('Report submitted to CIRCLOSET Admin');
    await hydrateFromServer(true);
  } catch (err) { toast(err.message); }
}
function reportReview(revId) {
  const r = S.reviews.find(x => x.id === revId);
  if (r) { r.reported = true; }
  openReportModal('Review', revId, 'Review by ' + (r?.by || 'User'));
}

// Admin Dashboard
function admin() {
  if (S.user !== 'admin') { go('home'); return ''; }
  const tab = S.adminTab || 'overview';
  const m = impactNums();
  const totalUsers = S.users.length;
  const renters = S.users.filter(u => u.role === 'Renter' || u.role === 'Both').length;
  const lenders = S.users.filter(u => u.role === 'Lender' || u.role === 'Both').length;
  const activeItems = S.items.filter(i => i.live && i.ok).length;
  const totalBookings = S.bookings.length;
  const completedBookings = S.bookings.filter(b => b.status === 'Returned').length;
  const cancelledBookings = S.bookings.filter(b => b.status === 'Cancelled' || b.status === 'Rejected').length;
  const openReports = S.reports.filter(r => r.st === 'Open' || r.st === 'Investigating').length;
  const rev = S.bookings.filter(b => !['Rejected', 'Cancelled'].includes(b.status)).reduce((a, b) => a + (b.fee || 0), 0);

  const tabs = [
    ['overview', 'Overview'],
    ['monitor', 'Renting & Lending Monitor'],
    ['users', `Users (${totalUsers})`],
    ['listings', `Listings (${S.items.length})`],
    ['bookings', `Bookings (${totalBookings})`],
    ['reports', `Reports (${openReports} open)`],
    ['moderation', 'Moderation'],
    ['settings', 'Categories & Settings']
  ];

  let body = '';
  if (tab === 'overview') {
    const ongoing = S.bookings.filter(b => ['Requested', 'Accepted', 'Ready for Pickup', 'Picked Up', 'Active', 'Return Pending'].includes(b.status));
    body = `
      <div class="g4 mb">
        <div class="card"><span class="mu">Registered Users</span><div class="big">${totalUsers}</div><div class="mu">${renters} renters · ${lenders} lenders</div></div>
        <div class="card"><span class="mu">Active Listings</span><div class="big">${activeItems}</div></div>
        <div class="card"><span class="mu">Ongoing Rentals</span><div class="big">${ongoing.length}</div><div class="mu">${completedBookings} returned · ${cancelledBookings} cancelled</div></div>
        <div class="card"><span class="mu">Open Reports</span><div class="big" style="color:var(--warn)">${openReports}</div></div>
        <div class="card"><span class="mu">Platform Fees (Demo)</span><div class="big">${fmt(rev)}</div></div>
        <div class="card"><span class="mu">Est. Reuses</span><div class="big">${m.n.toLocaleString('en-IN')}</div></div>
      </div>
      <div class="card tab">
        <div class="row sp mb">
          <h3>Live Renting &amp; Lending Activity</h3>
          <button class="btn o s" onclick="S.adminTab='monitor';render(1)">Open Full Monitor →</button>
        </div>
        <table>
          <tr><th>Booking</th><th>Renter</th><th>Item</th><th>Lender</th><th>Status</th><th>Total</th></tr>
          ${S.bookings.slice(0, 8).map(b => {
            const it = S.items.find(i => i.id === b.item);
            return `<tr><td>${b.id}</td><td>${esc(b.renter)}</td><td>${esc(it?.t || '—')}</td><td>${esc(it ? ownerInfo(it).n : '—')}</td><td><span class="pill">${esc(b.status)}</span></td><td>${fmt(b.total)}</td></tr>`;
          }).join('')}
        </table>
      </div>`;
  } else if (tab === 'monitor') {
    const mq = (T.admMonQ || '').toLowerCase();
    const mst = T.admMonSt || '';
    const monRows = S.bookings.filter(b => {
      const it = S.items.find(i => i.id === b.item);
      const lName = it ? ownerInfo(it).n : '';
      const matchQ = !mq || (b.id + ' ' + b.renter + ' ' + lName + ' ' + (it?.t || '')).toLowerCase().includes(mq);
      const matchSt = !mst || b.status === mst;
      return matchQ && matchSt;
    });
    const lenderNames = [...new Set(S.items.filter(i => i.live).map(i => ownerInfo(i).n))];
    const lenderStats = lenderNames.map(name => {
      const lItems = S.items.filter(i => i.live && ownerInfo(i).n === name);
      const lBookings = S.bookings.filter(b => lItems.some(i => i.id === b.item));
      const activeCnt = lBookings.filter(b => ['Requested', 'Accepted', 'Ready for Pickup', 'Picked Up', 'Active', 'Return Pending'].includes(b.status)).length;
      const doneCnt = lBookings.filter(b => b.status === 'Returned').length;
      const earned = lBookings.filter(b => b.status === 'Returned').reduce((a, b) => a + b.rent, 0);
      const isManual = S.users.some(u => u.name === name && u.id.startsWith('u-'));
      return { name, area: lItems[0]?.area || 'Chennai', items: lItems.length, activeCnt, doneCnt, earned, isManual };
    });

    body = `
      <div class="card mb">
        <div class="row sp mb">
          <div>
            <h3>Live Renting &amp; Lending Monitor</h3>
            <p class="mu">Tracks all active requests, ongoing rentals, and lender wardrobe activity in real time.</p>
          </div>
          <div class="row">
            <input style="width:220px" placeholder="Search renter, lender, item..." value="${esc(T.admMonQ || '')}" oninput="T.admMonQ=this.value;render(1)">
            <select style="width:170px" onchange="T.admMonSt=this.value;render(1)">
              <option value="">All Statuses</option>
              ${ALL_BOOKING_STATUSES.map(st => `<option ${mst === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="tab">
          <table>
            <tr><th>ID</th><th>Renter</th><th>Garment</th><th>Lender</th><th>Period</th><th>Status</th><th>Deposit</th><th>Total</th></tr>
            ${monRows.map(b => {
              const it = S.items.find(i => i.id === b.item);
              const lName = it ? ownerInfo(it).n : '—';
              return `<tr>
                <td><b>${b.id}</b></td>
                <td>${esc(b.renter)}</td>
                <td>${esc(it?.t || '—')}</td>
                <td>${esc(lName)}</td>
                <td>${df(b.start)} – ${df(b.end)}</td>
                <td><span class="pill ${['Rejected', 'Cancelled'].includes(b.status) ? 'w' : ''}">${esc(b.status)}</span></td>
                <td>${fmt(b.dep)}</td>
                <td><b>${fmt(b.total)}</b></td>
              </tr>`;
            }).join('') || '<tr><td colspan="8" class="mu">No matching transactions.</td></tr>'}
          </table>
        </div>
      </div>

      <div class="card tab">
        <h3>Active Lenders Overview (${lenderStats.length} Lenders)</h3>
        <table>
          <tr><th>Lender</th><th>Account Type</th><th>Locality</th><th>Listings</th><th>Ongoing</th><th>Completed</th><th>Earned</th></tr>
          ${lenderStats.map(l => `<tr>
            <td><b>${esc(l.name)}</b></td>
            <td><span class="pill ${l.isManual ? '' : 'c'}">${l.isManual ? 'Registered User' : 'Seeded / Demo'}</span></td>
            <td>${esc(l.area)}</td>
            <td>${l.items}</td>
            <td>${l.activeCnt}</td>
            <td>${l.doneCnt}</td>
            <td><b>${fmt(l.earned)}</b></td>
          </tr>`).join('')}
        </table>
      </div>`;
  } else if (tab === 'users') {
    const q = (T.admUserQ || '').toLowerCase();
    const list = S.users.filter(u => !q || (u.name + ' ' + u.email + ' ' + u.role).toLowerCase().includes(q));
    body = `
      <div class="row sp mb"><input style="max-width:300px" placeholder="Search users..." value="${esc(T.admUserQ || '')}" oninput="T.admUserQ=this.value;render(1)"></div>
      <div class="card tab">
        <table>
          <tr><th>Name</th><th>Role</th><th>Locality</th><th>Status</th><th>Actions</th></tr>
          ${list.map(u => `
            <tr>
              <td><b>${esc(u.name)}</b><div class="mu">${esc(u.email)}</div></td>
              <td>${esc(u.role)}</td>
              <td>${esc(u.area || 'Chennai')}</td>
              <td>${u.suspended ? '<span class="pill w">Suspended</span>' : (u.v ? '<span class="pill">Verified</span>' : '<span class="pill c">Pending</span>')}</td>
              <td class="row">
                ${!u.v ? `<button class="btn s" onclick="admVerify('${u.id}')">Verify</button>` : ''}
                ${u.id !== 'admin' ? `<button class="btn s o" onclick="admSuspend('${u.id}')">${u.suspended ? 'Restore' : 'Suspend'}</button>` : ''}
              </td>
            </tr>`).join('')}
        </table>
      </div>`;
  } else if (tab === 'listings') {
    const q = (T.admItemQ || '').toLowerCase();
    const list = S.items.filter(i => !q || (i.t + ' ' + i.c + ' ' + i.o).toLowerCase().includes(q));
    body = `
      <div class="row sp mb"><input style="max-width:300px" placeholder="Search listings..." value="${esc(T.admItemQ || '')}" oninput="T.admItemQ=this.value;render(1)"></div>
      <div class="card tab">
        <table>
          <tr><th>Item</th><th>Category</th><th>Lender</th><th>Price</th><th>Status</th><th>Action</th></tr>
          ${list.map(i => `
            <tr>
              <td><b>${esc(i.t)}</b></td><td>${esc(i.c)}</td><td>${esc(i.o)}</td><td>${fmt(i.p)}/day</td>
              <td><span class="pill ${i.live ? '' : 'w'}">${i.live ? 'Active' : 'Removed'}</span></td>
              <td><button class="btn s o" onclick="admToggleItem(${i.id})">${i.live ? 'Remove' : 'Restore'}</button></td>
            </tr>`).join('')}
        </table>
      </div>`;
  } else if (tab === 'bookings') {
    body = `
      <div class="card tab">
        <h3>All Bookings & Transactions</h3>
        <table>
          <tr><th>ID</th><th>Item</th><th>Renter</th><th>Dates</th><th>Status</th><th>Fee</th><th>Total</th></tr>
          ${S.bookings.map(b => `<tr><td>${b.id}</td><td>${esc(S.items.find(i => i.id === b.item)?.t || '—')}</td><td>${esc(b.renter)}</td><td>${df(b.start)} – ${df(b.end)}</td><td><span class="pill">${esc(b.status)}</span></td><td>${fmt(b.fee)}</td><td>${fmt(b.total)}</td></tr>`).join('')}
        </table>
      </div>`;
  } else if (tab === 'reports') {
    body = `
      <div class="card tab">
        <h3>Reports & Complaints Queue</h3>
        <table>
          <tr><th>Date</th><th>Type / Ref</th><th>Details</th><th>Status</th><th>Resolution</th></tr>
          ${S.reports.map(r => `
            <tr>
              <td>${df(r.date)}</td>
              <td><b>${esc(r.type)}</b><div class="mu">${esc(r.b)} · ${esc(r.item)}</div><div class="mu">By ${esc(r.by)}</div></td>
              <td>${esc(r.note)}${r.resolutionNote ? `<div class="mu" style="color:var(--green)">Note: ${esc(r.resolutionNote)}</div>` : ''}</td>
              <td><span class="pill ${r.st === 'Open' || r.st === 'Investigating' ? 'w' : ''}">${esc(r.st)}</span></td>
              <td>
                ${r.st === 'Open' || r.st === 'Investigating' ? `
                  <div class="row">
                    <button class="btn s o" onclick="admReport(${r.id},'Investigating')">Investigate</button>
                    <button class="btn s g" onclick="admReport(${r.id},'Resolved')">Resolve</button>
                    <button class="btn s o" onclick="admReport(${r.id},'Rejected')">Reject</button>
                  </div>` : '<span class="mu">Closed</span>'}
              </td>
            </tr>`).join('')}
        </table>
      </div>`;
  } else if (tab === 'moderation') {
    body = `
      <div class="g2">
        <div class="card">
          <h3>Community Posts (${S.posts.length})</h3>
          ${S.posts.map(p => `
            <div style="padding:10px 0;border-bottom:1px solid var(--line)" class="row sp">
              <div><b>${esc(p.title)}</b><div class="mu">By ${esc(p.authorName)} · ${p.removed ? 'Removed' : 'Live'}</div></div>
              <button class="btn s o" onclick="pModPost(${p.id})">${p.removed ? 'Restore' : 'Remove'}</button>
            </div>`).join('')}
        </div>
        <div class="card">
          <h3>Reviews Moderation (${S.reviews.length})</h3>
          ${S.reviews.map(r => `
            <div style="padding:10px 0;border-bottom:1px solid var(--line)" class="row sp">
              <div><b>${esc(r.itemTitle)}</b> (${stars(r.rating)})<div class="mu">${esc(r.comment)}</div></div>
              <button class="btn s warn" onclick="admDelReview(${r.id})">Delete</button>
            </div>`).join('')}
        </div>
      </div>`;
  } else if (tab === 'settings') {
    const c = S.cfg;
    body = `
      <div class="card mb">
        <h3>Manage Platform Categories</h3>
        <div class="row" style="margin:10px 0">
          ${S.categories.map(cat => `<span class="pill c">${esc(cat)} <button style="border:0;background:none;cursor:pointer;font-weight:700" onclick="admDelCat('${esc(cat)}')">×</button></span>`).join('')}
        </div>
        <div class="row">
          <input id="new-cat" style="max-width:240px" placeholder="New category name">
          <button class="btn s" onclick="admAddCat()">Add Category</button>
        </div>
      </div>
      <div class="card">
        <h3>Matching Weights, Impact Factors & Fees</h3>
        <div class="f" style="margin-top:10px">
          ${Object.keys(c.w).map(k => `<div><label>${k} Weight %</label><input type="number" value="${c.w[k]}" onchange="S.cfg.w['${k}']=+this.value;save()"></div>`).join('')}
          <div><label>kg Textile / Reuse</label><input type="number" step="0.1" value="${c.kg}" onchange="S.cfg.kg=+this.value;save()"></div>
          <div><label>Litres Water / Reuse</label><input type="number" value="${c.water}" onchange="S.cfg.water=+this.value;save()"></div>
          <div><label>Platform Fee %</label><input type="number" value="${c.fee}" onchange="S.cfg.fee=+this.value;save()"></div>
        </div>
      </div>`;
  }

  return `
    <h2>Admin Operations Panel</h2>
    <p class="mu mb">Platform governance, verification, moderation, and analytics.</p>
    <div class="row mb">${tabs.map(x => `<button class="ch ${tab === x[0] ? 'on' : ''}" onclick="S.adminTab='${x[0]}';save();render(1)">${x[1]}</button>`).join('')}</div>
    ${body}`;
}

async function admVerify(id) {
  try { await apiFetch('/api/admin/users/' + encodeURIComponent(id), { method: 'PATCH', body: { verified: true } }); toast('User verified'); await hydrateFromServer(true); } catch (e) { toast(e.message); }
}
async function admSuspend(id) {
  const u = S.users.find(x => x.id === id);
  try { await apiFetch('/api/admin/users/' + encodeURIComponent(id), { method: 'PATCH', body: { suspended: !(u && u.suspended) } }); toast('Account updated'); await hydrateFromServer(true); } catch (e) { toast(e.message); }
}
async function admToggleItem(id) {
  const i = S.items.find(x => x.id === id);
  try { await apiFetch('/api/admin/items/' + id, { method: 'PATCH', body: { live: !(i && i.live) } }); toast('Listing updated'); await hydrateFromServer(true); } catch (e) { toast(e.message); }
}
async function admReport(id, st) {
  try { await apiFetch('/api/admin/reports/' + id, { method: 'PATCH', body: { status: st, resolutionNote: st + ' by Admin' } }); toast('Report marked ' + st); await hydrateFromServer(true); } catch (e) { toast(e.message); }
}
function pModPost(id) { const p = S.posts.find(x => x.id === id); if (p) { p.removed = !p.removed; render(1); } }
function admDelReview(id) { S.reviews = S.reviews.filter(r => r.id !== id); toast('Review removed'); render(1); }
async function admAddCat() {
  const v = ($('#new-cat')?.value || '').trim();
  if (!v) return;
  try { await apiFetch('/api/admin/categories', { method: 'POST', body: { name: v } }); await hydrateFromServer(true); } catch (e) { toast(e.message); }
}
async function admDelCat(cat) {
  try { await apiFetch('/api/admin/categories/' + encodeURIComponent(cat), { method: 'DELETE' }); await hydrateFromServer(true); } catch (e) { toast(e.message); }
}
