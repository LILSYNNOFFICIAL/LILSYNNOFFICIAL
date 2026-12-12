// TARGET PRACTICE RANGE (owner 2026-12-09 1:49 AM PT: "have small easy to defeat mobs on the map further out where he target practices").
// Added 2026-12-09 by Hark. East meadow, past Echo Rock and the agility course. Five bullseye boards on posts (static practice targets)
// and a mob pen where small, slow, weak gloomlings keep appearing (2 always, max 4 while you are near) from the start of training,
// plus 3 roaming the outer meadow (2026-12-11, see installRange). Boards and mobs count for the training quests (story.js / quests.js).
// GPU: boards = 2 meshes drawn as thin instances + 1 dynamic face per board; dressing merges into the meadow's static batch.
import { G, pbr, glowMat } from './gfx.js';
import { FX, Enemy } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { artTex } from './meadow-training.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const RANGE = { c: V3(46, 0, 60), line: V3(46, 0, 52), pen: V3(48, 0, 72), exitUp: V3(44, 0, 58) };
export const RANGE_CLEAR = [[34, 46, 60, 82]];
const BOARDS = [[-7, 2], [-3.5, 5], [0, 7], [3.5, 5], [7, 2]]; // offsets from RANGE.c

export function buildRange(w, H) {
  const s = G.scene; const root = new B.TransformNode('range', s); root.parent = w.root; const C = RANGE.c;
  const wood = pbr('houseWoodDark'); const straw = pbr('rangeStraw', { color: '#c9a24a', rough: 1 }); const rope = pbr('rangeRope', { color: '#a88a5a', rough: 0.95 });
  const box = (n, wd, h, d, m, x, y, z, ry = 0) => { const b = B.MeshBuilder.CreateBox(n, { width: wd, height: h, depth: d }, s); b.position.set(x, y, z); b.rotation.y = ry; b.material = m; b.parent = root; b.receiveShadows = true; return b; };
  const faceTex = artTex('rangeFaceTex', 128, (c, S) => { const cols = ['#f4efe6', '#d8283a', '#f4efe6', '#d8283a', '#ffd23f']; for (let i = 0; i < 5; i++) { c.fillStyle = cols[i]; c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 2 - i * 12, 0, 6.283); c.fill(); } c.strokeStyle = '#3a2a1a'; c.lineWidth = 3; c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 2, 0, 6.283); c.stroke(); });
  const faceM = pbr('rangeFace', { tex: faceTex, rough: 0.8 }); const hitM = pbr('rangeFaceHit', { tex: faceTex, rough: 0.8, emissive: '#ffd23f', ei: 0.6 });
  const boards = BOARDS.map(([dx, dz], i) => { const x = C.x + dx, z = C.z + dz, y = H(x, z);
    box('rangePost', 0.14, 1.5, 0.14, wood, x, y + 0.75, z); box('rangeBale', 1.1, 0.5, 0.6, straw, x, y + 0.25, z + 0.35);
    const face = B.MeshBuilder.CreateCylinder('rangeBoard' + i, { diameter: 1.0, height: 0.08, tessellation: 20 }, s); face.rotation.x = Math.PI / 2; face.position.set(x, y + 1.45, z - 0.05); face.material = faceM; face.parent = root; face.metadata = { dynamic: true };
    w.addCircle(x, z, 0.35); return { i, face, pos: V3(x, y + 0.45, z), hits: 0, bolt: 0, spin: 0 }; });
  // shooting line (a low rope between two stakes) + a sign
  const L = RANGE.line, ly = H(L.x, L.z); for (const sx of [-5, 5]) box('rangeStake', 0.12, 0.8, 0.12, wood, L.x + sx, ly + 0.4, L.z);
  const r = B.MeshBuilder.CreateCylinder('rangeLine', { height: 10, diameter: 0.05, tessellation: 5 }, s); r.rotation.z = Math.PI / 2; r.position.set(L.x, ly + 0.7, L.z); r.material = rope; r.parent = root;
  const sign = artTex('rangeSignTex', 256, (c, S) => { c.fillStyle = '#5a3a24'; c.fillRect(0, 0, S, S); c.fillStyle = '#ffd98a'; c.font = 'bold 44px serif'; c.textAlign = 'center'; c.fillText('TARGET', S / 2, S * 0.42); c.fillText('PRACTICE', S / 2, S * 0.66); });
  const sp = B.MeshBuilder.CreatePlane('rangeSign', { width: 1.6, height: 1.0 }, s); sp.position.set(L.x - 6.5, ly + 1.6, L.z - 0.06); sp.rotation.y = Math.PI; sp.material = pbr('rangeSignM', { tex: sign, rough: 0.9 }); sp.parent = root;
  box('rangeSignPost', 0.12, 1.4, 0.12, wood, L.x - 6.5, ly + 0.7, L.z + 0.02);
  // the mob pen: a ring of short fence posts
  const P = RANGE.pen; for (let k = 0; k < 14; k++) { const a = k / 14 * 6.283; if (Math.abs(Math.sin(a) + 1) < 0.25) continue; const x = P.x + Math.cos(a) * 8.5, z = P.z + Math.sin(a) * 8.5; box('penPost', 0.16, 0.9, 0.16, wood, x, H(x, z) + 0.45, z); }
  w.range = { boards, faceM, hitM };
  w.updaters.push(dt => { for (const b of boards) if (b.spin > 0) { b.spin -= dt; b.face.rotation.y += dt * 18; if (b.spin <= 0) b.face.rotation.y = 0; } });
  return root;
}

