// Level 0 scenery (TRAINING_AUDIT A, CREATIVE_DIRECTION 11.3), added 2026-12-05 by Hark:
// - named flowers: morning glories, passion flowers, peonies, jasmine and rose varieties (one atlas, one mesh, one draw call)
// - a distant mountain ring on the horizon (backdrop drawn at the far plane like the sky, so it shows on every preset)
// - the dirt road that arrives at the house and the trails to the pool, the koi pond and the hills
import { G, fbm2, Tex, pbr, glowMat, addSceneryCaster, thinLow } from './gfx.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

// ---------- road + trails (polylines in world x,z; drawn into the terrain vertex colours by meadow.js) ----------
export const ROAD = [[150, -8], [110, -6], [75, -2], [48, 3], [28, 4.5], [12, 3.6], [2.5, 2.4], [0, 0.6]];
export const TRAILS = [
  [[1.6, -13.8], [7, -13.4], [11.5, -14.2], [13.5, -16.2]],                    // porch steps -> patio + pool
  [[-1.6, -13.8], [-8, -13.2], [-14, -13.4], [-19.5, -14.6]],                   // porch steps -> koi pond + willow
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
    { cell: 4, count: 26, size: 0.62, at: () => ({ x: (Math.random() < 0.5 ? -6.5 : 6.5) + rnd(-2.8, 2.8), z: -14.0 + rnd(-0.45, 0.45), y: 0.3 }) },
    { cell: 5, count: 22, size: 0.62, at: () => ({ x: (Math.random() < 0.5 ? -6.5 : 6.5) + rnd(-2.8, 2.8), z: -14.0 + rnd(-0.45, 0.45), y: 0.3 }) },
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
    { cell: 2, count: 10, size: 0.6, at: () => { const t = Math.random(); return { x: -3 - t * 15 + rnd(-0.4, 0.4), z: -13.2 + (Math.random() < 0.5 ? -1.3 : 1.3) }; } },
    { cell: 5, count: 8, size: 0.6, at: () => { const t = Math.random(); return { x: 3 + t * 8, z: -13.4 + (Math.random() < 0.5 ? -1.3 : 1.3) }; } },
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

// =====================================================================================================================
// Autumn forest pass (owner 2026-12-05 4:26 PM PT, reference board docs/reference/training/): dense red/orange/gold
// stylised forest, leaf carpet, winding cobblestone path with lanterns, falling leaves, light shafts, dark pines for depth,
// and a hollow "door tree" off the west trail (decor only, no story; owner to decide if it ever opens).
// =====================================================================================================================

// dark conifer: trunk + stacked cones, 2 sub-meshes, instanced like the broadleaf templates.
// Map art pass 2026-12-05 (Hark): each tier's lower rim is star-shaped and drooping (branch tips, not a smooth cone), more
// sides, baked vertex AO (dark under each tier, lighter tips) and the leaf-bed texture; plus a cheap LOD past 45/70 m.
export function pineTemplate(key, o = {}) {
  const s = G.scene; const h = o.h || 13; const lite = G.preset === 'LOW';
  const barkM = pbr('barkMat', { tex: Tex.bark(s), uv: 1, bump: Tex.normalNoise(s, 'tNrmB', 60), bumpLevel: 1, rough: 0.95 });
  const needleM = pbr('pineMat' + key, { color: o.leaf || '#34452f', tex: Tex.leafClump(s), uv: 3, rough: 0.95, unique: true });
  const strip = m => { for (const k of m.getVerticesDataKinds()) if (![B.VertexBuffer.PositionKind, B.VertexBuffer.NormalKind, B.VertexBuffer.UVKind, B.VertexBuffer.ColorKind].includes(k)) m.removeVerticesData(k); };
  const build = (lod) => {
    const trunk = B.MeshBuilder.CreateCylinder('ptrunk', { height: h * 0.5, diameterTop: 0.3, diameterBottom: 0.8, tessellation: lod ? 6 : 8 }, s); trunk.position.y = h * 0.25; trunk.bakeCurrentTransformIntoVertices();
    trunk.setVerticesData(B.VertexBuffer.ColorKind, new Float32Array(trunk.getTotalVertices() * 4).fill(0.8)); trunk.material = barkM;
    const cones = []; const tess = lod ? 8 : (lite ? 12 : 16), tips = Math.round(tess / 2);
    for (let i = 0; i < 4; i++) { const ch = h * 0.36; const c = B.MeshBuilder.CreateCylinder('pcone', { height: ch, diameterTop: 0, diameterBottom: (o.r || 4.2) * (1 - i * 0.2), tessellation: tess, subdivisions: lod ? 1 : 2 }, s);
      const p = c.getVerticesData('position'); const cc = new Float32Array(p.length / 3 * 4);
      for (let j = 0, v = 0; j < p.length; j += 3, v++) { const ang = Math.atan2(p[j + 2], p[j]); const rim = p[j + 1] < -ch / 2 + 0.01; const n = fbm2(p[j] + i * 4, p[j + 2] + p[j + 1], 31, 2);
        let k = 0.88 + n * 0.24; if (rim) { const tip = 0.5 + 0.5 * Math.cos(ang * tips + i); k *= 0.84 + tip * 0.26; p[j + 1] -= tip * ch * 0.08; }
        p[j] *= k; p[j + 2] *= k; const t = (p[j + 1] + ch / 2) / ch; const ao = rim ? 0.62 : 0.62 + 0.38 * Math.min(1, t * 1.4);
        cc.set([ao * 0.97, ao, ao * 0.97, 1], v * 4); }
      c.setVerticesData('position', p); c.createNormals(true); c.setVerticesData(B.VertexBuffer.ColorKind, cc);
      c.position.y = h * 0.3 + i * h * 0.18; c.bakeCurrentTransformIntoVertices(); cones.push(c); }
    cones.forEach(strip); strip(trunk);
    const canopy = B.Mesh.MergeMeshes(cones, true, true); canopy.material = needleM;
    const tree = B.Mesh.MergeMeshes([trunk, canopy], true, true, undefined, false, true); tree.isVisible = false; tree.isPickable = false; return tree; };
  const tree = build(false); tree.name = 'pine_' + key; tree.metadata = Object.assign(tree.metadata || {}, { instancedTemplate: true });
  const far = build(true); far.name = 'pine_' + key + '_lod1'; far.metadata = { instancedTemplate: true };
  tree.addLODLevel(lite ? 45 : 70, far); tree.addLODLevel(lite ? 90 : 150, null); addSceneryCaster(tree); tree.onDisposeObservable.addOnce(() => { if (!far.isDisposed()) far.dispose(); });
  return tree;
}

// leaf carpet: maple-leaf quads on the ground in 4 autumn colours, one mesh / one draw call.
// Graphics pass 2 (2026-12-14, owner: "fallen leaves look like flat red stickers"): muted, browner atlas colours with a soft darker rim
// and an alpha-faded edge (alpha-tested at 0.35 so the edge is irregular); per-leaf vertex tint (darker / duller / a little greener
// at random, so neighbours never match), sizes 0.12-0.5 m with most small, a slight curl (two corners lifted a few cm), and the
// diffuse pulled down / emissive cut so they sit IN the ground colour instead of on top of it. Same triangles (2 a leaf).
let leafAtlas = null;
function leafTex(scene) {
  if (leafAtlas && !leafAtlas._rthDead && leafAtlas.getScene() === scene) return leafAtlas;
  const t = new B.DynamicTexture('tLeafAtlas', { width: 256, height: 256 }, scene, true); const c = t.getContext(); c.clearRect(0, 0, 256, 256);
  ['#9c3a22', '#b0602a', '#b08a3a', '#6e2a26'].forEach((col, i) => { const ox = (i % 2) * 128 + 64, oy = Math.floor(i / 2) * 128 + 64; c.save(); c.translate(ox, oy); c.rotate(i * 0.9);
    const shape = (sc) => { c.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * Math.PI * 2; const r = sc * 44 * (0.55 + 0.45 * Math.abs(Math.cos(a * 2.5))) * (a > 1.2 && a < 1.95 ? 0.7 : 1); c.lineTo(Math.cos(a - Math.PI / 2) * r, Math.sin(a - Math.PI / 2) * r); } };
    c.globalAlpha = 0.38; c.fillStyle = '#5a3424'; shape(1.03); c.fill();                       // soft dark rim (reads as a curled, shadowed edge)
    c.globalAlpha = 1; const g = c.createRadialGradient(0, -6, 4, 0, 0, 46); g.addColorStop(0, col); g.addColorStop(1, col + 'b0'); c.fillStyle = g; shape(0.94); c.fill();
    c.strokeStyle = 'rgba(50,24,14,0.3)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, 40); c.lineTo(0, -36); for (const a of [-0.9, 0.9]) { c.moveTo(0, 6); c.lineTo(Math.sin(a) * 28, -18); } c.stroke(); c.restore(); });
  t.update(true); t.hasAlpha = true; t.onDisposeObservable.addOnce(() => { t._rthDead = true; }); leafAtlas = t; return t;
}
export function buildLeafCarpet(w, H, areaFn, count) {
  count = Math.round(count * thinLow(0.55));   // README 172: thinner on phones at LOW
  const s = G.scene; const P = [], N = [], U = [], C = [], I = []; let k = 0;
  for (let n = 0, tries = 0; n < count && tries < count * 3; tries++) { const p = areaFn(); if (!p) continue;
    const cell = Math.floor(Math.random() * 4), u0 = (cell % 2) * 0.5, v0 = 0.5 - Math.floor(cell / 2) * 0.5; const sz = 0.12 + Math.pow(Math.random(), 1.8) * 0.38, r = Math.random() * 6.28; const cs = Math.cos(r) * sz, sn = Math.sin(r) * sz;
    const y = H(p.x, p.z) + 0.03 + Math.random() * 0.02; const curl = Math.random() * 0.045, cc = Math.floor(Math.random() * 4);
    const v = 0.78 + Math.random() * 0.24, dull = Math.random() * 0.25; const tint = [v * (1 - dull * 0.3), v * (1 - dull * 0.05), v * (1 - dull * 0.4 + dull * 0.2)];
    [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]].forEach(([qx, qz, uu, vv], q) => { P.push(p.x + qx * cs - qz * sn, y + (q === cc || q === (cc + 2) % 4 ? curl : 0), p.z + qx * sn + qz * cs); N.push(0, 1, 0); U.push(u0 + uu * 0.5, v0 + vv * 0.5); C.push(tint[0], tint[1], tint[2], 1); });
    I.push(k, k + 2, k + 1, k, k + 3, k + 2); k += 4; n++; }
  if (!k) return null;
  const m = new B.Mesh('leafCarpet', s); const vd = new B.VertexData(); vd.positions = P; vd.normals = N; vd.uvs = U; vd.colors = C; vd.indices = I; vd.applyToMesh(m, false);
  const mat = new B.StandardMaterial('leafCarpetMat', s); mat.diffuseTexture = leafTex(s); mat.diffuseTexture.hasAlpha = true; mat.alphaCutOff = 0.35; mat.backFaceCulling = false; mat.specularColor = B.Color3.Black();
  mat.emissiveColor = new B.Color3(0.025, 0.014, 0.01); mat.diffuseColor = new B.Color3(0.84, 0.8, 0.77); mat.zOffset = -1;   // pass 2: was emissive .07/.035/.025, diffuse .86/.8/.78 (glowed on top of the grass)
  m.material = mat; m.isPickable = false; m.receiveShadows = true; m.freezeWorldMatrix(); m.metadata = { noCull: true }; w.own(m); return m;
}

// winding cobblestone path: a textured ribbon laid on the terrain along a polyline (skips the bridge span)
export function buildStonePath(w, H, poly, o = {}) {
  const s = G.scene; const hw = o.width || 1.15; const pts = [];
  for (let i = 0; i < poly.length - 1; i++) { const [ax, az] = poly[i], [bx, bz] = poly[i + 1]; const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.7)); for (let j = 0; j < n; j++) pts.push([ax + (bx - ax) * j / n, az + (bz - az) * j / n]); }
  pts.push(poly[poly.length - 1]);
  const runs = []; let cur = [];
  for (const p of pts) { if (o.skip && o.skip(p[0], p[1])) { if (cur.length > 1) runs.push(cur); cur = []; } else cur.push(p); } if (cur.length > 1) runs.push(cur);
  const mat = o.mat || pbr('cobbleMat', { tex: Tex.stone(s), uv: 1, color: o.color || '#9a958f', rough: 0.85, bump: Tex.normalNoise(s, 'tNrmC', 45), bumpLevel: 1.0 });
  const meshes = [];
  for (const run of runs) { const L = [], R = []; let along = 0;
    for (let i = 0; i < run.length; i++) { const p = run[i], q = run[Math.min(i + 1, run.length - 1)], r0 = run[Math.max(i - 1, 0)]; let dx = q[0] - r0[0], dz = q[1] - r0[1]; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const wob = hw * (0.88 + fbm2(p[0] * 0.3, p[1] * 0.3, 17, 2) * 0.3); const nx = -dz * wob, nz = dx * wob;
      const lx = p[0] + nx, lz = p[1] + nz, rx = p[0] - nx, rz = p[1] - nz; const y = Math.max(H(lx, lz), H(rx, rz), H(p[0], p[1])) + 0.045;
      L.push(V3(lx, y, lz)); R.push(V3(rx, y, rz)); if (i) along += Math.hypot(p[0] - run[i - 1][0], p[1] - run[i - 1][1]); }
    const rib = B.MeshBuilder.CreateRibbon('stonePath', { pathArray: [L, R] }, s);
    const uv = rib.getVerticesData(B.VertexBuffer.UVKind); const n = L.length; let acc = 0;
    for (let i = 0; i < n; i++) { if (i) acc += B.Vector3.Distance(L[i], L[i - 1]); uv[i * 2] = acc / 2.2; uv[i * 2 + 1] = 0; uv[(n + i) * 2] = acc / 2.2; uv[(n + i) * 2 + 1] = hw * 2 / 2.2; }
    rib.setVerticesData(B.VertexBuffer.UVKind, uv); rib.material = mat; rib.receiveShadows = true; rib.isPickable = false; rib.freezeWorldMatrix(); w.own(rib); meshes.push(rib); }
  return meshes;
}

