// TARGET PRACTICE RANGE (owner 2026-12-09 1:49 AM PT: "have small easy to defeat mobs on the map further out where he target practices").
// Added 2026-12-09 by Hark. East meadow, past Echo Rock and the agility course. Five bullseye boards on posts (static practice targets)
// and a mob pen where small, slow, weak gloomlings keep appearing (max 4 at once) while you are near, once the range is open
// (training quest "Target Practice", or any time after training). Boards and mobs count for the training quests (story.js / quests.js).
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
export function installRange(g, w) {
  const R = w.range; if (!R) return; const s = g.s;
  g.targets = g.targets.filter(t => !t.rangeBoard);
  for (const b of R.boards) g.targets.push({ rangeBoard: true, board: b, pos: b.pos, h: 1.0, r: 0.6, onHit: (dmg, o) => {
    if (o.lightning) b.bolt++; else b.hits++; b.spin = 0.5; b.face.material = R.hitM; FX.burst(b.pos.add(V3(0, 1, 0)), o.lightning ? '#cfe9ff' : '#ffd23f', 14); Audio.sfx('drum'); g.emit('rangeBoard', b); return 'ok'; } });
  let spawnT = 0;
  w.updaters.push(dt => {
    if (g.cut || (w.cave && w.cave.active) || g.catPlay) return;
    if (!(s.flags.rangeOpen || s.trainingDone)) return;
    const p = g.player.pos; if (Math.hypot(p.x - RANGE.c.x, p.z - RANGE.c.z) > 42) return;
    const alive = g.enemies.filter(e => e.rangeMob && e.alive).length; spawnT -= dt;
    if (alive < 4 && spawnT <= 0) { spawnT = alive === 0 ? 0.6 : 3.2; spawnMob(g, w); }
  });
}
export function spawnMob(g, w) {
  const P = RANGE.pen; const a = Math.random() * 6.283, r = Math.random() * 6; const x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r;
  const e = new Enemy('gloomling', V3(x, w.groundAt(x, z), z), { aggro: 6, leash: 9, hpMul: 0.45 }); // ~10 HP: two notes, or one bolt
  e.d = Object.assign({}, e.d, { speed: 1.25, dmg: 0.5, xp: 1 }); e.root.scaling.setAll(0.72); e.rangeMob = true; e.root.parent = null;
  g.enemies.push(e); FX.burst(e.pos.add(V3(0, 0.4, 0)), '#c9a6ff', 12); return e;
}
export function rangeBoardsHit(g, bolt = false) { const R = g.world && g.world.range; if (!R) return 0; return R.boards.filter(b => bolt ? b.bolt > 0 : b.hits > 0).length; }
