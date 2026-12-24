// ROAD TO HER · sign-in gate (owner request 2026-12-04): sign up / sign in is the first thing a player sees, before
// the title menu, unless a session is already saved on this device (then it never shows). Supabase Auth via online.js.
// Also: cloud-save choice prompt, and an Account section (Sign out) at the bottom of every Settings tab.
// Styles: css/online.css (.ag-*). The game keeps loading behind the gate; main.js awaits authGate() before showTitle().
import { Net, CFG, initNet, signIn, signUp, resetPassword, setNewPassword, signOut, errText } from './online.js';
import { Store } from './save.js';
import { UI } from './ui.js';

const SDK_SRC = 'vendor/supabase/supabase.js';   // pinned supabase-js v2 UMD build (no CDN); sets window.supabase
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const withTimeout = (p, ms) => Promise.race([p, sleep(ms).then(() => { throw new Error('timeout'); })]);
const NETERR = /fetch|network|load failed|timeout|offline|reach/i;
const netText = 'Can\u2019t reach the LIL SYNN servers. Check your connection and try again.';
const nice = m => (m && NETERR.test(m)) ? netText : m;

// recovery links land here with #...type=recovery; read it before supabase-js consumes the hash
const RECOVERY = /type=recovery/.test(location.hash);
function storedSession() {
  try { const v = JSON.parse(localStorage.getItem(CFG.storageKey) || 'null'); return !!(v && (v.refresh_token || (v.currentSession && v.currentSession.refresh_token))); }
  catch (e) { return false; }
}
// a fresh ROSIE run (code switch) must not pull an older ROSIE cloud save; main.js consumes the flag later
try { if (Store.rosie && sessionStorage.getItem('rth_autostart') === 'new') Net.freshSlot = true; } catch (e) {}

// README 210 (owner 2026-12-23): no access code any more; this popup is the way in. A new visitor lands on Create account,
// a device that has signed in before lands on Sign in; both are equal tabs on the same popup.
const KNOWN = 'rth_known_user';
const knownDevice = () => { try { return !!localStorage.getItem(KNOWN); } catch (e) { return false; } };
const G = { el: null, view: 'loading', mode: knownDevice() ? 'in' : 'up', email: '', busy: false, msg: '', offline: false, pass: null, passed: false };
// 2026-12-09: ONE owner per online event. While this gate is up it handles {choose} (Which progress?), {toast} and
// 'recovery'; once it has passed, online-ui.js handles them (it checks Net.gateUp). Before this both modules answered
// every event, so a guest-vs-account save conflict showed two "Which progress?" dialogs and every toast twice.
Net.gateUp = true;
const done = new Promise(r => { G.pass = r; });

// ---------------------------------------------------------------------------------------------------------------
function loadSdk() {
  if (window.supabase && window.supabase.createClient) return Promise.resolve();
  return new Promise((res, rej) => {
    const old = document.getElementById('sbSdk'); if (old) old.remove();
    const s = document.createElement('script'); s.id = 'sbSdk'; s.src = SDK_SRC + (old ? '?r=' + Date.now() : '');
    const t = setTimeout(() => rej(new Error('timeout')), 15000);
    s.onload = () => { clearTimeout(t); window.supabase && window.supabase.createClient ? res() : rej(new Error('sdk')); };
    s.onerror = () => { clearTimeout(t); rej(new Error('offline')); };
    document.head.appendChild(s);
  });
}

async function connect() {
  const silent = storedSession() && !RECOVERY;
  if (!silent) render('loading');
  try { await loadSdk(); } catch (e) {
    if (silent) { finish('offline'); return; }           // signed in before: never lock them out for a network blip
    return fail(netText);
  }
  initNet();
  if (!Net.sb) return silent ? finish('offline') : fail('Online features couldn\u2019t start on this browser.');
  if (RECOVERY) { render('recovery'); return; }
  let session = null;
  try { const r = await withTimeout(Net.sb.auth.getSession(), 12000); session = r && r.data ? r.data.session : null; }
  catch (e) { if (silent) { finish('offline'); return; } return fail(netText); }
  if (session && session.user) { Net.user = Net.user || session.user; await afterSignIn(); return; }
  render('signin');
}
function fail(msg) { G.msg = msg; G.offline = true; render('error'); }

