// ROAD TO HER: Levels 3-369 (9 realms x 41, js/levels-data.js), added 2026-12-07 by Hark. Levels 1-2 stay hand-made in realm1.js.
// One builder, nine realm kits (README 5.2 "How every level is built"): open start -> fork into two lanes -> rest stop (checkpoint
// lamp + heart shrine + Merchant) -> side pocket (landmark obelisk + chest + guard) -> final hub -> exit portal, or the arena on
// guardian (21) and boss (41) levels. Continuous walkable ground; jumps only open optional routes. Hazards are ground pools beside
// the lanes (half a heart, back to safe ground), never on the path. Sky / cosmic / shadow floors end in a soft drop with glowing rails;
// a fall puts you back on the path. Story text comes from levels-data.js (README quotes); nothing new is invented here.
import { World, makeLantern } from './world.js';
import { applyLook } from './lighting.js';
import { G, Tex, pbr, glowMat, spriteMat, fbm2, addShadowCaster, setSky, refreshEnv, grade, terrSubdiv } from './gfx.js';
import { FX, Enemy, makeChest, makeHooded, makeKitten } from './entities.js';
import { artTex, rng, rockBlock } from './meadow-training.js';
import { pineTemplate, buildStonePath, buildPathLanterns, buildTreeline } from './meadow-scenery.js';
import { levelSpec, REALMS } from './levels-data.js';
import { loadFresno, buildFresno, pickHome, faceOf } from './fresno.js'; import { buildYale, skyMobs, darkness } from './yale.js'; import { buildDayton } from './dayton.js'; import { loadFresnoStreet, buildFresnoStreet } from './fresnostreet.js'; // real poles, lights, signs, driveways (Mapillary, owner 2026-12-08) // the real Fresno map (owner 2026-12-07 5:18 PM PT)
import { planLagoons, carveLagoons, buildLagoons, shoreProps, openWater, SUNKEN } from './sunken.js'; // Sunken World lagoons + real swimming (2026-12-13)
import { houseBeacons, fresnoEggs } from './fresnoextras.js';
import { buildShadowDrive } from './shadowdrive.js'; // Shadow City driving: the parked Neon Ride (2026-12-13)
import { cosmicArt, kingdomArt, cosmicPathMat } from './realmart.js'; // cosmic + kingdom art passes (owner log 158, 2026-12-16)
import { templeArt, shadowArt, dragonArt, forestArt } from './realmart2.js'; // forgotten / shadow / dragon art passes (README 159, 2026-12-16)
import { buildSkybound } from './skybound.js'; // Skybound gliding + air currents (2026-12-13)
import { biomeLook, biomeHeight, biomeProps, INTERIOR, NO_GRASS, BIOME_FOG } from './biomes.js';
import { levelAtmosphere, scatterFerns } from './graphics-pipeline.js';   // owner log 153: IBL / sky light / motes per level // every level its own little world (owner 2026-12-07 4:19 PM PT)
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
function smooth(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
function distPoly(x, z, poly) { let best = 1e9; for (let i = 0; i < poly.length - 1; i++) { const a = poly[i], b = poly[i + 1]; const abx = b[0] - a[0], abz = b[1] - a[1]; let t = ((x - a[0]) * abx + (z - a[1]) * abz) / (abx * abx + abz * abz || 1); t = Math.max(0, Math.min(1, t)); const dx = x - (a[0] + abx * t), dz = z - (a[1] + abz * t); best = Math.min(best, dx * dx + dz * dz); } return Math.sqrt(best); }
const hex = c => B.Color3.FromHexString(c);
const mix = (a, b, k) => a.map((v, i) => v * (1 - k) + b[i] * k);
const VOID_KITS = new Set(['sky', 'cosmic', 'shadow']);
const isVoid = L => { const b = L.biome || 'realm'; return (VOID_KITS.has(L.R.kit) && ['realm', 'spirit', 'mirror', 'nebula'].includes(b)) || b === 'nebula'; };

// ---------------- layout ----------------
export function makeLayout(L) {
  const r = rng(L.seed); const side = r() < 0.5 ? -1 : 1; const bulge = 11 + r() * 6, w1 = (r() - 0.5) * 8, w2 = (r() - 0.5) * 8;
  const arena = L.kind !== 'level';
  const P = { start: V3(0, 0, 0), fork: V3(w1 * 0.3, 0, 34), rest: V3(0, 0, 82), hub: V3(w2 * 0.4, 0, 136), exit: V3(0, 0, arena ? 176 : 160), arena: V3(0, 0, 168) };
  P.checkpoint = V3(P.rest.x - 3.5, 0, P.rest.z - 1); P.shrine = V3(P.rest.x - 5.5, 0, P.rest.z + 0.5); P.merchant = V3(P.rest.x + 5, 0, P.rest.z - 3); P.traveler = V3(P.rest.x + 4.5, 0, P.rest.z + 4);
  P.pocket = V3(P.rest.x + side * 26, 0, P.rest.z + 12); P.obelisk = P.pocket.add(V3(-side * 2.5, 0, 2)); P.chest = P.pocket.add(V3(side * 2, 0, 3));
  P.keeper = V3(-4.5, 0, 9); P.shard = V3(5, 0, 12); P.whaleCall = V3(3, 0, 3);
  const lane = s => [[P.fork.x, P.fork.z], [s * bulge + w1, 46], [s * (bulge + 2) + w2 * 0.5, 60], [s * bulge * 0.7, 72], [P.rest.x, P.rest.z]];
  P.paths = [[[0, -8], [0, 14], [w1 * 0.4, 24], [P.fork.x, P.fork.z]], lane(-1), lane(1), [[P.rest.x, P.rest.z], [w2 * 0.3, 100], [w2, 118], [P.hub.x, P.hub.z], [P.hub.x * 0.5, 150], [P.exit.x, P.exit.z]], [[P.rest.x, P.rest.z], [P.pocket.x * 0.5, P.pocket.z - 4], [P.pocket.x, P.pocket.z]]];
  if (arena) P.paths[3].push([P.arena.x, P.arena.z]);
  P.lanes = [lane(-1), lane(1)]; P.side = side;
  return P;
}

// ---------------- terrain ----------------
function heightFor(L, P) {
  const kit = L.R.kit; const sd = L.realm * 17 + (L.i % 7); const voidKit = isVoid(L);
  const rough = kit === 'city' ? 0.6 : kit === 'sea' ? 2.2 : kit === 'temple' ? 3.2 : 4.2;
  return (x, z) => {
    let h = fbm2(x * 0.03, z * 0.03, sd, 4) * rough * 1.6 - rough * 0.5 + fbm2(x * 0.1, z * 0.1, sd + 3, 2) * 0.5;
    const dp = Math.min(...P.paths.map(p => distPoly(x, z, p)));
    const base = fbm2(x * 0.02, z * 0.02, sd + 9, 3) * 1.2; h = h * smooth(3, 11, dp) + (1 - smooth(3, 11, dp)) * base;
    for (const c of [P.rest, P.hub, P.pocket]) { const d = Math.hypot(x - c.x, z - c.z); h = h * smooth(6, 12, d) + (1 - smooth(6, 12, d)) * base; }
    if (L.kind !== 'level') { const d = Math.hypot(x - P.arena.x, z - P.arena.z); h = h * smooth(16, 24, d) + (1 - smooth(16, 24, d)) * 0.4; }
    if (voidKit) h -= smooth(17, 24, dp) * 30 * (L.kind !== 'level' ? smooth(22, 28, Math.hypot(x - P.arena.x, z - P.arena.z)) : 1); // soft drop at the plateau edge
    else h += smooth(16, 34, dp) * (kit === 'city' ? 0.5 : kit === 'sea' ? 5 : 7); // valley walls rise outside the play space
    if (L.biome && L.biome !== 'realm') h = biomeHeight(L, h, dp, x, z, P);
    return h;
  };
}

// ---------------- the realm kits: props that give each realm its look ----------------
function kitProps(w, L, P, H, clear, r) {
  const s = G.scene, R = L.R, kit = R.kit, root = new B.TransformNode('kit', s); root.parent = w.root; const lite = G.P.lite;
  const own = (m, mat, x, y, z) => { m.position.set(x, y, z); m.material = mat; m.parent = root; m.receiveShadows = true; return m; };
  const scatter = (n, minD, maxD, fn) => { let k = 0; for (let t = 0; t < n * 12 && k < n; t++) { const x = (r() - 0.5) * 150, z = -20 + r() * 210; const dp = Math.min(...P.paths.map(p => distPoly(x, z, p))); if (dp < minD || dp > maxD || clear(x, z)) continue; fn(x, z, dp); k++; } };
  const stone = pbr('lvStone' + R.id, { tex: Tex.stone(s).clone(), uv: 1.4, color: kit === 'temple' ? '#8fb0a0' : kit === 'kingdom' ? '#e0d0b0' : kit === 'dragon' ? '#e8c8d0' : '#c8c0b8', rough: 0.9 });
  const accent = glowMat('lvAccent' + R.id, R.accent, 1.4);
  const treeN = kit === 'sky' ? (lite ? 50 : 80) : kit === 'kingdom' ? (lite ? 70 : 110) : (lite ? 150 : G.preset === 'MEDIUM' ? 220 : 300);
  if (kit === 'forest' || kit === 'temple' || kit === 'dragon' || kit === 'sky' || kit === 'kingdom') {
    const opts = kit === 'kingdom' ? [{ h: 9, crown: 3.4, leaf: R.leaf[0] }] : kit === 'sky' ? [{ h: 7, crown: 3.6, leaf: R.leaf[0] }, { h: 6, crown: 3, leaf: R.leaf[1] }] : [{ h: 15, crown: 5.4, trunk: 1, leaf: R.leaf[0] }, { h: 11, crown: 4.2, trunk: 0.8, leaf: R.leaf[1] }, { h: 9, crown: 3.6, leaf: R.leaf[2] }];
    const tpls = opts.map((o, k) => { const t = w.treeTemplate('LV' + R.id + '_' + k, Object.assign({ leafKey: 'LV' + R.id + '_' + k }, o)); t.parent = w.root; return t; });
    if (kit === 'kingdom' || kit === 'forest') { const pt = pineTemplate('LVP' + R.id, { h: kit === 'kingdom' ? 13 : 15, r: kit === 'kingdom' ? 1.6 : 4 }); pt.parent = w.root; tpls.push(pt); }
    scatter(treeN, 6.5, 42, (x, z) => w.placeTree(tpls[Math.floor(r() * tpls.length)], x, z, 0.75 + r() * 0.6));
  }
  if (kit === 'forest') { // glowing mushrooms + mossy rocks
    const capM = glowMat('lvMush', R.accent, 1.3); const caps = []; scatter(lite ? 50 : 90, 2, 10, (x, z) => caps.push(B.Matrix.Compose(V3(0.5, 0.4, 0.5), B.Quaternion.Identity(), V3(x, H(x, z) + 0.2, z))));
    const cm = B.MeshBuilder.CreateSphere('lvCaps', { diameter: 1, slice: 0.5, segments: 6 }, s); cm.material = capM; cm.parent = root; const buf = new Float32Array(Math.max(1, caps.length) * 16); caps.forEach((m, i) => m.copyToArray(buf, i * 16)); cm.thinInstanceSetBuffer('matrix', buf, 16, true); cm.isPickable = false;
    scatter(18, 4, 14, (x, z) => w.rock(x, z, 0.6 + r() * 1.3, { mat: pbr('mossRock', { tex: Tex.moss(s), uv: 2, rough: 0.95 }) }));
  }
  if (kit === 'kingdom') { // ruined walls, towers with banners, columns
    const bannerM = pbr('lvBanner', { color: '#7a1a3a', rough: 0.85, backface: false }); const roofM = pbr('lvRoof', { color: '#4a3a6a', rough: 0.7 });
    scatter(lite ? 8 : 12, 8, 22, (x, z) => { const y = H(x, z), len = 4 + r() * 6, ht = 1.5 + r() * 3; const m = own(B.MeshBuilder.CreateBox('ruinWall', { width: len, height: ht, depth: 0.8 }, s), stone, x, y + ht / 2 - 0.3, z); m.rotation.y = r() * 3; w.addBox(x, z, len / 2, 0.4, -m.rotation.y); w.cam(m); });
    scatter(lite ? 5 : 8, 12, 40, (x, z) => { const y = H(x, z), ht = 8 + r() * 8; own(B.MeshBuilder.CreateCylinder('tower', { height: ht, diameter: 3.2, tessellation: 10 }, s), stone, x, y + ht / 2 - 0.5, z); own(B.MeshBuilder.CreateCylinder('towerRoof', { height: 3, diameterTop: 0, diameterBottom: 4, tessellation: 10 }, s), roofM, x, y + ht + 1, z);
      const b = own(B.MeshBuilder.CreatePlane('banner', { width: 1, height: 2.6, sideOrientation: B.Mesh.DOUBLESIDE }, s), bannerM, x, y + ht * 0.7, z - 1.65); b.rotation.y = Math.PI; w.addCircle(x, z, 1.6); });
    scatter(16, 3, 9, (x, z) => { const y = H(x, z), ht = 2 + r() * 2.5; own(B.MeshBuilder.CreateCylinder('column', { height: ht, diameter: 0.7, tessellation: 10 }, s), stone, x, y + ht / 2, z); w.addCircle(x, z, 0.4); });
  }
  if (kit === 'sky') { // floating islands, cloud sea, puffy clouds, windmills
    const cloudM = pbr('lvCloud', { color: '#ffffff', rough: 1, emissive: '#e8e0f0', ei: 0.55 }); const earthM = pbr('lvIslandRock', { tex: Tex.stone(s).clone(), uv: 1.2, color: '#c8a8a0', rough: 0.95 }); const grassTop = pbr('lvIslandTop', { color: '#7fc890', rough: 0.95 });
    const sea = own(B.MeshBuilder.CreateGround('cloudSea', { width: 700, height: 700 }, s), pbr('lvCloudSea', { color: '#fff4fa', rough: 1, emissive: '#f0e4f4', ei: 0.6 }), 0, -24, 90); sea.isPickable = false;
    for (let k = 0; k < (lite ? 8 : 14); k++) { const a = r() * 6.28, d = 45 + r() * 60, x = Math.cos(a) * d, z = 80 + Math.sin(a) * d * 1.3, y = -6 + r() * 26, sz = 4 + r() * 8;
      own(B.MeshBuilder.CreateCylinder('island', { height: sz * 1.4, diameterTop: sz * 2, diameterBottom: 0.3, tessellation: 9 }, s), earthM, x, y - sz * 0.7, z); own(B.MeshBuilder.CreateCylinder('islandTop', { height: 0.5, diameter: sz * 2.05, tessellation: 9 }, s), grassTop, x, y, z); }
    for (let k = 0; k < (lite ? 10 : 18); k++) { const x = (r() - 0.5) * 260, z = -40 + r() * 280, y = -14 + r() * 8; const c = own(B.MeshBuilder.CreateSphere('cloud', { diameter: 10 + r() * 12, segments: 6 }, s), cloudM, x, y, z); c.scaling.y = 0.45; c.isPickable = false; }
    scatter(4, 9, 16, (x, z) => { const y = H(x, z); own(B.MeshBuilder.CreateCylinder('windmill', { height: 6, diameterTop: 1.2, diameterBottom: 2, tessellation: 8 }, s), stone, x, y + 3, z); const bl = own(B.MeshBuilder.CreateBox('blades', { width: 6, height: 0.5, depth: 0.1 }, s), pbr('lvSail', { color: '#fff0f4', rough: 0.8 }), x, y + 5.6, z - 1.1); bl.metadata = { dynamic: true }; const bl2 = bl.clone('blades2'); bl2.rotation.z = Math.PI / 2; bl2.parent = bl; bl2.position.set(0, 0, 0); w.updaters.push(dt => { bl.rotation.z += dt * 0.6; }); w.addCircle(x, z, 1); });
  }
  if (kit === 'city') { // building blocks with neon windows, street lamps, neon signs
    const winTex = artTex('lvWindows' + R.id, 256, (c, S) => { c.fillStyle = '#1a1424'; c.fillRect(0, 0, S, S); const Q = rng(31); for (let y = 8; y < S; y += 24) for (let x = 8; x < S; x += 20) { const on = Q() < 0.55; c.fillStyle = on ? ['#ffd27a', '#ff7ad9', '#7ad7ff', '#ffb0e0'][(Q() * 4) | 0] : '#2a2236'; c.fillRect(x, y, 12, 14); } });
    const bM = pbr('lvBuilding', { tex: winTex, rough: 0.6, emissive: '#ffffff', ei: 0.0 }); bM.emissiveTexture = winTex; bM.emissiveColor = new B.Color3(0.9, 0.9, 0.9); bM.metadata = Object.assign(bM.metadata || {}, { glowLow: true });   // pass 2: lit windows join the LOW+ glow layer (MEDIUM+ get them from bloom)
    const neon = ['#ff4fd8', '#29e0ff', '#ffcf5a', '#b06cff'].map((c, k) => glowMat('lvNeon' + k, c, 2));
    scatter(lite ? 26 : 40, 7.5, 30, (x, z) => { const y = H(x, z), wd = 5 + r() * 6, dd = 5 + r() * 6, ht = 8 + r() * 22; const b = own(B.MeshBuilder.CreateBox('building', { width: wd, height: ht, depth: dd }, s), bM, x, y + ht / 2 - 0.3, z);
      const uv = b.getVerticesData('uv'); for (let k = 0; k < uv.length; k += 2) { uv[k] *= wd / 6; uv[k + 1] *= ht / 6; } b.setVerticesData('uv', uv); w.addBox(x, z, wd / 2, dd / 2); w.cam(b);
      if (r() < 0.6) { const sg = own(B.MeshBuilder.CreatePlane('neonSign', { width: 2.2, height: 0.7, sideOrientation: B.Mesh.DOUBLESIDE }, s), neon[(r() * 4) | 0], x, y + 3 + r() * 4, z - dd / 2 - 0.05); sg.isPickable = false; } });
    const lampM = pbr('iron', { color: '#2b2433', metal: 0.8, rough: 0.4 });
    for (const poly of P.paths) for (let k = 0; k < poly.length - 1; k++) { const [a, b] = [poly[k], poly[k + 1]]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 6; t < len; t += 16) { const x = a[0] + (b[0] - a[0]) * t / len + 2.6, z = a[1] + (b[1] - a[1]) * t / len; if (clear(x, z)) continue; const y = H(x, z);
      own(B.MeshBuilder.CreateCylinder('streetLamp', { height: 3.6, diameter: 0.12, tessellation: 6 }, s), lampM, x, y + 1.8, z); own(B.MeshBuilder.CreateSphere('lampGlow', { diameter: 0.4, segments: 6 }, s), accent, x, y + 3.65, z); w.addCircle(x, z, 0.15); } }
  }
  if (kit === 'sea') { // seabed: coral, kelp, ruin columns, light shafts; the realm reads as underwater, you walk on the floor
    const coralM = R.leaf.map((c, k) => pbr('lvCoral' + k, { color: c, rough: 0.7, emissive: c, ei: 0.18 })); const kelpM = pbr('lvKelp', { color: '#2f8a5a', rough: 0.8, backface: false });
    scatter(lite ? 40 : 70, 2.5, 22, (x, z) => { const y = H(x, z), k = (r() * coralM.length) | 0; const m = own(B.MeshBuilder.CreateCylinder('coral', { height: 0.8 + r() * 1.6, diameterTop: 0.5 + r() * 0.8, diameterBottom: 0.15, tessellation: 7 }, s), coralM[k], x, y + 0.5, z); m.rotation.z = (r() - 0.5) * 0.5; });
    // 2026-12-13 Sunken art pass (js/sunken.js): kelp now grows only in the lagoons (thin instances); the dry Storm Shore gets a wreck + lighthouse
    if (L.biome && L.biome !== 'realm') { const kelp = []; scatter(lite ? 30 : 60, 3, 25, (x, z) => { const ht = 3 + r() * 4; const m = own(B.MeshBuilder.CreatePlane('kelp', { width: 0.6, height: ht, sideOrientation: B.Mesh.DOUBLESIDE }, s), kelpM, x, H(x, z) + ht / 2, z); m.rotation.y = r() * 3; m.metadata = { dynamic: true }; kelp.push([m, r() * 6]); m.isPickable = false; });
      w.updaters.push((dt, t) => { const tt = performance.now() / 1000; for (const [m, ph] of kelp) m.rotation.z = Math.sin(tt * 0.8 + ph) * 0.12; }); }
    else shoreProps(w, L, R, H, r, own, stone);
    scatter(10, 6, 16, (x, z) => { const y = H(x, z), ht = 2 + r() * 4; const c = own(B.MeshBuilder.CreateCylinder('seaColumn', { height: ht, diameter: 0.9, tessellation: 10 }, s), stone, x, y + ht / 2 - 0.3, z); c.rotation.z = (r() - 0.5) * 0.3; w.addCircle(x, z, 0.5); });
    if (L.biome && L.biome !== 'realm') w.particles('bubbles', { emitter: V3(0, 0, 80), box: [60, 2, 100], cap: 200, rate: 30, c1: '#d8f6ffcc', c2: '#a8e8ff88', minSize: 0.05, maxSize: 0.16, life: [4, 8], d1: V3(-0.1, 0.8, -0.1), d2: V3(0.1, 1.6, 0.1) });   // realm levels: the bubbles live in the lagoons now
  }
  if (kit === 'temple') { // stepped temples, pillars, vines
    const goldM = pbr('lvGold', { color: '#d8b04a', metal: 0.8, rough: 0.35 });
    scatter(lite ? 4 : 6, 14, 40, (x, z) => { const y = H(x, z); for (let k = 0; k < 4; k++) { const sz = 12 - k * 2.6; own(B.MeshBuilder.CreateBox('ziggurat', { width: sz, height: 1.8, depth: sz }, s), stone, x, y + 0.6 + k * 1.8, z); } own(B.MeshBuilder.CreateBox('zigTop', { width: 2.4, height: 1.4, depth: 2.4 }, s), goldM, x, y + 8.4, z); w.addBox(x, z, 6, 6); });
    scatter(24, 3, 10, (x, z) => { const y = H(x, z), ht = 3 + r() * 3; own(B.MeshBuilder.CreateBox('pillar', { width: 0.8, height: ht, depth: 0.8 }, s), stone, x, y + ht / 2 - 0.2, z); own(B.MeshBuilder.CreateBox('pillarCap', { width: 1.1, height: 0.3, depth: 1.1 }, s), goldM, x, y + ht - 0.1, z); w.addCircle(x, z, 0.5); });
  }
  if (kit === 'cosmic' || kit === 'dragon' || kit === 'shadow') { // crystals
    const cM = glowMat('lvCrystal' + R.id, kit === 'shadow' ? '#d8ccff' : R.accent, kit === 'shadow' ? 0.9 : 1.1, 0.92); const cs = [];
    scatter(lite ? 26 : 44, 3, 20, (x, z) => { const ht = kit === 'dragon' ? 3 + r() * 9 : 1 + r() * 3; const m = B.MeshBuilder.CreateCylinder('crystal', { height: ht, diameterTop: 0, diameterBottom: 0.5 + ht * 0.18, tessellation: 5 }, s); m.position.set(x, H(x, z) + ht / 2 - 0.2, z); m.rotation.set((r() - 0.5) * 0.4, r() * 3, (r() - 0.5) * 0.4); cs.push(m); w.addCircle(x, z, 0.3 + ht * 0.05); });
    if (cs.length) { const m = B.Mesh.MergeMeshes(cs, true); m.material = cM; m.parent = root; m.isPickable = false; }
  }
  if (kit === 'cosmic') { // planets with rings, starfield
    const pl = [['#8a6aff', 60], ['#ff9ad0', 34], ['#5ad0ff', 22]]; pl.forEach(([c, sz], k) => { const x = (k - 1) * 140, z = 260 + k * 30, y = 50 + k * 30; const p = own(B.MeshBuilder.CreateSphere('planet', { diameter: sz, segments: 16 }, s), pbr('lvPlanet' + k, { color: c, rough: 0.8, emissive: c, ei: 0.35 }), x, y, z); p.isPickable = false;
      if (k !== 2) { const ring = own(B.MeshBuilder.CreateTorus('planetRing', { diameter: sz * 1.8, thickness: sz * 0.08, tessellation: 48 }, s), glowMat('lvRing' + k, '#ffe0f8', 0.8, 0.6), x, y, z); ring.rotation.x = 1.2; ring.scaling.y = 0.1; ring.isPickable = false; } });
    w.particles('stars', { emitter: V3(0, 30, 80), box: [200, 40, 200], cap: 300, rate: 60, c1: '#ffffffff', c2: '#c8b0ffff', minSize: 0.15, maxSize: 0.4, life: [4, 9] });
  }
  if (kit === 'shadow') { // slowly turning floating geometry + tape shelves
    const gM = pbr('lvGeom', { color: '#e8e0ff', rough: 0.4, metal: 0.3, emissive: '#6a4aa8', ei: 0.3 }); const shelfM = pbr('lvShelf', { color: '#2a2238', rough: 0.8 }); const tapeM = glowMat('lvTape', '#b06cff', 0.8);
    const geo = []; for (let k = 0; k < (lite ? 14 : 24); k++) { const x = (r() - 0.5) * 120, z = -10 + r() * 200, y = 8 + r() * 22; const m = own(r() < 0.5 ? B.MeshBuilder.CreateBox('geom', { size: 2 + r() * 4 }, s) : B.MeshBuilder.CreatePolyhedron('geom', { type: 1, size: 1.5 + r() * 2 }, s), gM, x, y, z); m.metadata = { dynamic: true }; m.isPickable = false; geo.push([m, r() - 0.5]); }
    w.updaters.push(dt => { for (const [m, k] of geo) { m.rotation.y += dt * k * 0.4; m.rotation.x += dt * k * 0.2; } });
    scatter(14, 5, 14, (x, z) => { const y = H(x, z); const sh = own(B.MeshBuilder.CreateBox('shelf', { width: 3, height: 3.2, depth: 0.7 }, s), shelfM, x, y + 1.6, z); sh.rotation.y = r() * 3; for (let k = 0; k < 3; k++) { const t = own(B.MeshBuilder.CreateBox('tapes', { width: 2.6, height: 0.35, depth: 0.5 }, s), tapeM, x, y + 0.6 + k * 1, z); t.rotation.y = sh.rotation.y; } w.addBox(x, z, 1.5, 0.4, -sh.rotation.y); });
  }
  if (kit === 'dragon') { // distant castle silhouette on every Dragon's Realm level (the goal of the realm)
    buildCastle(w, H, V3(0, 0, 330), 0.9, true);
  }
  if (kit === 'forest' || kit === 'temple' || kit === 'dragon' || kit === 'kingdom') buildTreeline(w, 118, 0, 85, { seed: 11 + R.id, height: kit === 'kingdom' ? 14 : 19, cols: R.leaf.concat(['#2e3330']), dark: '#1e2a24' }); // far silhouette ring, 1 draw call
  // rocks that suit the realm (all kits)
  scatter(kit === 'city' ? 4 : 14, 4, 18, (x, z) => { const sz = 0.5 + r() * 1.2; own(rockBlock('lvRock', sz * 1.6, sz, sz * 1.3, { seed: (x * 13 + z) | 0, round: 0.45, noise: 0.12, sub: 1 }), stone, x, H(x, z) + sz * 0.3, z); w.addCircle(x, z, sz * 0.6); });
  return root;
}

