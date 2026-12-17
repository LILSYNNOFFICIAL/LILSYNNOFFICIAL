// ROAD TO HER · online layer: account (Supabase Auth), cloud save, the one SYN wallet and the premium store data.
// README §8.1 (one wallet per account), §8.4 (store), §12.5 (saves and accounts). Setup: BUILD_NOTES.md §7.
//
// Trust model: this file never sets a balance. SYN changes go through server RPCs (rth_earn capped, rth_spend,
// rth_merge_guest, rth_buy) or the Stripe webhook; the client only mirrors what the server returns.
// Only the PUBLIC publishable key lives here. Same auth storage key as lilsynn.com/game/shop ('lsbh_auth'), so one
// sign-in on lilsynn.com covers the game and the web shop, and both read the same wallet and inventory rows.
import { Store } from './save.js';

export const CFG = {
  url: 'https://hmhyfzwxvghagmkqlquh.supabase.co',
  key: 'sb_publishable_QUNafxqIsSYO6WwcHbKWAw_WV0R2HGv',
  storageKey: 'lsbh_auth',
  saveGame: 'roadtoher',        // saves.game
  catalogGame: 'classic',       // shop_items.game: the shared LIL SYNN catalogue (same rows as /game/shop)
  checkoutFn: 'syn-checkout',
  stripeMode: 'live',           // LIVE since 2026-12-16 (owner approved go-live; server key + webhook live, RTH_ALLOW_LIVE=1)
  testMode: false,              // SECURITY 2026-12-09: show the Stripe test card (4242) / TEST MODE tag to players ONLY when set true here on purpose
  google: false,                // Google sign-in needs a Google OAuth client (BUILD_NOTES §7.6)
  termsUrl: '/terms.html#game-store',
  dealEnds: null,               // ISO date for the $100 launch deal; null = running (owner to set)
};

// README §8.4 SYN packs: [usd, bonus %, SYN]
const TIERS = [[5, 0, 2500], [10, 2, 5100], [20, 5, 10500], [30, 8, 16000], [50, 12, 28000], [60, 15, 34500], [100, 20, 60000], [150, 24, 93000], [200, 27, 127000], [250, 30, 162500], [300, 33, 199500], [325, 35, 219500], [400, 38, 276000], [450, 42, 319500], [500, 45, 362500], [700, 50, 525000]];
const dealOn = () => !CFG.dealEnds || Date.now() < Date.parse(CFG.dealEnds);
const packArt = usd => usd <= 10 ? 'pack_pouch' : usd <= 30 ? 'pack_stacks' : usd <= 60 ? 'pack_heap' : usd <= 150 ? 'pack_chest' : 'pack_hoard';
export const PACKS = TIERS.map(([usd, bonus, syn]) => {
  const id = 'syn_' + usd, deal = id === 'syn_100' && dealOn();
  return { id, usd, bonus, regular: syn, syn: deal ? 100000 : syn, deal, art: packArt(usd) };
});

export const TERMS = 'All sales are final. There are no refunds on SYN purchases or on items bought with SYN, except where the law requires otherwise. SYN and in-game items are a limited, non-transferable license to use them inside the game; they have no cash value, can\u2019t be exchanged for money, and can\u2019t be sold or moved to another account. Under 18: a parent or guardian\u2019s permission is needed. Purchase didn\u2019t arrive? Email contact@lilsynn.com with your account email and receipt.';

const ERR = {
  not_signed_in: 'Sign in first.', not_enough_syn: 'Not enough SYN yet. A SYN pack will cover it.', already_owned: 'You already own this.',
  no_such_item: 'That item isn\u2019t for sale right now.', bad_item: 'That item isn\u2019t for sale right now.', not_owned: 'You don\u2019t own this yet.',
  not_equippable: 'Boosts are used, not equipped.', offline: 'Can\u2019t reach the server. Check your connection.', live_disabled: 'Checkout isn\u2019t open yet.',
  stripe: 'Checkout couldn\u2019t start. Nothing was charged. Try again in a moment.', bad_pack: 'That pack isn\u2019t available.',
  'Invalid login credentials': 'That email and password don\u2019t match.', 'Email not confirmed': 'Confirm your email first: we sent you a link.',
  'User already registered': 'That email already has an account. Sign in instead.',
};
export const errText = e => ERR[e] || ERR[String(e || '').replace(/\.$/, '')] || (typeof e === 'string' && e.length < 120 ? e : 'Something went wrong. Nothing was charged.');