// lantern posts along a path (glow only, no point lights: free on phones)
export function buildPathLanterns(w, H, poly, every = 11, o = {}) {
  const s = G.scene; const post = pbr('lanternPost', { color: '#1f1714', rough: 0.6, metal: 0.3 });
  const gi = G.P.lite ? 1.05 : 2.6; const warm = glowMat('pathLanternWarm', '#ffb45a', gi), purple = glowMat('pathLanternPurple', '#c04dff', G.P.lite ? 1.2 : 2.6); // LOW has no glow layer: x2.6 clamped the orange to white boxes (map art pass 2026-12-05)
  let acc = every * 0.5, side = 1, idx = 0; const out = [];
  for (let i = 0; i < poly.length - 1; i++) { const [ax, az] = poly[i], [bx, bz] = poly[i + 1]; const L = Math.hypot(bx - ax, bz - az); const dx = (bx - ax) / L, dz = (bz - az) / L;
    for (let d = acc; d < L; d += every) { const cx = ax + dx * d - dz * side * 1.9, cz = az + dz * d + dx * side * 1.9; side = -side; acc = 0;
      if (o.skip && o.skip(cx, cz)) continue; const y = H(cx, cz); idx++;
      const n = new B.TransformNode('pathLantern', s); n.parent = w.root; n.position.set(cx, y, cz);
      const p = B.MeshBuilder.CreateCylinder('lpPole', { height: 1.9, diameter: 0.08, tessellation: 6 }, s); p.position.y = 0.95; p.parent = n; p.material = post;
      const arm = B.MeshBuilder.CreateBox('lpArm', { width: 0.45, height: 0.05, depth: 0.05 }, s); arm.position.set(0.18, 1.85, 0); arm.parent = n; arm.material = post;
      const cage = B.MeshBuilder.CreateBox('lpCage', { width: 0.24, height: 0.32, depth: 0.24 }, s); cage.position.set(0.36, 1.62, 0); cage.parent = n; cage.material = post;
      const g = B.MeshBuilder.CreateBox('lpGlow', { width: 0.18, height: 0.24, depth: 0.25 }, s); g.position.set(0.36, 1.62, 0); g.parent = n; g.material = idx % 4 === 0 ? purple : warm;
      n.rotation.y = Math.random() * 6.28; w.addCircle(cx, cz, 0.12); out.push(n); }
    acc = Math.max(0, acc - L % every); }
  return out;
}

