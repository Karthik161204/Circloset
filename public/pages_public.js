// CIRCLOSET 2.0 — Public, Discovery, Detail, Outfit Studio & Community Pages

function occChips() {
  return ['Wedding', 'College Event', 'Interview', 'Party', 'Photoshoot'].map(o =>
    `<button class="ch" onclick="S.q.occ='${o}';go('find')">${o === 'College Event' ? 'College' : o}</button>`
  ).join('');
}

function home() {
  const q = S.q;
  const featured = matches(q).slice(0, 4);
  const cm = impactNums();
  const topCats = S.categories.slice(0, 7);

  return `
    <section class="hero">
      <div>
        <span class="pill">${ic('leaf', 'ic" style="width:14px;height:14px')} ${esc(t('hero_badge'))}</span>
        <h1 style="margin:14px 0">${esc(t('hero_title'))}</h1>
        <p class="mu" style="font-size:17px;margin-bottom:24px;max-width:520px">${esc(t('hero_sub'))}</p>
        <div class="row">
          <button class="btn" onclick="go('explore')">${esc(t('cta_explore'))}</button>
          <button class="btn o" onclick="switchMode('lend')">${esc(t('cta_lend'))}</button>
        </div>
        <p class="mu" style="margin-top:20px;font-weight:500">Serving ${Object.keys(AREAS).length} Chennai neighbourhoods · Peer-to-peer rentals</p>
      </div>
      <div class="hv" aria-hidden="true">
        <div class="hv-card" style="left:2%;top:22px;transform:rotate(-4deg)">${art(S.items[0])}</div>
        <div class="hv-card" style="right:2%;top:0;transform:rotate(4deg)">${art(S.items[2])}</div>
        <div class="hv-card" style="left:27%;bottom:0">${art(S.items[4])}</div>
      </div>
    </section>

    <section class="sec">
      <div class="card">
        <label for="ai">${esc(t('smart_match'))} — What are you dressing for in ${esc(S.me.area)}?</label>
        <div class="row">
          <input id="ai" style="flex:1;min-width:220px" placeholder="e.g. College farewell next Friday, elegant under ₹700" onkeydown="if(event.key==='Enter')ask()">
          <button class="btn" onclick="ask()">${ic('spark')} ${esc(t('smart_match'))}</button>
        </div>
        <div id="aie" class="err"></div>
        <div class="row" style="margin-top:12px"><span class="mu">Occasions:</span>${occChips()}</div>
      </div>
    </section>

    <section class="sec">
      <div class="row sp mb">
        <div><h2>${esc(t('featured'))}</h2><p class="mu">Top matches near ${esc(S.me.area)} · <a href="#" onclick="go('find');return false">Refine preferences</a></p></div>
        <button class="btn o s" onclick="go('explore')">Explore all →</button>
      </div>
      <div class="row mb">${topCats.map(c => `<button class="ch" onclick="S.f.cat='${esc(c)}';go('explore')">${esc(c)}</button>`).join('')}<button class="ch" onclick="clearFilters();go('explore')">All</button></div>
      <div class="grid">${featured.map(m => card(m.it, m.sc)).join('') || empty()}</div>
    </section>

    <section class="sec">
      <h2>${esc(t('nav_how'))}</h2>
      <p class="mu mb">Simple, safe, hyperlocal clothing sharing in 4 steps.</p>
      <div class="g4">
        ${[
          ['1. Discover', 'Filter by Chennai locality, size, date & occasion.'],
          ['2. Book & Pay', 'Reserve dates with transparent pricing & refundable deposit.'],
          ['3. Local Handoff', 'Meet at a verified public point or choose doorstep delivery.'],
          ['4. Return & Refund', 'Return on time and receive your full deposit back.']
        ].map(s => `<div class="card"><b>${s[0]}</b><p class="mu" style="margin-top:6px">${s[1]}</p></div>`).join('')}
      </div>
    </section>

    <section class="sec card" style="background:var(--brand);color:var(--btxt)">
      <div class="g2" style="align-items:center">
        <div>
          <h2 style="color:var(--btxt)">Every member can both Rent &amp; Lend</h2>
          <p style="opacity:.9;margin:8px 0 16px">Switch seamlessly between Renting outfits for your next event and Lending from your wardrobe to earn steady income.</p>
          <button class="btn" style="background:var(--btxt);color:var(--brand)" onclick="switchMode('lend')">${esc(t('cta_lend'))}</button>
        </div>
        <div class="g2" style="gap:12px">
          <div class="card" style="background:rgba(255,255,255,0.1);border-color:rgba(255,255,255,0.2);color:var(--btxt)"><b>Refundable Deposits</b><div style="font-size:13px;opacity:.85">Protects your garments against damage or late returns.</div></div>
          <div class="card" style="background:rgba(255,255,255,0.1);border-color:rgba(255,255,255,0.2);color:var(--btxt)"><b>Smart Pricing</b><div style="font-size:13px;opacity:.85">Suggested daily rent &amp; deposit based on garment condition.</div></div>
        </div>
      </div>
    </section>

    <section class="sec">
      <div class="row sp mb">
        <div><h2>${esc(t('impact_title'))}</h2><p class="mu">Estimated community impact from shared wardrobes</p></div>
        <button class="btn o s" onclick="go('impact')">View Details</button>
      </div>
      ${impactCards(cm)}
    </section>

    <section class="sec">
      <h2>${esc(t('faq_title'))}</h2>
      <div class="g2" style="margin-top:12px">
        ${[
          ['Can I both rent and lend on one account?', 'Yes. Every logged-in user has a Renting / Lending mode switcher to book outfits or list their own wardrobe items.'],
          ['How do security deposits work?', 'A refundable deposit is held at booking and returned in full once the garment is returned in good condition.'],
          ['Is my home address shared publicly?', 'No. Only your Chennai locality (e.g., Velachery) is shown. Public meetup points are shared only after confirmation.'],
          ['Who handles cleaning?', 'Lenders clean and steam garments before handoff. Major damage claims are reviewed by CIRCLOSET Admin.']
        ].map(q => `<details class="card"><summary style="font-weight:600;cursor:pointer">${q[0]}</summary><p class="mu" style="margin-top:8px">${q[1]}</p></details>`).join('')}
      </div>
    </section>`;
}

