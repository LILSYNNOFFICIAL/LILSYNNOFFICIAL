// ROAD TO HER · CHARACTER MODIFIERS (README 215, OWNER DIRECTIVE 2026-12-27 D7 D8 D16 D17 D18; Hark design, owner may change).
// ONE stat layer that every new progression system writes into, so nothing is ever "subtracted back" by hand:
//   - forge bonuses on equipment (s.eqx, js/forge.js)       - stones socketed in equipped items (s.sockets, js/stones.js)
//   - buff / debuff cards on the thin TOP bar (js/buffbar.js): PERMANENT (passive while slotted) and TEMPORARY (timed, s.mods)
// Character stats are always   base game  x  (sum of every live modifier)   computed fresh, so when an effect ends its numbers simply
// stop being summed: stats return to the right value and an effect never removes another one.
// Stacking rule (D18): every effect instance has a KEY (its source, e.g. 'card:bc_fury'). Re-applying the same key REFRESHES that
// instance's timer (no double stack); different keys STACK additively; expiry and removal act on one key only.
// Stat keys (points; the conversion to game numbers is here and only here, PROPOSED):
//   atk  +1 = +1% damage on everything          mag  +1 = +1% card / magic / area / ranged damage
//   def  +1 = -0.4% melee damage taken          mdef +1 = -0.4% magic damage taken   (each capped at 60%; negative values raise damage taken)
//   crit +1 = +1% critical chance               spd  +1 = +1% move speed (never below 50%)
//   hp   +1 = +1 max heart                       regen +1 = 1 heart mended per minute
//   fire +1 = -1% fire / hazard damage (lava, riptide, tar: the game's 'env' type, cap 90%)
//   dodge +1 = +1% dodge chance   cdr +1 = -1% card cooldowns (cap 40%)   mana +1 = +1% mana regen   steal +1 = 0.01 heart mended per hit landed
// Pure module (no DOM, no Babylon): tools/tests/mods215.mjs imports it in plain node.

export const STAT_KEYS = ['atk', 'mag', 'def', 'mdef', 'crit', 'spd', 'hp', 'regen', 'fire', 'dodge', 'cdr', 'mana', 'steal'];
export const STAT_LABEL = { atk: 'Attack', mag: 'Magic', def: 'Defense', mdef: 'Magic defense', crit: 'Critical', spd: 'Speed', hp: 'Max hearts', regen: 'Regen (hearts/min)', fire: 'Fire & hazard protection', dodge: 'Dodge', cdr: 'Card cooldown cut', mana: 'Mana regen', steal: 'Life steal' };
export const DEF_PER_POINT = 0.4, DEF_CAP = 60, FIRE_CAP = 90, CDR_CAP = 40;

export function emptyStats() { const o = {}; for (const k of STAT_KEYS) o[k] = 0; return o; }
export function addStats(into, add, mul = 1) { if (!add) return into; for (const k of STAT_KEYS) if (typeof add[k] === 'number') into[k] += add[k] * mul; return into; }
export function fmtStats(st, sep = ' · ') { const out = []; for (const k of STAT_KEYS) { const v = st && st[k]; if (!v) continue; const n = Math.round(v * 100) / 100; out.push(`${n > 0 ? '+' : ''}${n} ${STAT_LABEL[k]}`); } return out.join(sep); }

// ---------------- timed / keyed effects (D16-D18) ----------------
// s.mods = [{ k, name, icon, kind: 'buff' | 'debuff', stats, left (s) | null (permanent), dur }]
function list(s) { if (!s) return []; if (!Array.isArray(s.mods)) s.mods = []; return s.mods; }
export const Mods = {
  // add or refresh one keyed effect. dur null/0 = permanent until removed.
  add(s, e) { const L = list(s); const i = L.findIndex(x => x.k === e.k); const dur = e.dur > 0 ? e.dur : null;
    const rec = { k: e.k, name: e.name || e.k, icon: e.icon || '✦', kind: e.kind || (Object.values(e.stats || {}).some(v => v < 0) && !Object.values(e.stats || {}).some(v => v > 0) ? 'debuff' : 'buff'), stats: Object.assign({}, e.stats), left: dur, dur };
    if (i >= 0) L[i] = rec; else L.push(rec); return rec; },
  remove(s, k) { const L = list(s); const i = L.findIndex(x => x.k === k); if (i < 0) return false; L.splice(i, 1); return true; },
  has(s, k) { return list(s).some(x => x.k === k); },
  get(s, k) { return list(s).find(x => x.k === k) || null; },
  // advance timers; returns the records that expired this tick (each removed on its own key)
  tick(s, dt) { const L = list(s); const gone = []; for (let i = L.length - 1; i >= 0; i--) { const e = L[i]; if (e.left == null) continue; e.left -= dt; if (e.left <= 0) { gone.push(e); L.splice(i, 1); } } return gone; },
  sum(s) { const o = emptyStats(); for (const e of list(s)) addStats(o, e.stats); return o; },
  all(s) { return list(s).slice(); },
};

// ---------------- turning points into game multipliers ----------------
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function dmgFactor(st, magicish) { return Math.max(0.1, 1 + st.atk / 100) * (magicish ? Math.max(0.1, 1 + st.mag / 100) : 1); }
export function takenFactor(st, type) {
  if (type === 'env') return 1 - clamp(st.fire, 0, FIRE_CAP) / 100;
  const pts = type === 'melee' ? st.def : st.mdef; return 1 - clamp(pts * DEF_PER_POINT, -100, DEF_CAP) / 100; }
export function speedFactor(st) { return Math.max(0.5, 1 + st.spd / 100); }
export function cdFactor(st) { return 1 - clamp(st.cdr, -50, CDR_CAP) / 100; }
export function manaFactor(st) { return Math.max(0, 1 + st.mana / 100); }