// falling leaves around the player + soft light shafts
export function buildFallingLeaves(w) {
  const s = G.scene; const ps = new B.ParticleSystem('fallingLeaves', Math.floor(220 * (G.P.particles || 1)), s);
  ps.particleTexture = leafTex(s); ps.emitter = V3(0, 8, 0); ps.minEmitBox = V3(-16, 0, -16); ps.maxEmitBox = V3(16, 4, 16);
  ps.color1 = new B.Color4(1, 0.85, 0.8, 1); ps.color2 = new B.Color4(1, 0.7, 0.6, 1); ps.colorDead = new B.Color4(1, 0.6, 0.5, 0);
  ps.minSize = 0.12; ps.maxSize = 0.26; ps.minLifeTime = 5; ps.maxLifeTime = 9; ps.emitRate = 26 * (G.P.particles || 1); ps.blendMode = B.ParticleSystem.BLENDMODE_STANDARD;
  ps.gravity = V3(0, -0.6, 0); ps.direction1 = V3(-0.6, -0.2, -0.3); ps.direction2 = V3(0.6, -0.4, 0.5); ps.minEmitPower = 0.2; ps.maxEmitPower = 0.6; ps.minAngularSpeed = -2; ps.maxAngularSpeed = 2; ps.updateSpeed = 0.016;
  ps.isAnimationSheetEnabled = true; ps.spriteCellWidth = 128; ps.spriteCellHeight = 128; ps.startSpriteCellID = 0; ps.endSpriteCellID = 3; ps.spriteRandomStartCell = true; ps.spriteCellChangeSpeed = 0; ps.start(); const rate = ps.emitRate; let wasIn = false;
  // README 174: leaves fell through the roof into the house (the 'canopy' in the Studio Vault camera): none while he is indoors
  w.updaters.push(() => { const P = G.playerPos; if (!P) return; ps.emitter.set(P.x, P.y + 7, P.z); const inside = !!((w._houseAt && w._houseAt(P)) || (w.indoorAt && w.indoorAt(P)) || (w.cave && w.cave.under && w.cave.under(P.y)));
    if (inside !== wasIn) { wasIn = inside; ps.emitRate = inside ? 0 : rate; if (inside) ps.reset(); } });
  w.root.onDisposeObservable.add(() => ps.dispose(false)); return ps;
}
export function buildLightShafts(w, H, spots) {
  const s = G.scene; const m = new B.StandardMaterial('shaftMat', s); m.diffuseTexture = Tex.ray(s); m.opacityTexture = Tex.ray(s); m.emissiveColor = new B.Color3(1, 0.72, 0.42); m.diffuseColor = B.Color3.Black(); m.disableLighting = true; m.alpha = 0.22; m.alphaMode = B.Engine.ALPHA_ADD; m.backFaceCulling = false; m.disableDepthWrite = true;
  const sun = G.sun.direction.normalizeToNew(); const planes = [];
  for (const [x, z, sc] of spots) { for (const r of [0, Math.PI / 2]) { const p = B.MeshBuilder.CreatePlane('shaft', { width: 3.2 * sc, height: 16 * sc }, s);
    p.position.set(x - sun.x * 6 * sc, H(x, z) + 7 * sc, z - sun.z * 6 * sc); p.rotation.y = Math.atan2(sun.x, sun.z) + r; p.rotation.x = Math.atan2(Math.hypot(sun.x, sun.z), -sun.y) * 0.9; p.rotation.z = 0;
    p.material = m; p.isPickable = false; p.metadata = { noCull: true }; w.own(p); planes.push(p); } }
  return planes;
}

