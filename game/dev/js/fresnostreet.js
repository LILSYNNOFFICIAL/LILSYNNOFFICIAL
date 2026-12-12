// ROAD TO HER: real street furniture on the Fresno map (Level 1002). Owner 2026-12-08 4:34 AM PT: every pole, light, sign and driveway
// where it really is (west side onward), playable by cheat code ICE CREAM.
// Data: assets/data/fresno-street.json, made by tools/gen-fresno-street.py from Mapillary map features
// (street-level detections © Mapillary contributors, CC-BY-SA 4.0). Positions are real (a few metres of detection error); the look of
// each object is a hand-built stand-in: wooden utility pole + crossarm, cobra-head street light, mast-arm signal, stop sign, sign post,
// yellow hydrant, curbside mailbox, bench, the three Fresno carts (black/blue/green), manhole, concrete driveway apron.
// GPU memory rule (README top): one template mesh per kind, thin instances per 200 m chunk, only chunks near the player drawn, no textures.
import { G, pbr, glowMat } from './gfx.js';
const B = window.BABYLON;
const CH = 200;
let DATA = null;
export async function loadFresnoStreet() { if (DATA) return DATA; try { const r = await fetch('assets/data/fresno-street.json'); if (!r.ok) return null; DATA = await r.json(); } catch (e) { DATA = null; } return DATA; }
const hexC = h => { const c = B.Color3.FromHexString(h); return [c.r, c.g, c.b]; };
// merge coloured parts into one vertex-coloured template; each part: [mesh, hex]
function kit(name, parts, s) { for (const [m, col] of parts) { m.bakeCurrentTransformIntoVertices(); const c = hexC(col); const n = m.getTotalVertices(); const cols = new Array(n * 4); for (let i = 0; i < n; i++) { cols[i * 4] = c[0]; cols[i * 4 + 1] = c[1]; cols[i * 4 + 2] = c[2]; cols[i * 4 + 3] = 1; } m.setVerticesData(B.VertexBuffer.ColorKind, cols); }
  const m = B.Mesh.MergeMeshes(parts.map(p => p[0]), true, true); m.name = name; return m; }