// wait (briefly) for online.js to reconcile cloud and device saves, so the title's Continue is right
async function afterSignIn() {
  if (G.passed) return;
  try { localStorage.setItem(KNOWN, '1'); } catch (e) {}
  await new Promise(res => {
    let off = null; const t = setTimeout(() => { off && off(); res(); }, 8000);
    off = Net.on(w => { if (w === 'signedin' || (w && w.choose)) { clearTimeout(t); off(); res(); } });
    if (Net.user && Net.signedInDone === Net.user.id) { clearTimeout(t); off(); res(); }   // reconcile already finished
  });
  finish('ok');
}
function finish(how) {
  if (G.passed) return; G.passed = true; Net.gateUp = false;
  if (how === 'offline') G.offlinePlay = true;
  if (G.el) { G.el.classList.remove('in'); setTimeout(() => { if (G.el) G.el.classList.add('gone'); }, 450); }
  G.pass(how);
}

// ---------------------------------------------------------------------------------------------------------------
const field = (name, label, type, extra = '') => `<label class="ag-field"><input name="${name}" type="${type}" placeholder=" " ${extra}><span>${label}</span>${type === 'password' ? '<button type="button" class="ag-peek" data-peek aria-label="Show password">Show</button>' : ''}</label>`;
function build() {
  const el = document.createElement('div'); el.id = 'authGate'; el.className = 'ag'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Create account or sign in');
  el.innerHTML = `<div class="galaxy"></div><div class="ag-vignette"></div>
    <div class="ag-wrap">
      <div class="ag-brand"><div class="logo-pre">LIL SYNN</div><h1 class="logo ag-logo"><span>ROAD</span> <span class="to">TO</span> <span>HER</span></h1>
        <div class="tagline"><i></i>Be kind. Be patient.<i></i></div>
        <ul class="ag-perks"><li><b>Cloud save</b>Pick up the road on any device.</li><li><b>One SYN wallet</b>Shared with lilsynn.com/game/shop.</li></ul></div>
      <div class="ag-card glass"><div class="ag-main" data-main></div></div>
    </div>
    <div class="ag-foot">Phase 1 test build \u00b7 Help: <a href="mailto:contact@lilsynn.com">contact@lilsynn.com</a></div>`;
  document.body.appendChild(el); G.el = el; requestAnimationFrame(() => el.classList.add('in'));
}
function render(view) {
  if (view) G.view = view; if (!G.el) build();
  const m = $('[data-main]', G.el); const v = G.view; const up = G.mode === 'up'; let h = '';
  if (v === 'loading') h = `<div class="ag-center"><i class="ag-spin"></i><p>Connecting\u2026</p></div>`;
  else if (v === 'error') h = `<div class="ag-center"><div class="ag-badge err">!</div><h2 class="ag-h">Can\u2019t connect</h2><p class="ag-dim">${esc(G.msg)}</p>
      <button class="btn primary ag-wide" data-retry>Try again</button>
      <button class="ag-link" data-offline>Play offline<small>Progress stays on this device and syncs after you sign in.</small></button></div>`;
  else if (v === 'signin') h = `<h2 class="ag-h ag-play">Play ROAD TO HER</h2>
      <div class="ag-tabs" role="tablist" aria-label="Create account or sign in">
        <button type="button" class="ag-tab${up ? ' on' : ''}" data-mode="up" role="tab" aria-selected="${up}">Create account<small>New player</small></button>
        <button type="button" class="ag-tab${!up ? ' on' : ''}" data-mode="in" role="tab" aria-selected="${!up}">Sign in<small>I have an account</small></button></div>
      <form class="ag-form" novalidate>
        ${field('email', 'Email', 'email', `autocomplete="email" autocapitalize="off" spellcheck="false" required value="${esc(G.email)}"`)}
        ${field('password', up ? 'Password (8+ characters)' : 'Password', 'password', `autocomplete="${up ? 'new-password' : 'current-password'}" required`)}
        <div class="ag-err" data-err role="alert"></div>
        <button class="btn primary ag-wide" type="submit">${up ? 'Create my account' : 'Sign in'}</button>
        ${up ? '<p class="ag-fine">By creating an account you agree to the <a href="/terms.html" target="_blank" rel="noopener">terms</a>.</p>' : '<button type="button" class="ag-link sm" data-forgot>Forgot password?</button>'}
      </form>`;
  else if (v === 'forgot') h = `<h2 class="ag-h">Reset your password</h2><p class="ag-dim">We\u2019ll email you a link to set a new one.</p>
      <form class="ag-form" novalidate>${field('email', 'Email', 'email', `autocomplete="email" autocapitalize="off" required value="${esc(G.email)}"`)}<div class="ag-err" data-err role="alert"></div>
      <button class="btn primary ag-wide" type="submit">Send reset link</button></form><button class="ag-link sm" data-to="signin">Back to sign in</button>`;
  else if (v === 'recovery') h = `<h2 class="ag-h">Set a new password</h2><form class="ag-form" novalidate>${field('password', 'New password (8+ characters)', 'password', 'autocomplete="new-password" required')}
      <div class="ag-err" data-err role="alert"></div><button class="btn primary ag-wide" type="submit">Save and continue</button></form>`;
  else if (v === 'sent') h = `<div class="ag-center"><div class="ag-badge">\u2709</div><h2 class="ag-h">Check your inbox</h2><p class="ag-dim">${esc(G.msg)}</p><p class="ag-email">${esc(G.email)}</p>
      ${G.sentKind === 'signup' ? '<button class="btn primary ag-wide" data-to="signin">I confirmed it \u00b7 Sign in</button><button class="ag-link sm" data-resend>Resend the email</button>' : '<button class="btn ag-wide" data-to="signin">Back to sign in</button>'}
      <div class="ag-err" data-err role="alert"></div></div>`;
  m.innerHTML = h; m.classList.remove('swap'); void m.offsetWidth; m.classList.add('swap');
  wire(m);
}
function wire(m) {
  const err = t => { const e = $('[data-err]', m); if (e) { e.textContent = t || ''; e.classList.toggle('on', !!t); } };
  const keepEmail = () => { const em = $('input[name=email]', m); if (em) G.email = em.value.trim(); };
  m.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { keepEmail(); G.mode = b.dataset.mode; render(); });
  m.querySelectorAll('[data-to]').forEach(b => b.onclick = () => { keepEmail(); render(b.dataset.to); });
  m.querySelectorAll('[data-peek]').forEach(b => b.onclick = () => { const i = b.parentElement.querySelector('input'); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show'; });
  const fg = $('[data-forgot]', m); if (fg) fg.onclick = () => { keepEmail(); render('forgot'); };
  const rt = $('[data-retry]', m); if (rt) rt.onclick = () => { G.offline = false; connect(); };
  const of = $('[data-offline]', m); if (of) of.onclick = () => finish('offline');
  const rs = $('[data-resend]', m); if (rs) rs.onclick = async () => {
    rs.disabled = true; let e = null;
    try { const r = await Net.sb.auth.resend({ type: 'signup', email: G.email, options: { emailRedirectTo: location.origin + location.pathname } }); e = r.error ? errText(r.error.message) : null; } catch (x) { e = netText; }
    rs.disabled = false; err(e ? nice(e) : ''); if (!e) rs.textContent = 'Sent again';
  };
  const f = $('form', m); if (!f) return;
  f.onsubmit = async ev => {
    ev.preventDefault(); if (G.busy) return; err('');
    const emEl = $('input[name=email]', f), pwEl = $('input[name=password]', f);
    const pw = pwEl ? pwEl.value : ''; if (emEl) G.email = emEl.value.trim();
    if (emEl && !/^\S+@\S+\.\S+$/.test(G.email)) { err('Enter a valid email address.'); emEl.focus(); return; }
    if (pwEl && !pw) { err('Enter your password.'); pwEl.focus(); return; }
    if (pwEl && (G.view === 'recovery' || G.mode === 'up') && G.view !== 'forgot' && pw.length < 8) { err('Use at least 8 characters for your password.'); pwEl.focus(); return; }
    const btn = $('button[type=submit]', f); const label = btn.innerHTML; G.busy = true; btn.disabled = true; btn.innerHTML = '<i class="ag-spin sm"></i>One moment\u2026';
    let fail = null, ok = false;
    try {
      if (G.view === 'signin' && G.mode === 'in') { fail = await withTimeout(signIn(G.email, pw), 20000); ok = !fail; }
      else if (G.view === 'signin') {
        const r = await withTimeout(signUp(G.email, pw), 20000);
        if (r.error) fail = r.error;
        else if (r.confirm) { G.sentKind = 'signup'; G.mode = 'in'; G.msg = 'We sent you a confirmation link. Open it, then come back here and sign in.'; G.busy = false; render('sent'); return; }
        else ok = true;
      } else if (G.view === 'forgot') {
        fail = await withTimeout(resetPassword(G.email), 20000);
        if (!fail) { G.sentKind = 'reset'; G.msg = 'We sent a link to reset your password. Open it on this device.'; G.busy = false; render('sent'); return; }
      } else if (G.view === 'recovery') {
        fail = await withTimeout(setNewPassword(pw), 20000); ok = !fail;
        if (ok) try { history.replaceState(null, '', location.pathname); } catch (e) {}
      }
    } catch (e) { fail = netText; }
    G.busy = false; btn.disabled = false; btn.innerHTML = label;
    if (fail) { err(nice(fail)); f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); return; }
    if (ok) { btn.disabled = true; btn.innerHTML = '<i class="ag-spin sm"></i>Loading your save\u2026'; await afterSignIn(); }
  };
  const first = [...m.querySelectorAll('input')].find(i => !i.value) || null;
  if (first && matchMedia('(pointer:fine)').matches) setTimeout(() => first.focus(), 200);
}

