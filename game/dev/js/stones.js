// ROAD TO HER · EQUIPMENT STONES + FORGE BONUSES (README 215, OWNER DIRECTIVE 2026-12-27 D5 D7 D8 D9; Hark design, owner may change:
// every name, number, price and drop rate below is a PROPOSAL, listed in docs/DESIGN_DECISIONS_2026-12-27.md).
// Stones sit in s.inv like the other card items ('stone_<id>' counts) and go into SOCKETS on equipment at Logan's forge (Stones tab).
// Only equipment you are wearing counts: the Neon Hoodie, the Pink Aviators (once unlocked) and the weapon in your hand.
//   sockets: hoodie 2 (+1 at Lv 15) · aviators 1 (+1 at Lv 15) · each weapon 1 (+1 at Lv 10, +1 at Lv 20)
//   s.sockets = { hoodie: [stoneId|null, ...], aviators: [...], 'w.<weaponId>': [...] }
//   socketing is free (the stone goes into the item); taking a stone out costs 3 broken hearts and gives the stone back.
// Stones are not only numbers: some carry a SPECIAL (on-hit, on-being-hit, conditional, once-per-level) and many carry a DRAWBACK.
// FORGE BONUSES (D7): every successful equipment forge at Logan also adds one bonus stat from the item's pool to s.eqx[key]
// (on top of the level's own effect), so forging changes real stats and adds new ones. Pure module (node-testable).
import { STAT_KEYS, emptyStats, addStats } from './charmods.js';

// tier 1 = common (Autumn sells), 2 = rare (Autumn sells a few, quests, finds), 3 = epic (quests + exploration only)
export const STONES = {
  fury:     { name: 'Fury Ruby', tier: 1, col: '#ff3b5c', stats: { atk: 8, def: -4 }, desc: 'Hits harder, guards worse' },
  sage:     { name: 'Sage Sapphire', tier: 1, col: '#4f7bff', stats: { mag: 10, atk: -3 }, desc: 'Cards and spells hit harder, plain strikes a little softer' },
  guard:    { name: 'Guardian Onyx', tier: 1, col: '#3a3a48', stats: { def: 10, spd: -4 }, desc: 'Tough, a little slower' },
  veil:     { name: 'Veil Pearl', tier: 1, col: '#f2ecff', stats: { mdef: 10 }, desc: 'Spells and projectiles hurt less' },
  swift:    { name: 'Swift Opal', tier: 1, col: '#7affe0', stats: { spd: 8 }, desc: 'Lighter on your feet' },
  luck:     { name: 'Lucky Topaz', tier: 1, col: '#ffcf5a', stats: { crit: 5 }, desc: 'More critical hits' },
  ember:    { name: 'Ember Heart', tier: 2, col: '#ff7a2a', stats: { atk: 3 }, fx: 'burn', desc: 'SPECIAL: every strike that lands burns for +25% a second later' },
  frost:    { name: 'Frost Tear', tier: 2, col: '#9fe8ff', stats: { mdef: 4 }, fx: 'frost', desc: 'SPECIAL: 20% of your hits slow the foe (Bass Shake, 4 s)' },
  blood:    { name: 'Blood Garnet', tier: 2, col: '#a3122e', stats: { steal: 3, def: -6 }, desc: 'Every hit mends a little (0.03 heart), but you guard worse' },
  amber:    { name: 'Ward Amber', tier: 2, col: '#ffb347', stats: { fire: 40, regen: 0.5 }, desc: 'PASSIVE: 40% less fire / hazard damage, mends slowly' },
  echo:     { name: 'Echo Quartz', tier: 2, col: '#d9b8ff', stats: { cdr: 8, mana: 15 }, desc: 'Cards come back sooner, more mana' },
  obsidian: { name: 'Cursed Obsidian', tier: 3, col: '#1b0f24', stats: { atk: 18, hp: -1 }, desc: 'Huge damage for one max heart' },
  moon:     { name: 'Last-Stand Moonstone', tier: 3, col: '#cfd8ff', stats: {}, fx: 'laststand', desc: 'CONDITIONAL: below 30% hearts, +20 Attack and +20 Defense' },
  thorn:    { name: 'Thorn Jade', tier: 3, col: '#2fbf71', stats: { def: 3 }, fx: 'thorn', desc: 'SPECIAL: when a melee hit lands on you, 30% chance to lash the nearest foe (3 m) for twice your weapon damage' },
  phoenix:  { name: 'Phoenix Ash', tier: 3, col: '#ff5a1f', stats: { hp: 1 }, fx: 'phoenix', desc: 'SPECIAL: once per map, get back up at 1 heart instead of fading. +1 max heart' },
};
export const STONE_PRICE = { 1: 45, 2: 160 };          // SYN at Autumn (tier 3 is never sold)
export const SOLD_RARES = ['ember', 'frost', 'amber']; // the tier-2 stones Autumn stocks
export const UNSOCKET_HEARTS = 3;
export const sid = id => 'stone_' + id;
export const isStoneItem = k => typeof k === 'string' && k.startsWith('stone_') && !!STONES[k.slice(6)];
export const stoneOf = k => STONES[isStoneItem(k) ? k.slice(6) : k] || null;

