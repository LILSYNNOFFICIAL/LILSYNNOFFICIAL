// LIL SYNN: Broken Hearts — procedural, on-model characters (canon 1.0, README). No model files: every shell, prop and
// material is built in code. Graphics update G (2026-12-02): organic lathe shells, canvas fabric/denim/leather normal maps,
// MeshPhysicalMaterial sheen/clearcoat on HIGH+, pink aviators with a star/nebula/supernova lens, secondary motion
// (hood, wallet chain, drawstrings, dress, hair, cat tail, Shadow Man's coat tail). LOW preset builds lighter shells.
// Rig API (kept): { root, body, hips, torso, head, arms, legs, animate(t, dt, st) }; pose logic lives in animateHumanoid.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- quality (main.js calls setCharQuality(Q) before building rigs) ----------
// LOW: lighter shells, standard materials, no maps · MEDIUM: full shells + canvas normal maps, standard materials ·
// HIGH/ULTRA: MeshPhysicalMaterial sheen/clearcoat on top.
let LOW = false, PHYS = true;
export function setCharQuality(q) { const p = q && q.preset; LOW = p === 'low'; PHYS = p === 'high' || p === 'ultra' || !p; }
const seg = (hi, lo) => (LOW ? lo : hi);

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.0, ...o });
// physical on MEDIUM+, standard on LOW (same colour, so the look is identical, just cheaper)
function phys(color, o = {}) {
  if (!PHYS) { const s = { ...o }; for (const k of ['sheen', 'sheenColor', 'sheenRoughness', 'clearcoat', 'clearcoatRoughness'].concat(LOW ? ['normalMap', 'normalScale', 'roughnessMap'] : [])) delete s[k]; return std(color, s); }
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.6, metalness: 0, ...o });
}

