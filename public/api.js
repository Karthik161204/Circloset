// CIRCLOSET 2.0 — Backend API Client, CSRF, Timeout Handling & Real-Time SSE
let _csrfToken = null;
let _sse = null;

async function apiFetch(url, opts = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeout || 10000);
  const headers = Object.assign({ 'Content-Type': 'application/json' }, opts.headers || {});
  if (_csrfToken && opts.method && opts.method !== 'GET') {
    headers['X-CSRF-Token'] = _csrfToken;
  }
  try {
    const res = await fetch(url, {
      method: opts.method || 'GET',
      headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      credentials: 'same-origin',
      signal: ctrl.signal
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && S.user) {
      S.user = null;
      _csrfToken = null;
      disconnectSSE();
      toast('Session expired. Please sign in again.');
      go('login');
      throw new Error(data.error || 'Session expired');
    }
    if (!res.ok) {
      throw new Error(data.error || `Request failed (${res.status})`);
    }
    return data;
  } catch (err) {
    if (err.name === 'AbortError') {
      throw new Error('Network request timed out. Please check your connection and retry.');
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

async function hydrateFromServer(keepScroll = true) {
  try {
    const data = await apiFetch('/api/bootstrap');
    if (data.csrfToken) _csrfToken = data.csrfToken;
    S.user = data.user;
    if (data.me) S.me = data.me;
    S.categories = data.categories || S.categories;
    S.cfg = data.cfg || S.cfg;
    S.items = (data.items || []).map(it => ({
      ...it,
      blk: [...(it.blk || []), ...(it.activeBookings || [])]
    }));
    S.reviews = data.reviews || [];
    S.posts = data.posts || [];
    S.bookings = data.bookings || [];
    S.payments = data.payments || [];
    S.refunds = data.refunds || [];
    S.payouts = data.payouts || [];
    S.threads = data.threads || [];
    S.notifs = data.notifs || [];
    S.reports = data.reports || [];
    S.auditLogs = data.auditLogs || [];
    S.users = data.users || data.usersPublic || [];
    if (S.me) {
      S.favsByUser[S.me.id] = data.favs || [];
      S.collectionsByUser[S.me.id] = data.collections || [];
    }
    if (S.user && !_sse) connectSSE();
    if (!S.user && _sse) disconnectSSE();
    render(keepScroll);
  } catch (err) {
    console.warn('Server bootstrap unavailable, using local fallback:', err.message);
  }
}

function connectSSE() {
  if (typeof EventSource === 'undefined' || _sse || !S.user) return;
  try {
    _sse = new EventSource('/api/events');
    _sse.addEventListener('notification', e => {
      try {
        const d = JSON.parse(e.data);
        if (d.message) toast(d.message);
      } catch (_) {}
      hydrateFromServer(true);
    });
    _sse.addEventListener('message', () => {
      hydrateFromServer(true);
    });
    _sse.onerror = () => {
      disconnectSSE();
      setTimeout(() => { if (S.user) connectSSE(); }, 5000);
    };
  } catch (_) {}
}

function disconnectSSE() {
  if (_sse) { _sse.close(); _sse = null; }
}