// ---------------------------------------------------------------------------------------------------------------
const listeners = new Set();
export const Net = {
  sb: null, ready: false, user: null,
  syn: 0, items: new Map(), catalog: [], catalogOk: false,
  sync: { state: 'guest', at: 0, msg: '' },   // guest | idle | saving | synced | offline | error
  on(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  emit(what) { for (const fn of listeners) { try { fn(what); } catch (e) { console.error(e); } } },
  get signedIn() { return !!this.user; },
};
const game = () => window.RTH;
const sleep = ms => new Promise(r => setTimeout(r, ms));

function setSync(state, msg = '') { Net.sync.state = state; Net.sync.msg = msg; if (state === 'synced') Net.sync.at = Date.now(); Net.emit('sync'); }

export function initNet() {
  if (Net.sb) return;   // idempotent: auth-gate.js starts it before the title; online-ui.js may call it again
  if (!window.supabase || !window.supabase.createClient) { console.warn('[rth] supabase-js missing; online features off'); setSync('offline', 'Online features unavailable'); return; }
  Net.sb = window.supabase.createClient(CFG.url, CFG.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: CFG.storageKey, flowType: 'implicit' },
  });
  Net.sb.auth.onAuthStateChange((ev, session) => {
    const u = session ? session.user : null; const was = Net.user && Net.user.id;
    Net.user = u;
    if (ev === 'PASSWORD_RECOVERY') Net.emit('recovery');
    if (u && u.id !== was) setTimeout(() => onSignedIn(u), 0);
    if (!u && was) onSignedOut();
    Net.emit('auth');
  });
  loadCatalog();
  Net.ready = true;
  hookSave();
}

// ---------------- auth ----------------
const here = () => location.origin + location.pathname;
export async function signIn(email, password) { const { error } = await Net.sb.auth.signInWithPassword({ email, password }); return error ? errText(error.message) : null; }
export async function signUp(email, password) {
  const { data, error } = await Net.sb.auth.signUp({ email, password, options: { emailRedirectTo: here() } });
  if (error) return { error: errText(error.message) };
  if (data && data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) return { error: errText('User already registered') };
  return { confirm: !data.session };
}
export async function magicLink(email) { const { error } = await Net.sb.auth.signInWithOtp({ email, options: { emailRedirectTo: here(), shouldCreateUser: true } }); return error ? errText(error.message) : null; }
export async function resetPassword(email) { const { error } = await Net.sb.auth.resetPasswordForEmail(email, { redirectTo: here() }); return error ? errText(error.message) : null; }
export async function setNewPassword(pw) { const { error } = await Net.sb.auth.updateUser({ password: pw }); return error ? errText(error.message) : null; }
export async function google() { const { error } = await Net.sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: here() } }); return error ? errText(error.message) : null; }
export async function signOut() {
  try { await pushNow(true); } catch (e) { /* best effort */ }
  await Net.sb.auth.signOut();
}

async function onSignedIn(u) {
  setSync('saving', 'Connecting your account…');
  await refreshWallet();
  await mergeGuestSyn(u);
  await reconcileSaves(u);
  bindState(true);
  Net.signedInDone = u.id;
  Net.emit('signedin');
}
function onSignedOut() {
  Net.syn = 0; Net.items = new Map(); Net.base = null; Net.bound = null;
  const s = game() && game().s;
  // SYN lives in the account wallet now; the guest copy of the save starts with none
  if (s) { s.syn = cheatSyn(s); delete s.acct; Store.saveGame(s); }
  else { const l = Store.loadGame(); if (l) { l.syn = cheatSyn(l); delete l.acct; rawWriteLocal(l); } }
  setSync('guest'); Net.emit('wallet');
}

