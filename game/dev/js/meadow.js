// Level 0: the big wooden house and the Enchanted Meadow.
import { World, makeLantern } from './world.js';
import { buildProperty, propClear } from './meadow-property.js';
import { ROAD, TRAILS, buildFlowerSpecies, buildMountains } from './meadow-scenery.js';
import { G, Tex, pbr, glowMat, spriteMat, fbm2, addShadowCaster, setSky, refreshEnv, grade, terrSubdiv } from './gfx.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const P = {
  house: V3(0, 0, -24), door: V3(0, 0, -18.6), table: V3(-3, 0, -24), studio: V3(3.6, 0, -26.5), studioMic: V3(4.4, 0, -25.4),
  girlGarden: V3(1.5, 0, -8), mailbox: V3(5.5, 0, -2.5), arborChest: V3(-8, 0, -9), wanderer: V3(12, 0, 13), well: V3(-19, 0, 22),
  log: V3(0, 0, 18), echoRock: V3(24, 0, 30), streamZ: 36, bridge: V3(0, 0, 36), checkpoint: V3(5, 0, 29), shrine: V3(7, 0, 29),
  yard: V3(0, 0, 54), merchant: V3(10, 0, 50), drums: [V3(-3, 0, 53), V3(0, 0, 55), V3(3, 0, 53)], bells: [V3(-7, 0, 62), V3(0, 0, 64), V3(7, 0, 62)],
  wandChest: V3(-13, 0, 57), healthPack: V3(5, 0, 58), field: V3(0, 0, 74), portal: V3(0, 0, 102), waterfall: V3(-46, 0, 40), cello: V3(-48.2, 0, 40),
  kitten: V3(17, 0, 5), start: V3(0, 0, -6), echoTop: V3(24, 0, 30),
};