function ask() {
  const txt = $('#ai').value.trim();
  if (txt.length < 5) { $('#aie').textContent = 'Please describe your occasion, budget, or preferred date.'; return; }
  const x = parseQuery(txt);
  if (!x.occ) { $('#aie').textContent = 'Try mentioning an occasion like wedding, interview, party, festival, or farewell.'; return; }
  S.q = Object.assign(S.q, {
    occ: x.occ, style: x.style || 'Any', budget: x.budget || S.q.budget,
    start: x.date || S.q.start, g: x.g || 'Any', size: x.size || S.q.size,
    ex: { Occasion: x.occ, Style: x.style || 'Any', Budget: x.budget ? fmt(x.budget) : 'Flexible', Date: x.date ? dfl(x.date) : 'Flexible' }
  });
  go('results');
}

function parseQuery(tStr) {
  const t = tStr.toLowerCase(), x = {};
  const oc = [
    [/wedding|marriage|reception|sangeet/, 'Wedding'],
    [/interview|placement/, 'Interview'],
    [/pongal|diwali|navaratri|onam|festival/, 'Festival'],
    [/photo|shoot/, 'Photoshoot'],
    [/farewell|college|cultural|fest\b/, 'College Event'],
    [/party|birthday|cocktail/, 'Party'],
    [/formal|corporate|conference/, 'Formal Event'],
    [/casual|outing|weekend/, 'Casual']
  ];
  for (const [r, o] of oc) if (r.test(t)) { x.occ = o; break; }
  const st = t.match(/elegant|traditional|modern|formal/);
  if (st) x.style = st[0][0].toUpperCase() + st[0].slice(1);
  const b = t.match(/(?:under|below|within|budget(?: of)?|upto|up to)\s*(?:₹|rs\.?)?\s*(\d[\d,]*)/) || t.match(/(?:₹|rs\.?)\s*(\d[\d,]*)/);
  if (b) x.budget = +b[1].replace(/,/g, '');
  const sz = t.match(/\bsize\s*(xxl|xl|xs|s|m|l)\b/);
  if (sz) x.size = sz[1].toUpperCase();
  if (/\b(men|boy|groom)\b/.test(t)) x.g = 'Men';
  if (/women|girl|saree|lehenga|bride|kurti/.test(t)) x.g = 'Women';
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dn = days.findIndex(d => t.includes(d)), n = new Date().getDay();
  if (dn >= 0) x.date = iso((dn - n + 7) % 7 || 7);
  else if (/tomorrow/.test(t)) x.date = iso(1);
  else if (/today/.test(t)) x.date = iso(0);
  else if (/weekend/.test(t)) x.date = iso((6 - n + 7) % 7 || 7);
  return x;
}

function explore() {
  const f = S.f;
  const brands = [...new Set(S.items.filter(i => i.live && i.ok).map(i => i.b))].sort();
  const selOpt = (id, label, arr, key, placeholder) => `
    <div><label for="${id}">${label}</label>
      <select id="${id}" onchange="setF('${key}',this.value)">
        <option value="">${placeholder}</option>
        ${arr.map(a => `<option value="${esc(a)}" ${a === f[key] ? 'selected' : ''}>${esc(a)}</option>`).join('')}
      </select>
    </div>`;

  return `
    <div class="row sp mb">
      <div>
        <h2>Explore Outfits</h2>
        <p id="cn" class="mu"></p>
      </div>
      <div class="row">
        <button class="btn o s ${S.exploreView === 'grid' ? 'on' : ''}" onclick="S.exploreView='grid';save();render(1)" aria-label="Grid view">${ic('grid')} Grid</button>
        <button class="btn o s ${S.exploreView === 'list' ? 'on' : ''}" onclick="S.exploreView='list';save();render(1)" aria-label="List view">${ic('list')} List</button>
        <button class="btn o s" onclick="clearFilters()">${esc(t('clear_filters'))}</button>
      </div>
    </div>
    <div class="card mb">
      <div class="f">
        <div><label for="ft">Search</label><input id="ft" value="${esc(f.txt)}" placeholder="${esc(t('search_placeholder'))}" oninput="setF('txt',this.value)"></div>
        ${selOpt('fc', 'Category', S.categories, 'cat', 'All Categories')}
        ${selOpt('fs', 'Size', ['Free', ...SZ], 'size', 'All Sizes')}
        ${selOpt('far', 'Locality', Object.keys(AREAS), 'area', 'All Chennai')}
        <div><label for="fmax">Max ₹/day</label><input id="fmax" type="number" min="0" placeholder="2000" value="${esc(f.maxP)}" oninput="setF('maxP',this.value)"></div>
        <div><label for="fr">Sort by</label>
          <select id="fr" onchange="setF('sort',this.value)">
            ${[['match', 'Best Match'], ['price_asc', 'Price: Low to High'], ['price_desc', 'Price: High to Low'], ['newest', 'Newest'], ['popular', 'Most Popular'], ['distance', 'Nearest']].map(a => `<option value="${a[0]}" ${a[0] === f.sort ? 'selected' : ''}>${a[1]}</option>`).join('')}
          </select>
        </div>
      </div>
      <details style="margin-top:12px">
        <summary class="mu" style="cursor:pointer;font-weight:600;font-size:13px">More filters (Brand, Colour, Occasion, Date)</summary>
        <div class="f" style="margin-top:12px">
          ${selOpt('fbr', 'Brand', brands, 'brand', 'All Brands')}
          ${selOpt('fcol', 'Colour', ['Black', 'Neutral', 'Red', 'Gold', 'Green', 'Blue', 'Pink'], 'color', 'All Colours')}
          ${selOpt('fo', 'Occasion', Object.values(OCC), 'occ', 'All Occasions')}
          <div><label for="fmin">Min ₹/day</label><input id="fmin" type="number" min="0" placeholder="0" value="${esc(f.minP)}" oninput="setF('minP',this.value)"></div>
          <div><label for="fa">Available on</label><input id="fa" type="date" min="${iso(0)}" value="${esc(f.start)}" onchange="setF('start',this.value)"></div>
        </div>
      </details>
    </div>
    <div id="lender-strip" class="mb"></div>
    <div id="gr" class="grid ${S.exploreView === 'list' ? 'list-view' : ''}"></div>`;
}