// ---------------------------------------------------------------------------------------------------------------
// cloud save vs this device's guest save: the player picks (online.js emits {choose})
function choosePrompt(c) {
  const box = (k, t, sm) => `<button class="btn ag-slot" data-pick="${k}"><small>${t}</small><b>Lv ${sm.level} \u00b7 ${esc(sm.area)}</b><span>${sm.hearts} broken hearts${sm.at ? ' \u00b7 ' + new Date(sm.at).toLocaleDateString() : ''}</span></button>`;
  const el = document.createElement('div'); el.className = 'ag ag-choose in';
  el.innerHTML = `<div class="ag-vignette solid"></div><div class="ag-card glass"><div class="ag-main"><h2 class="ag-h">Which progress do you want?</h2>
    <p class="ag-dim">This device has a save that isn\u2019t in your account yet, and your account has its own. Pick one to keep. SYN and items stay in your account either way.</p>
    <div class="ag-slots">${box('cloud', 'Your account', c.cloud)}${box('local', 'This device', c.local)}</div></div></div>`;
  document.body.appendChild(el);
  el.querySelectorAll('[data-pick]').forEach(b => b.onclick = async () => {
    el.querySelectorAll('button').forEach(x => x.disabled = true); await c.pick(b.dataset.pick);
    el.remove(); toast(b.dataset.pick === 'cloud' ? 'Using your account\u2019s progress.' : 'This device\u2019s progress is now saved to your account.');
    refreshContinue();
  });
}
function refreshContinue() {
  const c = $('#btnContinue'); if (!c || !window.RTH || window.RTH.state !== 'title') return;
  const has = !!Store.loadGame(); c.disabled = !has; c.textContent = has ? 'Continue' : 'Continue (no save yet)';
}
function toast(t) { try { UI.toast(t, 3200); } catch (e) {} }

