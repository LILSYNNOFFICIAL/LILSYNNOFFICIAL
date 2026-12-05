// Level 0 scenery (TRAINING_AUDIT A, CREATIVE_DIRECTION 11.3), added 2026-12-05 by Hark:
// - named flowers: morning glories, passion flowers, peonies, jasmine and rose varieties (one atlas, one mesh, one draw call)
// - a distant mountain ring on the horizon (backdrop drawn at the far plane like the sky, so it shows on every preset)
// - the dirt road that arrives at the house and the trails to the pool, the koi pond and the hills
import { G, fbm2 } from './gfx.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

// ---------- road + trails (polylines in world x,z; drawn into the terrain vertex colours by meadow.js) ----------
export const ROAD = [[150, -8], [110, -6], [75, -2], [48, 3], [28, 4.5], [12, 3.6], [2.5, 2.4], [0, 0.6]];
export const TRAILS = [
  [[1.5, -18.4], [7, -19.6], [11.5, -20.5]],                                   // porch -> patio + pool
  [[-1.5, -18.4], [-8, -17.6], [-14, -16.4], [-19.5, -15.6]],                   // porch -> koi pond + willow
  [[24, 30], [44, 37], [66, 47], [92, 58], [118, 66]],                          // Echo Rock -> east hills
  [[-19, 22], [-38, 12], [-62, 0], [-90, -10], [-118, -18]],                     // old well -> west hills
];