function smooth(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
// distance from point to polyline
function distPoly(x, z, poly) { let best = 1e9; for (let i = 0; i < poly.length - 1; i++) { const a = poly[i], b = poly[i + 1]; const abx = b[0] - a[0], abz = b[1] - a[1]; let t = ((x - a[0]) * abx + (z - a[1]) * abz) / (abx * abx + abz * abz); t = Math.max(0, Math.min(1, t)); const dx = x - (a[0] + abx * t), dz = z - (a[1] + abz * t); best = Math.min(best, dx * dx + dz * dz); } return Math.sqrt(best); }
const PATHS = [
  [[0, -18], [0, -10], [0.5, 0], [0, 10], [0, 20], [0.5, 30], [0, 40], [0, 54], [0, 70], [0, 88], [0, 100]],
  [[0, 20], [-10, 21], [-19, 22]], [[1, 10], [12, 13]], [[0.5, 28], [12, 29], [24, 30]], [[0, 44], [-20, 43], [-38, 41], [-44, 40]], [[3, 52], [10, 50]],
];
const ALLPATHS = () => PATHS.concat([ROAD], TRAILS);
const streamX = x => P.streamZ + Math.sin(x * 0.06) * 3 + Math.sin(x * 0.17) * 0.8;

export function meadowHeight(x, z) {
  let h = fbm2(x * 0.018, z * 0.018, 2, 4) * 6 - 2.4 + fbm2(x * 0.07, z * 0.07, 3, 2) * 0.8;
  // gentle rise toward the portal hill and the far ridge
  h += smooth(70, 102, z) * 3.2 * (1 - smooth(10, 30, Math.abs(x)) * 0.5);
  const r = Math.hypot(x, z - 30); h += smooth(120, 190, r) * 38 * (0.6 + fbm2(x * 0.02, z * 0.02, 8, 3) * 0.9);
  // cliff behind the waterfall
  const dw = Math.hypot((x + 57) * 0.8, z - 40); h += (1 - smooth(3, 9, dw)) * 12;
  // flatten home + garden + yard + portal top
  const flat = (cx, cz, rx, rz, y, k = 1) => { const d = Math.max(Math.abs(x - cx) / rx, Math.abs(z - cz) / rz); const w = 1 - smooth(1, 1.6, d); h = h * (1 - w * k) + y * w * k; };
  flat(0, -16, 16, 16, 0); flat(0, 54, 14, 12, 0.6); flat(0, 102, 9, 9, 3.6);
  // stream bed
  const ds = Math.abs(z - streamX(x)); if (x > -46) h = h * smooth(2, 9, ds) + (1 - smooth(2, 9, ds)) * -0.2 - (1 - smooth(0.6, 2.6, ds)) * 0.8;
  // paths soften
  return h;
}

export async function buildMeadow(opts = {}) {
  const w = new World('meadow'); const s = G.scene;
  w.heightFn = meadowHeight; w.bounds = { x: 0, z: 30, r: 140 };
  const subdiv = terrSubdiv(200); // LOW 90 (16k tris) · MEDIUM 140 · HIGH 200 (80k)
  w.terrain(420, subdiv, (x, z, y) => {
    const dp = Math.min(...PATHS.map(p => distPoly(x, z, p)));
    const n = fbm2(x * 0.1, z * 0.1, 5, 3);
    let c = [0.33 + n * 0.12, 0.55 + n * 0.15, 0.22 + n * 0.06];
    const lush = fbm2(x * 0.03, z * 0.03, 6, 2); c[1] += lush * 0.08;
    const pw = 1 - smooth(0.9, 2.0 + n * 0.8, dp); c = c.map((v, i) => v * (1 - pw) + [0.62, 0.5, 0.36][i] * pw);
    // dirt road to the house (wider, two darker wheel ruts) + narrow trails (2026-12-05, TRAINING_AUDIT A)
    const dr = distPoly(x, z, ROAD); if (dr < 4.5) { const k = 1 - smooth(1.9, 3.2 + n * 0.9, dr); const rut = (1 - smooth(0.15, 0.45, Math.abs(dr - 0.95))) * 0.22; c = c.map((v, i) => v * (1 - k) + [0.56 - rut, 0.44 - rut, 0.3 - rut * 0.7][i] * k); }
    const dt = Math.min(...TRAILS.map(p => distPoly(x, z, p))); if (dt < 2.5) { const k = (1 - smooth(0.5, 1.25 + n * 0.5, dt)) * 0.9; c = c.map((v, i) => v * (1 - k) + [0.6, 0.48, 0.33][i] * k); }
    if (y > 8) { const k = smooth(8, 22, y); c = c.map((v, i) => v * (1 - k) + [0.52, 0.5, 0.55][i] * k); }
    const ds = Math.abs(z - streamX(x)); if (ds < 3 && x > -46) { const k = 1 - smooth(1, 3, ds); c = c.map((v, i) => v * (1 - k) + [0.42, 0.4, 0.34][i] * k); }
    return c;
  }, 90);
  // autumn light (DECISIONS #19, TRAINING_AUDIT A, 2026-12-05): lower, warmer late-afternoon sun, amber horizon, warm haze
  // (was: zenith .25/.42/.85, horizon 1/.8/.74, fog .86/.78/.86 pink, sun y -.62 colour 1/.87/.72)
  const HAZE = [0.93, 0.78, 0.66];
  setSky({ zenith: [0.27, 0.42, 0.78], horizon: [1.0, 0.74, 0.55], ground: [0.4, 0.36, 0.3], sunCol: [1.0, 0.8, 0.56], stars: 0.0, cloudCol: [1.0, 0.9, 0.84], clouds: 0.9, bright: 1.0 });
  s.fogColor = new B.Color3(...HAZE); s.fogDensity = 0.0042; G.worldFog = 0.0042; s.fogDensity = Math.max(0.0042, 1.6 / G.P.far);
  G.sun.direction = V3(-0.55, -0.48, 0.68).normalize(); G.sun.intensity = 2.6; G.sun.diffuse = new B.Color3(1, 0.8, 0.6);
  G.hemi.diffuse = new B.Color3(1, 0.9, 0.86); G.hemi.groundColor = new B.Color3(0.34, 0.3, 0.18); G.hemi.intensity = 0.62;
  grade({ exposure: 1.05, contrast: 1.1, sat: 12, hHue: 32, sHue: 285 });
  buildMountains(w, { haze: HAZE });
  refreshEnv();

  // ---- water: the stream ----
  const waterMat = pbr('waterMat', { color: '#2b6f8f', metal: 0.1, rough: 0.04, alpha: 0.78, keepBump: true, bump: Tex.normalNoise(s, 'tNrmW', 20), bumpLevel: 0.35, env: 1.4, unique: true });
  waterMat.bumpTexture.uScale = 8; waterMat.bumpTexture.vScale = 2;
  const ribbon = []; const pathA = [], pathB = [];
  for (let x = -46; x <= 140; x += 2) { const z = streamX(x); pathA.push(V3(x, -0.35, z - 2.6)); pathB.push(V3(x, -0.35, z + 2.6)); }
  const water = B.MeshBuilder.CreateRibbon('stream', { pathArray: [pathA, pathB] }, s); water.material = waterMat; water.isPickable = false; w.own(water);
  w.updaters.push((dt) => { waterMat.bumpTexture.uOffset += dt * 0.05; waterMat.bumpTexture.vOffset += dt * 0.01; });
  // water slows you (not a hazard: the stream is shallow)
  w.water = (x, z) => x > -46 && Math.abs(z - streamX(x)) < 2.2;
  // footbridge
  const bridgeMat = pbr('plankMat', { tex: Tex.planks(s), uv: 1, rough: 0.8, bump: Tex.normalNoise(s, 'tNrmP', 50), bumpLevel: 0.5 });
  const bz = streamX(0); const bridge = new B.TransformNode('bridge', s); bridge.parent = w.root;
  for (let i = -5; i <= 5; i++) { const z = bz + i * 0.75; const y = 0.55 + Math.cos(i / 5 * Math.PI / 2) * 0.7;
    const pl = B.MeshBuilder.CreateBox('pl', { width: 3.2, height: 0.12, depth: 0.7 }, s); pl.position.set(0, y, z); pl.rotation.x = Math.sin(i / 5) * 0.15; pl.material = bridgeMat; pl.parent = bridge; addShadowCaster(pl); }
  for (const sx of [-1.6, 1.6]) for (let i = -5; i <= 5; i += 2) { const z = bz + i * 0.75; const y = 0.55 + Math.cos(i / 5 * Math.PI / 2) * 0.7;
    const post = B.MeshBuilder.CreateBox('bp', { width: 0.14, height: 1.1, depth: 0.14 }, s); post.position.set(sx, y + 0.5, z); post.material = bridgeMat; post.parent = bridge; }
  for (const sx of [-1.6, 1.6]) { const rail = B.MeshBuilder.CreateTube('rail', { path: Array.from({ length: 11 }, (_, k) => { const i = k - 5; return V3(sx, 0.55 + Math.cos(i / 5 * Math.PI / 2) * 0.7 + 1.0, bz + i * 0.75); }), radius: 0.05 }, s); rail.material = bridgeMat; rail.parent = bridge; }
  // walkable deck: the arch blends into the banks over the last 1.2 m so you always step onto it from the path (the old
  // override started 0.6 m above the bank, more than the 0.5 m step, so LIL SYNN walked under / through the bridge)
  w.groundOverrides.push((x, z) => { const dz = Math.abs(z - bz); if (Math.abs(x) >= 1.6 || dz >= 5.2) return null;
    const deck = 0.61 + Math.cos(Math.min(1, dz / 3.75) * Math.PI / 2) * 0.7; const bank = w.heightFn(x, z) + 0.02;
    if (dz <= 4.0) return Math.max(deck, bank); const k = (dz - 4.0) / 1.2; return Math.max(bank, deck * (1 - k) + bank * k); });
  w.addBox(1.75, bz, 0.08, 4, 0, null); w.addBox(-1.75, bz, 0.08, 4, 0, null);

  // ---- the house ----
  buildHouse(w);
  // ---- garden: picket fence, mailbox, arbor ----
  buildGarden(w);
  // ---- outside property: patio + pool, koi pond, willow, maples, ducks (CD 11.3) ----
  buildProperty(w, meadowHeight);
  // ---- named flowers: roses, peonies, morning glories, passion flowers, jasmine (CD 11.3) ----
  buildFlowerSpecies(w, meadowHeight, P);
  // ---- trees ----
  const tA = w.treeTemplate('A', { h: 10, crown: 4.8, leaf: '#d9902e', leafKey: 'A' }), tB = w.treeTemplate('B', { h: 14, crown: 6, trunk: 0.9, leaf: '#a9552a', leafKey: 'B' }), tC = w.treeTemplate('C', { h: 7, crown: 3.4, leaf: '#e98ab8', leafKey: 'C' });
  tA.parent = tB.parent = tC.parent = w.root;
  const AP = ALLPATHS(); const avoid = (x, z) => Math.hypot(x + 25, z + 15) < 9 || propClear(x, z) || Math.min(...AP.map(p => distPoly(x, z, p))) < 6 || (Math.abs(x) < 18 && z > -36 && z < 2) || (Math.abs(x) < 16 && Math.abs(z - 54) < 14) || Math.hypot(x, z - 102) < 14 || Math.abs(z - streamX(x)) < 6 || Math.hypot(x - 24, z - 30) < 8 || Math.hypot(x + 19, z - 22) < 6;
  const rnd = mulberry(7);
  let placed = 0;
  for (let i = 0; i < 400 && placed < (G.preset === 'LOW' ? 40 : 95); i++) {
    const a = rnd() * Math.PI * 2, r = 22 + rnd() * 110; const x = Math.cos(a) * r, z = 30 + Math.sin(a) * r;
    if (avoid(x, z) || meadowHeight(x, z) > 14) continue; const k = rnd();
    w.placeTree(k < 0.5 ? tA : k < 0.82 ? tB : tC, x, z, 0.8 + rnd() * 0.7); placed++;
  }
  // a few giant trees as landmarks
  [[-30, 8, 1.9], [34, 60, 2.1], [-28, 78, 1.8], [40, 6, 1.6]].forEach(([x, z, sc]) => w.placeTree(tB, x, z, sc, 0.9));
  // rocks
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.28, r = 15 + rnd() * 100; const x = Math.cos(a) * r, z = 30 + Math.sin(a) * r; if (avoid(x, z)) continue; w.rock(x, z, 0.6 + rnd() * 1.4); }
  // Echo Rock (optional double-jump lookout) with a stepping boulder
  const echo = w.rock(P.echoRock.x, P.echoRock.z, 3.2, { sy: 1.4, standable: true }); P.echoTop.y = echo.position.y + 3.2 * 1.4 * 0.9;
  w.rock(P.echoRock.x - 3.6, P.echoRock.z + 1.5, 1.3, { sy: 0.9, standable: true });
  // fallen log across the path (walk around its end, or jump it)
  const log = B.MeshBuilder.CreateCylinder('log', { height: 7, diameter: 0.9, tessellation: 14 }, s); log.rotation.z = Math.PI / 2; log.rotation.y = 0.12;
  log.position.set(-1.2, meadowHeight(0, P.log.z) + 0.4, P.log.z); log.material = pbr('barkMat'); w.own(log); addShadowCaster(log); log.receiveShadows = true; w.cam(log);
  w.addBox(-1.2, P.log.z, 3.5, 0.45, 0.12, meadowHeight(0, P.log.z) + 0.85, true);
  // old well behind a hedge
  buildWell(w);
  // waterfall + hidden alcove (Pink Cello)
  buildWaterfall(w);
  // combat yard
  buildYard(w);
  // portal stones
  buildPortal(w);
  // checkpoint lamp + heart shrine
  w.checkpointLamp = lampPost(w, P.checkpoint); w.shrine = heartShrine(w, P.shrine);
  // grass + flowers
  const grassArea = () => { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 120; const x = Math.cos(a) * r, z = 30 + Math.sin(a) * r;
    if (Math.min(...AP.map(p => distPoly(x, z, p))) < 1.5 || (Math.abs(x) < 8 && z < -16 && z > -31) || Math.abs(z - streamX(x)) < 2.4 || meadowHeight(x, z) > 9 || propClear(x, z)) return null; return { x, z }; };
  const near = () => { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 45; const x = Math.cos(a) * r, z = 25 + Math.sin(a) * r * 1.4; if (Math.min(...AP.map(p => distPoly(x, z, p))) < 1.3 || (Math.abs(x) < 8 && z < -16) || Math.abs(z - streamX(x)) < 2.4 || propClear(x, z)) return null; return { x, z }; };
  w.grass(G.P.grass * 0.55, near); w.grass(G.P.grass * 0.45, grassArea);
  w.flowers(G.P.flowers, () => Math.random() < 0.6 ? near() : grassArea(), ['#ff7ac8', '#ffd84d', '#ffffff', '#c58bff']);
  // atmosphere: fireflies, pollen, butterflies
  w.particles('fireflies', { emitter: V3(0, meadowHeight(0, 40) + 0.5, 40), box: [60, 3, 60], cap: 260, rate: 40, c1: '#fff6a0ff', c2: '#ffb0f0ff', minSize: 0.06, maxSize: 0.14, life: [3, 7], noise: 1.2 });
  w.pollen = w.particles('pollen', { emitter: V3(0, 1, 0), box: [14, 4, 14], cap: 160, rate: 20, c1: '#fff3d0aa', c2: '#ffffff66', minSize: 0.02, maxSize: 0.05, life: [4, 8], d1: V3(-0.1, 0.02, -0.1), d2: V3(0.2, 0.08, 0.1) });
  butterflies(w, 14);
  foreshadowing(w);
  // merge static props by material (house, fence, yard, bridge, rocks…) to keep draw calls low
  w.mergedCount = 0; for (const n of w.root.getChildren(c => c instanceof B.TransformNode && !(c instanceof B.AbstractMesh))) w.mergedCount += w.mergeStatic(n);
  w.mergedCount += w.mergeStatic(w.root);
  w.spawnPoint = P.start;
  return w;
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function box(name, w, h, d, mat, x, y, z, parent, opts = {}) {
  // world-scaled UVs so planks and stone keep a real-world size on any box
  const T = opts.tile || 1.6; const fw = w / T, fh = h / T, fd = d / T;
  const faceUV = [new B.Vector4(0, 0, fw, fh), new B.Vector4(0, 0, fw, fh), new B.Vector4(0, 0, fd, fh), new B.Vector4(0, 0, fd, fh), new B.Vector4(0, 0, fw, fd), new B.Vector4(0, 0, fw, fd)];
  const m = B.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d, faceUV, wrap: true }, G.scene); m.position.set(x, y, z); m.material = mat; m.parent = parent;
  if (opts.rot) m.rotation.y = opts.rot; if (opts.rx) m.rotation.x = opts.rx; if (opts.rz) m.rotation.z = opts.rz;
  m.receiveShadows = true; if (opts.shadow !== false) addShadowCaster(m); return m;
}

