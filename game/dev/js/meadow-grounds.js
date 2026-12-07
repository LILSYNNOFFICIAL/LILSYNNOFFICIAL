// Level 0 training grounds (TRAINING_AUDIT A "Multiple training areas": combat ring + agility), added 2026-12-06 by Hark.
// Art and optional movement only: no new lessons, no new story, no new rewards. The combat yard keeps every lesson
// position (drums, bells, merchant, health crate, wand chest) and its post colliders; this dresses it as a real ring.
// The agility course east of the vine wall is optional free play (hurdles, balance beam, rising stumps, lookout deck).
// Static parts use a few shared materials so world.mergeStatic folds them into a handful of draw calls.
import { G, Tex, pbr, glowMat, addShadowCaster } from './gfx.js';
import { artTex, rng, rockBlock, groundPatch, litterMat, grassMat, tuft } from './meadow-training.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const RING = { x: 0, z: 54, rx: 12, rz: 10 };
export const AGILITY = { x0: 25.5, z0: 11.5, x1: 40, z1: 28 };
// keep random trees, grass, rocks and leaves off the sand floor and the agility course
export const groundsClear = (x, z) => (((x - RING.x) / (RING.rx + 0.6)) ** 2 + ((z - RING.z) / (RING.rz + 0.6)) ** 2 < 1) || (x > AGILITY.x0 && x < AGILITY.x1 && z > AGILITY.z0 && z < AGILITY.z1);

// the yard's post ring (same angles + skips as meadow.js buildYard, which owns the colliders), plus a west gate toward the wand chest
export function ringPostAngles() { const out = [];
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; if (Math.abs(Math.sin(a)) > 0.92 && Math.cos(a) > -0.2 && Math.sin(a) < 0) continue; if (Math.abs(a - Math.PI * 1.5) < 0.3 || Math.abs(a - Math.PI * 0.5) < 0.3) continue;
    if (Math.abs(a - Math.PI) < 0.3) continue; // west gate (2026-12-06): the Star Wand chest (-13, 57) sits just outside the ring
    out.push({ i, a, x: RING.x + Math.cos(a) * RING.rx, z: RING.z + Math.sin(a) * RING.rz }); }
  return out; }