function grid() {
  const f = S.f, q = S.q;
  let L = S.items.filter(i =>
    i.live && i.ok &&
    (!S.user || S.user === 'admin' || (i.ownerId !== S.me.id && i.o !== S.me.name)) &&
    (!f.txt || (i.t + ' ' + i.b + ' ' + i.c + ' ' + i.o + ' ' + (i.desc || '')).toLowerCase().includes(f.txt.toLowerCase())) &&
    (!f.cat || i.c === f.cat) &&
    (!f.occ || i.occ.includes(f.occ)) &&
    (!f.size || i.s === f.size || i.s === 'Free') &&
    (!f.brand || i.b === f.brand) &&
    (!f.color || cf(i.col) === f.color) &&
    (!f.area || i.area === f.area || (i.serviceAreas || []).includes(f.area)) &&
    (!f.minP || i.p >= +f.minP) &&
    (!f.maxP || i.p <= +f.maxP) &&
    (!f.start || avail(i, f.start, f.start))
  );
  const sc = i => score(i, { ...q, start: f.start || q.start });
  const sorters = {
    match: (a, b) => sc(b).t - sc(a).t,
    price_asc: (a, b) => a.p - b.p,
    price_desc: (a, b) => b.p - a.p,
    newest: (a, b) => b.id - a.id,
    popular: (a, b) => b.n - a.n,
    distance: (a, b) => dist(a) - dist(b)
  };
  L.sort(sorters[f.sort] || sorters.match);
  const lenders = [...new Map(L.map(i => { const o = ownerInfo(i); return [o.n, { n: o.n, area: i.area, count: L.filter(x => ownerInfo(x).n === o.n).length }]; })).values()];
  const ls = $('#lender-strip');
  if (ls) {
    ls.innerHTML = lenders.length ? `<div class="row" style="gap:6px"><span class="mu" style="font-size:13px">Lenders with matching clothes (${lenders.length}):</span>${lenders.slice(0, 10).map(l => `<button class="ch" style="padding:4px 11px;font-size:12px" onclick="setF('txt','${esc(l.n)}');$('#ft').value='${esc(l.n)}'">${esc(l.n)} · ${esc(l.area)} (${l.count})</button>`).join('')}</div>` : '';
  }
  const gr = $('#gr');
  if (gr) gr.innerHTML = L.length ? L.map(i => card(i, f.sort === 'match' ? sc(i) : null)).join('') : empty();
  const cn = $('#cn');
  if (cn) cn.textContent = `${L.length} outfit${L.length === 1 ? '' : 's'} from ${lenders.length} lender${lenders.length === 1 ? '' : 's'}` + (f.start ? ` · available on ${df(f.start)}` : '');
}

function setF(k, v) { S.f[k] = v; save(); grid(); }
function clearFilters() {
  S.f = { txt: '', cat: '', occ: '', size: '', brand: '', color: '', area: '', minP: '', maxP: '', dist: 25, sort: 'match', start: '' };
  save(); render();
}

function categoriesPg() {
  return `
    <h2>All Clothing Categories</h2>
    <p class="mu mb">Explore outfits across ${S.categories.length} curated categories in Chennai.</p>
    <div class="g3">
      ${S.categories.map(c => {
        const list = S.items.filter(i => i.live && i.ok && i.c === c);
        const avg = list.length ? Math.round(list.reduce((a, i) => a + i.p, 0) / list.length) : 0;
        const sample = list[0];
        return `
          <div class="card" style="cursor:pointer;display:flex;gap:16px;align-items:center" onclick="S.f.cat='${esc(c)}';go('explore')">
            <div style="width:76px;height:90px;border-radius:12px;overflow:hidden;flex:none;background:var(--cream)">
              ${sample ? art(sample, 0) : ''}
            </div>
            <div>
              <h3>${esc(c)}</h3>
              <div class="mu">${list.length} item${list.length === 1 ? '' : 's'}</div>
              ${avg ? `<div class="pill" style="margin-top:6px">From ${fmt(Math.min(...list.map(x => x.p)))}/day</div>` : '<span class="pill c" style="margin-top:6px">Coming soon</span>'}
            </div>
          </div>`;
      }).join('')}
    </div>`;
}

