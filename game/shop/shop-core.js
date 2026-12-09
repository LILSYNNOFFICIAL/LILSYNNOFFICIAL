// LIL SYNN GAMES store core — shared by the /game/shop/ storefront and the in-game 🛒 shop (game/classic/shop.js).
// README game/classic 7.10. One login, one wallet: the same Supabase Auth session (localStorage key 'lsbh_auth', same
// origin) and the same server tables (shop_items, wallets, inventory). The client NEVER grants SYN or items: packs go to
// Stripe Payment Links (webhook credits SYN server-side), items are bought through the `shop-buy` Edge Function.
// Only the public publishable key lives here.
export const SB_URL = 'https://hmhyfzwxvghagmkqlquh.supabase.co';
export const SB_KEY = 'sb_publishable_QUNafxqIsSYO6WwcHbKWAw_WV0R2HGv';
export const STORAGE_KEY = 'lsbh_auth';
export const GAME = 'classic';
export const TERMS_URL = '/terms.html#game-store';
export const FALLBACK = 'Shop stocking up, check back soon';
export const TERMS_LINE = 'All sales are final. There are no refunds on SYN purchases or on items bought with SYN, except where the law requires otherwise. SYN and items have no cash value and can\u2019t be transferred. Under 18: ask a parent or guardian first.';

// SYN packs (README 7.10 table). Regular rate 500 SYN per $1 plus a bonus that grows with the pack.
// The $100 pack is on a launch deal: 100,000 SYN instead of its regular 60,000 (40% OFF), while DEAL.on is true.
export const DEAL = { on: true, pack: 'syn_100', regular: 60000, syn: 100000, badge: '40% OFF' };
const TIERS = [[5, 0, 2500], [10, 2, 5100], [20, 5, 10500], [30, 8, 16000], [50, 12, 28000], [60, 15, 34500], [100, 20, 60000], [150, 24, 93000], [200, 27, 127000], [250, 30, 162500], [300, 33, 199500], [325, 35, 219500], [400, 38, 276000], [450, 42, 319500], [500, 45, 362500], [700, 50, 525000]];
export const PACKS = TIERS.map(([usd, bonus, syn]) => {
  const id = 'syn_' + usd; const deal = DEAL.on && id === DEAL.pack;
  return { id, usd, bonus, regular: syn, syn: deal ? DEAL.syn : syn, deal, badge: deal ? DEAL.badge : bonus ? '+' + bonus + '% BONUS' : '' };
});
// Stripe Payment Links per pack id. LIVE links: none yet, so public players see "Checkout opening soon".
// TEST links (Stripe test-mode sandbox, made 2026-12-02; pay with card 4242 4242 4242 4242) switch on only in TEST MODE:
// set window.LSSHOP_CONFIG = { test: true } on the page (2026-12-09: the public ?shoptest=1 toggle is removed). Test SYN is
// real rows in the DB, so the stripe-webhook now skips test-mode events unless RTH_ALLOW_TEST_CREDIT is set.
const LIVE_LINKS = {};
const TEST_LINKS = {
  syn_5: 'https://buy.stripe.com/test_8x200jfIp2tIft34V97ok00',
  syn_10: 'https://buy.stripe.com/test_4gM28r0Nv5FUft3drF7ok01',
  syn_20: 'https://buy.stripe.com/test_eVq6oHcwd3xMft30ET7ok02',
  syn_30: 'https://buy.stripe.com/test_cNifZh7bTc4i80BcnB7ok03',
  syn_50: 'https://buy.stripe.com/test_4gM6oH53L5FUcgR0ET7ok04',
  syn_60: 'https://buy.stripe.com/test_cNi6oHeEl2tI94F5Zd7ok05',
  syn_100: 'https://buy.stripe.com/test_28EbJ153L7O21CdfzN7ok06',
  syn_150: 'https://buy.stripe.com/test_3cI7sLbs94BQ0y9bjx7ok07',
  syn_200: 'https://buy.stripe.com/test_aFaeVd2VD9Waft387l7ok08',
  syn_250: 'https://buy.stripe.com/test_9B600j1Rz8S6cgR4V97ok09',
  syn_300: 'https://buy.stripe.com/test_6oU7sL2VDc4ibcN3R57ok0a',
  syn_325: 'https://buy.stripe.com/test_28EeVd53L1pEbcN4V97ok0b',
  syn_400: 'https://buy.stripe.com/test_28E4gzgMtecq94F5Zd7ok0c',
  syn_450: 'https://buy.stripe.com/test_00w8wP8fX7O2bcNaft7ok0d',
  syn_500: 'https://buy.stripe.com/test_5kQ3cv67Pc4i0y90ET7ok0e',
  syn_700: 'https://buy.stripe.com/test_aFaeVdgMt2tI4Op4V97ok0f'
};
// SECURITY 2026-12-09 (Hark): test mode used to switch on for anyone who opened ?shoptest=1 (and stuck in localStorage), which
// sent players to the Stripe TEST payment links and showed the 4242 card, and the webhook credited real SYN for those test
// payments. Test mode now needs an explicit config flag set by whoever deploys the page: window.LSSHOP_CONFIG = { test: true }
// in a script before this module loads. No URL toggle; any old localStorage flag is cleared.
function testFlag() {
  try { localStorage.removeItem('lsshop_test'); } catch (e) {}
  try { return !!(window.LSSHOP_CONFIG && window.LSSHOP_CONFIG.test === true); } catch (e) { return false; }
}
export const TEST_MODE = testFlag();
export const PACK_LINKS = TEST_MODE ? TEST_LINKS : LIVE_LINKS;