// which equipment is worn now -> socket keys
export function wornKeys(s) { const out = ['hoodie']; if (s && s.gear && s.gear.lv && s.gear.lv.aviators) out.push('aviators'); if (s && s.weapon) out.push('w.' + s.weapon); return out; }
export function itemLevel(s, key) { if (key === 'hoodie') return s.hoodie || 1; if (key === 'aviators') return (s.gear && s.gear.lv && s.gear.lv.aviators) || 0; if (key.startsWith('w.')) return (s.weapons && s.weapons[key.slice(2)]) || 0; return 0; }
export function socketCount(s, key) { const lv = itemLevel(s, key); if (!lv) return 0;
  if (key === 'hoodie') return 2 + (lv >= 15 ? 1 : 0); if (key === 'aviators') return 1 + (lv >= 15 ? 1 : 0); return 1 + (lv >= 10 ? 1 : 0) + (lv >= 20 ? 1 : 0); }
export function sockets(s, key) { s.sockets = s.sockets || {}; const n = socketCount(s, key); const a = Array.isArray(s.sockets[key]) ? s.sockets[key] : []; while (a.length < n) a.push(null); s.sockets[key] = a; return a; }
// put stone id into socket i of key (from s.inv). A stone already there goes back to the bag.
export function socketStone(s, key, i, id) { if (!STONES[id]) return { ok: false, err: 'stone' }; const a = sockets(s, key); if (i < 0 || i >= socketCount(s, key)) return { ok: false, err: 'socket' };
  const k = sid(id); if (!s.inv || !(s.inv[k] > 0)) return { ok: false, err: 'none' };
  s.inv[k]--; if (s.inv[k] <= 0) delete s.inv[k]; const old = a[i]; if (old) { s.inv[sid(old)] = (s.inv[sid(old)] || 0) + 1; } a[i] = id; return { ok: true, old }; }
export function unsocketStone(s, key, i) { const a = sockets(s, key); const id = a[i]; if (!id) return { ok: false, err: 'empty' }; if ((s.brokenBank || 0) < UNSOCKET_HEARTS) return { ok: false, err: 'hearts' };
  s.brokenBank -= UNSOCKET_HEARTS; a[i] = null; s.inv = s.inv || {}; s.inv[sid(id)] = (s.inv[sid(id)] || 0) + 1; return { ok: true, id }; }
// every stone in worn equipment (ids, repeats allowed)
export function wornStones(s) { const out = []; if (!s) return out; for (const k of wornKeys(s)) { const n = socketCount(s, k); const a = (s.sockets && s.sockets[k]) || []; for (let i = 0; i < n; i++) if (a[i] && STONES[a[i]]) out.push(a[i]); } return out; }
export function hasFx(s, fx) { return wornStones(s).filter(id => STONES[id].fx === fx).length; }
// ctx: { lowHp: bool } for conditional stones
export function stoneStats(s, ctx = {}) { const o = emptyStats(); for (const id of wornStones(s)) { const S = STONES[id]; addStats(o, S.stats); if (S.fx === 'laststand' && ctx.lowHp) addStats(o, { atk: 20, def: 20 }); } return o; }

// ---------------- forge bonuses (D7) ----------------
export const BONUS_POOL = { hoodie: [['def', 2], ['mdef', 2], ['regen', 0.25]], aviators: [['crit', 1], ['mag', 2], ['mana', 4]], weapon: [['atk', 2], ['crit', 1], ['mag', 2]], block: [['def', 1], ['mdef', 1]] };
export const poolOf = key => key === 'hoodie' ? BONUS_POOL.hoodie : key === 'aviators' ? BONUS_POOL.aviators : key === 'block' ? BONUS_POOL.block : BONUS_POOL.weapon;
// one successful forge -> one bonus from the pool (rnd injectable); every 5th level of the item doubles that roll
export function rollForgeBonus(s, key, newLv, rnd = Math.random) { const pool = poolOf(key); const [k, v] = pool[Math.floor(rnd() * pool.length) % pool.length]; const amt = v * (newLv % 5 === 0 ? 2 : 1);
  s.eqx = s.eqx || {}; const b = s.eqx[key] = s.eqx[key] || {}; b[k] = Math.round(((b[k] || 0) + amt) * 100) / 100; return { k, v: amt }; }
export function eqxStats(s) { const o = emptyStats(); if (!s || !s.eqx) return o; for (const k of [...wornKeys(s), 'block']) addStats(o, s.eqx[k]); return o; }

// ---------------- reward rolls (D9 D10) ----------------
export function stonePool(tierMax) { return Object.keys(STONES).filter(id => STONES[id].tier <= tierMax); }
export function rollStone(rnd = Math.random, tierMax = 2) { // weighted: tier 1 x6, tier 2 x3, tier 3 x1
  const w = id => [0, 6, 3, 1][STONES[id].tier]; const pool = stonePool(tierMax); const tot = pool.reduce((a, id) => a + w(id), 0); let r = rnd() * tot; for (const id of pool) { r -= w(id); if (r < 0) return id; } return pool[0]; }
export { STAT_KEYS };