// Settings: an Account section at the bottom of every tab (Sign out / Sign in)
function hookSettings() {
  if (!UI.openSettings || UI._agHooked) return; UI._agHooked = true;
  const orig = UI.openSettings.bind(UI);
  UI.openSettings = (...a) => {
    orig(...a);
    const body = $('#panel .sbody'); if (!body || $('#agAcct', body)) return;
    const u = Net.user; const wrap = document.createElement('div'); wrap.id = 'agAcct';
    wrap.innerHTML = `<h3>Account</h3><div class="row"><span class="rl">${u ? 'Signed in' : 'Not signed in'}<small>${u ? esc(u.email || '') : 'Playing offline. Sign in to save to the cloud.'}</small></span>
      <button class="btn sm ${u ? 'ghost' : 'primary'}" id="agOut">${u ? 'Sign out' : 'Sign in'}</button></div>`;
    body.appendChild(wrap);
    const b = $('#agOut', wrap); let armed = false;
    b.onclick = async () => {
      if (!Net.user) { location.reload(); return; }
      if (!armed) { armed = true; b.textContent = 'Tap again to sign out'; setTimeout(() => { if (armed && b.isConnected) { armed = false; b.textContent = 'Sign out'; } }, 4000); return; }
      b.disabled = true; b.textContent = 'Signing out\u2026';
      try { const g = window.RTH; if (g && g.s && g.state === 'play') g.save && g.save(); } catch (e) {}
      try { await withTimeout(signOut(), 10000); } catch (e) { try { localStorage.removeItem(CFG.storageKey); } catch (x) {} }
      location.reload();
    };
  };
}

// ---------------------------------------------------------------------------------------------------------------
Net.on(w => {
  if (w === 'restored') { refreshContinue(); return; }
  if (!Net.gateUp) return;   // after the gate: online-ui.js owns {choose}, {toast} and 'recovery'
  if (w && typeof w === 'object') { if (w.choose) choosePrompt(w.choose); else if (w.toast) toast(w.toast); return; }
  if (w === 'recovery') render('recovery');
});
hookSettings();
connect();

/** main.js awaits this before showing the title menu. Resolves 'ok' (signed in) or 'offline'. */
export function authGate() { hookSettings(); return done; }
