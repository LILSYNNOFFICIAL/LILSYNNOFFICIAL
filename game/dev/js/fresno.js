// ROAD TO HER: the secret Fresno map (Level 1002), built from real streets.
// Owner 2026-12-07 5:18 PM PT: "THIS IS A MAP OF THE AREA - VAN NESS IS A WOODSEY AREA WITH TONS OF PINE TREES - YOURE GONNA HAVE TO VIEW
// STREET MAPS OF ALL OF FRESNO TO UNDERSTAND WHAT EVERY STREET, EVERY BUILDING AND EVERY HOUSE LOOKS LIKE - THIS IS GONNA BE A VERY LARGE MAP".
// Data: data/fresno-map.json from OpenStreetMap (© OpenStreetMap contributors, ODbL), made by tools/gen-fresno.mjs.
// 1 unit = 1 m, origin = N Van Ness Blvd at Shields Ave (the start of Christmas Tree Lane), +z north. Box: Shields..Shaw x Palm..Blackstone.
// Real: every street, canals, rail lines, parks, every building outline (OSM where mapped, Microsoft ML footprints traced from aerial
// imagery for the rest, with their measured heights), and the named businesses/schools/churches from OSM as signs. Not real: wall colours,
// roof shapes, windows and what each house looks like up close (README 5.7, PARTIALLY IMPLEMENTED).
// GPU memory rule (README top): everything is thin instances in 300 m chunks; only chunks within view distance are enabled; no new textures
// except the one lane-sign texture.
import { G, pbr, glowMat } from './gfx.js';
import { nightcrawlerWalker } from './cryptids.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const CH = 300; // chunk size (m). Was 400 (200 tried: 7.2k meshes, slower CPU): on LOW (far 220) chunks out to ~520 m stayed on and drew ~330k triangles (mobile lag, Hark 2026-12-12)
const LIGHTS = ['#ff3b3b', '#3bff6a', '#3b8bff', '#ffd23b', '#ff7ad8', '#ffffff'];
const WALLS = ['#e8dcc8', '#d8c8b0', '#c8d8e0', '#e0c8b8', '#d0d8c0', '#f0e8e0', '#b8a890', '#e8e0d0'];
const VN = 'North Van Ness Boulevard';
let DATA = null;
export async function loadFresno() { if (DATA) return DATA; const r = await fetch('assets/data/fresno-map.json'); DATA = await r.json(); return DATA; }
const hexC = (h) => { const c = B.Color3.FromHexString(h); return [c.r, c.g, c.b]; };
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
// the street-facing side of a building record [x,z,hw,hd,ang,h,kind,front]: front 1/-1 = +/- local v, 2/-2 = +/- local u
export function faceOf(b) { const a = b[4], f = b[7] || -1, c = Math.cos(a), s = Math.sin(a);
  if (Math.abs(f) === 2) { const sg = Math.sign(f); return { nx: c * sg, nz: s * sg, tx: -s, tz: c, ext: b[3], dep: b[2], yaw: -a + Math.PI / 2 }; }
  const sg = Math.sign(f); return { nx: -s * sg, nz: c * sg, tx: c, tz: s, ext: b[2], dep: b[3], yaw: -a }; }
// ear clipping for simple polygons (parks); ring = [[x,z],...] without the closing point
function earclip(ring) { const n = ring.length; const idx = [...Array(n).keys()]; let area = 0; for (let i = 0; i < n; i++) { const a = ring[i], b = ring[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; } if (area < 0) idx.reverse();
  const tris = []; const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let guard = 0;
  while (idx.length > 3 && guard++ < n * n) { let cut = false; for (let i = 0; i < idx.length; i++) { const i0 = idx[(i + idx.length - 1) % idx.length], i1 = idx[i], i2 = idx[(i + 1) % idx.length]; const A = ring[i0], Bp = ring[i1], Cp = ring[i2]; if (cross(A, Bp, Cp) <= 0) continue;
      let inside = false; for (const j of idx) { if (j === i0 || j === i1 || j === i2) continue; const P = ring[j]; if (cross(A, Bp, P) >= 0 && cross(Bp, Cp, P) >= 0 && cross(Cp, A, P) >= 0) { inside = true; break; } } if (inside) continue; tris.push([i0, i1, i2]); idx.splice(i, 1); cut = true; break; } if (!cut) break; }
  if (idx.length === 3) tris.push([idx[0], idx[1], idx[2]]); return tris; }
function segDist(x, z, ax, az, bx, bz) { const abx = bx - ax, abz = bz - az; const L2 = abx * abx + abz * abz || 1; let t = ((x - ax) * abx + (z - az) * abz) / L2; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - ax - abx * t, z - az - abz * t); }

// ---------- unit meshes ----------
function gableMesh(s) { // footprint [-1,1]^2, ridge along local x at y=1
  const P = [[-1, 0, -1], [1, 0, -1], [1, 1, 0], [-1, 1, 0], [-1, 0, 1], [1, 0, 1]];
  const tris = [[0, 2, 1], [0, 3, 2], [4, 5, 2], [4, 2, 3], [0, 4, 3], [1, 2, 5]]; const pos = [], idx = [];
  tris.forEach(t => { for (const k of t) { pos.push(...P[k]); idx.push(idx.length); } });
  const m = new B.Mesh('fGable', s); const vd = new B.VertexData(); vd.positions = pos; vd.indices = idx; const n = []; B.VertexData.ComputeNormals(pos, idx, n); vd.normals = n; vd.applyToMesh(m); return m; }
