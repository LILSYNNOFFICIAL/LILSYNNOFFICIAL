// ROAD TO HER · store gear + boosts in gameplay (2026-12-09 Hark, owner list item 6).
// Before this, items equipped from the premium store (Net.items, equipped) and used boosts (s.boosts) were saved but nothing in
// gameplay read them. Now every equipped store item adds the stats its catalogue row lists (shop_items.stats, the same rows as
// /game/shop; supabase/migrations 20261202130000_shop.sql + 20261205160000_catalog_500.sql) through the 12-09 gear/stat
// hooks in game.js (damage, crit, block, speed, cooldowns, mana regen, XP, pickups, dash). Boosts act when used.
// Every cap and every effect marked PROPOSED below is a Hark proposal for the owner to tune (README 8.4 "What store gear
// must be like", HANDOFF 2026-12-09).
import { Net } from './online.js';
import { Store } from './save.js';
import { UI, WEAPONS } from './ui.js';
import { FX } from './entities.js';
import { Audio } from './audio.js';
import { DEX, mountStats, bonusStats } from './mountdex.js';   // store mounts species + extra buffs on every item (README 161)

// stat key -> [cap, what it does]. Caps are PROPOSED (keeps "not pay to win, but can be": store gear helps, never breaks a fight).
export const STATS = {
  damage_pct: [60, 'damage on every hit'], set_damage_pct: [60, 'damage on every hit (outfit set bonus)'], magic_pct: [60, 'card, spell, area and ranged damage'],
  crit_pct: [40, 'chance of a x1.5 critical hit'], block_pct: [50, 'chance to block a hit (with the Neon Hoodie)'], dodge_pct: [25, 'chance to dodge a hit completely'],
  move_speed_pct: [40, 'running speed'], card_cooldown_pct: [-40, 'attack card cooldowns'], mana_regen_pct: [100, 'mana regeneration'], xp_pct: [50, 'XP from everything'],
  syn_from_hearts_pct: [50, 'SYN from Merchant heart trades'], pickup_radius_pct: [100, 'pickup reach'], max_hearts: [5, 'max hearts while equipped'],
  // README 161 (2026-12-16, owner: "+defense +magic defense and different buffs ... for all items in shop"). Caps PROPOSED.
  defense_pct: [40, 'less damage from hits (melee)'], magic_def_pct: [40, 'less damage from spells, projectiles and boss magic'],
  hp_regen: [1, 'hearts mended per minute'], lifesteal_pct: [8, 'of damage dealt mends hearts (20 damage = 1 heart, max 0.05 heart a hit)'],
  knockback_resist: [60, 'less knockback when hit'],
  dash_cooldown_pct: [-50, 'dash cooldown'], stamina_pct: [60, 'dash cooldown (half the value; PROPOSED: there is no stamina meter yet)'], block_cap_pct: [75, 'raises the block-chance cap'],
};
// what PROPOSED reading each unclear catalogue stat or effect got (listed in README 8.4 / HANDOFF)
export const PROPOSED_EFFECTS = {
  stamina_pct: 'Joggers "stamina": dash cooldown shorter by half the value (no stamina meter exists)',
  damage_vs_best_merchant: 'store weapon: strike damage = the best Merchant weapon (Melody Blade 18) x the value, when that beats your own weapon; uses your weapon\u2019s reach and style',
  'chain lightning': 'Thunder Mic: every strike that lands also hits up to 2 more foes within 4 m for 30%',
  'lifesteal hearts': 'Heartsteal Blade: every strike that lands mends 0.05 heart (a heart every 20 hits)',
  burn: 'Supernova Bow (Her): every strike that lands burns for +20% a second later',
  speed_mult: 'mounts: equip it, then the mount button summons its model (README 161); riding = x the value; equipped but not ridden = x the value while no foe is within 12 m and no boss fight is on',
  defense_pct: 'melee hits (type melee) cut by the value; magic_def_pct cuts type magic (orbs, rings, projectiles, boss spells); env (hazards) never',
  hp_regen: 'hearts per minute while below max', lifesteal_pct: 'heal = damage x value% / 20 hearts, at most 0.05 heart a hit', guard_s: 'elixir boosts: +25% defense for that many seconds',
  heart_mult: 'Double Hearts: for 10 minutes each broken heart adds 2 to the Merchant/Forge bank (the finale count is unchanged)',
  revive: 'Revive Token: when you fade, get up where you fell with full hearts (one token used)',
  keys: 'Skeleton Key: opens a level\u2019s exit portal when the goal is done and only extra required quests are left (one key used)',
  shield_s: 'Guardian Elixir: full hearts + every hit blocked for 10 s',
  heal_hearts: 'Elixirs: mend that many hearts when used',
  who_girl: 'items made for Her (stats.who = "girl") only count while playing as Her (YELLOW DRESS); items for LIL SYNN (who = "lil") only as LIL SYNN',
};
const MERCHANT_BEST = () => Math.max(...Object.values(WEAPONS).filter(w => w.price > 0).map(w => w.dmg));