function howItWorksPg() {
  return `
    <h2>How CIRCLOSET Works</h2>
    <p class="mu mb">Built for trust, hygiene, and effortless hyperlocal sharing across Chennai.</p>
    <div class="g2 mb">
      <div class="card">
        <h3>For Renters</h3>
        <ol style="padding-left:20px;margin-top:10px;display:grid;gap:8px">
          <li><b>Discover nearby:</b> Filter by Chennai locality, size, occasion, and budget.</li>
          <li><b>Check size & dates:</b> Use Smart Size Recommendation and the 28-day availability calendar.</li>
          <li><b>Request & pay securely:</b> Transparent rental + platform fee + refundable security deposit.</li>
          <li><b>Safe handoff:</b> Pick up at verified public meetup points or choose doorstep delivery.</li>
          <li><b>Return & get deposit back:</b> Return on time to receive 100% of your deposit.</li>
        </ol>
      </div>
      <div class="card">
        <h3>For Lenders</h3>
        <ol style="padding-left:20px;margin-top:10px;display:grid;gap:8px">
          <li><b>List in 2 minutes:</b> Upload photos, measurements, and get smart price suggestions.</li>
          <li><b>Approve requests:</b> Review renter trust score & message them before accepting.</li>
          <li><b>Earn passively:</b> Keep 90–94% of your rental fee while deposits protect your clothes.</li>
          <li><b>Track everything:</b> Manage inventory, pickup/return stages, and earnings in one dashboard.</li>
        </ol>
      </div>
    </div>
    <div class="card">
      <h3>Chennai Public Meetup Points</h3>
      <p class="mu mb">Exact home addresses are never exposed publicly. Verified meetup landmarks:</p>
      <div class="g3">${Object.entries(PICK).map(([k, v]) => `<div class="card" style="box-shadow:none;background:var(--cream)"><b>${esc(k)}</b><div class="mu">${esc(v)}</div></div>`).join('')}</div>
    </div>`;
}

function aboutPg() {
  return `
    <div class="card mb">
      <span class="pill">About CIRCLOSET 2.0</span>
      <h1 style="margin:12px 0">Wear More. Buy Less. Share More.</h1>
      <p class="mu" style="font-size:16px;max-width:740px">CIRCLOSET is a Chennai-first hyperlocal circular fashion marketplace designed for students, young professionals, and families. Instead of buying expensive outfits for a single wedding, interview, or college fest, neighbours can rent from each other affordably and sustainably.</p>
    </div>
    <div class="g2">
      <div class="card">
        <h3>Our Sustainability Mission</h3>
        <p class="mu" style="margin-top:8px">Fast fashion and single-wear occasion outfits create enormous textile waste and water consumption. By increasing the utilization of garments that already exist in Chennai wardrobes, every shared outfit reduces cost and environmental footprint.</p>
      </div>
      <div class="card">
        <h3>Prototype & Production Transparency</h3>
        <p class="mu" style="margin-top:8px">This application is a functional interactive prototype using browser LocalStorage persistence, demo accounts, and simulated checkout/notifications. Environmental metrics are transparent estimates based on configurable assumptions.</p>
      </div>
    </div>`;
}

function find() {
  const q = S.q;
  const sel = (id, arr, v, l) => `<div><label for="${id}">${l}</label><select id="${id}">${arr.map(a => `<option ${a === v ? 'selected' : ''}>${a}</option>`).join('')}</select></div>`;
  return `
    ${stepper(1)}
    <h2>Smart Occasion Matcher</h2>
    <p class="mu mb">Tell us your occasion and preferences — we rank nearby outfits and explain every score.</p>
    <div class="card">
      <div class="f">
        ${sel('q1', Object.values(OCC), q.occ, 'Occasion')}
        ${sel('q2', ['Any', 'Women', 'Men'], q.g, 'Category')}
        ${sel('q3', ['Any', ...SZ], q.size, 'Size')}
        ${sel('q4', ['Any', 'Elegant', 'Traditional', 'Modern', 'Formal'], q.style, 'Style')}
        ${sel('q5', ['Any', 'Red', 'Green', 'Blue', 'Gold', 'Pink', 'Neutral', 'Black'], q.color, 'Colour')}
        <div><label for="q6">Total rent budget (₹)</label><input id="q6" type="number" min="100" step="50" value="${q.budget}"></div>
        <div><label for="q7">Start date</label><input id="q7" type="date" min="${iso(0)}" value="${q.start}"></div>
        ${sel('q8', [1, 2, 3, 4, 5, 7], q.days, 'Duration (days)')}
        ${sel('q9', [3, 5, 10, 20, 30], q.max, 'Max distance (km)')}
        ${sel('q10', Object.keys(AREAS), S.me.area, 'Your locality')}
      </div>
      <div id="fe" class="err"></div>
      <button class="btn" style="margin-top:18px" onclick="runFind()">${ic('spark')} Find My Match</button>
    </div>`;
}

function runFind() {
  const g = id => $('#' + id).value, b = +g('q6');
  if (!b || b < 100) { $('#fe').textContent = 'Please enter a budget of at least ₹100.'; return; }
  if (!g('q7') || g('q7') < iso(0)) { $('#fe').textContent = 'Please choose a date from today onwards.'; return; }
  S.me.area = g('q10');
  S.q = { occ: g('q1'), g: g('q2'), size: g('q3'), style: g('q4'), color: g('q5'), budget: b, start: g('q7'), days: +g('q8'), max: +g('q9'), ex: null };
  go('results');
}

