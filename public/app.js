// CIRCLOSET 2.0 — Router, Global Navigation, Auth Guard & App Shell

function go(r, p = null) {
  S.route = r;
  S.param = p;
  T.bell = false;
  T.mobileMenu = false;
  T.activeImg = 0;
  T.msgItem = false;
  save();
  render();
  window.scrollTo(0, 0);
}

function requireAuth(targetRoute, targetParam = null) {
  if (S.user) return true;
  T.nextRoute = targetRoute;
  T.nextParam = targetParam;
  toast('Please sign in to access this feature');
  go('login');
  return false;
}

function toggleFav(id) {
  if (!requireAuth('explore')) return;
  const favs = myFavs();
  const i = favs.indexOf(id);
  if (i < 0) favs.push(id);
  else favs.splice(i, 1);
  toast(i < 0 ? 'Saved to wishlist' : 'Removed from wishlist');
  save();
  render(1);
}

function toggleLang() {
  S.lang = S.lang === 'en' ? 'ta' : 'en';
  document.documentElement.lang = S.lang;
  save();
  render(1);
}

function toggleTheme() {
  const r = document.documentElement;
  r.dataset.theme = r.dataset.theme === 'dark' ? 'light' : 'dark';
}

function setLocality(area) {
  S.me.area = area;
  save();
  toast('Location set to ' + area);
  render(1);
}

function switchMode(mode) {
  if (!S.user) {
    S.mode = mode;
    T.nextRoute = mode === 'lend' ? 'list' : 'explore';
    toast('Sign in to ' + (mode === 'lend' ? 'start lending your clothes' : 'rent outfits'));
    go('login');
    return;
  }
  S.mode = mode;
  save();
  go(mode === 'lend' ? 'wardrobe' : 'explore');
}

function toggleBell() {
  T.bell = !T.bell;
  const p = $('#bp');
  if (!p) return;
  if (!T.bell) { p.style.display = 'none'; return; }
  const list = myNotifs();
  p.style.display = 'block';
  p.innerHTML = `
    <div class="row sp mb">
      <b>Notifications</b>
      <button class="btn o s" style="padding:3px 9px" onclick="go('notifications')">View All</button>
    </div>
    ${list.slice(0, 6).map(n => `
      <div style="padding:8px 0;border-bottom:1px solid var(--line);opacity:${n.read ? 0.65 : 1}">
        <div style="font-size:13px">${esc(n.m)}</div>
        <div class="mu" style="font-size:11px">${esc(n.t)}</div>
      </div>`).join('') || '<p class="mu">No notifications for you yet.</p>'}`;
}