const cyl = (s, h, d, y, t = 6, x = 0, z = 0, dt) => { const m = B.MeshBuilder.CreateCylinder('c', { height: h, diameterTop: dt ?? d, diameterBottom: d, tessellation: t }, s); m.position.set(x, y, z); return m; };
const bx = (s, w, h, d, x, y, z) => { const m = B.MeshBuilder.CreateBox('b', { width: w, height: h, depth: d }, s); m.position.set(x, y, z); return m; };
function templates(s) { // local +z points at the street (yaw from the data)
  const T = {};
  // LOW (G.P.lite): no 9 cm insulators and a 5-sided transformer, ~48 tris a pole instead of ~124 (they are the most numerous tall thing on screen)
  T.pole = G.P.lite ? kit('fsPole', [[cyl(s, 11, 0.3, 5.5, 5, 0, 0, 0.22), '#5b4a3a'], [bx(s, 2.4, 0.12, 0.12, 0, 10.3, 0), '#4e3f30'], [cyl(s, 0.9, 0.5, 8.6, 5, 0, -0.32), '#7a7e80']], s)
    : kit('fsPole', [[cyl(s, 11, 0.3, 5.5, 6, 0, 0, 0.22), '#5b4a3a'], [bx(s, 2.4, 0.12, 0.12, 0, 10.3, 0), '#4e3f30'], [cyl(s, 0.22, 0.09, 10.48, 5, -1, 0), '#6a7a70'], [cyl(s, 0.22, 0.09, 10.48, 5, 1, 0), '#6a7a70'], [cyl(s, 0.22, 0.09, 10.48, 5, 0.3, 0), '#6a7a70'], [cyl(s, 0.9, 0.5, 8.6, 7, 0, -0.32), '#7a7e80']], s);
  T.lightPost = kit('fsLight', [[cyl(s, 8.4, 0.2, 4.2, 6, 0, 0, 0.13), '#8a8c90'], [bx(s, 0.08, 0.08, 2.2, 0, 8.2, 1.05), '#8a8c90'], [bx(s, 0.34, 0.16, 0.62, 0, 8.12, 2.2), '#9a9ca0']], s);
  T.lightHead = bx(s, 0.26, 0.04, 0.5, 0, 8.03, 2.2); T.lightHead.bakeCurrentTransformIntoVertices();
  T.tlight = kit('fsSignal', [[cyl(s, 6.4, 0.32, 3.2, 8, 0, 0, 0.24), '#7c7e82'], [bx(s, 0.16, 0.16, 6, 0, 6.1, 3), '#7c7e82'], [bx(s, 0.38, 1.1, 0.3, 0, 5.4, 4.6), '#c7a21e'], [bx(s, 0.38, 1.1, 0.3, 0, 5.4, 2.6), '#c7a21e'], [bx(s, 0.36, 1.0, 0.3, 0, 2.9, 0.2), '#c7a21e']], s);
  T.tlamp = kit('fsSignalLamp', [[bx(s, 0.18, 0.18, 0.04, 0, 5.75, 4.44), '#ff3020'], [bx(s, 0.18, 0.18, 0.04, 0, 5.05, 4.44), '#20ff70'], [bx(s, 0.18, 0.18, 0.04, 0, 5.75, 2.44), '#ff3020'], [bx(s, 0.18, 0.18, 0.04, 0, 5.05, 2.44), '#20ff70']], s);
  const oct = B.MeshBuilder.CreateCylinder('o', { height: 0.04, diameter: 0.82, tessellation: 8 }, s); oct.rotation.set(Math.PI / 2, 0, Math.PI / 8); oct.position.set(0, 2.2, 0.06);
  T.stop = kit('fsStop', [[cyl(s, 2.3, 0.06, 1.15, 5), '#9a9a9a'], [oct, '#c4161c']], s);
  T.sign = kit('fsSign', [[cyl(s, 2.4, 0.06, 1.2, 5), '#9a9a9a'], [bx(s, 0.6, 0.76, 0.03, 0, 2.05, 0.05), '#e8e8e0']], s);
  T.hydrant = kit('fsHydrant', [[cyl(s, 0.62, 0.26, 0.31, 8), '#e0c020'], [cyl(s, 0.16, 0.32, 0.68, 8, 0, 0, 0.18), '#e0c020'], [cyl(s, 0.2, 0.1, 0.4, 6, 0, 0.16), '#e0c020']], s);
  T.mailbox = kit('fsMailbox', [[bx(s, 0.09, 1.0, 0.09, 0, 0.5, -0.1), '#4a3a2a'], [bx(s, 0.26, 0.26, 0.5, 0, 1.12, 0), '#22252a']], s);
  T.bench = kit('fsBench', [[bx(s, 1.8, 0.07, 0.45, 0, 0.45, 0), '#3d5a3a'], [bx(s, 1.8, 0.45, 0.06, 0, 0.75, -0.22), '#3d5a3a'], [bx(s, 0.06, 0.45, 0.4, -0.8, 0.22, 0), '#2a2a2a'], [bx(s, 0.06, 0.45, 0.4, 0.8, 0.22, 0), '#2a2a2a']], s);
  T.bin = bx(s, 0.6, 1.05, 0.72, 0, 0.525, 0); T.bin.bakeCurrentTransformIntoVertices();
  T.manhole = cyl(s, 0.03, 0.9, 0.06, 12); T.manhole.bakeCurrentTransformIntoVertices();
  T.drive = bx(s, 4.2, 0.05, 6.4, 0, 0.045, 0); T.drive.bakeCurrentTransformIntoVertices();
  return T; }