function results() {
  const q = S.q, m = matches(q), e = addd(q.start, q.days - 1), top = m[0];
  return `
    ${stepper(2)}
    <div class="row sp mb">
      <div>
        <h2>${m.length} matching outfits within ${q.max} km</h2>
        <p class="mu">${q.occ} · Size ${q.size} · ${fmt(q.budget)} · ${dfl(q.start)}${q.days > 1 ? ' – ' + df(e) : ''} · ${S.me.area}</p>
      </div>
      <button class="btn o s" onclick="go('find')">Edit Search</button>
    </div>
    ${q.ex ? `<div class="card mb" style="background:var(--gl)"><b>✦ What we understood</b><div class="row" style="margin-top:8px">${Object.entries(q.ex).map(([k, v]) => `<span class="pill c">${k} → ${esc(v)}</span>`).join('')}</div></div>` : ''}
    ${top ? `
      <div class="card mb g2" style="padding:0;overflow:hidden">
        <div style="cursor:pointer" onclick="go('item',${top.it.id})">${art(top.it, 0)}</div>
        <div style="padding:22px">
          <span class="pill">Best Match</span>
          <h2 style="margin-top:8px">${esc(top.it.t)}</h2>
          <p class="mu mb">${fmt(top.it.p)}/day · ${esc(top.it.area)} · ${esc(ownerInfo(top.it).n)}</p>
          ${factors(top.sc, top.it, q)}
          <button class="btn" style="margin-top:12px" onclick="go('item',${top.it.id})">View Outfit Details</button>
        </div>
      </div>
      <h3 class="mb">More Matches</h3>
      <div class="grid">${m.slice(1).map(x => card(x.it, x.sc)).join('')}</div>` : empty()}`;
}

function pickCalDate(itemId, dateStr) {
  if (!S.sel[itemId]) S.sel[itemId] = { s: dateStr, d: 1 };
  else S.sel[itemId].s = dateStr;
  save(); render(1);
}

function updateMeas(k, v) {
  if (!S.me.meas) S.me.meas = { prefSize: 'M', chest: 92, waist: 76, hip: 98, height: 164 };
  S.me.meas[k] = v;
  save(); render(1);
}