// ---------- flower atlas: 4 x 2 cells of 128 px ----------
// 0 morning glory · 1 passion flower · 2 peony · 3 jasmine · 4 red rose · 5 pink rose · 6 yellow rose · 7 white rose
function stem(c, s, top, leaves = 2) {
  c.strokeStyle = '#3d6e2a'; c.lineWidth = 4; c.beginPath(); c.moveTo(s / 2, s); c.quadraticCurveTo(s / 2 - 6, s * 0.7, s / 2, top); c.stroke();
  c.fillStyle = '#4c8a33'; for (let i = 0; i < leaves; i++) { const y = s * (0.88 - i * 0.18), d = i % 2 ? 1 : -1; c.beginPath(); c.ellipse(s / 2 + d * 13, y, 13, 5.5, d * 0.5, 0, Math.PI * 2); c.fill(); }
}
function rose(c, s, col, dark) {
  stem(c, s, s * 0.34, 3);
  const cx = s / 2, cy = s * 0.3;
  c.fillStyle = dark; c.beginPath(); c.arc(cx, cy, 24, 0, Math.PI * 2); c.fill();
  for (let r = 0; r < 4; r++) { const rad = 22 - r * 5; c.fillStyle = r % 2 ? dark : col; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + r * 0.6; c.beginPath(); c.ellipse(cx + Math.cos(a) * rad * 0.35, cy + Math.sin(a) * rad * 0.3, rad * 0.62, rad * 0.45, a, 0, Math.PI * 2); c.fill(); } }
  c.strokeStyle = dark; c.lineWidth = 2; c.beginPath(); for (let t = 0; t < 12; t += 0.2) { const r = 1 + t * 0.9; c.lineTo(cx + Math.cos(t) * r, cy + Math.sin(t) * r * 0.8); } c.stroke();
}
const DRAW = [
  (c, s) => { // morning glory: blue-violet funnel with a white star throat, on a twining vine
    c.strokeStyle = '#3d6e2a'; c.lineWidth = 3; c.beginPath(); for (let y = s; y > s * 0.3; y -= 2) c.lineTo(s / 2 + Math.sin(y * 0.15) * 8, y); c.stroke();
    c.fillStyle = '#4c8a33'; c.beginPath(); c.moveTo(s / 2 + 10, s * 0.72); c.bezierCurveTo(s / 2 + 34, s * 0.6, s / 2 + 34, s * 0.86, s / 2 + 10, s * 0.72); c.fill();
    const cx = s / 2, cy = s * 0.32; const g = c.createRadialGradient(cx, cy, 2, cx, cy, 28); g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, '#e7e0ff'); g.addColorStop(0.45, '#7a6cf0'); g.addColorStop(1, '#4b3bc9');
    c.fillStyle = g; c.beginPath(); for (let i = 0; i <= 50; i++) { const a = i / 50 * Math.PI * 2; const r = 26 + Math.cos(a * 5) * 2.5; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 2; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * 24, cy + Math.sin(a) * 24); c.stroke(); }
    c.fillStyle = '#fff6c0'; c.beginPath(); c.arc(cx, cy, 3.5, 0, Math.PI * 2); c.fill(); },
  (c, s) => { // passion flower: white-lavender petals, purple-blue filament crown, green stamens
    stem(c, s, s * 0.34, 2); const cx = s / 2, cy = s * 0.32;
    c.fillStyle = '#f2ecff'; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; c.beginPath(); c.ellipse(cx + Math.cos(a) * 17, cy + Math.sin(a) * 17, 13, 5.5, a, 0, Math.PI * 2); c.fill(); }
    for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; c.strokeStyle = i % 2 ? '#5a2ca0' : '#8f7bff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(cx + Math.cos(a) * 5, cy + Math.sin(a) * 5); c.lineTo(cx + Math.cos(a) * 22, cy + Math.sin(a) * 22); c.stroke(); }
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(cx, cy, 9, 0, Math.PI * 2); c.fill(); c.fillStyle = '#7a1f5c'; c.beginPath(); c.arc(cx, cy, 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#9ccc3c'; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; c.beginPath(); c.ellipse(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, 4, 2, a, 0, Math.PI * 2); c.fill(); } },
  (c, s) => { // peony: big ruffled pink ball
    stem(c, s, s * 0.4, 4); const cx = s / 2, cy = s * 0.33;
    for (let r = 0; r < 5; r++) { const rad = 30 - r * 5.5; c.fillStyle = ['#f7a6c4', '#f48fb6', '#fbb9d1', '#f07aa8', '#ffd0e0'][r];
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + r * 0.35; c.beginPath(); c.ellipse(cx + Math.cos(a) * rad * 0.45, cy + Math.sin(a) * rad * 0.4, rad * 0.55, rad * 0.4, a, 0, Math.PI * 2); c.fill(); } }
    c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(cx, cy, 2.5, 0, Math.PI * 2); c.fill(); },
  (c, s) => { // jasmine: a sprig of small white stars
    c.strokeStyle = '#3d6e2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(s / 2, s); c.lineTo(s / 2, s * 0.45); c.moveTo(s / 2, s * 0.62); c.lineTo(s * 0.25, s * 0.38); c.moveTo(s / 2, s * 0.58); c.lineTo(s * 0.76, s * 0.34); c.stroke();
    c.fillStyle = '#356d26'; for (const [x, y, a] of [[0.38, 0.75, -0.6], [0.62, 0.7, 0.6], [0.32, 0.5, -0.9], [0.7, 0.48, 0.9]]) { c.beginPath(); c.ellipse(s * x, s * y, 10, 4, a, 0, Math.PI * 2); c.fill(); }
    const star = (x, y, r) => { c.fillStyle = '#ffffff'; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 - Math.PI / 2; c.beginPath(); c.ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.26, a, 0, Math.PI * 2); c.fill(); } c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(x, y, r * 0.18, 0, Math.PI * 2); c.fill(); };
    for (const [x, y, r] of [[0.5, 0.36, 14], [0.42, 0.24, 11], [0.6, 0.25, 11], [0.24, 0.33, 12], [0.18, 0.22, 9], [0.77, 0.29, 12], [0.84, 0.18, 9], [0.52, 0.14, 9]]) star(s * x, s * y, r); },
  (c, s) => rose(c, s, '#d4152d', '#8e0a1e'),
  (c, s) => rose(c, s, '#ff8fb3', '#d65a86'),
  (c, s) => rose(c, s, '#ffd447', '#d9a321'),
  (c, s) => rose(c, s, '#fff7ef', '#e6d3c4'),
];
let atlasTex = null;
function speciesAtlas(scene) {
  if (atlasTex && !atlasTex._rthDead && atlasTex.getScene() === scene) return atlasTex;
  const t = new B.DynamicTexture('tSpeciesAtlas', { width: 512, height: 256 }, scene, true); const c = t.getContext(); c.clearRect(0, 0, 512, 256);
  DRAW.forEach((d, i) => { c.save(); c.translate((i % 4) * 128, Math.floor(i / 4) * 128); c.beginPath(); c.rect(0, 0, 128, 128); c.clip(); d(c, 128); c.restore(); });
  t.update(true); t.hasAlpha = true; t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE; t.anisotropicFilteringLevel = 4;
  t.onDisposeObservable.addOnce(() => { t._rthDead = true; }); atlasTex = t; return t;
}