// ---------------- wallet ----------------
async function rpc(name, args) {
  if (!Net.sb) return { ok: false, error: 'offline' };
  try { const { data, error } = await Net.sb.rpc(name, args || {}); if (error) return { ok: false, error: error.message }; return data; }
  catch (e) { return { ok: false, error: 'offline' }; }
}
export async function refreshWallet() {
  if (!Net.user) return;
  const r = await rpc('rth_wallet');
  if (!r || !r.ok) return;
  const before = Net.syn; Net.syn = +r.syn; Net.items = new Map((r.items || []).map(i => [i.id, { qty: +i.qty, equipped: !!i.equipped }]));
  applyServerBalance(Net.syn); if (Net.syn !== before) Net.emit('balance');
  Net.emit('wallet');
}
// Move the in-game balance by however much the server balance moved (keeps any not-yet-synced play delta).
function applyServerBalance(b) {
  const g = game(); const s = g && g.s;
  if (!s || Net.bound !== s || Net.base == null) { Net.base = b; return; }
  s.syn += b - Net.base; Net.base = b;
  hudSyn();
}
function hudSyn() { const g = game(); try { if (g && g.s) { const el = document.querySelector('#syn b'); if (el) el.textContent = g.s.syn; } } catch (e) {} }

async function mergeGuestSyn(u) {
  const local = Store.loadGame(); const g = game(); const live = g && g.s && g.state === 'play' ? g.s : null;
  const src = live && !live.acct ? live : (local && !local.acct ? local : null);
  const amt = Math.floor((+src?.syn || 0) - cheatSyn(src));   // cheat SYN never moves to the account (2026-12-09)
  if (!src || !(amt > 0)) return;
  const r = await rpc('rth_merge_guest', { p_amount: amt });
  if (r && r.ok) { Net.syn = +r.syn; if (r.granted > 0) Net.emit({ toast: `+${r.granted} SYN from guest play moved to your account` }); }
}