function itemPg() {
  const it = S.items.find(i => i.id == S.param);
  if (!it) return empty('Listing not found', 'This item may have been removed.');
  const q = S.q;
  const sl = S.sel[it.id] || (S.sel[it.id] = { s: q.start, d: q.days });
  const endStr = addd(sl.s, sl.d - 1);
  const o = ownerInfo(it);
  const av = avail(it, sl.s, endStr);
  const sc = score(it, { ...q, start: sl.s, days: sl.d });
  const fv = myFavs().includes(it.id);
  const sim = matches({ ...q, start: sl.s, days: sl.d }).filter(m => m.it.id !== it.id).slice(0, 4);
  const revs = S.reviews.filter(r => r.itemId === it.id);
  const viewCount = (it.imgs && it.imgs.length > 1) ? it.imgs.length : 3;
  const activeIdx = T.activeImg < viewCount ? T.activeImg : 0;
  const k = calcCost(it, sl.d, 'pickup');

  return `
    ${stepper(3)}
    <div class="g2" style="align-items:start">
      <div>
        <div class="card" style="padding:0;overflow:hidden;aspect-ratio:5/6;background:var(--cream)">
          ${art(it, activeIdx)}
        </div>
        <div class="thumbs">
          ${Array.from({ length: viewCount }).map((_, idx) => `
            <button class="thumb ${idx === activeIdx ? 'on' : ''}" onclick="T.activeImg=${idx};render(1)" aria-label="View image ${idx + 1}">
              ${art(it, idx)}
            </button>`).join('')}
        </div>
      </div>

      <div>
        <div class="row sp">
          <span class="pill">${esc(it.c)} · ${esc(it.b)}</span>
          <button class="btn o s" onclick="openReportModal('Listing',${it.id},'${esc(it.t)}')">${ic('flag')} Report</button>
        </div>
        <h1 style="font-size:32px;margin:10px 0 6px">${esc(it.t)}</h1>
        <p class="mu mb">${esc(it.desc || 'Curated Chennai community garment, freshly cleaned and ready to wear.')}</p>
        <div class="row mb">
          <span class="big">${fmt(it.p)}</span><span class="mu">/ day</span>
          <span class="mu">· ${stars(o.rating)} (${it.n} rentals)</span>
        </div>
        <div class="card mb" style="background:var(--cream);box-shadow:none">
          <div class="row sp"><span>Rental (${sl.d} day${sl.d > 1 ? 's' : ''})</span><b>${fmt(k.rent)}</b></div>
          <div class="row sp"><span>Platform fee (${k.rate}%)</span><b>${fmt(k.fee)}</b></div>
          <div class="row sp"><span>Refundable security deposit</span><b style="color:var(--green)">${fmt(it.d)}</b></div>
          <hr style="border:0;border-top:1px solid var(--line);margin:8px 0">
          <div class="row sp"><b>Estimated Total</b><b style="font-size:18px">${fmt(k.total)}</b></div>
        </div>

        <div class="g4 mb">
          <div class="card" style="padding:12px"><span class="mu">Size</span><br><b>${esc(it.s)}</b></div>
          <div class="card" style="padding:12px"><span class="mu">Condition</span><br><b>${esc(it.cd)}</b></div>
          <div class="card" style="padding:12px"><span class="mu">Cleaned</span><br><b>${it.clean}d ago</b></div>
          <div class="card" style="padding:12px"><span class="mu">Locality</span><br><b>${esc(it.area)}</b></div>
        </div>

        <div class="mb">
          <span class="mu">Occasions:</span>
          <div class="row" style="margin-top:6px">${it.occ.map(x => `<span class="pill c">${esc(x)}</span>`).join('')}</div>
        </div>

        <div class="card mb">
          <div class="row sp">
            <div>
              <b>${esc(o.n)}</b>
              <div class="mu">${o.completed} completed rentals · ${o.ret}% on-time returns</div>
            </div>
            <span class="pill ${o.v ? '' : 'w'}">${o.v ? '✓ Verified Lender' : 'Pending Verification'}</span>
          </div>
          <p class="mu" style="margin-top:8px;font-size:12.5px">${ic('shield', 'ic" style="width:14px;height:14px')} Service areas: ${esc((it.serviceAreas || [it.area]).join(', '))}. Exact address stays private.</p>
        </div>

        <div class="card mb">
          <div class="f mb">
            <div><label for="d1">Start Date</label><input id="d1" type="date" min="${iso(0)}" value="${sl.s}" onchange="S.sel[${it.id}].s=this.value||iso(0);save();render(1)"></div>
            <div><label for="d2">Duration</label>
              <select id="d2" onchange="S.sel[${it.id}].d=+this.value;save();render(1)">
                ${[1, 2, 3, 4, 5, 7].map(d => `<option value="${d}" ${d === sl.d ? 'selected' : ''}>${d} day${d > 1 ? 's' : ''}</option>`).join('')}
              </select>
            </div>
          </div>
          ${availCalendar(it, sl.s, sl.d)}
          <div style="margin-top:12px">
            ${av ? `<div class="al ok">✓ Available ${df(sl.s)}${sl.d > 1 ? ' – ' + df(endStr) : ''} · Return by 8:00 PM</div>` :
              `<div class="al">Selected dates overlap with an existing booking. Please pick green dates above.</div>`}
          </div>
        </div>

        ${S.user && (it.ownerId === S.me.id || it.o === S.me.name) ? `
          <div class="al mb">This is your own listing. You cannot rent your own item — only other members can book it.</div>
          <div class="row">
            <button class="btn" onclick="switchMode('lend')">Manage in Lender Dashboard</button>
          </div>` : `
          <div class="row">
            <button class="btn" ${av ? '' : 'disabled'} onclick="startCo(${it.id})">${esc(t('book_now'))}</button>
            <button class="btn o" onclick="toggleFav(${it.id})">${fv ? '♥ Saved' : '♡ Save'}</button>
            <button class="btn o" onclick="T.msgItem=!T.msgItem;render(1)">${ic('msg')} Message Lender</button>
          </div>`}

        ${T.msgItem ? `
          <div class="card" style="margin-top:12px">
            <label for="mg">Message to ${esc(o.n)}</label>
            <div class="row">
              <input id="mg" style="flex:1" maxlength="240" placeholder="Ask about fit, blouse/accessories, or pickup time..." onkeydown="if(event.key==='Enter')sendItemMsg(${it.id},'${esc(it.ownerId || 'u1')}','${esc(o.n)}')">
              <button class="btn s" onclick="sendItemMsg(${it.id},'${esc(it.ownerId || 'u1')}','${esc(o.n)}')">Send</button>
            </div>
          </div>` : ''}
      </div>
    </div>

    <div class="g2 sec" style="align-items:start">
      ${sizeHelperWidget(it)}
      <div class="card">
        ${factors(sc, it, q)}
        <hr style="border:0;border-top:1px solid var(--line);margin:16px 0">
        <h3>Reviews (${revs.length})</h3>
        ${revs.length ? revs.map(r => `
          <div style="padding:12px 0;border-bottom:1px solid var(--line)">
            <div class="row sp">
              <b>${esc(r.by)} <span class="pill" style="font-size:11px">✓ Verified Rental</span></b>
              <span>${stars(r.rating)}</span>
            </div>
            <p class="mu" style="margin-top:4px">${esc(r.comment)}</p>
            ${r.reply ? `<div class="mu" style="margin-top:4px;padding-left:10px;border-left:2px solid var(--green)"><b>Lender reply:</b> ${esc(r.reply)}</div>` : ''}
            <button class="btn o s" style="margin-top:6px;padding:3px 9px;font-size:11.5px" onclick="reportReview(${r.id})">Report review</button>
          </div>`).join('') : '<p class="mu" style="margin-top:8px">No written reviews yet for this garment.</p>'}
      </div>
    </div>

    ${sim.length ? `<div class="sec"><h3 class="mb">Similar Outfits Nearby</h3><div class="grid">${sim.map(m => card(m.it, m.sc)).join('')}</div></div>` : ''}`;
}

// Outfit Combination Studio ("Style Your Look")
function addToStudio(id) {
  if (!S.studioIds.includes(id)) {
    S.studioIds.push(id);
    save();
    toast('Added to Style Your Look Studio');
  } else {
    toast('Already in your Outfit Studio');
  }
  go('studio');
}

function removeFromStudio(id) {
  S.studioIds = S.studioIds.filter(x => x !== id);
  save(); render(1);
}

function saveOutfitCombo() {
  if (!requireAuth('studio')) return;
  const name = ($('#out-name')?.value || '').trim();
  if (!name) { toast('Enter a name for your outfit combination'); return; }
  if (S.studioIds.length < 2) { toast('Select at least 2 items to save a combination'); return; }
  S.savedOutfits.unshift({ id: 'out-' + Date.now(), name, itemIds: [...S.studioIds], created: iso(0) });
  save();
  toast('Outfit "' + name + '" saved!');
  render(1);
}

