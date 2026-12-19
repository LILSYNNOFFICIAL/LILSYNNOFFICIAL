// ROAD TO HER · account screens, sync indicator and the premium 🛒 STORE (README §8.4, §12.5, §2.6).
// Self-contained: it hooks the running game at runtime (title menu, pause menu, Merchant, O key, HUD) instead of
// editing game.js / ui.js, so it can ship alongside other work on those files. Styles: css/online.css.
import { Net, CFG, PACKS, TERMS, initNet, signIn, signUp, magicLink, resetPassword, setNewPassword, google, signOut,
  refreshWallet, loadCatalog, buyItem, equipItem, useItem, unequipAll, startCheckout, awaitPurchase, syncNow, errText, saveSummary } from './online.js';
import { Input } from './input.js';
import { useBoost, itemStats } from './gear.js';
import { SPECIES, DEX } from './mountdex.js';   // store mount species (README 161)   // store boosts in gameplay (2026-12-09)
import { UI, WEAPONS } from './ui.js';
import { Audio } from './audio.js';
import { Store } from './save.js';
import { unlock, unlocked } from './unlocks.js';   // store outfits -> Wardrobe (README 160)

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(+n || 0).toLocaleString('en-US');
const usd = n => '$' + (+n).toLocaleString('en-US');
const ART = 'assets/store/';
const game = () => window.RTH;
const sfx = n => { try { Audio.sfx(n); } catch (e) {} };
const reduce = () => document.body.classList.contains('reduce-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- small inline icon set (line icons, currentColor) ----------
const SV = {
  cart: '<path d="M3 4h2.2l2.1 11.2a1.6 1.6 0 001.6 1.3h8.4a1.6 1.6 0 001.6-1.2L20.5 8H6.1"/><circle cx="9.5" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
  user: '<circle cx="12" cy="8.2" r="3.8"/><path d="M4.5 20.5c1.2-3.9 4.1-5.8 7.5-5.8s6.3 1.9 7.5 5.8"/>',
  cloud: '<path d="M7 18.5h10.2a4.3 4.3 0 00.6-8.6 6 6 0 00-11.5 1.6A3.6 3.6 0 007 18.5z"/>',
  cloudok: '<path d="M7 18.5h10.2a4.3 4.3 0 00.6-8.6 6 6 0 00-11.5 1.6A3.6 3.6 0 007 18.5z"/><path d="M9.3 13.6l2 2 3.6-3.8"/>',
  cloudoff: '<path d="M7 18.5h10.2a4.3 4.3 0 00.6-8.6 6 6 0 00-11.5 1.6A3.6 3.6 0 007 18.5z"/><path d="M4 4l16 16"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2.2"/><path d="M3.8 7l8.2 6 8.2-6"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V7.8a4 4 0 018 0v2.7"/>',
  eye: '<path d="M2 12s3.6-6.8 10-6.8S22 12 22 12s-3.6 6.8-10 6.8S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  spark: '<path d="M12 3l1.8 5.4L19 10l-5.2 1.6L12 17l-1.8-5.4L5 10l5.2-1.6z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  shield: '<path d="M12 3l7.5 3v5.6c0 4.6-3.2 8-7.5 9.4-4.3-1.4-7.5-4.8-7.5-9.4V6z"/>',
  bag: '<path d="M5 8h14l-1.1 12.5H6.1z"/><path d="M9 10.5V6.5a3 3 0 016 0v4"/>',
  sync: '<path d="M19.5 12a7.5 7.5 0 01-13 5.1M4.5 12a7.5 7.5 0 0113-5.1"/><path d="M17.5 3.5v3.6h-3.6M6.5 20.5v-3.6h3.6"/>',
  out: '<path d="M14 4.5h4.5a1.5 1.5 0 011.5 1.5v12a1.5 1.5 0 01-1.5 1.5H14"/><path d="M10 16.5l-4.5-4.5L10 7.5M5.5 12H15"/>',
  arrow: '<path d="M5 12h13.5M13 6.5l5.5 5.5-5.5 5.5"/>',
  back: '<path d="M19 12H5.5M11 6.5L5.5 12l5.5 5.5"/>',
  heart: '<path d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.6a4.3 4.3 0 017.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"/>',
  bolt: '<path d="M13.5 2.5L5 13.5h6l-1 8 8.5-11h-6z"/>',
  key: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>',
};
const ic = (n, cls = '') => `<svg class="rx-ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SV[n] || SV.spark}</svg>`;
const coin = (cls = '') => `<img class="rx-coin ${cls}" src="${ART}syn_coin.webp" alt="" draggable="false">`;

// ---------- catalogue presentation ----------
const KIND = { mount: 'Mount', weapon: 'Weapon', clothing: 'Clothing', outfit: 'Full outfit', sunglasses: 'Sunglasses', accessory: 'Accessory', boost: 'Boost', item: 'Item', armor: 'Armor', bundle: 'Bundle' };
const FILTERS = [['all', 'All'], ['mount', 'Mounts'], ['weapon', 'Weapons'], ['outfit', 'Outfits'], ['clothing', 'Clothing'], ['sunglasses', 'Shades'], ['accessory', 'Accessories'], ['boost', 'Boosts']];
const tier = p => p >= 1000000 ? ['legendary', 'Legendary'] : p >= 150000 ? ['mythic', 'Mythic'] : p >= 60000 ? ['epic', 'Epic'] : p >= 15000 ? ['rare', 'Rare'] : ['common', 'Classic'];
// generated catalogue items (g5_*) borrow an existing art file (stats.art) tinted by stats.hue until they get their own art
// README 169: each generated store mount (g5_mount_01..40) shows its own model, rendered by tools/tests/mountthumbs.mjs -> assets/store/mounts/<id>.webp
// (320 px, lazy <img>, never a scene texture). The 3 launch mounts keep their hand-made art; anything else keeps the old tinted fallback.
const mountArt = id => /^g5_mount_\d\d$/.test(id) && DEX[id] ? `${ART}mounts/${id}.webp` : null;
const artOf = it => { const st = it.stats || {}; const ma = mountArt(it.id); if (ma) return ma; return st.art ? `${ART}${st.art}.webp" style="filter:hue-rotate(${(+st.hue || 0) - 300}deg) saturate(1.15)` : `${ART}${it.id}.webp`; };
const owned = id => { const o = Net.items.get(id); if (o && o.qty > 0) return o; return Store.codes && Store.codes.master ? { qty: 1, equipped: false, master: true } : null; };   // MASTER code: every store item shows as owned (local only)
const STAT = {
  crit_pct: v => ['spark', `+${v}% crit chance`], pickup_radius_pct: v => ['spark', `+${v}% pickup radius`], syn_from_hearts_pct: v => ['heart', `+${v}% SYN from hearts`],
  card_cooldown_pct: v => ['bolt', `Card cooldowns ${v}%`], max_hearts: v => ['heart', `+${v} max heart${v > 1 ? 's' : ''}`], block_pct: v => ['shield', `+${v}% block`],
  move_speed_pct: v => ['arrow', `+${v}% move speed`], set_damage_pct: v => ['bolt', `Set bonus +${v}% damage`], block_cap_pct: v => ['shield', `Block cap ${v}% (Merchant gear 50%)`],
  dash_cooldown_pct: v => ['arrow', `Dash cooldown ${v}%`], damage_vs_best_merchant: v => ['bolt', `About ${v}\u00d7 the best Merchant weapon`], max_level: v => ['spark', `Upgrades to Lv ${v} (Merchant gear Lv 10)`],
  effect: v => ['bolt', `Unique: ${v}`], speed_mult: v => ['arrow', `${v}\u00d7 running speed`], heal: () => ['heart', 'Full heal'], shield_s: v => ['shield', `${v}-second shield`],
  heart_mult: v => ['heart', `Broken hearts count \u00d7${v}`], minutes: v => ['spark', `Lasts ${v} minutes`], revive: () => ['heart', 'Get back up where you fell, once'], keys: () => ['key', 'Opens one locked gate or chest'],
};
// README 161: species + new buffs; rows in a fixed order (Postgres jsonb sorts keys, so the row order is not the catalogue's)
const cap1 = t => String(t || '').replace(/^./, c => c.toUpperCase());
Object.assign(STAT, {
  species: (v, st) => ['spark', `${cap1(st.element)} ${(SPECIES[v] || { name: v }).name.toLowerCase()}${st.attack === 'breath' ? ' · element breath + glide' : st.attack ? ' · bites, pounces, roars' : ' · no attacks, pure speed'}`],
  defense_pct: v => ['shield', `+${v}% defense`], magic_def_pct: v => ['shield', `+${v}% magic defense`], hp_regen: v => ['heart', `Mends ${v} heart${v === 1 ? '' : 's'} a minute`],
  lifesteal_pct: v => ['heart', `${v}% lifesteal`], knockback_resist: v => ['shield', `${v}% less knockback`], guard_s: v => ['shield', `+25% defense for ${v} s after use`],
  dodge_pct: v => ['arrow', `+${v}% dodge`], damage_pct: v => ['bolt', `+${v}% damage`], magic_pct: v => ['bolt', `+${v}% magic damage`], mana_regen_pct: v => ['spark', `+${v}% mana regen`],
  xp_pct: v => ['spark', `+${v}% XP`], stamina_pct: v => ['arrow', `+${v}% stamina`], heal_hearts: v => ['heart', `Mends ${v} heart${v > 1 ? 's' : ''}`],
});
const STAT_ORDER = ['species', 'speed_mult', 'damage_vs_best_merchant', 'defense_pct', 'magic_def_pct', 'damage_pct', 'set_damage_pct', 'magic_pct', 'crit_pct', 'lifesteal_pct', 'hp_regen', 'knockback_resist', 'dodge_pct', 'block_pct', 'max_hearts'];
const sOrd = k => { const i = STAT_ORDER.indexOf(k); return i < 0 ? 99 : i; };
const statRows = st => Object.entries(st || {}).filter(([k]) => STAT[k]).sort((a, b) => sOrd(a[0]) - sOrd(b[0])).map(([k, v]) => STAT[k](v, st));
// the catalogue row's stats + the README 161 buffs gear.js fills in before the SQL update runs (same values)
const fullStats = it => { try { return itemStats(it.id); } catch (e) { return it.stats || {}; } };
const slotOf = it => (it.stats && it.stats.slot) || it.kind;

// "Compared with your current gear" (README §8.4: "+48% damage vs your Bass Hammer")
function compare(it) {
  const g = game(); const s = g && g.s; const st = it.stats || {}; const out = [];
  const equippedIn = slot => Net.catalog.find(c => c.id !== it.id && slotOf(c) === slot && owned(c.id) && owned(c.id).equipped);
  if (it.kind === 'weapon' && st.damage_vs_best_merchant) {
    const best = Math.max(...Object.values(WEAPONS).map(w => w.dmg)); const dmg = best * st.damage_vs_best_merchant;
    if (st.who === 'girl') out.push(['up', `For the Girl (Play as Her): about ${Math.round((st.damage_vs_best_merchant - 1) * 100)}% stronger than her best Merchant weapon`]);
    else if (s) { const w = WEAPONS[s.weapon] || WEAPONS.notes; const lv = (s.weapons && s.weapons[s.weapon]) || 1; const cur = w.dmg * Math.pow(1.16, lv - 1);
      out.push(['up', `+${Math.round((dmg / cur - 1) * 100)}% damage vs your ${w.name} Lv ${lv}`]); }
    else out.push(['up', `+${Math.round((st.damage_vs_best_merchant - 1) * 100)}% damage vs the best Merchant weapon`]);
  }
  if (st.block_pct || st.max_hearts || st.block_cap_pct) {
    const lv = s ? s.hoodie || 1 : 1; const hb = lv * 5.5;
    if (st.block_pct) out.push(['up', `+${st.block_pct}% block on top of your Neon Hoodie Lv ${lv} (${hb.toFixed(1)}%)`]);
    if (st.max_hearts && s) out.push(['up', `${s.maxHearts} \u2192 ${s.maxHearts + st.max_hearts} max hearts`]);
  }
  if (it.kind === 'mount') { const m = equippedIn('mount'); const base = m ? (m.stats.speed_mult || 1) : 1; out.push([st.speed_mult > base ? 'up' : 'eq', `${st.speed_mult}\u00d7 vs ${m ? `your ${m.name} (${base}\u00d7)` : 'running on foot (1\u00d7)'}`]); }
  if (['sunglasses', 'accessory'].includes(it.kind) || (it.kind === 'clothing' && !st.block_pct)) { const e = equippedIn(slotOf(it)); out.push(['eq', e ? `Replaces your ${e.name}` : 'Nothing equipped in this slot yet']); }
  if (it.kind === 'outfit') { const e = equippedIn('outfit'); out.push(['eq', e ? `Replaces your ${e.name}` : 'Your canon look stays one tap away (Unequip all)']); }
  if (it.kind === 'boost') out.push(['up', 'Stronger than a Merchant Heart Potion (mends 2 hearts)']);
  return out;
}

// ---------- overlay plumbing ----------
let host, storeEl, acctEl, toastEl, open = null, resumeTo = null, pausedByUs = false;
const isOpen = () => !!open;

function lockGame() {
  const g = game(); Input.uiOpen = true; try { Input.releaseLock(); } catch (e) {}
  if (g && g.state === 'play' && !g.paused) { g.paused = true; pausedByUs = true; }
}
function unlockGame() {
  const g = game();
  if (resumeTo) { const r = resumeTo; resumeTo = null; r(); return; }
  if (g && g.state === 'play') { if (pausedByUs) { pausedByUs = false; g.resume(); } }
  else Input.uiOpen = true;
}
function show(el) {
  if (open && open !== el) hide(open, true);
  open = el; el.classList.remove('rx-hide'); el.setAttribute('aria-hidden', 'false');
  requestAnimationFrame(() => el.classList.add('rx-in'));
  lockGame(); try { UI._bindMenu && UI._bindMenu(el); } catch (e) {}
}
function hide(el, swap) {
  el.classList.remove('rx-in'); el.setAttribute('aria-hidden', 'true');
  setTimeout(() => { if (!el.classList.contains('rx-in')) el.classList.add('rx-hide'); }, reduce() ? 0 : 320);
  if (open === el) open = null;
  if (!swap) { try { if (UI.modalOpen && !UI.modalOpen() && game() && game().state === 'title') UI._bindMenu($('#title')); } catch (e) {} unlockGame(); }
}
export function toast(msg, kind = '') {
  const t = document.createElement('div'); t.className = 'rx-toast ' + kind; t.innerHTML = msg; toastEl.appendChild(t);
  requestAnimationFrame(() => t.classList.add('in')); setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 400); }, 3600);
}
function countUp(el, to) {
  const from = +(el.dataset.v || 0); el.dataset.v = to;
  if (reduce() || from === to) { el.textContent = fmt(to); return; }
  const t0 = performance.now(), d = Math.min(1400, 400 + Math.abs(to - from) / 200);
  const step = t => { const k = Math.min(1, (t - t0) / d); const e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}

// ======================================================================================================
// STORE
// ======================================================================================================
const S = { tab: 'items', filter: 'all', sheet: null };

export function openStore(tab, from) {
  if (tab) S.tab = tab; resumeTo = from || null;
  renderStore(); show(storeEl); sfx('uiOk');
  if (Net.user) refreshWallet(); if (!Net.catalogOk) loadCatalog();
}
function closeStore() { closeSheet(true); hide(storeEl); sfx('ui'); }

function renderStore() {
  const signed = !!Net.user;
  $('[data-rx=acct]', storeEl).innerHTML = signed
    ? `<span class="rx-av">${esc((Net.user.email || '?')[0].toUpperCase())}</span><span class="rx-acct-t"><small>Signed in</small><b>${esc(Net.user.email || '')}</b></span>`
    : `${ic('user')}<span class="rx-acct-t"><small>Browse freely</small><b>Sign in to buy</b></span>`;
  const bal = $('[data-rx=bal]', storeEl); countUp(bal, signed ? Net.syn : 0);
  $('[data-rx=wallet]', storeEl).classList.toggle('guest', !signed);
  $$('[data-tab]', storeEl).forEach(b => { const on = b.dataset.tab === S.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  moveInk();
  const body = $('[data-rx=body]', storeEl);
  body.innerHTML = S.tab === 'packs' ? packsView() : S.tab === 'mine' ? mineView() : itemsView();
  body.classList.remove('rx-swap'); void body.offsetWidth; body.classList.add('rx-swap');
  wireCards(body);
}
function moveInk() {
  const on = $(`[data-tab=${S.tab}]`, storeEl); const ink = $('.rx-ink', storeEl); if (!on || !ink) return;
  requestAnimationFrame(() => { ink.style.width = on.offsetWidth + 'px'; ink.style.transform = `translateX(${on.offsetLeft}px)`; });
}

function badgeRow(it) {
  const b = [];
  if (it.hot) b.push('<span class="rx-badge hot">HOT</span>');
  if (it.sale && it.was_price) b.push(`<span class="rx-badge sale">-${Math.round((1 - it.price_syn / it.was_price) * 100)}%</span>`);
  if (it.is_new) b.push('<span class="rx-badge new">NEW</span>');
  return b.length ? `<div class="rx-badges">${b.join('')}</div>` : '';
}
// README 161: card name / buff line (a store mount shows its species name even before the SQL rename runs)
const nameOf = it => (DEX[it.id] && !(it.stats && it.stats.species) ? DEX[it.id].name : it.name);
const buffLine = it => { const st = fullStats(it); const p = []; if (st.defense_pct) p.push(`+${st.defense_pct}% def`); if (st.magic_def_pct) p.push(`+${st.magic_def_pct}% mdef`);
  const x = statRows(Object.fromEntries(Object.entries(st).filter(([k]) => ['hp_regen', 'lifesteal_pct', 'knockback_resist', 'guard_s'].includes(k)))); if (x[0]) p.push(x[0][1]);
  return p.length ? `<em class="rx-buffs" style="display:block;font-size:.72em;opacity:.85;font-style:normal">${esc(p.join(' \u00b7 '))}</em>` : ''; };
function card(it, i = 0) {
  const [t, tl] = tier(it.price_syn); const o = owned(it.id);
  const state = o ? (it.consumable ? `<span class="rx-own">Owned \u00d7${o.qty}</span>` : `<span class="rx-own">${ic('check')}${o.equipped ? 'Equipped' : 'Owned'}</span>`) : '';
  return `<button class="rx-card t-${t}" data-item="${it.id}" style="--i:${i}" aria-label="${esc(it.name)}, ${fmt(it.price_syn)} SYN">
    <div class="rx-stage"><i class="rx-glow"></i><i class="rx-floor"></i><img class="rx-art" src="${artOf(it)}" alt="" loading="lazy" draggable="false">${badgeRow(it)}<span class="rx-tier">${tl}</span></div>
    <div class="rx-info"><small>${DEX[it.id] ? `${SPECIES[DEX[it.id].species].ic} ${cap1(DEX[it.id].element)} ${SPECIES[DEX[it.id].species].name}` : KIND[it.kind] || it.kind}</small><b>${esc(nameOf(it))}</b>${buffLine(it)}
      <div class="rx-price">${state || `${coin()}<span>${fmt(it.price_syn)}</span>${it.sale && it.was_price ? `<s>${fmt(it.was_price)}</s>` : ''}`}</div></div>
  </button>`;
}
function packCard(p, i = 0) {
  return `<button class="rx-pack${p.deal ? ' deal' : ''}" data-pack="${p.id}" style="--i:${i}" aria-label="${fmt(p.syn)} SYN for ${usd(p.usd)}">
    ${p.deal ? '<span class="rx-ribbon">LAUNCH DEAL \u00b7 40% OFF</span>' : p.bonus ? `<span class="rx-bonus">+${p.bonus}% BONUS</span>` : ''}
    <div class="rx-stage"><i class="rx-glow"></i><img class="rx-art" src="${ART}${p.art}.webp" alt="" loading="lazy" draggable="false"></div>
    <div class="rx-pinfo"><b>${fmt(p.syn)}<small>SYN</small></b>${p.deal ? `<s>${fmt(p.regular)} SYN</s>` : '<span class="rx-rate">' + (p.bonus ? `${fmt(p.usd * 500)} + ${fmt(p.syn - p.usd * 500)} bonus` : '500 SYN per $1') + '</span>'}
    <span class="rx-buy">${usd(p.usd)}</span></div>
  </button>`;
}
function section(title, sub, inner, cls = '') { return inner ? `<section class="rx-sec ${cls}"><header><h3>${title}</h3>${sub ? `<small>${sub}</small>` : ''}</header>${inner}</section>` : ''; }
function hero(it) {
  if (!it) return '';
  const rows = statRows(fullStats(it)).slice(0, 4);
  return `<div class="rx-hero t-${tier(it.price_syn)[0]}" data-item="${it.id}">
    <div class="rx-hero-art"><i class="rx-halo"></i><i class="rx-rays"></i><img src="${artOf(it)}" alt="" draggable="false"></div>
    <div class="rx-hero-txt"><span class="rx-kicker">${ic('spark')} What\u2019s hot</span><h2>${esc(it.name)}</h2><p>${esc(it.description || '')}</p>
      <ul class="rx-stats">${rows.map(([i, t]) => `<li>${ic(i)}${esc(t)}</li>`).join('')}</ul>
      <div class="rx-hero-cta"><span class="rx-bigprice">${coin()}${fmt(it.price_syn)}</span><button class="rx-btn primary" data-item="${it.id}">View ${ic('arrow')}</button></div></div>
  </div>`;
}
function itemsView() {
  if (!Net.catalogOk) return `<div class="rx-empty">${ic('cloudoff')}<b>The shelves are loading\u2026</b><small>Can\u2019t reach the store right now. Check your connection.</small><button class="rx-btn" data-retry>Try again</button></div>`;
  const C = Net.catalog; const byF = (a, b) => (b.featured || 0) - (a.featured || 0);
  const hot = C.filter(i => i.hot).sort(byF); const sale = C.filter(i => i.sale); const nw = C.filter(i => i.is_new).sort(byF);
  const all = C.filter(i => S.filter === 'all' || i.kind === S.filter).sort((a, b) => a.price_syn - b.price_syn);
  const deal = PACKS.find(p => p.deal);
  const saleInner = sale.length ? `<div class="rx-row">${sale.map(card).join('')}</div>` : deal ? `<div class="rx-row">${packCard(deal)}</div>` : '';
  return hero(hot[0])
    + section('What\u2019s hot', 'Most wanted this week', `<div class="rx-row">${hot.slice(1).map(card).join('')}</div>`)
    + section('On sale', sale.length ? 'Limited time' : 'The launch deal on SYN', saleInner)
    + section('New', 'Fresh in the store', `<div class="rx-row">${nw.map(card).join('')}</div>`)
    + section('Available now', `${C.length} items`, `<div class="rx-chips" role="tablist">${FILTERS.map(([k, l]) => `<button class="rx-chip${S.filter === k ? ' on' : ''}" data-filter="${k}">${l}</button>`).join('')}</div><div class="rx-grid">${all.map(card).join('')}</div>`)
    + `<p class="rx-fair">${ic('shield')}<span><b>Fair play.</b> The whole story is beatable with Merchant gear. Every combat item here also drops in play, slower. Buying SYN never blocks the True ending.</span></p>`;
}
function packsView() {
  return `<div class="rx-packs-intro"><div>${coin('lg')}</div><div><h3>SYN \u00b7 Syn Coin</h3><p>The game\u2019s one currency. Earn it in play or top up here: 500 SYN per $1, with a bigger bonus on bigger packs. One wallet across the game and <b>lilsynn.com/game/shop</b>.</p></div></div>
    <div class="rx-pgrid">${PACKS.map(packCard).join('')}</div>
    <p class="rx-fine">Paid on Stripe\u2019s secure checkout. SYN lands in your wallet the moment payment clears.</p>`;
}
function mineView() {
  if (!Net.user) return `<div class="rx-empty">${ic('bag')}<b>Your items live in your account</b><small>Sign in to see what you own on every device.</small><button class="rx-btn primary" data-signin>Sign in</button></div>`;
  const mine = Net.catalog.filter(i => owned(i.id));
  if (!mine.length) return `<div class="rx-empty">${ic('bag')}<b>Nothing here yet</b><small>Items you buy show up here, ready to equip.</small><button class="rx-btn primary" data-go="items">Browse items</button></div>`;
  const anyEq = mine.some(i => owned(i.id).equipped);
  return `<div class="rx-mine-head"><p>Equipped looks show everywhere, cutscenes included. Stats switch on in play as each item reaches the game.</p><button class="rx-btn ghost" data-canon ${anyEq ? '' : 'disabled'}>Unequip all \u00b7 Canon look</button></div>
    <div class="rx-grid">${mine.map(card).join('')}</div>`;
}
function wireCards(root) {
  $$('[data-item]', root).forEach(b => b.onclick = e => { e.stopPropagation(); openDetail(b.dataset.item); });
  $$('[data-pack]', root).forEach(b => b.onclick = () => openPack(b.dataset.pack));
  $$('[data-filter]', root).forEach(b => b.onclick = () => { S.filter = b.dataset.filter; sfx('ui'); const y = $('[data-rx=body]', storeEl).scrollTop; renderStore(); $('[data-rx=body]', storeEl).scrollTop = y; });
  $$('[data-go]', root).forEach(b => b.onclick = () => { S.tab = b.dataset.go; renderStore(); });
  $$('[data-signin]', root).forEach(b => b.onclick = () => openAccount({ reason: 'Sign in to see your items.', back: () => openStore() }));
  $$('[data-retry]', root).forEach(b => b.onclick = async () => { await loadCatalog(); renderStore(); });
  $$('[data-canon]', root).forEach(b => b.onclick = async () => { b.disabled = true; await unequipAll(); toast('Canon look restored.'); renderStore(); });
  if (!reduce()) $$('.rx-card, .rx-pack', root).forEach(tilt);
}
function tilt(el) {
  const art = $('.rx-art', el);
  el.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = el.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(700px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-3px)`; if (art) art.style.transform = `translate(${x * 10}px, ${y * 8}px) scale(1.06)`; });
  el.addEventListener('pointerleave', () => { el.style.transform = ''; if (art) art.style.transform = ''; });
}

// ---------- sheets: detail, confirm, success ----------
function sheet(html, cls = '') {
  const sh = $('[data-rx=sheet]', storeEl); sh.className = 'rx-sheet ' + cls; sh.innerHTML = `<div class="rx-sheet-in">${html}</div>`;
  sh.classList.remove('rx-hide'); requestAnimationFrame(() => sh.classList.add('rx-in')); S.sheet = cls || 'sheet';
  $$('[data-x]', sh).forEach(b => b.onclick = () => closeSheet());
  sh.onclick = e => { if (e.target === sh) closeSheet(); };
  try { UI._bindMenu && UI._bindMenu(sh); } catch (e) {}
  return sh;
}
function closeSheet(silent) {
  const sh = $('[data-rx=sheet]', storeEl); if (!sh || !S.sheet) return; S.sheet = null; sh.classList.remove('rx-in');
  setTimeout(() => { if (!sh.classList.contains('rx-in')) sh.classList.add('rx-hide'); }, reduce() ? 0 : 280);
  if (!silent) { sfx('ui'); try { UI._bindMenu && UI._bindMenu(storeEl); } catch (e) {} }
}
function openDetail(id) {
  const it = Net.catalog.find(i => i.id === id); if (!it) return;
  const [t, tl] = tier(it.price_syn); const o = owned(id); const st = it.stats || {};
  const rows = statRows(fullStats(it)); const cmp = compare(it);
  const canEquip = o && !it.consumable && !['item', 'boost'].includes(it.kind);
  const action = !Net.user ? `<button class="rx-btn primary xl" data-act="signin">${ic('user')}Sign in to buy</button>`
    : o && !it.consumable ? (canEquip ? `<button class="rx-btn ${o.equipped ? 'ghost' : 'primary'} xl" data-act="equip">${o.equipped ? 'Unequip' : 'Equip'}</button>` : '')
    : `<button class="rx-btn primary xl" data-act="buy" ${Net.syn < it.price_syn ? 'data-short="1"' : ''}>${Net.syn < it.price_syn ? 'Get SYN to buy' : `Buy for ${fmt(it.price_syn)} SYN`}</button>`;
  const useBtn = o && it.consumable ? `<button class="rx-btn xl" data-act="use">Use one (\u00d7${o.qty})</button>` : '';
  sheet(`<button class="rx-x" data-x aria-label="Close">${ic('close')}</button>
    <div class="rx-detail t-${t}">
      <div class="rx-dstage"><i class="rx-halo"></i><i class="rx-rays"></i><i class="rx-motes"></i><img src="${artOf(it)}" alt="${esc(it.name)}" draggable="false"><i class="rx-dfloor"></i></div>
      <div class="rx-dtxt">
        <div class="rx-dkind"><span class="rx-tier inline">${tl}</span>${KIND[it.kind] || it.kind}${badgeRow(it)}</div>
        <h2>${esc(nameOf(it))}</h2><p class="rx-desc">${esc(it.description || '')}</p>
        ${rows.length ? `<ul class="rx-stats">${rows.map(([i, tx]) => `<li>${ic(i)}${esc(tx)}</li>`).join('')}</ul>` : ''}
        ${cmp.length ? `<div class="rx-cmp"><small>Compared with your gear</small>${cmp.map(([k, tx]) => `<div class="rx-cmp-l ${k}">${k === 'up' ? '\u25b2' : '\u25cf'} ${esc(tx)}</div>`).join('')}</div>` : ''}
        ${st.earnable ? `<p class="rx-earn">${ic('shield')}${esc(st.earnable)} with the same stats.</p>` : it.kind === 'mount' ? `<p class="rx-earn">${ic('shield')}Also earnable in play.</p>` : ''}
        <div class="rx-dbuy">${o && !it.consumable ? `<span class="rx-ownbig">${ic('check')}${o.equipped ? 'Equipped' : 'In your items'}</span>` : `<span class="rx-bigprice">${coin()}${fmt(it.price_syn)}<small>SYN</small></span>`}${action}${useBtn}</div>
        ${Net.user && !o ? `<small class="rx-after">You have ${fmt(Net.syn)} SYN${Net.syn >= it.price_syn ? ` \u00b7 ${fmt(Net.syn - it.price_syn)} after` : ` \u00b7 ${fmt(it.price_syn - Net.syn)} short`}</small>` : ''}
      </div>
    </div>`, 'detail');
  const sh = $('[data-rx=sheet]', storeEl);
  const act = $('[data-act]', sh);
  $$('[data-act]', sh).forEach(b => b.onclick = async () => {
    const a = b.dataset.act;
    if (a === 'signin') { closeSheet(true); openAccount({ reason: 'Sign in to buy. Your SYN and items are kept in your account.', back: () => { openStore(); openDetail(id); } }); return; }
    if (a === 'buy') { if (b.dataset.short) { closeSheet(true); S.tab = 'packs'; renderStore(); toast(`You need ${fmt(it.price_syn - Net.syn)} more SYN.`); return; } confirmItem(it); return; }
    if (a === 'equip') { b.disabled = true; const r = await equipItem(id, !o.equipped); if (r.ok) { toast(o.equipped ? `${esc(it.name)} unequipped` : `${esc(it.name)} equipped`, 'ok'); sfx('uiOk'); } else toast(errText(r.error), 'err'); renderStore(); openDetail(id); return; }
    if (a === 'use') { b.disabled = true; const r = await useItem(id); if (r.ok) { applyBoost(it); } else toast(errText(r.error), 'err'); renderStore(); if (owned(id)) openDetail(id); else closeSheet(); }
  });
  void act;
}
function boostLine(id) { const st = itemStats(id); return st.heal === 'full' ? 'hearts full' + (st.shield_s ? `, shield ${st.shield_s} s` : '') : st.heal_hearts ? `+${st.heal_hearts} hearts` : st.heart_mult ? `hearts count x${st.heart_mult} for ${st.minutes || 10} min` : st.revive ? 'a revive is ready when you fade' : st.keys ? 'a key for one level gate' : 'used'; }
function applyBoost(it) {
  const g = game(); const s = g && g.s; const st = it.stats || {};
  // 2026-12-09 (owner #8): premium-store forge cards (rows in docs/FORGE_STORE_TODO.md, NOT live yet) land in the Forge's card pouch
  if (s && st.forge_card) { s.inv = s.inv || {}; s.inv[st.forge_card] = (s.inv[st.forge_card] || 0) + (st.qty || 1); try { g.save(); UI.updateHud(); } catch (e) {} toast(`${esc(it.name)}: added to your Forge card pouch.`, 'ok'); sfx('heart'); return; }
  // 2026-12-09 (#6): a boost acts at once in play (gear.js useBoost: heal, shield, Double Hearts, Revive Token, Skeleton Key);
  // on the title screen it waits in s.boosts and is applied when play starts (gear.js applyPendingBoosts)
  if (s && g.state === 'play' && useBoost(g, it.id)) { try { g.save(); } catch (e) {} toast(`${esc(it.name)}: ${esc(boostLine(it.id))}`, 'ok'); }
  else if (s) { s.boosts = s.boosts || {}; s.boosts[it.id] = (s.boosts[it.id] || 0) + 1; toast(`${esc(it.name)} is ready: it works as soon as you play.`, 'ok'); }
  else toast(`${esc(it.name)} used.`, 'ok');
  sfx('heart');
}
function termsBlock() { return `<div class="rx-terms"><b>Store terms</b><p>${esc(TERMS)} <a href="${CFG.termsUrl}" target="_blank" rel="noopener">Full terms</a></p></div>`; }
function confirmItem(it) {
  sheet(`<button class="rx-x" data-x aria-label="Close">${ic('close')}</button>
    <div class="rx-confirm"><div class="rx-cart"><img src="${artOf(it)}" alt=""><div><small>${KIND[it.kind] || it.kind}</small><b>${esc(it.name)}</b></div><span class="rx-bigprice">${coin()}${fmt(it.price_syn)}</span></div>
    <div class="rx-ledger"><span>Your balance</span><b>${fmt(Net.syn)} SYN</b><span>After this</span><b>${fmt(Net.syn - it.price_syn)} SYN</b></div>
    ${termsBlock()}
    <div class="rx-crow"><button class="rx-btn ghost" data-x>Not now</button><button class="rx-btn primary xl" data-ok>Confirm \u00b7 ${fmt(it.price_syn)} SYN</button></div></div>`, 'confirm');
  const sh = $('[data-rx=sheet]', storeEl);
  $('[data-ok]', sh).onclick = async e => {
    const b = e.currentTarget; b.disabled = true; b.innerHTML = '<i class="rx-spin"></i>Buying\u2026';
    const r = await buyItem(it.id);
    if (r && r.ok) { sfx('levelup'); storeLooks(); success(it); renderStore(); }
    else { b.disabled = false; b.textContent = 'Try again'; toast(errText(r && r.error), 'err'); }
  };
}
function success(it) {
  const canEquip = !it.consumable && !['item', 'boost'].includes(it.kind);
  sheet(`<div class="rx-win t-${tier(it.price_syn)[0]}"><div class="rx-dstage"><i class="rx-halo"></i><i class="rx-rays"></i><i class="rx-motes"></i><img src="${artOf(it)}" alt=""></div>
    <span class="rx-kicker">${ic('spark')} Unlocked</span><h2>${esc(it.name)}</h2><p>It\u2019s in your items on every device you sign in on.</p>
    <div class="rx-crow">${canEquip ? `<button class="rx-btn primary xl" data-eq>Equip now</button>` : `<button class="rx-btn primary xl" data-use>Use one now</button>`}<button class="rx-btn ghost" data-x>Keep shopping</button></div></div>`, 'win');
  const sh = $('[data-rx=sheet]', storeEl);
  const eq = $('[data-eq]', sh); if (eq) eq.onclick = async () => { eq.disabled = true; await equipItem(it.id, true); toast(`${esc(it.name)} equipped`, 'ok'); closeSheet(); renderStore(); };
  const us = $('[data-use]', sh); if (us) us.onclick = async () => { us.disabled = true; const r = await useItem(it.id); if (r.ok) applyBoost(it); closeSheet(); renderStore(); };
}
function openPack(id) {
  const p = PACKS.find(x => x.id === id); if (!p) return;
  if (!Net.user) { openAccount({ reason: `Sign in to buy SYN. ${fmt(p.syn)} SYN for ${usd(p.usd)} goes straight into your account.`, back: () => openStore('packs') }); return; }
  sheet(`<button class="rx-x" data-x aria-label="Close">${ic('close')}</button>
    <div class="rx-confirm"><div class="rx-cart pack"><img src="${ART}${p.art}.webp" alt=""><div><small>SYN pack${p.deal ? ' \u00b7 launch deal' : p.bonus ? ` \u00b7 +${p.bonus}% bonus` : ''}</small><b>${fmt(p.syn)} SYN</b>${p.deal ? `<s>${fmt(p.regular)} SYN</s>` : ''}</div><span class="rx-bigprice usd">${usd(p.usd)}</span></div>
    <div class="rx-ledger"><span>Goes to</span><b>${esc(Net.user.email || 'your account')}</b><span>Wallet after</span><b>${fmt(Net.syn + p.syn)} SYN</b></div>
    ${termsBlock()}
    ${CFG.testMode === true ? '<div class="rx-testnote">STRIPE TEST MODE \u00b7 no real money moves \u00b7 test card 4242 4242 4242 4242</div>' : ''}
    <div class="rx-crow"><button class="rx-btn ghost" data-x>Not now</button><button class="rx-btn primary xl" data-ok>${ic('lock')}Agree &amp; pay ${usd(p.usd)}</button></div>
    <small class="rx-fine">You\u2019ll finish on Stripe\u2019s secure checkout, then come right back here.</small></div>`, 'confirm');
  const sh = $('[data-rx=sheet]', storeEl);
  $('[data-ok]', sh).onclick = async e => {
    const b = e.currentTarget; b.disabled = true; b.innerHTML = '<i class="rx-spin"></i>Opening secure checkout\u2026';
    const r = await startCheckout(p.id);
    if (r.url) { location.href = r.url; return; }
    b.disabled = false; b.innerHTML = `${ic('lock')}Try again`; toast(errText(r.error), 'err');
  };
}
// Back from Stripe: ?paid=1&session_id=cs_… or ?paid=0
async function handleReturn() {
  const q = new URLSearchParams(location.search); const paid = q.get('paid'); if (paid == null) return;
  const sid = q.get('session_id'); history.replaceState(null, '', location.pathname);
  if (paid === '0') { toast('Checkout cancelled. Nothing was charged.'); return; }
  if (!sid) return;
  const banner = document.createElement('div'); banner.className = 'rx-paying'; banner.innerHTML = `${coin('spin')}<div><b>Payment received</b><small>Adding SYN to your wallet\u2026</small></div>`; document.body.appendChild(banner);
  requestAnimationFrame(() => banner.classList.add('in'));
  for (let i = 0; i < 20 && !Net.user; i++) await new Promise(r => setTimeout(r, 300));
  const r = await awaitPurchase(sid);
  banner.classList.remove('in'); setTimeout(() => banner.remove(), 500);
  if (r.ok) { celebrate(r.syn); }
  else toast('Your payment is processing. SYN appears in your wallet as soon as Stripe confirms it. Questions: contact@lilsynn.com', 'err');
}
function celebrate(n) {
  const c = document.createElement('div'); c.className = 'rx-celebrate';
  c.innerHTML = `<div class="rx-cel-in">${coin('xl')}<span class="rx-kicker">${ic('spark')} Wallet topped up</span><b>+${fmt(n)} SYN</b><small>Balance ${fmt(Net.syn)} SYN</small><button class="rx-btn primary" data-shop>Spend it in the store</button></div>${Array.from({ length: 18 }, (_, i) => `<img class="rx-fly" style="--a:${i * 20}deg;--d:${(i % 5) * 60}ms" src="${ART}syn_coin.webp" alt="">`).join('')}`;
  document.body.appendChild(c); requestAnimationFrame(() => c.classList.add('in')); sfx('levelup');
  const done = () => { c.classList.remove('in'); setTimeout(() => c.remove(), 500); };
  $('[data-shop]', c).onclick = () => { done(); openStore('items'); }; c.onclick = e => { if (e.target === c) done(); }; setTimeout(done, 9000);
}

// ======================================================================================================
// ACCOUNT
// ======================================================================================================
const A = { view: 'signin', mode: 'in', reason: '', back: null, email: '', busy: false, choose: null };
export function openAccount(opts = {}) {
  A.reason = opts.reason || ''; A.back = opts.back || null; A.view = opts.view || (Net.user ? 'account' : 'signin');
  if (open === storeEl) { hide(storeEl, true); }
  renderAcct(); show(acctEl); sfx('uiOk');
}
function closeAcct(ok) {
  hide(acctEl, !!(A.back)); sfx('ui');
  if (A.back) { const b = A.back; A.back = null; if (ok || !Net.user || true) b(); }
}
const field = (name, label, type, icon, extra = '') => `<label class="rx-field">${ic(icon)}<input name="${name}" type="${type}" placeholder=" " ${extra}><span>${label}</span>${type === 'password' ? `<button type="button" class="rx-peek" data-peek aria-label="Show password">${ic('eye')}</button>` : ''}</label>`;
function renderAcct() {
  const m = $('[data-rx=amain]', acctEl); const v = A.view;
  let h = '';
  if (v === 'signin') {
    const up = A.mode === 'up';
    h = `${A.reason ? `<div class="rx-reason">${ic('lock')}<span>${esc(A.reason)}</span></div>` : ''}
      <div class="rx-seg" role="tablist"><button class="${!up ? 'on' : ''}" data-mode="in">Sign in</button><button class="${up ? 'on' : ''}" data-mode="up">Create account</button><i></i></div>
      <form class="rx-form" novalidate>
        ${field('email', 'Email', 'email', 'mail', `autocomplete="email" required value="${esc(A.email)}"`)}
        ${field('password', up ? 'Create a password (8+ characters)' : 'Password', 'password', 'lock', `autocomplete="${up ? 'new-password' : 'current-password'}" required minlength="${up ? 8 : 1}"`)}
        <div class="rx-err" data-err></div>
        <button class="rx-btn primary xl wide" type="submit">${up ? 'Create my account' : 'Sign in'}</button>
        ${up ? '' : '<button type="button" class="rx-link" data-forgot>Forgot password?</button>'}
      </form>
      <div class="rx-or"><span>or</span></div>
      <button class="rx-btn wide" data-magic>${ic('spark')}Email me a sign-in link</button>
      ${CFG.google ? `<button class="rx-btn wide" data-google><b class="rx-g">G</b>Continue with Google</button>` : ''}
      <button class="rx-link guest" data-guest>Keep playing as a guest<small>Progress stays on this device until you sign in.</small></button>`;
  } else if (v === 'sent') {
    h = `<div class="rx-sent"><div class="rx-env">${ic('mail')}<i></i></div><h3>Check your inbox</h3><p>${A.sentMsg || ''}</p><p class="rx-dim">${esc(A.email)}</p>
      <button class="rx-btn wide" data-to="signin">${ic('back')}Back to sign in</button></div>`;
  } else if (v === 'forgot') {
    h = `<h3 class="rx-h">Reset your password</h3><p class="rx-dim">We\u2019ll email you a link to set a new one.</p><form class="rx-form" novalidate>${field('email', 'Email', 'email', 'mail', `autocomplete="email" required value="${esc(A.email)}"`)}<div class="rx-err" data-err></div><button class="rx-btn primary xl wide" type="submit">Send reset link</button></form><button class="rx-link" data-to="signin">${ic('back')}Back</button>`;
  } else if (v === 'recovery') {
    h = `<h3 class="rx-h">Set a new password</h3><form class="rx-form" novalidate>${field('password', 'New password (8+ characters)', 'password', 'lock', 'autocomplete="new-password" required minlength="8"')}<div class="rx-err" data-err></div><button class="rx-btn primary xl wide" type="submit">Save password</button></form>`;
  } else if (v === 'choose') {
    const c = A.choose; const box = (k, t, sm) => `<button class="rx-slot" data-pick="${k}"><small>${t}</small><b>Lv ${sm.level} \u00b7 ${esc(sm.area)}</b><span>${sm.hearts} broken hearts found</span><em>${sm.at ? new Date(sm.at).toLocaleString() : ''}</em></button>`;
    h = `<h3 class="rx-h">Which progress do you want?</h3><p class="rx-dim">This device has a guest save and your account has its own. Pick one to keep in the cloud. Your SYN and items are safe either way.</p>
      <div class="rx-slots">${box('cloud', `${ic('cloud')} Your account`, c.cloud)}${box('local', 'This device', c.local)}</div>`;
  } else {
    const u = Net.user || {}; const n = [...Net.items.values()].filter(x => x.qty > 0).length;
    h = `<div class="rx-prof"><div class="rx-avbig">${esc((u.email || '?')[0].toUpperCase())}</div><div><small>Signed in as</small><b>${esc(u.email || '')}</b></div></div>
      <div class="rx-kpis"><div>${coin()}<b data-rx=abal>${fmt(Net.syn)}</b><small>SYN</small></div><div>${ic('bag')}<b>${n}</b><small>items</small></div><div data-rx=async>${syncBadge(true)}</div></div>
      <p class="rx-dim">Progress, SYN and items follow you to any device you sign in on, and to the web shop at lilsynn.com/game/shop.</p>
      <div class="rx-acts"><button class="rx-btn wide" data-sync>${ic('sync')}Sync now</button><button class="rx-btn primary wide" data-store>${ic('cart')}Open the store</button><button class="rx-btn ghost wide" data-out>${ic('out')}Sign out</button></div>`;
  }
  m.innerHTML = h; m.classList.remove('rx-swap'); void m.offsetWidth; m.classList.add('rx-swap');
  wireAcct(m);
}
function wireAcct(m) {
  const err = t => { const e = $('[data-err]', m); if (e) { e.textContent = t || ''; e.classList.toggle('on', !!t); } };
  $$('[data-mode]', m).forEach(b => b.onclick = () => { A.mode = b.dataset.mode; const em = $('input[name=email]', m); if (em) A.email = em.value; renderAcct(); });
  $$('[data-peek]', m).forEach(b => b.onclick = () => { const i = b.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; b.classList.toggle('on'); });
  $$('[data-to]', m).forEach(b => b.onclick = () => { A.view = b.dataset.to; renderAcct(); });
  const f = $('form', m);
  if (f) f.onsubmit = async e => {
    e.preventDefault(); if (A.busy) return; err('');
    const email = ($('input[name=email]', f) || {}).value; const pw = ($('input[name=password]', f) || {}).value; if (email != null) A.email = email.trim();
    if (email != null && !/^\S+@\S+\.\S+$/.test(A.email)) { err('Enter a valid email address.'); return; }
    const btn = $('button[type=submit]', f); const label = btn.innerHTML; A.busy = true; btn.disabled = true; btn.innerHTML = '<i class="rx-spin"></i>One moment\u2026';
    let fail = null;
    if (A.view === 'signin' && A.mode === 'in') { if (!pw) fail = 'Enter your password.'; else fail = await signIn(A.email, pw); if (!fail) { toast(`Welcome back. Signed in as ${esc(A.email)}`, 'ok'); } }
    else if (A.view === 'signin') { if (!pw || pw.length < 8) fail = 'Use at least 8 characters for your password.'; else { const r = await signUp(A.email, pw); if (r.error) fail = r.error; else if (r.confirm) { A.sentMsg = 'We sent a confirmation link. Open it on this device to finish creating your account.'; A.view = 'sent'; } else toast('Account created. Welcome to the road.', 'ok'); } }
    else if (A.view === 'forgot') { fail = await resetPassword(A.email); if (!fail) { A.sentMsg = 'We sent a link to reset your password.'; A.view = 'sent'; } }
    else if (A.view === 'recovery') { if (!pw || pw.length < 8) fail = 'Use at least 8 characters.'; else { fail = await setNewPassword(pw); if (!fail) { toast('Password updated.', 'ok'); A.view = 'account'; } } }
    A.busy = false; btn.disabled = false; btn.innerHTML = label;
    if (fail) { err(fail); f.classList.remove('rx-shake'); void f.offsetWidth; f.classList.add('rx-shake'); return; }
    if (A.view === 'sent' || A.view === 'account') renderAcct();
  };
  const mg = $('[data-magic]', m); if (mg) mg.onclick = async () => {
    const em = $('input[name=email]', m); A.email = (em ? em.value : A.email).trim();
    if (!/^\S+@\S+\.\S+$/.test(A.email)) { err('Enter your email first, then tap the link button.'); em && em.focus(); return; }
    mg.disabled = true; const r = await magicLink(A.email); mg.disabled = false;
    if (r) { err(r); return; } A.sentMsg = 'We sent you a sign-in link. Open it on this device and you\u2019re in. No password needed.'; A.view = 'sent'; renderAcct();
  };
  const gg = $('[data-google]', m); if (gg) gg.onclick = async () => { const r = await google(); if (r) err(r); };
  const fg = $('[data-forgot]', m); if (fg) fg.onclick = () => { const em = $('input[name=email]', m); if (em) A.email = em.value; A.view = 'forgot'; renderAcct(); };
  const gu = $('[data-guest]', m); if (gu) gu.onclick = () => closeAcct();
  const sy = $('[data-sync]', m); if (sy) sy.onclick = async () => { sy.disabled = true; sy.innerHTML = '<i class="rx-spin"></i>Syncing\u2026'; await syncNow(); renderAcct(); toast('Synced.', 'ok'); };
  const st = $('[data-store]', m); if (st) st.onclick = () => { A.back = null; hide(acctEl, true); openStore(); };
  const so = $('[data-out]', m); if (so) so.onclick = async () => { so.disabled = true; so.innerHTML = '<i class="rx-spin"></i>Signing out\u2026'; await signOut(); toast('Signed out. Your progress, SYN and items are safe in your account.'); A.view = 'signin'; renderAcct(); };
  $$('[data-pick]', m).forEach(b => b.onclick = async () => { const c = A.choose; A.choose = null; b.disabled = true; await c.pick(b.dataset.pick); toast(b.dataset.pick === 'cloud' ? 'Using your account\u2019s progress.' : 'This device\u2019s progress is now in your account.', 'ok'); A.view = 'account'; renderAcct(); });
  const first = $('input', m); if (first && Input.device === 'kbm' && !first.value) setTimeout(() => first.focus(), 260);
}

// ---------- sync indicator ----------
function ago(t) { const s = Math.max(0, Math.round((Date.now() - t) / 1000)); return s < 10 ? 'just now' : s < 60 ? `${s}s ago` : s < 3600 ? `${Math.round(s / 60)} min ago` : `${Math.round(s / 3600)} h ago`; }
function syncBadge(long) {
  const st = Net.sync.state;
  if (!Net.user) return `<span class="rx-sync guest">${ic('cloudoff')}${long ? 'Guest \u00b7 saved on this device' : 'Guest'}</span>`;
  if (st === 'saving') return `<span class="rx-sync saving">${ic('sync', 'spin')}Saving\u2026</span>`;
  if (st === 'offline' || st === 'error') return `<span class="rx-sync off" title="${esc(Net.sync.msg)}">${ic('cloudoff')}${long ? esc(Net.sync.msg || 'Offline') : 'Offline'}</span>`;
  if (Net.sync.at) return `<span class="rx-sync ok">${ic('cloudok')}Synced ${ago(Net.sync.at)}</span>`;
  return `<span class="rx-sync ok">${ic('cloud')}Cloud save on</span>`;
}
function paintSync() {
  const hud = $('#rxHudSync'); if (hud) hud.innerHTML = syncBadge(false);
  const tc = $('#rxTitleChip'); if (tc) tc.innerHTML = Net.user
    ? `<span class="rx-av">${esc((Net.user.email || '?')[0].toUpperCase())}</span><span class="rx-tc-t"><b>${esc(Net.user.email || '')}</b>${syncBadge(false)}</span><span class="rx-tc-syn">${coin()}${fmt(Net.syn)}</span>`
    : `${ic('user')}<span class="rx-tc-t"><b>Sign in</b><small>Save progress to the cloud</small></span>`;
  const ps = $('#rxPauseSync'); if (ps) ps.innerHTML = syncBadge(true);
  const as = $('[data-rx=async]', acctEl); if (as) as.innerHTML = syncBadge(true);
  const ab = $('[data-rx=abal]', acctEl); if (ab) ab.textContent = fmt(Net.syn);
  const am = $('#rxTitleAcct span'); if (am) am.textContent = Net.user ? 'Account' : 'Sign in';
}

// ======================================================================================================
// mount + hooks into the running game
// ======================================================================================================
function buildDom() {
  host = document.createElement('div'); host.id = 'rxRoot'; document.body.appendChild(host);
  host.innerHTML = `
  <div id="rxStore" class="rx-ov rx-hide" aria-hidden="true" role="dialog" aria-label="Store">
    <div class="rx-bg"><i class="rx-aurora"></i><i class="rx-stars"></i><i class="rx-grain"></i></div>
    <section class="rx-shell">
      <header class="rx-head">
        <div class="rx-brand"><small>LIL SYNN \u00b7 ROAD TO HER</small><h2><span>THE</span> STORE</h2></div>
        <button class="rx-wallet" data-rx="wallet" title="Your SYN wallet">${coin()}<span><b data-rx="bal">0</b><small>SYN</small></span><em>${ic('spark')}Get SYN</em></button>
        <button class="rx-acct" data-rx="acct"></button>
        <button class="rx-x" data-rx="close" aria-label="Close store">${ic('close')}</button>
      </header>
      <nav class="rx-tabs" role="tablist"><button data-tab="packs" role="tab">SYN PACKS</button><button data-tab="items" role="tab">ITEMS</button><button data-tab="mine" role="tab">MY ITEMS</button><i class="rx-ink"></i></nav>
      <div class="rx-body" data-rx="body"></div>
      <footer class="rx-foot"><span>All sales final \u00b7 no cash value \u00b7 <a href="${CFG.termsUrl}" target="_blank" rel="noopener">Store terms</a> \u00b7 Help: <a href="mailto:contact@lilsynn.com">contact@lilsynn.com</a></span>${CFG.testMode === true ? '<span class="rx-testtag">TEST MODE</span>' : ''}</footer>
    </section>
    <div class="rx-sheet rx-hide" data-rx="sheet"></div>
  </div>
  <div id="rxAcct" class="rx-ov rx-hide" aria-hidden="true" role="dialog" aria-label="Account">
    <div class="rx-bg"><i class="rx-aurora"></i><i class="rx-stars"></i><i class="rx-grain"></i></div>
    <section class="rx-auth">
      <aside class="rx-auth-art"><div class="rx-auth-coin">${coin('xl')}<i class="rx-halo"></i></div>
        <small>LIL SYNN \u00b7 ROAD TO HER</small><h2>One account.<br><span>Every device.</span></h2>
        <ul><li>${ic('cloudok')}<span><b>Cloud saves</b>Pick up the road on any screen.</span></li><li>${coin()}<span><b>One SYN wallet</b>The game and lilsynn.com/game/shop share it.</span></li><li>${ic('bag')}<span><b>Your items, everywhere</b>Outfits, mounts and gear stay yours.</span></li></ul></aside>
      <div class="rx-auth-main" data-rx="amain"></div>
      <button class="rx-x" data-rx="aclose" aria-label="Close">${ic('close')}</button>
    </section>
  </div>
  <div class="rx-toasts" id="rxToasts"></div>`;
  storeEl = $('#rxStore'); acctEl = $('#rxAcct'); toastEl = $('#rxToasts');
  $('[data-rx=close]', storeEl).onclick = closeStore;
  $('[data-rx=wallet]', storeEl).onclick = () => { S.tab = 'packs'; renderStore(); sfx('ui'); };
  $('[data-rx=acct]', storeEl).onclick = () => openAccount({ back: () => openStore() });
  $$('[data-tab]', storeEl).forEach(b => b.onclick = () => { if (S.tab === b.dataset.tab) return; S.tab = b.dataset.tab; sfx('ui'); renderStore(); $('[data-rx=body]', storeEl).scrollTop = 0; });
  $('[data-rx=aclose]', acctEl).onclick = () => closeAcct();
  storeEl.addEventListener('click', e => { if (e.target.classList.contains('rx-bg')) closeStore(); });
  window.addEventListener('resize', () => { if (open === storeEl) moveInk(); });
  window.addEventListener('keydown', e => {
    if (!open) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (open === storeEl && S.sheet) closeSheet(); else if (open === storeEl) closeStore(); else closeAcct(); }
  }, true);
}
function itemBtn(id, label, icn, like) {
  const b = document.createElement('button'); b.id = id; b.className = like ? like.className.replace(/\b(primary|active|focus|quiet)\b/g, '').trim() : 'btn wide';
  const usesSprite = like && like.querySelector('svg use');
  b.innerHTML = (usesSprite ? ic(icn, 'ic') : (like && /mitem/.test(like.className) ? ic(icn, 'ic') : '')) + `<span>${label}</span>`;
  return b;
}
function hookTitle() {
  const menu = $('#titleMenu'); if (!menu) return;
  const set = menu.querySelector('[data-act=settings]');
  if (!$('#rxTitleStore')) { const b = itemBtn('rxTitleStore', 'Store', 'cart', set); b.dataset.act = 'rx-store'; menu.insertBefore(b, set); }
  if (!$('#rxTitleAcct')) { const b = itemBtn('rxTitleAcct', Net.user ? 'Account' : 'Sign in', 'user', set); b.dataset.act = 'rx-account'; menu.insertBefore(b, set); }
  menu.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.act === 'rx-store') openStore('items'); if (b.dataset.act === 'rx-account') openAccount(); });
  const chip = document.createElement('button'); chip.id = 'rxTitleChip'; chip.className = 'rx-titlechip'; chip.onclick = () => openAccount(); $('#title').appendChild(chip);
}
function hookHud() {
  const row = $('#iconRow') || $('.hud-tr');
  if (row && !$('#rxHudStore')) {
    const like = row.querySelector('.tbtn'); const b = document.createElement('button'); b.id = 'rxHudStore'; b.className = (like ? like.className : 'tbtn') + ' rx-hudstore'; b.title = 'Store (O)'; b.setAttribute('aria-label', 'Store');
    b.innerHTML = ic('cart', 'ic'); b.onclick = () => openStore('items'); row.insertBefore(b, row.firstChild);
  }
  const stats = $('#hud .stats') || $('.hud-tl');
  if (stats && !$('#rxHudSync')) { const d = document.createElement('div'); d.id = 'rxHudSync'; d.className = 'rx-hudsync'; d.onclick = () => openAccount(); stats.appendChild(d); }
}
function hookGame(g) {
  // O key / store action, overlay input, pad navigation inside our overlays
  const upd = g.update.bind(g);
  g.update = dt => {
    if (open) {
      const n = Input.padNav; if (n && (n.back || n.start)) { if (open === storeEl && S.sheet) closeSheet(); else if (open === storeEl) closeStore(); else closeAcct(); return; }
      try { UI.navUpdate(); } catch (e) {} return;
    }
    if (Input.pressed && Input.pressed.store && g.state === 'play' && !g.cut && !UI.modalOpen()) { Input.pressed.store = false; openStore('items'); return; }
    upd(dt);
  };
  // pause menu: Store + Account + sync line
  const pause = g.pause.bind(g);
  g.pause = (...a) => {
    pause(...a); if (!UI.modalOpen()) return;
    const P = $('#panel'); const set = $('#pSet', P); if (!set || $('#rxPStore', P)) return;
    const st = itemBtn('rxPStore', 'Store', 'cart', set); const ac = itemBtn('rxPAcct', Net.user ? 'Account' : 'Sign in', 'user', set);
    set.parentElement.insertBefore(st, set); set.parentElement.insertBefore(ac, set);
    const back = () => { g.paused = false; g.pause(); };
    st.onclick = () => { UI.closeModal(); g.paused = true; openStore('items', back); };
    ac.onclick = () => { UI.closeModal(); g.paused = true; A.back = null; resumeTo = back; openAccount({ back: null }); resumeTo = back; };
    const line = document.createElement('div'); line.id = 'rxPauseSync'; line.className = 'rx-pausesync'; line.innerHTML = syncBadge(true); (set.parentElement.parentElement || P).appendChild(line);
    try { UI._bindMenu && UI._bindMenu(P); } catch (e) {}
  };
  // the Merchant's 🛒 STORE tab opens the premium store
  const om = UI.openMerchant.bind(UI);
  UI.openMerchant = (tab = 'trade', ...rest) => {
    if (tab === 'store') { UI.closeModal(); g.paused = true; openStore('items', () => UI.openMerchant('trade')); return; }
    om(tab, ...rest);
    const P = $('#panel'); if (P && !$('#rxMStore', P)) {
      const tabs = $('.tabs', P); const b = document.createElement('button'); b.id = 'rxMStore'; b.className = 'rx-merchbtn'; b.innerHTML = `${ic('cart')}<span>Premium store</span>`;
      b.onclick = () => UI.openMerchant('store'); if (tabs) tabs.after(b); else P.appendChild(b);
    }
  };
}

// 2026-12-16 (README 160): a store item with stats.costume = <Wardrobe look id> unlocks that look in the game once owned (bought, or MASTER)
function storeLooks() { const g = game(); if (!g || !g.s || !Array.isArray(Net.catalog)) return; let n = 0;
  for (const it of Net.catalog) { const c = it && it.stats && it.stats.costume; if (!c || !owned(it.id) || unlocked(g.s, 'costume', c)) continue; unlock(g, 'costume', c); n++; }
  if (n) { try { g.save(); } catch (e) {} } }
function boot() {
  buildDom(); initNet();
  Net.on(w => {
    if (w && typeof w === 'object') { if (Net.gateUp) return; if (w.toast) toast(w.toast, 'ok'); if (w.choose) { A.choose = w.choose; openAccount({ view: 'choose' }); } return; }   // 2026-12-09: the sign-in gate owns these while it is up (auth-gate.js)
    if (w === 'recovery') { if (Net.gateUp) return; openAccount({ view: 'recovery' }); return; }
    if (w === 'restored') { const c = $('#btnContinue'); if (c) { c.disabled = false; const sp = c.querySelector('span'); (sp || c).textContent = 'Continue'; } toast('Your cloud progress is ready. Press Continue.', 'ok'); }
    if (w === 'auth' || w === 'signedin') { if (open === acctEl && A.view === 'signin' && Net.user) { if (A.back) { closeAcct(true); } else { A.view = 'account'; renderAcct(); } } if (open === storeEl) renderStore(); }
    if (w === 'wallet' || w === 'catalog') storeLooks();
    if ((w === 'wallet' || w === 'balance' || w === 'catalog') && open === storeEl) { if (!S.sheet) { const y = $('[data-rx=body]', storeEl).scrollTop; renderStore(); $('[data-rx=body]', storeEl).scrollTop = y; } else countUp($('[data-rx=bal]', storeEl), Net.syn); }
    paintSync();
  });
  const wait = () => { const g = game(); if (g && g.update && g.pause && $('#titleMenu')) { hookGame(g); hookTitle(); hookHud(); paintSync(); handleReturn(); } else setTimeout(wait, 60); };
  wait();
  setInterval(paintSync, 10000);
  window.RTHOnline = { Net, openStore, openAccount, toast };
}
boot();