function buildHouse(w) {
  const s = G.scene; const H = new B.TransformNode('house', s); H.parent = w.root; H.position.copyFrom(P.house);
  const wood = pbr('houseWood', { tex: Tex.planks(s), uv: 1, rough: 0.78, bump: Tex.normalNoise(s, 'tNrmH', 50), bumpLevel: 0.4, color: '#d9c2a8' });
  const woodDark = pbr('houseWoodDark', { tex: Tex.planks(s), uv: 1, rough: 0.75, color: '#8a6a52' });
  const floorMat = pbr('floorMat', { tex: Tex.planks(s), uv: 1, rough: 0.6, color: '#cdb197', clear: 0.3 });
  const roofMat = pbr('roofMat', { tex: Tex.planks(s), uv: 1, rough: 0.85, color: '#5b3b4f' });
  const stone = pbr('rockMat');
  const W = 16, D = 11, Hh = 3.6;
  // floor + foundation
  box('found', W + 0.6, 0.5, D + 0.6, stone, 0, 0.05, 0, H);
  box('floor', W, 0.1, D, floorMat, 0, 0.32, 0, H, { shadow: false });
  w.groundOverrides.push((x, z) => (Math.abs(x - P.house.x) < W / 2 + 0.3 && Math.abs(z - P.house.z) < D / 2 + 0.3) ? 0.37 : null);
  // walls (front has a door gap at x in [-1,1]); windows are cut by splitting walls
  const wallT = 0.3; const camW = [];
  const wall = (name, w2, h, d, x, y, z) => { const m = box(name, w2, h, d, wood, x, y, z, H); w.cam(m); camW.push(m); return m; };
  // back wall
  wall('wb', W, Hh, wallT, 0, 0.35 + Hh / 2, -D / 2);
  // side walls with a window each
  for (const sx of [-1, 1]) { const x = sx * W / 2; wall('ws1', wallT, Hh, 3.5, x, 0.35 + Hh / 2, -D / 2 + 1.75); wall('ws2', wallT, Hh, 4.5, x, 0.35 + Hh / 2, D / 2 - 2.25);
    wall('wsl', wallT, 1.0, 3, x, 0.35 + 0.5, -0.5); wall('wsh', wallT, 0.9, 3, x, 0.35 + Hh - 0.45, -0.5); }
  // front wall: door gap 2.2 wide, 2 windows
  const fz = D / 2;
  wall('wf1', 2.5, Hh, wallT, -6.75, 0.35 + Hh / 2, fz); wall('wf2', 2.5, Hh, wallT, 6.75, 0.35 + Hh / 2, fz);
  for (const sx of [-1, 1]) { wall('wfw', 2.5, Hh, wallT, sx * 2.35, 0.35 + Hh / 2, fz); wall('wfl', 1.9, 1.0, wallT, sx * 4.55, 0.85, fz); wall('wfh', 1.9, 0.9, wallT, sx * 4.55, 0.35 + Hh - 0.45, fz); }
  wall('wdh', 2.2, 1.2, wallT, 0, 0.35 + Hh - 0.6, fz);
  // colliders (world space)
  const hx = P.house.x, hz = P.house.z;
  w.addBox(hx, hz - D / 2, W / 2, 0.2); w.addBox(hx - W / 2, hz, 0.2, D / 2); w.addBox(hx + W / 2, hz, 0.2, D / 2);
  w.addBox(hx - 4.6, hz + D / 2, 3.5, 0.2); w.addBox(hx + 4.6, hz + D / 2, 3.5, 0.2);
  // glass in windows (warm glow from inside)
  const glass = pbr('glass', { color: '#ffe8c8', rough: 0.05, metal: 0, alpha: 0.35, emissive: '#ffcf8a', ei: 0.25 });
  for (const sx of [-1, 1]) { const g1 = B.MeshBuilder.CreatePlane('win', { width: 1.9, height: 1.7 }, s); g1.position.set(sx * 4.55, 2.2, fz + 0.01); g1.parent = H; g1.material = glass;
    const g2 = B.MeshBuilder.CreatePlane('win', { width: 3, height: 1.7 }, s); g2.rotation.y = Math.PI / 2; g2.position.set(sx * W / 2, 2.2, -0.5); g2.parent = H; g2.material = glass; }
  // second storey + gable roof
  box('upper', W, 3.0, D, wood, 0, 0.35 + Hh + 1.5, 0, H); box('beam', W + 0.4, 0.3, D + 0.4, woodDark, 0, 0.35 + Hh + 0.05, 0, H);
  const roofY = 0.35 + Hh + 3.0;
  for (const sz of [-1, 1]) { const r = box('roof', W + 1.4, 0.25, D / 2 / Math.cos(0.6) + 0.8, roofMat, 0, roofY + 1.6, sz * D / 4 * 1.02, H, { rx: sz * 0.6 }); w.cam(r); }
  const gab = B.MeshBuilder.CreateCylinder('gable', { height: W, diameter: 1, tessellation: 3 }, s); gab.rotation.z = Math.PI / 2; gab.scaling.set(1, 1, 1);
  gab.scaling = V3(3.6, 1, 6.0); gab.position.set(0, roofY + 1.15, 0); gab.material = wood; gab.parent = H; gab.rotation.x = Math.PI / 2; addShadowCaster(gab);
  box('chimney', 1.1, 4, 1.1, stone, -5.2, roofY + 2, -1.5, H);
  // upstairs windows (lit)
  for (let i = -2; i <= 2; i++) { const g = B.MeshBuilder.CreatePlane('uw', { width: 1.2, height: 1.3 }, s); g.position.set(i * 3, 0.35 + Hh + 1.6, fz + 0.01); g.parent = H; g.material = glass; }
  // porch: deck, posts, roof, steps
  box('porch', 9, 0.25, 2.6, woodDark, 0, 0.3, fz + 1.3, H); w.groundOverrides.push((x, z) => (Math.abs(x - hx) < 4.5 && z > hz + D / 2 && z < hz + D / 2 + 2.6) ? 0.43 : null);
  for (const sx of [-4.2, -1.4, 1.4, 4.2]) { const p = box('post', 0.2, 3.2, 0.2, woodDark, sx, 1.9, fz + 2.45, H); if (Math.abs(sx) > 2) w.addCircle(hx + sx, hz + fz + 2.45, 0.2); }
  box('proof', 9.6, 0.2, 3.2, roofMat, 0, 3.6, fz + 1.5, H, { rx: -0.18 });
  box('step', 3, 0.2, 0.6, woodDark, 0, 0.15, fz + 2.9, H);
  // door (open, swung inward)
  const door = box('door', 1.9, 2.6, 0.1, woodDark, -0.9, 1.65, fz - 0.9, H, { rot: Math.PI / 2 }); door.position.x = -1.0; door.position.z = fz - 0.95;
  // porch light
  const pl = makeLantern('#ffc27a'); pl.root.parent = H; pl.root.position.set(1.6, 3.0, fz + 0.4); pl.light.intensity = 0.8;
  // ---- interior ----
  const rug = B.MeshBuilder.CreateDisc('rug', { radius: 2.2, tessellation: 40 }, s); rug.rotation.x = Math.PI / 2; rug.position.set(-3, 0.39, 0); rug.parent = H; rug.material = pbr('rugMat', { color: '#3e1a26', rough: 1 });
  // kitchen table + chairs
  box('table', 2.2, 0.08, 1.2, woodDark, -3, 1.15, 0, H); for (const [dx, dz] of [[-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5]]) box('tl', 0.08, 0.78, 0.08, woodDark, -3 + dx, 0.76, dz, H);
  for (const dx of [-1.6, 1.6]) { box('chair', 0.5, 0.06, 0.5, woodDark, -3 + dx, 0.85, 0, H); box('cb', 0.06, 0.7, 0.5, woodDark, -3 + dx * 1.15, 1.2, 0, H); }
  w.addBox(hx - 3, hz, 1.2, 0.7);
  // small gift box (the golden cross) on the table
  const gift = box('gift', 0.22, 0.12, 0.22, pbr('giftMat', { color: '#ff4fa3', rough: 0.5, sheen: 1 }), -3.3, 1.25, 0.1, H); w.gift = gift;
  const cups = box('cup', 0.12, 0.14, 0.12, pbr('cupMat', { color: '#f6efe8', rough: 0.3 }), -2.4, 1.26, -0.2, H);
  // kitchen counter on the back-left
  box('counter', 4.5, 1.0, 0.8, woodDark, -5.4, 0.85, -D / 2 + 0.6, H); box('ctop', 4.6, 0.08, 0.85, pbr('marble', { color: '#e9e2ea', rough: 0.2, clear: 0.6 }), -5.4, 1.38, -D / 2 + 0.6, H);
  w.addBox(hx - 5.4, hz - D / 2 + 0.6, 2.3, 0.45);
  // fireplace (hidden-door candidate, phase 2)
  box('fire', 2.2, 2.0, 0.6, stone, -W / 2 + 0.5, 1.35, -1.5, H, { rot: Math.PI / 2 }); w.addBox(hx - W / 2 + 0.5, hz - 1.5, 0.35, 1.1);
  const ember = B.MeshBuilder.CreateSphere('ember', { diameter: 0.6 }, s); ember.position.set(-W / 2 + 0.75, 0.75, -1.5); ember.scaling.y = 0.4; ember.parent = H; ember.material = glowMat('emberMat', '#ff7a2a', 2.5);
  const fl = new B.PointLight('fireL', V3(-W / 2 + 1.2, 1.0, -1.5), s); fl.parent = H; fl.diffuse = new B.Color3(1, 0.5, 0.2); fl.intensity = 0.8; fl.range = 6;
  w.updaters.push((dt, t) => { fl.intensity = 0.7 + Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.1; });
  // studio corner (right/back): desk, monitors, speakers, mic stand, keyboard, pink LED strip
  const studio = new B.TransformNode('studio', s); studio.parent = H; studio.position.set(3.6, 0, -2.5);
  const black = pbr('studioBlack', { color: '#16121c', rough: 0.4, metal: 0.2 });
  box('desk', 3.2, 0.08, 1.0, black, 0, 1.05, -1.6, studio); box('dl', 0.08, 0.7, 0.9, black, -1.5, 0.7, -1.6, studio); box('dr', 0.08, 0.7, 0.9, black, 1.5, 0.7, -1.6, studio);
  const screen = glowMat('screen', '#5a3cff', 0.9); for (const dx of [-0.7, 0.7]) { box('mon', 1.0, 0.6, 0.06, black, dx, 1.55, -1.9, studio); const sc = B.MeshBuilder.CreatePlane('scr', { width: 0.92, height: 0.52 }, s); sc.position.set(dx, 1.55, -1.86); sc.rotation.y = Math.PI; sc.parent = studio; sc.material = screen; }
  for (const dx of [-1.9, 1.9]) { box('spk', 0.45, 0.7, 0.45, black, dx, 1.45, -1.7, studio); const cone = B.MeshBuilder.CreateCylinder('cone', { height: 0.02, diameter: 0.3 }, s); cone.rotation.x = Math.PI / 2; cone.position.set(dx, 1.4, -1.47); cone.parent = studio; cone.material = pbr('coneMat', { color: '#333', rough: 0.6 }); }
  box('keys', 1.2, 0.06, 0.3, pbr('keysMat', { color: '#efeaf6', rough: 0.4 }), 0, 1.12, -1.35, studio);
  const stand = B.MeshBuilder.CreateCylinder('stand', { height: 1.6, diameter: 0.04 }, s); stand.position.set(0.8, 1.15, 1.1); stand.parent = studio; stand.material = black;
  const micHead = B.MeshBuilder.CreateSphere('mh', { diameter: 0.12 }, s); micHead.position.set(0.8, 1.98, 1.1); micHead.parent = studio; micHead.material = pbr('micMat', { color: '#ff4fd8', metal: 0.8, rough: 0.25, emissive: '#ff2fb8', ei: 0.4 });
  const led = B.MeshBuilder.CreateBox('led', { width: 3.6, height: 0.04, depth: 0.04 }, s); led.position.set(0, 2.6, -2.05); led.parent = studio; led.material = glowMat('ledMat', '#ff2fb8', 2.2);
  const studioL = new B.PointLight('studioL', V3(0, 2.4, -1.4), s); studioL.parent = studio; studioL.diffuse = new B.Color3(1, 0.3, 0.8); studioL.intensity = 0.9; studioL.range = 6; w.studioLight = studioL;
  w.addBox(hx + 3.6, hz - 2.5 - 1.6, 1.7, 0.55);
  // warm interior light
  const inL = new B.PointLight('inL', V3(-2, 3.2, 0), s); inL.parent = H; inL.diffuse = new B.Color3(1, 0.9, 0.8); inL.intensity = 0.9; inL.range = 12; w.interiorLight = inL;
  // stairs (decorative) and bookshelf with the red book
  for (let i = 0; i < 8; i++) box('stair', 1.6, 0.2, 0.4, woodDark, W / 2 - 1.1, 0.5 + i * 0.42, D / 2 - 1.2 - i * 0.4, H);
  // the stairs are walkable (owner 2026-12-04): each tread is a ground height, no blocking box
  w.groundOverrides.push((x, z) => { if (Math.abs(x - (hx + W / 2 - 1.1)) >= 0.8) return null; const t = (D / 2 - 1.0 - (z - hz)) / 0.4; if (t < 0 || t >= 8) return null; return 0.6 + Math.floor(t) * 0.42; });
  box('shelf', 2.4, 2.4, 0.4, woodDark, -1, 1.55, -D / 2 + 0.35, H); w.addBox(hx - 1, hz - D / 2 + 0.35, 1.2, 0.3);
  const bookCols = ['#c0392b', '#2e4a7a', '#6b8e23', '#8e44ad', '#d4a017'];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) box('book', 0.18, 0.5, 0.3, pbr('book' + ((r * 9 + i) % 5), { color: bookCols[(r * 9 + i) % 5], rough: 0.7 }), -1.95 + i * 0.24, 0.95 + r * 0.75, -D / 2 + 0.45, H, { shadow: false });
  w.house = H;
}