function bookStudioCombo() {
  if (!requireAuth('studio')) return;
  const items = S.studioIds.map(id => S.items.find(i => i.id === id)).filter(Boolean);
  const start = S.q.start, days = S.q.days, end = addd(start, days - 1);
  const availItems = items.filter(it => avail(it, start, end));
  if (!availItems.length) { toast('No selected items are available for those dates'); return; }
  availItems.forEach((it, idx) => {
    const k = calcCost(it, days, 'pickup');
    const id = 'CC-' + (24200 + S.bookings.length + idx);
    S.bookings.unshift({
      id, item: it.id, renter: S.me.name, renterId: 'me', start, end, days,
      rent: k.rent, dep: it.d, fee: k.fee, del: 0, creditUsed: 0, total: k.total,
      status: 'Requested', created: iso(0), rv: 0, ful: 'pickup', paymentStatus: 'Pending'
    });
  });
  notif(`Submitted booking requests for ${availItems.length} outfit items`, 'booking');
  toast(`Booked ${availItems.length} available item(s)! Track in Bookings.`);
  go('bookings');
}

function studioPg() {
  const selected = S.studioIds.map(id => S.items.find(i => i.id === id)).filter(Boolean);
  const start = S.q.start, days = S.q.days, end = addd(start, days - 1);
  const totalDaily = selected.reduce((a, i) => a + i.p, 0);
  const totalRent = totalDaily * days;
  const totalDep = selected.reduce((a, i) => a + i.d, 0);
  const availableItems = S.items.filter(i => i.live && i.ok);

  return `
    <div class="row sp mb">
      <div>
        <h2>Style Your Look — Outfit Studio</h2>
        <p class="mu">Combine Shirts + Trousers, Kurti + Accessories, Dress + Jacket, or Saree + Jewellery into one look.</p>
      </div>
      <div class="row">
        <label for="st-date" style="margin:0">Dates:</label>
        <input id="st-date" type="date" min="${iso(0)}" value="${start}" style="width:auto" onchange="S.q.start=this.value||iso(0);save();render(1)">
        <select style="width:auto" onchange="S.q.days=+this.value;save();render(1)">
          ${[1, 2, 3, 4, 5].map(d => `<option value="${d}" ${d === days ? 'selected' : ''}>${d} day${d > 1 ? 's' : ''}</option>`).join('')}
        </select>
      </div>
    </div>

    <div class="g2 mb" style="align-items:start">
      <div class="card">
        <h3>Your Outfit Board (${selected.length} items)</h3>
        ${selected.length ? `
          <div class="g3" style="margin:14px 0">
            ${selected.map(it => {
              const ok = avail(it, start, end);
              return `
                <div class="card" style="padding:10px;background:var(--cream);box-shadow:none">
                  <div style="aspect-ratio:5/6;border-radius:10px;overflow:hidden;margin-bottom:8px">${art(it, 0)}</div>
                  <b style="font-size:13.5px">${esc(it.t)}</b>
                  <div class="mu" style="font-size:12px">${fmt(it.p)}/day · ${esc(it.c)}</div>
                  <div class="row sp" style="margin-top:6px">
                    <span class="pill ${ok ? '' : 'w'}" style="font-size:11px">${ok ? 'Available' : 'Booked'}</span>
                    <button class="btn o s" style="padding:3px 8px" onclick="removeFromStudio(${it.id})">Remove</button>
                  </div>
                  ${ok ? `<button class="btn s w" style="margin-top:6px" onclick="S.sel[${it.id}]={s:'${start}',d:${days}};startCo(${it.id})">Book Item</button>` : ''}
                </div>`;
            }).join('')}
          </div>
          <div class="card" style="background:var(--gl);box-shadow:none">
            <div class="row sp"><span>Combined Daily Rent</span><b>${fmt(totalDaily)} / day</b></div>
            <div class="row sp"><span>Total Rent (${days} day${days > 1 ? 's' : ''})</span><b>${fmt(totalRent)}</b></div>
            <div class="row sp"><span>Combined Refundable Deposit</span><b>${fmt(totalDep)}</b></div>
          </div>
          <div class="row" style="margin-top:12px">
            <input id="out-name" style="flex:1" placeholder="Name this look (e.g., Sangeet Ready)">
            <button class="btn o" onclick="saveOutfitCombo()">Save Look</button>
            <button class="btn" onclick="bookStudioCombo()">Book Complete Look</button>
          </div>` : `<div class="al" style="margin-top:12px">Your outfit board is empty. Select items from the catalog to start styling.</div>`}
      </div>

      <div class="card">
        <h3>Saved Outfit Combinations (${S.savedOutfits.length})</h3>
        ${S.savedOutfits.length ? S.savedOutfits.map(o => `
          <div style="padding:10px 0;border-bottom:1px solid var(--line)" class="row sp">
            <div>
              <b>${esc(o.name)}</b>
              <div class="mu">${o.itemIds.length} items · Saved ${df(o.created)}</div>
            </div>
            <button class="btn o s" onclick="S.studioIds=[...${JSON.stringify(o.itemIds)}];save();render(1)">Load</button>
          </div>`).join('') : '<p class="mu">No saved combinations yet.</p>'}
      </div>
    </div>

    <h3 class="mb">Add Items to Your Outfit</h3>
    <div class="grid">
      ${availableItems.slice(0, 12).map(it => {
        const inStudio = S.studioIds.includes(it.id);
        return `
          <div class="card" style="padding:12px">
            <div style="aspect-ratio:5/6;border-radius:10px;overflow:hidden;margin-bottom:8px;cursor:pointer" onclick="go('item',${it.id})">${art(it, 0)}</div>
            <b>${esc(it.t)}</b>
            <div class="mu">${esc(it.c)} · ${fmt(it.p)}/day · Size ${esc(it.s)}</div>
            <button class="btn s w ${inStudio ? 'o' : ''}" style="margin-top:8px" onclick="${inStudio ? `removeFromStudio(${it.id})` : `addToStudio(${it.id})`}">
              ${inStudio ? '✓ Added (Remove)' : '+ Add to Look'}
            </button>
          </div>`;
      }).join('')}
    </div>`;
}