// ---------- tiny seeded noise for canvas maps ----------
function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function valueNoise(size, cells, seed) { // tiling value noise, returns Float32Array size*size in 0..1
  const r = rng(seed), g = new Float32Array(cells * cells).map(() => r()), out = new Float32Array(size * size);
  const sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x / size * cells, fy = y / size * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0);
    const x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells, a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
    out[y * size + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  }
  return out;
}
const _tex = {};
function normalFromHeight(key, size, h, strength, repeat = [1, 1]) {
  if (_tex[key]) return _tex[key];
  const c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'); const img = g.createImageData(size, size);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y - 1) - at(x, y + 1)) * strength, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * size + x) * 4; img.data[i] = (nx * 0.5 + 0.5) * 255; img.data[i + 1] = (ny * 0.5 + 0.5) * 255; img.data[i + 2] = (nz * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.colorSpace = THREE.NoColorSpace;
  return (_tex[key] = t);
}
function fleeceN() { const s = 128, a = valueNoise(s, 16, 11), b = valueNoise(s, 64, 12), h = a.map((v, i) => v * 0.7 + b[i] * 0.3); return normalFromHeight('fleece', s, h, 3, [7, 7]); }
function knitN() { const s = 64, h = new Float32Array(s * s); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) h[y * s + x] = Math.abs(Math.sin(x / s * Math.PI * 16)); return normalFromHeight('knit', s, h, 2.5, [6, 1]); }
function denimN() { const s = 128, n = valueNoise(s, 64, 21), h = new Float32Array(s * s); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) h[y * s + x] = (Math.sin((x + y) / s * Math.PI * 2 * 32) * 0.5 + 0.5) * 0.7 + n[y * s + x] * 0.3; return normalFromHeight('denim', s, h, 2.2, [3, 3]); }
function leatherN() { const s = 128, a = valueNoise(s, 32, 31), b = valueNoise(s, 8, 32), h = a.map((v, i) => Math.pow(v, 3) * 0.8 + b[i] * 0.2); return normalFromHeight('leather', s, h, 4, [3, 3]); }
function clothFaceN() { const s = 64, n = valueNoise(s, 32, 41), h = new Float32Array(s * s); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) h[y * s + x] = (Math.sin(x / s * Math.PI * 2 * 16) * Math.sin(y / s * Math.PI * 2 * 16)) * 0.3 + n[y * s + x] * 0.7; return normalFromHeight('clothface', s, h, 1.4, [5, 5]); }
function furN() { const s = 128, a = valueNoise(s, 48, 51), h = new Float32Array(s * s); for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) h[y * s + x] = a[y * s + ((x + Math.floor(y * 0.15)) % s)] * 0.6 + Math.abs(Math.sin((x + a[y * s + x] * 9) / s * Math.PI * 40)) * 0.4; return normalFromHeight('fur', s, h, 3.5, [3, 3]); }
function denimMap() { // indigo twill with a lighter wash on the thighs (v ~ 0.55-0.9 on the upper leg) and darker seams
  if (_tex.denimMap) return _tex.denimMap;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); const r = rng(77);
  const grd = g.createLinearGradient(0, 0, 0, 256); grd.addColorStop(0, '#1c2f5e'); grd.addColorStop(0.35, '#2a4580'); grd.addColorStop(0.7, '#1b2d5a'); grd.addColorStop(1, '#14234a');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '200,215,255' : '5,10,30'},${0.05 + r() * 0.08})`; g.fillRect(r() * 64, r() * 256, 1 + r() * 3, 1); }
  g.fillStyle = 'rgba(8,12,30,0.55)'; g.fillRect(0, 0, 2, 256); g.fillRect(31, 0, 2, 256); // side seams
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_tex.denimMap = t);
}

// ---------- the aviator lens: stars, nebulas and a supernova (canon 1.0) ----------
export function lensTexture() {
  if (_tex.lens) return _tex.lens;
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'); const r = rng(369);
  const bg = g.createLinearGradient(0, 0, S * 0.4, S); bg.addColorStop(0, '#ff3fb4'); bg.addColorStop(0.35, '#8a1fd8'); bg.addColorStop(0.7, '#2a1a8c'); bg.addColorStop(1, '#090726');
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 16; i++) { // nebula clouds
    const x = r() * S, y = r() * S, rad = 25 + r() * 70, hue = [300, 320, 270, 190, 330][i % 5];
    const rg = g.createRadialGradient(x, y, 0, x, y, rad); rg.addColorStop(0, `hsla(${hue},100%,65%,${0.18 + r() * 0.2})`); rg.addColorStop(1, `hsla(${hue},100%,40%,0)`);
    g.fillStyle = rg; g.fillRect(0, 0, S, S);
  }
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 6; i++) { g.strokeStyle = `rgba(10,0,30,${0.15 + r() * 0.15})`; g.lineWidth = 6 + r() * 10; g.beginPath(); g.moveTo(r() * S, r() * S); g.quadraticCurveTo(r() * S, r() * S, r() * S, r() * S); g.stroke(); } // dust lanes
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 160; i++) { const x = r() * S, y = r() * S, big = r() < 0.08; g.fillStyle = `rgba(255,${230 + r() * 25},255,${0.5 + r() * 0.5})`; g.fillRect(x, y, big ? 2 : 1, big ? 2 : 1);
    if (big) { g.fillStyle = 'rgba(255,220,255,0.35)'; g.fillRect(x - 3, y + 0.5, 8, 1); g.fillRect(x + 0.5, y - 3, 1, 8); } }
  const sx = S * 0.34, sy = S * 0.36; // supernova: hot core, shock ring and spikes
  const sn = g.createRadialGradient(sx, sy, 0, sx, sy, 46); sn.addColorStop(0, 'rgba(255,255,255,1)'); sn.addColorStop(0.12, 'rgba(255,220,250,0.95)'); sn.addColorStop(0.35, 'rgba(255,90,200,0.5)'); sn.addColorStop(1, 'rgba(120,40,255,0)');
  g.fillStyle = sn; g.beginPath(); g.arc(sx, sy, 46, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(120,230,255,0.45)'; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, 30, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,240,255,0.7)'; g.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI + 0.3, l = i % 2 ? 26 : 60; g.beginPath(); g.moveTo(sx - Math.cos(a) * l, sy - Math.sin(a) * l); g.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); g.stroke(); }
  g.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_tex.lens = t);
}
export const galaxyTexture = lensTexture; // old name, kept for any caller

function mesh(geo, mat, parent, pos = [0, 0, 0], rot = [0, 0, 0], scale, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos); m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  m.castShadow = shadow;
  parent.add(m);
  return m;
}
const V2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
const V3 = (pts) => pts.map(([x, y, z]) => new THREE.Vector3(x, y, z));
const tube = (pts, r, n = 16, closed = false, rs = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(V3(pts), closed), n, r, rs, closed);
// merge many small parts into one draw call: list of [geometry, pos, rot, scale]
function merged(list) {
  const gs = list.map(([geo, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]]) => { const g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s))); return g; });
  const out = mergeGeometries(gs, false); out.computeVertexNormals(); return fixNormals(out);
}
// displace a geometry's vertices with fn(v) -> v (in place), then smooth normals
function warp(geo, fn) { const p = geo.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v, i); p.setXYZ(i, v.x, v.y, v.z); } geo.computeVertexNormals(); return fixNormals(geo); }

// degenerate triangles (lathe poles, merged cones) give zero normals; normalize(0) is NaN in the shader and bloom would
// spread it over the screen (the "red screen" class of bug), so every generated geometry gets a safe fallback normal.
function fixNormals(geo) { const n = geo.attributes.normal; if (!n) return geo; for (let i = 0; i < n.count; i++) { const x = n.getX(i), y = n.getY(i), z = n.getZ(i), l = Math.hypot(x, y, z); if (!(l > 1e-6)) n.setXYZ(i, 0, 1, 0); else if (Math.abs(l - 1) > 1e-3) n.setXYZ(i, x / l, y / l, z / l); } return geo; }
// springs for secondary motion
function spr(o, k, target, dt, stiff = 40, damp = 7) { const s = o[k] || (o[k] = { x: 0, v: 0 }); s.v += ((target - s.x) * stiff - s.v * damp) * dt; s.x += s.v * dt; return s.x; }
function motion(rig, dt) { // speed / yaw rate of the root, for cloth lag
  const m = rig._mo || (rig._mo = { yaw: rig.root.rotation.y, yr: 0 }); const y = rig.root.rotation.y;
  let d = y - m.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); m.yaw = y; m.yr = dt > 0 ? THREE.MathUtils.clamp(d / dt, -8, 8) : 0; return m;
}

export const lensMats = [];
// The aviator lens texture is generated in code (lensTexture); the old webp lens image is no longer swapped in.
export function setLensTexture() {}

// ---------- pink aviators (LIL SYNN and the cat wear the same pair) ----------
function aviatorShape() { // right lens, +x = outward: flat-ish brow, teardrop drop toward the nose side
  const s = new THREE.Shape();
  s.moveTo(-0.027, 0.02); s.bezierCurveTo(-0.008, 0.026, 0.02, 0.028, 0.031, 0.022);
  s.bezierCurveTo(0.039, 0.016, 0.039, 0.0, 0.032, -0.014);
  s.bezierCurveTo(0.024, -0.03, 0.01, -0.043, -0.004, -0.042);
  s.bezierCurveTo(-0.02, -0.04, -0.03, -0.024, -0.031, -0.004);
  s.bezierCurveTo(-0.031, 0.008, -0.031, 0.016, -0.027, 0.02);
  return s;
}
export function makeAviators(parent, scale = 1) {
  const g = new THREE.Group(); parent.add(g); g.scale.setScalar(scale);
  const tex = lensTexture();
  const lensMat = !PHYS
    ? new THREE.MeshStandardMaterial({ color: 0xffffff, map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.55, roughness: 0.1, metalness: 0.2 })
    : new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.5, roughness: 0.06, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.6 });
  lensMats.push(lensMat);
  const frameMat = phys(0xff5cc0, { metalness: 0.9, roughness: 0.22, emissive: 0x9a1063, emissiveIntensity: 0.35, clearcoat: 0.6 });
  const shape = aviatorShape(), pts = shape.getPoints(LOW ? 10 : 18);
  const lensGeo = new THREE.ShapeGeometry(shape, LOW ? 8 : 14);
  { const p = lensGeo.attributes.position, uv = lensGeo.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.004 - (x * x + y * y) * 2.2); uv.setXY(i, (x + 0.034) / 0.075, (y + 0.045) / 0.075); } lensGeo.computeVertexNormals(); fixNormals(lensGeo); }
  const rimPts = pts.map(p => [p.x, p.y, 0.004 - (p.x * p.x + p.y * p.y) * 2.2 + 0.001]);
  const rimGeo = tube(rimPts, 0.0026, LOW ? 24 : 48, true, LOW ? 4 : 6);
  const X = 0.044;
  for (const s of [-1, 1]) {
    const pv = new THREE.Group(); pv.position.set(s * X, 0, 0); pv.rotation.y = s * 0.16; pv.scale.x = s; g.add(pv);
    mesh(lensGeo, lensMat, pv, [0, 0, 0], [0, 0, 0], null, false);
    mesh(rimGeo, frameMat, pv, [0, 0, 0], [0, 0, 0], null, false);
    // hinge + temple arm back along the side of the head to the ear
    mesh(new THREE.BoxGeometry(0.008, 0.006, 0.01), frameMat, pv, [0.036, 0.014, -0.004], [0, 0, 0], null, false);
    mesh(tube([[0.037, 0.014, -0.006], [0.05, 0.014, -0.05], [0.058, 0.01, -0.12], [0.056, -0.012, -0.15]], 0.0022, LOW ? 6 : 12, false, 4), frameMat, pv, [0, 0, 0], [0, 0, 0], null, false);
    if (!LOW) mesh(new THREE.SphereGeometry(0.004, 6, 4), frameMat, pv, [-0.03, -0.012, -0.012], [0, 0, 0], null, false); // nose pad
  }
  // thin double bridge: straight brow bar on top, arched bridge below
  const ix = X - 0.026 * Math.cos(0.16);
  mesh(tube([[-ix - 0.002, 0.021, 0.0], [0, 0.023, 0.004], [ix + 0.002, 0.021, 0.0]], 0.002, 8, false, 4), frameMat, g, [0, 0, 0], [0, 0, 0], null, false);
  mesh(tube([[-X + 0.031, 0.006, 0.0], [-0.008, 0.012, 0.004], [0, 0.013, 0.005], [0.008, 0.012, 0.004], [X - 0.031, 0.006, 0.0]], 0.0018, 10, false, 4), frameMat, g, [0, 0, 0], [0, 0, 0], null, false);
  return g;
}

// Generic limb: pivot at top
function limb(parent, len, rTop, rBot, mat, pos, radial = 10) {
  const pivot = new THREE.Group(); pivot.position.set(...pos); parent.add(pivot);
  const m = mesh(new THREE.CylinderGeometry(rTop, rBot, len, radial, LOW ? 1 : 3), mat, pivot, [0, -len / 2, 0]);
  return { pivot, mesh: m };
}

// ---------- LIL SYNN ----------
function makeHood(mat, inner) { // deep hood shell with an oval face opening, soft peak and folds; returns group
  const G = new THREE.Group();
  const W = seg(40, 20), H = seg(30, 16), rx = 0.2, ry = 0.235, rz = 0.215, ox = 0.106, oy = 0.135, oc = -0.004;
  const pos = [], idx = [], uv = [];
  for (let j = 0; j <= H; j++) {
    const th = (j / H) * Math.PI * 0.86;
    for (let i = 0; i <= W; i++) {
      const ph = (i / W) * Math.PI * 2;
      let x = rx * Math.sin(th) * Math.sin(ph), y = ry * Math.cos(th), z = rz * Math.sin(th) * Math.cos(ph);
      if (z > 0 && y > 0.05) { z += (y - 0.05) * 0.35 * (z / rz); y += 0.012 * (z / rz); } // soft peak
      if (z < 0 && y < 0) { z -= -y * 0.25; } // drapes back into the collar
      const fold = Math.sin(ph * 7 + th * 3) * 0.005 + Math.sin(ph * 13) * 0.002; x *= 1 + fold * 2; z *= 1 + fold * 2;
      pos.push(x, y, z); uv.push(i / W, j / H);
    }
  }
  const at = (i, j) => j * (W + 1) + i, P = (k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const a = at(i, j), b = at(i + 1, j), c = at(i, j + 1), d = at(i + 1, j + 1);
    const cx = (P(a)[0] + P(d)[0]) / 2, cy = (P(a)[1] + P(d)[1]) / 2, cz = (P(a)[2] + P(d)[2]) / 2;
    if (cz > 0 && (cx / ox) ** 2 + ((cy - oc) / oy) ** 2 < 1) continue; // face opening
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); fixNormals(geo);
  mesh(geo, mat, G);
  mesh(geo, inner, G, [0, 0, 0], [0, 0, 0], [0.965, 0.97, 0.965], false); // dark inner lining, so the face sits in shadow
  // thick hem around the opening, following the shell surface
  const hem = []; for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 2, x = Math.cos(a) * ox * 1.02, y = oc + Math.sin(a) * oy * 1.02; const q = 1 - (x / rx) ** 2 - (y / ry) ** 2; let z = Math.sqrt(Math.max(0.02, q)) * rz; if (y > 0.05) z += (y - 0.05) * 0.35; hem.push([x, y + (y > 0.05 ? 0.012 : 0), z]); }
  mesh(tube(hem, 0.013, seg(56, 28), true, seg(8, 5)), mat, G);
  return G;
}
function makeGlove(mat, s) { // black leather glove: palm, curled fingers, thumb, gauntlet over the wrist
  const g = new THREE.Group();
  const parts = [[new THREE.CylinderGeometry(0.052, 0.046, 0.09, seg(12, 8)), [0, 0.02, 0]], [new THREE.SphereGeometry(0.052, seg(14, 8), seg(10, 6)), [0, -0.035, 0.005], [0, 0, 0], [1, 1.15, 0.62]]];
  if (LOW) parts.push([new THREE.CapsuleGeometry(0.03, 0.04, 3, 8), [0, -0.1, 0.014], [0.35, 0, 0], [1.45, 1, 0.75]]);
  else {
    for (let f = 0; f < 4; f++) parts.push([new THREE.CapsuleGeometry(0.0125, 0.045 - Math.abs(f - 1.5) * 0.006, 3, 8), [(f - 1.5) * 0.024, -0.1, 0.016], [0.45, 0, 0]]);
    parts.push([new THREE.CapsuleGeometry(0.013, 0.035, 3, 8), [-s * 0.045, -0.055, 0.022], [0.3, 0, -s * 0.7]]);
  }
  mesh(merged(parts), mat, g);
  return g;
}
function makeCombatBoot(leather, sole, lace) {
  const g = new THREE.Group();
  const foot = warp(new THREE.BoxGeometry(0.15, 0.12, 0.29, 3, 3, seg(8, 4)), (v) => { const t = Math.max(0, (v.z + 0.02) / 0.165); v.x *= 1 - 0.22 * t * t; if (v.y > 0) v.y -= 0.045 * t * t; if (v.z > 0.1) v.z -= (0.03 * (Math.abs(v.x) / 0.075) ** 2); });
  mesh(foot, leather, g, [0, -0.45, 0.04]);
  mesh(new THREE.CylinderGeometry(0.083, 0.08, 0.19, seg(14, 8)), leather, g, [0, -0.33, 0]); // shaft
  mesh(new THREE.TorusGeometry(0.082, 0.009, 5, seg(16, 8)), leather, g, [0, -0.24, 0], [Math.PI / 2, 0, 0], null, false); // padded collar
  const soleG = warp(new THREE.BoxGeometry(0.162, 0.045, 0.305, 2, 1, 6), (v) => { const t = Math.max(0, (v.z + 0.02) / 0.17); v.x *= 1 - 0.2 * t * t; });
  mesh(soleG, sole, g, [0, -0.51, 0.045]);
  if (!LOW) { // lug ridges + laces
    for (let i = 0; i < 5; i++) mesh(new THREE.BoxGeometry(0.15, 0.014, 0.022), sole, g, [0, -0.535, -0.08 + i * 0.055], [0, 0, 0], null, false);
    for (let i = 0; i < 6; i++) { const y = -0.42 + i * 0.03, z = i < 2 ? 0.105 - i * 0.012 : 0.083; mesh(new THREE.BoxGeometry(0.06, 0.006, 0.006), lace, g, [0, y, z], [0, 0, (i % 2 ? 1 : -1) * 0.45], null, false); }
  }
  return g;
}

export function makeLilSynn() {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const hoodie = phys(0x0d0d11, { roughness: 0.88, sheen: 0.8, sheenRoughness: 0.55, sheenColor: new THREE.Color(0x40404c), normalMap: fleeceN(), normalScale: new THREE.Vector2(0.22, 0.22) });
  const rib = phys(0x0a0a0d, { roughness: 0.9, normalMap: knitN(), normalScale: new THREE.Vector2(0.8, 0.8), sheen: 0.5, sheenColor: new THREE.Color(0x303038) });
  const hoodIn = std(0x030304, { roughness: 1, side: THREE.BackSide });
  const cloth = phys(0x040405, { roughness: 0.62, sheen: 0.6, sheenRoughness: 0.4, sheenColor: new THREE.Color(0x2a2a34), normalMap: clothFaceN(), normalScale: new THREE.Vector2(0.35, 0.35) }); // thin black cloth face
  const glove = phys(0x060606, { roughness: 0.38, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.35, normalMap: leatherN(), normalScale: new THREE.Vector2(0.4, 0.4) });
  const jeans = phys(0xffffff, { map: denimMap(), roughness: 0.88, normalMap: denimN(), normalScale: new THREE.Vector2(0.6, 0.6), sheen: 0.3, sheenColor: new THREE.Color(0x5a70b0) });
  const bootM = phys(0x080808, { roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.4, normalMap: leatherN(), normalScale: new THREE.Vector2(0.5, 0.5) });
  const soleM = std(0x121212, { roughness: 0.95 }), lace = std(0x1a1a1a, { roughness: 0.9 });
  const silver = phys(0xdfe4ec, { metalness: 1, roughness: 0.18, clearcoat: 0.3 });
  const gold = phys(0xffcf4a, { metalness: 0.85, roughness: 0.22, emissive: 0x8a5a00, emissiveIntensity: 0.55, clearcoat: 0.5 });
  const neonBlue = new THREE.MeshStandardMaterial({ color: 0x40e0ff, emissive: 0x29d9ff, emissiveIntensity: 3 });

  const hips = new THREE.Group(); hips.position.y = 0.95; body.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  // oversized pullover hoodie: one closed lathe shell, boxy dropped shoulders, soft bunching above the hem
  const prof = V2([[0, 0.0], [0.24, 0.0], [0.256, 0.03], [0.26, 0.09], [0.258, 0.2], [0.266, 0.34], [0.284, 0.44], [0.304, 0.51], [0.308, 0.555], [0.284, 0.6], [0.226, 0.645], [0.152, 0.685], [0.105, 0.705], [0, 0.71]]);
  const shell = warp(new THREE.LatheGeometry(prof, seg(32, 18)), (v) => { const a = Math.atan2(v.x, v.z); if (v.y < 0.2 && v.y > 0.03) { const k = 1 + Math.sin(a * 9 + v.y * 40) * 0.012 * (0.2 - v.y) / 0.17; v.x *= k; v.z *= k; } });
  mesh(shell, hoodie, torso, [0, 0, 0], [0, 0, 0], [1, 1, 0.74]);
  mesh(new THREE.TorusGeometry(0.24, 0.028, seg(8, 5), seg(28, 16)), rib, torso, [0, 0.025, 0], [Math.PI / 2, 0, 0], [1, 0.74, 1]); // ribbed hem
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.095, seg(14, 8), seg(10, 6)), hoodie, torso, [s * 0.288, 0.515, 0], [0, 0, 0], [1, 0.95, 0.95]); // dropped shoulder caps
  mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.14, seg(18, 10), 1, true), new THREE.MeshStandardMaterial({ color: 0x0b0b0e, roughness: 0.85, side: THREE.DoubleSide }), torso, [0, 0.72, -0.01], [0, 0, 0], [1, 1, 0.9]); // collar: hood meets body
  // kangaroo pocket: rounded trapezoid patch following the belly curve
  { const sh = new THREE.Shape(); sh.moveTo(-0.15, -0.06); sh.lineTo(0.15, -0.06); sh.quadraticCurveTo(0.16, 0.0, 0.1, 0.07); sh.lineTo(-0.1, 0.07); sh.quadraticCurveTo(-0.16, 0.0, -0.15, -0.06);
    const pk = warp(new THREE.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: !LOW, bevelSize: 0.006, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 8 }), (v) => { v.z -= v.x * v.x * 2.6; });
    mesh(pk, hoodie, torso, [0, 0.15, 0.178]); }
  // drawstrings with silver aglets (swing a little)
  const strings = new THREE.Group(); strings.position.set(0, 0.68, 0.14); torso.add(strings);
  for (const s of [-1, 1]) { mesh(tube([[s * 0.04, 0, 0], [s * 0.046, -0.07, 0.045], [s * 0.05, -0.17, 0.065]], 0.0055, 8, false, 4), std(0x1c1c22, { roughness: 0.8 }), strings, [0, 0, 0], [0, 0, 0], null, false); mesh(new THREE.CylinderGeometry(0.007, 0.006, 0.025, 6), silver, strings, [s * 0.05, -0.18, 0.066], [0, 0, 0], null, false); }
  // jeans seat + black belt + silver buckle
  mesh(new THREE.CylinderGeometry(0.232, 0.205, 0.16, seg(20, 12)), jeans, hips, [0, -0.07, 0], [0, 0, 0], [1, 1, 0.75]);
  mesh(new THREE.CylinderGeometry(0.238, 0.238, 0.055, seg(20, 12)), phys(0x070707, { roughness: 0.4, clearcoat: 0.5 }), hips, [0, 0.0, 0], [0, 0, 0], [1, 1, 0.76]);
  mesh(new THREE.BoxGeometry(0.07, 0.05, 0.016), silver, hips, [0, 0.0, 0.182], [0, 0, 0], null, false);
  // silver wallet chain: front belt loop on his right hip, drooping and looping to the back pocket
  const chainG = new THREE.Group(); chainG.position.set(0.17, -0.02, 0.1); hips.add(chainG);
  { const curve = new THREE.CatmullRomCurve3(V3([[0, 0, 0], [0.05, -0.12, -0.04], [0.06, -0.2, -0.13], [0.03, -0.14, -0.23], [-0.02, -0.06, -0.27]]));
    if (LOW) mesh(new THREE.TubeGeometry(curve, 16, 0.006, 4), silver, chainG, [0, 0, 0], [0, 0, 0], null, false);
    else { const N = 30, link = new THREE.InstancedMesh(new THREE.TorusGeometry(0.009, 0.0026, 4, 8), silver, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 0, 1);
      for (let i = 0; i < N; i++) { const u = i / (N - 1), p = curve.getPointAt(u), t = curve.getTangentAt(u); q.setFromUnitVectors(new THREE.Vector3(1, 0, 0), t); if (i % 2) q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2)); m4.compose(p, q, new THREE.Vector3(1, 1, 1)); link.setMatrixAt(i, m4); }
      link.castShadow = false; chainG.add(link); void up; } }
  // head: one organic lathe (chin, cheek, temple, crown), squashed into an oval, covered by the thin black cloth
  const head = new THREE.Group(); head.position.set(0, 0.77, 0.01); torso.add(head);
  const hp = V2([[0.0, -0.21], [0.055, -0.2], [0.06, -0.135], [0.085, -0.112], [0.112, -0.085], [0.13, -0.035], [0.14, 0.025], [0.142, 0.075], [0.132, 0.125], [0.108, 0.165], [0.064, 0.193], [0, 0.2]]);
  const headGeo = warp(new THREE.LatheGeometry(hp, seg(28, 16)), (v) => { v.x *= 0.9; if (v.z > 0 && v.y < -0.02) v.z += 0.018 * Math.min(1, (-0.02 - v.y) / 0.08) * (v.z / 0.14); if (v.z < 0 && v.y > 0) v.z -= 0.014 * (v.y / 0.2); if (v.z > 0 && Math.abs(v.y - 0.06) < 0.04) v.z += 0.006 * (1 - Math.abs(v.y - 0.06) / 0.04); });
  mesh(headGeo, cloth, head, [0, 0.0, 0.02]);
  const hoodG = makeHood(hoodie, hoodIn); hoodG.position.set(0, 0.03, -0.015); head.add(hoodG);
  const glasses = makeAviators(head, 1.08); glasses.position.set(0, 0.04, 0.162);
  // girl mode only: when his glasses are off, his strikingly blue eyes show through the cloth (rig.animate keeps it in sync)
  const eyes = new THREE.Group(); eyes.visible = false; head.add(eyes);
  { const w = std(0xf4f6ff, { roughness: 0.3 }), iris = new THREE.MeshStandardMaterial({ color: 0x2a7bff, emissive: 0x1f6bff, emissiveIntensity: 1.6, roughness: 0.15 }), pu = std(0x02040a);
    for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.019, 12, 8), w, eyes, [s * 0.045, 0.045, 0.152], [0, 0, 0], [1.25, 0.75, 0.5], false); mesh(new THREE.SphereGeometry(0.011, 10, 8), iris, eyes, [s * 0.045, 0.045, 0.158], [0, 0, 0], [1, 1, 0.5], false); mesh(new THREE.SphereGeometry(0.005, 6, 4), pu, eyes, [s * 0.045, 0.045, 0.163], [0, 0, 0], null, false); } }
  // golden cross on a gold chain (canon); the crown pendant exists but stays hidden until the late-game scene
  mesh(tube([[-0.12, 0.69, 0.05], [-0.09, 0.6, 0.17], [0, 0.545, 0.232], [0.09, 0.6, 0.17], [0.12, 0.69, 0.05]], 0.0035, 20, false, 4), gold, torso, [0, 0, 0], [0, 0, 0], null, false);
  { const sh = new THREE.Shape(), w = 0.009; sh.moveTo(-w, -0.055); sh.lineTo(w, -0.055); sh.lineTo(w, 0.004); sh.lineTo(0.029, 0.004); sh.lineTo(0.029, 0.021); sh.lineTo(w, 0.021); sh.lineTo(w, 0.042); sh.lineTo(-w, 0.042); sh.lineTo(-w, 0.021); sh.lineTo(-0.029, 0.021); sh.lineTo(-0.029, 0.004); sh.lineTo(-w, 0.004); sh.lineTo(-w, -0.055);
    const cross = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.008, bevelEnabled: true, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: LOW ? 1 : 2 }), gold, torso, [0, 0.495, 0.236], [-0.22, 0, 0], null, false); cross.name = 'cross'; }
  const crown = new THREE.Group(); crown.position.set(0, 0.43, 0.22); crown.visible = false; crown.name = 'crown'; torso.add(crown);
  mesh(new THREE.BoxGeometry(0.09, 0.04, 0.02), gold, crown);
  for (const x of [-0.035, 0, 0.035]) { mesh(new THREE.ConeGeometry(0.014, 0.045, 6), gold, crown, [x, 0.042, 0]); mesh(new THREE.SphereGeometry(0.011, 8, 6), neonBlue, crown, [x, 0.07, 0], [0, 0, 0], null, false); }
  // arms: hoodie sleeves with elbows and ribbed cuffs, black leather gloves (no skin, no wrists)
  const arms = [];
  for (const s of [-1, 1]) {
    const up = limb(torso, 0.32, 0.086, 0.074, hoodie, [s * 0.305, 0.53, 0], seg(14, 8));
    up.pivot.rotation.z = s * 0.12;
    mesh(new THREE.SphereGeometry(0.075, seg(12, 8), seg(10, 6)), hoodie, up.pivot, [0, -0.32, 0]);
    const low = limb(up.pivot, 0.28, 0.074, 0.066, hoodie, [0, -0.32, 0], seg(14, 8));
    mesh(new THREE.CylinderGeometry(0.06, 0.066, 0.06, seg(14, 8)), rib, low.pivot, [0, -0.275, 0]);
    const gl = makeGlove(glove, s); gl.position.set(0, -0.3, 0.005); low.pivot.add(gl);
    arms.push({ up, low, s });
  }
  // legs: dark blue jeans (stacked at the ankle) tucked over black lace-up combat boots
  const legs = [];
  for (const s of [-1, 1]) {
    const up = limb(hips, 0.45, 0.102, 0.086, jeans, [s * 0.12, -0.02, 0], seg(16, 8));
    mesh(new THREE.SphereGeometry(0.087, seg(12, 8), seg(8, 6)), jeans, up.pivot, [0, -0.45, 0]);
    const low = limb(up.pivot, 0.42, 0.086, 0.078, jeans, [0, -0.45, 0], seg(16, 8));
    if (!LOW) for (let i = 0; i < 2; i++) mesh(new THREE.TorusGeometry(0.083 - i * 0.002, 0.008, 5, 14), jeans, low.pivot, [0, -0.205 - i * 0.025, 0], [Math.PI / 2 + (i ? 0.1 : -0.08), 0, 0], null, false);
    low.pivot.add(makeCombatBoot(bootM, soleM, lace));
    legs.push({ up, low, s });
  }
  const rig = { root, body, hips, torso, head, arms, legs, crownTip: neonBlue, glasses, crown, eyes, hood: hoodG, chain: chainG };
  rig.animate = (t, dt, state) => {
    animateHumanoid(rig, t, dt, state);
    eyes.visible = !glasses.visible;
    const m = motion(rig, dt), sp = Math.min((state.speed || 0) / 7, 1.4), ph = rig.phase || 0; if (!(dt > 0)) return;
    dt = Math.min(dt, 0.05);
    hoodG.rotation.x = spr(rig, 'hx', -0.06 * sp - rig.torso.rotation.x * 0.1, dt, 30, 6);
    hoodG.rotation.y = spr(rig, 'hy', -m.yr * 0.025, dt, 30, 6);
    chainG.rotation.x = spr(rig, 'cx', Math.sin(ph) * 0.3 * sp + 0.15 * sp, dt, 25, 4);
    chainG.rotation.z = spr(rig, 'cz', -m.yr * 0.06 + Math.cos(ph * 2) * 0.08 * sp, dt, 25, 4);
    strings.rotation.x = spr(rig, 'sx', 0.25 * sp + Math.abs(Math.sin(ph)) * 0.15 * sp, dt, 35, 5);
  };
  return rig;
}

function animateHumanoid(rig, t, dt, st) {
  // guard (red-screen fix): a non-finite speed / dt / phase must never reach a bone transform (NaN spreads through bloom)
  const spd = Number.isFinite(st.speed) ? THREE.MathUtils.clamp(st.speed, 0, 30) : 0; if (spd !== st.speed) st = Object.assign({}, st, { speed: spd });
  if (!Number.isFinite(dt) || dt < 0) dt = 0; if (!Number.isFinite(rig.phase)) rig.phase = 0; else if (rig.phase > 6283.1853) rig.phase -= 6283.1853;
  const sp = Math.min(st.speed / 7, 1.4);
  // J2: leg swing grows with speed and cadence follows ground speed / stride, so feet don't slide at walk (3.8) or run (7.2)
  const amp = sp > 0.05 ? Math.min(1.0, 0.3 + 0.62 * sp) : 0, stride = 1.74 * Math.sin(Math.max(amp, 0.15));
  rig.phase = (rig.phase || 0) + dt * (sp > 0.05 ? Math.min(40, Math.PI * st.speed / stride) : 0);
  const p = rig.phase;
  let legA = Math.sin(p) * amp, armA = -Math.sin(p) * 0.8 * sp, bob = Math.abs(Math.sin(p)) * 0.06 * sp;
  let lean = sp * 0.18, armUp = 0, knee = 0;
  const idle = Math.sin(t * 2) * 0.015;
  if (st.mode === 'air') { legA = 0.5; armA = -0.6; knee = 0.9; bob = 0; lean = 0.1; armUp = 0.6; }
  if (st.mode === 'hang') { armUp = 2.9; legA = Math.sin(t * 6) * 0.3 * (sp > 0.05 ? 1 : 0.2); armA = 0; knee = 0.3; lean = 0; bob = 0; }
  if (st.mode === 'dash') { lean = 0.7; legA = 0.9; armA = -1.2; knee = 0.6; bob = 0; }
  if (st.mode === 'climb') { armUp = 2.2; knee = 1.2; legA = 0.8; lean = 0.3; }
  if (st.mode === 'hurt') { lean = -0.4; armUp = 1.0; }
  if (st.mode === 'cheer') { armUp = 2.6 + Math.sin(t * 8) * 0.3; legA = 0; lean = -0.1; bob = Math.abs(Math.sin(t * 6)) * 0.1; }
  // acting poses for cutscenes and spellcasting (animation only: the rigs' looks never change)
  let headX = 0, headY = 0, armR = null, armL = null;
  if (st.mode === 'sad') { lean = 0.3; headX = 0.5; bob = 0; armA = 0; }
  if (st.mode === 'cry') { lean = 0.25; headX = 0.45; armR = [-0.75, -2.1]; armL = [-0.75, -2.1]; bob = Math.abs(Math.sin(t * 9)) * 0.015; }
  if (st.mode === 'talk') { armR = [-0.5 - Math.max(0, Math.sin(t * 3.1)) * 0.6, -0.9]; headY = Math.sin(t * 1.7) * 0.15; headX = Math.sin(t * 2.3) * 0.05; }
  if (st.mode === 'angry') { lean = 0.2; armR = [-0.9 + Math.sin(t * 7) * 0.25, -1.4]; armL = [0.3, -0.6]; headX = -0.05; }
  if (st.mode === 'point') { armR = [-1.5, -0.1]; headX = -0.05; }
  if (st.mode === 'reach') { armR = [-1.25, -0.3]; armL = [-1.1, -0.35]; lean = 0.15; }
  if (st.mode === 'look') { headY = Math.sin(t * 0.8) * 0.6; }
  if (st.mode === 'cast') { const k = Math.min(1, (st.cast ?? 1)); armR = [-1.7 * k - 0.2, -0.2]; armL = [-0.6 * k, -0.7]; lean = -0.05; }
  if (st.mode === 'headbutt') { const k = st.butt || 0; const f = k < 0.3 ? -k / 0.3 : k < 0.5 ? -1 + (k - 0.3) / 0.2 * 2.2 : 1.2 * (1 - (k - 0.5) / 0.5); lean = 0.45 * f; headX = 0.5 * f; armR = [0.3, -0.5]; armL = [0.3, -0.5]; legA = 0.25; bob = 0; } // J4 headbutt: lean back, snap forward
  if (st.mode === 'shove') { const k = st.butt || 0; const f = k < 0.3 ? k / 0.3 * 0.4 : k < 0.5 ? 0.4 + (k - 0.3) / 0.2 * 0.6 : 1 - (k - 0.5) / 0.5; armR = [-0.4 - 1.1 * f, -0.6 * (1 - f)]; armL = [-0.4 - 1.1 * f, -0.6 * (1 - f)]; lean = 0.3 * f - 0.08; legA = 0.3; bob = 0; } // J4 her shove (provisional)
  if (st.mode === 'kneel') { lean = 0.45; headX = 0.4; knee = 1.4; legA = 0.9; bob = -0.25; }
  rig.body.position.y = bob + idle;
  rig.torso.rotation.x = lean;
  if (rig.head) { rig.head.rotation.x += (headX - rig.head.rotation.x) * Math.min(1, dt * 8); rig.head.rotation.y += (headY - rig.head.rotation.y) * Math.min(1, dt * 8); }
  rig.legs.forEach((l, i) => {
    const a = (i ? -legA : legA);
    l.up.pivot.rotation.x = st.mode === 'air' || st.mode === 'dash' || st.mode === 'climb' ? -(i ? legA * 0.4 : legA) : a;
    l.low.pivot.rotation.x = Math.max(0, knee + (a < 0 ? -a * 0.9 : 0.15 * sp));
  });
  rig.arms.forEach((a, i) => {
    const sw = i ? -armA : armA; const pose = i ? armR : armL;
    if (pose) { a.up.pivot.rotation.x = pose[0]; a.low.pivot.rotation.x = pose[1]; return; }
    a.up.pivot.rotation.x = armUp ? -armUp : sw;
    a.low.pivot.rotation.x = armUp ? -0.2 : -0.4 * sp - 0.1;
  });
  if (rig.crownTip) rig.crownTip.emissiveIntensity = 2.5 + Math.sin(t * 5) * 0.8;
}

// ---------- The Girl in the Yellow Dress ----------
function irisTexture() { // hazel: green-brown with a gold ring around the pupil
  if (_tex.hazel) return _tex.hazel;
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  g.fillStyle = '#f6f2ea'; g.fillRect(0, 0, 64, 64);
  const rg = g.createRadialGradient(32, 32, 4, 32, 32, 22); rg.addColorStop(0, '#b8862e'); rg.addColorStop(0.35, '#8a6a2a'); rg.addColorStop(0.7, '#5f7a3a'); rg.addColorStop(1, '#2f3a1a');
  g.fillStyle = rg; g.beginPath(); g.arc(32, 32, 22, 0, Math.PI * 2); g.fill();
  const r = rng(5); g.strokeStyle = 'rgba(40,30,10,0.35)'; for (let i = 0; i < 40; i++) { const a = r() * Math.PI * 2; g.beginPath(); g.moveTo(32 + Math.cos(a) * 8, 32 + Math.sin(a) * 8); g.lineTo(32 + Math.cos(a) * 21, 32 + Math.sin(a) * 21); g.stroke(); }
  g.fillStyle = '#0a0806'; g.beginPath(); g.arc(32, 32, 7, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(26, 26, 3.5, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_tex.hazel = t);
}
function hairTexture() { // strand streaks, lighter toward the tips
  if (_tex.hair) return _tex.hair;
  const c = document.createElement('canvas'); c.width = 32; c.height = 128; const g = c.getContext('2d'); const r = rng(9);
  const grd = g.createLinearGradient(0, 0, 0, 128); grd.addColorStop(0, '#3a1f0e'); grd.addColorStop(0.6, '#5c3418'); grd.addColorStop(1, '#7a4a22'); g.fillStyle = grd; g.fillRect(0, 0, 32, 128);
  for (let i = 0; i < 40; i++) { g.strokeStyle = r() < 0.5 ? `rgba(150,95,50,${0.3 + r() * 0.3})` : `rgba(25,12,5,${0.3 + r() * 0.3})`; g.lineWidth = 0.6 + r(); const x = r() * 32; g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 3, 40, x - 3, 80, x + r() * 4 - 2, 128); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_tex.hair = t);
}
// high-low skirt shell: short in front, floor-length behind, flared with soft folds; base positions kept for sway
function skirtGeo(top, len, rTop, rBot, folds, radial, rows, layerOff = 0) {
  const pos = [], uv = [], idx = [], meta = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= radial; i++) {
    const a = (i / radial) * Math.PI * 2, back = (1 - Math.cos(a)) / 2; // 0 front (+z), 1 back
    const L = len[0] + (len[1] - len[0]) * Math.pow(back, 1.4) + layerOff, d = j / rows, y = top - d * L;
    const r = (rTop + (rBot - rTop) * Math.pow(d, 0.8) * (0.85 + 0.3 * back)) * (1 + Math.sin(a * folds + d * 2) * 0.06 * d);
    pos.push(Math.sin(a) * r, y, Math.cos(a) * r); uv.push(i / radial, d); meta.push(d, a);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < radial; i++) { const a = j * (radial + 1) + i, b = a + 1, c = a + radial + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); fixNormals(g);
  g.userData.base = Float32Array.from(pos); g.userData.meta = Float32Array.from(meta); return g;
}
function swaySkirt(geo, sx, sz, t, sp) {
  const p = geo.attributes.position.array, b = geo.userData.base, m = geo.userData.meta;
  for (let k = 0, n = b.length / 3; k < n; k++) { const d = m[k * 2], a = m[k * 2 + 1], w = d * d, fl = Math.sin(t * 3.2 + a * 3 + d * 5) * 0.012 * d * (0.4 + sp);
    p[k * 3] = b[k * 3] + sx * w + Math.sin(a) * fl; p[k * 3 + 1] = b[k * 3 + 1] + Math.abs(sz) * w * 0.25; p[k * 3 + 2] = b[k * 3 + 2] + sz * w + Math.cos(a) * fl; }
  geo.attributes.position.needsUpdate = true;
}
export function makeGirl() {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const skin = phys(0xe8b896, { roughness: 0.62, sheen: 0.35, sheenColor: new THREE.Color(0xffb89a), sheenRoughness: 0.6, emissive: 0x2a0c04, emissiveIntensity: 0.25 });
  const hairM = phys(0xffffff, { map: hairTexture(), roughness: 0.55, sheen: 0.7, sheenColor: new THREE.Color(0xc08850), sheenRoughness: 0.35, side: THREE.DoubleSide });
  const dressO = { roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(0xfff2a8), sheenRoughness: 0.4, emissive: 0x3a2a00, emissiveIntensity: 0.25 };
  const dress = phys(0xffd23a, dressO), dressD = phys(0xffd23a, { ...dressO, side: THREE.DoubleSide });
  const chiffon = LOW ? null : new THREE[PHYS ? 'MeshPhysicalMaterial' : 'MeshStandardMaterial']({ color: 0xffe066, roughness: 0.5, ...(PHYS ? { sheen: 1, sheenColor: new THREE.Color(0xffffff) } : {}), transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, emissive: 0x3a2a00, emissiveIntensity: 0.3 });
  const flats = phys(0xff7ab8, { roughness: 0.35, clearcoat: 0.6 });
  const silver = phys(0xe8ecf4, { metalness: 1, roughness: 0.15, emissive: 0x222630, emissiveIntensity: 0.4 });
  const hips = new THREE.Group(); hips.position.y = 0.88; body.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  // slim body under the dress: lathe torso in skin (shows at the V-neck and shoulders), bodice shell over it
  mesh(new THREE.LatheGeometry(V2([[0, 0.02], [0.13, 0.02], [0.14, 0.12], [0.15, 0.3], [0.16, 0.4], [0.15, 0.47], [0.1, 0.52], [0.05, 0.56], [0, 0.565]]), seg(22, 12)), skin, torso, [0, 0, 0], [0, 0, 0], [1, 1, 0.72]);
  const bod = warp(new THREE.LatheGeometry(V2([[0.142, 0.0], [0.148, 0.1], [0.152, 0.2], [0.166, 0.3], [0.172, 0.38], [0.166, 0.44]]), seg(26, 14)), (v) => { const a = Math.atan2(v.x, v.z); if (Math.abs(a) < 0.55) { const dip = (1 - Math.abs(a) / 0.55) * 0.14; if (v.y > 0.44 - dip) v.y = 0.44 - dip; } });
  mesh(bod, dressD, torso, [0, 0, 0], [0, 0, 0], [1, 1, 0.74]);
  for (const s of [-1, 1]) mesh(tube([[s * 0.075, 0.41, 0.1], [s * 0.1, 0.5, 0.04], [s * 0.1, 0.5, -0.04], [s * 0.085, 0.42, -0.1]], 0.0045, 10, false, 4), dress, torso, [0, 0, 0], [0, 0, 0], null, false); // spaghetti straps
  mesh(new THREE.TorusGeometry(0.15, 0.018, seg(6, 4), seg(26, 14)), dress, torso, [0, 0.04, 0], [Math.PI / 2, 0, 0], [1, 0.74, 1]); // ruched waistband
  if (!LOW) for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; mesh(new THREE.BoxGeometry(0.004, 0.034, 0.004), dress, torso, [Math.sin(a) * 0.156, 0.04, Math.cos(a) * 0.116], [0, a, 0], null, false); }
  // diagonal ruffle cascade down the wrap opening
  if (!LOW) { const pts = []; for (let k = 0; k <= 16; k++) { const u = k / 16; pts.push([0.08 - u * 0.2 + Math.sin(u * 30) * 0.012, 0.36 - u * 0.75, 0.13 + u * 0.12 + Math.cos(u * 30) * 0.01]); } mesh(tube(pts, 0.012, 48, false, 5), dress, hips, [0, 0.0, 0], [0, 0, 0], null, false); }
  // flowy high-low skirt: opaque layer + sheer chiffon over-layer (MEDIUM+)
  const skirtA = skirtGeo(0.04, [0.42, 0.8], 0.15, 0.4, 9, seg(36, 18), seg(10, 4));
  const skirt = mesh(skirtA, dressD, hips, [0, 0, 0], [0, 0, 0], [1, 1, 0.92]);
  const skirtB = chiffon ? skirtGeo(0.04, [0.46, 0.86], 0.155, 0.45, 11, 36, 10, 0.02) : null;
  if (skirtB) mesh(skirtB, chiffon, hips, [0, 0, 0], [0, 0, 0], [1, 1, 0.92], false);
  // head + face (hazel eyes)
  const head = new THREE.Group(); head.position.set(0, 0.66, 0); torso.add(head);
  mesh(new THREE.CylinderGeometry(0.042, 0.05, 0.12, 10), skin, torso, [0, 0.57, 0]);
  const hg = warp(new THREE.SphereGeometry(0.13, seg(24, 14), seg(18, 10)), (v) => { v.x *= 0.9; v.y *= 1.06; v.z *= 0.96; if (v.y < -0.03 && v.z > 0) { v.x *= 1 - Math.min(0.25, (-0.03 - v.y) * 2.5); } });
  mesh(hg, skin, head);
  const eyeM = new THREE.MeshStandardMaterial({ map: irisTexture(), roughness: 0.15 });
  const lash = std(0x1a0c06, { roughness: 0.8 });
  for (const s of [-1, 1]) {
    mesh(new THREE.SphereGeometry(0.02, 14, 10), eyeM, head, [s * 0.043, 0.015, 0.1], [0, s * 0.15, 0], [1, 0.85, 0.75], false);
    mesh(new THREE.TorusGeometry(0.02, 0.003, 4, 10, Math.PI), lash, head, [s * 0.043, 0.017, 0.108], [0, 0, 0], [1.05, 0.8, 1], false);
    mesh(new THREE.BoxGeometry(0.034, 0.006, 0.006), std(0x4a2812), head, [s * 0.045, 0.05, 0.112], [0, 0, s * -0.12], null, false);
    mesh(new THREE.SphereGeometry(0.018, 8, 6), std(0xff9a9a, { roughness: 0.8, transparent: true, opacity: 0.35 }), head, [s * 0.07, -0.028, 0.096], [0, 0, 0], [1, 0.6, 0.3], false); // blush
  }
  mesh(new THREE.SphereGeometry(0.012, 8, 6), skin, head, [0, -0.012, 0.122], [0, 0, 0], [1, 1.2, 1], false); // nose
  mesh(new THREE.TorusGeometry(0.022, 0.006, 5, 12, Math.PI), std(0xc0505a, { roughness: 0.4 }), head, [0, -0.048, 0.112], [0, 0, Math.PI], [1, 0.7, 1], false);
  // long wavy brown hair: a cap with a centre part + ribbon strands that sway
  mesh(new THREE.SphereGeometry(0.14, seg(24, 14), seg(14, 8), 0, Math.PI * 2, 0, Math.PI * 0.56), hairM, head, [0, 0.012, -0.008], [-0.22, 0, 0]);
  if (!LOW) mesh(new THREE.BoxGeometry(0.004, 0.003, 0.12), std(0xcf9a7a), head, [0, 0.148, 0.02], [-0.3, 0, 0], null, false); // centre part
  const hairPiv = new THREE.Group(); hairPiv.position.set(0, 0.06, -0.02); head.add(hairPiv);
  const NS = seg(28, 10), strands = [];
  for (let i = 0; i < NS; i++) {
    const u = i / (NS - 1), a = -Math.PI * 0.62 + u * Math.PI * 1.24 + Math.PI, len = 0.42 + Math.sin(u * Math.PI) * 0.12 + ((i * 37) % 7) * 0.008;
    const g = warp(new THREE.PlaneGeometry(0.05, len, 1, seg(10, 5)), (v) => { const d = (len / 2 - v.y) / len; v.z += Math.sin(d * 9 + i) * 0.014 * d + d * d * 0.05; v.x += Math.sin(d * 7 + i * 1.7) * 0.01 * d; });
    g.translate(0, -len / 2, 0);
    const pv = new THREE.Group(); pv.position.set(Math.sin(a) * 0.125, 0, Math.cos(a) * 0.11); pv.rotation.y = a + Math.PI; hairPiv.add(pv);
    const m = mesh(g, hairM, pv, [0, 0, 0], [0.05, 0, 0], null, i % 3 === 0); strands.push({ pv, ph: i * 0.7, m });
  }
  // small silver heart locket on a fine chain
  mesh(tube([[-0.07, 0.53, 0.06], [-0.04, 0.46, 0.11], [0, 0.43, 0.125], [0.04, 0.46, 0.11], [0.07, 0.53, 0.06]], 0.0018, 14, false, 3), silver, torso, [0, 0, 0], [0, 0, 0], null, false);
  { const h = new THREE.Shape(); h.moveTo(0, -0.012); h.bezierCurveTo(-0.004, -0.007, -0.014, -0.002, -0.012, 0.005); h.bezierCurveTo(-0.01, 0.012, -0.002, 0.012, 0, 0.006); h.bezierCurveTo(0.002, 0.012, 0.01, 0.012, 0.012, 0.005); h.bezierCurveTo(0.014, -0.002, 0.004, -0.007, 0, -0.012);
    mesh(new THREE.ExtrudeGeometry(h, { depth: 0.004, bevelEnabled: true, bevelSize: 0.0015, bevelThickness: 0.0015, bevelSegments: 1, curveSegments: 6 }), silver, torso, [0, 0.418, 0.124], [-0.15, 0, 0], [1.2, 1.2, 1.2], false); }
  const arms = [];
  for (const s of [-1, 1]) {
    const up = limb(torso, 0.27, 0.04, 0.034, skin, [s * 0.19, 0.44, 0], seg(10, 6)); up.pivot.rotation.z = s * 0.15;
    mesh(new THREE.SphereGeometry(0.042, 10, 8), skin, up.pivot, [0, 0.0, 0], [0, 0, 0], null, false);
    const low = limb(up.pivot, 0.25, 0.033, 0.027, skin, [0, -0.27, 0], seg(10, 6));
    mesh(new THREE.SphereGeometry(0.03, 10, 8), skin, low.pivot, [0, -0.27, 0.005], [0, 0, 0], [0.8, 1.2, 0.55], false); // hand
    arms.push({ up, low, s });
  }
  const legs = [];
  for (const s of [-1, 1]) {
    const up = limb(hips, 0.42, 0.056, 0.044, skin, [s * 0.08, -0.05, 0], seg(10, 6));
    const low = limb(up.pivot, 0.4, 0.044, 0.032, skin, [0, -0.42, 0], seg(10, 6));
    const shoe = warp(new THREE.SphereGeometry(0.05, seg(14, 8), seg(8, 5)), (v) => { v.z *= 1.75; v.x *= 0.82; if (v.y > 0.012) v.y = 0.012 + (v.y - 0.012) * (v.z > 0 ? 0.4 : 1.6); });
    mesh(shoe, flats, low.pivot, [0, -0.415, 0.03]);
    if (!LOW) mesh(new THREE.TorusGeometry(0.009, 0.004, 4, 8), flats, low.pivot, [0, -0.398, 0.095], [0.6, 0, 0], null, false);
    legs.push({ up, low, s });
  }
  // the yellow bow (training story): built in code, hidden until LIL SYNN gives it to her
  const bow = makeBow(0.55); bow.position.set(0, 0.13, -0.07); bow.rotation.x = -0.5; bow.visible = false; head.add(bow);
  root.scale.setScalar(0.95);
  const rig = { root, body, hips, torso, head, arms, legs, bow, skirt, hair: hairPiv };
  let acc = 0;
  rig.animate = (t, dt, state) => {
    animateHumanoid(rig, t, dt, state);
    if (!(dt > 0)) return; dt = Math.min(dt, 0.05);
    const m = motion(rig, dt), sp = Math.min((state.speed || 0) / 7, 1.4);
    const sz = spr(rig, 'sz', -0.16 * sp, dt, 22, 5), sx = spr(rig, 'sx', m.yr * 0.03, dt, 22, 5);
    acc += dt;
    if (LOW) { skirt.rotation.x = -sz * 0.5; skirt.rotation.z = sx * 0.5; }
    else if (acc > 1 / 40) { acc = 0; swaySkirt(skirtA, sx, sz, t, sp); if (skirtB) swaySkirt(skirtB, sx * 1.15, sz * 1.15, t + 0.4, sp); }
    const hx = spr(rig, 'hx', 0.35 * sp - rig.torso.rotation.x * 0.3, dt, 18, 4), hz = spr(rig, 'hz', -m.yr * 0.05, dt, 18, 4);
    for (const s of strands) { s.m.rotation.x = 0.05 + hx + Math.sin(t * 2.4 + s.ph) * 0.03 * (0.3 + sp); s.m.rotation.z = hz + Math.sin(t * 1.7 + s.ph) * 0.02; }
  };
  return rig;
}

// ---------- the yellow bow: two flattened loops, a knot and two ribbon tails ----------
export function makeBow(scale = 1) {
  const g = new THREE.Group();
  const m = new THREE.MeshStandardMaterial({ color: 0xffe14a, roughness: 0.45, emissive: 0x7a5a00, emissiveIntensity: 0.55 });
  for (const s of [-1, 1]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.04, 8, 18), m); loop.position.set(s * 0.12, 0, 0); loop.scale.set(1.15, 0.8, 0.45); loop.rotation.z = s * 0.25; g.add(loop);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.2, 0.025), m); tail.position.set(s * 0.06, -0.13, 0); tail.rotation.z = s * 0.35; g.add(tail);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), m); knot.scale.set(1, 1.1, 0.8); g.add(knot);
  g.scale.setScalar(scale); return g;
}

// ---------- Shadow Man ----------
function lyricsTexture() { // the LYRICS book cover: dark leather, gold frame, gold title, a heart-and-quill emblem
  if (_tex.lyrics) return _tex.lyrics;
  const c = document.createElement('canvas'); c.width = 256; c.height = 340; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 256, 340); bg.addColorStop(0, '#2a0a3a'); bg.addColorStop(1, '#12041c'); g.fillStyle = bg; g.fillRect(0, 0, 256, 340);
  const r = rng(3); for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '0,0,0' : '120,60,160'},0.08)`; g.fillRect(r() * 256, r() * 340, 2, 2); }
  g.strokeStyle = '#e8b84a'; g.lineWidth = 6; g.strokeRect(14, 14, 228, 312); g.lineWidth = 2; g.strokeRect(26, 26, 204, 288);
  for (const [x, y] of [[26, 26], [230, 26], [26, 314], [230, 314]]) { g.fillStyle = '#e8b84a'; g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#ffd36a'; g.font = 'bold 50px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff7ad9'; g.shadowBlur = 10; g.fillText('LYRICS', 128, 92); g.shadowBlur = 0;
  g.fillStyle = '#ff3fa8'; g.beginPath(); g.moveTo(128, 250); g.bezierCurveTo(70, 210, 80, 160, 128, 180); g.bezierCurveTo(176, 160, 186, 210, 128, 250); g.fill();
  g.strokeStyle = '#ffd36a'; g.lineWidth = 4; g.beginPath(); g.moveTo(170, 150); g.lineTo(100, 262); g.stroke(); // quill through the heart
  g.fillStyle = '#ffd36a'; g.beginPath(); g.moveTo(170, 150); g.quadraticCurveTo(196, 140, 188, 128); g.quadraticCurveTo(166, 136, 170, 150); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_tex.lyrics = t);
}
function pagesTexture() {
  if (_tex.pages) return _tex.pages;
  const c = document.createElement('canvas'); c.width = 16; c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#efe3c8'; g.fillRect(0, 0, 16, 64);
  for (let y = 0; y < 64; y += 2) { g.fillStyle = 'rgba(120,90,50,0.25)'; g.fillRect(0, y, 16, 1); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_tex.pages = t);
}
function featherTexture() { // neon feather vane: magenta -> violet -> cyan with barbs, ragged edge (alpha)
  if (_tex.feather) return _tex.feather;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d'); const r = rng(13);
  const grd = g.createLinearGradient(0, 256, 0, 0); grd.addColorStop(0, '#ff2fa8'); grd.addColorStop(0.45, '#b04dff'); grd.addColorStop(0.8, '#2ee6ff'); grd.addColorStop(1, '#eaffff');
  for (let y = 0; y < 256; y += 2) { const w = Math.sin(Math.PI * Math.min(1, y / 256 + 0.04)) ** 0.6 * 30 * (0.75 + r() * 0.25); g.strokeStyle = grd; g.lineWidth = 2; g.beginPath(); g.moveTo(32, y + 4); g.lineTo(32 - w, y); g.moveTo(32, y + 4); g.lineTo(32 + w, y); g.stroke(); }
  g.fillStyle = '#ffffff'; g.fillRect(31, 0, 2, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (_tex.feather = t);
}
function makeNeonFeather(len = 0.95) {
  const g = new THREE.Group(), N = seg(14, 6);
  const curve = new THREE.CatmullRomCurve3(V3([[0, 0, 0], [0.02, len * 0.35, -len * 0.08], [-0.02, len * 0.7, -len * 0.22], [0.03, len, -len * 0.42]]));
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) { const u = i / N, p = curve.getPointAt(u), w = 0.09 * Math.pow(Math.sin(Math.PI * Math.min(1, u + 0.04)), 0.6); pos.push(p.x - w, p.y, p.z, p.x + w, p.y, p.z); uv.push(0, u, 1, u); if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); fixNormals(geo);
  const ft = featherTexture();
  const vane = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xffffff, map: ft, emissive: 0xffffff, emissiveMap: ft, emissiveIntensity: 1.8, alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.4 }));
  vane.castShadow = false; g.add(vane);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.006, 4), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffd0ff, emissiveIntensity: 2 })));
  return g;
}
function makeFountainPen(scale = 1) { // giant fountain pen: black lacquer barrel, gold bands, gold nib with slit; tip points down -y
  const g = new THREE.Group();
  const lac = phys(0x0a0612, { roughness: 0.15, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.05, emissive: 0x12002a, emissiveIntensity: 0.6 });
  const gold = phys(0xf2c14e, { metalness: 1, roughness: 0.2, emissive: 0x553300, emissiveIntensity: 0.6, clearcoat: 0.6 });
  const prof = V2([[0, 0.62], [0.03, 0.615], [0.045, 0.59], [0.05, 0.4], [0.052, 0.1], [0.047, -0.05], [0.04, -0.2], [0.034, -0.26], [0, -0.27]]);
  mesh(new THREE.LatheGeometry(prof, seg(20, 10)), lac, g);
  for (const y of [0.5, 0.1, -0.05]) mesh(new THREE.TorusGeometry(0.052, 0.008, 6, seg(20, 10)), gold, g, [0, y, 0], [Math.PI / 2, 0, 0], null, false);
  mesh(new THREE.BoxGeometry(0.012, 0.34, 0.016), gold, g, [0, 0.4, 0.054], [0, 0, 0], null, false); // clip
  const nib = warp(new THREE.ConeGeometry(0.036, 0.2, seg(16, 8), 1, true), (v) => { v.z *= 0.42; });
  mesh(nib, gold, g, [0, -0.37, 0], [Math.PI, 0, 0], null, false);
  mesh(new THREE.BoxGeometry(0.003, 0.13, 0.03), std(0x000000), g, [0, -0.41, 0], [0, 0, 0], null, false); // slit
  mesh(new THREE.SphereGeometry(0.008, 6, 4), std(0x000000), g, [0, -0.33, 0.014], [0, 0, 0], null, false); // breather hole
  g.scale.setScalar(scale); return g;
}
function makeLyricsBook() {
  const g = new THREE.Group();
  const cover = new THREE.MeshStandardMaterial({ map: lyricsTexture(), roughness: 0.5, emissive: 0xffffff, emissiveMap: lyricsTexture(), emissiveIntensity: 0.35 });
  const spine = phys(0x1a0626, { roughness: 0.5, clearcoat: 0.3 }), pages = new THREE.MeshStandardMaterial({ map: pagesTexture(), roughness: 0.9 });
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.13), [pages, spine, pages, pages, cover, spine]); b.castShadow = true; g.add(b);
  const gold = phys(0xe8b84a, { metalness: 1, roughness: 0.25 });
  for (const [x, y] of [[-0.29, 0.39], [0.29, 0.39], [-0.29, -0.39], [0.29, -0.39]]) mesh(new THREE.BoxGeometry(0.05, 0.05, 0.14), gold, g, [x, y, 0], [0, 0, 0], null, false);
  return g;
}
function makeGothicBoot(leather, silver) { // pointed toe, stacked heel, buckled straps, knee-high shaft
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.095, 0.075, 0.42, seg(14, 8)), leather, g, [0, -0.42, 0]);
  const foot = warp(new THREE.BoxGeometry(0.13, 0.1, 0.36, 2, 2, seg(8, 4)), (v) => { const t = Math.max(0, (v.z + 0.02) / 0.2); v.x *= Math.max(0.05, 1 - 0.95 * t * t); if (v.y > 0) v.y -= 0.06 * t; v.y += 0.03 * t * t; });
  mesh(foot, leather, g, [0, -0.66, 0.08]);
  mesh(new THREE.BoxGeometry(0.08, 0.08, 0.07), leather, g, [0, -0.69, -0.07]); // heel
  if (!LOW) for (const y of [-0.3, -0.42, -0.54]) { mesh(new THREE.TorusGeometry(0.088, 0.008, 4, 16), leather, g, [0, y, 0], [Math.PI / 2, 0, 0], [1, 1, 1], false); mesh(new THREE.BoxGeometry(0.035, 0.03, 0.01), silver, g, [0.06, y, 0.06], [0, 0.8, 0], null, false); }
  return g;
}
export function makeShadowMan() {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const shadow = new THREE.MeshStandardMaterial({ color: 0x020005, roughness: 1, metalness: 0, emissive: 0x0a0016, emissiveIntensity: 1 });
  const aura = new THREE.MeshBasicMaterial({ color: 0x5a1aa8, transparent: true, opacity: 0.18, side: THREE.BackSide, depthWrite: false });
  const teeth = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 3.2 });
  const coat = phys(0x07030c, { roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(0x5a2a9a), sheenRoughness: 0.35, emissive: 0x08000f, emissiveIntensity: 1 });
  const satin = phys(0x14061f, { roughness: 0.25, clearcoat: 0.6, emissive: 0x2a0050, emissiveIntensity: 0.5 });
  const silver = phys(0xc8cfe0, { metalness: 1, roughness: 0.25 });
  const bootM = phys(0x050208, { roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2, normalMap: leatherN(), normalScale: new THREE.Vector2(0.4, 0.4) });
  const hips = new THREE.Group(); hips.position.y = 1.35; body.add(hips);
  const torso = new THREE.Group(); hips.add(torso);
  mesh(new THREE.CylinderGeometry(0.42, 0.22, 1.05, seg(16, 10)), shadow, torso, [0, 0.5, 0], [0, 0, 0], [1, 1, 0.6]);
  mesh(new THREE.CylinderGeometry(0.47, 0.27, 1.12, seg(16, 10)), aura, torso, [0, 0.5, 0], [0, 0, 0], [1, 1, 0.66], false);
  // elegant long coat: fitted lathe body, satin lapels, and the tailcoat's long pointed triangle tail at the back
  mesh(new THREE.LatheGeometry(V2([[0.235, -0.06], [0.25, 0.1], [0.3, 0.4], [0.39, 0.75], [0.45, 0.95], [0.4, 1.04], [0.2, 1.1], [0.14, 1.12]]), seg(26, 14)), coat, torso, [0, 0, 0], [0, 0, 0], [1, 1, 0.64]);
  for (const s of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(s * 0.26, 0.48); sh.lineTo(s * 0.2, 0.6); sh.lineTo(s * 0.1, 0.62); sh.lineTo(s * 0.05, 0.25); sh.lineTo(0, 0);
    mesh(warp(new THREE.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: false }), (v) => { v.z -= Math.abs(v.x) * 0.5; }), satin, torso, [s * 0.02, 0.48, 0.27], [-0.12, 0, 0], null, false); }
  for (let i = 0; i < 3; i++) mesh(new THREE.SphereGeometry(0.025, 8, 6), silver, torso, [0, 0.12 + i * 0.13, 0.17 + i * 0.016], [0, 0, 0], null, false); // buttons
  const peplum = new THREE.LatheGeometry(V2([[0.25, 0.0], [0.29, -0.15], [0.33, -0.32]]), seg(22, 12), 0.75, Math.PI * 2 - 1.5);
  mesh(peplum, phys(0x07030c, { roughness: 0.55, sheen: 1, sheenColor: new THREE.Color(0x5a2a9a), emissive: 0x08000f, emissiveIntensity: 1, side: THREE.DoubleSide }), hips, [0, -0.05, 0], [0, 0, 0], [1, 1, 0.66]);
  const tailG = new THREE.Group(); tailG.position.set(0, -0.08, -0.17); hips.add(tailG);
  { const sh = new THREE.Shape(); sh.moveTo(-0.27, 0); sh.lineTo(0.27, 0); sh.bezierCurveTo(0.22, -0.45, 0.1, -0.95, 0, -1.22); sh.bezierCurveTo(-0.1, -0.95, -0.22, -0.45, -0.27, 0);
    const tg = warp(new THREE.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: !LOW, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 1, curveSegments: seg(14, 6) }), (v) => { v.z -= Math.abs(v.x) * 0.35 - v.y * 0.12; });
    mesh(tg, coat, tailG, [0, 0, 0], [0, Math.PI, 0]);
    mesh(tube([[-0.27, 0, 0.01], [-0.14, -0.6, 0.08], [0, -1.22, 0.16], [0.14, -0.6, 0.08], [0.27, 0, 0.01]], 0.01, 30, false, 4), new THREE.MeshStandardMaterial({ color: 0x9a4dff, emissive: 0x7a2dff, emissiveIntensity: 1.6 }), tailG, [0, 0, 0], [0, 0, 0], null, false); } // neon piping
  const head = new THREE.Group(); head.position.set(0, 1.2, 0); torso.add(head);
  mesh(new THREE.SphereGeometry(0.27, seg(20, 12), seg(16, 10)), shadow, head, [0, 0, 0], [0, 0, 0], [0.9, 1.1, 0.9]);
  mesh(new THREE.SphereGeometry(0.31, 14, 10), aura, head, [0, 0, 0], [0, 0, 0], null, false);
  // red eyes: slanted, glowing
  const eyeM = new THREE.MeshStandardMaterial({ color: 0xff0010, emissive: 0xff0008, emissiveIntensity: 2.2 });
  for (const s of [-1, 1]) mesh(new THREE.SphereGeometry(0.04, 12, 8), eyeM, head, [s * 0.095, 0.1, 0.2], [0, s * 0.3, s * -0.35], [1.4, 0.5, 0.5], false);
  // fedora (brim curls up at the sides) with a long neon feather in the band
  const hat = new THREE.Group(); hat.position.set(0, 0.2, 0); hat.rotation.set(-0.08, 0, 0.05); head.add(hat);
  mesh(warp(new THREE.CylinderGeometry(0.5, 0.5, 0.03, seg(32, 16), 1), (v) => { v.y += Math.pow(Math.abs(v.x) / 0.5, 3) * 0.07 - Math.max(0, v.z) / 0.5 * 0.03; }), shadow, hat);
  mesh(warp(new THREE.CylinderGeometry(0.22, 0.27, 0.3, seg(20, 12), 2), (v) => { if (v.y > 0.1) v.y -= Math.max(0, 0.06 - Math.abs(v.x) * 0.25); }), shadow, hat, [0, 0.16, 0]);
  mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.05, seg(20, 12)), std(0x14001f, { emissive: 0x2a0050, emissiveIntensity: 0.6 }), hat, [0, 0.05, 0]);
  const feather = makeNeonFeather(1.0); feather.position.set(0.23, 0.06, -0.05); feather.rotation.set(-0.25, 0.4, -0.35); hat.add(feather);
  // long razor-sharp teeth in a jagged glowing grin
  const grin = new THREE.Group(); grin.position.set(0, -0.1, 0.22); head.add(grin);
  const N = 13;
  for (let i = 0; i < N; i++) {
    const u = (i / (N - 1)) * 2 - 1, x = u * 0.17, y = u * u * 0.06, L = 0.1 + (1 - Math.abs(u)) * 0.05 + ((i * 7) % 3) * 0.01;
    mesh(new THREE.ConeGeometry(0.014, L, 4), teeth, grin, [x, y + 0.035, 0.03 - Math.abs(u) * 0.06], [Math.PI, 0, 0], null, false);
    mesh(new THREE.ConeGeometry(0.013, L * 0.85, 4), teeth, grin, [x + 0.012, y - 0.035, 0.03 - Math.abs(u) * 0.06], [0, 0, 0], null, false);
  }
  // arms: coat sleeves over shadow, clawed hands; giant fountain pen (right) and the LYRICS book shield (left)
  const arms = [];
  for (const s of [-1, 1]) {
    const up = limb(torso, 0.65, 0.1, 0.08, coat, [s * 0.45, 0.95, 0], seg(12, 8)); up.pivot.rotation.z = s * 0.2;
    const low = limb(up.pivot, 0.65, 0.08, 0.06, coat, [0, -0.65, 0], seg(12, 8));
    mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.06, 10), satin, low.pivot, [0, -0.62, 0], [0, 0, 0], null, false);
    for (let f = -1; f <= 1; f++) mesh(new THREE.ConeGeometry(0.02, 0.22, 4), shadow, low.pivot, [f * 0.03, -0.75, 0], [Math.PI, 0, 0]);
    arms.push({ up, low, s });
  }
  const pen = makeFountainPen(1.35); pen.position.set(0, -0.74, 0.1); pen.rotation.x = -0.45; arms[1].low.pivot.add(pen);
  const book = makeLyricsBook(); book.position.set(-0.1, -0.4, 0.12); book.rotation.set(0, -Math.PI / 2 + 0.25, 0); arms[0].low.pivot.add(book);
  const legs = [];
  for (const s of [-1, 1]) {
    const up = limb(hips, 0.7, 0.11, 0.08, shadow, [s * 0.16, -0.05, 0], seg(10, 6));
    const low = limb(up.pivot, 0.65, 0.08, 0.05, shadow, [0, -0.7, 0], seg(10, 6));
    low.pivot.add(makeGothicBoot(bootM, silver));
    legs.push({ up, low, s });
  }
  const rig = { root, body, hips, torso, head, arms, legs, feather: pen, pen, book, hatFeather: feather, teeth, shadow, aura, tail: tailG };
  rig.animate = (t, dt, st) => {
    animateHumanoid(rig, t, dt, st);
    rig.body.position.y = 0.15 + Math.sin(t * 1.7) * 0.12; // floats
    teeth.emissiveIntensity = st.mode === 'stunned' ? 0.6 + Math.random() * 0.4 : 3 + Math.sin(t * 9) * 0.5;
    eyeM.emissiveIntensity = st.mode === 'stunned' ? 0.8 : 2.2 + Math.sin(t * 4) * 0.4;
    if (st.mode === 'stunned') { rig.torso.rotation.x = 0.6; rig.head.rotation.z = Math.sin(t * 5) * 0.3; }
    else rig.head.rotation.z = 0;
    if (st.mode === 'feather') rig.arms[1].up.pivot.rotation.x = -2.6 + Math.sin(t * 20) * 0.1; // pen raised: ink fan
    if (st.mode === 'throw') rig.arms[0].up.pivot.rotation.x = -1.6 + Math.sin(t * 12) * 0.6;
    if (!(dt > 0)) return; dt = Math.min(dt, 0.05);
    const m = motion(rig, dt), sp = Math.min((st.speed || 0) / 7, 1.4);
    tailG.rotation.x = spr(rig, 'tx', 0.25 * sp + Math.sin(t * 1.7 + 0.8) * 0.06, dt, 14, 3);
    tailG.rotation.z = spr(rig, 'tz', -m.yr * 0.08 + Math.sin(t * 1.3) * 0.05, dt, 14, 3);
    feather.rotation.x = -0.25 + spr(rig, 'fx', 0.15 * sp, dt, 20, 3) + Math.sin(t * 2.1) * 0.04;
  };
  root.scale.setScalar(1.35);
  return rig;
}

