// CIRCLOSET 2.0 — Reusable UI Components

const stars = r => `<span style="color:var(--gold)" aria-hidden="true">★</span> ${(Number(r) || 4.5).toFixed(1)}`;

const ring = t => `<div class="ring" style="background:conic-gradient(var(--green) ${t * 3.6}deg,var(--cream) 0)"><b>${t}%</b></div>`;

const empty = (title = 'Nothing matching yet.', sub = 'Try adjusting your filters, locality, or rental dates.', btn = 'Explore All', route = 'explore') => `
  <div class="card" style="grid-column:1/-1;text-align:center;padding:42px 24px">
    <h3>${esc(title)}</h3>
    <p class="mu" style="margin:8px 0 18px">${esc(sub)}</p>
    <button class="btn" onclick="go('${route}')">${esc(btn)}</button>
  </div>`;

function card(it, sc = null) {
  const st = itemStatus(it, S.q.start, addd(S.q.start, S.q.days - 1));
  const fv = myFavs().includes(it.id);
  const o = ownerInfo(it);
  const availCls = st === t('available') ? '' : 'w';
  return `
    <article class="it" onclick="go('item',${it.id})" tabindex="0" onkeydown="if(event.key==='Enter')go('item',${it.id})">
      <div class="im">
        ${art(it, 0)}
        <span class="abs pill ${availCls}">${esc(st)}</span>
        <button class="fav ${fv ? 'on' : ''}" aria-label="Save ${esc(it.t)} to wishlist" onclick="event.stopPropagation();toggleFav(${it.id})">${ic('heart')}</button>
        ${sc ? `<span class="mt">${sc.t}% match</span>` : ''}
      </div>
      <div class="b">
        <div>
          <div class="mu" style="font-size:12px">${esc(it.c)} · ${esc(it.b)}</div>
          <b style="font-size:15.5px;display:block;margin-top:2px">${esc(it.t)}</b>
          <div class="mu" style="margin-top:2px">Size ${esc(it.s)} · ${esc(it.cd)}</div>
        </div>
        <div>
          <div class="row sp" style="margin-top:8px">
            <span><b style="font-size:16px">${fmt(it.p)}</b> <span class="mu">/ day</span></span>
            <span class="mu">${stars(o.rating)} (${it.n})</span>
          </div>
          <div class="row sp mu" style="margin-top:4px;font-size:12px">
            <span>Lender: <b style="color:var(--ink)">${esc(o.n)}</b></span>
            ${S.user && (it.ownerId === S.me.id || it.o === S.me.name) ? '<span class="pill gold" style="padding:1px 7px;font-size:11px">Your Listing</span>' : ''}
          </div>
          <div class="row sp mu" style="margin-top:4px;font-size:12.5px">
            <span class="row" style="gap:4px">${ic('pin', 'ic" style="width:13px;height:13px')} ${esc(it.area)} · ~${dist(it)} km</span>
            ${o.v ? '<span class="pill" style="padding:2px 7px;font-size:11px">✓ Verified</span>' : ''}
          </div>
        </div>
      </div>
    </article>`;
}

function stepper(n) {
  return `<div class="stp">${['Find', 'Match', 'Book', 'Wear', 'Return'].map((s, i) => `<div class="${i < n ? 'on' : ''}">${i + 1}. ${s}</div>`).join('')}</div>`;
}

function stepBar(status) {
  const idx = BOOKING_STAGES.indexOf(status);
  if (status === 'Rejected' || status === 'Cancelled') {
    return `<div class="al" style="margin:10px 0">Booking ${status}</div>`;
  }
  return `<div class="tl">${BOOKING_STAGES.map((x, i) => `<div class="${i <= idx ? 'd' : ''}">${x}</div>`).join('')}</div>`;
}

function factors(sc, it, q) {
  const rows = Object.entries(sc.f).map(([k, v]) => `
    <div style="margin:8px 0">
      <div class="row sp mu"><span>${esc(k)}</span><b style="color:var(--ink)">${v}%</b></div>
      <div class="bar"><i style="width:${v}%"></i></div>
    </div>`).join('');
  const reasons = [];
  if (sc.f.Size === 100) reasons.push('Matches your size');
  if (sc.f.Occasion === 100) reasons.push('Ideal for ' + q.occ.toLowerCase());
  if (sc.cost <= q.budget) reasons.push('Within ' + fmt(q.budget) + ' budget');
  if (sc.f.Availability === 100) reasons.push('Available on selected dates');
  reasons.push(`~${sc.d} km from ${S.me.area}`);
  return `
    <div class="row sp mb"><h3>Why this match?</h3>${ring(sc.t)}</div>
    ${rows}
    <div style="margin-top:10px">${reasons.map(r => `<div class="mu" style="color:var(--green)">✓ ${esc(r)}</div>`).join('')}</div>`;
}

function availCalendar(it, selStart, selDays) {
  const today = iso(0);
  const selEnd = addd(selStart, selDays - 1);
  const days = [];
  for (let i = 0; i < 28; i++) {
    const dStr = addd(today, i);
    const dObj = new Date(dStr + 'T00:00');
    const busy = isDateBlocked(it, dStr);
    const isSel = dStr === selStart || dStr === selEnd;
    const inRange = dStr > selStart && dStr < selEnd;
    const cls = busy ? 'busy' : isSel ? 'sel' : inRange ? 'inrange' : '';
    const title = busy ? 'Unavailable / Booked' : 'Select ' + df(dStr);
    days.push(`
      <button type="button" class="cal-day ${cls}" ${busy ? 'disabled' : ''} title="${title}"
        onclick="pickCalDate(${it.id},'${dStr}')">
        <div style="font-size:10px;opacity:.7">${dObj.toLocaleDateString('en-IN', { weekday: 'short' }).slice(0, 2)}</div>
        <div>${dObj.getDate()}</div>
      </button>`);
  }
  return `
    <div>
      <div class="row sp" style="margin-bottom:6px">
        <b style="font-size:13.5px">28-Day Availability Calendar</b>
        <div class="row" style="gap:8px;font-size:11.5px">
          <span class="pill" style="padding:2px 8px">Available</span>
          <span class="pill w" style="padding:2px 8px">Booked</span>
        </div>
      </div>
      <div class="cal-grid">${days.join('')}</div>
    </div>`;
}