// runtime: practice targets + the mob spawner (called from story.setupMeadow)
// 2026-12-11 (owner 6:03 PM PT "WHERE ARE THE MOBS ON THE TRAINING LEVEL? I THOUGHT I SPECIFIED" + 6:04 PM PT "MAKE EM SHOW SOONER"):
// the pen used to fill only after training quest 9 set flags.rangeOpen, and only within 42 m, so nobody saw a mob before quest 9.
// Now, from quest 1: 3 small slow gloomlings roam the outer meadow between Echo Rock and the range (ROAM) and 2 sit in the pen
// (up to 4 while you are near). They are passive (no aggro, no hits) until the attack lesson ('strike', quest 7) starts, then
// weak (~10 HP, half speed, half-heart hits, short aggro). They never count for the meadow 'combat' lesson (it ignores rangeMob)
// and stand far from the controls / drum yard (> 30 m), so they never block or steal aim from a lesson. Same gloomling mesh as
// every other mob (no new meshes or textures); disposed with g.enemies on every teardown (levels-flow.js teardown).
export const ROAM = { c: V3(38, 0, 45), r: 7 };
export function installRange(g, w) {
  const R = w.range; if (!R) return; const s = g.s;
  g.targets = g.targets.filter(t => !t.rangeBoard);
  for (const b of R.boards) g.targets.push({ rangeBoard: true, board: b, pos: b.pos, h: 1.0, r: 0.6, onHit: (dmg, o) => {
    if (o.lightning) b.bolt++; else b.hits++; b.spin = 0.5; b.face.material = R.hitM; FX.burst(b.pos.add(V3(0, 1, 0)), o.lightning ? '#cfe9ff' : '#ffd23f', 14); Audio.sfx('drum'); g.emit('rangeBoard', b); return 'ok'; } });
  let spawnT = 0, roamT = 0, tauT = 0, roamFill = 3;   // the first 3 roamers appear at once
  const taught = () => { if (s.trainingDone || s.flags.rangeOpen) return true; const st = g.story; if (!st || !st.list) return false; const k = st.list.findIndex(x => x.id === 'strike'); return k >= 0 && st.idx >= k; };
  w.updaters.push(dt => {
    if (g.cut || (w.cave && w.cave.active) || g.catPlay) return;
    const mobs = g.enemies.filter(e => e.rangeMob && e.alive);
    // passive (harmless) until the attack lesson; re-checked twice a second
    tauT -= dt; if (tauT <= 0) { tauT = 0.5; const pas = !taught(); for (const e of mobs) e.passive = pas; }
    for (const e of mobs) wander(e, dt, w);
    // the pen: 2 always, up to 4 while you are within 42 m
    const p = g.player.pos; const near = Math.hypot(p.x - RANGE.c.x, p.z - RANGE.c.z) < 42;
    const pen = mobs.filter(e => !e.roamer).length; spawnT -= dt;
    if (pen < (near ? 4 : 2) && spawnT <= 0) { spawnT = pen === 0 ? 0.6 : 3.2; spawnMob(g, w); }
    // the roamers: 3 in the outer meadow; a fallen one comes back after ~15 s when you are not standing on its spot
    const roam = mobs.filter(e => e.roamer).length; roamT -= dt;
    if (roam < 3 && (roamFill > 0 || (roamT <= 0 && Math.hypot(p.x - ROAM.c.x, p.z - ROAM.c.z) > 16))) { if (roamFill > 0) roamFill--; roamT = 15; spawnMob(g, w, true); }
  });
}
// slow idle wander inside the mob's own zone (pen or outer meadow); Enemy.update moves it only while it chases
function wander(e, dt, w) {
  if (!(e.passive || e.state === 'idle') || e.stun > 0) return;
  const Z = e.roamer ? ROAM : { c: RANGE.pen, r: 6 };
  e._wt = (e._wt || 0) - dt;
  if (!e._wp || e._wt <= 0) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * Z.r; e._wp = { x: Z.c.x + Math.cos(a) * r, z: Z.c.z + Math.sin(a) * r }; e._wt = 2.5 + Math.random() * 4; }
  const dx = e._wp.x - e.pos.x, dz = e._wp.z - e.pos.z, L = Math.hypot(dx, dz); if (L < 0.3) return;
  const sp = 0.65 * dt; e.pos.x += dx / L * sp; e.pos.z += dz / L * sp; e.root.rotation.y = Math.atan2(dx, dz);
  if (e.passive && w) { w.collide(e.pos, e.d.r * 0.8, e.pos.y); e.pos.y = w.groundAt(e.pos.x, e.pos.z, e.pos.y + 0.5); }
}
export function spawnMob(g, w, roamer = false) {
  const Z = roamer ? ROAM : { c: RANGE.pen, r: 6 }; const a = Math.random() * 6.283, r = Math.random() * Z.r; const x = Z.c.x + Math.cos(a) * r, z = Z.c.z + Math.sin(a) * r;
  const e = new Enemy('gloomling', V3(x, w.groundAt(x, z), z), { aggro: roamer ? 4.5 : 6, leash: 9, hpMul: 0.45 }); // ~10 HP: two notes, or one bolt
  e.d = Object.assign({}, e.d, { speed: 1.1, dmg: 0.5, xp: 1 }); e.root.scaling.setAll(0.9); e.rangeMob = true;
  e._glow = B.Color3.FromHexString('#8a4dff').scale(0.45); e.mat.emissiveColor = e._glow.clone();
  e.roamer = roamer; e.root.parent = null;   // a soft violet glow (above) so the little ones read from across the meadow (own material already, no new texture)
  if (roamer) e.home = V3(ROAM.c.x, e.pos.y, ROAM.c.z); else e.home = V3(RANGE.pen.x, e.pos.y, RANGE.pen.z);
  g.enemies.push(e); FX.burst(e.pos.add(V3(0, 0.4, 0)), '#c9a6ff', 12); return e;
}
export function rangeBoardsHit(g, bolt = false) { const R = g.world && g.world.range; if (!R) return 0; return R.boards.filter(b => bolt ? b.bolt > 0 : b.hits > 0).length; }
