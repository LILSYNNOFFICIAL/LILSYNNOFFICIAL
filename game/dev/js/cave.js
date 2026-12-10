// THE UNDERGROUND (owner 2026-12-09 1:49 AM PT: "the pool needs to be deeper and have a secret underground area that goes across the whole
// map underground.. where you unlock your second attack - a lightning bolt"). Added 2026-12-09 by Hark.
// A cavern network ~40 m under the Enchanted Meadow, spanning the map: 8 chambers joined by 9 tunnels (a loop plus branches).
//   Entrance: the hidden passage at the bottom of the (now 6.5 m deep) pool. Exits back up: the pool, the old well, the waterfall hollow,
//   the target range. After the first visit the old well also leads down.
//   Deep inside, the Storm Sanctum (under the portal hill) holds the Storm Crystal: touching it unlocks ATTACK 2, the Lightning Bolt.
// Built on demand when you go down, disposed when you come up (GPU rule). Cost while down: the meadow is switched off; the cave is
// 2 grid meshes (floor + ceiling, baked vertex-colour light, unlit material), 4 thin-instanced prop meshes, a few dynamic bits. No lights.
// Physics: World.groundAt / collide hand over to cave.floorAt / cave.constrain while the player is below cave.top (world.js).
import { G, glowMat, pbr, fbm2, scopeAllLights } from './gfx.js';
import { FX, makeChest } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { Cutscene } from './story.js';
import { giveLightning } from './game.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const CAVE_NODES = {
  A: { x: 17.5, z: -22, y: -40, r: 7, h: 6.5, name: 'Pool Grotto' },
  B: { x: 0, z: 2, y: -40.5, r: 8, h: 7.5, name: 'Root Hall' },
  C: { x: -19, z: 22, y: -40, r: 6.5, h: 9, name: 'Well Chamber' },
  D: { x: -40, z: 56, y: -41, r: 9, h: 8, name: 'Glow Garden' },
  E: { x: 12, z: 44, y: -41.5, r: 7, h: 6.5, name: 'Crossroads' },
  F: { x: 4, z: 92, y: -44, r: 11.5, h: 11, name: 'Storm Sanctum' },
  Gn: { x: 46, z: 64, y: -41, r: 6.5, h: 7, name: 'Range Hollow' },
  H: { x: 38, z: 14, y: -40.5, r: 6, h: 6, name: 'Crystal Pocket' },
};
export const CAVE_EDGES = [['A', 'B'], ['B', 'C'], ['B', 'E'], ['C', 'D'], ['E', 'F'], ['E', 'Gn'], ['A', 'H'], ['H', 'Gn'], ['D', 'F']];
const TUN_R = 2.5, TUN_H = 4.4, TOP = -14;
// the glowing guide path A -> B -> E -> F (lesson "Find the Storm Sanctum")
const GUIDE = ['A', 'B', 'E', 'F'];

