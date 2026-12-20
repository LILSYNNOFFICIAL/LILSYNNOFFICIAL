// ROAD TO HER · CREATURE RIDING + COSMIC GRAVITY ZONES (README 5.3 realm table, README 8.5 "Creature riding in the Whispering Woods and the Skybound Isles",
// README 5.3 "gravity zones" in the Cosmic Frontier; README 200, Hark design, owner may change).
//  - Whispering Woods levels (Realm 1, Level 3+): a Moss Wolf waits near the start; Skybound Isles levels (Realm 3): a Sky Wyrm. Interact to ride, E again to
//    get off; they use the existing mount system (rewards.js summon with a forced id, like the Neon Ride): speed bonus, no riding indoors / in boss fights, the
//    Sky Wyrm glides (hold Jump to float down). They stay where you left them.
//  - Cosmic Frontier levels (Realm 7): glowing gravity zones along the path: LOW (violet rings: jumps 60% higher, you fall slowly) and HEAVY (amber: jumps
//    35% lower, you drop fast). Zones only change jump and fall; walking speed stays.
import { G, glowMat } from './gfx.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { FX } from './entities.js';
import { Rewards } from './rewards.js';
import { MOUNTS } from './rewards-data.js';
import { buildWolf, buildDragon } from './mounts.js';
const B = window.BABYLON; const V3 = (x, y, z) => new B.Vector3(x, y, z);
Object.assign(MOUNTS, {
  mosswolf: { name: 'Moss Wolf', ic: '\u{1F43A}', speed: 1.6, color: '#7fd89a', glow: '#9affc0', model: 'wolf', sturdy: false, creature: true, desc: '+60% run speed · a wolf of the Whispering Woods (no attacking while riding)' },
  skywyrm: { name: 'Sky Wyrm', ic: '\u{1F409}', speed: 1.5, color: '#8ad0ff', glow: '#cdf0ff', model: 'dragon', sturdy: false, creature: true, glide: true, desc: '+50% run speed · hold Jump to glide · a wyrm of the Skybound Isles' },
});
const SPEC = { 1: { id: 'mosswolf', build: buildWolf, label: 'Ride the Moss Wolf', off: [-3.4, 6.5] }, 3: { id: 'skywyrm', build: buildDragon, label: 'Ride the Sky Wyrm', off: [3.4, 6.5] } };
export function levelCreature(g, L, w, P) {
  const s = g.s; if (!s || !L || !w || !P || !P.start || L.secret || L.n < 3 || !L.R) return; const sp = SPEC[L.R.id]; if (!sp) return;
  const spot = V3(P.start.x + sp.off[0], 0, P.start.z + sp.off[1]); spot.y = w.groundAt(spot.x, spot.z); const D = { spot, yaw: 0.6, was: false };
  const m = sp.build(w.root); D.m = m; D.show = (on = true) => { m.root.position.copyFrom(D.spot); m.root.position.y += 0.04; m.root.rotation.set(0, D.yaw, 0); m.root.setEnabled(on); }; D.show();
  const riding = () => Rewards.mounted() && Rewards.mountId === sp.id;
  w.updaters.push(dt => { const p = g.player; if (!p) return; const on = riding(); if (D.was && !on) { D.spot.set(p.pos.x + Math.cos(p.a.yaw) * 1.8, 0, p.pos.z - Math.sin(p.a.yaw) * 1.8); D.spot.y = w.groundAt(D.spot.x, D.spot.z); D.yaw = p.a.yaw; D.show(); } if (on && !D.was) m.root.setEnabled(false); D.was = on; });
  g.addInteract('creatureRide', () => D.spot, sp.label, () => { if (Rewards.summon(g, sp.id)) { const p = g.player; p.pos.x = D.spot.x; p.pos.z = D.spot.z; p.a.setYaw(D.yaw); m.root.setEnabled(false); UI.toast(`${MOUNTS[sp.id].ic} ${MOUNTS[sp.id].name}: interact again to get off.`, 3200); } }, { verb: 'Ride', r: 2.6, enabled: () => !riding() });
  g.addInteract('creatureOff', () => g.player.pos, `Get off the ${MOUNTS[sp.id].name}`, () => { Rewards.dismount(''); }, { verb: 'Dismount', r: 50, enabled: riding });
}
// ---------- Cosmic gravity zones ----------
export const ZONES = { low: { color: '#b06bff', jump: 1.6, fall: 0.55 }, heavy: { color: '#ffae3a', jump: 0.65, fall: 1.6 } };
export function levelGravity(g, L, w, P) {
  const s = g.s; if (!s || !L || !w || !P || !P.start || L.secret || !L.R || L.R.id !== 7 || L.n < 3) return; const lerp = (a, b, t) => V3(a.x + (b.x - a.x) * t, 0, a.z + (b.z - a.z) * t);
  const A = P.start, B2 = P.rest || P.hub || P.exit || A, C = P.hub || P.exit || B2; const zones = [];
  const defs = [[lerp(A, B2, 0.45), 'low', 7], [lerp(B2, C, 0.4), 'heavy', 6], [lerp(B2, C, 0.8), 'low', 8], [lerp(A, B2, 0.8), 'heavy', 5.5]];
  for (const [c, type, r] of defs) { c.y = w.groundAt(c.x, c.z); const Z = ZONES[type]; const d = B.MeshBuilder.CreateCylinder('gzone', { height: 0.08, diameter: r * 2, tessellation: 28 }, G.scene); d.material = glowMat('gz' + type, Z.color, 1.0, 0.35); d.position.set(c.x, c.y + 0.05, c.z); d.parent = w.root || null; d.isPickable = false;
    const col = B.MeshBuilder.CreateCylinder('gzcol', { height: 6, diameter: r * 2, tessellation: 20, cap: B.Mesh.NO_CAP }, G.scene); col.material = glowMat('gzc' + type, Z.color, 0.7, 0.12); col.position.set(c.x, c.y + 3, c.z); col.parent = w.root || null; col.isPickable = false; col.material.backFaceCulling = false;
    zones.push({ c, r, type, Z, d, col }); }
  let cur = null; w.zones = zones;
  w.updaters.push(dt => { const p = g.player; if (!p || g.cut) return; let z = null; for (const q of zones) if (Math.hypot(p.pos.x - q.c.x, p.pos.z - q.c.z) < q.r && p.pos.y - q.c.y < 7) { z = q; break; }
    if (z !== cur) { if (cur && !z) { p.jumpMul = p._gzPrev === undefined ? 1 : p._gzPrev; p._gzPrev = undefined; } if (z) { if (!cur) p._gzPrev = p.jumpMul; p.jumpMul = (p._gzPrev || 1) * z.Z.jump; UI.toast(z.type === 'low' ? '\u{1F300} Low gravity: jumps go high, you fall slowly' : '\u{1F4A0} Heavy gravity: jumps are short, you drop fast', 2200); Audio.sfx('warn'); } cur = z; }
    if (z && !p.onGround && !p.climbing && !p.dragonAir) p.vy += 19 * dt * (1 - z.Z.fall); });
}
