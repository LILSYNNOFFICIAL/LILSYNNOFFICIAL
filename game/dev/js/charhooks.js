// ROAD TO HER · wires the character-modifier layer (js/charmods.js) into the real game (README 215, OWNER DIRECTIVE 2026-12-27 D7 D8 D17 D18).
// Every source of points (forge bonuses s.eqx, socketed stones s.sockets, buff-bar cards, timed effects s.mods) is summed in charStats(g)
// and applied through the stat hooks game.js already calls on js/gear.js (Gear.dmgMul / critPct / takenMul / dodgePct / speedMul /
// cdMul / manaMul / regenTick / syncHearts / lifesteal / onStrikeHit), so damage dealt, damage taken, speed, cooldowns, mana, max hearts
// and regen all change for real. Stone SPECIALS (burn, frost, thorn, phoenix) and the timers live here too. installCharHooks(game) once.
import { Gear } from './gear.js';
import { STONES, stoneStats, eqxStats, hasFx, isStoneItem, stoneOf, sid, STONE_PRICE } from './stones.js';
import { Mods, emptyStats, addStats, dmgFactor, takenFactor, speedFactor, cdFactor, manaFactor } from './charmods.js';
import { ITEM_CARDS } from './cards.js';
import { Status } from './status.js';
import { FX } from './entities.js';
import { UI, WEAPONS } from './ui.js';
const B = window.BABYLON;

// extra sources (the buff bar registers its passive cards here): fn(g) -> stats
const SOURCES = [];
export function addStatSource(fn) { SOURCES.push(fn); }
let _c = null, _cT = -1, _cS = null;
export function charStats(g) {
  const s = g && g.s; if (!s) return emptyStats(); const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
  if (_c && _cS === s && now - _cT < 100) return _c;
  const lowHp = s.maxHearts > 0 && s.hearts / s.maxHearts < 0.3;
  const o = emptyStats(); addStats(o, eqxStats(s)); addStats(o, stoneStats(s, { lowHp })); addStats(o, Mods.sum(s)); for (const f of SOURCES) { try { addStats(o, f(g)); } catch (e) {} }
  _c = o; _cT = now; _cS = s; return o;
}
export function invalidateStats() { _c = null; }

// stone items are ITEM_CARDS (kind 'stone') so the Forge pouch, the backpack and quest rewards name them
for (const [id, S] of Object.entries(STONES)) ITEM_CARDS[sid(id)] = { name: `Stone · ${S.name}`, desc: S.desc, kind: 'stone', ic: 'sparkle', tier: S.tier, sell: Math.max(4, Math.round((STONE_PRICE[S.tier] || 300) * 0.25)) };