export const fmt = (n) => Math.round(+n || 0).toLocaleString('en-US');
export const usd = (n) => '$' + (+n).toLocaleString('en-US');
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export { esc };

// ---------- Supabase client ----------
let ownClient = null;
// In the game: window.LSAuth.client() (auth.js owns the one client). On /game/shop: our own client on the same storage key.
export async function getClient() {
  if (window.LSAuth && typeof window.LSAuth.client === 'function') return await window.LSAuth.client();
  if (ownClient) return ownClient;
  const m = await import('https://esm.sh/@supabase/supabase-js@2');
  ownClient = m.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: STORAGE_KEY } });
  return ownClient;
}

// ---------- data ----------
export function makeStore({ onChange } = {}) {
  const S = { items: [], itemsOk: false, user: null, syn: null, inv: {}, loading: true, err: '' };
  const ping = () => onChange && onChange(S);
  async function loadItems(c) {
    try {
      const { data, error } = await c.from('shop_items').select('*').eq('game', GAME).eq('active', true).order('featured', { ascending: false });
      if (error) throw error; S.items = data || []; S.itemsOk = true;
    } catch (e) { S.items = []; S.itemsOk = false; }
  }
  async function loadMine(c) {
    S.syn = null; S.inv = {};
    if (!S.user) return;
    try {
      const [w, i] = await Promise.all([
        c.from('wallets').select('syn').eq('user_id', S.user.id).maybeSingle(),
        c.from('inventory').select('item_id, qty, equipped, game').eq('user_id', S.user.id),
      ]);
      S.syn = w.error ? null : (w.data ? +w.data.syn : 0);
      if (!i.error) for (const r of i.data || []) if ((r.game || GAME) === GAME) S.inv[r.item_id] = { qty: r.qty == null ? 1 : +r.qty, equipped: !!r.equipped };
    } catch (e) { /* offline: keep empty */ }
  }
  async function refresh() {
    S.loading = true; ping();
    let c = null;
    try { c = await getClient(); } catch (e) { S.loading = false; S.itemsOk = false; S.err = 'offline'; ping(); return S; }
    try { const { data } = await c.auth.getSession(); S.user = data && data.session ? data.session.user : null; } catch (e) { S.user = null; }
    await Promise.all([loadItems(c), loadMine(c)]);
    S.loading = false; ping(); return S;
  }
  async function watchAuth() {
    try { const c = await getClient(); c.auth.onAuthStateChange((ev, session) => { const u = session ? session.user : null; if ((u && u.id) !== (S.user && S.user.id)) { S.user = u; loadMine(c).then(ping); } }); } catch (e) { /* offline */ }
  }
  async function buy(id) {
    const c = await getClient(); const { data } = await c.auth.getSession(); const tok = data && data.session && data.session.access_token;
    if (!tok) return { ok: false, error: 'not_signed_in' };
    let r;
    try {
      const res = await fetch(SB_URL + '/functions/v1/shop-buy', { method: 'POST', headers: { 'content-type': 'application/json', apikey: SB_KEY, authorization: 'Bearer ' + tok }, body: JSON.stringify({ item_id: id }) });
      r = await res.json().catch(() => ({ ok: false, error: 'server' }));
    } catch (e) { r = { ok: false, error: 'offline' }; }
    if (r && r.ok) { S.syn = +r.syn; await loadMine(c); ping(); }
    return r || { ok: false, error: 'server' };
  }
  async function equip(id, on) {
    const c = await getClient();
    const { data, error } = await c.rpc('shop_equip', { p_item: id, p_on: !!on });
    if (error || !data || !data.ok) return { ok: false, error: (data && data.error) || 'server' };
    await loadMine(c); ping(); return { ok: true };
  }
  function checkout(pack) {
    if (!S.user) return { ok: false, error: 'not_signed_in' };
    const link = PACK_LINKS[pack.id];
    if (!link) return { ok: false, error: 'soon' };
    const u = new URL(link); u.searchParams.set('client_reference_id', S.user.id); if (S.user.email) u.searchParams.set('prefilled_email', S.user.email);
    location.href = u.toString(); return { ok: true };
  }
  return { S, refresh, watchAuth, buy, equip, checkout };
}

export function errText(e) {
  return ({ not_signed_in: 'Sign in to buy.', not_enough_syn: 'Not enough SYN. Grab a SYN pack.', insufficient: 'Not enough SYN. Grab a SYN pack.', already_owned: 'You already own this.', owned: 'You already own this.', no_such_item: 'That item isn\u2019t for sale right now.', bad_item: 'That item isn\u2019t for sale right now.', offline: 'Can\u2019t reach the store. Check your connection.', soon: 'Checkout opening soon.', not_owned: 'You don\u2019t own this yet.', not_equippable: 'Boosts are used in the game, not equipped.' })[e] || 'Something went wrong. Nothing was charged. Try again in a moment.';
}