// Launch rows (shop.sql) for when the catalogue can't be read (offline); generated g5_* rows are rebuilt from the same formula
const KNOWN = {
  bh_shades_nebula_gold: { crit_pct: 5 }, bh_shades_neon_visor: { pickup_radius_pct: 10 }, bh_shades_heart_frames: { syn_from_hearts_pct: 5 },
  bh_acc_crown_chain: { crit_pct: 8, card_cooldown_pct: -5 }, bh_acc_star_earring: { card_cooldown_pct: -8 }, bh_cloth_galaxy_hoodie: { max_hearts: 1, block_pct: 5 },
  bh_cloth_chrome_bomber: { block_pct: 8 }, bh_cloth_neon_boots: { move_speed_pct: 6 }, bh_outfit_synthwave: { set_damage_pct: 10, block_cap_pct: 65, max_hearts: 1 },
  bh_outfit_midnight_prince: { dash_cooldown_pct: -20, block_cap_pct: 65, max_hearts: 2 }, bh_boost_guardian_elixir: { heal: 'full', shield_s: 10 }, bh_boost_double_hearts: { heart_mult: 2, minutes: 10 },
  bh_boost_revive_token: { revive: 1 }, bh_boost_skeleton_key: { keys: 1 }, bh_wpn_thunder_mic: { who: 'lil', damage_vs_best_merchant: 1.6, effect: 'chain lightning' },
  bh_wpn_heartsteal_blade: { who: 'lil', damage_vs_best_merchant: 1.8, effect: 'lifesteal hearts' }, bh_wpn_supernova_bow: { who: 'girl', damage_vs_best_merchant: 1.9, effect: 'burn' },
  // README 203 (Hark design, owner may change): LEGENDARY SETS (README 8.4 band 1,000,000+ SYN). Client-side stats only; the store rows are PROPOSED in docs/LEGENDARY_STORE_PROPOSAL.md and NOT inserted. A catalogue row's own stats win over these.
  rth_legend_neon_king: { who: 'lil', costume: 'lillegend', tier: 'Legendary', set_damage_pct: 20, block_cap_pct: 70, max_hearts: 3, dash_cooldown_pct: -15 },
  rth_legend_midnight_crown: { who: 'lil', costume: 'royalgold', tier: 'Legendary', set_damage_pct: 15, magic_pct: 15, max_hearts: 3, defense_pct: 6 },
  rth_legend_starlight_her: { who: 'girl', tier: 'Legendary', magic_pct: 25, magic_def_pct: 8, max_hearts: 3, mana_regen_pct: 15 },
  bh_mount_neon_board: { speed_mult: 1.4 }, bh_mount_pink_wolf: { speed_mult: 1.8 }, bh_mount_star_stag: { speed_mult: 2.2 },
};
const FAM = { boots: ['clothing', 'move_speed_pct', 5, 'lil'], kicks: ['clothing', 'dodge_pct', 4, 'lil'], hood: ['clothing', 'max_hearts', 1, 'lil'], jkt: ['clothing', 'block_pct', 5, 'lil'], jeans: ['clothing', 'stamina_pct', 6, 'lil'],
  shade: ['sunglasses', 'crit_pct', 4, 'lil'], frame: ['sunglasses', 'syn_from_hearts_pct', 6, 'lil'], chain: ['accessory', 'card_cooldown_pct', -4, 'lil'], ear: ['accessory', 'mana_regen_pct', 6, 'lil'], ring: ['accessory', 'damage_pct', 4, 'lil'],
  cap: ['accessory', 'xp_pct', 6, 'lil'], set: ['outfit', 'set_damage_pct', 6, 'lil'], mount: ['mount', 'speed_mult', 0.25, 'lil'], blade: ['weapon', 'damage_pct', 12, 'lil'], staff: ['weapon', 'damage_pct', 11, 'lil'], elix: ['boost', 'heal_hearts', 1, 'lil'],
  hbow: ['accessory', 'mana_regen_pct', 6, 'girl'], hair: ['accessory', 'crit_pct', 4, 'girl'], hjwl: ['accessory', 'magic_pct', 6, 'girl'], hear: ['accessory', 'magic_pct', 5, 'girl'], hshoe: ['clothing', 'move_speed_pct', 5, 'girl'], hwand: ['weapon', 'magic_pct', 12, 'girl'] };