function buildGarden(w) {
  const s = G.scene; const white = pbr('picket', { color: '#f3eee6', rough: 0.6 });
  const F = new B.TransformNode('fence', s); F.parent = w.root;
  const pick = B.MeshBuilder.CreateBox('pick', { width: 0.12, height: 1.0, depth: 0.05 }, s); pick.material = white; pick.setEnabled(false); pick.parent = F;
  const runFence = (x0, z0, x1, z1, gap) => { const len = Math.hypot(x1 - x0, z1 - z0); const n = Math.floor(len / 0.3); const rot = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i <= n; i++) { const t = i / n; const x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; if (gap && gap(x, z)) continue; const p = pick.createInstance('pk'); p.position.set(x, meadowHeight(x, z) + 0.5, z); p.rotation.y = rot + Math.PI / 2; p.parent = F; }
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; return { cx, cz, len, rot }; };
  const gate = (x) => Math.abs(x) < 1.6;
  runFence(-13, 0, 13, 0, (x) => gate(x)); runFence(-13, 0, -13, -17); runFence(13, 0, 13, -17);
  w.addBox(-7.3, 0, 5.7, 0.12); w.addBox(7.3, 0, 5.7, 0.12); w.addBox(-13, -8.5, 0.12, 8.5); w.addBox(13, -8.5, 0.12, 8.5);
  // rails
  for (const [x0, z0, x1, z1] of [[-13, 0, -1.6, 0], [1.6, 0, 13, 0], [-13, 0, -13, -17], [13, 0, 13, -17]]) for (const y of [0.3, 0.75]) {
    const len = Math.hypot(x1 - x0, z1 - z0); const r = B.MeshBuilder.CreateBox('rail', { width: len, height: 0.07, depth: 0.04 }, s); r.position.set((x0 + x1) / 2, y + 0.05, (z0 + z1) / 2); r.rotation.y = -Math.atan2(z1 - z0, x1 - x0); r.material = white; r.parent = F; }
  // mailbox with her letter
  const mb = new B.TransformNode('mailbox', s); mb.parent = w.root; mb.position.copyFrom(P.mailbox); mb.position.y = meadowHeight(P.mailbox.x, P.mailbox.z);
  const post = B.MeshBuilder.CreateBox('mbp', { width: 0.12, height: 1.1, depth: 0.12 }, s); post.position.y = 0.55; post.parent = mb; post.material = pbr('houseWoodDark');
  const bx = B.MeshBuilder.CreateCylinder('mbb', { height: 0.6, diameter: 0.36, tessellation: 16, arc: 1 }, s); bx.rotation.z = Math.PI / 2; bx.position.y = 1.2; bx.parent = mb; bx.material = pbr('mbMat', { color: '#3b6fd6', metal: 0.7, rough: 0.35 });
  const flag = B.MeshBuilder.CreateBox('flag', { width: 0.03, height: 0.25, depth: 0.12 }, s); flag.position.set(0.2, 1.4, 0.05); flag.parent = mb; flag.material = pbr('flagMat', { color: '#ff3b6b', rough: 0.5 });
  w.addCircle(P.mailbox.x, P.mailbox.z, 0.35); w.mailbox = mb;
  // arbor with a chest
  const ar = new B.TransformNode('arbor', s); ar.parent = w.root; ar.position.set(P.arborChest.x, 0, P.arborChest.z - 0.4);
  const arMat = pbr('picket');
  for (const sx of [-1, 1]) for (const sz of [-0.5, 0.5]) { const p = B.MeshBuilder.CreateBox('ap', { width: 0.12, height: 2.6, depth: 0.12 }, s); p.position.set(sx * 1.2, 1.3, sz); p.parent = ar; p.material = arMat; }
  const arch = B.MeshBuilder.CreateTorus('arch', { diameter: 2.4, thickness: 0.12, tessellation: 24 }, s); arch.rotation.x = Math.PI / 2; arch.rotation.z = Math.PI / 2; arch.scaling.set(1, 1, 1); arch.position.y = 2.6; arch.parent = ar; arch.material = arMat;
  const vines = B.MeshBuilder.CreateTorus('vine', { diameter: 2.4, thickness: 0.3, tessellation: 24 }, s); vines.rotation.copyFrom(arch.rotation); vines.position.y = 2.62; vines.parent = ar; vines.material = pbr('leafMatC');
  // flower beds along the house
  for (let i = 0; i < 2; i++) { const bed = B.MeshBuilder.CreateBox('bed', { width: 6, height: 0.35, depth: 1.2 }, s); bed.position.set(i ? 6 : -6, 0.15, -16.4); bed.parent = w.root; bed.material = pbr('soil', { color: '#4a3324', rough: 1 }); }
}