export function makeCave(w, opts) {
  const N = CAVE_NODES; const shapes = [];
  for (const k in N) shapes.push({ k, c: true, ...N[k] });
  for (const [a, b] of CAVE_EDGES) shapes.push({ a: N[a], b: N[b], r: TUN_R, h: TUN_H });
  const cave = {
    active: false, built: null, top: TOP, ret: opts.ret, exits: opts.exits, nodes: N,
    under(y) { return this.active && y < TOP; },
    // signed distance to the walkable floor plan + blended floor height and ceiling height
    field(x, z) {
      let mn = 1e9; const cand = [];
      for (const s of shapes) { let d, y, h;
        if (s.c) { d = Math.hypot(x - s.x, z - s.z) - s.r; y = s.y; h = s.h; }
        else { const ax = s.a.x, az = s.a.z, bx = s.b.x - ax, bz = s.b.z - az; let t = ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz); t = Math.max(0, Math.min(1, t));
          d = Math.hypot(x - (ax + bx * t), z - (az + bz * t)) - s.r; y = s.a.y + (s.b.y - s.a.y) * t; h = s.h; }
        if (d < mn) mn = d; if (d < 8) cand.push([d, y, h]); }
      if (!cand.length) return { sd: mn, y: -40, h: 4 };
      let sw = 0, sy = 0, sh = 0; for (const [d, y, h] of cand) { const wgt = Math.exp(-3 * (d - mn)); sw += wgt; sy += y * wgt; sh += h * wgt; }
      return { sd: mn, y: sy / sw, h: sh / sw };
    },
    bump(x, z) { return (fbm2(x * 0.22, z * 0.22, 41, 3) - 0.5) * 0.5; },
    floorAt(x, z) { const f = this.field(x, z); return f.y + this.bump(x, z); },
    ceilAt(x, z) { const f = this.field(x, z); return f.y + f.h * (0.9 + fbm2(x * 0.15, z * 0.15, 43, 2) * 0.2); },
    // push a point back inside the cave plan (r = body radius)
    constrain(pos, r) {
      const f = this.field(pos.x, pos.z); if (f.sd < -r) return;
      // find the shape that contains it best and project onto its inner edge
      let best = null, bd = 1e9;
      for (const s of shapes) { let cx, cz, d;
        if (s.c) { cx = s.x; cz = s.z; d = Math.hypot(pos.x - cx, pos.z - cz) - s.r; }
        else { const ax = s.a.x, az = s.a.z, bx = s.b.x - ax, bz = s.b.z - az; let t = ((pos.x - ax) * bx + (pos.z - az) * bz) / (bx * bx + bz * bz); t = Math.max(0, Math.min(1, t)); cx = ax + bx * t; cz = az + bz * t; d = Math.hypot(pos.x - cx, pos.z - cz) - s.r; }
        if (d < bd) { bd = d; best = { cx, cz, R: s.r }; } }
      if (!best) return; const dx = pos.x - best.cx, dz = pos.z - best.cz, L = Math.hypot(dx, dz) || 1; const k = Math.max(0.1, best.R - r - 0.02);
      pos.x = best.cx + dx / L * k; pos.z = best.cz + dz / L * k;
    },
    // the camera stays inside the rock: walk from the head toward the wanted spot, stop before leaving the cave
    camClamp(from, to) {
      let last = from.clone(); for (let i = 1; i <= 8; i++) { const p = B.Vector3.Lerp(from, to, i / 8); const f = this.field(p.x, p.z);
        if (f.sd > -0.5 || p.y > f.y + f.h * 0.82 || p.y < f.y + 0.3) return B.Vector3.Lerp(from, last, 0.92); last = p; }
      return to;
    },
  };
  return cave;
}