// ---------- item text ----------
export const KIND_LABEL = { sunglasses: 'Sunglasses', accessory: 'Accessory', clothing: 'Clothing', outfit: 'Outfit', boost: 'Boost', item: 'Item', weapon: 'Special weapon', mount: 'Mount', armor: 'Armor', bundle: 'Bundle' };
export function statsLine(it) {
  const s = it.stats || {}; const out = [];
  const pct = (k, label) => { if (s[k]) out.push((s[k] > 0 ? '+' : '') + s[k] + '% ' + label); };
  if (s.speed_mult) out.push(s.speed_mult + '\u00d7 run speed');
  if (s.damage_vs_best_merchant) out.push('+' + Math.round((s.damage_vs_best_merchant - 1) * 100) + '% dmg vs best merchant weapon');
  if (s.effect) out.push(s.effect);
  if (s.max_level) out.push('upgrades to Lv ' + s.max_level);
  pct('set_damage_pct', 'damage (set)'); pct('crit_pct', 'crit'); pct('block_pct', 'block'); pct('move_speed_pct', 'move speed'); pct('pickup_radius_pct', 'pickup radius'); pct('syn_from_hearts_pct', 'SYN from hearts'); pct('card_cooldown_pct', 'card cooldown'); pct('dash_cooldown_pct', 'dash cooldown');
  if (s.block_cap_pct) out.push('block cap ' + s.block_cap_pct + '%');
  if (s.max_hearts) out.push('+' + s.max_hearts + ' max heart' + (s.max_hearts > 1 ? 's' : ''));
  if (s.heart_mult) out.push(s.heart_mult + '\u00d7 hearts for ' + (s.minutes || 10) + ' min');
  if (s.revive) out.push('1 revive'); if (s.keys) out.push('opens 1 lock'); if (s.heal) out.push('full heal'); if (s.shield_s) out.push(s.shield_s + ' s shield');
  if (s.who === 'girl') out.push('the Girl\u2019s weapon');
  return out;
}