export function buildCombatRing(w, H, P) {
  const s = G.scene; const root = new B.TransformNode('combatRing', s); root.parent = w.root; const R = rng(5406);
  const wood = pbr('houseWoodDark'), bark = pbr('barkMat');
  const iron = pbr('trainIron', { color: '#34302d', metal: 0.75, rough: 0.5 });
  const rope = pbr('ringRope', { color: '#b89b6a', rough: 0.95 });
  const straw = pbr('ringStraw', { color: '#d8b25a', rough: 1 });
  const own = (m, x, y, z, mat) => { m.position.set(x, y, z); m.material = mat; m.parent = root; m.receiveShadows = true; return m; };
  const box = (n, wd, h, d, m, x, y, z) => own(B.MeshBuilder.CreateBox(n, { width: wd, height: h, depth: d }, s), x, y, z, m);
  const cyl = (n, h, d, m, x, y, z, t = 10) => own(B.MeshBuilder.CreateCylinder(n, { height: h, diameter: d, tessellation: t }, s), x, y, z, m);

  // ---- raked sand floor: own texture, soft noisy edge (alpha test), sits just above the flattened yard ----
  const sandTex = artTex('ringSandTex', 512, (c, S) => { c.clearRect(0, 0, S, S); const Q = rng(77);
    const img = c.createImageData(S, S); const d = img.data;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const u = x / S * 2 - 1, v = y / S * 2 - 1; const r = Math.hypot(u, v); const k = (y * S + x) * 4;
      const n = Q(); const edge = r + (Q() - 0.5) * 0.06 + Math.sin(Math.atan2(v, u) * 9) * 0.012; if (edge > 0.97) { d[k + 3] = 0; continue; }
      const rake = 0.5 + 0.5 * Math.sin(r * 120); const base = 0.84 - Math.max(0, r - 0.78) * 0.9 + (n - 0.5) * 0.12 - rake * 0.05;
      d[k] = 196 * base; d[k + 1] = 166 * base; d[k + 2] = 120 * base; d[k + 3] = edge > 0.9 ? (Q() < (0.97 - edge) / 0.07 ? 255 : 0) : 255; }
    c.putImageData(img, 0, 0);
    // scuffs and footprints where the lessons happen
    for (let i = 0; i < 60; i++) { const x = S * (0.25 + Q() * 0.5), y = S * (0.25 + Q() * 0.5); c.fillStyle = `rgba(90,66,40,${0.05 + Q() * 0.07})`; c.beginPath(); c.ellipse(x, y, 4 + Q() * 9, 3 + Q() * 5, Q() * 3, 0, Math.PI * 2); c.fill(); } }, true);
  const sand = pbr('ringSand', { tex: sandTex, rough: 0.97 }); sand.useAlphaFromAlbedoTexture = true; sand.transparencyMode = B.PBRMaterial.PBRMATERIAL_ALPHATEST; sand.alphaCutOff = 0.5;
  { const g = B.MeshBuilder.CreateGround('ringSand', { width: RING.rx * 2 + 1.4, height: RING.rz * 2 + 1.4, subdivisions: 20 }, s); const p = g.getVerticesData('position');
    for (let j = 0; j < p.length; j += 3) { const wx = RING.x + p[j], wz = RING.z + p[j + 2]; p[j] = wx; p[j + 1] = H(wx, wz) + 0.035; p[j + 2] = wz; }
    g.setVerticesData('position', p); g.createNormals(false); g.material = sand; g.isPickable = false; g.receiveShadows = true; g.parent = root; }

  // ---- posts: sturdier capped log posts over the yard's thin posts (same spots), rope rails between neighbours ----
  const posts = ringPostAngles();
  for (const p of posts) { const y = H(p.x, p.z); cyl('ringPost', 1.35, 0.3, bark, p.x, y + 0.62, p.z, 9); cyl('ringCap', 0.1, 0.36, iron, p.x, y + 1.33, p.z, 9); }
  const bellPosts = P.bells.map(b => [b.x, b.z]);
  const segs = [];
  for (let k = 0; k < posts.length; k++) { const a = posts[k], b = posts[(k + 1) % posts.length]; if (b.i !== (a.i + 1) % 22) continue; // gate gaps stay open
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2; if (bellPosts.some(([x, z]) => Math.hypot(x - mx, z - mz) < 2.2)) continue; segs.push([a, b]); }
  const ropes = [];
  for (const [a, b] of segs) { const ya = H(a.x, a.z), yb = H(b.x, b.z);
    for (const hgt of [0.55, 1.02]) { const pts = []; for (let t = 0; t <= 1.0001; t += 0.25) pts.push(V3(a.x + (b.x - a.x) * t, ya + (yb - ya) * t + hgt - Math.sin(t * Math.PI) * 0.09, a.z + (b.z - a.z) * t));
      ropes.push(B.MeshBuilder.CreateTube('ringRope', { path: pts, radius: 0.035, tessellation: 5 }, s)); }
    // rope collider: jumpable (feet must clear ~0.95 m), walk-through only at the gates
    const L = Math.hypot(b.x - a.x, b.z - a.z); w.addBox((a.x + b.x) / 2, (a.z + b.z) / 2, L / 2, 0.08, Math.atan2(b.z - a.z, b.x - a.x), Math.max(ya, yb) + 1.05, false); }
  if (ropes.length) { const rm = B.Mesh.MergeMeshes(ropes, true); rm.name = 'ringRopes'; rm.material = rope; rm.parent = root; rm.isPickable = false; }

  // ---- south gate: timber arch with a hanging emblem board (music note + heart, no text) and two braziers ----
  const gz = RING.z - RING.rz + 0.15, gy = H(0, gz);
  for (const sx of [-1, 1]) { cyl('gatePost', 3.6, 0.36, bark, sx * 2.5, gy + 1.8, gz, 10); cyl('gatePostFoot', 0.3, 0.5, iron, sx * 2.5, gy + 0.15, gz, 10); w.addCircle(sx * 2.5, gz, 0.25); }
  box('gateBeam', 6.0, 0.32, 0.36, wood, 0, gy + 3.5, gz); box('gateBeam2', 5.4, 0.18, 0.24, wood, 0, gy + 3.05, gz);
  const emblem = artTex('ringEmblemTex', 256, (c, S) => { c.fillStyle = '#2a1436'; c.fillRect(0, 0, S, S); c.strokeStyle = '#c99a4a'; c.lineWidth = 10; c.strokeRect(8, 8, S - 16, S - 16);
    c.fillStyle = '#ff6fc8'; c.font = 'bold 150px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♪', S * 0.42, S * 0.52);
    c.fillStyle = '#ffd76a'; c.font = '80px serif'; c.fillText('♥', S * 0.68, S * 0.66); });
  const embMat = pbr('ringEmblem', { tex: emblem, rough: 0.8 });
  const board = box('gateBoard', 1.3, 0.85, 0.08, embMat, 0, gy + 2.45, gz - 0.02);
  for (const sx of [-0.45, 0.45]) box('gateChain', 0.03, 0.18, 0.03, iron, sx, gy + 2.95, gz);
  board.receiveShadows = false;
  const flame = glowMat('ringFlame', '#ff9a3a', 2.0);
  const flames = [];
  for (const sx of [-1, 1]) { const bx = sx * 3.9, by = H(bx, gz - 0.6), bz = gz - 0.6;
    for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; const leg = box('brazierLeg', 0.05, 1.1, 0.05, iron, bx + Math.cos(a) * 0.22, by + 0.5, bz + Math.sin(a) * 0.22); leg.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25); }
    own(B.MeshBuilder.CreateCylinder('brazierBowl', { height: 0.28, diameterTop: 0.62, diameterBottom: 0.3, tessellation: 12 }, s), bx, by + 1.08, bz, iron);
    for (let k = 0; k < 3; k++) { const f = B.MeshBuilder.CreateCylinder('flame', { height: 0.45 - k * 0.08, diameterTop: 0, diameterBottom: 0.3 - k * 0.05, tessellation: 6 }, s); f.position.set(bx + (k - 1) * 0.1, by + 1.4 - k * 0.03, bz + (k === 1 ? 0.08 : -0.04)); f.material = flame; f.parent = root; f.isPickable = false; flames.push(f); }
    w.addCircle(bx, bz, 0.35); }
  if (flames.length) { const fm = B.Mesh.MergeMeshes(flames, true); fm.name = 'ringFlames'; fm.material = flame; fm.parent = root; fm.isPickable = false; fm.metadata = { dynamic: true };
    const fy = fm.position.y; w.updaters.push((dt, t) => { const tt = (t ?? performance.now() / 1000); fm.scaling.y = 1 + Math.sin(tt * 11) * 0.06 + Math.sin(tt * 17.3) * 0.04; fm.position.y = fy; }); }

  // ---- banners: four tall poles outside the ropes, deep plum cloth with the emblem, gold trim ----
  const bannerTex = artTex('ringBannerTex', 256, (c, S) => { const g = c.createLinearGradient(0, 0, 0, S); g.addColorStop(0, '#4a1f5e'); g.addColorStop(1, '#2a1038'); c.fillStyle = g; c.fillRect(0, 0, S, S);
    c.fillStyle = '#c99a4a'; c.fillRect(0, 0, S, 10); c.fillRect(0, 0, 10, S); c.fillRect(S - 10, 0, 10, S);
    c.fillStyle = '#ff6fc8'; c.font = 'bold 120px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♪', S / 2, S * 0.42);
    c.fillStyle = '#c99a4a'; c.beginPath(); c.moveTo(0, S); c.lineTo(S / 2, S * 0.82); c.lineTo(S, S); c.fill(); }); // V-cut tail (drawn as gold, cut by the mesh shape below)
  const bannerMat = pbr('ringBanner', { tex: bannerTex, rough: 0.85, backface: false });
  for (const [bx, bz] of [[13.4, 55.5], [-13.6, 51], [9.6, 65.2], [-9.6, 65.2]]) { const by = H(bx, bz);
    cyl('bannerPole', 4.6, 0.14, wood, bx, by + 2.3, bz, 8); cyl('bannerFinial', 0.18, 0.2, iron, bx, by + 4.66, bz, 8);
    box('bannerBar', 0.06, 0.06, 1.1, wood, bx, by + 4.35, bz);
    const ban = B.MeshBuilder.CreatePlane('banner', { width: 1.0, height: 1.9, sideOrientation: B.Mesh.DOUBLESIDE }, s); own(ban, bx + 0.04, by + 3.38, bz, bannerMat);
    ban.rotation.y = Math.atan2(RING.x - bx, RING.z - bz) + Math.PI / 2; // faces across the ring
    w.addCircle(bx, bz, 0.15); }

  // ---- inside: two straw sparring dummies (decor only, not lesson targets), a weapon rack with practice staffs ----
  for (const [dx, dz, ry] of [[-8.4, 58.2, 0.5], [7.6, 55.6, -0.7]]) { const y = H(dx, dz);
    cyl('dummyStake', 1.9, 0.12, wood, dx, y + 0.95, dz, 8);
    own(B.MeshBuilder.CreateCylinder('dummyBody', { height: 0.95, diameterTop: 0.5, diameterBottom: 0.42, tessellation: 10 }, s), dx, y + 1.25, dz, straw);
    own(B.MeshBuilder.CreateSphere('dummyHead', { diameter: 0.42, segments: 6 }, s), dx, y + 1.95, dz, straw);
    const arm = box('dummyArm', 1.25, 0.12, 0.12, wood, dx, y + 1.5, dz); arm.rotation.y = ry;
    for (const hy of [0.95, 1.55]) own(B.MeshBuilder.CreateTorus('dummyTie', { diameter: 0.5, thickness: 0.04, tessellation: 12 }, s), dx, y + hy, dz, rope);
    w.addCircle(dx, dz, 0.35); }
  { const rx = -7.2, rz = 46.6, ry = H(rx, rz), rot = -0.6; const rack = new B.TransformNode('weaponRack', s); rack.parent = root; rack.position.set(rx, ry, rz); rack.rotation.y = rot;
    const part = (m, x, y, z, mat) => { m.position.set(x, y, z); m.material = mat; m.parent = rack; m.receiveShadows = true; return m; };
    for (const sx of [-0.9, 0.9]) part(B.MeshBuilder.CreateBox('rackLeg', { width: 0.12, height: 1.3, depth: 0.12 }, s), sx, 0.65, 0, wood);
    for (const hy of [0.35, 1.15]) part(B.MeshBuilder.CreateBox('rackBar', { width: 2.0, height: 0.1, depth: 0.14 }, s), 0, hy, 0, wood);
    for (let k = 0; k < 5; k++) { const st = part(B.MeshBuilder.CreateCylinder('staff', { height: 1.7, diameter: 0.06, tessellation: 6 }, s), -0.7 + k * 0.35, 0.95, 0.1, k % 2 ? bark : wood); st.rotation.x = -0.18; }
    w.addBox(rx, rz, 1.0, 0.2, -rot, null); }

  // ---- outside: log benches by the south gate, hay bales, a water barrel ----
  for (const [bx, bz, r] of [[-5.6, 42.6, 0.25], [5.6, 42.6, -0.25]]) { const y = H(bx, bz);
    const seat = cyl('benchLog', 2.4, 0.44, bark, bx, y + 0.42, bz, 10); seat.rotation.z = Math.PI / 2; seat.rotation.y = r;
    for (const o of [-0.8, 0.8]) cyl('benchFoot', 0.3, 0.34, wood, bx + Math.cos(r) * o, y + 0.15, bz - Math.sin(r) * o, 8);
    w.addBox(bx, bz, 1.2, 0.25, -r, y + 0.62, true); }
  for (const [hx, hz, ry, up] of [[-10.6, 45.6, 0.3, 0], [-11.4, 46.9, 1.2, 0], [-11.0, 46.2, 0.7, 1], [10.8, 60.4, -0.4, 0]]) { const y = H(hx, hz);
    const hb = own(B.MeshBuilder.CreateBox('hayBale', { width: 1.0, height: 0.5, depth: 0.6 }, s), hx, y + 0.25 + up * 0.5, hz, straw); hb.rotation.y = ry;
    for (const o of [-0.25, 0.25]) { const t = own(B.MeshBuilder.CreateBox('hayTie', { width: 0.03, height: 0.52, depth: 0.62 }, s), hx + Math.cos(ry) * o, y + 0.25 + up * 0.5, hz - Math.sin(ry) * o, rope); t.rotation.y = ry; }
    if (!up) w.addCircle(hx, hz, 0.5, y + 0.5 + (up ? 0.5 : 0)); }
  w.addCircle(-11.0, 46.2, 0.45, H(-11.0, 46.2) + 1.0); // the stacked bale is standable
  { const bx = 9.4, bz = 46.2, y = H(bx, bz); cyl('barrel', 0.95, 0.7, wood, bx, y + 0.47, bz, 12); for (const hy of [0.2, 0.75]) cyl('barrelHoop', 0.05, 0.72, iron, bx, y + hy, bz, 12); w.addCircle(bx, bz, 0.4); }
  // leaf litter blown against the ropes (outside the sand)
  const litter = litterMat(); for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + 0.3; if (Math.abs(a - Math.PI * 1.5) < 0.4) continue; const lx = RING.x + Math.cos(a) * (RING.rx + 1.1), lz = RING.z + Math.sin(a) * (RING.rz + 1.1); groundPatch('ringLitter', lx, lz, 2.6 + R() * 1.2, H, litter, 0.04, R() * 3).parent = root; }
  for (const m of root.getChildMeshes(false)) if (m.name !== 'ringSand') addShadowCaster(m, false);
  return root;
}