// ---------------- geometry (built on enter, disposed on exit) ----------------
function buildCaveMeshes(g, cave) {
  const s = G.scene; const root = new B.TransformNode('underground', s); const N = cave.nodes; const lite = G.preset === 'LOW';
  // baked light sources: crystals, mushrooms, the sanctum, exit shafts
  const lights = []; const R = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(9091);
  const crystals = [], shrooms = [], guide = []; const cyan = [0.3, 0.9, 1.1], violet = [0.8, 0.4, 1.2], gold = [1.2, 0.85, 0.4], pink = [1.1, 0.4, 0.8];
  for (const k in N) { const n = N[k]; const cnt = k === 'F' ? 10 : k === 'D' ? 14 : 6;
    for (let i = 0; i < cnt; i++) { const a = R() * 6.28, rr = n.r - 0.6 - R() * 1.0; const x = n.x + Math.cos(a) * rr, z = n.z + Math.sin(a) * rr; const y = cave.floorAt(x, z);
      if (k === 'D' || (i % 2 && k !== 'F')) { shrooms.push([x, y, z, 0.7 + R() * 0.9, R() * 6]); lights.push([x, y + 0.6, z, 4.5, k === 'D' ? pink : gold]); }
      else { crystals.push([x, y, z, 0.8 + R() * 1.6, R() * 6, k === 'F' ? 1 : (i % 3 ? 0 : 1)]); lights.push([x, y + 1, z, 5.5, k === 'F' || i % 3 === 0 ? violet : cyan]); } } }
  // tunnels: a crystal or mushroom every ~7 m along the walls
  for (const [a, b] of CAVE_EDGES) { const A = N[a], Bn = N[b]; const L = Math.hypot(Bn.x - A.x, Bn.z - A.z); const nx = -(Bn.z - A.z) / L, nz = (Bn.x - A.x) / L;
    for (let t = 0.18; t < 0.85; t += 7 / L) { const sd = (Math.round(t * 10) % 2) ? 1 : -1; const x = A.x + (Bn.x - A.x) * t + nx * sd * (TUN_R - 0.5), z = A.z + (Bn.z - A.z) * t + nz * sd * (TUN_R - 0.5); const y = cave.floorAt(x, z);
      if (R() < 0.5) { shrooms.push([x, y, z, 0.6 + R() * 0.5, R() * 6]); lights.push([x, y + 0.5, z, 4, gold]); } else { crystals.push([x, y, z, 0.7 + R() * 0.8, R() * 6, R() < 0.5 ? 0 : 1]); lights.push([x, y + 1, z, 4.5, cyan]); } } }
  // guide stones from the grotto to the sanctum
  for (let i = 0; i < GUIDE.length - 1; i++) { const A = N[GUIDE[i]], Bn = N[GUIDE[i + 1]]; const L = Math.hypot(Bn.x - A.x, Bn.z - A.z); for (let d = A.r * 0.6; d < L - Bn.r * 0.6; d += 2.6) { const x = A.x + (Bn.x - A.x) * d / L, z = A.z + (Bn.z - A.z) * d / L; guide.push([x, cave.floorAt(x, z), z]); lights.push([x, cave.floorAt(x, z) + 0.3, z, 2.2, [0.9, 0.75, 0.35]]); } }
  // the sanctum + exits glow
  lights.push([N.F.x, N.F.y + 3, N.F.z, 13, [0.6, 0.75, 1.3]]);
  for (const ex of cave.exits) lights.push([ex.x, cave.floorAt(ex.x, ex.z) + 3, ex.z, 6, [0.45, 0.5, 0.6]]);
  const lightAt = (x, y, z, out) => { out[0] = 0.12; out[1] = 0.1; out[2] = 0.17; for (const [lx, ly, lz, rad, c] of lights) { const dx = x - lx, dy = (y - ly) * 0.8, dz = z - lz; const d2 = dx * dx + dy * dy + dz * dz; if (d2 > rad * rad) continue; const k = 1 - Math.sqrt(d2) / rad; const q = k * k; out[0] += c[0] * q; out[1] += c[1] * q; out[2] += c[2] * q; } return out; };
  // ---- floor + ceiling grids over the cave's bounding box ----
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const k in N) { const n = N[k]; x0 = Math.min(x0, n.x - n.r - 4); x1 = Math.max(x1, n.x + n.r + 4); z0 = Math.min(z0, n.z - n.r - 4); z1 = Math.max(z1, n.z + n.r + 4); }
  const step = lite ? 1.5 : 1.2; const nx = Math.ceil((x1 - x0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1;
  const mkGrid = (ceiling) => { const pos = new Float32Array(nx * nz * 3), col = new Float32Array(nx * nz * 4), idx = []; const L = [0, 0, 0];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * step, z = z0 + j * step; const f = cave.field(x, z); const v = j * nx + i; let y;
      const meet = f.y + f.h * 0.62 + (fbm2(x * 0.3, z * 0.3, 47, 2) - 0.5) * 1.2;
      if (!ceiling) { y = f.y + cave.bump(x, z) + sm(-0.2, 1.8, f.sd) * (meet - f.y + 0.6) + Math.max(0, f.sd - 1.8) * 0.3; }
      else { const c = f.y + f.h * (0.9 + fbm2(x * 0.15, z * 0.15, 43, 2) * 0.2); y = c - sm(-1.6, 1.8, f.sd) * (c - meet + 0.4) - Math.max(0, f.sd - 1.8) * 0.3; }
      pos[v * 3] = x; pos[v * 3 + 1] = y; pos[v * 3 + 2] = z; lightAt(x, y, z, L);
      const n = fbm2(x * 0.5, z * 0.5 + (ceiling ? 9 : 0), 51, 2); const wall = sm(-0.4, 1.2, f.sd); const vein = (!ceiling && wall > 0.2 && n > 0.62) ? (n - 0.62) * 4 : 0;
      const band = 0.82 + 0.18 * Math.sin((y - f.y) * 2.3 + n * 4); const base = ceiling ? [0.3, 0.25, 0.42] : [0.52 - wall * 0.14, 0.44 - wall * 0.12, 0.6 - wall * 0.08]; const shade = (0.75 + n * 0.5) * (wall > 0.1 ? band : 1);
      col[v * 4] = Math.min(1, base[0] * shade * (0.45 + L[0] * 2.4) + vein * 0.1); col[v * 4 + 1] = Math.min(1, base[1] * shade * (0.45 + L[1] * 2.4) + vein * 0.55); col[v * 4 + 2] = Math.min(1, base[2] * shade * (0.45 + L[2] * 2.4) + vein * 0.6); col[v * 4 + 3] = 1; }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
      // skip quads far outside the cave (both grids meet there anyway)
      const fx = x0 + (i + 0.5) * step, fz = z0 + (j + 0.5) * step; if (cave.field(fx, fz).sd > 3.2) continue;
      if (!ceiling) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c); }
    const m = new B.Mesh(ceiling ? 'caveCeil' : 'caveFloor', s); const vd = new B.VertexData(); vd.positions = pos; vd.colors = col; vd.indices = idx; const nrm = []; B.VertexData.ComputeNormals(pos, idx, nrm); vd.normals = nrm; vd.applyToMesh(m);
    m.parent = root; m.isPickable = false; return m; };
  const rockM = new B.StandardMaterial('caveRock', s); rockM.disableLighting = true; rockM.emissiveColor = new B.Color3(1, 1, 1); rockM.diffuseColor = B.Color3.Black(); rockM.specularColor = B.Color3.Black(); rockM.fogEnabled = true; rockM.backFaceCulling = false; // seen from inside, either winding
  const floor = mkGrid(false), ceil = mkGrid(true); floor.material = rockM; ceil.material = rockM; floor.freezeWorldMatrix(); ceil.freezeWorldMatrix();
  // ---- props: thin instances (one draw call per kind) ----
  const thin = (name, tpl, mats) => { const buf = new Float32Array(Math.max(1, mats.length) * 16); mats.forEach((m, i) => m.copyToArray(buf, i * 16)); tpl.thinInstanceSetBuffer('matrix', buf, 16, true); tpl.parent = root; tpl.isPickable = false; tpl.name = name; tpl.thinInstanceRefreshBoundingInfo(false); tpl.freezeWorldMatrix(); return tpl; };
  const C = (x, y, z, sx, sy, sz, ry = 0, rx = 0) => B.Matrix.Compose(V3(sx, sy, sz), B.Quaternion.RotationYawPitchRoll(ry, rx, 0), V3(x, y, z));
  const cr = B.MeshBuilder.CreateCylinder('cr', { height: 1, diameterTop: 0, diameterBottom: 0.5, tessellation: 6 }, s); cr.bakeTransformIntoVertices(B.Matrix.Translation(0, 0.5, 0));
  const cr2 = cr.clone('cr2'); cr.material = glowMat('caveCrystalC', '#5fe8ff', 1.5); cr2.material = glowMat('caveCrystalV', '#c27bff', 1.6);
  const mc = [], mv = []; for (const [x, y, z, h, a, v] of crystals) { const list = v ? mv : mc; list.push(C(x, y - 0.1, z, 1, h, 1, a, 0.25)); list.push(C(x + 0.25, y - 0.1, z + 0.1, 0.6, h * 0.6, 0.6, a + 1, -0.4)); }
  thin('caveCrystals', cr, mc); thin('caveCrystalsV', cr2, mv);
  const stem = B.MeshBuilder.CreateCylinder('st', { height: 0.5, diameter: 0.09, tessellation: 6 }, s); stem.position.y = 0.25; const cap = B.MeshBuilder.CreateSphere('cp', { diameter: 0.42, segments: 6, slice: 0.5 }, s); cap.position.y = 0.48; cap.scaling.y = 0.6;
  const shroom = B.Mesh.MergeMeshes([stem, cap], true); shroom.material = glowMat('caveShroom', '#ff9ad2', 1.4); const ms = [];
  for (const [x, y, z, sc, a] of shrooms) for (let k = 0; k < 3; k++) ms.push(C(x + Math.cos(a + k * 2.1) * 0.35, y - 0.02, z + Math.sin(a + k * 2.1) * 0.35, sc * (1 - k * 0.22), sc * (1 - k * 0.22), sc * (1 - k * 0.22), a));
  thin('caveShrooms', shroom, ms);
  const st = B.MeshBuilder.CreateCylinder('gs', { height: 0.06, diameter: 0.55, tessellation: 8 }, s); st.material = glowMat('caveGuide', '#ffd27a', 1.3);
  thin('caveGuide', st, guide.map(([x, y, z]) => C(x, y + 0.03, z, 1, 1, 1)));
  // ---- exit shafts: a pale beam from the ceiling + a rope / root ladder ----
  const beamM = glowMat('caveBeam', '#dfe8ff', 1.1, 0.22); beamM.disableDepthWrite = true; beamM.backFaceCulling = false; const ropeM = pbr('caveRope', { color: '#7a5a3a', rough: 0.9 });
  const shafts = [];
  for (const ex of cave.exits) { const y = cave.floorAt(ex.x, ex.z); const b = B.MeshBuilder.CreateCylinder('caveShaft', { height: 9, diameterTop: 2.2, diameterBottom: 1.4, tessellation: 12, cap: B.Mesh.NO_CAP }, s); b.position.set(ex.x, y + 4.5, ex.z); b.material = beamM; b.parent = root; b.isPickable = false; shafts.push(b);
    if (ex.rope) { const rp = B.MeshBuilder.CreateCylinder('caveRopeM', { height: 9, diameter: 0.07, tessellation: 5 }, s); rp.position.set(ex.x + 0.3, y + 4.5, ex.z); rp.material = ropeM; rp.parent = root; } }
  // ---- the Storm Sanctum: altar, the Storm Crystal, three storm shards (lightning practice) ----
  const F = N.F, fy = cave.floorAt(F.x, F.z);
  const altar = B.MeshBuilder.CreateCylinder('stormAltar', { height: 1.0, diameterTop: 2.2, diameterBottom: 2.8, tessellation: 10 }, s); altar.position.set(F.x, fy + 0.5, F.z); altar.material = pbr('caveAltar', { color: '#3a3250', rough: 0.8 }); altar.parent = root;
  const ring = B.MeshBuilder.CreateTorus('stormRing', { diameter: 5.5, thickness: 0.12, tessellation: 40 }, s); ring.position.set(F.x, fy + 0.06, F.z); ring.material = glowMat('stormRingM', '#8fd0ff', 1.6); ring.parent = root;
  const crystal = B.MeshBuilder.CreatePolyhedron('stormCrystal', { type: 1, size: 0.75 }, s); crystal.scaling.y = 1.7; crystal.position.set(F.x, fy + 2.4, F.z); crystal.material = glowMat('stormCrystalM', '#a8dcff', 2.2); crystal.parent = root;
  const shardMat = glowMat('stormShardM', '#7fb8ff', 1.4), shardHit = glowMat('stormShardHit', '#20283a', 0.6);
  const shards = [0, 1, 2].map(i => { const a = i / 3 * 6.28 + 0.5, x = F.x + Math.cos(a) * 7.5, z = F.z + Math.sin(a) * 7.5, y = cave.floorAt(x, z);
    const m = B.MeshBuilder.CreatePolyhedron('stormShard' + i, { type: 1, size: 0.45 }, s); m.scaling.y = 2; m.position.set(x, y + 1.2, z); m.material = g.s.flags['shard' + i] ? shardHit : shardMat; m.parent = root; return { m, pos: V3(x, y, z), i }; });
  // ---- Crystal Pocket chest ----
  const H = N.H; const chest = makeChest(V3(H.x + 2, cave.floorAt(H.x + 2, H.z), H.z + 1), -1.2); chest.root.parent = root; if (g.s.flags.caveChest) chest.open();
  // dust / spores near the player
  const ps = new B.ParticleSystem('caveSpores', lite ? 40 : 90, s); ps.particleTexture = G.scene.getTextureByName('tDot') || new B.Texture(null, s); ps.emitter = V3(0, 0, 0); ps.minEmitBox = V3(-9, -1, -9); ps.maxEmitBox = V3(9, 4, 9);
  ps.color1 = new B.Color4(0.6, 0.9, 1, 0.7); ps.color2 = new B.Color4(1, 0.6, 0.9, 0.6); ps.colorDead = new B.Color4(0, 0, 0, 0); ps.minSize = 0.03; ps.maxSize = 0.08; ps.minLifeTime = 3; ps.maxLifeTime = 6; ps.emitRate = lite ? 8 : 18; ps.gravity = V3(0, 0.05, 0);
  ps.direction1 = V3(-0.1, 0.05, -0.1); ps.direction2 = V3(0.1, 0.2, 0.1); ps.minEmitPower = 0.1; ps.maxEmitPower = 0.3; ps.blendMode = B.ParticleSystem.BLENDMODE_ADD; ps.start();
  for (const m of root.getChildMeshes()) { if (m.material && !m.material.isFrozen && m !== crystal) m.material.freeze && m.material.freeze(); }
  return { root, crystal, shards, chest, ps, shafts, ring, shardMat, shardHit };
}