// the castle (Level 369 and the Dragon's Realm horizon): curtain walls, four towers, gate, keep, and the tall tower with her crystal cage
export function buildCastle(w, H, C, scale = 1, distant = false) {
  const s = G.scene; const root = new B.TransformNode('castle', s); root.parent = w.root; const y0 = distant ? 0 : H(C.x, C.z);
  const st = pbr('castleStone', { tex: Tex.stone(s).clone(), uv: 2, color: '#e8d0dc', rough: 0.85 }); const roof = pbr('castleRoof', { color: '#7a3a8a', rough: 0.6 }); const gold = pbr('lvGoldC', { color: '#ffd27a', metal: 0.8, rough: 0.3 });
  const part = (m, mat, x, y, z) => { m.position.set(C.x + x * scale, y0 + y * scale, C.z + z * scale); m.scaling.setAll(scale); m.material = mat; m.parent = root; m.receiveShadows = !distant; return m; };
  const W = 26, T = 9;
  for (const [x, z, wd, dd] of [[0, -W, 2 * W, 2], [0, W, 2 * W, 2], [-W, 0, 2, 2 * W], [W, 0, 2, 2 * W]]) { const gate = z === -W; if (gate) { part(B.MeshBuilder.CreateBox('wallL', { width: W - 4, height: T, depth: dd }, s), st, -W / 2 - 2, T / 2, z); part(B.MeshBuilder.CreateBox('wallR', { width: W - 4, height: T, depth: dd }, s), st, W / 2 + 2, T / 2, z); part(B.MeshBuilder.CreateBox('gateTop', { width: 8, height: 3, depth: dd + 0.4 }, s), st, 0, T - 1.5, z); }
    else part(B.MeshBuilder.CreateBox('wall', { width: wd, height: T, depth: dd }, s), st, x, T / 2, z);
    if (!distant) { if (gate) { w.addBox(C.x - (W / 2 + 2) * scale, C.z + z * scale, (W - 4) / 2 * scale, 1.2 * scale); w.addBox(C.x + (W / 2 + 2) * scale, C.z + z * scale, (W - 4) / 2 * scale, 1.2 * scale); } else w.addBox(C.x + x * scale, C.z + z * scale, wd / 2 * scale, dd / 2 * scale + 0.2); } }
  for (const [x, z] of [[-W, -W], [W, -W], [-W, W], [W, W]]) { part(B.MeshBuilder.CreateCylinder('ctower', { height: T + 7, diameter: 7, tessellation: 12 }, s), st, x, (T + 7) / 2, z); part(B.MeshBuilder.CreateCylinder('ctroof', { height: 6, diameterTop: 0, diameterBottom: 8.4, tessellation: 12 }, s), roof, x, T + 10, z); if (!distant) w.addCircle(C.x + x * scale, C.z + z * scale, 3.6 * scale); }
  part(B.MeshBuilder.CreateBox('keep', { width: 18, height: 16, depth: 14 }, s), st, 0, 8, W - 9); part(B.MeshBuilder.CreateCylinder('keepRoof', { height: 7, diameterTop: 0, diameterBottom: 20, tessellation: 4 }, s), roof, 0, 19.5, W - 9).rotation.y = Math.PI / 4;
  part(B.MeshBuilder.CreateCylinder('herTower', { height: 40, diameter: 6, tessellation: 14 }, s), st, 0, 20, W - 9); part(B.MeshBuilder.CreateCylinder('herTowerRoof', { height: 9, diameterTop: 0, diameterBottom: 7.6, tessellation: 14 }, s), roof, 0, 46, W - 9);
  const cage = part(B.MeshBuilder.CreateIcoSphere('crystalCage', { radius: 3.4, subdivisions: 1 }, s), glowMat('cageCrystal', '#ffb0e8', 1.1, 0.55), 0, 38.5, W - 9 - 3.2); cage.isPickable = false;
  part(B.MeshBuilder.CreateTorus('crownRing', { diameter: 7.4, thickness: 0.4, tessellation: 24 }, s), gold, 0, 41.6, W - 9);
  if (!distant) w.addBox(C.x, C.z + (W - 9) * scale, 9 * scale, 7 * scale);
  root.getChildMeshes().forEach(m => { m.isPickable = !distant; if (!distant) w.cam(m); });
  return { root, cage, keepFront: V3(C.x, y0, C.z + (W - 18) * scale) };
}