function buildWell(w) {
  const s = G.scene; const W = new B.TransformNode('well', s); W.parent = w.root; const y = meadowHeight(P.well.x, P.well.z); W.position.set(P.well.x, y, P.well.z);
  const ring = B.MeshBuilder.CreateTorus('wr', { diameter: 1.9, thickness: 0.45, tessellation: 24 }, s); ring.position.y = 0.6; ring.scaling.y = 2.4; ring.parent = W; ring.material = pbr('rockMat'); addShadowCaster(ring);
  const inner = B.MeshBuilder.CreateDisc('wi', { radius: 0.8 }, s); inner.rotation.x = Math.PI / 2; inner.position.y = 0.5; inner.parent = W; inner.material = pbr('wellWater', { color: '#0b1d2a', rough: 0.05 });
  for (const sx of [-1, 1]) { const p = B.MeshBuilder.CreateBox('wp', { width: 0.15, height: 2.2, depth: 0.15 }, s); p.position.set(sx * 1.05, 1.2, 0); p.parent = W; p.material = pbr('houseWoodDark'); }
  const roof = B.MeshBuilder.CreateCylinder('wroof', { height: 2.6, diameter: 1.6, tessellation: 3 }, s); roof.rotation.z = Math.PI / 2; roof.rotation.y = Math.PI / 2; roof.position.y = 2.55; roof.scaling.set(1, 1, 0.6); roof.parent = W; roof.material = pbr('roofMat');
  w.addCircle(P.well.x, P.well.z, 1.2); w.cam(ring);
  // hedge arc in front of the well (from the path side)
  const hedgeMat = pbr('hedge', { color: '#4f8a3a', tex: Tex.leaves(s), uv: 3, rough: 0.95, sss: 0.3 });
  for (let i = -3; i <= 3; i++) { const a = i * 0.28 + Math.PI * 0.05; const hx = P.well.x + Math.cos(a) * 4.2, hz = P.well.z - 0.5 + Math.sin(a) * 4.2;
    const h = B.MeshBuilder.CreateIcoSphere('hg', { radius: 0.9, subdivisions: 2 }, s); h.scaling.set(1.2, 1, 1); h.position.set(hx, meadowHeight(hx, hz) + 0.6, hz); h.parent = w.root; h.material = hedgeMat; addShadowCaster(h); w.addCircle(hx, hz, 0.75); }
  w.wellNode = W;
}