// Bind the running save to the wallet: the account balance replaces whatever the save carried.
function bindState(force) {
  const g = game(); const s = g && g.s; if (!s || !Net.user) return;
  if (!force && Net.bound === s) return;
  Net.bound = s; s.syn = Net.syn + cheatSyn(s); s.acct = Net.user.id; Net.base = Net.syn; hudSyn();
}
let inflight = false, nextTry = 0, capUntil = 0;
// SECURITY 2026-12-09 (free-SYN hole):
//  - SYN a cheat grants (ROSIE / master unlock) is s.cheatSyn: it stays on this device and is never sent to rth_earn or merged
//    from a guest save. Merchant spends use it first (game.js pay()).
//  - when the server says the daily earn cap is reached, earned SYN is held on the device and retried after CAP_BACKOFF_MS
//    instead of one rth_earn call every 700 ms (a ROSIE save used to fire ~10,000 calls to drain 999,999 SYN, 100 at a time; now 10,000 per call).
//  - a Merchant purchase (game.js pay() -> g._spends) is confirmed by rth_spend before anything else syncs; if the server
//    refuses it, the item is taken back (its undo()) and the SYN restored.
const CAP_BACKOFF_MS = 15 * 60 * 1000;
// owner 2026-12-12 2:58 AM PT "1 million is cap": rth_earn grants up to 1,000,000 SYN per rolling 24 h and 10,000 per call (PROPOSED;
// migration 20261212110000_rth_earn_cap_1m.sql). Earlier: 100 per call, 1,500 per 24 h.
const EARN_PER_CALL = 10000;
export const cheatSyn = s => Math.max(0, Math.min(+((s && s.cheatSyn) || 0), +((s && s.syn) || 0)));
async function walletTick() {
  const g = game(); const s = g && g.s; if (!Net.user || !s || g.state !== 'play') return;
  if (Net.bound !== s) bindState(false);
  if (inflight || Date.now() < nextTry || Net.base == null) return;
  const offline = () => { nextTry = Date.now() + 8000; setSync('offline', 'Offline. SYN will sync when you\u2019re back.'); };
  // 1) Merchant purchases wait for the server
  const spends = g._spends || (g._spends = []);
  if (spends.length) {
    const sp = spends[0]; inflight = true; const r = await rpc('rth_spend', { p_amount: sp.n, p_reason: sp.reason || 'merchant' }); inflight = false;
    if (!r || (r.ok === false && r.error === 'offline')) return offline();
    spends.shift();
    if (r.ok !== false && r.syn != null) { const b = +r.syn; s.syn += b - (Net.base - sp.n); Net.base = b; Net.syn = b; hudSyn(); Net.emit('balance'); return; }
    // refused (not enough SYN on the account, not signed in...): take the item back, give the SYN back
    try { sp.undo && sp.undo(); } catch (e) { console.error('[rth] spend undo', e); }
    s.syn += sp.n + (sp.cheat || 0); if (sp.cheat) s.cheatSyn = (+s.cheatSyn || 0) + sp.cheat; hudSyn();
    try { g.save && g.save(); } catch (e) {}
    Net.emit({ toast: `The server didn\u2019t accept that purchase (${errText(r.error)}). ${sp.label || 'The item'} went back to the Merchant and your SYN was restored.` });
    nextTry = Date.now() + 1500; return;
  }
  // 2) SYN earned or spent in play (cheat SYN excluded)
  const d = Math.round(s.syn - cheatSyn(s) - Net.base); if (!d) return;
  if (d > 0 && Date.now() < capUntil) return;   // daily cap reached: hold it here, try again later
  inflight = true;
  const r = d > 0 ? await rpc('rth_earn', { p_amount: Math.min(d, EARN_PER_CALL), p_source: 'play' }) : await rpc('rth_spend', { p_amount: -d, p_reason: 'play' });
  inflight = false;
  if (!r || (r.ok === false && r.error === 'offline')) return offline();
  if (r.syn != null) {
    const sent = d > 0 ? Math.min(d, EARN_PER_CALL) : d; const expected = Net.base + sent; const b = +r.syn;
    s.syn += b - expected; Net.base = b; Net.syn = b; hudSyn(); Net.emit('balance');
    if (r.capped || (d > 0 && b - (expected - sent) < sent)) { capUntil = Date.now() + CAP_BACKOFF_MS;
      if (!Net._capWarned) { Net._capWarned = true; Net.emit({ toast: 'Daily SYN-from-play limit reached on this account. Merchant trades resume tomorrow.' }); } }
  } else {
    if (d < 0 && r.error === 'not_enough_syn') { s.syn = Net.base + cheatSyn(s); hudSyn(); }   // a spend the account can't cover: show the server's balance
    nextTry = Date.now() + 5000;
  }
}