const BIN = [hexC('#202326'), hexC('#1d4fa0'), hexC('#2f7a34')]; // Fresno carts: garbage, recycling, green waste
export function buildFresnoStreet(w, data, opts = {}) {
  if (!data || !data.cls) return null;
  const s = G.scene, lite = G.P.lite; const root = new B.TransformNode('fresnoStreet', s); root.parent = w.root;
  const T = templates(s); for (const t of Object.values(T)) { t.parent = root; t.setEnabled(false); t.isPickable = false; }
  const mat = pbr('fsMat', { color: '#ffffff', rough: 0.75, unique: true });
  const concrete = pbr('fsConcrete', { color: '#a9a59b', rough: 0.95, unique: true }); const ironM = pbr('fsIron', { color: '#2c2a28', rough: 0.6, metal: 0.5, unique: true });
  const binM = pbr('fsBinM', { color: '#ffffff', rough: 0.6, unique: true }); const headM = glowMat('fsLamp', '#ffd49a', 2.4); const sigM = glowMat('fsSig', '#ffffff', 1.6);
  const chunks = new Map(); const C = (x, z) => { const k = Math.floor(x / CH) + ',' + Math.floor(z / CH); let c = chunks.get(k); if (!c) { c = { k, x: (Math.floor(x / CH) + 0.5) * CH, z: (Math.floor(z / CH) + 0.5) * CH, L: {}, meshes: [], on: false }; chunks.set(k, c); } return c; };
  const keepOut = opts.keepOut || (() => false); const CG = 25, cgrid = new Map(); const solid = { pole: 0.2, lightPost: 0.14, tlight: 0.2, hydrant: 0.2, stop: 0.06, sign: 0.06, mailbox: 0.15, bench: 0.5 };
  const kinds = { pole: 'pole', light: 'lightPost', tlight: 'tlight', stop: 'stop', sign: 'sign', hydrant: 'hydrant', mailbox: 'mailbox', bench: 'bench', bin: 'bin', manhole: 'manhole', drive: 'drive' };
  const counts = {}; const st = data.stride || 3;
  for (const [cls, arr] of Object.entries(data.cls)) { const tk = kinds[cls]; if (!tk) continue; let n = 0;
    for (let i = 0; i < arr.length; i += st) { const x = arr[i] / 10, z = arr[i + 1] / 10, yaw = (arr[i + 2] || 0) / 100; if (keepOut(x, z, 1)) continue;
      if (lite && (cls === 'manhole' || (cls === 'bin' && (i / st) % 2))) continue; // LOW: half the carts, no manholes
      const c = C(x, z); const q = B.Quaternion.RotationYawPitchRoll(yaw, 0, 0); const M = B.Matrix.Compose(new B.Vector3(1, 1, 1), q, new B.Vector3(x, 0, z));
      (c.L[tk] = c.L[tk] || []).push(M); n++;
      if (tk === 'lightPost') (c.L.lightHead = c.L.lightHead || []).push(M);
      if (tk === 'tlight') (c.L.tlamp = c.L.tlamp || []).push(M);
      if (tk === 'bin') { const h = (arr[i] * 7 + arr[i + 1] * 13) >>> 0; (c.L.binC = c.L.binC || []).push(...BIN[h % 3], 1); }
      const r = solid[tk]; if (r) { const k = Math.floor(x / CG) + ',' + Math.floor(z / CG); if (!cgrid.has(k)) cgrid.set(k, []); cgrid.get(k).push([x, z, r]); } }
    counts[cls] = n; }
  const matFor = { pole: mat, lightPost: mat, lightHead: headM, tlight: mat, tlamp: sigM, stop: mat, sign: mat, hydrant: mat, mailbox: mat, bench: mat, bin: binM, manhole: ironM, drive: concrete };
  // GPU rule (owner, README top): ONE mesh per object type, many thin instances. Earlier build cloned a mesh per chunk per type
  // (~9,000 meshes with their own buffers), which black-screened weaker GPUs (owner 2026-12-08 4:59 AM PT). Now 13 meshes total;
  // each holds only the instances near the player, refilled from the chunk lists when the player has moved.
  let inst = 0; const types = {}; const chunkMats = new Map();
  for (const c of chunks.values()) { const o = {}; for (const [tk, list] of Object.entries(c.L)) { if (tk === 'binC' || !list.length) continue;
      const a = new Float32Array(list.length * 16); list.forEach((M, i) => M.copyToArray(a, i * 16)); o[tk] = a; types[tk] = (types[tk] || 0) + list.length; inst += list.length; }
    if (c.L.binC) o.binC = new Float32Array(c.L.binC); chunkMats.set(c, o); c.L = null; }
  const meshes = {}; for (const tk of Object.keys(types)) { const m = T[tk]; m.name = 'fs_' + tk; m.material = matFor[tk]; m.isPickable = false; m.alwaysSelectAsActiveMesh = true; m.doNotSyncBoundingInfo = true;
    if (tk === 'drive' || tk === 'manhole') m.receiveShadows = true; meshes[tk] = { m, cap: 0, buf: null, cbuf: null }; }
  const list = [...chunks.values()]; const tall = new Set(['pole', 'lightPost', 'lightHead', 'tlight', 'tlamp']);
  // Per-instance distance cut (Hark 2026-12-12 mobile lag): tall things (poles, street lights, signals) only up to the far clip,
  // small things (aprons, carts, hydrants, mailboxes, signs, benches) only up to SMALL_R; was whole 200 m chunks out to 440 / 260 m
  // on LOW, all drawn every frame (alwaysSelectAsActiveMesh). Rebuilt when the player has moved 24 m, as before.
  const TALL_R = Math.min(G.P.far || 220, lite ? 220 : 460) + 30, SMALL_R = lite ? 90 : 170;
  const cut = (a, p, R) => { const R2 = R * R; let k = 0; const out = new Float32Array(a.length); for (let i = 0; i < a.length; i += 16) { const dx = a[i + 12] - p.x, dz = a[i + 14] - p.z; if (dx * dx + dz * dz < R2) { out.set(a.subarray(i, i + 16), k); k += 16; } } return out.subarray(0, k); };
  const cutC = (a, c, p, R) => { const R2 = R * R; let k = 0; const out = new Float32Array(c.length); for (let i = 0, j = 0; i < a.length; i += 16, j += 4) { const dx = a[i + 12] - p.x, dz = a[i + 14] - p.z; if (dx * dx + dz * dz < R2) { out.set(c.subarray(j, j + 4), k); k += 4; } } return out.subarray(0, k); };
  const fill = (p) => { const Rf = TALL_R + CH * 0.71, Rn = SMALL_R + CH * 0.71; const pick = {};
    for (const c of list) { const d = Math.hypot(c.x - p.x, c.z - p.z); if (d > Rf) continue; const o = chunkMats.get(c);
      for (const tk in o) { if (tk === 'binC') continue; const isT = tall.has(tk); if (!isT && d > Rn) continue; const R = isT ? TALL_R : SMALL_R; const a = o[tk]; (pick[tk] = pick[tk] || []).push(cut(a, p, R)); if (tk === 'bin') (pick.binC = pick.binC || []).push(cutC(a, o.binC, p, R)); } }
    for (const tk in meshes) { const e = meshes[tk], arrs = pick[tk] || []; let n = 0; for (const a of arrs) n += a.length / 16;
      if (!n) { e.m.setEnabled(false); continue; }
      if (n > e.cap) { e.cap = Math.ceil(n * 1.3); e.buf = new Float32Array(e.cap * 16); if (tk === 'bin') e.cbuf = new Float32Array(e.cap * 4); e.fresh = true; }
      let off = 0; for (const a of arrs) { e.buf.set(a, off); off += a.length; }
      if (tk === 'bin') { let co = 0; for (const a of pick.binC || []) { e.cbuf.set(a, co); co += a.length; } }
      if (e.fresh) { e.m.thinInstanceSetBuffer('matrix', e.buf, 16, false); if (tk === 'bin') e.m.thinInstanceSetBuffer('color', e.cbuf, 4, false); e.fresh = false; }
      else { e.m.thinInstanceBufferUpdated('matrix'); if (tk === 'bin') e.m.thinInstanceBufferUpdated('color'); }
      e.m.thinInstanceCount = n; e.m.setEnabled(true); } };
  let acc = 1, last = null; w.updaters.push(dt => { acc += dt; if (acc < 0.5) return; acc = 0; const p = (opts.playerPos && opts.playerPos()) || new B.Vector3(0, 0, 0);
    if (last && Math.hypot(p.x - last.x, p.z - last.z) < 24) return; last = { x: p.x, z: p.z }; fill(p); });
  { const p0 = (opts.playerPos && opts.playerPos()) || new B.Vector3(0, 0, 0); last = { x: p0.x, z: p0.z }; fill(p0); }
  // collisions: poles, posts, hydrants, mailboxes, benches
  (w.colliders = w.colliders || []).push((pos, rr) => { const k0 = Math.floor(pos.x / CG), k1 = Math.floor(pos.z / CG);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of cgrid.get((k0 + i) + ',' + (k1 + j)) || []) { const dx = pos.x - o[0], dz = pos.z - o[1], d = Math.hypot(dx, dz), m = o[2] + rr; if (d < m && d > 1e-6) { pos.x = o[0] + dx / d * m; pos.z = o[1] + dz / d * m; } } });
  window.RTH_street = { counts, chunks: chunks.size, instances: inst };
  return { root, counts, chunks: chunks.size, instances: inst };
}