// groups: [{ cell, count, size, at: () => {x, z, y?} | null }]. One merged mesh with the atlas (1 draw call).
function plantSpecies(w, H, groups) {
  const s = G.scene; const q = Math.max(0.4, Math.min(1.4, (G.P.flowers || 900) / 2000));
  const P = [], N = [], U = [], I = []; let k = 0;
  const quad = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]], uvq = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const g of groups) {
    const u0 = (g.cell % 4) * 0.25, v0 = (1 - Math.floor(g.cell / 4)) * 0.5 - 0.5; const want = Math.max(4, Math.round(g.count * q)); let n = 0;
    for (let tries = 0; tries < want * 4 && n < want; tries++) {
      const p = g.at(); if (!p) continue; const sz = g.size * (0.75 + Math.random() * 0.5); const y = p.y != null ? p.y : H(p.x, p.z) - 0.02; const rot = Math.random() * Math.PI;
      for (const r of [rot, rot + Math.PI / 2]) { const cs = Math.cos(r), sn = Math.sin(r); const base = k;
        for (let j = 0; j < 4; j++) { const [qx, qy] = quad[j]; P.push(p.x + qx * sz * cs, y + qy * sz, p.z + qx * sz * sn); N.push(-sn, 0.35, cs); U.push(u0 + uvq[j][0] * 0.25, v0 + 0.5 + uvq[j][1] * 0.5); k++; }
        I.push(base, base + 1, base + 2, base, base + 2, base + 3); }
      n++; }
  }
  if (!k) return null;
  const f = new B.Mesh('speciesFlowers', s); const vd = new B.VertexData(); vd.positions = P; vd.normals = N; vd.uvs = U; vd.indices = I; vd.applyToMesh(f, false);
  const m = new B.StandardMaterial('speciesFlowerMat', s); m.diffuseTexture = speciesAtlas(s); m.diffuseTexture.hasAlpha = true; m.useAlphaFromDiffuseTexture = false; m.backFaceCulling = false;
  m.emissiveColor = new B.Color3(0.28, 0.24, 0.26); m.specularColor = B.Color3.Black(); f.material = m;
  f.isPickable = false; f.metadata = { noCull: true }; f.freezeWorldMatrix(); w.own(f); return f;
}