// hollow giant "door tree" with two hanging lanterns (decor; from the owner's reference board)
export function buildDoorTree(w, H, x, z, yaw = 0) {
  const s = G.scene; const n = new B.TransformNode('doorTree', s); n.parent = w.root; const y = H(x, z); n.position.set(x, y - 0.3, z); n.rotation.y = yaw;
  const trunk = B.MeshBuilder.CreateCylinder('dtTrunk', { height: 9, diameterTop: 2.0, diameterBottom: 4.6, tessellation: 16, subdivisions: 6 }, s);
  const p = trunk.getVerticesData('position'); for (let i = 0; i < p.length; i += 3) { const k = 0.8 + fbm2(p[i] * 0.8 + p[i + 1] * 0.2, p[i + 2] * 0.8, 41, 3) * 0.45; p[i] *= k; p[i + 2] *= k; } trunk.setVerticesData('position', p); trunk.createNormals(true);
  trunk.position.y = 4.5; trunk.parent = n; trunk.material = pbr('barkMat', { tex: Tex.bark(s), uv: 1, bump: Tex.normalNoise(s, 'tNrmB', 60), bumpLevel: 1, rough: 0.95 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28 + 0.4; const root = B.MeshBuilder.CreateCylinder('dtRoot', { height: 3.2, diameterTop: 0.2, diameterBottom: 1.1, tessellation: 8 }, s); root.position.set(Math.cos(a) * 2.3, 0.6, Math.sin(a) * 2.3); root.rotation.z = Math.cos(a) * 1.15; root.rotation.x = -Math.sin(a) * 1.15; root.parent = n; root.material = pbr('barkMat', { tex: Tex.bark(s), uv: 1, bump: Tex.normalNoise(s, 'tNrmB', 60), bumpLevel: 1, rough: 0.95 }); }
  const crownMat = pbr('leafMatA'); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; const c = B.MeshBuilder.CreateIcoSphere('dtLeaf', { radius: 3.2 + (i % 3) * 0.6, subdivisions: G.P.treeSub + 1, flat: false }, s); c.position.set(Math.cos(a) * 3, 10 + (i % 2), Math.sin(a) * 3); c.parent = n; c.material = crownMat; }
  const door = B.MeshBuilder.CreatePlane('dtDoor', { width: 1.2, height: 1.9 }, s); door.position.set(0, 1.25, 2.38); door.parent = n; door.material = pbr('dtDoorMat', { tex: Tex.planks(s), color: '#4a3a30', rough: 0.8, backface: false });
  const arch = B.MeshBuilder.CreateTorus('dtArch', { diameter: 1.3, thickness: 0.14, tessellation: 20 }, s); arch.position.set(0, 1.85, 2.42); arch.parent = n; arch.material = pbr('barkMat', { tex: Tex.bark(s), uv: 1, bump: Tex.normalNoise(s, 'tNrmB', 60), bumpLevel: 1, rough: 0.95 });
  const win = B.MeshBuilder.CreateDisc('dtWin', { radius: 0.32, tessellation: 18 }, s); win.position.set(0, 3.6, 2.08); win.parent = n; win.material = glowMat('dtWinGlow', '#ffb45a', G.P.lite ? 1.05 : 2.2);
  for (const sx of [-1, 1]) { const g = B.MeshBuilder.CreateBox('dtLantern', { width: 0.26, height: 0.36, depth: 0.26 }, s); g.position.set(sx * 2.8, 4.6, 2.8); g.parent = n; g.material = glowMat('pathLanternWarm', '#ffb45a', G.P.lite ? 1.05 : 2.6);
    const ch = B.MeshBuilder.CreateBox('dtChain', { width: 0.02, height: 1.6, depth: 0.02 }, s); ch.position.set(sx * 2.8, 5.6, 2.8); ch.parent = n; ch.material = pbr('lanternPost'); }
  w.addCircle(x, z, 2.2); w.cam(trunk); return n;
}

