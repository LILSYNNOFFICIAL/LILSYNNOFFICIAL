// Level 0 outside property (CREATIVE_DIRECTION 11.3, DECISIONS #19 autumn home), added 2026-12-05 by Hark:
// patio + pool beside the house, koi pond with a weeping willow, Japanese maples, wandering ducks, and the
// hidden Autumn + Logan carving (subtle easter egg on the willow trunk, facing away from every path).
import { G, Tex, pbr, glowMat, addShadowCaster } from './gfx.js';
import { artTex, rng } from './meadow-training.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const PROP = {
  patio: V3(16, 0, -22), pool: V3(17.5, 0, -22), koi: V3(-25, 0, -15), willow: V3(-29.5, 0, -18.5),
  maples: [[-10, -32], [10, -33], [22, -12], [-22, -6], [12, -4], [-6, 2]],
};
// rectangles kept free of grass/flowers (x0, z0, x1, z1)
export const PROP_CLEAR = [[11, -29, 23, -15], [-32, -21, -19, -9]];
export const propClear = (x, z) => PROP_CLEAR.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);

export function buildProperty(w, H) {
  const s = G.scene; const root = new B.TransformNode('property', s); root.parent = w.root;
  const stone = pbr('patioStone', { tex: Tex.stone(s), uv: 3, rough: 0.85, color: '#d8cbbb' });
  const water = pbr('poolWater', { color: '#0a4a55', metal: 0.1, rough: 0.06, alpha: 0.8, env: 0.7, unique: true }); // art pass: deeper teal, see-through water.backFaceCulling = false; // seen from below while diving
  const koiWater = pbr('koiWater', { color: '#2f6b5a', metal: 0.1, rough: 0.04, alpha: 0.85, env: 1.2, unique: true });
  const box = (n, wd, h, d, m, x, y, z, p = root) => { const b = B.MeshBuilder.CreateBox(n, { width: wd, height: h, depth: d }, s); b.position.set(x, y, z); b.material = m; b.parent = p; b.receiveShadows = true; return b; };

  // ---- patio + pool (east of the house) ----
  const py = H(PROP.patio.x, PROP.patio.z);
  box('patio', 12, 0.12, 14, stone, PROP.patio.x, py + 0.06, PROP.patio.z);
  const P0 = PROP.pool, pw = 4.2, pd = 8.4, rimH = 0.42;
  for (const [x, z, wd, d] of [[P0.x, P0.z - pd / 2, pw + 0.6, 0.3], [P0.x, P0.z + pd / 2, pw + 0.6, 0.3], [P0.x - pw / 2, P0.z, 0.3, pd], [P0.x + pw / 2, P0.z, 0.3, pd]]) {
    addShadowCaster(box('poolRim', wd, rimH, d, stone, x, py + rimH / 2, z)); }
  const pool = B.MeshBuilder.CreateGround('pool', { width: pw - 0.3, height: pd - 0.3 }, s); pool.position.set(P0.x, py + rimH - 0.08, P0.z); pool.material = water; pool.parent = root; pool.isPickable = false; pool.metadata = { dynamic: true };
  // ---- deep basin: swim + dive (lesson 12; owner brief 2026-12-05). Tiled walls and floor, Moon Pearl on the bottom ----
  // 2026-12-09 owner: "the pool needs to be deeper": 2.6 m -> 6.5 m, with the hidden passage to the Underground (cave.js) in the floor
  const SURF = py + rimH - 0.08, DEPTH = 6.5, FLOOR = SURF - DEPTH, iw = pw - 0.3, id = pd - 0.3;
  // glazed tile: own canvas grid (8x8 tiles per 2 m), UVs projected from world position so floor + walls share one material
  const tileTex = artTex('poolTileTex', 256, (c, S) => { const Q = rng(17); const n = 8, t = S / n; c.fillStyle = '#6f979b'; c.fillRect(0, 0, S, S);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const v = Q(); const col = v < 0.12 ? [32, 120, 150] : v < 0.2 ? [70, 170, 190] : [44, 142, 170]; const k = 0.9 + Q() * 0.2;
      c.fillStyle = `rgb(${col[0] * k | 0},${col[1] * k | 0},${col[2] * k | 0})`; c.fillRect(i * t + 1.5, j * t + 1.5, t - 3, t - 3);
      c.fillStyle = 'rgba(255,255,255,.12)'; c.fillRect(i * t + 2, j * t + 2, t - 4, 3); } });
  const tile = pbr('poolTileArt', { tex: tileTex, rough: 0.45, env: 0.6 });
  const worldUV = (m) => { m.computeWorldMatrix(true); const P = m.getVerticesData('position'), N = m.getVerticesData('normal'), uv = []; const o = m.position;
    for (let i = 0; i < P.length; i += 3) { const x = P[i] + o.x, y = P[i + 1] + o.y, z = P[i + 2] + o.z, ax = Math.abs(N[i]), ay = Math.abs(N[i + 1]);
      if (ay > 0.5) uv.push(x / 2, z / 2); else if (ax > 0.5) uv.push(z / 2, y / 2); else uv.push(x / 2, y / 2); }
    m.setVerticesData('uv', uv); return m; };
  worldUV(box('poolFloor', iw, 0.1, id, tile, P0.x, FLOOR - 0.05, P0.z));
  for (const [x, z, wd, d] of [[P0.x, P0.z - id / 2, iw, 0.1], [P0.x, P0.z + id / 2, iw, 0.1], [P0.x - iw / 2, P0.z, 0.1, id], [P0.x + iw / 2, P0.z, 0.1, id]]) worldUV(box('poolWall', wd, DEPTH + 0.3, d, tile, x, FLOOR + (DEPTH + 0.3) / 2 - 0.1, z));
  // dark waterline band (tile trim)
  const trim = pbr('poolTrim', { color: '#123f52', rough: 0.4 }); const trimMat = () => trim;
  for (const [x, z, wd, d] of [[P0.x, P0.z - id / 2 + 0.06, iw - 0.1, 0.02], [P0.x, P0.z + id / 2 - 0.06, iw - 0.1, 0.02], [P0.x - iw / 2 + 0.06, P0.z, 0.02, id - 0.1], [P0.x + iw / 2 - 0.06, P0.z, 0.02, id - 0.1]]) box('poolBand', wd, 0.18, d, trim, x, SURF - 0.12, z);
  const led = glowMat('poolLed', '#8ff2ff', 0.7);
  for (let i = 0; i < 8; i++) { const l = B.MeshBuilder.CreateCylinder('poolLight', { diameter: 0.18, height: 0.03, tessellation: 12 }, s); l.rotation.z = Math.PI / 2; l.position.set(P0.x - iw / 2 + 0.065, FLOOR + (i < 4 ? 0.9 : 4.2), P0.z - id / 2 + 1.2 + (i % 4) * 1.9); l.material = led; l.parent = root; }
  // the hidden passage: a dark opening in the floor at the house end, an old grate pushed aside, a faint rune ring (Underground entrance)
  const HOLE = V3(P0.x - 0.6, 0, P0.z - id / 2 + 1.25);
  const hole = B.MeshBuilder.CreateDisc('poolHole', { radius: 0.62, tessellation: 18 }, s); hole.rotation.x = Math.PI / 2; hole.position.set(HOLE.x, FLOOR + 0.012, HOLE.z); hole.material = pbr('poolHoleM', { color: '#020406', rough: 1 }); hole.parent = root;
  const grate = box('poolGrate', 0.9, 0.04, 0.9, trimMat(), HOLE.x + 0.95, FLOOR + 0.03, HOLE.z + 0.2); grate.rotation.y = 0.5;
  const rune = B.MeshBuilder.CreateTorus('poolRune', { diameter: 1.5, thickness: 0.05, tessellation: 28 }, s); rune.scaling.y = 0.3; rune.position.set(HOLE.x, FLOOR + 0.03, HOLE.z); rune.material = glowMat('poolRuneM', '#ffd27a', 0.9); rune.parent = root;
  w.poolInfo = { x: P0.x, z: P0.z, floor: FLOOR, surface: SURF, hole: HOLE };
  // ladder (visual) on the house side; climbing out is jump at any edge
  for (const dz of [-0.35, 0.35]) box('ladderRail', 0.06, 1.6, 0.06, pbr('chrome', { color: '#d8dde3', metal: 1, rough: 0.2 }), P0.x - iw / 2 + 0.18, SURF - 0.3, P0.z + 2.5 + dz);
  w.swimZones.push({ x0: P0.x - iw / 2, x1: P0.x + iw / 2, z0: P0.z - id / 2, z1: P0.z + id / 2, surface: SURF, floor: FLOOR });
  // the rim is walkable (0.42 m, a step), not a wall
  w.groundOverrides.push((x, z) => { const dx = Math.abs(x - P0.x), dz = Math.abs(z - P0.z); return (dx < pw / 2 + 0.3 && dz < pd / 2 + 0.15 && (dx > iw / 2 || dz > id / 2)) ? py + rimH : null; });
  // Moon Pearl (lesson 12 pickup), glowing on the deep end
  const pearl = B.MeshBuilder.CreateSphere('moonPearl', { diameter: 0.34, segments: 16 }, s); pearl.position.set(P0.x + 0.6, FLOOR + 0.25, P0.z + id / 2 - 1.1); pearl.parent = root;
  pearl.material = pbr('moonPearlMat', { color: '#f3eefe', rough: 0.15, emissive: '#cfc2ff', ei: 1.2, unique: true });
  const shell = B.MeshBuilder.CreateSphere('pearlShell', { diameter: 0.9, segments: 12, slice: 0.5 }, s); shell.scaling.y = 0.35; shell.position.set(pearl.position.x, FLOOR + 0.05, pearl.position.z); shell.parent = root; shell.material = pbr('shellMat', { color: '#f0c9d8', rough: 0.4 });
  w.moonPearl = pearl; PROP.moonPearl = pearl.position.clone();
  // under the surface: teal fog and a slow bob on the pearl
  // owner 2026-12-10 8:07 AM PT: "when you pop out everything is still water". The old code snapshot the fog when the camera went
  // under and put that snapshot back on the way out; the Underground (cave.js) did the same, so a dive -> passage -> exit A chain
  // stored the TEAL fog as "normal" and the meadow stayed underwater for good. Now the normal look is re-read every frame the camera
  // is dry (so day/night, weather and the view-distance floor stay in charge), the teal look is re-applied every frame it is wet
  // (last word before render), and leaving the water puts back the last dry value in the same frame. w.fogBase is shared with cave.js.
  const WATER0 = { a: water.albedoColor.clone(), e: water.environmentIntensity };
  const UW_FOG = new B.Color3(0.03, 0.24, 0.31), UW_D = 0.11;
  w.fogBase = { c: G.scene.fogColor.clone(), d: G.scene.fogDensity }; let wasUnder = false;
  const camUnder = () => { const c = G.scene.activeCamera; if (!c || (w.cave && w.cave.active)) return false; const cp = c.position; return !!(w.swimAt(cp.x, cp.z) && cp.y < SURF && cp.y > FLOOR - 1); };
  const setWater = (under) => { if (under) { water.environmentIntensity = 0.15; water.albedoColor.set(0.03, 0.22, 0.26); } else { water.environmentIntensity = WATER0.e; water.albedoColor.copyFrom(WATER0.a); } };
  const uwObs = G.scene.onBeforeRenderObservable.add(() => { const sc = G.scene, under = camUnder();
    if (under) { if (!wasUnder) setWater(true); sc.fogColor = UW_FOG.clone(); sc.fogDensity = UW_D; }
    else { if (wasUnder) { setWater(false); sc.fogColor = w.fogBase.c.clone(); sc.fogDensity = w.fogBase.d; }
      else if (!(w.cave && w.cave.active)) { w.fogBase.c.copyFrom(sc.fogColor); w.fogBase.d = sc.fogDensity; } }
    wasUnder = under; });
  w.disposers = w.disposers || []; w.disposers.push(() => { G.scene.onBeforeRenderObservable.remove(uwObs); setWater(false); });
  w.updaters.push((dt, t) => { pearl.position.y = FLOOR + 0.25 + Math.sin(t * 2) * 0.04; pearl.rotation.y += dt; });
  // loungers: dark wood frame (rails, legs, raised back), taupe cushion seat + angled back, rust pillow and a folded towel
  const cushion = pbr('loungerCushion', { color: '#3f342b', rough: 0.95 }); const frame = pbr('houseWoodDark'); const accent = pbr('loungerAccent', { color: '#5e1e12', rough: 0.9 });
  for (const dz of [-2.5, 0.5, 3.5]) { const lx = P0.x - 4.2, ly = py + 0.12, z0 = P0.z + dz;
    for (const sx of [-0.36, 0.36]) { box('lf', 0.06, 0.07, 1.95, frame, lx + sx, ly + 0.3, z0); for (const sz of [-0.85, 0.85]) box('lf', 0.07, 0.3, 0.07, frame, lx + sx, ly + 0.15, z0 + sz); }
    for (const sz of [-0.6, 0, 0.6]) box('lf', 0.72, 0.04, 0.05, frame, lx, ly + 0.3, z0 + sz);
    box('lc', 0.68, 0.11, 1.2, cushion, lx, ly + 0.39, z0 + 0.35);
    const bk = box('lf', 0.74, 0.05, 0.85, frame, lx, ly + 0.58, z0 - 0.62); bk.rotation.x = -0.75;
    const bc = box('lc', 0.68, 0.1, 0.8, cushion, lx, ly + 0.63, z0 - 0.58); bc.rotation.x = -0.75;
    const pl = box('lp', 0.46, 0.12, 0.24, accent, lx, ly + 0.88, z0 - 0.82); pl.rotation.x = -0.75;
    box('lp', 0.5, 0.05, 0.32, accent, lx, ly + 0.47, z0 + 0.75);
    w.addBox(lx, z0, 0.4, 0.95, 0, null); }
  // little side tables between the loungers
  for (const dz of [-1.0, 2.0]) { box('lf', 0.42, 0.04, 0.42, frame, P0.x - 4.2, py + 0.55, P0.z + dz); box('lf', 0.06, 0.42, 0.06, frame, P0.x - 4.2, py + 0.33, P0.z + dz); }
  w.updaters.push((dt, t) => { if (water.bumpTexture) water.bumpTexture.uOffset += dt * 0.02; });

  // ---- koi pond (west of the garden) ----
  const K = PROP.koi, ky = H(K.x, K.z);
  const pond = B.MeshBuilder.CreateDisc('koiPond', { radius: 3.6, tessellation: 40 }, s); pond.rotation.x = Math.PI / 2; pond.scaling.y = 0.75; pond.position.set(K.x, ky + 0.22, K.z); pond.material = koiWater; pond.parent = root; pond.isPickable = false; pond.metadata = { dynamic: true };
  const rim = B.MeshBuilder.CreateTorus('koiRim', { diameter: 7.4, thickness: 0.7, tessellation: 40 }, s); rim.scaling.z = 0.75; rim.position.set(K.x, ky + 0.12, K.z); rim.material = pbr('rockMat'); rim.parent = root; rim.receiveShadows = true;
  w.addCircle(K.x, K.z, 3.4);
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2 + 0.3; w.rock(K.x + Math.cos(a) * 4.3, K.z + Math.sin(a) * 3.3, 0.45 + (i % 3) * 0.2); }
  // lily pads
  const pad = pbr('lilyPad', { color: '#4f8a3a', rough: 0.7 });
  for (let i = 0; i < 6; i++) { const a = i * 1.7, r = 1 + (i % 3) * 0.8; const lp = B.MeshBuilder.CreateDisc('pad', { radius: 0.28 + (i % 2) * 0.1, tessellation: 12, arc: 0.9 }, s); lp.rotation.x = Math.PI / 2; lp.position.set(K.x + Math.cos(a) * r, ky + 0.24, K.z + Math.sin(a) * r * 0.7); lp.material = pad; lp.parent = root; }
  // koi (animated, circle under the surface)
  const koiCols = ['#ff7a1a', '#ffffff', '#ff4a2a', '#ffd04a', '#ff9a5a'];
  const koi = koiCols.map((c, i) => { const f = B.MeshBuilder.CreateSphere('koi', { diameter: 0.5, segments: 8 }, s); f.scaling.set(0.35, 0.22, 1); f.material = pbr('koiCol' + i, { color: c, rough: 0.45 }); f.parent = root; f.metadata = { dynamic: true }; f.isPickable = false; return { f, r: 1.2 + i * 0.4, sp: 0.35 + i * 0.07, ph: i * 1.3 }; });
  w.updaters.push((dt, t) => { for (const k of koi) { const a = t * k.sp + k.ph; k.f.position.set(K.x + Math.cos(a) * k.r, ky + 0.12, K.z + Math.sin(a) * k.r * 0.7); k.f.rotation.y = -a; } });

  // ---- weeping willow by the pond (with the hidden carving) ----
  const Wl = PROP.willow, wy = H(Wl.x, Wl.z);
  const trunk = B.MeshBuilder.CreateCylinder('willowTrunk', { height: 6, diameterTop: 0.5, diameterBottom: 1.1, tessellation: 12 }, s); trunk.position.set(Wl.x, wy + 3, Wl.z); trunk.material = pbr('barkMat', { tex: Tex.bark(s), uv: 1, bump: Tex.normalNoise(s, 'tNrmB', 60), bumpLevel: 1, rough: 0.95 }); trunk.parent = root; addShadowCaster(trunk);
  const crown = B.MeshBuilder.CreateSphere('willowCrown', { diameter: 7, segments: 10 }, s); crown.scaling.y = 0.55; crown.position.set(Wl.x, wy + 6.4, Wl.z);
  const leafW = pbr('willowLeaf', { color: '#c9a640', tex: Tex.leaves(s), uv: 2, rough: 0.9, backface: false });
  crown.material = leafW; crown.parent = root; addShadowCaster(crown);
  const strands = [];
  for (let i = 0; i < (G.preset === 'LOW' ? 18 : 36); i++) { const a = i / 36 * Math.PI * 2 * (G.preset === 'LOW' ? 2 : 1), r = 2.4 + (i % 4) * 0.3, len = 3 + (i % 5) * 0.5;
    const st = B.MeshBuilder.CreatePlane('strand', { width: 0.5, height: len, sideOrientation: B.Mesh.DOUBLESIDE }, s); st.position.set(Wl.x + Math.cos(a) * r, wy + 6.3 - len / 2, Wl.z + Math.sin(a) * r); st.rotation.y = -a + Math.PI / 2; strands.push(st); }
  const sm = B.Mesh.MergeMeshes(strands, true); if (sm) { sm.name = 'willowStrands'; sm.material = leafW; sm.parent = root; sm.isPickable = false; }
  w.addCircle(Wl.x, Wl.z, 0.6);
  // carving: "AUTUMN + LOGAN" in a heart, low-contrast, on the west side of the trunk (faces away from house/garden/paths)
  const dt = new B.DynamicTexture('carveTex', { width: 256, height: 256 }, s, true); const c = dt.getContext();
  c.clearRect(0, 0, 256, 256); c.strokeStyle = 'rgba(60,40,26,0.55)'; c.lineWidth = 7; c.beginPath(); c.moveTo(128, 210); c.bezierCurveTo(20, 140, 20, 50, 90, 50); c.bezierCurveTo(115, 50, 128, 70, 128, 85); c.bezierCurveTo(128, 70, 141, 50, 166, 50); c.bezierCurveTo(236, 50, 236, 140, 128, 210); c.stroke();
  c.fillStyle = 'rgba(60,40,26,0.6)'; c.font = 'bold 30px serif'; c.textAlign = 'center'; c.fillText('AUTUMN', 128, 110); c.fillText('+', 128, 140); c.fillText('LOGAN', 128, 170); dt.hasAlpha = true; dt.update();
  const cm = new B.StandardMaterial('carveMat', s); cm.diffuseTexture = dt; cm.useAlphaFromDiffuseTexture = true; cm.specularColor = B.Color3.Black(); cm.backFaceCulling = true;
  const carve = B.MeshBuilder.CreatePlane('carving', { size: 0.32 }, s); carve.position.set(Wl.x - 0.66, wy + 1.35, Wl.z); carve.rotation.y = Math.PI / 2; carve.material = cm; carve.parent = root; carve.isPickable = false; carve.metadata = { dynamic: true };

  // ---- Japanese maples (autumn red) ----
  const maple = w.treeTemplate('M', { h: 4.5, crown: 2.4, trunk: 0.35, blobs: 6, leaf: '#c7361f', leafKey: 'M' }); maple.parent = w.root;
  for (const [x, z] of PROP.maples) w.placeTree(maple, x, z, 0.9 + ((x * 7 + z) % 3) * 0.12, 0.45);

  // ---- ducks wandering near the pond (ambient; the bow-stealing duck is a story actor, not these) ----
  const duckBody = pbr('duckBody', { color: '#f4f0e6', rough: 0.8 }), duckHead = pbr('duckHead', { color: '#2f6b3a', rough: 0.6 }), beak = pbr('duckBeak', { color: '#f2a23a', rough: 0.6 });
  const ducks = [0, 1, 2].map(i => { const d = new B.TransformNode('duck' + i, s); d.parent = root; d.metadata = { dynamic: true };
    const b = B.MeshBuilder.CreateSphere('db', { diameter: 0.5, segments: 8 }, s); b.scaling.set(0.8, 0.7, 1.2); b.position.y = 0.25; b.material = duckBody; b.parent = d; b.metadata = { dynamic: true };
    const h = B.MeshBuilder.CreateSphere('dh', { diameter: 0.26, segments: 8 }, s); h.position.set(0, 0.52, 0.25); h.material = i === 2 ? duckBody : duckHead; h.parent = d; h.metadata = { dynamic: true };
    const k = B.MeshBuilder.CreateBox('dk', { width: 0.1, height: 0.05, depth: 0.14 }, s); k.position.set(0, 0.5, 0.42); k.material = beak; k.parent = d; k.metadata = { dynamic: true };
    return { d, ph: i * 2.1, r: 5.2 + i * 0.7 }; });
  w.updaters.push((dt, t) => { for (const q of ducks) { const a = t * 0.12 + q.ph; const x = K.x + Math.cos(a) * q.r, z = K.z + Math.sin(a) * q.r * 0.8; q.d.position.set(x, H(x, z) + Math.abs(Math.sin(t * 6 + q.ph)) * 0.03, z); q.d.rotation.y = -a; } });

  return root;
}