// The boss "fan" projectile (boss.js spawnFan) — now an ink slash flung from the pen (canon 1.0: he doesn't wield a feather).
// Same footprint as the old feather (long axis +y ~1.05 m) so telegraphs and hitboxes are unchanged.
export function makeInkBlade(scale = 1) {
  const g = new THREE.Group();
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(0.16, 0.25, 0.14, 0.7, 0.02, 1.05); sh.bezierCurveTo(0.06, 0.65, 0.04, 0.3, -0.06, 0.08); sh.lineTo(0, 0);
  const ink = new THREE.MeshStandardMaterial({ color: 0x14002a, emissive: 0x8a2dff, emissiveIntensity: 1.6, roughness: 0.2, side: THREE.DoubleSide });
  g.add(new THREE.Mesh(new THREE.ShapeGeometry(sh, 10), ink));
  const glow = new THREE.Mesh(new THREE.ShapeGeometry(sh, 10), new THREE.MeshBasicMaterial({ color: 0xff3fd0, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.set(1.35, 1.05, 1); glow.position.z = -0.005; g.add(glow);
  for (let i = 0; i < 4; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.03 + i * 0.008, 6, 4), ink); d.position.set(-0.04 + i * 0.03, 0.15 + i * 0.22, 0.01); g.add(d); } // ink droplets
  g.scale.setScalar(scale); return g;
}
export const makePeacockFeather = makeInkBlade; // old name used by boss.js

// ---------- Maine Coon cat sidekick ----------
export function makeCat() {
  const root = new THREE.Group(); const body = new THREE.Group(); root.add(body);
  const big = new THREE.Group(); big.scale.setScalar(1.22); body.add(big); // Maine Coon: a big cat (root scale stays with main.js cat cheats)
  const fur = phys(0x0b0b0d, { roughness: 0.95, sheen: 1, sheenColor: new THREE.Color(0x4a4a5a), sheenRoughness: 0.5, normalMap: furN(), normalScale: new THREE.Vector2(0.8, 0.8) });
  const hoodie = phys(0x111115, { roughness: 0.9, sheen: 0.7, sheenColor: new THREE.Color(0x3a3a44), normalMap: fleeceN(), normalScale: new THREE.Vector2(0.5, 0.5) });
  const torso = new THREE.Group(); torso.position.y = 0.35; big.add(torso);
  // fluffy body: core ellipsoid + fur clumps merged into one mesh (one draw call)
  const R = rng(4), clumps = [[new THREE.SphereGeometry(0.22, seg(18, 10), seg(14, 8)), [0, 0, 0], [0, 0, 0], [0.95, 0.9, 1.5]]];
  for (let i = 0; i < seg(40, 12); i++) { const a = R() * Math.PI * 2, z = (R() - 0.5) * 0.6, y = -0.04 - R() * 0.12; clumps.push([new THREE.SphereGeometry(0.06 + R() * 0.03, 7, 5), [Math.cos(a) * 0.18, y, z], [(R() - 0.5) * 0.5, a, (R() - 0.5) * 0.5], [1, 1.7, 1]]); }
  for (let i = 0; i < seg(18, 6); i++) clumps.push([new THREE.SphereGeometry(0.07 + R() * 0.03, 6, 5), [(R() - 0.5) * 0.3, 0.06 + R() * 0.08, (R() - 0.5) * 0.5], [0, 0, 0], [1, 0.7, 1.2]]);
  mesh(merged(clumps), fur, torso);
  const head = new THREE.Group(); head.position.set(0, 0.18, 0.32); torso.add(head);
  const hParts = [[new THREE.SphereGeometry(0.15, seg(18, 10), seg(14, 8)), [0, 0, 0], [0, 0, 0], [1.1, 0.95, 1]], [new THREE.SphereGeometry(0.075, 10, 8), [0, -0.045, 0.11], [0, 0, 0], [1.25, 0.8, 0.9]]];
  for (let i = 0; i < seg(16, 8); i++) { const a = (i / seg(16, 8)) * Math.PI * 2; hParts.push([new THREE.SphereGeometry(0.06, 7, 5), [Math.cos(a) * 0.15, -0.09 + Math.sin(a) * 0.06, -0.03], [0, 0, a], [1.5, 0.9, 0.9]]); } // big lion ruff
  mesh(merged(hParts), fur, head);
  mesh(new THREE.SphereGeometry(0.018, 6, 5), std(0x2a1018), head, [0, -0.012, 0.18], [0, 0, 0], null, false); // nose
  if (!LOW) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.16, 3), std(0xd8d8e0), head, [s * 0.1, -0.05 - k * 0.012, 0.14], [0, 0, Math.PI / 2 + s * (k - 1) * 0.15], null, false); // whiskers
  // beautiful purple eyes, above the aviators perched low on his muzzle
  const eyeM = new THREE.MeshStandardMaterial({ color: 0xb05aff, emissive: 0x8a2dff, emissiveIntensity: 1.6, roughness: 0.1 }), pupil = std(0x000000);
  for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.028, 12, 8), eyeM, head, [s * 0.06, 0.04, 0.128], [0, 0, s * -0.2], [1.2, 0.8, 0.6], false); mesh(new THREE.BoxGeometry(0.008, 0.03, 0.006), pupil, head, [s * 0.06, 0.04, 0.145], [0, 0, 0], null, false); }
  // black hoodie on his head (ear holes; ears with long lynx tufts poke through)
  mesh(new THREE.SphereGeometry(0.178, seg(20, 12), seg(14, 8), Math.PI * 0.62, Math.PI * 1.76, 0, Math.PI * 0.6), new THREE.MeshStandardMaterial({ color: 0x111115, roughness: 0.9, side: THREE.DoubleSide }), head, [0, 0.025, -0.02]);
  mesh(new THREE.TorusGeometry(0.15, 0.02, 6, seg(20, 12), Math.PI * 1.3), hoodie, head, [0, 0.04, 0.09], [0.25, 0, -Math.PI * 0.15 + Math.PI], [1.05, 1, 1]);
  mesh(new THREE.TorusGeometry(0.14, 0.03, 6, seg(20, 12)), hoodie, head, [0, -0.11, -0.04], [Math.PI / 2 + 0.3, 0, 0], null, false); // hoodie neck
  for (const s of [-1, 1]) {
    mesh(new THREE.ConeGeometry(0.055, 0.15, 4), fur, head, [s * 0.085, 0.17, 0], [0, 0, s * -0.25]);
    mesh(new THREE.ConeGeometry(0.035, 0.09, 4), std(0x2a2a32, { roughness: 1 }), head, [s * 0.085, 0.165, 0.018], [0, 0, s * -0.25], null, false); // inner ear fur
    mesh(new THREE.ConeGeometry(0.012, 0.1, 3), fur, head, [s * 0.105, 0.28, 0], [0, 0, s * -0.3], null, false); // lynx tufts
  }
  const shades = makeAviators(head, 1.45); shades.position.set(0, -0.01, 0.15); shades.rotation.x = -0.08;
  // legs with fluffy paws
  const legs = [];
  for (const [x, z] of [[-0.1, 0.18], [0.1, 0.18], [-0.1, -0.18], [0.1, -0.18]]) {
    const p = new THREE.Group(); p.position.set(x, -0.08, z); torso.add(p);
    mesh(new THREE.CylinderGeometry(0.05, 0.042, 0.26, seg(10, 6)), fur, p, [0, -0.13, 0]);
    mesh(new THREE.SphereGeometry(0.055, 10, 8), fur, p, [0, -0.26, 0.012], [0, 0, 0], [1, 0.8, 1.2]);
    legs.push(p);
  }
  // huge bushy tail: chained segments, each a fluffy clump
  const tail = new THREE.Group(); tail.position.set(0, 0.05, -0.3); torso.add(tail);
  const segs = []; let parent = tail;
  for (let i = 0; i < 7; i++) {
    const s = new THREE.Group(); s.position.set(0, i ? 0.1 : 0, i ? -0.04 : 0); parent.add(s);
    const r = 0.095 - i * 0.004, cl = [[new THREE.SphereGeometry(r, seg(12, 8), seg(8, 6)), [0, 0.05, 0], [0, 0, 0], [1, 1.25, 1]]];
    if (!LOW) for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2 + i; cl.push([new THREE.ConeGeometry(r * 0.5, r * 1.1, 4), [Math.cos(a) * r * 0.8, 0.05, Math.sin(a) * r * 0.8], [Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2]]); }
    mesh(merged(cl), fur, s);
    segs.push(s); parent = s;
  }
  root.scale.setScalar(1.15);
  const rig = { root, body, head, legs, tail: segs, glasses: shades };
  rig.animate = (t, dt, st) => {
    const sp = Math.min(st.speed / 6, 1.3);
    rig.phase = (rig.phase || 0) + dt * (3 + sp * 12) * (sp > 0.05 ? 1 : 0);
    legs.forEach((l, i) => { l.rotation.x = Math.sin(rig.phase + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.7 * sp; });
    body.position.y = Math.abs(Math.sin(rig.phase)) * 0.04 * sp;
    const lag = dt > 0 ? spr(rig, 'tl', sp * 0.35, Math.min(dt, 0.05), 12, 3) : 0;
    segs.forEach((s, i) => { s.rotation.x = -0.35 + lag * 0.4 + Math.sin(t * 3 + i * 0.6) * 0.08; s.rotation.z = Math.sin(t * 2.2 + i * 0.5) * 0.12; });
    head.rotation.y = st.look || 0;
  };
  return rig;
}