// Community Fashion Feed
function communityPg() {
  return `
    <div class="row sp mb">
      <div>
        <h2>Community Fashion Feed</h2>
        <p class="mu">Real outfits, styling tips, and circular fashion inspiration across Chennai.</p>
      </div>
    </div>

    <div class="card mb">
      <h3>Share Your Outfit Look</h3>
      <div class="f" style="margin-top:10px">
        <div><label for="cp-title">Look Title</label><input id="cp-title" maxlength="80" placeholder="e.g., Minimal linen look for Besant Nagar"></div>
        <div><label for="cp-item">Tag Linked Listing (optional)</label>
          <select id="cp-item">
            <option value="">None</option>
            ${S.items.filter(i => i.live).map(i => `<option value="${i.id}">${esc(i.t)} (${fmt(i.p)}/day)</option>`).join('')}
          </select>
        </div>
        <div><label for="cp-img">Outfit Photo (optional)</label><input id="cp-img" type="file" accept="image/*"></div>
      </div>
      <div style="margin-top:10px"><label for="cp-tip">Styling Tip</label><textarea id="cp-tip" rows="2" maxlength="300" placeholder="Share how you styled it or how much you saved..."></textarea></div>
      <button class="btn s" style="margin-top:10px" onclick="publishPost()">Publish Post</button>
    </div>

    <div class="g2">
      ${S.posts.filter(p => !p.removed).map(p => {
        const linked = p.itemId ? S.items.find(i => i.id == p.itemId) : null;
        return `
          <article class="card">
            <div class="row sp mb">
              <div><b>${esc(p.authorName)}</b> <span class="mu">· ${esc(p.area)} · ${df(p.date)}</span></div>
              <button class="btn o s" onclick="openReportModal('Community Post',${p.id},'${esc(p.title)}')">${ic('flag')}</button>
            </div>
            ${p.img ? `<img src="${p.img}" alt="${esc(p.title)}" style="width:100%;max-height:260px;object-fit:cover;border-radius:12px;margin-bottom:10px">` : (linked ? `<div style="max-height:220px;overflow:hidden;border-radius:12px;margin-bottom:10px;cursor:pointer" onclick="go('item',${linked.id})">${art(linked, 0)}</div>` : '')}
            <h3>${esc(p.title)}</h3>
            <p class="mu" style="margin:6px 0 10px">${esc(p.tip)}</p>
            ${linked ? `<div class="card" style="padding:10px;background:var(--cream);box-shadow:none;margin-bottom:10px;cursor:pointer" onclick="go('item',${linked.id})">
              <div class="row sp"><span><b>${esc(linked.t)}</b> · ${fmt(linked.p)}/day</span><span class="pill">Rent This Look →</span></div>
            </div>` : ''}
            <div class="row sp">
              <div class="row">
                <button class="btn o s" onclick="likePost(${p.id})">${p.likedByMe ? '♥' : '♡'} ${p.likes}</button>
                <button class="btn o s" onclick="savePost(${p.id})">${p.saved ? '★ Saved' : '☆ Save'}</button>
              </div>
              <span class="mu">${p.comments.length} comment${p.comments.length === 1 ? '' : 's'}</span>
            </div>
            <div style="margin-top:10px;border-top:1px solid var(--line);padding-top:10px">
              ${p.comments.map(c => `<div class="mu" style="margin-bottom:4px"><b style="color:var(--ink)">${esc(c.by)}:</b> ${esc(c.text)}</div>`).join('')}
              <div class="row" style="margin-top:8px">
                <input id="cm-${p.id}" style="flex:1;padding:7px 10px" placeholder="Add a comment...">
                <button class="btn s o" onclick="commentPost(${p.id})">Post</button>
              </div>
            </div>
          </article>`;
      }).join('')}
    </div>`;
}

function publishPost() {
  if (!requireAuth('community')) return;
  const title = $('#cp-title').value.trim(), tip = $('#cp-tip').value.trim(), itemId = +$('#cp-item').value || null;
  if (!title || !tip) { toast('Please add a title and styling tip'); return; }
  const f = $('#cp-img').files[0];
  const add = img => {
    S.posts.unshift({
      id: Date.now(), authorId: 'me', authorName: S.me.name, area: S.me.area,
      title, tip, itemId, img, tags: ['Community'], likes: 1, likedByMe: true, saved: false, reported: false, date: iso(0), comments: []
    });
    save(); toast('Post published to Community Feed!'); render(1);
  };
  if (f && f.size < 500000) { const r = new FileReader(); r.onload = () => add(r.result); r.readAsDataURL(f); } else add(null);
}
function likePost(id) {
  const p = S.posts.find(x => x.id === id);
  p.likedByMe = !p.likedByMe;
  p.likes += p.likedByMe ? 1 : -1;
  if (p.likedByMe && S.user && p.authorId && p.authorId !== S.me.id) {
    notif(`${S.me.name} liked your post "${p.title}"`, 'community', p.authorId);
  }
  save(); render(1);
}
function savePost(id) { const p = S.posts.find(x => x.id === id); p.saved = !p.saved; save(); toast(p.saved ? 'Post saved' : 'Removed from saved'); render(1); }
function commentPost(id) {
  if (!requireAuth('community')) return;
  const txt = $('#cm-' + id).value.trim();
  if (!txt) return;
  const p = S.posts.find(x => x.id === id);
  p.comments.push({ by: S.me.name, text: txt, time: 'Just now' });
  if (p.authorId && p.authorId !== S.me.id) {
    notif(`${S.me.name} commented on your post "${p.title}"`, 'community', p.authorId);
  }
  save(); render(1);
}