function render(keepScroll = false) {
  const y = window.scrollY;
  const r = S.route || 'home';
  const VIEWS = {
    home,
    explore,
    categories: categoriesPg,
    how: howItWorksPg,
    studio: studioPg,
    community: communityPg,
    about: aboutPg,
    find,
    results,
    item: itemPg,
    login: loginPg,
    checkout,
    confirm,
    bookings,
    wishlist: wishlistPg,
    messages: messagesPg,
    notifications: notificationsPg,
    referrals: referralsPg,
    impact,
    profile,
    wardrobe,
    list: listPg,
    admin
  };

  const viewFn = VIEWS[r] || home;
  const unreadNotifs = myNotifs().filter(n => !n.read).length;
  const unreadMsgs = myThreads().reduce((a, th) => a + threadUnread(th), 0);

  const globalNav = [
    ['home', t('nav_home')],
    ['explore', t('nav_explore')],
    ['how', t('nav_how')],
    ['community', t('nav_community')]
  ];

  const isLend = S.mode === 'lend';
  const userNav = S.user === 'admin'
    ? [['admin', 'Admin Panel', 'admin']]
    : S.user === 'me'
      ? (isLend
          ? [
              ['wardrobe', 'Lender Dashboard', 'hanger'],
              ['list', '+ List Clothing', 'plus'],
              ['messages', `Messages${unreadMsgs ? ` (${unreadMsgs})` : ''}`, 'msg'],
              ['profile', 'Profile', 'user']
            ]
          : [
              ['bookings', 'My Bookings', 'cal'],
              ['wishlist', 'Wishlist', 'heart'],
              ['messages', `Messages${unreadMsgs ? ` (${unreadMsgs})` : ''}`, 'msg'],
              ['profile', 'Profile', 'user']
            ])
      : [];

  const pageHtml = viewFn();

  $('#app').innerHTML = `
    <header class="site-header">
      <div class="header-inner">
        <button class="logo" onclick="go('home')">
          <span class="logo-mark">C</span>
          <span>CIRCLOSET</span>
        </button>

        <nav class="nav-links" aria-label="Global Navigation">
          ${globalNav.map(n => `<button class="nav-link ${r === n[0] ? 'on' : ''}" onclick="go('${n[0]}')">${esc(n[1])}</button>`).join('')}
        </nav>

        <div class="header-actions">
          <div class="loc-pill" title="Select Chennai Locality">
            ${ic('pin', 'ic" style="width:14px;height:14px')}
            <select aria-label="Chennai Locality" onchange="setLocality(this.value)">
              ${Object.keys(AREAS).map(a => `<option ${S.me.area === a ? 'selected' : ''}>${a}</option>`).join('')}
            </select>
          </div>
          <button class="lang-btn" onclick="toggleLang()" aria-label="Switch language">${S.lang === 'en' ? 'தமிழ்' : 'EN'}</button>
          <button class="icon-btn" onclick="toggleTheme()" aria-label="Toggle theme">${ic('moon')}</button>
          ${S.user ? `
            <button class="icon-btn" onclick="toggleBell()" aria-label="Notifications">
              ${ic('bell')}
              ${unreadNotifs ? `<span class="badge-dot">${unreadNotifs}</span>` : ''}
            </button>
            <button class="btn s" onclick="go('${S.user === 'admin' ? 'admin' : 'profile'}')">
              ${S.user === 'admin' ? 'Admin' : esc(S.me.name.split(' ')[0])}
            </button>` : `
            <button class="btn s" onclick="go('login')">${esc(t('nav_login'))}</button>`}
          <button class="icon-btn mobile-toggle" onclick="T.mobileMenu=!T.mobileMenu;$('#mob-nav').classList.toggle('open')" aria-label="Open menu">${ic('menu')}</button>
        </div>
      </div>

      <div id="mob-nav" class="mobile-drawer ${T.mobileMenu ? 'open' : ''}">
        ${globalNav.map(n => `<button class="nav-link ${r === n[0] ? 'on' : ''}" style="text-align:left" onclick="go('${n[0]}')">${esc(n[1])}</button>`).join('')}
      </div>

      <div id="bp" class="card bell-pop" style="display:none"></div>
    </header>

    ${userNav.length ? `
      <div class="role-bar">
        <div class="role-bar-inner">
          <div class="row" style="gap:14px">
            ${S.user !== 'admin' ? `
              <div class="mode-switch" role="group" aria-label="Account Mode">
                <button class="${!isLend ? 'on' : ''}" onclick="switchMode('rent')">Renting</button>
                <button class="${isLend ? 'on' : ''}" onclick="switchMode('lend')">Lending</button>
              </div>` : ''}
            <div class="role-tabs" role="navigation" aria-label="Dashboard">
              ${userNav.map(n => `<button class="role-tab ${r === n[0] ? 'on' : ''}" onclick="go('${n[0]}')">${ic(n[2])} ${esc(n[1])}</button>`).join('')}
            </div>
          </div>
        </div>
      </div>` : ''}

    <main id="main-content" class="container">
      ${pageHtml}
    </main>

    <footer class="site-footer">
      <div class="footer-inner">
        <div>
          <div class="logo" onclick="go('home')"><span class="logo-mark">C</span> CIRCLOSET</div>
          <p class="mu" style="margin-top:8px">${esc(t('tagline'))}<br>Chennai's hyperlocal clothing-sharing & circular fashion marketplace.</p>
        </div>
        <div>
          <b>Marketplace</b>
          <div class="footer-links">
            <button onclick="go('explore')">Explore Outfits</button>
            <button onclick="go('find')">Smart Occasion Matcher</button>
            <button onclick="switchMode('lend')">Start Lending</button>
          </div>
        </div>
        <div>
          <b>Community &amp; Impact</b>
          <div class="footer-links">
            <button onclick="go('community')">Community Feed</button>
            <button onclick="go('impact')">Circular Fashion Impact</button>
            <button onclick="go('how')">How CIRCLOSET Works</button>
            <button onclick="go('about')">About</button>
          </div>
        </div>
        <div>
          <b>Contact (Chennai Pilot)</b>
          <p class="mu" style="margin-top:8px">help@circloset.in<br>Velachery · Anna Nagar · Adyar · T. Nagar<br>© 2026 CIRCLOSET Prototype</p>
        </div>
      </div>
    </footer>`;

  if (r === 'explore') grid();
  if (r === 'list' && $('#sg')) sugPrice();
  if (keepScroll) window.scrollTo(0, y);
}

function syncFromStorage() {
  try {
    const raw = localStorage.getItem('circloset2');
    if (!raw) return;
    const shared = JSON.parse(raw);
    const prevUnread = myNotifs().filter(n => !n.read).length;
    const { user, me, mode, route, param, activeThread } = S;
    Object.assign(S, shared, { user, me, mode, route, param, activeThread });
    const newList = myNotifs();
    const newUnread = newList.filter(n => !n.read).length;
    if (S.user && newUnread > prevUnread && newList[0]) {
      toast(newList[0].m);
    }
    render(1);
  } catch (e) {}
}

if (typeof syncChannel !== 'undefined' && syncChannel) {
  syncChannel.onmessage = () => syncFromStorage();
}
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('storage', e => { if (e.key === 'circloset2') syncFromStorage(); });
}

window.addEventListener('DOMContentLoaded', () => render());
if (document.readyState !== 'loading') render();