function buildWaterfall(w) {
  const s = G.scene; const x = P.waterfall.x, z = P.waterfall.z;
  const cliff = w.rock(x - 9, z, 9, { sx: 0.8, sy: 1.6, sz: 1.6, lift: 1, mat: pbr('cliffMat', { tex: Tex.stone(s), uv: 3, bump: Tex.normalNoise(s, 'tNrmR'), bumpLevel: 1.4, rough: 0.92, color: '#b7aebd' }) });
  // sheet of water falling into a pool
  const fallMat = new B.StandardMaterial('fallMat', s); fallMat.diffuseTexture = Tex.normalNoise(s, 'tNrmF', 12); fallMat.diffuseTexture.vScale = 3; fallMat.emissiveColor = new B.Color3(0.55, 0.75, 0.9);
  fallMat.alpha = 0.6; fallMat.specularColor = new B.Color3(1, 1, 1); fallMat.backFaceCulling = false;
  const fall = B.MeshBuilder.CreatePlane('fall', { width: 4.5, height: 11 }, s); fall.position.set(x - 1.0, meadowHeight(x - 1, z) + 5.3, z); fall.rotation.y = Math.PI / 2; fall.parent = w.root; fall.material = fallMat;
  w.updaters.push(dt => { fallMat.diffuseTexture.vOffset -= dt * 1.6; });
  const pool = B.MeshBuilder.CreateDisc('pool', { radius: 4.5, tessellation: 32 }, s); pool.rotation.x = Math.PI / 2; pool.position.set(x + 1.5, meadowHeight(x + 1.5, z) + 0.05, z); pool.parent = w.root; pool.material = pbr('waterMat');
  w.particles('splash', { emitter: V3(x - 0.8, meadowHeight(x - 0.8, z), z), box: [0.6, 0.3, 2], cap: 220, rate: 90, c1: '#e8f6ffcc', c2: '#ffffff88', minSize: 0.15, maxSize: 0.5, life: [0.6, 1.4], d1: V3(0.5, 1.5, -0.6), d2: V3(1.5, 3, 0.6), power: [1, 2], gravity: V3(0, -6, 0) });
  // alcove behind the fall: little stone shelf with the Pink Cello
  w.alcove = V3(P.cello.x, meadowHeight(P.cello.x, P.cello.z), P.cello.z);
}