let installed = false;
export function installCharHooks(game) {
  if (installed || !game) return; installed = true; const g0 = () => game;
  const magicish = o => !!(o && (o.area || o.card || o.ranged || o.magic || o.lightning));
  const W = (name, fn) => { const orig = Gear[name].bind(Gear); Gear[name] = (...a) => fn(orig, ...a); };
  W('dmgMul', (o, g, opts = {}) => o(g, opts) * dmgFactor(charStats(g), magicish(opts)));
  W('critPct', (o, g) => o(g) + charStats(g).crit);
  W('dodgePct', (o, g) => o(g) + charStats(g).dodge);
  W('takenMul', (o, g, type) => o(g, type) * takenFactor(charStats(g), type || 'magic'));
  W('speedMul', (o, g) => o(g) * speedFactor(charStats(g)));
  W('cdMul', (o, g) => Math.max(0.5, o(g) * cdFactor(charStats(g))));
  W('manaMul', (o, g) => o(g) * manaFactor(charStats(g)));
  // the 'env' type (lava, riptide, tar, falls) only reaches takenMul from hurt() through env-typed calls; hazards call hurt(0.5, null) which
  // hurt() types as 'env', but takenMul is only called for non-env hits. So fire protection is applied in the hurt wrapper below.
  W('regenTick', (o, g, dt) => { o(g, dt); const s = g.s; if (!s || g.state !== 'play' || g.paused || s.hearts <= 0) return;
    const st = charStats(g); if (st.regen > 0 && s.hearts < s.maxHearts) s.hearts = Math.min(s.maxHearts, s.hearts + st.regen / 60 * dt);
    const gone = Mods.tick(s, dt); if (gone.length) { invalidateStats(); for (const e of gone) UI.toast(`${e.icon} ${e.name} ended`, 1800); } });
  W('syncHearts', (o, g) => { o(g); const s = g.s; if (!s) return; const want = Math.round(charStats(g).hp) || 0, had = s.modHearts || 0; if (want === had) return;
    s.maxHearts = Math.max(1, s.maxHearts + want - had); s.hearts = Math.min(s.maxHearts, s.hearts + Math.max(0, want - had)); s.modHearts = want; UI.updateHud(); });
  W('lifesteal', (o, g, dmg, opts = {}) => { const h = o(g, dmg, opts); const st = charStats(g); const s = g.s; if (!st.steal || opts.reflect || opts.fx || opts.byCat || !s || s.hearts <= 0) return h;
    const add = Math.min(0.1, st.steal * 0.01); s.hearts = Math.min(s.maxHearts, s.hearts + add); return h + add; });
  W('onStrikeHit', (o, g, e, dmg) => { o(g, e, dmg); stoneOnHit(g, e, dmg); });
  // cards / area / shots never reach onStrikeHit: frost also rides damage()
  const dmg0 = game.damage.bind(game);
  game.damage = (e, dmg, opts = {}) => { const r = dmg0(e, dmg, opts); if (!opts.reflect && !opts.fx && !opts.byCat && e && e.alive !== false && hasFx(game.s, 'frost') && Math.random() < 0.2) try { Status.apply(e, 'bassshake', { source: 'Frost Tear' }); } catch (x) {} return r; };
  // fire / hazard protection + Thorn Jade
  const hurt0 = game.hurt.bind(game);
  game.hurt = (dmg, from, type) => { const s = game.s; const t = type || (from ? 'magic' : 'env');
    if (t === 'env' && s) dmg *= takenFactor(charStats(game), 'env');
    const r = hurt0(dmg, from, type);
    if (r && t === 'melee' && from && hasFx(s, 'thorn') && Math.random() < 0.3) thorn(game, from);
    return r; };
  // Phoenix Ash: once per map, get back up at 1 heart
  const faded0 = game.faded.bind(game);
  game.faded = (...a) => { const s = game.s, w = game.world; if (s && w && hasFx(s, 'phoenix') && !w._phoenixUsed && s.hearts <= 0) { w._phoenixUsed = true; s.hearts = 1; if (game.player) { game.player.inv = 2; try { FX.burst(game.player.pos.add(new B.Vector3(0, 1, 0)), '#ff5a1f', 40); } catch (e) {} } UI.toast('🔥 Phoenix Ash: back on your feet', 2600); UI.updateHud(); return; } return faded0(...a); };
  window.__rthChar = { charStats: () => charStats(game), Mods, invalidate: invalidateStats };
}
function stoneOnHit(g, e, dmg) { const s = g.s; if (!s || !e) return;
  if (hasFx(s, 'burn')) setTimeout(() => { if (e.alive !== false && g.s && !g._fxBusy) { g._fxBusy = true; try { g.damage(e, dmg * 0.25, { kb: 0, magic: true, fx: true }); FX.burst(e.pos.add(new B.Vector3(0, 1, 0)), '#ff7a2a', 8); } finally { g._fxBusy = false; } } }, 1000);}
function thorn(g, from) { const p = g.player; if (!p) return; let tg = null, bd = 3; for (const t of g.allTargets()) { const d = Math.hypot(t.pos.x - from.x, t.pos.z - from.z); if (d < bd) { bd = d; tg = t; } }
  if (!tg) return; const w = WEAPONS[g.s.weapon] || WEAPONS.notes; g.damage(tg, w.dmg * 2 * g.dmgMul(), { kb: 6, reflect: true }); try { FX.floatText('THORN', p.pos.add(new B.Vector3(0, 2.3, 0)), 'cyan'); } catch (e) {} }
export { isStoneItem, stoneOf };