function genStats(id) {   // mirrors 20261205160000_catalog_500.sql
  const m = /^g5_([a-z]+)_(\d+)$/.exec(id); if (!m || !FAM[m[1]]) return null; const [kind, key, per, who] = FAM[m[1]]; const i = +m[2];
  let t = Math.min(5, Math.floor((i - 1) / 4) % 5 + 1); if (['mount', 'outfit', 'weapon'].includes(kind)) t = Math.min(5, t + 1);
  const st = { who, [key]: key === 'speed_mult' ? Math.round((1.2 + per * t) * 100) / 100 : per * t };
  if (kind === 'outfit') Object.assign(st, { max_hearts: Math.min(3, t), block_cap_pct: 65 }); if (kind === 'boost') st.heal_hearts = t; return st;
}
// README 161: the extra buffs (mountdex.js) are filled in for any key the catalogue row does not carry yet (offline, or before the
// 20261216200000_mounts_buffs.sql update runs), so offline play matches the store; a key the row has always wins.
const _xs = new Map();
export function itemStats(id) { const row = (Net.catalog || []).find(r => r.id === id); const base = (row && row.stats) || KNOWN[id] || genStats(id) || {};
  let c = _xs.get(id); if (c && c.b === base) return c.v; const extra = DEX[id] ? mountStats(id) : bonusStats(id); const v = Object.assign({}, extra, base);
  if (DEX[id] && base.speed_mult) v.speed_mult = base.speed_mult; _xs.set(id, { b: base, v }); return v; }
export function itemName(id) { const row = (Net.catalog || []).find(r => r.id === id); return (row && row.stats && row.stats.species && row.name) || (DEX[id] && DEX[id].name) || (row && row.name) || id; }

// ---------------- equipped store gear -> one stat block (cached; recomputed when the wallet changes or every 2 s) ----------------
let cache = null, cacheKey = '', cacheT = 0;
export function equippedStoreIds() { return [...(Net.items || new Map())].filter(([, v]) => v && v.equipped).map(([k]) => k); }
export function storeStats(g) {
  const now = performance.now(); const ids = equippedStoreIds(); const key = ids.join(',') + '|' + (Net.catalog || []).length + '|' + (Store.rosie ? 1 : 0) + '|' + JSON.stringify((g && g.s && g.s.dura) || {}).length;
  if (cache && key === cacheKey && now - cacheT < 2000) return cache;
  const out = { weaponMult: 0, effects: [], mount: 1, items: [] }; for (const k in STATS) out[k] = 0;
  for (const id of ids) { const st = itemStats(id); if (st.cosmeticOnly) continue;
    if (st.who === 'girl' && !Store.rosie) continue; if (st.who === 'lil' && Store.rosie) continue;   // PROPOSED: items count for the character they are made for
    if (g && g.gearBroken && g.gearBroken('s.' + id)) continue;   // item 7: broken gear gives no stats
    out.items.push(id);
    for (const k in STATS) if (typeof st[k] === 'number') out[k] += st[k];
    if (st.damage_vs_best_merchant) out.weaponMult = Math.max(out.weaponMult, +st.damage_vs_best_merchant);
    if (st.effect) out.effects.push(st.effect); if (st.speed_mult) out.mount = Math.max(out.mount, +st.speed_mult); }
  out.damage_pct += out.set_damage_pct; out.set_damage_pct = 0;
  for (const k in STATS) { const cap = STATS[k][0]; out[k] = cap < 0 ? Math.max(cap, out[k]) : Math.min(cap, out[k]); }
  cache = out; cacheKey = key; cacheT = now; return out;
}
export function resetStoreStatsCache() { cache = null; }
Net.on && Net.on(w => { if (w === 'wallet' || w === 'catalog') cache = null; });