// ---------- procedural art (SVG, no image files) ----------
function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const HUE = { sunglasses: 320, accessory: 45, clothing: 275, outfit: 300, boost: 160, item: 160, weapon: 195, mount: 330, armor: 220, bundle: 50 };
let uid = 0;
function frame(hue, inner, id) {
  const g = 'g' + (++uid) + id.replace(/\W/g, '').slice(0, 8);
  return `<svg viewBox="0 0 120 120" class="art" aria-hidden="true" focusable="false"><defs>
<radialGradient id="${g}b" cx="50%" cy="42%" r="70%"><stop offset="0" stop-color="hsl(${hue} 90% 38%)"/><stop offset=".55" stop-color="hsl(${(hue + 40) % 360} 80% 14%)"/><stop offset="1" stop-color="#05020b"/></radialGradient>
<linearGradient id="${g}m" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${hue} 100% 78%)"/><stop offset=".5" stop-color="hsl(${(hue + 30) % 360} 95% 55%)"/><stop offset="1" stop-color="hsl(${(hue + 70) % 360} 90% 40%)"/></linearGradient>
<linearGradient id="${g}n" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff4fd8"/><stop offset=".5" stop-color="#7a2bff"/><stop offset="1" stop-color="#0a1a6a"/></linearGradient>
</defs>
<rect width="120" height="120" fill="url(#${g}b)"/>
<g opacity=".35" stroke="hsl(${hue} 100% 70%)" stroke-width=".6">${Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return `<line x1="60" y1="56" x2="${(60 + Math.cos(a) * 80).toFixed(1)}" y2="${(56 + Math.sin(a) * 80).toFixed(1)}"/>`; }).join('')}</g>
<ellipse cx="60" cy="98" rx="34" ry="6" fill="hsl(${hue} 100% 60%)" opacity=".25"/>
<g>${inner.replace(/\$M/g, `url(#${g}m)`).replace(/\$N/g, `url(#${g}n)`)}</g></svg>`;
}
const stars = (h, n) => Array.from({ length: n }, (_, i) => { const r = (hash(h + i) % 1000) / 1000, q = (hash(i + h) % 997) / 997; return `<circle cx="${(10 + r * 100).toFixed(1)}" cy="${(8 + q * 100).toFixed(1)}" r="${(0.4 + (r * q) * 1.2).toFixed(2)}" fill="#fff" opacity="${(0.3 + q * 0.6).toFixed(2)}"/>`; }).join('');
const SHAPES = {
  sunglasses: (it) => {
    const id = it.id; const visor = /visor/.test(id), heart = /heart/.test(id);
    if (visor) return `<path d="M18 52 Q60 36 102 52 L98 66 Q60 58 22 66 Z" fill="$N" stroke="$M" stroke-width="3"/><path d="M26 54 Q60 44 94 54" stroke="#bff" stroke-width="1.5" fill="none" opacity=".8"/>`;
    if (heart) return [38, 82].map((x) => `<path d="M${x} 70 C${x - 22} 56 ${x - 16} 40 ${x} 50 C${x + 16} 40 ${x + 22} 56 ${x} 70 Z" fill="$N" stroke="$M" stroke-width="3"/>`).join('') + `<path d="M49 52 Q60 46 71 52" stroke="$M" stroke-width="3" fill="none"/>`;
    return [36, 84].map((x) => `<path d="M${x - 19} 50 Q${x} 44 ${x + 19} 50 Q${x + 18} 74 ${x} 76 Q${x - 18} 74 ${x - 19} 50 Z" fill="$N" stroke="$M" stroke-width="3"/>`).join('') + `<path d="M55 50 Q60 46 65 50 M55 55 Q60 52 65 55" stroke="$M" stroke-width="2.5" fill="none"/><path d="M17 50 L8 46 M103 50 L112 46" stroke="$M" stroke-width="3"/>` + `<g opacity=".9">${stars(id, 8).replace(/cx="(\d+)/g, (m, a) => 'cx="' + (20 + (+a % 80))) }</g>`;
  },
  accessory: (it) => /earring|star/.test(it.id)
    ? `<circle cx="60" cy="30" r="5" fill="none" stroke="$M" stroke-width="3"/><line x1="60" y1="35" x2="60" y2="50" stroke="$M" stroke-width="2"/><path d="M60 48 L67 64 L84 65 L71 76 L75 93 L60 84 L45 93 L49 76 L36 65 L53 64 Z" fill="$M"/>`
    : `<path d="M22 30 Q60 92 98 30" fill="none" stroke="$M" stroke-width="5" stroke-dasharray="6 3"/><path d="M44 70 L50 56 L56 66 L60 52 L64 66 L70 56 L76 70 Z" fill="$M"/><rect x="44" y="70" width="32" height="10" rx="2" fill="$M"/><circle cx="60" cy="75" r="3" fill="#4af"/>`,
  clothing: (it) => /boot/.test(it.id)
    ? `<path d="M34 30 h22 v40 l26 8 q8 3 8 12 v6 H34 Z" fill="#111" stroke="$M" stroke-width="3"/><rect x="34" y="92" width="56" height="7" rx="2" fill="$M"/><path d="M40 40 h12 M40 50 h12 M40 60 h12" stroke="$M" stroke-width="2"/>`
    : `<path d="M40 28 Q60 14 80 28 L104 44 L96 62 L86 56 L86 98 L34 98 L34 56 L24 62 L16 44 Z" fill="${/chrome/.test(it.id) ? '$M' : '#14081f'}" stroke="$M" stroke-width="3"/><path d="M48 30 Q60 50 72 30" fill="none" stroke="$M" stroke-width="3"/><path d="M44 74 h32 v14 h-32 z" fill="none" stroke="$M" stroke-width="2"/>${/galaxy/.test(it.id) ? `<g>${stars(it.id, 14).replace(/cy="(\d+)/g, (m, a) => 'cy="' + (34 + (+a % 60)))}</g>` : ''}`,
  outfit: (it) => `<path d="M42 18 Q60 8 78 18 L92 30 L86 44 L80 40 L80 66 L40 66 L40 40 L34 44 L28 30 Z" fill="#14081f" stroke="$M" stroke-width="3"/><path d="M42 66 L40 102 L56 102 L60 76 L64 102 L80 102 L78 66 Z" fill="#101a3a" stroke="$M" stroke-width="2.5"/><path d="M50 20 Q60 34 70 20" fill="none" stroke="$M" stroke-width="2.5"/>${/prince|midnight/.test(it.id) ? '<path d="M50 14 L54 4 L60 10 L66 4 L70 14 Z" fill="$M"/>' : '<path d="M30 52 L90 52" stroke="#29e0ff" stroke-width="2" opacity=".8"/>'}`,
  boost: (it) => /key/.test(it.id)
    ? `<circle cx="42" cy="46" r="16" fill="none" stroke="$M" stroke-width="6"/><path d="M54 56 L92 94 M78 80 l8 -8 M86 88 l8 -8" stroke="$M" stroke-width="6" stroke-linecap="round"/>`
    : /revive/.test(it.id)
      ? `<circle cx="60" cy="56" r="22" fill="$M"/>${Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return `<line x1="${(60 + Math.cos(a) * 28).toFixed(1)}" y1="${(56 + Math.sin(a) * 28).toFixed(1)}" x2="${(60 + Math.cos(a) * 40).toFixed(1)}" y2="${(56 + Math.sin(a) * 40).toFixed(1)}" stroke="$M" stroke-width="3"/>`; }).join('')}`
      : /heart/.test(it.id)
        ? [44, 74].map((x, i) => `<path d="M${x} ${84 - i * 10} C${x - 30} ${62 - i * 10} ${x - 18} ${30 - i * 10} ${x} ${46 - i * 10} C${x + 18} ${30 - i * 10} ${x + 30} ${62 - i * 10} ${x} ${84 - i * 10} Z" fill="$M" opacity="${i ? 1 : .7}"/>`).join('')
        : `<path d="M50 20 h20 v18 l18 34 q6 22 -16 26 h-24 q-22 -4 -16 -26 l18 -34 Z" fill="#0b0618" stroke="$M" stroke-width="3"/><path d="M36 74 q24 -8 48 0 q2 18 -14 20 h-20 q-16 -2 -14 -20 Z" fill="$M"/><rect x="47" y="14" width="26" height="8" rx="2" fill="$M"/>`,
  weapon: (it) => /mic/.test(it.id)
    ? `<circle cx="70" cy="38" r="18" fill="#222" stroke="$M" stroke-width="3"/><path d="M58 30 l24 16 M58 40 l20 12 M62 24 l22 14" stroke="$M" stroke-width="1.5" opacity=".7"/><path d="M58 52 L30 96" stroke="$M" stroke-width="9" stroke-linecap="round"/><path d="M84 18 l10 -10 l-4 12 l12 -4 l-14 14" fill="none" stroke="#bff" stroke-width="2.5"/>`
    : /bow/.test(it.id)
      ? `<path d="M40 12 Q100 60 40 108" fill="none" stroke="$M" stroke-width="6"/><line x1="40" y1="12" x2="40" y2="108" stroke="#fff" stroke-width="1.2"/><path d="M28 60 L96 60 M96 60 l-10 -6 M96 60 l-10 6" stroke="#ffb347" stroke-width="3"/><circle cx="98" cy="60" r="6" fill="#ff6a00" opacity=".8"/>`
      : `<path d="M88 14 L96 22 L46 82 L38 74 Z" fill="$M"/><path d="M34 70 L50 86" stroke="#ffd86a" stroke-width="6" stroke-linecap="round"/><path d="M42 80 L24 98" stroke="#3a1a10" stroke-width="7" stroke-linecap="round"/><path d="M60 40 q6 -4 10 2 q4 -6 10 -2 q2 8 -10 14 q-12 -6 -10 -14 Z" fill="#ff2f8a"/>`,
  mount: (it) => /board/.test(it.id)
    ? `<rect x="14" y="58" width="92" height="14" rx="7" fill="#1a0830" stroke="$M" stroke-width="3"/><ellipse cx="60" cy="84" rx="40" ry="5" fill="$M" opacity=".7"/><path d="M8 50 h20 M4 60 h12 M10 70 h10" stroke="$M" stroke-width="2" opacity=".7"/>`
    : `<text x="60" y="74" text-anchor="middle" font-size="58">${esc(it.icon || '\u2728')}</text><path d="M8 44 h22 M4 58 h16 M10 72 h20" stroke="$M" stroke-width="3" opacity=".8" stroke-linecap="round"/>`,
};
export function itemArt(it) {
  const k = it.kind in SHAPES ? it.kind : null; const hue = (HUE[it.kind] ?? 300) + (hash(it.id) % 40) - 20;
  const inner = k ? SHAPES[k](it) : `<text x="60" y="76" text-anchor="middle" font-size="56">${esc(it.icon || '\u2728')}</text>`;
  return frame(hue, inner, it.id);
}
export function packArt(p) {
  const n = Math.min(9, 2 + Math.round(Math.log2(p.usd / 5) * 1.6)); const hue = p.deal ? 330 : 280 - Math.min(80, p.usd / 10);
  let coins = '';
  for (let i = 0; i < n; i++) { const col = i % 3, row = Math.floor(i / 3); const x = 34 + col * 26 + (row % 2) * 6, y = 86 - row * 16 - (col === 1 ? 6 : 0);
    coins += `<ellipse cx="${x}" cy="${y + 4}" rx="15" ry="6" fill="#7a4a00"/><ellipse cx="${x}" cy="${y}" rx="15" ry="6" fill="$M" stroke="#fff3" stroke-width="1"/><text x="${x}" y="${y + 3}" text-anchor="middle" font-size="8" font-weight="900" fill="#5a2a00">\u25c8</text>`; }
  return frame(hue, coins + `<text x="60" y="30" text-anchor="middle" font-family="Orbitron,sans-serif" font-size="15" font-weight="900" fill="#fff">${fmt(p.syn)}</text>`, p.id);
}

// ---------- shared look (scoped to .lsShop; used by /game/shop and the in-game overlay) ----------
export const SHOP_CSS = `
.lsShop{--pink:#ff008f;--hot:#ff4fd8;--cy:#29e0ff;--gold:#ffd86a;--line:rgba(255,255,255,.12);color:#f8f8fb;font-family:Rajdhani,system-ui,Arial,sans-serif;-webkit-font-smoothing:antialiased}
.lsShop *{box-sizing:border-box}
.lsShop .sTop{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.lsShop .sBal{display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border:1px solid rgba(255,216,106,.45);background:rgba(255,216,106,.08);border-radius:999px;font:800 13px Orbitron,system-ui,sans-serif;color:var(--gold);letter-spacing:.04em;white-space:nowrap}
.lsShop .sUser{font-size:13px;color:#aaa;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lsShop button{font-family:inherit}
.lsShop .sBtn{min-height:44px;padding:10px 16px;border:1px solid var(--pink);background:rgba(255,0,143,.16);color:#fff;font:800 12px Orbitron,system-ui,sans-serif;letter-spacing:.12em;text-transform:uppercase;cursor:pointer;border-radius:10px;transition:transform .15s,background .15s,box-shadow .15s}
.lsShop .sBtn:hover,.lsShop .sBtn:focus-visible{background:rgba(255,0,143,.35);box-shadow:0 0 18px rgba(255,0,143,.45);outline:none}
.lsShop .sBtn:active{transform:scale(.97)}
.lsShop .sBtn.solid{background:var(--pink);box-shadow:0 0 20px rgba(255,0,143,.4)}
.lsShop .sBtn.ghost{border-color:var(--line);background:rgba(255,255,255,.04)}
.lsShop .sBtn[disabled]{opacity:.5;cursor:default;box-shadow:none}
.lsShop .sTabs{display:flex;gap:0;border:1px solid var(--line);border-radius:12px;overflow:hidden;margin:14px 0}
.lsShop .sTabs button{flex:1;min-height:46px;border:0;background:rgba(255,255,255,.03);color:#bbb;font:800 11px Orbitron,system-ui,sans-serif;letter-spacing:.14em;cursor:pointer}
.lsShop .sTabs button.on{background:linear-gradient(180deg,rgba(255,0,143,.45),rgba(255,0,143,.15));color:#fff;box-shadow:inset 0 -2px 0 var(--hot)}
.lsShop .sTabs button:focus-visible{outline:2px solid var(--cy);outline-offset:-2px}
.lsShop .sGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:12px}
.lsShop .sCard{position:relative;display:flex;flex-direction:column;border:1px solid var(--line);background:linear-gradient(180deg,#140a22,#0a0512);border-radius:14px;overflow:hidden;transition:border-color .2s,transform .2s,box-shadow .2s}
.lsShop .sCard:hover{border-color:rgba(255,0,143,.6);box-shadow:0 0 24px rgba(255,0,143,.18);transform:translateY(-2px)}
.lsShop .sCard.deal{border-color:var(--pink);box-shadow:0 0 26px rgba(255,0,143,.35)}
.lsShop .sCard .art{display:block;width:100%;aspect-ratio:1/1;height:auto}
.lsShop .sCard .bd{padding:10px 11px 12px;display:flex;flex-direction:column;gap:4px;flex:1}
.lsShop .sCard .kind{font:700 9px Orbitron,system-ui,sans-serif;letter-spacing:.2em;color:var(--hot);text-transform:uppercase}
.lsShop .sCard b{font:700 14px/1.15 Orbitron,system-ui,sans-serif;color:#fff}
.lsShop .sCard p{margin:0;color:#b8b8c0;font-size:14px;line-height:1.35}
.lsShop .sCard ul{margin:2px 0 0;padding:0;list-style:none;display:flex;flex-wrap:wrap;gap:4px}
.lsShop .sCard li{font-size:12px;line-height:1.2;padding:3px 7px;border-radius:999px;background:rgba(41,224,255,.1);color:#9fe8ff;border:1px solid rgba(41,224,255,.25)}
.lsShop .sCard .earn{font-size:12px;color:#ffd86a}
.lsShop .sCard .price{margin-top:auto;padding-top:6px;display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
.lsShop .sCard .price .v{font:800 15px Orbitron,system-ui,sans-serif;color:var(--gold);white-space:nowrap}
.lsShop .sCard .price .was{font-size:12px;color:#888;text-decoration:line-through;margin-right:4px}
.lsShop .sCard .price .sBtn{min-height:40px;padding:8px 12px;font-size:11px;flex:1 1 auto}
.lsShop .badges{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:4px;flex-wrap:wrap;pointer-events:none}
.lsShop .badge{padding:4px 7px;font:800 9px Orbitron,system-ui,sans-serif;letter-spacing:.1em;border-radius:6px;background:rgba(0,0,0,.6);border:1px solid var(--line);color:#fff}
.lsShop .badge.hot{background:#ff3d00;border-color:#ff9a6a}.lsShop .badge.sale,.lsShop .badge.deal{background:var(--pink);border-color:#ff9ad8}.lsShop .badge.new{background:#0aa;border-color:#7ff}.lsShop .badge.own{background:#2a8a2a;border-color:#8f8}
.lsShop .sNote{font-size:13px;color:#9696a1;line-height:1.5}
.lsShop .sNote a{color:var(--hot)}
.lsShop .sEmpty{padding:26px 14px;text-align:center;border:1px dashed var(--line);border-radius:14px;color:#cfcfd6;font:700 14px Orbitron,system-ui,sans-serif;letter-spacing:.06em}
.lsShop .sToast{position:fixed;left:50%;bottom:max(20px,env(safe-area-inset-bottom));transform:translateX(-50%) translateY(30px);opacity:0;padding:12px 18px;border-radius:12px;background:#12061f;border:1px solid var(--pink);box-shadow:0 0 30px rgba(255,0,143,.4);font:700 14px Rajdhani,system-ui,sans-serif;color:#fff;z-index:99;transition:.25s;max-width:min(92vw,460px);text-align:center;pointer-events:none}
.lsShop .sToast.on{opacity:1;transform:translateX(-50%) translateY(0)}
.lsShop .sH{display:flex;align-items:baseline;gap:10px;margin:22px 0 10px}
.lsShop .sH h3{margin:0;font:800 clamp(15px,3.4vw,20px) Orbitron,system-ui,sans-serif;letter-spacing:.02em}
.lsShop .sH small{color:var(--hot);font:700 9px Orbitron,system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase}
@media (max-width:420px){.lsShop .sGrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}.lsShop .sCard b{font-size:12.5px}.lsShop .sCard p{font-size:13px}.lsShop .sTabs button{font-size:10px;letter-spacing:.08em}}
@media (prefers-reduced-motion:reduce){.lsShop .sCard,.lsShop .sBtn,.lsShop .sToast{transition:none}}
`;
export function injectCSS(doc = document) {
  if (doc.getElementById('lsShopCss')) return; const st = doc.createElement('style'); st.id = 'lsShopCss'; st.textContent = SHOP_CSS; doc.head.appendChild(st);
}

// ---------- cards ----------
function badges(list) { return list.length ? `<div class="badges">${list.map(([c, t]) => `<span class="badge ${c}">${esc(t)}</span>`).join('')}</div>` : ''; }
export function saleLive(it) { return !!(it.sale && (!it.sale_ends || Date.parse(it.sale_ends) > Date.now())); }
export function itemCard(it, st, confirm) {
  const own = st.inv[it.id]; const owned = own && own.qty > 0; const consumable = it.consumable || it.kind === 'boost' || it.kind === 'item';
  const b = []; if (it.hot) b.push(['hot', '\ud83d\udd25 HOT']); if (saleLive(it)) b.push(['sale', 'SALE']); if (it.is_new) b.push(['new', 'NEW']); if (owned) b.push(['own', consumable ? '\u00d7' + own.qty : 'OWNED']);
  const stats = statsLine(it).slice(0, 4).map((s) => `<li>${esc(s)}</li>`).join('');
  const earn = it.stats && it.stats.earnable ? `<span class="earn">\u2694 ${esc(it.stats.earnable)}</span>` : '';
  let btn;
  if (owned && !consumable) btn = own.equipped ? `<button class="sBtn ghost" data-eq="${esc(it.id)}" data-on="0">UNEQUIP</button>` : `<button class="sBtn" data-eq="${esc(it.id)}" data-on="1">EQUIP</button>`;
  else if (confirm === it.id) btn = `<button class="sBtn solid" data-buy="${esc(it.id)}" data-ok="1">CONFIRM \u25c8 ${fmt(it.price_syn)}</button>`;
  else btn = `<button class="sBtn" data-buy="${esc(it.id)}">BUY</button>`;
  const was = saleLive(it) && it.was_price ? `<span class="was">${fmt(it.was_price)}</span>` : '';
  return `<article class="sCard" data-id="${esc(it.id)}">${badges(b)}${itemArt(it)}<div class="bd"><span class="kind">${esc(KIND_LABEL[it.kind] || it.kind)}</span><b>${esc(it.name)}</b><p>${esc(it.description || '')}</p>${stats ? `<ul>${stats}</ul>` : ''}${earn}<div class="price"><span class="v">${was}\u25c8 ${fmt(it.price_syn)}</span>${btn}</div></div></article>`;
}
export function packCard(p) {
  const b = []; if (p.deal) b.push(['deal', p.badge]); else if (p.bonus) b.push(['', p.badge]);
  const line = p.deal ? `<p><s>${fmt(p.regular)}</s> \u2192 <b style="font-size:inherit;color:var(--gold)">${fmt(p.syn)} SYN</b> while the launch deal runs</p>` : `<p>${fmt(p.syn)} SYN${p.bonus ? ` \u00b7 includes ${p.bonus}% bonus` : ''}</p>`;
  return `<article class="sCard${p.deal ? ' deal' : ''}" data-pack="${p.id}">${badges(b)}${packArt(p)}<div class="bd"><span class="kind">SYN PACK</span><b>${fmt(p.syn)} SYN</b>${line}<div class="price"><span class="v">${usd(p.usd)}</span><button class="sBtn${p.deal ? ' solid' : ''}" data-pack="${p.id}">${PACK_LINKS[p.id] ? 'BUY' : 'SOON'}</button></div></div></article>`;
}

// ---------- the shop view (tabs SYN PACKS / ITEMS / MY ITEMS; the page adds What's hot / On sale / New above) ----------
// mountShop(root, { mode: 'page' | 'game', onSignIn(), onClose() }) -> { store, refresh, setTab, toast, el }
export function mountShop(root, opts = {}) {
  injectCSS();
  const mode = opts.mode || 'page';
  let tab = opts.tab || 'packs', confirm = null, confirmT = 0;
  const wrap = document.createElement('div'); wrap.className = 'lsShop'; root.appendChild(wrap);
  const toastEl = document.createElement('div'); toastEl.className = 'sToast'; toastEl.setAttribute('role', 'status'); toastEl.setAttribute('aria-live', 'polite');
  let tt = 0;
  function toast(m, s = 2.6) { toastEl.textContent = m; toastEl.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => toastEl.classList.remove('on'), s * 1000); }
  const store = makeStore({ onChange: () => draw() });
  const S = store.S;

  function section(title, kick, cards) { return cards.length ? `<div class="sH"><h3>${title}</h3><small>${kick}</small></div><div class="sGrid">${cards.join('')}</div>` : ''; }
  function body() {
    if (tab === 'packs') return `<div class="sGrid">${PACKS.map(packCard).join('')}</div>
      <p class="sNote" style="margin-top:12px">SYN is the game\u2019s coin. Packs are paid on Stripe\u2019s secure checkout and land in your wallet the moment payment clears. ${S.user ? '' : '<b>Sign in first</b> so the SYN goes to your account.'}</p>`;
    if (S.loading && !S.items.length) return `<div class="sEmpty">Loading the shop\u2026</div>`;
    if (!S.itemsOk || !S.items.length) return `<div class="sEmpty">${FALLBACK}</div>`;
    if (tab === 'items') return `<div class="sGrid">${S.items.map((it) => itemCard(it, S, confirm)).join('')}</div>`;
    // mine
    if (!S.user) return `<div class="sEmpty">Sign in to see the items you own.<br><br><button class="sBtn solid" data-signin="1">SIGN IN</button></div>`;
    const mine = S.items.filter((it) => S.inv[it.id] && S.inv[it.id].qty > 0);
    if (!mine.length) return `<div class="sEmpty">Nothing here yet. Pick something in ITEMS.</div>`;
    return `<div class="sGrid">${mine.map((it) => itemCard(it, S, confirm)).join('')}</div><p class="sNote" style="margin-top:12px">Equipped looks and stats switch on in Broken Hearts as each item ships in the game. Owned items are saved to your account.</p>`;
  }
  function showcase() {
    if (mode !== 'page' || !S.itemsOk || !S.items.length) return mode === 'page' && !S.loading && (!S.itemsOk || !S.items.length) ? section('What\u2019s hot', 'right now', [PACKS.find((p) => p.deal)].filter(Boolean).map(packCard)) : '';
    const deal = PACKS.filter((p) => p.deal).map(packCard);
    const hot = S.items.filter((i) => i.hot).slice(0, 7).map((it) => itemCard(it, S, confirm));
    const sale = S.items.filter(saleLive).map((it) => itemCard(it, S, confirm));
    const nw = S.items.filter((i) => i.is_new).slice(0, 8).map((it) => itemCard(it, S, confirm));
    return section('What\u2019s hot', 'right now', deal.concat(hot)) + section('On sale', 'limited time', deal.concat(sale)) + section('New', 'just dropped', nw) + `<div class="sH"><h3>Available now</h3><small>everything</small></div>`;
  }
  function draw() {
    const bal = S.user ? (S.syn == null ? '\u25c8 \u2014' : '\u25c8 ' + fmt(S.syn) + ' SYN') : '';
    const tabs = [['packs', 'SYN PACKS'], ['items', 'ITEMS'], ['mine', 'MY ITEMS']];
    const focusId = document.activeElement && wrap.contains(document.activeElement) ? (document.activeElement.dataset.tab || document.activeElement.dataset.buy || document.activeElement.dataset.pack || document.activeElement.dataset.eq || document.activeElement.id) : null;
    wrap.innerHTML = `${TEST_MODE ? '<div class="sEmpty" style="padding:8px;margin-bottom:10px;border-color:#ffd86a;color:#ffd86a">STRIPE TEST MODE \u00b7 no real money \u00b7 card 4242 4242 4242 4242</div>' : ''}<div class="sTop">${S.user ? `<span class="sBal" title="Your SYN wallet">${bal}</span><span class="sUser">${esc(S.user.email || '')}</span><button class="sBtn ghost" data-signout="1" ${mode === 'game' ? 'hidden' : ''}>SIGN OUT</button>` : `<span class="sUser">Browse freely. Sign in to buy.</span><button class="sBtn solid" data-signin="1">\ud83d\udc64 SIGN IN</button>`}${mode === 'game' ? '<button class="sBtn ghost" data-close="1" data-back="1">CLOSE</button>' : ''}</div>
      ${showcase()}
      <div class="sTabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" aria-selected="${k === tab}" class="${k === tab ? 'on' : ''}" data-tab="${k}">${t}</button>`).join('')}</div>
      ${body()}
      <p class="sNote" style="margin-top:14px"><b>All sales final.</b> ${esc(TERMS_LINE.replace(/^All sales are final\. /, ''))} <a href="${TERMS_URL}" target="${mode === 'game' ? '_blank' : '_self'}" rel="noopener">Store terms</a>. Problems with a purchase: <a href="mailto:contact@lilsynn.com">contact@lilsynn.com</a>.</p>`;
    wrap.appendChild(toastEl);
    if (focusId) { const f = wrap.querySelector(`[data-tab="${focusId}"],[data-buy="${focusId}"],[data-pack="${focusId}"] button,[data-eq="${focusId}"],#${CSS.escape(focusId)}`); if (f && f.focus) f.focus({ preventScroll: true }); }
  }
  wrap.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b || !wrap.contains(b)) return;
    if (b.dataset.close) { opts.onClose && opts.onClose(); return; }
    if (b.dataset.tab) { tab = b.dataset.tab; confirm = null; draw(); return; }
    if (b.dataset.signin) { opts.onSignIn && opts.onSignIn(); return; }
    if (b.dataset.signout) { try { const c = await getClient(); await c.auth.signOut(); } catch (er) { /* offline */ } S.user = null; S.syn = null; S.inv = {}; draw(); toast('Signed out.'); return; }
    if (b.dataset.pack) {
      const p = PACKS.find((x) => x.id === b.dataset.pack); if (!p) return;
      if (!PACK_LINKS[p.id]) { toast(`Checkout opening soon. ${usd(p.usd)} \u2192 ${fmt(p.syn)} SYN.`, 3); return; }
      if (!S.user) { toast('Sign in first so the SYN goes to your account.'); opts.onSignIn && opts.onSignIn(); return; }
      const r = store.checkout(p); if (!r.ok) toast(r.error === 'soon' ? `Checkout opening soon. ${usd(p.usd)} \u2192 ${fmt(p.syn)} SYN.` : errText(r.error));
      return;
    }
    if (b.dataset.buy) {
      const id = b.dataset.buy; const it = S.items.find((x) => x.id === id); if (!it) return;
      if (!S.user) { toast('Sign in to buy with SYN.'); opts.onSignIn && opts.onSignIn(); return; }
      if (S.syn != null && S.syn < it.price_syn) { toast(`Not enough SYN: ${fmt(it.price_syn)} needed, you have ${fmt(S.syn)}. Grab a SYN pack.`, 3.2); tab = 'packs'; draw(); return; }
      if (!b.dataset.ok) { confirm = id; clearTimeout(confirmT); confirmT = setTimeout(() => { confirm = null; draw(); }, 6000); draw(); toast('All sales final. Tap CONFIRM to buy.', 2.4); return; }
      confirm = null; b.disabled = true; b.textContent = 'BUYING\u2026';
      const r = await store.buy(id);
      if (r.ok) { toast(`${it.name} is yours. \u25c8 ${fmt(r.syn)} left.`, 3); window.dispatchEvent(new CustomEvent('lsshop:inventory', { detail: { inv: S.inv } })); } else { toast(errText(r.error), 3); draw(); }
      return;
    }
    if (b.dataset.eq) {
      b.disabled = true; const r = await store.equip(b.dataset.eq, b.dataset.on === '1');
      if (!r.ok) { toast(errText(r.error)); draw(); } else { toast(b.dataset.on === '1' ? 'Equipped.' : 'Unequipped.', 1.6); window.dispatchEvent(new CustomEvent('lsshop:inventory', { detail: { inv: S.inv } })); }
    }
  });
  draw(); store.watchAuth();
  return { store, refresh: () => store.refresh(), setTab: (t) => { tab = t; draw(); }, toast, el: wrap, draw };
}
