// Accounts + cloud saves for LIL SYNN: Broken Hearts (Supabase, project lilsynn-games).
// window.LSAuth = { open(), close(), status(), user() }. Local-first: localStorage is always written first and the
// game never waits on the network. supabase-js is imported lazily from the import map ('@supabase/supabase-js' -> esm.sh),
// so with no network the game still boots and this panel just says progress is saved on this device.
// Only the PUBLIC publishable key lives here. Never put a service_role key (or any secret) in this repo.
const SB_URL = 'https://hmhyfzwxvghagmkqlquh.supabase.co';
const SB_KEY = 'sb_publishable_QUNafxqIsSYO6WwcHbKWAw_WV0R2HGv';
const REDIRECT = 'https://lilsynn.com/game/classic/';
const GAME = 'classic', VERSION = 1;

let sb = null, sbLoading = null, user = null, ctx = null, syncState = 'local', lastSync = 0, lastErr = '';

function loadClient() {
  if (sb) return Promise.resolve(sb);
  if (sbLoading) return sbLoading;
  sbLoading = import('@supabase/supabase-js').then((m) => {
    sb = m.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'lsbh_auth' } });
    sb.auth.onAuthStateChange((ev, session) => { if (session && session.user) setTimeout(() => onSignedIn(session.user), 0); else if (ev === 'SIGNED_OUT') onSignedOut(); });
    return sb;
  }).catch((e) => { sbLoading = null; throw e; });
  return sbLoading;
}

// ---- cloud adapter for progress.js ----
const adapter = {
  async pull() {
    if (!sb || !user) return null;
    const { data, error } = await sb.from('saves').select('data, updated_at, version').eq('game', GAME).maybeSingle();
    if (error) throw error;
    if (!data || !data.data) return null;
    const s = data.data; if (!s.updatedAt && data.updated_at) s.updatedAt = Date.parse(data.updated_at) || 0;
    return s;
  },
  async push(save) {
    if (!sb || !user) return;
    setSync('syncing');
    try {
      const { error } = await sb.from('saves').upsert({ user_id: user.id, game: GAME, version: VERSION, data: save, updated_at: new Date(save.updatedAt || Date.now()).toISOString() }, { onConflict: 'user_id,game' });
      if (error) throw error;
      lastSync = Date.now(); setSync('synced');
    } catch (e) { lastErr = (e && e.message) || 'offline'; setSync('error'); }
  },
};

function setSync(s) { syncState = s; render(); }

async function onSignedIn(u) {
  const fresh = !user || user.id !== u.id; user = u;
  if (!ctx) return;
  ctx.SAVE.setCloudAdapter(adapter);
  if (!fresh) { render(); return; }
  setSync('syncing');
  try {
    const kept = await ctx.SAVE.syncFromCloud(ctx.getSave());
    if (kept !== ctx.getSave()) { ctx.setSave(kept); ctx.toast && ctx.toast('Cloud save loaded.', 2.2); }
    lastSync = Date.now(); setSync('synced');
  } catch (e) { lastErr = (e && e.message) || 'offline'; setSync('error'); }
}
function onSignedOut() { user = null; if (ctx) ctx.SAVE.setCloudAdapter(null); setSync('local'); }