function buildYard(w) {
  const s = G.scene; const Y = new B.TransformNode('yard', s); Y.parent = w.root;
  const wood = pbr('houseWoodDark');
  // ring of posts
  for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; if (Math.abs(Math.sin(a)) > 0.92 && Math.cos(a) > -0.2 && Math.sin(a) < 0) continue; if (Math.abs(a - Math.PI * 1.5) < 0.3 || Math.abs(a - Math.PI * 0.5) < 0.3) continue;
    const x = P.yard.x + Math.cos(a) * 12, z = P.yard.z + Math.sin(a) * 10; const p = B.MeshBuilder.CreateCylinder('yp', { height: 1.2, diameter: 0.22, tessellation: 8 }, s); p.position.set(x, meadowHeight(x, z) + 0.55, z); p.parent = Y; p.material = wood; addShadowCaster(p); w.addCircle(x, z, 0.2); }
  // practice drums
  const drumMat = pbr('drumMat', { color: '#7a1236', rough: 0.45, clear: 0.6 }); const skin = pbr('skinMat', { color: '#f4ead8', rough: 0.8 });
  w.drums = P.drums.map((d, i) => { const n = new B.TransformNode('drum' + i, s); n.parent = Y; n.position.set(d.x, meadowHeight(d.x, d.z), d.z);
    const body = B.MeshBuilder.CreateCylinder('db', { height: 0.9, diameter: 0.9, tessellation: 24 }, s); body.metadata = { dynamic: true }; body.position.y = 0.45; body.parent = n; body.material = drumMat; addShadowCaster(body);
    const top = B.MeshBuilder.CreateCylinder('dt', { height: 0.03, diameter: 0.86, tessellation: 24 }, s); top.position.y = 0.91; top.parent = n; top.material = skin;
    w.addCircle(d.x, d.z, 0.5); return { node: n, body, hits: 0, pos: n.position.clone().add(V3(0, 0.7, 0)) }; });
  // golden bells on tall posts
  const gold = pbr('bellGold', { color: '#ffcf5a', metal: 1, rough: 0.2 });
  w.bells = P.bells.map((b, i) => { const n = new B.TransformNode('bell' + i, s); n.parent = Y; const y = meadowHeight(b.x, b.z); n.position.set(b.x, y, b.z);
    const post = B.MeshBuilder.CreateBox('bp', { width: 0.18, height: 3.2, depth: 0.18 }, s); post.position.y = 1.6; post.parent = n; post.material = wood; addShadowCaster(post);
    const arm = B.MeshBuilder.CreateBox('ba', { width: 0.9, height: 0.12, depth: 0.12 }, s); arm.position.set(0.35, 3.1, 0); arm.parent = n; arm.material = wood;
    const bell = B.MeshBuilder.CreateCylinder('bell', { height: 0.55, diameterTop: 0.18, diameterBottom: 0.6, tessellation: 24 }, s); bell.metadata = { dynamic: true }; bell.position.set(0.65, 2.75, 0); bell.parent = n; bell.material = gold; addShadowCaster(bell);
    w.addCircle(b.x, b.z, 0.25); return { node: n, bell, rung: false, pos: V3(b.x + 0.65, y + 2.75, b.z) }; });
  // merchant stall
  const st = new B.TransformNode('stall', s); st.parent = w.root; st.position.set(P.merchant.x + 1.4, meadowHeight(P.merchant.x, P.merchant.z), P.merchant.z - 0.6);
  const cloth = pbr('stallCloth', { color: '#6b2a7a', rough: 0.9, sheen: 0.8, backface: false });
  for (const sx of [-1, 1]) for (const sz of [-0.8, 0.8]) { const p = B.MeshBuilder.CreateBox('sp', { width: 0.12, height: 2.4, depth: 0.12 }, s); p.position.set(sx * 1.3, 1.2, sz); p.parent = st; p.material = wood; }
  const roof = B.MeshBuilder.CreateBox('sr', { width: 3, height: 0.08, depth: 2.2 }, s); roof.position.y = 2.45; roof.rotation.x = 0.12; roof.parent = st; roof.material = cloth;
  const counter = B.MeshBuilder.CreateBox('sc', { width: 2.6, height: 0.9, depth: 0.7 }, s); counter.position.set(0, 0.45, 0.4); counter.parent = st; counter.material = wood; addShadowCaster(counter);
  w.addBox(st.position.x, st.position.z + 0.4, 1.3, 0.45);
  const potCols = ['#ff4fa3', '#29e0ff', '#ffcf5a', '#9a4dff'];
  if (!G.P.lite) { for (let i = 0; i < 4; i++) { const pot = B.MeshBuilder.CreateSphere('pot', { diameter: 0.22 }, s); pot.position.set(-0.9 + i * 0.6, 1.0, 0.4); pot.parent = st; pot.material = glowMat('potGlow' + i, potCols[i], 1.3); } }
  else { // LOW (no glow layer): the 4 glowing pots are one mesh, colour per vertex (same unlit colour = clamp(colour x 1.3)); 4 draws -> 1
    const pots = potCols.map((c, i) => { const pot = B.MeshBuilder.CreateSphere('pot', { diameter: 0.22 }, s); pot.position.set(-0.9 + i * 0.6, 1.0, 0.4); pot.parent = st;
      const k = B.Color3.FromHexString(c).scale(1.3); const n = pot.getTotalVertices(); const vc = new Float32Array(n * 4); for (let j = 0; j < n; j++) vc.set([Math.min(1, k.r), Math.min(1, k.g), Math.min(1, k.b), 1], j * 4); pot.setVerticesData(B.VertexBuffer.ColorKind, vc); return pot; });
    const pm = B.Mesh.MergeMeshes(pots, true, true); if (pm) { pm.name = 'pots'; pm.setParent(st); pm.material = glowMat('potGlowV', '#ffffff', 1); pm.useVertexColors = true; pm.isPickable = false; } }
  // health pack on a crate
  const crate = B.MeshBuilder.CreateBox('crate', { size: 0.7 }, s); crate.position.set(P.healthPack.x, meadowHeight(P.healthPack.x, P.healthPack.z) + 0.35, P.healthPack.z); crate.parent = w.root; crate.material = pbr('houseWood'); addShadowCaster(crate); w.addCircle(P.healthPack.x, P.healthPack.z, 0.45);
}

function buildPortal(w) {
  const s = G.scene; const c = P.portal; const y = meadowHeight(c.x, c.z); c.y = y;
  const stoneMat = pbr('portalStone', { tex: Tex.stone(s), uv: 1, bump: Tex.normalNoise(s, 'tNrmR'), bumpLevel: 1.3, rough: 0.9, color: '#a89fb4' });
  const runeMat = glowMat('runeMat', '#b06cff', 1.2);
  w.portalStones = [];
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const x = c.x + Math.cos(a) * 6, z = c.z + Math.sin(a) * 6;
    const st = B.MeshBuilder.CreateBox('ps', { width: 1.1, height: 3.6 + (i % 3) * 0.5, depth: 0.7 }, s);
    const p = st.getVerticesData('position'); for (let j = 0; j < p.length; j += 3) { const n = fbm2(p[j] * 2 + i, p[j + 1] + p[j + 2] * 2, 2, 2); p[j] *= 0.85 + n * 0.3; p[j + 2] *= 0.85 + n * 0.3; } st.setVerticesData('position', p); st.createNormals(true);
    st.position.set(x, y + 1.6, z); st.rotation.y = -a + Math.PI / 2; st.rotation.z = (Math.random() - 0.5) * 0.08; st.material = stoneMat; st.parent = w.root; addShadowCaster(st); w.cam(st);
    const rune = B.MeshBuilder.CreatePlane('rune', { width: 0.3, height: 1.6 }, s); rune.parent = st; rune.position.z = -0.36; rune.material = runeMat;
    w.addCircle(x, z, 0.6); w.portalStones.push(st); w._runes = (w._runes || []).concat(rune); }
  // unparent the runes (world transform kept) so stones and runes each merge into one mesh (2 draw calls, not 18)
  for (const r of w._runes) r.setParent(w.root);
  // the portal surface: swirling disc (black <-> purple)
  B.Effect.ShadersStore.rthPortalVertexShader = `precision highp float; attribute vec3 position; attribute vec2 uv; uniform mat4 worldViewProjection; varying vec2 vUV; void main(){ vUV=uv; gl_Position=worldViewProjection*vec4(position,1.); }`;
  B.Effect.ShadersStore.rthPortalFragmentShader = `precision highp float; varying vec2 vUV; uniform float time; uniform vec3 colA; uniform vec3 colB; uniform float power;
    void main(){ vec2 p=vUV*2.-1.; float r=length(p); if(r>1.) discard; float a=atan(p.y,p.x); float sw=sin(a*5.+r*14.-time*3.)*.5+.5; float sw2=sin(a*3.-r*9.+time*2.)*.5+.5;
    vec3 c=mix(colA,colB,sw*sw2); float edge=smoothstep(1.,.75,r); float core=smoothstep(.5,0.,r); c+=colB*core*0.6*power; gl_FragColor=vec4(c*(0.6+power),edge*(0.65+0.35*power)); }`;
  const disc = B.MeshBuilder.CreateDisc('portalDisc', { radius: 3.2, tessellation: 64, sideOrientation: B.Mesh.DOUBLESIDE }, s); disc.position.set(c.x, y + 3.3, c.z); disc.parent = w.root;
  const pm = new B.ShaderMaterial('portalMat', s, { vertex: 'rthPortal', fragment: 'rthPortal' }, { attributes: ['position', 'uv'], uniforms: ['worldViewProjection', 'time', 'colA', 'colB', 'power'], needAlphaBlending: true });
  pm.backFaceCulling = false; pm.alphaMode = B.Engine.ALPHA_COMBINE; disc.material = pm; disc.isPickable = false;
  w.portal = { disc, mat: pm, state: 'dormant', power: 0.1 };
  const setPortal = (state) => { w.portal.state = state;
    const cols = { dormant: ['#120a1c', '#3a2a55', 0.1], black: ['#000000', '#1a0626', 0.4], purple: ['#2a0a4a', '#c04dff', 1.0] }[state];
    pm.setColor3('colA', B.Color3.FromHexString(cols[0])); pm.setColor3('colB', B.Color3.FromHexString(cols[1])); w.portal.power = cols[2];
    disc.scaling.setAll(state === 'dormant' ? 0.0001 : 1); };
  w.setPortal = setPortal; setPortal('dormant');
  const pLight = new B.PointLight('portalL', V3(c.x, y + 2, c.z), s); pLight.diffuse = new B.Color3(0.7, 0.3, 1); pLight.intensity = 0; pLight.range = 16; pLight.range = 18; pLight.parent = w.root;
  w.updaters.push((dt, t) => { pm.setFloat('time', t); pm.setFloat('power', w.portal.power); pLight.intensity = w.portal.state === 'purple' ? 2.5 + Math.sin(t * 3) : w.portal.state === 'black' ? 0.3 : (Math.sin(t * 0.7) > 0.97 ? 0.8 : 0);
    runeMat.emissiveColor = B.Color3.FromHexString(w.portal.state === 'purple' ? '#d07bff' : '#7a3cc0').scale(w.portal.state === 'dormant' ? (Math.sin(t * 0.7) > 0.97 ? 1.5 : 0.35) : 1.6); });
  w.portalParticles = w.particles('portalP', { emitter: V3(c.x, y + 0.2, c.z), box: [4, 0.2, 4], cap: 200, rate: 0, c1: '#c04dffff', c2: '#ff4fd8ff', minSize: 0.08, maxSize: 0.22, life: [1.5, 3], d1: V3(-0.2, 1, -0.2), d2: V3(0.2, 2, 0.2), power: [0.5, 1.4] });
}