function pineMesh(s) { // trunk + three cones, vertex coloured (deodar / pine silhouette), height 1
  const parts = []; const tr = B.MeshBuilder.CreateCylinder('pt', { height: 0.3, diameterTop: 0.03, diameterBottom: 0.05, tessellation: 5 }, s); tr.position.y = 0.15; parts.push([tr, '#4a3424']);
  [[0.22, 0.5, 0.36], [0.45, 0.38, 0.28], [0.66, 0.3, 0.2]].forEach(([y, h, d]) => { const c = B.MeshBuilder.CreateCylinder('pc', { height: h, diameterTop: 0, diameterBottom: d, tessellation: 7 }, s); c.position.y = y + h / 2; parts.push([c, y > 0.5 ? '#1f4a2a' : '#173a22']); });
  for (const [m, col] of parts) { const c = hexC(col); const n = m.getTotalVertices(); const cols = []; for (let i = 0; i < n; i++) cols.push(c[0], c[1], c[2], 1); m.setVerticesData(B.VertexBuffer.ColorKind, cols); }
  return B.Mesh.MergeMeshes(parts.map(p => p[0]), true); }
function broadMesh(s) { const tr = B.MeshBuilder.CreateCylinder('bt', { height: 0.45, diameterTop: 0.05, diameterBottom: 0.08, tessellation: 5 }, s); tr.position.y = 0.22;
  const cr = B.MeshBuilder.CreateIcoSphere('bc', { radius: 0.32, subdivisions: 1 }, s); cr.position.y = 0.66; cr.scaling.y = 0.85;
  for (const [m, col] of [[tr, '#4a3424'], [cr, '#2a4a24']]) { const c = hexC(col); const n = m.getTotalVertices(); const cols = []; for (let i = 0; i < n; i++) cols.push(c[0], c[1], c[2], 1); m.setVerticesData(B.VertexBuffer.ColorKind, cols); }
  return B.Mesh.MergeMeshes([tr, cr], true); }