// ---------------- the level world ----------------
export async function buildLevel(game, n) {
  const L = levelSpec(n); const R = biomeLook(L); const P = makeLayout(L); const s = G.scene; const r = rng(L.seed);
  const w = new World('level' + n); w.levelSpec = L; w.layout = P; const isFresno = L.biome === 'fresno'; const H0 = isFresno ? () => 0 : heightFor(L, P);
  const lagoons = L.R.kit === 'sea' && (L.biome || 'realm') === 'realm' ? planLagoons(L, P, H0, (x, z) => Math.min(...P.paths.map(p => distPoly(x, z, p)))) : [];   // Sunken World (js/sunken.js)
  const H = carveLagoons(H0, lagoons); w.heightFn = H; w.bounds = { x: 0, z: 90, r: 120 };
  const kit = R.kit, voidKit = isVoid(L), biome = L.biome || 'realm', inside = INTERIOR.has(biome); w.look = R; w._dp = (x, z) => Math.min(...P.paths.map(p => distPoly(x, z, p)));
  const sea = kit === 'sea' && biome === 'realm';
  if (isFresno) { const data = await loadFresno(); const [x0, z0, x1, z1] = data.bounds; w.originX = (x0 + x1) / 2; w.originZ = (z0 + z1) / 2; w._fresnoData = data;
    w.terrain(Math.max(x1 - x0, z1 - z0) + 200, 24, (x, z) => { const nn = fbm2(x * 0.02, z * 0.02, 5, 2); return [0.16 + nn * 0.08, 0.26 + nn * 0.1, 0.13 + nn * 0.05]; }, 1600); }
  else w.terrain(440, terrSubdiv(180), (x, z, y) => { const dp = Math.min(...P.paths.map(p => distPoly(x, z, p))); const nn = fbm2(x * 0.12, z * 0.12, 23 + L.realm, 3);
    let c = R.ground.map((v, k) => v * (0.8 + nn * 0.45)); const pw = 1 - smooth(1.0, 2.4 + nn, dp); c = mix(c, R.path, pw);
    if (L.kind !== 'level') { const da = Math.hypot(x - P.arena.x, z - P.arena.z); if (da < 16) c = mix(c, R.path.map(v => v * 0.8), (1 - smooth(13, 16, da)) * 0.7); }
    if (voidKit && y < -2) c = mix(c, [0.9, 0.86, 0.96], smooth(-2, -12, y) * 0.6);
    for (const g of lagoons) if (y < g.surface + 0.3 && x > g.x0 - 4 && x < g.x1 + 4 && z > g.z0 - 4 && z < g.z1 + 4) c = mix(c, y < g.surface - 1 ? [0.5, 0.56, 0.5] : [0.86, 0.78, 0.58], 0.75);   // lagoon sand + wet bed
    return c; }, 70);
  w.spawnPoint = P.start.clone();
  // graphics pass 2 (2026-12-14): Shadow City streets read as wet asphalt ("wet streets after rain"): lower roughness on the one terrain
  // material, so the sky / neon probe reflects in it. Same material, same draw call, no texture; roughness is a uniform.
  if (R.kit === 'city' && !isFresno && (L.biome || 'realm') === 'realm' && w.ground && w.ground.material) { const gm = w.ground.material; gm.roughness = 0.5; gm.metallic = 0.05; gm.environmentIntensity = 1.25; }
  // sky, fog and light per realm (owner rule: daytime almost always; "night" only where the weather says so)
  const sk = R.sky; const night = false; // night now comes from the live cycle (js/daynight.js, 2026-12-07)
  setSky({ zenith: sk.zenith.map(v => v * (night ? 0.45 : 1)), horizon: sk.horizon.map(v => v * (night ? 0.55 : 1)), ground: R.ground, sunCol: sk.sun, stars: kit === 'cosmic' || night ? 0.9 : kit === 'shadow' ? 0.4 : kit === 'temple' && biome === 'realm' ? 0.55 : 0, cloudCol: [1, 0.96, 0.98], clouds: kit === 'cosmic' || sea ? 0.1 : 0.8, bright: night ? 0.6 : 1 });
  s.fogColor = new B.Color3(...sk.fog); const fogD = (sea ? SUNKEN.fog : kit === 'cosmic' ? 0.004 : kit === 'shadow' ? 0.009 : 0.0065) * (BIOME_FOG[biome] || 1);   // biome fog density (owner log 153, biomes.js BIOME_FOG)
  s.fogDensity = fogD; G.worldFog = fogD; s.fogDensity = Math.max(fogD, 1.45 / G.P.far);   // pass 2: this line had been swallowed by the comment above (fog density never set per level)
  G.sun.direction = V3(-0.4 + (L.i % 5) * 0.2, -0.75, 0.5).normalize(); G.sun.intensity = night ? 1.2 : sea ? 1.8 : 2.6; G.sun.diffuse = new B.Color3(...sk.sun);
  G.hemi.diffuse = new B.Color3(...mix([1, 1, 1], sk.horizon, 0.3)); G.hemi.groundColor = new B.Color3(...R.ground); G.hemi.intensity = sea ? 0.9 : 0.72;
  const hues = { forest: [120, 200], kingdom: [40, 260], sky: [330, 210], city: [320, 270], sea: [190, 220], temple: [160, 40], cosmic: [280, 250], shadow: [270, 260], dragon: [330, 30] }[kit];
  grade({ exposure: night ? 0.95 : 1.04, contrast: 1.12, sat: 22, hHue: hues[0], sHue: hues[1] }); applyLook(w, { horizon: sk.horizon, indoor: inside }); refreshEnv(); levelAtmosphere(s, { biome: isFresno ? 'fresno' : biome === 'realm' ? 'realm' : biome, inside, kit });
  // keep-out zones for props: paths, rest, pocket, hub, arena, start
  const arenaR = L.kind !== 'level' ? 22 : 0;
  const clear = (x, z) => Math.hypot(x - P.rest.x, z - P.rest.z) < 10 || Math.hypot(x - P.pocket.x, z - P.pocket.z) < 8 || Math.hypot(x - P.hub.x, z - P.hub.z) < 9 || Math.hypot(x - P.exit.x, z - P.exit.z) < 8 || (arenaR && Math.hypot(x - P.arena.x, z - P.arena.z) < arenaR) || Math.hypot(x, z) < 7;
  if (biome === 'realm') kitProps(w, L, P, H, clear, r); else biomeProps(w, L, P, H, clear, r);
  if (biome === 'realm' && kit === 'cosmic') cosmicArt(w, L, P, H, clear, r); if (biome === 'realm' && kit === 'kingdom') kingdomArt(w, L, P, H, clear, r); if (biome === 'realm' && kit === 'temple') templeArt(w, L, P, H, clear, r); if (biome === 'realm' && kit === 'shadow') shadowArt(w, L, P, H, clear, r); if (biome === 'realm' && kit === 'dragon') dragonArt(w, L, P, H, clear, r); if (biome === 'realm' && kit === 'forest') forestArt(w, L, P, H, clear, r);
  // ferns on natural green biomes (owner log 153): forest / jungle / lake / the Whispering Woods realm kit, thin instances off the paths
  if (!inside && (['forest', 'jungle', 'lake'].includes(biome) || (biome === 'realm' && kit === 'forest'))) { const fs = []; const nF = G.preset === 'LOW' ? 40 : G.preset === 'MEDIUM' ? 60 : 70; const fr = rng(L.seed + 777);   // own RNG: the level's prop / mob layout stays identical
    for (let i = 0; i < nF * 10 && fs.length < nF; i++) { const x = (fr() - 0.5) * 120, z = -10 + fr() * 190; const dp = w._dp(x, z); if (dp < 3.5 || dp > 30 || clear(x, z)) continue; fs.push([x, H(x, z) - 0.05, z, 0.9 + fr() * 0.8, fr() * 6.28]); }
    await scatterFerns(w, fs); }
  if (lagoons.length) buildLagoons(game, w, L, R, lagoons, rng(L.seed + 505));
  if (L.R.id === 5 && (biome === 'lake' || biome === 'water')) openWater(game, w, L, biome);   // Sunken World lake / sea levels: swim, don't walk the bottom
  if (L.R.id === 3) buildSkybound(game, w, L, P, H, rng(L.seed + 303));   // Skybound Isles: hold Jump in the air to glide, air currents lift (js/skybound.js)
  if (L.R.id === 4) buildShadowDrive(game, w, L, P, H);   // Shadow City: the Neon Ride parked beside the start (js/shadowdrive.js)
  if (isFresno) { const data = w._fresnoData; const home = pickHome(data);
    const keepOut = (x, z, rad) => (z < 230 && z > -30 && (clear(x, z) || w._dp(x, z) < rad + 1.5));
    const street = await loadFresnoStreet();
    w.fresno = buildFresno(w, data, { keepOut, realStreet: !!street, playerPos: () => game.player && game.player.pos });
    try { w.fresnoStreet = buildFresnoStreet(w, street, { keepOut, playerPos: () => game.player && game.player.pos }); } catch (e) { console.error('[rth] street', e); }
    const doorAt = (b, name, col) => { const F = faceOf(b); const [hx, hz] = b; const door = B.MeshBuilder.CreateBox(name, { width: 1.2, height: 2.2, depth: 0.12 }, s); door.material = pbr(name + 'M', { color: col, rough: 0.7 }); door.parent = w.root; door.position.set(hx + F.nx * (F.dep + 0.05), 1.1, hz + F.nz * (F.dep + 0.05)); door.rotation.y = F.yaw;
      const porch = B.MeshBuilder.CreateSphere(name + 'Light', { diameter: 0.4 }, s); porch.material = glowMat('porchM', '#fff0c0', 3.2); porch.parent = w.root; porch.position.set(hx + F.nx * (F.dep + 0.25) + F.tx * 1, 2.6, hz + F.nz * (F.dep + 0.25) + F.tz * 1); return V3(hx + F.nx * (F.dep + 1.4), 0, hz + F.nz * (F.dep + 1.4)); };
    if (home) { w.home = home; w.homeDoor = doorAt(home, 'homeDoor', '#7a2a2a'); }
    // the special house on E Dayton Ave (owner 2026-12-07 5:26 PM PT): second house on the left going east from Van Ness; no marker, players find it
    const sp = data.special && data.buildings[data.special.dayton]; if (sp) { w.daytonHouse = sp; w.daytonDoor = doorAt(sp, 'daytonDoor', '#a3201e'); }
    try { buildYale(game, w, data); skyMobs(game, w); buildDayton(game, w, data); } catch (e) { console.error('[rth] yale', e); }
    try { houseBeacons(w, data); fresnoEggs(game, w, data); } catch (e) { console.error('[rth] fresno extras', e); }   // beacons + Easter eggs (owner 2026-12-13 4:53 PM PT, js/fresnoextras.js) // 605 E Yale Ave (owner 2026-12-07 5:33 PM PT, README row 81)
    w.forceNight = true; w.nightLift = 1; try { darkness(game); } catch (e) {} }
  if (inside) { G.sun.intensity *= 0.35; G.hemi.intensity *= 0.8; }
  if (inside) w.indoorAt = () => true;   // interior levels (caves, sewers, inside landmarks): no riding (rewards.js indoors)
  // the walkable path: stone or crystal pavers + lanterns
  const pathCol = '#' + R.path.map(v => Math.round(Math.min(1, v * 1.05) * 255).toString(16).padStart(2, '0')).join('');
  const pathMat = kit === 'cosmic' && biome === 'realm' ? cosmicPathMat() : null;   // crystal walkways (owner log 158)
  if (!isFresno) for (const poly of P.paths) buildStonePath(w, H, poly, { width: 1.1, color: pathCol, mat: pathMat });
  if (kit !== 'city') buildPathLanterns(w, H, P.paths[3], 14);
  // glowing rails where the plateau drops away (sky / cosmic / shadow): a fall puts you back on the path anyway
  if (voidKit) { const railM = glowMat('lvRail' + R.id, R.accent, 1.2); const posts = [];
    for (const poly of P.paths) for (let k = 0; k < poly.length - 1; k++) { const [a, b] = [poly[k], poly[k + 1]]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / (len || 1), nz = (b[0] - a[0]) / (len || 1);
      for (let t = 0; t < len; t += 5) for (const sd of [-1, 1]) { const x = a[0] + (b[0] - a[0]) * t / len + nx * sd * 16.5, z = a[1] + (b[1] - a[1]) * t / len + nz * sd * 16.5; if (Math.min(...P.paths.map(p => distPoly(x, z, p))) < 15 || clear(x, z)) continue; const m = B.MeshBuilder.CreateCylinder('railPost', { height: 1.1, diameter: 0.14, tessellation: 6 }, s); m.position.set(x, H(x, z) + 0.55, z); posts.push(m); } }
    if (posts.length) { const m = B.Mesh.MergeMeshes(posts, true); m.material = railM; m.parent = w.root; m.isPickable = false; } }
  // grass (not in the city, the void kits or under the sea)
  if (!voidKit && kit !== 'city' && !sea && !NO_GRASS.has(biome)) w.grass(G.P.grass * 0.45, () => { const x = (Math.random() - 0.5) * 100, z = -8 + Math.random() * 180; const dp = Math.min(...P.paths.map(p => distPoly(x, z, p))); if (dp < 1.4 || dp > 16 || clear(x, z)) return null; return { x, z }; }, kit === 'dragon' ? [1.1, 0.8, 0.9] : kit === 'temple' ? [0.7, 0.95, 0.85] : [0.8, 1, 0.8]);
  if ((biome === 'realm' && (kit === 'forest' || kit === 'kingdom' || kit === 'dragon' || kit === 'sky')) || ['forest', 'jungle', 'lake'].includes(biome)) w.flowers(Math.round(G.P.flowers * 0.35), () => { const x = (Math.random() - 0.5) * 80, z = Math.random() * 170; const dp = Math.min(...P.paths.map(p => distPoly(x, z, p))); if (dp < 1.6 || dp > 12) return null; return { x, z }; }, kit === 'dragon' ? ['#ff7ac8', '#ffd27a', '#ffffff'] : kit === 'sky' ? ['#ffd0e0', '#fff3a0', '#d0e8ff'] : ['#ff7a2a', '#ffd84d', '#b04dff']);
  // weather particles
  const wx = L.weather; if (false) w.particles('rain', { emitter: V3(0, 14, 60), box: [70, 2, 110], cap: G.P.lite ? 300 : 700, rate: G.P.lite ? 220 : 520, c1: '#c8d8ffaa', c2: '#a8c0ff88', minSize: 0.04, maxSize: 0.07, life: [0.8, 1.2], d1: V3(0, -14, 0), d2: V3(0.4, -18, 0.4) });
  if (/firefl|plankton|glitter|aurora/.test(wx)) w.particles('motes', { emitter: V3(0, 1.4, 70), box: [50, 3, 90], cap: 220, rate: 40, c1: R.accent + 'ff', c2: '#ffffffaa', minSize: 0.05, maxSize: 0.13, life: [3, 7], noise: 1.3 });
  if (/mist|haze|cloud|static/.test(wx)) w.particles('mist', { emitter: V3(0, 0.3, 70), box: [50, 0.6, 90], cap: 50, rate: 5, c1: '#ffffff12', c2: '#ffffff0c', minSize: 2.5, maxSize: 5, life: [6, 10] }).blendMode = B.ParticleSystem.BLENDMODE_STANDARD;
  // rest stop: checkpoint lamp + heart shrine
  const lamp = new B.TransformNode('lvLamp', s); lamp.parent = w.root; lamp.position.set(P.checkpoint.x, H(P.checkpoint.x, P.checkpoint.z), P.checkpoint.z);
  const post = B.MeshBuilder.CreateCylinder('lp', { height: 2.6, diameterTop: 0.08, diameterBottom: 0.16 }, s); post.position.y = 1.3; post.parent = lamp; post.material = pbr('iron', { color: '#2b2433', metal: 0.8, rough: 0.4 });
  const lan = makeLantern('#7ad7ff'); lan.root.parent = lamp; lan.root.position.y = 2.7; lan.light.intensity = 0; w.lamp = { lan, lit: false }; w.addCircle(P.checkpoint.x, P.checkpoint.z, 0.2);
  const sh = new B.TransformNode('lvShrine', s); sh.parent = w.root; sh.position.set(P.shrine.x, H(P.shrine.x, P.shrine.z), P.shrine.z);
  const sb = B.MeshBuilder.CreateCylinder('sb', { height: 0.9, diameterTop: 0.7, diameterBottom: 1.0, tessellation: 8 }, s); sb.position.y = 0.45; sb.parent = sh; sb.material = pbr('lvStone' + R.id);
  const hs = B.MeshBuilder.CreateSphere('sh', { diameter: 0.4 }, s); hs.position.y = 1.25; hs.parent = sh; hs.material = glowMat('shrineGlow', '#ff4fa3', 1.8); w.addCircle(P.shrine.x, P.shrine.z, 0.5); w.shrine = { used: false };
  // side pocket: obelisk + chest
  const ob = B.MeshBuilder.CreateBox('obelisk', { width: 0.9, height: 4.2, depth: 0.9 }, s); ob.position.set(P.obelisk.x, H(P.obelisk.x, P.obelisk.z) + 2.1, P.obelisk.z); ob.parent = w.root; ob.material = pbr('lvStone' + R.id); w.addCircle(P.obelisk.x, P.obelisk.z, 0.7); w.cam(ob);
  const obRune = B.MeshBuilder.CreatePlane('obr', { width: 0.5, height: 2.6 }, s); obRune.parent = ob; obRune.position.z = -0.46; obRune.material = glowMat('obRune' + R.id, R.accent, 0.6); w.obRune = obRune;
  w.chest = makeChest(V3(P.chest.x, H(P.chest.x, P.chest.z), P.chest.z), 0.8); w.chest.root.parent = w.root; w.addCircle(P.chest.x, P.chest.z, 0.55);
  // hazard pools beside the lanes (README 5.2): never on the path; one lane always clear
  w.hazards = []; const hzM = glowMat('lvHazard' + R.id, kit === 'sea' ? '#1a6aa8' : kit === 'dragon' ? '#ff5a3a' : kit === 'city' ? '#2a1a2a' : '#4a1a6a', 0.9, 0.75);
  const hzLane = P.lanes[L.n % 2]; const nHz = isFresno ? 0 : L.n <= 10 ? 1 : 2 + Math.floor(L.i / 20);
  for (let k = 0; k < nHz; k++) { const t = (k + 1) / (nHz + 1); const a = hzLane[1], b = hzLane[3]; const x = a[0] + (b[0] - a[0]) * t + (a[0] > 0 ? 4.2 : -4.2), z = a[1] + (b[1] - a[1]) * t; const rr = 1.6 + r() * 1;
    const m = B.MeshBuilder.CreateDisc('hazard', { radius: rr, tessellation: 24 }, s); m.rotation.x = Math.PI / 2; m.position.set(x, H(x, z) + 0.06, z); m.material = hzM; m.parent = w.root; m.isPickable = false; w.hazards.push({ x, z, r: rr }); }
  // boss / guardian arena: ring of stones and a barrier that rises when the fight starts
  if (L.kind !== 'level') { const A = P.arena; const stM = pbr('lvStone' + R.id);
    for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; if (Math.abs(a - Math.PI * 1.5) < 0.3) continue; const x = A.x + Math.cos(a) * 15.5, z = A.z + Math.sin(a) * 15.5; const st = B.MeshBuilder.CreateBox('as', { width: 1.2, height: 3 + (k % 3), depth: 0.8 }, s); st.position.set(x, H(x, z) + 1.5, z); st.rotation.y = -a; st.material = stM; st.parent = w.root; w.addCircle(x, z, 0.6); }
    const bar = B.MeshBuilder.CreateCylinder('barrier', { height: 6, diameter: 32, tessellation: 64, cap: B.Mesh.NO_CAP, sideOrientation: B.Mesh.DOUBLESIDE }, s); bar.position.set(A.x, H(A.x, A.z) + 2.5, A.z); bar.parent = w.root;
    const bm = glowMat('barrierM' + R.id, R.accent, 0.8, 0.18); bm.backFaceCulling = false; bar.material = bm; bar.setEnabled(false); w.barrier = bar; bar.isPickable = false; }
  // exit portal (closed until the level goal is met)
  const E = P.exit, ey = H(E.x, E.z); const ring = B.MeshBuilder.CreateTorus('exitRing', { diameter: 4.4, thickness: 0.35, tessellation: 40 }, s); ring.position.set(E.x, ey + 2.6, E.z); ring.material = pbr('lvStone' + R.id); ring.parent = w.root;
  const disc = B.MeshBuilder.CreateDisc('exitDisc', { radius: 2.0, tessellation: 40, sideOrientation: B.Mesh.DOUBLESIDE }, s); disc.position.set(E.x, ey + 2.6, E.z); disc.parent = w.root; disc.isPickable = false;
  const dm = spriteMat('exitDiscM' + R.id, Tex.disc(s), R.accent, 1.6, false); dm.useAlphaFromDiffuseTexture = true; disc.material = dm; disc.metadata = { dynamic: true };
  w.exit = { ring, disc, open: false, setOpen(o) { this.open = o; disc.visibility = o ? 1 : 0.18; } }; w.exit.setOpen(false);
  w.updaters.push(dt => { disc.rotation.z += dt * (w.exit.open ? 1.6 : 0.3); });
  for (const sx of [-1, 1]) { const p = B.MeshBuilder.CreateBox('exitPillar', { width: 0.6, height: 5, depth: 0.6 }, s); p.position.set(E.x + sx * 2.6, ey + 2.2, E.z); p.material = pbr('lvStone' + R.id); p.parent = w.root; w.addCircle(E.x + sx * 2.6, E.z, 0.45); }
  if (n === 369) w.castle = buildCastle(w, H, V3(0, 0, P.arena.z + 46), 1, false);
  // merge static props by material
  w.mergedCount = 0; for (const nd of w.root.getChildren(c => c instanceof B.TransformNode && !(c instanceof B.AbstractMesh))) w.mergedCount += w.mergeStatic(nd);
  w.mergedCount += w.mergeStatic(w.root); w.mergeList(w.staticProps);
  return w;
}