function lampPost(w, p) {
  const s = G.scene; const y = meadowHeight(p.x, p.z); const n = new B.TransformNode('lamp', s); n.parent = w.root; n.position.set(p.x, y, p.z);
  const post = B.MeshBuilder.CreateCylinder('lp', { height: 2.6, diameterTop: 0.08, diameterBottom: 0.16 }, s); post.position.y = 1.3; post.parent = n; post.material = pbr('iron', { color: '#2b2433', metal: 0.8, rough: 0.4 });
  const l = makeLantern('#7ad7ff'); l.root.parent = n; l.root.position.y = 2.7; l.light.intensity = 0; w.addCircle(p.x, p.z, 0.2);
  return { node: n, lantern: l, lit: false, light() { this.lit = true; l.light.intensity = 1.6; l.root.getChildMeshes()[1].material = glowMat('cpOn', '#7ad7ff', 2.5); } };
}
function heartShrine(w, p) {
  const s = G.scene; const y = meadowHeight(p.x, p.z); const n = new B.TransformNode('shrine', s); n.parent = w.root; n.position.set(p.x, y, p.z);
  const base = B.MeshBuilder.CreateCylinder('sb', { height: 0.9, diameterTop: 0.7, diameterBottom: 1.0, tessellation: 8 }, s); base.position.y = 0.45; base.parent = n; base.material = pbr('portalStone');
  const heart = B.MeshBuilder.CreateSphere('sh', { diameter: 0.4 }, s); heart.position.y = 1.25; heart.parent = n; heart.material = glowMat('shrineGlow', '#ff4fa3', 1.8); w.addCircle(p.x, p.z, 0.5);
  w.updaters.push((dt, t) => { heart.position.y = 1.25 + Math.sin(t * 2) * 0.08; heart.rotation.y += dt; });
  return { node: n, used: false };
}

function butterflies(w, n) {
  const s = G.scene; const cols = ['#ff7ad9', '#ffd84d', '#9ad7ff', '#c58bff']; const list = [];
  // wings are instances of one plane per colour and side: hardware-instanced, 8 draw calls for the whole swarm
  // LOW (no glow layer): one template per side, colour per instance (instanced colour buffer x a white unlit material:
  // the same 0.9 x colour as before) -> 2 draw calls for the swarm instead of 8 (perf pass 2026-12-04)
  const lite = G.P.lite; if (lite) n = Math.min(n, 6);
  const tpl = {}; const wingTpl = (ci, sg) => { const k = (lite ? 0 : ci) + ':' + sg; if (tpl[k]) return tpl[k];
    const p = B.MeshBuilder.CreatePlane('wingT', { width: 0.14, height: 0.11, sideOrientation: B.Mesh.DOUBLESIDE }, s); p.bakeTransformIntoVertices(B.Matrix.Translation(sg * 0.07, 0, 0)); p.material = lite ? glowMat('bfmV', '#ffffff', 0.9) : glowMat('bfm' + ci, cols[ci], 0.9); p.parent = w.root; p.isVisible = false; p.isPickable = false; p.metadata = { dynamic: true, instancedTemplate: true };
    if (lite) { p.registerInstancedBuffer('color', 4); p.instancedBuffers.color = new B.Color4(1, 1, 1, 1); } return (tpl[k] = p); };
  for (let i = 0; i < n; i++) { const b = new B.TransformNode('bf', s); b.parent = w.root;
    const wings = [-1, 1].map(sg => { const p = wingTpl(i % 4, sg).createInstance('wing'); p.parent = b; p.rotation.x = Math.PI / 2; p.isPickable = false; if (lite) { const c = B.Color3.FromHexString(cols[i % 4]); p.instancedBuffers.color = new B.Color4(c.r, c.g, c.b, 1); } return p; });
    const home = V3((Math.random() - 0.5) * 60, 0, 10 + Math.random() * 50); list.push({ b, wings, home, ph: Math.random() * 10 }); }
  w.updaters.push((dt, t) => { for (const f of list) { const k = t * 0.4 + f.ph; const x = f.home.x + Math.sin(k) * 3, z = f.home.z + Math.cos(k * 0.7) * 3; f.b.position.set(x, meadowHeight(x, z) + 0.8 + Math.sin(k * 3) * 0.3, z); f.b.rotation.y = k;
    const fl = Math.sin(t * 22 + f.ph) * 1.1; f.wings[0].rotation.z = fl; f.wings[1].rotation.z = -fl; } });
}

function foreshadowing(w) {
  const s = G.scene;
  // dragon-shaped constellation (shimmers high in the sky)
  const pts = [[0, 0], [1, 0.3], [2, 0.2], [3, 0.6], [4, 0.5], [4.6, 1.1], [5.3, 1.0], [2.2, 1.3], [1.6, 2.1], [2.6, 1.0], [2.8, -0.6], [3.6, -0.8], [-0.8, -0.3], [-1.5, 0.1]];
  const starMat = glowMat('constStar', '#ffd6ff', 3); const cons = new B.TransformNode('constellation', s); cons.parent = w.root;
  pts.forEach(([x, y]) => { const st = B.MeshBuilder.CreateSphere('cs', { diameter: 2.2, segments: 6 }, s); st.position.set(x * 20 - 50, y * 20 + 330, 600); st.parent = cons; st.material = starMat; st.applyFog = false; });
  w.updaters.push((dt, t) => { starMat.alpha = 0.15 + Math.max(0, Math.sin(t * 0.25)) * 0.55; });
  w.constellation = cons;
  // whale-shaped cloud drifting overhead is placed by main once the whale model is loaded (w.whaleCloud)
  // a shadowy figure between distant trees
  const fig = B.MeshBuilder.CreateCapsule('shadowFig', { height: 2.1, radius: 0.32 }, s); fig.position.set(-36, meadowHeight(-36, 66) + 1.05, 66); fig.parent = w.root; fig.material = pbr('shadowFigMat', { color: '#050208', rough: 1 });
  const eyeM = glowMat('figEyes', '#ff2a2a', 3); for (const sx of [-0.09, 0.09]) { const e = B.MeshBuilder.CreateSphere('fe', { diameter: 0.06 }, s); e.parent = fig; e.position.set(sx, 0.75, 0.3); e.material = eyeM; }
  w.shadowFigure = fig;
}