// ---------- the build ----------
export function buildFresno(w, data, opts = {}) {
  const s = G.scene, lite = G.P.lite, r = rng(1002); const root = new B.TransformNode('fresno', s); root.parent = w.root;
  const keepOut = opts.keepOut || (() => false);
  const chunks = new Map(); const ck = (x, z) => Math.floor(x / CH) + ',' + Math.floor(z / CH);
  const C = (x, z) => { const k = ck(x, z); let c = chunks.get(k); if (!c) { c = { k, x: (Math.floor(x / CH) + 0.5) * CH, z: (Math.floor(z / CH) + 0.5) * CH, walls: [], wallC: [], roofs: [], roofC: [], flat: [], wins: [], bulbs: [], bulbC: [], pines: [], broad: [], roads: [], lines: [], water: [], lamps: [], poles: [], meshes: [] }; chunks.set(k, c); } return c; };
  const MR = (x, y, z, sx, sy, sz, yaw = 0) => B.Matrix.Compose(V3(sx, sy, sz), B.Quaternion.RotationYawPitchRoll(yaw, 0, 0), V3(x, y, z));
  // Van Ness Blvd polyline (Christmas Tree Lane runs Shields -> Shaw)
  const vnSegs = []; for (const rd of data.roads) if (rd.n === VN) for (let i = 0; i < rd.p.length - 2; i += 2) vnSegs.push([rd.p[i], rd.p[i + 1], rd.p[i + 2], rd.p[i + 3]]);
  const vnDist = (x, z) => { let b = 1e9; for (const q of vnSegs) { if (Math.abs(q[1] - z) > 400 && Math.abs(q[3] - z) > 400) continue; const d = segDist(x, z, ...q); if (d < b) b = d; } return b; };
  const onLane = z => z > -15 && z < 3200;
  // ----- road clearance: no tree, trunk or yard tree may stand on any street (owner 2026-12-07 9:46 PM PT: "trees in the middle of the street") -----
  const RG = 40, rgrid = new Map(); for (const rd of data.roads) { if (['footway', 'path', 'steps', 'cycleway', 'track'].includes(rd.c)) continue; const hw = rd.w / 2, p = rd.p;
    for (let i = 0; i < p.length - 2; i += 2) { const sg = [p[i], p[i + 1], p[i + 2], p[i + 3], hw]; const len = Math.hypot(sg[2] - sg[0], sg[3] - sg[1]); const n = Math.max(1, Math.ceil(len / (RG * 0.5))); const seen = new Set();
      for (let k = 0; k <= n; k++) { const x = sg[0] + (sg[2] - sg[0]) * k / n, z = sg[1] + (sg[3] - sg[1]) * k / n; const key = Math.floor(x / RG) + ',' + Math.floor(z / RG); if (seen.has(key)) continue; seen.add(key); if (!rgrid.has(key)) rgrid.set(key, []); rgrid.get(key).push(sg); } } }
  const offRoad = (x, z, rr) => { const k0 = Math.floor(x / RG), k1 = Math.floor(z / RG); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const q of rgrid.get((k0 + i) + ',' + (k1 + j)) || []) if (segDist(x, z, q[0], q[1], q[2], q[3]) < q[4] + rr + 1.2) return false; return true; };
  const yardOK = (x, z) => offRoad(x, z, 1.4);
  // collision grid (buildings + lane trunks)
  const CG = 50, cgrid = new Map(); const cput = (x, z, o) => { const k = Math.floor(x / CG) + ',' + Math.floor(z / CG); if (!cgrid.has(k)) cgrid.set(k, []); cgrid.get(k).push(o); };
  // ----- buildings -----
  let nHouse = 0; const litHouses = [];
  for (const b of data.buildings) { const [x, z, hw, hd, ang, h, kind, front] = b; if (keepOut(x, z, Math.max(hw, hd))) continue; const c = C(x, z); const yaw = -ang;
    const col = kind === 1 ? '#c8c0b8' : kind === 5 ? '#d8c8a8' : kind === 2 ? '#d8b8a0' : kind === 3 || kind === 4 ? '#a8a49c' : WALLS[Math.floor(r() * WALLS.length)];
    c.walls.push(MR(x, h / 2, z, hw * 2, h, hd * 2, yaw)); c.wallC.push(...hexC(col), 1);
    const house = kind === 0 || kind === 7 || kind === 8; const roofH = house ? Math.min(hw, hd) * 0.55 : 0;
    if (house) { const along = hw >= hd; c.roofs.push(MR(x, h, z, (along ? hw : hd) * 1.08, roofH, (along ? hd : hw) * 1.08, along ? yaw : yaw + Math.PI / 2)); const rc = ['#4a3a3a', '#5a4a40', '#3a3a40', '#6a4a3a'][Math.floor(r() * 4)]; c.roofC.push(...hexC(rc), 1); nHouse++; }
    else c.flat.push(MR(x, h + 0.15, z, hw * 2.04, 0.3, hd * 2.04, yaw));
    // windows: dark everywhere (owner 2026-12-07 9:47 PM PT: 605 E Yale is the only house with all its lights on; yale.js lights it)
    if (false) { const F = faceOf(b); const n = Math.max(1, Math.floor(F.ext / 3)); for (let j = 0; j < n; j++) { if (r() < 0.35) continue; const t = (j + 0.5) / n * 2 - 1; const wx = x + F.tx * t * F.ext * 0.8 + F.nx * (F.dep + 0.03), wz = z + F.tz * t * F.ext * 0.8 + F.nz * (F.dep + 0.03); c.wins.push(MR(wx, Math.min(h * 0.55, 1.7), wz, 1.1, 1.0, 0.06, F.yaw)); } }
    // Christmas lights: Christmas Tree Lane only
    const lane = onLane(z) && vnDist(x, z) < 70; if (house && lane) litHouses.push([b, lane]); // only Christmas Tree Lane keeps its decorations; every other house is dark
    cput(x, z, { x, z, hw, hd, c: Math.cos(-ang), s: Math.sin(-ang) }); }
  for (const [b, lane] of litHouses) { const [x, z, hw, hd, ang, h] = b; const c = C(x, z); const pal = lane ? LIGHTS : r() < 0.5 ? ['#ffffff', '#ffe8b0'] : LIGHTS;
    { const F = faceOf(b); const nx = F.nx, nz = F.nz; const step = lite ? 1.6 : 1.0; for (let t = -F.ext; t <= F.ext; t += step) { const bx = x + F.tx * t + nx * (F.dep + 0.1), bz = z + F.tz * t + nz * (F.dep + 0.1); c.bulbs.push(MR(bx, h + 0.02, bz, 0.22, 0.22, 0.22)); c.bulbC.push(...hexC(pal[Math.floor(r() * pal.length)]), 1); }
      if (lane) { // a lit tree in the yard toward the street
        const tx = x + nx * (F.dep + 5) + F.tx * (r() - 0.5) * F.ext, tz = z + nz * (F.dep + 5) + F.tz * (r() - 0.5) * F.ext; const th = 2.4 + r() * 1.6; if (!yardOK(tx, tz)) continue; c.pines.push(MR(tx, 0, tz, th * 1.2, th, th * 1.2, r() * 6));
        for (let j = 0; j < (lite ? 8 : 16); j++) { const a = j * 2.4, hy = 0.15 + (j % 8) / 8 * 0.8; const rr = th * 0.42 * (1 - hy * 0.85); c.bulbs.push(MR(tx + Math.cos(a) * rr, th * hy + 0.3, tz + Math.sin(a) * rr, 0.2, 0.2, 0.2)); c.bulbC.push(...hexC(LIGHTS[(j + nHouse) % LIGHTS.length]), 1); } } } }
  // ----- roads, canals -----
  const RC = { motorway: '#26262a', trunk: '#26262a', primary: '#2a2a2e', secondary: '#2c2c30', tertiary: '#2e2e32', residential: '#303034', unclassified: '#303034', living_street: '#323236', service: '#34343a', footway: '#6a6660', path: '#5a5448', cycleway: '#4a4a52', steps: '#6a6660', pedestrian: '#5a5650', track: '#4a4236', construction: '#3a3a3a' };
  const RY = { motorway: 0.07, trunk: 0.07, primary: 0.065, secondary: 0.06, tertiary: 0.055, residential: 0.05, unclassified: 0.05, living_street: 0.05, service: 0.045, footway: 0.04, path: 0.04, cycleway: 0.04, steps: 0.04, pedestrian: 0.04, track: 0.04, construction: 0.05 };
  const named = []; // street-name samples for the HUD
  for (const rd of data.roads) { const col = hexC(RC[rd.c] || '#303034'), y = RY[rd.c] || 0.05, hw = rd.w / 2; const p = rd.p; const major = ['primary', 'secondary', 'motorway', 'trunk'].includes(rd.c) || rd.n === VN;
    for (let i = 0; i < p.length - 2; i += 2) { const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3]; const len = Math.hypot(bx - ax, bz - az); if (len < 0.1) continue; const ux = (bx - ax) / len, uz = (bz - az) / len; const c = C((ax + bx) / 2, (az + bz) / 2);
      c.roads.push([ax - ux * hw * 0.5, az - uz * hw * 0.5, bx + ux * hw * 0.5, bz + uz * hw * 0.5, hw, y, col]);
      if (major && rd.c !== 'footway') c.lines.push([ax, az, bx, bz, 0.09, y + 0.01, hexC('#d8b03a')]);
      if (rd.n) for (let t = 0; t < len; t += 25) named.push([ax + ux * t, az + uz * t, rd.n]);
      if (major && !opts.realStreet) for (let t = 0; t < len; t += 55) { const lx = ax + ux * t - uz * (hw + 1.2), lz = az + uz * t + ux * (hw + 1.2); const cc = C(lx, lz); cc.poles.push(MR(lx, 3.5, lz, 0.16, 7, 0.16)); cc.lamps.push(MR(lx, 7.1, lz, 0.5, 0.3, 0.5)); } } }
  for (const p of data.rails || []) for (let i = 0; i < p.length - 2; i += 2) { const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3]; const len = Math.hypot(bx - ax, bz - az); if (len < 0.1) continue; C((ax + bx) / 2, (az + bz) / 2).roads.push([ax, az, bx, bz, 1.6, 0.045, hexC('#4a3a30')]); }
  for (const ww of data.waterways) { const p = ww.p, hw = ww.w / 2; for (let i = 0; i < p.length - 2; i += 2) { const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3]; const len = Math.hypot(bx - ax, bz - az); if (len < 0.1) continue; const ux = (bx - ax) / len, uz = (bz - az) / len; C((ax + bx) / 2, (az + bz) / 2).water.push([ax - ux * hw * 0.5, az - uz * hw * 0.5, bx + ux * hw * 0.5, bz + uz * hw * 0.5, hw, 0.035, null]); } }
  // ----- trees: tons of pines on Van Ness (owner), street trees and yard trees everywhere else -----
  const treeOK = (x, z, rr) => { if (!offRoad(x, z, rr)) return false; const k0 = Math.floor(x / CG), k1 = Math.floor(z / CG); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of cgrid.get((k0 + i) + ',' + (k1 + j)) || []) { if (o.r) { if (Math.hypot(o.x - x, o.z - z) < o.r + rr) return false; continue; } const dx = x - o.x, dz = z - o.z; const lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; if (Math.abs(lx) < o.hw + rr && Math.abs(lz) < o.hd + rr) return false; } return true; };
  for (const [ax, az, bx, bz] of vnSegs) { const len = Math.hypot(bx - ax, bz - az); if (len < 1) continue; const ux = (bx - ax) / len, uz = (bz - az) / len;
    for (let t = 0; t < len; t += lite ? 13 : 8.5) for (const sd of [-1, 1]) { const off = 9 + r() * 7; const x = ax + ux * t - uz * sd * off, z = az + uz * t + ux * sd * off; if (keepOut(x, z, 2) || !treeOK(x, z, 1.2)) continue; const h = 15 + r() * 12; const c = C(x, z); c.pines.push(MR(x, 0, z, h * 0.9, h, h * 0.9, r() * 6)); cput(x, z, { x, z, r: 0.55 });
      if (onLane(z) && r() < (lite ? 0.45 : 0.8)) { const nb = lite ? 10 : 22; for (let j = 0; j < nb; j++) { const f = j / nb; const a = f * 18 + sd; const rr = h * 0.17 * (1 - f * 0.8) + 0.4; c.bulbs.push(MR(x + Math.cos(a) * rr, h * (0.18 + f * 0.72), z + Math.sin(a) * rr, 0.32, 0.32, 0.32)); c.bulbC.push(...hexC(LIGHTS[(j + Math.floor(t)) % LIGHTS.length]), 1); } } } }
  for (const rd of data.roads) { if (!['residential', 'unclassified', 'tertiary', 'living_street', 'secondary'].includes(rd.c) || rd.n === VN) continue; const p = rd.p, hw = rd.w / 2;
    for (let i = 0; i < p.length - 2; i += 2) { const ax = p[i], az = p[i + 1], bx = p[i + 2], bz = p[i + 3]; const len = Math.hypot(bx - ax, bz - az); if (len < 10) continue; const ux = (bx - ax) / len, uz = (bz - az) / len;
      for (let t = 6; t < len - 4; t += lite ? 30 : 17) for (const sd of [-1, 1]) { if (r() < 0.3) continue; const off = hw + 2.4 + r() * 1.5; const x = ax + ux * t - uz * sd * off, z = az + uz * t + ux * sd * off; if (keepOut(x, z, 2) || !treeOK(x, z, 0.8)) continue; const c = C(x, z);
        if (r() < 0.55) { const h = 10 + r() * 10; c.pines.push(MR(x, 0, z, h * 0.8, h, h * 0.8, r() * 6)); } else { const h = 7 + r() * 5; c.broad.push(MR(x, 0, z, h * 0.9, h, h * 0.9, r() * 6)); } cput(x, z, { x, z, r: 0.35 }); } } }

  // ----- parks, golf, cemetery ground (one always-on mesh) and rail lines -----
  { const pos = [], idx = [], col = [], nrm = []; const GC = { park: '#2f5a2a', golf_course: '#3a6a30', pitch: '#3f7034', stadium: '#3a6a30', track: '#7a4a3a', cemetery: '#355a30', grass: '#36602e', recreation_ground: '#33602d' };
    for (const gr of data.greens || []) { const p = gr.p; const ring = []; for (let i = 0; i < p.length - 2; i += 2) ring.push([p[i], p[i + 1]]); if (ring.length < 3) continue; const tri = earclip(ring); const o = pos.length / 3; const cc = hexC(GC[gr.k] || '#2f5a2a'); const y = gr.k === 'pitch' || gr.k === 'track' ? 0.03 : 0.02;
      for (const [x, z] of ring) { pos.push(x, y, z); nrm.push(0, 1, 0); col.push(cc[0], cc[1], cc[2], 1); } for (const t of tri) idx.push(o + t[0], o + t[2], o + t[1]); }
    if (idx.length) { const m = new B.Mesh('fzGreens', s); const vd = new B.VertexData(); vd.positions = pos; vd.indices = idx; vd.normals = nrm; vd.colors = col; vd.applyToMesh(m); m.material = pbr('fzGreenM', { color: '#ffffff', rough: 0.95, unique: true }); m.material.backFaceCulling = false; m.parent = root; m.isPickable = false; m.receiveShadows = true; m.freezeWorldMatrix(); } }
  // ----- base ground under the whole map (the level's own terrain only covers the start area; beyond it was empty sky) -----
  { const [x0, z0, x1, z1] = data.bounds; const gnd = B.MeshBuilder.CreateGround('fzBaseGround', { width: x1 - x0 + 40, height: z1 - z0 + 40, subdivisions: 1 }, s); gnd.position.set((x0 + x1) / 2, -0.04, (z0 + z1) / 2);
    const gm = pbr('fzBaseGroundM', { color: '#3c4a30', rough: 0.97, unique: true }); gnd.material = gm; gnd.parent = root; gnd.isPickable = false; gnd.receiveShadows = true; gnd.freezeWorldMatrix(); }
  // ----- meshes per chunk -----
  const mats = { wall: pbr('fzWall', { color: '#ffffff', rough: 0.85 }), roof: pbr('fzRoof', { color: '#ffffff', rough: 0.9 }), flat: pbr('fzFlat', { color: '#6a6660', rough: 0.9 }), road: pbr('fzRoad', { color: '#ffffff', rough: 0.92, unique: true }), tree: pbr('fzTree', { color: '#ffffff', rough: 0.9, unique: true }), pole: pbr('fzPole', { color: '#3a3a40', rough: 0.6, metal: 0.4 }) };
  mats.road.backFaceCulling = false; // road/rail/canal ribbons are flat strips: draw both sides (they were culled from above, 2026-12-07)
  const win = glowMat('fzWin', '#ffcf8a', 1.3), lampM = glowMat('fzLamp', '#ffd9a0', 2.2), waterM = pbr('fzWater', { color: '#1f4a6a', rough: 0.15, metal: 0.3, unique: true }); waterM.backFaceCulling = false;
  const bulbM = new B.StandardMaterial('fzBulb', s); bulbM.disableLighting = true; bulbM.diffuseColor = B.Color3.White(); bulbM.emissiveColor = new B.Color3(0.35, 0.35, 0.35); bulbM.specularColor = B.Color3.Black();
  const tmpl = { box: B.MeshBuilder.CreateBox('fzBox', { size: 1 }, s), gable: gableMesh(s), pine: pineMesh(s), broad: broadMesh(s), bulb: B.MeshBuilder.CreateBox('fzBulbB', { size: 1 }, s) };
  for (const t of Object.values(tmpl)) { t.parent = root; t.setEnabled(false); t.isPickable = false; }
  const box = tmpl.box; box.bakeTransformIntoVertices(B.Matrix.Identity());
  const thin = (c, src, mat, list, colors, name) => { if (!list.length) return; const m = src.clone(name + c.k, root); m.makeGeometryUnique(); m.setEnabled(true); // own geometry: clones that share one geometry + thin instances drew each other's instance buffers (giant stretched walls/trees, 2026-12-07)
    m.material = mat; m.isPickable = false; m.alwaysSelectAsActiveMesh = false;
    const buf = new Float32Array(list.length * 16); list.forEach((x, i) => x.copyToArray(buf, i * 16)); m.thinInstanceSetBuffer('matrix', buf, 16, true); if (colors) m.thinInstanceSetBuffer('color', new Float32Array(colors), 4, true); m.thinInstanceRefreshBoundingInfo(false); m.freezeWorldMatrix(); c.meshes.push(m); return m; };
  const ribbons = (c, list, mat, name) => { if (!list.length) return; const pos = [], idx = [], col = [], nrm = []; for (const [ax, az, bx, bz, hw, y, cc] of list) { const len = Math.hypot(bx - ax, bz - az) || 1; const nx = -(bz - az) / len * hw, nz = (bx - ax) / len * hw; const o = pos.length / 3;
      pos.push(ax + nx, y, az + nz, ax - nx, y, az - nz, bx - nx, y, bz - nz, bx + nx, y, bz + nz); for (let k = 0; k < 4; k++) { nrm.push(0, 1, 0); col.push(...(cc || [1, 1, 1]), 1); } idx.push(o, o + 2, o + 1, o, o + 3, o + 2); }
    const m = new B.Mesh(name + c.k, s); const vd = new B.VertexData(); vd.positions = pos; vd.indices = idx; vd.normals = nrm; vd.colors = col; vd.applyToMesh(m); m.material = mat; m.parent = root; m.isPickable = false; m.receiveShadows = true; m.freezeWorldMatrix(); c.meshes.push(m); };
  let inst = 0;
  for (const c of chunks.values()) {
    thin(c, box, mats.wall, c.walls, c.wallC, 'fzW'); thin(c, tmpl.gable, mats.roof, c.roofs, c.roofC, 'fzR'); thin(c, box, mats.flat, c.flat, null, 'fzF'); thin(c, box, win, c.wins, null, 'fzWin');
    thin(c, tmpl.bulb, bulbM, c.bulbs, c.bulbC, 'fzB'); thin(c, tmpl.pine, mats.tree, c.pines, null, 'fzP'); thin(c, tmpl.broad, mats.tree, c.broad, null, 'fzT'); thin(c, box, mats.pole, c.poles, null, 'fzPo'); thin(c, box, lampM, c.lamps, null, 'fzL');
    ribbons(c, c.roads, mats.road, 'fzRd'); ribbons(c, c.lines, mats.road, 'fzLn'); ribbons(c, c.water, waterM, 'fzWa');
    inst += c.walls.length + c.roofs.length + c.wins.length + c.bulbs.length + c.pines.length + c.broad.length;
    for (const k of ['walls', 'wallC', 'roofs', 'roofC', 'flat', 'wins', 'bulbs', 'bulbC', 'pines', 'broad', 'roads', 'lines', 'water', 'lamps', 'poles']) c[k] = null; }
  // ----- the CHRISTMAS TREE LANE sign over Van Ness at Shields (owner photos) -----
  { const z0 = 14, span = 22; const pole = pbr('fzSignPole', { color: '#2a2a2a', rough: 0.6 }); for (const sx of [-1, 1]) { const p = B.MeshBuilder.CreateCylinder('laneSignPole', { height: 9, diameter: 0.35, tessellation: 8 }, s); p.position.set(sx * span / 2, 4.5, z0); p.material = pole; p.parent = root; cput(sx * span / 2, z0, { x: sx * span / 2, z: z0, r: 0.3 }); }
    // README 173: one-sided sign + a turned twin (a DOUBLESIDE plane showed the text mirrored from the back)
    const sign = B.MeshBuilder.CreatePlane('laneSign', { width: 15, height: 3.6 }, s); const dt = new B.DynamicTexture('laneSignT', { width: 1024, height: 256 }, s, true); const g = dt.getContext();
    g.clearRect(0, 0, 1024, 256); g.fillStyle = '#ffd97a'; g.shadowColor = '#ffb030'; g.shadowBlur = 18; g.font = 'bold 104px Georgia, serif'; g.textAlign = 'center'; g.fillText('CHRISTMAS', 512, 112); g.fillText('TREE LANE', 512, 228); dt.hasAlpha = true; dt.update();
    const sm = new B.StandardMaterial('laneSignM', s); sm.diffuseTexture = dt; sm.emissiveTexture = dt; sm.opacityTexture = dt; sm.disableLighting = true; sm.backFaceCulling = true; sign.material = sm; sign.parent = root; sign.position.set(0, 7.6, z0 + 0.02); sign.rotation.y = Math.PI; sign.isPickable = false;
    const sign2 = sign.clone('laneSignB'); sign2.position.z = z0 - 0.02; sign2.rotation.y = 0;   // reads right from both directions
    const wire = B.MeshBuilder.CreateBox('laneWire', { width: span, height: 0.04, depth: 0.04 }, s); wire.position.set(0, 8.9, z0); wire.material = pole; wire.parent = root; }
  // ----- streaming: only chunks near the player are drawn (GPU memory rule) -----
  const list = [...chunks.values()]; let acc = 1; const show = c => { for (const m of c.meshes) m.setEnabled(c.on); };
  w.updaters.push(dt => { acc += dt; if (acc < 0.4) return; acc = 0; const p = (opts.playerPos && opts.playerPos()) || V3(0, 0, 0); const R = (G.P.far || 220) + CH * 0.72; // chunk centre within far clip + half its diagonal: nothing past the far clip is kept on
    for (const c of list) { const on = Math.hypot(c.x - p.x, c.z - p.z) < R; if (on !== c.on) { c.on = on; show(c); } } });
  for (const c of list) { c.on = Math.hypot(c.x, c.z) < (G.P.far || 220) + CH * 0.72; show(c); }
  // ----- collisions (grid lookup instead of thousands of world boxes) -----
  const [bx0, bz0, bx1, bz1] = data.bounds;
  (w.colliders = w.colliders || []).push((pos, rr) => { pos.x = Math.max(bx0 + 5, Math.min(bx1 - 5, pos.x)); pos.z = Math.max(bz0 + 5, Math.min(bz1 - 5, pos.z));
    const k0 = Math.floor(pos.x / CG), k1 = Math.floor(pos.z / CG);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of cgrid.get((k0 + i) + ',' + (k1 + j)) || []) {
      if (o.r) { const dx = pos.x - o.x, dz = pos.z - o.z, d = Math.hypot(dx, dz), m = o.r + rr; if (d < m && d > 1e-6) { pos.x = o.x + dx / d * m; pos.z = o.z + dz / d * m; } continue; }
      const dx = pos.x - o.x, dz = pos.z - o.z; let lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; const ex = o.hw + rr - Math.abs(lx), ez = o.hd + rr - Math.abs(lz);
      if (ex > 0 && ez > 0) { if (ex < ez) lx += Math.sign(lx || 1) * ex; else lz += Math.sign(lz || 1) * ez; pos.x = o.x + lx * o.c + lz * o.s; pos.z = o.z - lx * o.s + lz * o.c; } } });
  w.bounds = null;
  // ----- street name on screen -----
  const NG = 60, ngrid = new Map(); for (const n of named) { const k = Math.floor(n[0] / NG) + ',' + Math.floor(n[1] / NG); if (!ngrid.has(k)) ngrid.set(k, []); ngrid.get(k).push(n); }
  const short = n => n.replace(/^North /, 'N ').replace(/^South /, 'S ').replace(/^East /, 'E ').replace(/^West /, 'W ').replace(/ Avenue$/, ' Ave').replace(/ Boulevard$/, ' Blvd').replace(/ Street$/, ' St').replace(/ Drive$/, ' Dr').replace(/ Lane$/, ' Ln');
  window.RTH_fz = data.places; // test hook: named places
  const PG = 80, pgrid = new Map(); for (const pl of data.places || []) { const k = Math.floor(pl[0] / PG) + ',' + Math.floor(pl[1] / PG); if (!pgrid.has(k)) pgrid.set(k, []); pgrid.get(k).push(pl); }
  const nearestPlace = (x, z, R) => { let best = null, bd = R; const k0 = Math.floor(x / PG), k1 = Math.floor(z / PG); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const pl of pgrid.get((k0 + i) + ',' + (k1 + j)) || []) { const d = Math.hypot(pl[0] - x, pl[1] - z); if (d < bd) { bd = d; best = pl; } } return best; };
  // one sign board, re-lettered for the business you are standing near (no texture per business: GPU rule)
  const board = B.MeshBuilder.CreatePlane('placeSign', { width: 8, height: 1.6, sideOrientation: B.Mesh.DOUBLESIDE }, s); const bdt = new B.DynamicTexture('placeSignT', { width: 1024, height: 200 }, s, true); bdt.hasAlpha = true;
  const bm = new B.StandardMaterial('placeSignM', s); bm.diffuseTexture = bdt; bm.emissiveTexture = bdt; bm.opacityTexture = bdt; bm.disableLighting = true; bm.backFaceCulling = false; board.material = bm; board.parent = root; board.isPickable = false; board.billboardMode = B.Mesh.BILLBOARDMODE_Y; board.setEnabled(false); let boardFor = null;
  const letter = pl => { const g2 = bdt.getContext(); g2.clearRect(0, 0, 1024, 200); g2.fillStyle = 'rgba(20,10,30,0.78)'; g2.fillRect(8, 30, 1008, 140); g2.strokeStyle = '#ffd97a'; g2.lineWidth = 6; g2.strokeRect(8, 30, 1008, 140); g2.fillStyle = '#ffffff'; let fs = 84; g2.font = 'bold ' + fs + 'px system-ui, sans-serif'; while (g2.measureText(pl[2]).width > 960 && fs > 30) { fs -= 4; g2.font = 'bold ' + fs + 'px system-ui, sans-serif'; } g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(pl[2], 512, 102); bdt.update(); };
  const tag = document.createElement('div'); tag.id = 'fresnoStreet'; tag.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:30;pointer-events:none;font:600 13px system-ui,sans-serif;color:#fff;background:rgba(20,12,30,.55);padding:4px 12px;border-radius:12px;letter-spacing:.04em;transition:opacity .4s';
  const attr = document.createElement('div'); attr.textContent = 'Map data © OpenStreetMap contributors · Microsoft Building Footprints (ODbL)' + (opts.realStreet ? ' · Street objects © Mapillary contributors (CC-BY-SA 4.0)' : ''); attr.style.cssText = 'position:fixed;right:8px;bottom:4px;z-index:30;pointer-events:none;font:10px system-ui,sans-serif;color:rgba(255,255,255,.6)'; attr.style.transition = 'opacity 1.2s'; document.body.appendChild(attr); const attrT = setTimeout(() => { attr.style.opacity = '0'; setTimeout(() => attr.remove(), 1400); }, 5000); (w.disposers = w.disposers || []).push(() => { clearTimeout(attrT); attr.remove(); });
  // Owner 2026-12-12 7:47 AM PT: "does it have to have the map text at the bottom ... can't we get rid of that?" The licences need a
  // credit, but OSMF's attribution guideline lets games show it at startup / in the credits and fade it after 5 s. So the line now
  // shows for 5 s when Fresno loads, then fades out; the full credit stays in the end credits (js/credits.js).
  document.body.appendChild(tag); (w.disposers = w.disposers || []).push(() => tag.remove()); let nacc = 0;
  w.updaters.push(dt => { nacc += dt; if (nacc < 0.5) return; nacc = 0; const p = (opts.playerPos && opts.playerPos()) || V3(0, 0, 0); let best = null, bd = 40; const k0 = Math.floor(p.x / NG), k1 = Math.floor(p.z / NG);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const n of ngrid.get((k0 + i) + ',' + (k1 + j)) || []) { const d = Math.hypot(n[0] - p.x, n[1] - p.z) * (n[2] === VN && Math.hypot(n[0] - p.x, n[1] - p.z) < 25 ? 0.4 : 1); if (d < bd) { bd = d; best = n[2]; } } // Van Ness wins within 25 m (side streets were winning on the lane)
    const lane = best === VN && p.z > -15 && p.z < 3200; const pl = nearestPlace(p.x, p.z, 45); tag.textContent = (pl ? '🏪 ' + pl[2] + ' · ' : '') + (best ? '📍 ' + short(best) + (lane ? ' · Christmas Tree Lane' : '') + ' · Fresno' : '📍 Fresno');
    if (pl !== boardFor) { boardFor = pl; if (pl) { letter(pl); const hb = pl[4] >= 0 ? data.buildings[pl[4]] : null; board.position.set(pl[0], (hb ? hb[5] : 3) + 2.4, pl[1]); } board.setEnabled(!!pl); } });
  // ----- Fresno nightcrawlers: a pool that keeps walking the streets near you (owner: "go heavy on the nightcrawlers") -----
  const roadPts = named.filter((_, i) => i % 3 === 0); const pool = [];
  for (let k = 0; k < (lite ? 6 : 10); k++) { const a = { x: 0, z: 0 }, b = { x: 0, z: 0 }; pool.push({ a, b, n: nightcrawlerWalker(w, a, b, 0.03 + Math.random() * 0.03) }); }
  let pacc = 2; w.updaters.push(dt => { pacc += dt; if (pacc < 2) return; pacc = 0; const p = (opts.playerPos && opts.playerPos()) || V3(0, 0, 0);
    for (const q of pool) { const d = Math.hypot(q.n.position.x - p.x, q.n.position.z - p.z); if (d < 160 && q.placed) continue;
      for (let t = 0; t < 12; t++) { const rp = roadPts[Math.floor(Math.random() * roadPts.length)]; const dd = Math.hypot(rp[0] - p.x, rp[1] - p.z); if (dd < 30 || dd > 130) continue; const ang = Math.random() * 6.28; q.a.x = rp[0]; q.a.z = rp[1]; q.b.x = rp[0] + Math.cos(ang) * 24; q.b.z = rp[1] + Math.sin(ang) * 24; q.placed = true; break; } } });
  return { root, chunks: chunks.size, houses: nHouse, lit: litHouses.length, instances: inst, buildings: data.buildings.length, vnDist };
}
// the house he goes home to (PROPOSED until the owner names the street): a placed house on the east side of the lane, ~2.4 km up from Shields
export function pickHome(data) { let best = null; for (const b of data.buildings) { if (b[6] !== 7 && b[6] !== 8) continue; const d = Math.hypot(b[0] - 60, b[1] - 2400); if (b[0] > 0 && (!best || d < best.d)) best = { d, b }; } return best && best.b; }