// ---- panel (same card/panel style as the other menus) ----
let el = null, mode = 'in', msg = '';
const $ = (id) => document.getElementById(id);
function build() {
  if (el) return el;
  el = document.createElement('div'); el.id = 'account'; el.className = 'card'; el.style.zIndex = '40';
  el.innerHTML = `<div class="cardInner panel" style="max-width:380px;width:100%">
    <div class="kicker">ACCOUNT · CLOUD SAVE</div>
    <h2 id="acTitle">SIGN IN</h2>
    <p id="acStatus" class="story" style="margin:.3em 0 .6em"></p>
    <div id="acForm">
      <input id="acEmail" type="email" autocomplete="email" placeholder="email" aria-label="Email" style="width:100%;margin:4px 0">
      <input id="acPass" type="password" autocomplete="current-password" placeholder="password (6+ characters)" aria-label="Password" style="width:100%;margin:4px 0">
      <button id="acGo" class="big">SIGN IN</button>
      <button id="acMagic">EMAIL ME A SIGN-IN LINK</button>
      <button id="acSwap">NEW HERE? CREATE ACCOUNT</button>
    </div>
    <div id="acUser" style="display:none">
      <button id="acSync" class="big">SYNC NOW</button>
      <button id="acOut">SIGN OUT</button>
    </div>
    <p id="acMsg" class="story" style="min-height:1.2em"></p>
    <button id="acBack" data-back="1">BACK</button>
  </div>`;
  (document.getElementById('stage') || document.body).appendChild(el);
  for (const i of el.querySelectorAll('input')) {
    i.style.cssText += ';box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid rgba(255,216,138,.5);background:rgba(10,4,20,.8);color:#fff;font-size:16px';
    i.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') submit(); if (e.key === 'Escape') close(); });
  }
  $('acGo').onclick = submit;
  $('acSwap').onclick = () => { mode = mode === 'in' ? 'up' : 'in'; msg = ''; render(); };
  $('acMagic').onclick = magic;
  $('acOut').onclick = signOut;
  $('acSync').onclick = syncNow;
  $('acBack').onclick = close;
  el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  return el;
}
function statusLine() {
  if (!user) return syncState === 'offline' ? 'Offline. Your progress is saved on this device.' : 'Sign in to keep your progress on every device. Playing without an account still saves on this device.';
  const t = lastSync ? new Date(lastSync).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '';
  const s = syncState === 'syncing' ? 'Syncing…' : syncState === 'synced' ? `Synced ${t}` : syncState === 'error' ? 'Could not reach the cloud. Saved on this device; will retry on next save.' : 'Cloud save on.';
  return `Signed in as ${user.email}. ${s}`;
}
function render() {
  if (!el) return;
  $('acTitle').textContent = user ? 'ACCOUNT' : mode === 'in' ? 'SIGN IN' : 'CREATE ACCOUNT';
  $('acStatus').textContent = statusLine();
  $('acForm').style.display = user ? 'none' : '';
  $('acUser').style.display = user ? '' : 'none';
  $('acGo').textContent = mode === 'in' ? 'SIGN IN' : 'SIGN UP';
  $('acSwap').textContent = mode === 'in' ? 'NEW HERE? CREATE ACCOUNT' : 'HAVE AN ACCOUNT? SIGN IN';
  $('acPass').autocomplete = mode === 'in' ? 'current-password' : 'new-password';
  $('acMsg').textContent = msg;
}
const say = (m) => { msg = m; render(); };
const fields = () => ({ email: ($('acEmail').value || '').trim(), password: $('acPass').value || '' });
async function client() {
  try { return await loadClient(); } catch (e) { syncState = 'offline'; say('Can\u2019t reach the account service right now. Your progress is saved on this device.'); return null; }
}
async function submit() {
  const { email, password } = fields();
  if (!/^\S+@\S+\.\S+$/.test(email)) return say('Enter your email.');
  if (password.length < 6) return say('Password needs 6 or more characters.');
  const c = await client(); if (!c) return; say(mode === 'in' ? 'Signing in…' : 'Creating your account…');
  try {
    if (mode === 'in') {
      const { error } = await c.auth.signInWithPassword({ email, password });
      if (error) throw error; $('acPass').value = ''; say('Welcome back.');
    } else {
      const { data, error } = await c.auth.signUp({ email, password, options: { emailRedirectTo: REDIRECT } });
      if (error) throw error; $('acPass').value = '';
      if (data && data.session) say('Account created. Cloud save is on.');
      else { mode = 'in'; say('Check your email to confirm your account, then sign in here.'); }
    }
  } catch (e) { say(nice(e)); }
}
async function magic() {
  const { email } = fields();
  if (!/^\S+@\S+\.\S+$/.test(email)) return say('Enter your email first.');
  const c = await client(); if (!c) return; say('Sending…');
  try { const { error } = await c.auth.signInWithOtp({ email, options: { emailRedirectTo: REDIRECT } }); if (error) throw error; say('Check your email for a sign-in link.'); } catch (e) { say(nice(e)); }
}
async function signOut() { const c = await client(); if (!c) return; try { await c.auth.signOut(); } catch (e) {} onSignedOut(); say('Signed out. Progress stays on this device.'); }
async function syncNow() { if (!user || !ctx) return; await onSignedInForce(); }
async function onSignedInForce() { const u = user; user = null; await onSignedIn(u); }
function nice(e) {
  const m = (e && e.message) || String(e);
  if (/invalid login/i.test(m)) return 'Email or password is wrong.';
  if (/not confirmed/i.test(m)) return 'Confirm your email first (check your inbox), then sign in.';
  if (/already registered/i.test(m)) return 'That email already has an account. Sign in instead.';
  if (/rate limit|too many/i.test(m)) return 'Too many tries. Wait a minute and try again.';
  if (/fetch|network/i.test(m)) return 'Can\u2019t reach the account service. Your progress is saved on this device.';
  return m;
}
function open() { build(); msg = ''; render(); el.classList.add('show'); setTimeout(() => { const f = user ? $('acSync') : $('acEmail'); f && f.focus(); }, 30); client(); }
function close() { if (el) el.classList.remove('show'); }

// Called once by main.js after boot. ctx = { SAVE, getSave, setSave, toast }.
export async function initAuth(c) {
  ctx = c;
  // restore an existing session (or one arriving in the URL from a magic/confirm link) only when one might exist,
  // so a player who never signed in never touches the network
  const maybe = /access_token|code=|type=(signup|magiclink|recovery)/.test(location.hash + location.search) || Object.keys(localStorage).some((k) => k.startsWith('lsbh_auth'));
  if (!maybe) return;
  try {
    const c2 = await loadClient();
    const { data } = await c2.auth.getSession();
    if (data && data.session) onSignedIn(data.session.user);
  } catch (e) { syncState = 'offline'; }
}
// LSAuth.client(): the one supabase-js client (Promise), shared with the 🛒 shop (shop.js / game/shop/shop-core.js) so the
// game never builds a second auth client on the same 'lsbh_auth' storage key.
window.LSAuth = { open, close, status: () => syncState, user: () => user, client: () => loadClient() };