// ---------------- catalogue & store actions ----------------
export async function loadCatalog() {
  if (!Net.sb) return;
  try {
    const { data, error } = await Net.sb.from('shop_items').select('*').eq('game', CFG.catalogGame).eq('active', true).order('featured', { ascending: false });
    if (error) throw error; Net.catalog = data || []; Net.catalogOk = true;
  } catch (e) { Net.catalogOk = false; }
  Net.emit('catalog');
}
export async function buyItem(id) {
  if (!Net.user) return { ok: false, error: 'not_signed_in' };
  const r = await rpc('rth_buy', { p_item: id });
  if (r && r.ok) { Net.syn = +r.syn; applyServerBalance(Net.syn); const cur = Net.items.get(id); Net.items.set(id, { qty: (cur ? cur.qty : 0) + 1, equipped: cur ? cur.equipped : false }); Net.emit('wallet'); Net.emit('balance'); pushSoon(); }
  return r || { ok: false, error: 'offline' };
}
export async function equipItem(id, on) {
  const r = await rpc('shop_equip', { p_item: id, p_on: !!on });
  if (r && r.ok) await refreshWallet();
  return r || { ok: false, error: 'offline' };
}
export async function useItem(id) {
  const r = await rpc('rth_use_item', { p_item: id });
  if (r && r.ok) { const cur = Net.items.get(id); if (cur) cur.qty = r.qty; if (r.qty <= 0) Net.items.delete(id); Net.emit('wallet'); }
  return r || { ok: false, error: 'offline' };
}
export async function unequipAll() {
  const ids = [...Net.items].filter(([, v]) => v.equipped).map(([k]) => k);
  for (const id of ids) await rpc('shop_equip', { p_item: id, p_on: false });
  await refreshWallet();
}
export async function startCheckout(packId) {
  if (!Net.user) return { error: 'not_signed_in' };
  const { data: { session } } = await Net.sb.auth.getSession(); if (!session) return { error: 'not_signed_in' };
  try { const g = game(); if (g && g.s) g.save(); await pushNow(true); } catch (e) {}
  try {
    const res = await fetch(`${CFG.url}/functions/v1/${CFG.checkoutFn}`, { method: 'POST', headers: { 'content-type': 'application/json', apikey: CFG.key, authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ pack_id: packId, return_url: here() }) });
    const j = await res.json().catch(() => ({}));
    if (!res.ok || !j.url) return { error: j.error || 'stripe' };
    return { url: j.url };
  } catch (e) { return { error: 'offline' }; }
}
// After Stripe sends the player back: wait for the webhook to credit the session (idempotent on the server).
export async function awaitPurchase(sessionId, onTick) {
  for (let i = 0; i < 45; i++) {
    if (Net.user) {
      const { data } = await Net.sb.from('purchases').select('syn,status,pack_id').eq('stripe_session_id', sessionId).maybeSingle();
      if (data && data.status === 'credited') { await refreshWallet(); return { ok: true, syn: +data.syn, pack: data.pack_id }; }
    }
    onTick && onTick(i); await sleep(2000);
  }
  await refreshWallet(); return { ok: false };
}