// a procedural creature body for the realm guardians, with the Actor methods ShadowBoss calls
export class ProcActor {
  constructor(name, color, accent, size = 2.6, kind = 'beast') {
    const s = G.scene; this.pivot = new B.TransformNode(name + '_pivot', s); this.body = new B.TransformNode(name + '_body', s); this.body.parent = this.pivot; this.t = 0; this.atk = 0; this.squash = 0;
    const mat = pbr('guard_' + name, { color, rough: 0.5, emissive: accent, ei: 0.12, unique: true }); const glow = glowMat('guardEye_' + name, accent, 2.4);
    const core = kind === 'golem' ? B.MeshBuilder.CreateBox('gcore', { width: size, height: size * 1.2, depth: size * 0.8 }, s) : B.MeshBuilder.CreateIcoSphere('gcore', { radius: size * 0.55, subdivisions: 2 }, s);
    core.position.y = size * 0.7; core.parent = this.body; core.material = mat; addShadowCaster(core);
    if (kind === 'tree') { for (let k = 0; k < 5; k++) { const br = B.MeshBuilder.CreateCylinder('branch', { height: size * 1.1, diameterTop: 0.05, diameterBottom: 0.3, tessellation: 6 }, s); br.parent = core; br.rotation.z = (k - 2) * 0.5; br.position.y = size * 0.6; br.material = mat; }
      const crown = B.MeshBuilder.CreateIcoSphere('crown', { radius: size * 0.7, subdivisions: 2 }, s); crown.parent = core; crown.position.y = size * 1.2; crown.material = pbr('guardLeaf_' + name, { color: '#2e5a3a', rough: 0.9, emissive: accent, ei: 0.1, unique: true }); }
    if (kind === 'kite') { for (const sx of [-1, 1]) { const wg = B.MeshBuilder.CreatePlane('wing', { width: size * 1.8, height: size * 0.9, sideOrientation: B.Mesh.DOUBLESIDE }, s); wg.parent = core; wg.position.x = sx * size * 1.1; wg.rotation.x = Math.PI / 2; wg.material = glowMat('kiteWing_' + name, accent, 0.9, 0.7); } this.fly = 2.2; }
    if (kind === 'beast') { for (let k = 0; k < 7; k++) { const st = B.MeshBuilder.CreateSphere('star', { diameter: 0.35, segments: 6 }, s); st.parent = core; const a = k / 7 * 6.28; st.position.set(Math.cos(a) * size * 0.75, Math.sin(a * 2) * size * 0.3 + size * 0.2, Math.sin(a) * size * 0.75); st.material = glow; } }
    for (const sx of [-1, 1]) { const e = B.MeshBuilder.CreateSphere('geye', { diameter: size * 0.16 }, s); e.parent = core; e.position.set(sx * size * 0.2, size * 0.15, size * (kind === 'golem' ? 0.41 : 0.5)); e.material = glow; }
    this.core = core; this.meshes = this.body.getChildMeshes();
  }
  setEnabled(v) { this.pivot.setEnabled(v); }
  setPos(x, y, z) { this.pivot.position.set(x, y, z); }
  setYaw(a) { this.pivot.rotation.y = a; }
  faceTowards(p, rate, dt) { const a = Math.atan2(p.x - this.pivot.position.x, p.z - this.pivot.position.z); let d = a - this.pivot.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); this.pivot.rotation.y += d * Math.min(1, rate * dt); }
  attack() { this.atk = 0.4; } land(k = 0.5) { this.squash = k * 0.3; }
  update(dt) { this.t += dt; this.atk = Math.max(0, this.atk - dt); this.squash *= Math.pow(0.01, dt); this.body.position.y = (this.fly || 0) + Math.sin(this.t * 2) * 0.12; this.core.rotation.x = -this.atk * 0.8; this.body.scaling.set(1 + this.squash, 1 - this.squash, 1 + this.squash); }
  dispose() { this.pivot.dispose(); }
}

export { levelSpec, REALMS, heightFor, distPoly };   // heightFor / distPoly: tools/tests/swim.mjs plans every Sunken level's lagoons