export function buildFlowerSpecies(w, H, P) {
  const rnd = (a, b) => a + Math.random() * (b - a);
  const disc = (cx, cz, r, avoid) => () => { const a = Math.random() * 6.283, d = Math.sqrt(Math.random()) * r; const x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d; return avoid && avoid(x, z) ? null : { x, z }; };
  const awayFromGirlGarden = (x, z) => Math.hypot(x - P.girlGarden.x, z - P.girlGarden.z) < 3 || Math.abs(x) < 2.2; // keep her garden spot and the front walk clear
  return plantSpecies(w, H, [
    // roses: the two beds against the house front (bed top y 0.33) + a rose garden around the arbor
    { cell: 4, count: 26, size: 0.62, at: () => ({ x: (Math.random() < 0.5 ? -6 : 6) + rnd(-2.8, 2.8), z: -16.4 + rnd(-0.45, 0.45), y: 0.3 }) },
    { cell: 5, count: 22, size: 0.62, at: () => ({ x: (Math.random() < 0.5 ? -6 : 6) + rnd(-2.8, 2.8), z: -16.4 + rnd(-0.45, 0.45), y: 0.3 }) },
    { cell: 6, count: 18, size: 0.6, at: disc(-8, -5.2, 2.6, awayFromGirlGarden) },
    { cell: 7, count: 18, size: 0.6, at: disc(-8, -5.2, 2.6, awayFromGirlGarden) },
    { cell: 4, count: 10, size: 0.6, at: disc(-8, -5.2, 2.6, awayFromGirlGarden) },
    // peonies: clumps inside the fenced garden, east side
    { cell: 2, count: 34, size: 0.7, at: () => { const c = Math.random() < 0.5 ? [8.5, -7] : [9.5, -12]; return disc(c[0], c[1], 2.2, awayFromGirlGarden)(); } },
    // morning glories climbing the front + side picket fences
    { cell: 0, count: 60, size: 0.5, at: () => { const side = Math.random(); if (side < 0.6) { const x = rnd(-12.8, 12.8); if (Math.abs(x) < 2) return null; return { x, z: 0.18, y: rnd(0.05, 0.7) }; } const sx = side < 0.8 ? -13.15 : 13.15; return { x: sx, z: rnd(-16.5, -0.5), y: rnd(0.05, 0.7) }; } },
    // passion flowers on the arbor posts and arch (arbor centre -8, -9.4; posts at x +-1.2, z +-0.5)
    { cell: 1, count: 22, size: 0.42, at: () => { const sx = Math.random() < 0.5 ? -1.25 : 1.25; const y = rnd(0.4, 2.6); return { x: -8 + sx, z: -9.4 + rnd(-0.6, 0.6), y }; } },
    // jasmine: around the patio edge and the porch steps
    { cell: 3, count: 40, size: 0.55, at: () => { const e = Math.random(); if (e < 0.35) return { x: rnd(10.4, 22), z: -15 + rnd(-0.3, 0.3) }; if (e < 0.7) return { x: rnd(10.4, 22), z: -29 + rnd(-0.3, 0.3) }; return { x: 22.4 + rnd(-0.3, 0.3), z: rnd(-28.5, -15.5) }; } },
    // a few wild peonies + roses along the trails toward the pond and pool
    { cell: 2, count: 10, size: 0.6, at: () => { const t = Math.random(); return { x: -2 - t * 16 + rnd(-0.4, 0.4) + (Math.random() < 0.5 ? -1.6 : 1.6) * 0, z: -18 + t * 2.4 + (Math.random() < 0.5 ? -1.5 : 1.5) }; } },
    { cell: 5, count: 8, size: 0.6, at: () => { const t = Math.random(); return { x: 2 + t * 9, z: -19 - t * 1.4 + (Math.random() < 0.5 ? -1.4 : 1.4) }; } },
  ]);
}

// ---------- mountain ring (backdrop at the far plane, hazed toward the horizon colour) ----------
B.Effect.ShadersStore.rthMtnVertexShader = `
precision highp float; attribute vec3 position; attribute vec3 normal; attribute vec4 color; uniform mat4 world; uniform mat4 viewProjection;
varying vec3 vN; varying vec4 vC; varying float vY;
void main(){ vec4 w = world*vec4(position,1.0); vN = normal; vC = color; vY = position.y; gl_Position = viewProjection*w; gl_Position.z = gl_Position.w*0.99985; }`;
B.Effect.ShadersStore.rthMtnFragmentShader = `
precision highp float; varying vec3 vN; varying vec4 vC; varying float vY; uniform vec3 sunDir; uniform vec3 sunCol; uniform vec3 haze; uniform vec3 ambient;
void main(){ vec3 n = normalize(vN); float l = max(dot(n, normalize(-sunDir)), 0.0);
 vec3 col = vC.rgb*(ambient + sunCol*l*0.95);
 float h = clamp(vY/160.0, 0.0, 1.0); float k = vC.a*(1.0 - h*0.35); col = mix(col, haze, clamp(k,0.0,1.0));
 col = mix(haze, col, smoothstep(-6.0, 14.0, vY));
 gl_FragColor = vec4(col, 1.0); }`;