// ---------------- setup on the meadow (called from story.setupMeadow) ----------------
export function installCave(g, w, pool) {
  const exits = [
    { id: 'A', x: CAVE_NODES.A.x + 3.5, z: CAVE_NODES.A.z - 2, label: 'Swim back up into the pool', up: () => V3(pool.x, pool.floor + 0.3, pool.z + 1), swim: true },
    { id: 'C', x: CAVE_NODES.C.x + 1.5, z: CAVE_NODES.C.z, label: 'Climb the rope up the old well', up: () => V3(CAVE_NODES.C.x + 2.6, 0, CAVE_NODES.C.z + 1.6), rope: true },
    { id: 'D', x: CAVE_NODES.D.x + 3, z: CAVE_NODES.D.z - 4, label: 'Climb the roots up to the waterfall hollow', up: () => V3(-36, 0, 48), rope: true },
    { id: 'Gn', x: CAVE_NODES.Gn.x, z: CAVE_NODES.Gn.z + 2.5, label: 'Climb the root ladder up to the target range', up: () => V3(44, 0, 58), rope: true },
  ];
  const cave = makeCave(w, { exits, ret: { x: 21.3, y: 0.5, z: -16.5, yaw: Math.PI } }); w.cave = cave; cave.pool = pool;
  const s = g.s; const N = CAVE_NODES;
  // entrances: the hidden passage at the bottom of the pool, and (once found) the old well
  g.addInteract('cavePassage', V3(pool.hole.x, pool.floor, pool.hole.z), 'Swim into the hidden passage', () => enterCave(g, 'A'), { verb: 'Enter', r: 1.7, enabled: () => g.player.pos.y < pool.floor + 1.8 });
  g.addInteract('caveWell', V3(-19, 0, 22), 'Climb down the old well', () => enterCave(g, 'C'), { verb: 'Climb', r: 2.6, enabled: () => !!s.flags.caveFound });
  // exits (underground only)
  for (const ex of exits) g.addInteract('caveExit' + ex.id, V3(ex.x, 0, ex.z), ex.label, () => exitCave(g, ex), { verb: 'Climb', r: 2.2, cave: true });
  g.addInteract('stormCrystal', V3(N.F.x, 0, N.F.z), 'Touch the Storm Crystal', () => stormScene(g), { verb: 'Touch', r: 3.4, cave: true, enabled: () => !s.flags.lightning });
  g.addInteract('caveChest', V3(N.H.x + 2, 0, N.H.z + 1), 'Open the chest', () => { if (s.flags.caveChest || !cave.built) return; s.flags.caveChest = 1; cave.built.chest.open(); Audio.sfx('chest'); s.syn += 5; s.potions += 1; g.addXP(10); UI.toast('Chest: +5 SYN · +1 Heart Potion'); UI.updateHud(); g.save(); }, { verb: 'Open', r: 2, cave: true, enabled: () => !s.flags.caveChest });
  w.disposers = w.disposers || []; w.disposers.push(() => { if (cave.built) teardownMeshes(g, cave); cave.active = false; });
  // fog + slow spin, only while down
  w.updaters.push((dt, t) => { const b = cave.built; if (!b || !cave.active) return; b.crystal.rotation.y += dt * 0.6; b.crystal.position.y = cave.floorAt(N.F.x, N.F.z) + 2.4 + Math.sin(t * 1.4) * 0.12; b.ps.emitter = g.player.pos;
    b.ring.scaling.setAll(1 + Math.sin(t * 2) * 0.03); });
  return cave;
}
function teardownMeshes(g, cave) { const b = cave.built; if (!b) return; b.ps.dispose(); const mats = new Set(); for (const m of b.root.getChildMeshes()) if (m.material) mats.add(m.material); b.root.dispose(false, false); for (const m of mats) { if (!m.getBindedMeshes || !m.getBindedMeshes().filter(x => !x.isDisposed()).length) m.dispose(); } cave.built = null; }