function sizeHelperWidget(it) {
  const m = S.me.meas || { prefSize: 'M', chest: 92, waist: 76, hip: 98, height: 164 };
  const rec = recommendSize(m, it);
  return `
    <div class="card">
      <div class="row sp mb">
        <h3>Smart Size Recommendation</h3>
        <span class="pill">${esc(rec.matchLabel)}</span>
      </div>
      <div class="f" style="margin-bottom:14px">
        <div><label for="sz-pref">Preferred Size</label>
          <select id="sz-pref" onchange="updateMeas('prefSize',this.value)">
            ${SZ.map(s => `<option ${m.prefSize === s ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div><label for="sz-ch">Chest (cm)</label><input id="sz-ch" type="number" min="60" max="150" value="${m.chest}" onchange="updateMeas('chest',+this.value)"></div>
        <div><label for="sz-wa">Waist (cm)</label><input id="sz-wa" type="number" min="50" max="140" value="${m.waist}" onchange="updateMeas('waist',+this.value)"></div>
        <div><label for="sz-hp">Hip (cm)</label><input id="sz-hp" type="number" min="65" max="155" value="${m.hip}" onchange="updateMeas('hip',+this.value)"></div>
        <div><label for="sz-ht">Height (cm, opt.)</label><input id="sz-ht" type="number" min="120" max="210" value="${m.height || ''}" onchange="updateMeas('height',+this.value)"></div>
      </div>
      <div class="al ok mb">${esc(rec.fitNote)}</div>
      ${rec.diffs.length ? `
        <table class="mb">
          <tr><th>Measurement</th><th>Yours</th><th>Garment (${esc(it.s)})</th><th>Difference</th></tr>
          ${rec.diffs.map(d => {
            const diff = d.garment - d.user;
            return `<tr><td>${d.part}</td><td>${d.user} cm</td><td>${d.garment} cm</td><td><b style="color:${diff >= 0 ? 'var(--green)' : 'var(--warn)'}">${diff >= 0 ? '+' : ''}${diff} cm</b></td></tr>`;
          }).join('')}
        </table>` : ''}
      <details>
        <summary class="mu" style="cursor:pointer;font-weight:600">View Standard Size Chart (cm)</summary>
        <table style="margin-top:8px">
          <tr><th>Size</th><th>Chest</th><th>Waist</th><th>Hip</th></tr>
          ${Object.entries(SIZE_CHART).map(([s, v]) => `<tr><td><b>${s}</b></td><td>${v.chest}</td><td>${v.waist}</td><td>${v.hip}</td></tr>`).join('')}
        </table>
      </details>
      <p class="mu" style="font-size:12px;margin-top:10px">Note: Size recommendations are estimates based on standard garment measurements. Please check item-specific measurements and message the lender before booking.</p>
    </div>`;
}

function impactNums() {
  const c = S.cfg;
  const baseCommunity = 1284;
  const validRentals = S.bookings.filter(b => ['Picked Up', 'Active', 'Return Pending', 'Returned'].includes(b.status));
  const myRented = S.bookings.filter(b => (b.renterId === S.me.id || b.renter === S.me.name) && ['Accepted', 'Ready for Pickup', 'Picked Up', 'Active', 'Return Pending', 'Returned'].includes(b.status));
  const myShared = S.bookings.filter(b => {
    const it = S.items.find(x => x.id === b.item);
    return it && (it.ownerId === S.me.id || it.o === S.me.name) && ['Picked Up', 'Active', 'Return Pending', 'Returned'].includes(b.status);
  });
  const totalReuses = baseCommunity + validRentals.length;
  const mySaved = myRented.reduce((acc, b) => {
    const it = S.items.find(x => x.id === b.item);
    return acc + Math.max(0, (it ? it.mrp : b.rent * 5) - b.rent - b.fee);
  }, 0);
  const myEarned = myShared.reduce((acc, b) => acc + b.rent, 0);
  return {
    n: totalReuses,
    kg: Math.round(totalReuses * c.kg),
    w: Math.round(totalReuses * c.water),
    myRented: myRented.length,
    myShared: myShared.length,
    saved: mySaved,
    earned: myEarned,
    commSaved: Math.round(totalReuses * 2150),
    commEarn: Math.round(totalReuses * 640)
  };
}

function impactCards(m) {
  return `
    <div class="g4">
      <div class="card"><span class="mu">Clothes Reused</span><div class="big">${m.n.toLocaleString('en-IN')}</div></div>
      <div class="card"><span class="mu">Est. Waste Avoided</span><div class="big">${m.kg.toLocaleString('en-IN')} kg</div></div>
      <div class="card"><span class="mu">Est. Water Saved</span><div class="big">${(m.w / 1e5).toFixed(1)} lakh L</div></div>
      <div class="card"><span class="mu">Community Saved</span><div class="big">${fmt(m.commSaved)}</div></div>
    </div>`;
}