// ---------- far treeline: a ring of silhouette cards in autumn colours behind the real trees ----------
// one dynamic texture, one mesh (1 draw call, ~200 tris), fogged so it melts into the dawn haze (owner 2026-12-05: density via lighting/shading, not cuts)
export function buildTreeline(w, R = 150, cx = 0, cz = 30, o = {}) {
  const s = G.scene; const W = 1024, Hh = 256; const tx = new B.DynamicTexture('tTreeline' + (o.seed || ''), { width: W, height: Hh }, s, true); const c = tx.getContext(); c.clearRect(0, 0, W, Hh);
  let seed = o.seed || 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cols = o.cols || ['#6e2a2a', '#8a3a22', '#7a5a2a', '#4a2a3a', '#2e3330']; // o.cols / o.dark: realm palettes (realms.js, 2026-12-07)
  for (let layer = 0; layer < 2; layer++) for (let x = -30; x < W + 30; x += 14 + rnd() * 22) {
    const h = (layer ? 120 : 160) + rnd() * 80, col = cols[Math.floor(rnd() * cols.length)]; c.fillStyle = layer ? col : (o.dark || '#3a2630');
    if (rnd() < 0.25) { c.beginPath(); c.moveTo(x, Hh); c.lineTo(x + 18, Hh - h - 30); c.lineTo(x + 36, Hh); c.fill(); }
    else { c.beginPath(); c.ellipse(x + 20, Hh - h * 0.62, 26 + rnd() * 18, h * 0.42, 0, 0, Math.PI * 2); c.fill(); c.fillRect(x + 17, Hh - h * 0.3, 6, h * 0.3); }
  }
  c.fillStyle = '#2a1c22'; c.fillRect(0, Hh - 14, W, 14); tx.update(true); tx.hasAlpha = true;
  const m = new B.StandardMaterial('treelineMat', s); m.diffuseTexture = tx; m.diffuseTexture.hasAlpha = true; m.useAlphaFromDiffuseTexture = false; m.backFaceCulling = false;
  m.specularColor = B.Color3.Black(); m.emissiveColor = new B.Color3(0.32, 0.24, 0.3); m.diffuseColor = new B.Color3(0.75, 0.62, 0.66);
  const N = 40, segs = []; const H = w.heightFn ? w.heightFn.bind(w) : () => 0;
  for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; const TH = o.height || 26; const p = B.MeshBuilder.CreatePlane('tl', { width: 2 * Math.PI * R / N * 1.08, height: TH }, s);
    const x = cx + Math.cos(a) * R, z = cz + Math.sin(a) * R; p.position.set(x, H(x, z) + TH * 0.42, z); p.rotation.y = -a - Math.PI / 2; segs.push(p); }
  const ring = B.Mesh.MergeMeshes(segs, true); ring.name = 'treeline'; ring.material = m; ring.isPickable = false; ring.parent = w.root; ring.metadata = { noCull: true }; w.own && w.own(ring); ring.freezeWorldMatrix();
  return ring;
}