let fogObs = null;
export async function enterCave(g, at = 'A') {
  const w = g.world, cave = w.cave, s = g.s; if (!cave || cave.active || g.cut) return; g.player.frozen = true; UI.fade(true); await wait(380);
  if (!cave.built) cave.built = buildCaveMeshes(g, cave);
  cave.active = true; cave.stash = { enemies: g.enemies, targets: g.targets }; for (const e of g.enemies) e.root.setEnabled(false); g.enemies = [];
  g.targets = []; registerShards(g, cave); w.root.setEnabled(false); if (g.whaleCloud) g.whaleCloud.setEnabled(false);
  if (G.densityMeshes) for (const m of G.densityMeshes) if (!m.isDisposed()) { m._caveWas = m.isEnabled(); m.setEnabled(false); }
  const sc = G.scene; const fb = w.fogBase; cave.fog0 = fb ? { c: fb.c.clone(), d: fb.d } : { c: sc.fogColor.clone(), d: sc.fogDensity }; // the dry-land fog, never the pool's teal (owner bug 2026-12-10)
  if (!fogObs) fogObs = sc.onBeforeRenderObservable.add(() => { const cv = g.world && g.world.cave; if (!cv || !cv.active) return; sc.fogColor.set(0.02, 0.015, 0.045); sc.fogDensity = 0.045; });
  const n = CAVE_NODES[at === 'C' ? 'C' : 'A']; const sp = at === 'C' ? V3(n.x + 2.5, 0, n.z - 1.5) : V3(n.x - 1.5, 0, n.z + 1.5);
  const p = V3(sp.x, cave.floorAt(sp.x, sp.z), sp.z); g.player.teleport(p, at === 'C' ? 0.6 : -0.4); g.player.vel.setAll(0); g.cam.recenter(g.player.yaw);
  placeCompanions(g, p);
  const first = !s.flags.caveFound; s.flags.caveFound = 1; g.player.frozen = false; UI.fade(false); Audio.sfx('portal');
  g.emit('cave', true); g.save();
  if (first) { await UI.card('<small>Secret</small><h2>THE UNDERGROUND</h2><p>It runs under the whole meadow.</p><small>Follow the gold stones to the Storm Sanctum</small>', 2600); }
  else UI.toast('✦ The Underground · ' + (at === 'C' ? 'Well Chamber' : 'Pool Grotto'));
}
export async function exitCave(g, ex) {
  const w = g.world, cave = w.cave; if (!cave || !cave.active) return; g.player.frozen = true; UI.fade(true); await wait(380);
  cave.active = false; w.root.setEnabled(true); if (G.densityMeshes) for (const m of G.densityMeshes) if (!m.isDisposed() && m._caveWas !== false) m.setEnabled(true);
  if (g.whaleCloud && G.P.whale) g.whaleCloud.setEnabled(true);
  for (const e of cave.stash.enemies) { e.root.setEnabled(true); } g.enemies = cave.stash.enemies.filter(e => e.alive).concat(g.enemies.filter(e => e.alive)); g.targets = cave.stash.targets; cave.stash = null;
  const sc = G.scene; if (cave.fog0) { sc.fogColor = cave.fog0.c.clone(); sc.fogDensity = cave.fog0.d; }
  teardownMeshes(g, cave);
  const up = ex.up(); const y = ex.swim ? up.y : w.groundAt(up.x, up.z); const p = V3(up.x, y, up.z); g.player.teleport(p, 0); if (ex.swim) { g.player.pos.y = up.y; g.player.vy = 2.5; }
  g.cam.recenter(g.player.yaw); placeCompanions(g, ex.swim ? V3(cave.ret.x, 0, cave.ret.z) : p);
  g.player.frozen = false; UI.fade(false); Audio.sfx('jump'); g.emit('cave', false); g.save();
}
function placeCompanions(g, p) {
  for (const c of g.companions || []) { if (!c.a.pivot.isEnabled()) continue; const off = V3((Math.random() - 0.5) * 2.4, 0, -1.6 - Math.random()); c.place(p.add(off), g.player.yaw); if (c.mode === 'goto') c.mode = 'follow'; }
}
function registerShards(g, cave) {
  const b = cave.built, s = g.s; for (const sh of b.shards) { if (s.flags['shard' + sh.i]) continue;
    g.targets.push({ caveShard: true, pos: sh.pos, h: 1.2, r: 0.7, onHit: (dmg, o) => {
      if (s.flags['shard' + sh.i]) return 'ok';
      if (!o.lightning) { FX.burst(sh.pos.add(V3(0, 1.2, 0)), '#7fb8ff', 6); UI.toast('Only lightning breaks a storm shard'); return 'block'; }
      s.flags['shard' + sh.i] = 1; sh.m.material = b.shardHit; sh.m.scaling.y = 0.8; FX.burst(sh.pos.add(V3(0, 1.2, 0)), '#cfe9ff', 40, { up: 1 }); Audio.sfx('bell'); g.emit('shard', sh.i); g.targets = g.targets.filter(t => !(t.caveShard && t.pos === sh.pos)); g.save(); return 'ok'; } }); }
}
// touching the Storm Crystal: Shadow Man's lesson, then the bolt is his
async function stormScene(g) {
  const s = g.s, cave = g.world.cave, b = cave.built; if (s.flags.lightning || !b) return; g.removeInteract('stormCrystal');
  const F = CAVE_NODES.F, fy = cave.floorAt(F.x, F.z); const p = g.player.pos.clone(); const sm = g.story && g.story.sm;
  if (sm) { sm.a.setEnabled(true); sm.place(V3(F.x + 2.6, fy, F.z - 2.2), -0.8); sm.mode = 'face'; g.story.smoke && g.story.smoke.start(); }
  const c = b.crystal.position;
  await new Cutscene(g, [
    { cam: { pos: [F.x - 6, fy + 3.5, F.z - 7], look: [c.x, c.y, c.z], pos2: [F.x - 4, fy + 2.8, F.z - 5] }, dur: 3, line: ['', 'Deep under the portal hill, the Storm Crystal hums.'] },
    { cam: { pos: [F.x + 0.5, fy + 2.2, F.z - 4.5], look: [F.x + 2.6, fy + 1.7, F.z - 2.2] }, line: ['SHADOW MAN', 'Your first attack was a song. This one is a storm. Point it at what threatens you. Never at the people you love.'], dof: 2.6 },
    { cam: { pos: [p.x + 2, p.y + 2, p.z - 2.5], look: [c.x, c.y, c.z] }, dur: 2.6, line: ['', 'He touches the crystal. Lightning runs up his arm.'], act: () => { FX.burst(c, '#cfe9ff', 60, { up: 1 }); Audio.sfx('thunder'); g.cam.shake(0.25); } },
    { cam: { pos: [F.x + 0.5, fy + 2.2, F.z - 4.5], look: [F.x + 2.6, fy + 1.7, F.z - 2.2] }, line: ['SHADOW MAN', 'Break the three storm shards around this room. Aim with your eyes; the bolt finds what is in front of you.'] },
  ]).run();
  s.flags.lightning = 1; giveLightning(s); b.crystal.material = glowMat('stormCrystalDim', '#5a7a9a', 0.9); UI.updateHud(); g.addXP(20); g.save();
  UI.toast('⚡ ATTACK 2 UNLOCKED: Lightning Bolt (hotbar slot 2)', 4200);
  if (sm) sm.mode = 'follow'; g.emit('lightningUnlocked');
}