// ---------------- cloud save ----------------
// Two local slots (save.js): the main save and the ROSIE slot. The DB's saves_game_check only allows game 'roadtoher',
// so ONE cloud row carries both: row.data = the main save, row.data.rosieSlot = the ROSIE save (each its own object).
const SLOT_KEYS = { main: 'rth3_save_v1', rosie: 'rth3_save_rosie_v1' };
const activeSlot = () => Store.rosie ? 'rosie' : 'main';
function readSlot(k) { try { const v = localStorage.getItem(SLOT_KEYS[k]); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
function writeSlot(k, s) { try { localStorage.setItem(SLOT_KEYS[k], JSON.stringify(s)); } catch (e) {} }
function splitRow(d) {
  if (!d || typeof d !== 'object') return { main: null, rosie: null };
  const m = Object.assign({}, d); const r = m.rosieSlot || null; delete m.rosieSlot;
  return { main: Object.keys(m).length ? m : null, rosie: r };
}
function rawWriteLocal(s) { writeSlot(activeSlot(), s); }
const summary = s => s ? { level: s.level || 1, area: s.area === 'realm1' ? 'Whispering Woods' : (s.trainingDone ? 'The Enchanted Meadow' : 'Home · Training'), at: s.savedAt || 0, hearts: s.brokenTotal || 0 } : null;
export { summary as saveSummary };

async function pullCloud() {
  const { data, error } = await Net.sb.from('saves').select('data,updated_at').eq('user_id', Net.user.id).eq('game', CFG.saveGame).maybeSingle();
  if (error) throw error; return data ? data.data : null;
}
async function pushCloud(s) {
  const uid = Net.user.id; const slots = { main: readSlot('main'), rosie: readSlot('rosie') };
  if (s) slots[activeSlot()] = s;
  // a slot this device doesn't have keeps the copy already in the cloud
  for (const k of ['main', 'rosie']) if (!slots[k] && Net.cloud && Net.cloud[k]) slots[k] = Net.cloud[k];
  if (!slots.main && !slots.rosie) return;
  const clone = o => { const c = JSON.parse(JSON.stringify(o)); c.acct = uid; delete c.rosieSlot; return c; };
  const data = slots.main ? clone(slots.main) : {};
  if (slots.rosie) data.rosieSlot = clone(slots.rosie);
  const { error } = await Net.sb.from('saves').upsert({ user_id: Net.user.id, game: CFG.saveGame, version: data.v || 1, data, updated_at: new Date().toISOString() }, { onConflict: 'user_id,game' });
  if (error) throw error;
  Net.cloud = { main: slots.main, rosie: slots.rosie };
}
let pushTimer = null, lastPush = 0, pushing = false;
export function pushSoon() {
  if (!Net.user) return; clearTimeout(pushTimer);
  const wait = Math.max(1500, 12000 - (Date.now() - lastPush));
  pushTimer = setTimeout(() => pushNow(), wait);
}
export async function pushNow(quiet) {
  if (!Net.user || pushing) return; clearTimeout(pushTimer);
  const s = (game() && game().s && game().state === 'play') ? game().s : Store.loadGame(); if (!s && !readSlot('main') && !readSlot('rosie')) return;
  pushing = true; if (!quiet) setSync('saving');
  try { await pushCloud(s); lastPush = Date.now(); setSync('synced'); }
  catch (e) { setSync('offline', 'Couldn\u2019t reach the cloud. Saved on this device; retrying.'); pushTimer = setTimeout(() => pushNow(true), 20000); }
  finally { pushing = false; }
}
function hookSave() {
  const orig = Store.saveGame.bind(Store);
  Store.saveGame = (s) => { if (Net.user && s) s.acct = Net.user.id; orig(s); if (Net.user) pushSoon(); };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && Net.user) pushNow(true); });
  setInterval(walletTick, 700);
}
// Decide what happens to the two copies of progress when an account appears.
async function reconcileSaves(u) {
  let row = null;
  try { row = await pullCloud(); } catch (e) { setSync('offline', 'Couldn\u2019t reach the cloud.'); return; }
  const cs = splitRow(row); Net.cloud = cs;
  // the slot not in use: bring it to this device if only the cloud has it
  const other = activeSlot() === 'main' ? 'rosie' : 'main';
  if (cs[other] && !readSlot(other)) { const o = Object.assign({}, cs[other], { acct: u.id }); writeSlot(other, o); }
  // a brand-new ROSIE run (Store.setRosie autostart 'new') must not be replaced by an older cloud ROSIE save
  const cloud = Net.freshSlot ? null : cs[activeSlot()];
  const g = game(); const playing = g && g.s && g.state === 'play';
  const local = playing ? g.s : Store.loadGame();
  if (!cloud && !local) { setSync('synced'); return; }
  if (!cloud && local) { await pushNow(); Net.emit({ toast: 'Your progress is now saved to your account.' }); return; }
  if (cloud && !local) { useCloud(cloud); return; }
  const sameAcct = local.acct === u.id;
  if ((cloud.savedAt || 0) === (local.savedAt || 0)) { setSync('synced'); return; }
  if (sameAcct) { if ((cloud.savedAt || 0) > (local.savedAt || 0)) useCloud(cloud); else await pushNow(); return; }
  // a guest save on this device and a different save in the account: the player picks
  Net.emit({ choose: { cloud: summary(cloud), local: summary(local), pick: async which => { if (which === 'cloud') useCloud(cloud); else await pushNow(); } } });
  setSync('idle');
}
function useCloud(cloud) {
  const g = game(); cloud.acct = Net.user.id; rawWriteLocal(cloud);
  if (g && g.state === 'play') { Net.emit({ toast: 'Loading your cloud progress…' }); setTimeout(() => location.reload(), 900); return; }
  setSync('synced'); Net.emit('restored');
}
export { walletTick as _walletTick };   // test hook (tools/tests/verify.mjs synhole)
export async function syncNow() { await refreshWallet(); await pushNow(); }