// ---------------- the hooks game.js calls ----------------
export const Gear = {
  dmgMul(g, opts = {}) { const st = storeStats(g); let m = 1 + st.damage_pct / 100; if (opts.area || opts.card || opts.ranged || opts.magic || opts.lightning) m *= 1 + st.magic_pct / 100; return m; },
  critPct(g) { return storeStats(g).crit_pct; },
  blockPct(g) { return storeStats(g).block_pct; }, blockCap(g) { return Math.max(50, storeStats(g).block_cap_pct || 0); },
  dodgePct(g) { return storeStats(g).dodge_pct; },
  speedMul(g) { const st = storeStats(g); let m = 1 + st.move_speed_pct / 100;
    if (st.mount > 1 && !g._riding && !g.bossFight && !g.blocking && !(g.enemies || []).some(e => e.alive && g.player && Math.hypot(e.pos.x - g.player.pos.x, e.pos.z - g.player.pos.z) < 12)) m *= st.mount; return m; },
  cdMul(g) { return Math.max(0.6, 1 + storeStats(g).card_cooldown_pct / 100); },
  manaMul(g) { return 1 + storeStats(g).mana_regen_pct / 100; },
  xpMul(g) { return 1 + storeStats(g).xp_pct / 100; },
  pickupR(g) { return 1.2 * (1 + storeStats(g).pickup_radius_pct / 100); },
  dashCdMul(g) { const st = storeStats(g); return Math.max(0.5, 1 + st.dash_cooldown_pct / 100 - st.stamina_pct / 200); },
  tradeBonus(g, syn) { const pct = storeStats(g).syn_from_hearts_pct; if (!pct) return 0; const s = g.s; const v = syn * pct / 100 + (s.synFrac || 0); const b = Math.floor(v); s.synFrac = v - b; return b; },
  // README 161: defense. type 'melee' -> defense_pct; 'magic' (anything thrown from a position: orbs, rings, projectiles, boss spells) -> magic_def_pct;
  // 'env' (hazards, drowning) -> none. guard_s (elixir boosts) adds a flat 25% for its seconds. Multiplies after the mansion gear.
  takenMul(g, type) { if (type === 'env') return 1; const st = storeStats(g); const pct = type === 'melee' ? st.defense_pct : st.magic_def_pct; return (1 - pct / 100) * ((g.guardT || 0) > 0 ? 0.75 : 1); },
  kbMul(g) { return 1 - storeStats(g).knockback_resist / 100; },
  regenTick(g, dt) { if (g.guardT > 0) g.guardT = Math.max(0, g.guardT - dt); const s = g.s; if (!s || g.state !== 'play' || s.hearts <= 0 || s.hearts >= s.maxHearts) return; const r = storeStats(g).hp_regen; if (r > 0) s.hearts = Math.min(s.maxHearts, s.hearts + r / 60 * dt); },
  lifesteal(g, dmg, opts = {}) { if (opts.reflect || opts.fx || opts.byCat) return 0; const pct = storeStats(g).lifesteal_pct; const s = g.s; if (!pct || !s || s.hearts <= 0) return 0;
    const h = Math.min(0.05, Math.max(0, dmg) * pct / 100 / 20); s.hearts = Math.min(s.maxHearts, s.hearts + h); return h; },
  // strike damage with a store weapon: the best Merchant weapon x the item's value, when that beats his own weapon
  strikeBase(g, own) { const st = storeStats(g); return st.weaponMult ? Math.max(own, MERCHANT_BEST() * st.weaponMult) : own; },
  // effects on a strike that landed (store weapons)
  onStrikeHit(g, e, dmg) { const st = storeStats(g); if (!st.effects.length || g._fxBusy) return; g._fxBusy = true;
    try {
      if (st.effects.includes('chain lightning')) { const near = g.allTargets().filter(o => o !== e && o.pos && Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z) < 4).slice(0, 2); for (const o of near) { g.damage(o, dmg * 0.3, { kb: 2, lightning: true, fx: true }); FX.ring(o.pos, 0.8, '#cfe9ff', 0.25); } }
      if (st.effects.includes('lifesteal hearts')) { const s = g.s; s.hearts = Math.min(s.maxHearts, s.hearts + 0.05); }
      if (st.effects.includes('burn')) setTimeout(() => { if (e.alive !== false && g.s) { g._fxBusy = true; try { g.damage(e, dmg * 0.2, { kb: 0, magic: true, fx: true }); } finally { g._fxBusy = false; } } }, 1000);
    } finally { g._fxBusy = false; } },
  // max hearts from equipped gear: applied as a delta so it comes off again when the item is unequipped (s.gearHearts)
  syncHearts(g) { const s = g.s; if (!s) return; const want = Math.round(storeStats(g).max_hearts) || 0, had = s.gearHearts || 0; if (want === had) return;
    s.maxHearts = Math.max(1, s.maxHearts + want - had); s.hearts = Math.min(s.maxHearts, s.hearts + Math.max(0, want - had)); s.gearHearts = want; UI.updateHud(); },
};