// ---------- GLB swap-in (unused in Broken Hearts: procedural only; kept for Road To Her style experiments) ----------
const loader = new GLTFLoader();
export function tryGLB(rig, url, height, onReady) {
  fetch(url, { method: 'HEAD' }).then(r => {
    if (!r.ok) return;
    loader.load(url, gltf => {
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      const s = height / Math.max(size.y, 0.001);
      model.scale.setScalar(s);
      box.setFromObject(model);
      model.position.y -= box.min.y;
      const c = box.getCenter(new THREE.Vector3()); model.position.x -= c.x; model.position.z -= c.z;
      model.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      rig.body.visible = false;
      rig.glb = model;
      rig.root.add(model);
      if (gltf.animations && gltf.animations.length) {
        rig.mixer = new THREE.AnimationMixer(model);
        rig.clips = gltf.animations;
        rig.mixer.clipAction(gltf.animations[0]).play();
      }
      const base = rig.animate;
      rig.animate = (t, dt, st) => {
        base(t, dt, st);
        if (rig.mixer) rig.mixer.update(dt * (0.5 + Math.min(st.speed / 6, 1)));
        else model.position.y = Math.abs(Math.sin((rig.phase || 0))) * 0.05;
      };
      onReady && onReady(model);
    }, undefined, () => {});
  }).catch(() => {});
}