export function buildAgility(w, H) {
  const s = G.scene; const root = new B.TransformNode('agility', s); root.parent = w.root; const R = rng(2612);
  const wood = pbr('houseWoodDark'), bark = pbr('barkMat'), deck = pbr('houseWood');
  const iron = pbr('trainIron', { color: '#34302d', metal: 0.75, rough: 0.5 });
  const rope = pbr('ringRope', { color: '#b89b6a', rough: 0.95 });
  const flagMat = pbr('agilityFlag', { color: '#ff5fb8', rough: 0.85, backface: false });
  const rock = pbr('trainRock');
  const litter = litterMat(), grass = grassMat();
  const own = (m, x, y, z, mat) => { m.position.set(x, y, z); m.material = mat; m.parent = root; m.receiveShadows = true; return m; };
  const box = (n, wd, h, d, m, x, y, z) => own(B.MeshBuilder.CreateBox(n, { width: wd, height: h, depth: d }, s), x, y, z, m);
  const cyl = (n, h, d, m, x, y, z, t = 10) => own(B.MeshBuilder.CreateCylinder(n, { height: h, diameter: d, tessellation: t }, s), x, y, z, m);
  const course = {};

  // packed-earth floor so the course reads as a training ground, not bare terrain
  const dirt = pbr('agilityDirt', { tex: artTex('agilityDirtTex', 256, (c, S) => { c.clearRect(0, 0, S, S); const Q = rng(12); const g = c.createRadialGradient(S / 2, S / 2, S * 0.1, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(132,100,70,1)'); g.addColorStop(0.75, 'rgba(126,96,66,0.95)'); g.addColorStop(1, 'rgba(126,96,66,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 700; i++) { c.fillStyle = `rgba(${Q() < 0.5 ? '70,52,36' : '170,140,104'},${0.12 + Q() * 0.15})`; const r = 1 + Q() * 2.5; c.beginPath(); c.arc(Q() * S, Q() * S, r, 0, Math.PI * 2); c.fill(); } }, true), rough: 0.97 });
  dirt.useAlphaFromAlbedoTexture = true; dirt.transparencyMode = B.PBRMaterial.PBRMATERIAL_ALPHATEST; dirt.alphaCutOff = 0.3;
  for (const [x, z, sz, r] of [[28, 16.5, 7.5, 0.2], [28.2, 23.2, 6, 1.1], [33, 22.5, 7, 2.2], [36, 18.6, 5.5, 0.7]]) groundPatch('agilityFloor', x, z, sz, H, dirt, 0.03, r).parent = root;

  // ---- 1. start posts + pictogram board (hurdle, beam, steps: no words) ----
  const signTex = artTex('agilitySignTex', 256, (c, S) => { c.fillStyle = '#6a4e3a'; c.fillRect(0, 0, S, S); c.strokeStyle = '#3a2a1e'; c.lineWidth = 3; for (let y = 32; y < S; y += 42) { c.beginPath(); c.moveTo(0, y); c.lineTo(S, y); c.stroke(); }
    c.strokeStyle = '#f4e6c8'; c.fillStyle = '#f4e6c8'; c.lineWidth = 9; c.lineCap = 'round';
    c.beginPath(); c.moveTo(30, 200); c.lineTo(30, 150); c.moveTo(80, 200); c.lineTo(80, 150); c.moveTo(22, 155); c.lineTo(88, 155); c.stroke(); // hurdle
    c.beginPath(); c.moveTo(105, 175); c.lineTo(160, 175); c.stroke(); // beam
    for (let k = 0; k < 3; k++) c.fillRect(180 + k * 22, 200 - (k + 1) * 22, 16, (k + 1) * 22); // steps
    c.beginPath(); c.moveTo(40, 80); c.lineTo(200, 80); c.lineTo(180, 60); c.moveTo(200, 80); c.lineTo(180, 100); c.stroke(); }); // arrow
  const signMat = pbr('agilitySign', { tex: signTex, rough: 0.85 });
  { const sx = 26.4, sz = 12.6, y = H(sx, sz); cyl('signPost', 1.9, 0.14, wood, sx, y + 0.95, sz, 8); const b = box('signBoard', 1.1, 1.1, 0.07, signMat, sx, y + 1.55, sz - 0.08); b.rotation.y = 0.35; w.addCircle(sx, sz, 0.15); }
  for (const fx of [26.6, 29.4]) { const y = H(fx, 13.2); cyl('flagPole', 2.4, 0.08, wood, fx, y + 1.2, 13.2, 6); const f = B.MeshBuilder.CreatePlane('flag', { width: 0.6, height: 0.4, sideOrientation: B.Mesh.DOUBLESIDE }, s); own(f, fx + 0.3, y + 2.15, 13.2, flagMat); f.rotation.y = 0.1; }

  // ---- 2. three log hurdles (jump them: feet must clear ~0.6 m) ----
  course.hurdles = [];
  for (const [k, hz] of [[0, 14.6], [1, 16.6], [2, 18.6]]) { const hx = 28, y = Math.max(H(hx - 1, hz), H(hx + 1, hz)), top = 0.5 + k * 0.08;
    for (const sx of [-1.15, 1.15]) cyl('hurdlePost', top + 0.25, 0.16, wood, hx + sx, y + (top + 0.25) / 2, hz, 8);
    const bar = cyl('hurdleBar', 2.3, 0.18, bark, hx, y + top, hz, 8); bar.rotation.z = Math.PI / 2;
    w.addBox(hx, hz, 1.15, 0.1, 0, y + top + 0.1, false); course.hurdles.push({ x: hx, z: hz, top: y + top + 0.1 }); }

  // ---- 3. balance beam: a narrow log on trestles, 0.45 m above the ground at each end (one step up), 5 m long along z; follows the slope ----
  { const bx = 28, z0 = 20.4, z1 = 25.4; const y0 = H(bx, z0) + 0.45, y1 = H(bx, z1) + 0.45; const topAt = z => y0 + (y1 - y0) * (z - z0) / (z1 - z0);
    own(B.MeshBuilder.CreateTube('beamLog', { path: [V3(bx, y0 - 0.14, z0 - 0.1), V3(bx, y1 - 0.14, z1 + 0.1)], radius: 0.15, tessellation: 10, cap: B.Mesh.CAP_ALL }, s), 0, 0, 0, bark);
    for (const tz of [z0 + 0.3, (z0 + z1) / 2, z1 - 0.3]) { const ty = H(bx, tz), top = topAt(tz); for (const sx of [-1, 1]) { const leg = box('beamLeg', 0.08, top - ty + 0.05, 0.08, wood, bx + sx * 0.2, ty + (top - ty) / 2 - 0.12, tz); leg.rotation.z = sx * 0.3; } }
    w.groundOverrides.push((x, z) => (Math.abs(x - bx) < 0.24 && z >= z0 && z <= z1) ? topAt(z) : null);
    course.beam = { x: bx, z0, z1, top: Math.max(y0, y1), topAt }; }

  // ---- 4. rising stumps toward the lookout (each one jump higher than the last) ----
  course.stumps = [];
  // spaced for one running jump each (~3 m; a standing-start jump at run speed carries ~3.4 m), tops 1.2 m wide, each 0.3 m higher
  let prev = null;
  for (const [x, z] of [[29.6, 26.6], [32.5, 25.6], [35.0, 23.8], [36.9, 21.4]]) { const y = H(x, z); const top = prev == null ? y + 0.45 : Math.max(prev + 0.3, y + 0.4); prev = top; const h = top - y;
    cyl('stump', h + 0.3, 1.2, bark, x, y + (h + 0.3) / 2 - 0.3, z, 12);
    own(B.MeshBuilder.CreateCylinder('stumpTop', { height: 0.04, diameter: 1.15, tessellation: 12 }, s), x, top + 0.005, z, deck);
    w.addCircle(x, z, 0.62, top); course.stumps.push({ x, z, top }); }

  // ---- 5. lookout deck at the end (one more step up from the last stump), railings on the far sides; jump down anywhere ----
  { const dx = 37.6, dz = 18.0; const y = Math.min(H(dx - 1.2, dz - 1.2), H(dx + 1.2, dz + 1.2), H(dx, dz)); const top = course.stumps[course.stumps.length - 1].top + 0.35;
    box('deckFloor', 2.6, 0.16, 2.6, deck, dx, top - 0.08, dz);
    for (const [ox, oz] of [[-1.15, -1.15], [1.15, -1.15], [-1.15, 1.15], [1.15, 1.15]]) { const py = H(dx + ox, dz + oz); box('deckPost', 0.16, top - py + 1.0, 0.16, wood, dx + ox, py + (top - py + 1.0) / 2, dz + oz); }
    box('deckRailE', 0.08, 0.08, 2.4, wood, dx + 1.15, top + 0.9, dz); box('deckRailS', 2.4, 0.08, 0.08, wood, dx, top + 0.9, dz - 1.15);
    box('deckRailE2', 0.06, 0.06, 2.4, wood, dx + 1.15, top + 0.45, dz); box('deckRailS2', 2.4, 0.06, 0.06, wood, dx, top + 0.45, dz - 1.15);
    for (const k of [-1, 1]) { const br = box('deckBrace', 0.08, 1.9, 0.08, wood, dx + k * 0.6, top - 1.0, dz - 1.15); br.rotation.z = k * 0.55; }
    w.addBox(dx, dz, 1.3, 1.3, 0, top, true); w.addBox(dx + 1.2, dz, 0.06, 1.3, 0, top + 1.0, false); w.addBox(dx, dz - 1.2, 1.3, 0.06, 0, top + 1.0, false);
    cyl('deckFlagPole', 1.6, 0.07, wood, dx + 1.1, top + 0.8, dz + 1.1, 6); const f = B.MeshBuilder.CreatePlane('deckFlag', { width: 0.7, height: 0.45, sideOrientation: B.Mesh.DOUBLESIDE }, s); own(f, dx + 1.45, top + 1.4, dz + 1.1, flagMat);
    // a rope ladder on the west face (decor; you climb by the stumps or jump to the deck from the last one)
    for (const sx of [-0.25, 0.25]) box('ladderRope', 0.03, top - y, 0.03, rope, dx - 1.32, y + (top - y) / 2, dz + sx);
    for (let r = 0.35; r < top - y - 0.1; r += 0.38) box('ladderRung', 0.06, 0.05, 0.55, wood, dx - 1.32, y + r, dz);
    course.deck = { x: dx, z: dz, top }; }
  // ladder steps work too (each rung a step up while pushing into the deck's west face) - not implemented: decor only, PROPOSED

  // ---- dressing: boulders at the edges, grass tufts, leaves ----
  for (const [x, z, a, b, c] of [[25.6, 20.5, 1.1, 0.7, 0.9], [30.6, 13.0, 0.9, 0.55, 0.8], [39.2, 24.6, 1.4, 0.9, 1.1], [31.0, 19.5, 0.7, 0.45, 0.6]]) { own(rockBlock('agilityBoulder', a, b, c, { seed: (x * 7 + z) | 0, round: 0.45, noise: 0.12, sub: 1 }), x, H(x, z) + b * 0.35, z, rock); w.addCircle(x, z, Math.min(a, c) * 0.45); }
  for (let i = 0; i < 18; i++) { const x = AGILITY.x0 + 0.5 + R() * (AGILITY.x1 - AGILITY.x0 - 1), z = AGILITY.z0 + 0.5 + R() * (AGILITY.z1 - AGILITY.z0 - 1); if (Math.abs(x - 28) < 1.6 && z < 26) continue; const sz = 0.45 + R() * 0.3; const t = tuft(0, 0, 0, sz, grass, i + 70); t.position.set(x, H(x, z) + sz * 0.38, z); t.parent = root; }
  for (const [x, z, sz, r] of [[25.8, 24.8, 3.5, 0.4], [34.2, 14.8, 4, 1.9], [37.8, 25.4, 3, 2.6]]) groundPatch('agilityLitter', x, z, sz, H, litter, 0.04, r).parent = root;
  for (const m of root.getChildMeshes(false)) if (!/agilityFloor|agilityLitter|tuft/.test(m.name)) addShadowCaster(m, false);
  w.agility = course;
  return root;
}