// ---------------- boosts (used from the store, or saved in s.boosts by an older build / while on the title screen) ----------------
export function useBoost(g, id) {
  const st = itemStats(id); const s = g && g.s; if (!s) return false; const name = itemName(id); let did = false;
  if (st.heal === 'full') { s.hearts = s.maxHearts; did = true; }
  if (st.heal_hearts) { s.hearts = Math.min(s.maxHearts, s.hearts + st.heal_hearts); did = true; }
  if (st.shield_s && g.state === 'play') { g.shieldT = Math.max(g.shieldT || 0, +st.shield_s); did = true; }
  if (st.heart_mult) { s.heartBoost = { x: +st.heart_mult, left: (+st.minutes || 10) * 60 }; did = true; }
  if (st.revive) { s.revives = (s.revives || 0) + (+st.revive); did = true; }
  if (st.keys) { s.keys = (s.keys || 0) + (+st.keys); did = true; }
  if (st.guard_s && g.state === 'play') { g.guardT = Math.max(g.guardT || 0, +st.guard_s); did = true; }   // README 161: +25% defense for guard_s seconds
  if (!did) return false;
  try { UI.updateHud(); } catch (e) {} Audio.sfx('heart'); return name;
}
// boosts that were saved but never applied (before 2026-12-09 the store only counted them in s.boosts)
export function applyPendingBoosts(g) { const s = g.s; if (!s || !s.boosts) return; const used = [];
  for (const [id, n] of Object.entries(s.boosts)) { for (let k = 0; k < n; k++) if (useBoost(g, id)) used.push(itemName(id)); }
  s.boosts = {}; if (used.length) UI.toast(`Store boosts applied: ${[...new Set(used)].join(', ')}`, 3600); }
export function heartBoostTick(g, dt) { const b = g.s && g.s.heartBoost; if (!b) return; b.left -= dt; if (b.left <= 0) { g.s.heartBoost = null; UI.toast('Double Hearts ended.'); } }
export function storeSummary(g) { const st = storeStats(g); const parts = []; for (const k in STATS) if (st[k] && k !== 'block_cap_pct') parts.push(`${st[k] > 0 && !/cooldown/.test(k) ? '+' : ''}${st[k]}${k === 'max_hearts' ? '' : '%'} ${STATS[k][1]}`);
  if (st.weaponMult) parts.push(`store weapon: strikes at least ${Math.round(MERCHANT_BEST() * st.weaponMult)} damage`); if (st.effects.length) parts.push(st.effects.join(', ')); if (st.mount > 1) parts.push(`mount x${st.mount} speed out of combat`);
  return { n: st.items.length, text: parts.join(' · ') }; }