export function buildMountains(w, o = {}) {
  const s = G.scene; const R0 = 780; const SEG = G.preset === 'LOW' ? 160 : 260, ROWS = 7;
  const layers = [ // far blue range with snow, then nearer autumn foothills
    { r: R0, hMin: 70, hMax: 175, f: 2.2, seed: 3, haze: 0.62, snow: 118 },
    { r: R0 * 0.86, hMin: 18, hMax: 72, f: 3.4, seed: 11, haze: 0.42, snow: 9999 },
  ];
  const P = [], C = [], I = []; let base = 0;
  for (const L of layers) {
    for (let i = 0; i <= SEG; i++) {
      const a = i / SEG * Math.PI * 2; const ca = Math.cos(a), sa = Math.sin(a);
      const nx = ca * L.f + 40, nz = sa * L.f + 40;
      const ridge = 1 - Math.abs(fbm2(nx, nz, L.seed, 5) * 2 - 1);
      let top = L.hMin + (L.hMax - L.hMin) * Math.pow(ridge, 1.6) * (0.55 + fbm2(nx * 0.5, nz * 0.5, L.seed + 5, 3) * 0.7);
      // a lower notch toward the south (the portal hill view) so the horizon reads as a valley you live in
      top *= 1 - 0.35 * Math.max(0, Math.cos(a - Math.PI / 2)) ** 6;
      for (let r = 0; r <= ROWS; r++) {
        const t = r / ROWS; const crag = r > 0 && r < ROWS ? (fbm2(nx * 3 + r, nz * 3, L.seed + r, 2) - 0.5) * top * 0.12 : 0;
        const y = -24 + (top + 24) * Math.pow(t, 0.85) + crag; const rad = L.r - (1 - t) * 0 - t * top * 0.9; // slopes lean toward the valley
        P.push(ca * rad, y, sa * rad);
        let c;
        if (y > L.snow + fbm2(nx * 4, nz * 4, 9, 2) * 25) c = [0.95, 0.95, 1.0];
        else if (L.snow < 9999) c = [0.36, 0.38, 0.46];
        else { const m = fbm2(nx * 6 + t, nz * 6, 21, 3); c = m > 0.55 ? [0.62, 0.32, 0.14] : m > 0.42 ? [0.72, 0.5, 0.18] : [0.24, 0.32, 0.18]; } // rust, gold, evergreen
        C.push(c[0], c[1], c[2], L.haze);
      }
    }
    for (let i = 0; i < SEG; i++) for (let r = 0; r < ROWS; r++) { const a = base + i * (ROWS + 1) + r, b = a + ROWS + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    base += (SEG + 1) * (ROWS + 1);
  }
  const m = new B.Mesh('mountains', s); const vd = new B.VertexData(); vd.positions = P; vd.colors = C; vd.indices = I; const nr = []; B.VertexData.ComputeNormals(P, I, nr); vd.normals = nr; vd.applyToMesh(m, false);
  const mat = new B.ShaderMaterial('mtnMat', s, { vertex: 'rthMtn', fragment: 'rthMtn' }, { attributes: ['position', 'normal', 'color'], uniforms: ['world', 'viewProjection', 'sunDir', 'sunCol', 'haze', 'ambient'] });
  mat.backFaceCulling = false; mat.fogEnabled = false;
  const hz = o.haze || [0.9, 0.78, 0.72]; mat.setVector3('haze', V3(...hz)); mat.setVector3('ambient', V3(...(o.ambient || [0.42, 0.4, 0.48])));
  const ob = s.onBeforeRenderObservable.add(() => { mat.setVector3('sunDir', G.sun.direction); mat.setVector3('sunCol', V3(G.sun.diffuse.r, G.sun.diffuse.g, G.sun.diffuse.b)); });
  m.material = mat; m.infiniteDistance = true; m.isPickable = false; m.applyFog = false; m.alwaysSelectAsActiveMesh = true; m.metadata = { noCull: true, dynamic: true };
  m.onDisposeObservable.addOnce(() => s.onBeforeRenderObservable.remove(ob));
  m.position.z = 30; w.own(m); return m;
}
