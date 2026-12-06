// Level 0 house, rebuilt 2026-12-05 by Hark from the owner's three reference images (docs/reference/training/house_*.webp):
// dark-wood two-storey farmhouse (studio upstairs since 2026-12-05 4:53 PM PT), central front gable with tall windows, stone chimney, wraparound porch with railings,
// purple neon star door, warm sconces; inside a double-height great room with a stone fireplace, a loft (bed, telescope)
// over the kitchen, and LIL SYNN's purple neon studio. Footprint 20 x 16 m (was 16 x 11). The front wall, floor height (0.37),
// porch height (0.43), table (-3, 0) and light names stay; the studio moved upstairs (origin 5.5, 3.6, -8.0) and story.js STUDIO follows it.
import { G, Tex, pbr, glowMat } from './gfx.js';
import { makeLantern } from './world.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const STUDIO = { x: 5.5, y: 3.6, z: -8.0 };
export const HOUSE = { W: 20, front: 5.5, back: -10.5, floor: 0.37, loft: 3.97, eave: 6.97, ridge: 3.2, loftEdge: -4.25, porch: 0.43 };

function box(name, w, h, d, mat, x, y, z, parent, o = {}) {
  const b = B.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, G.scene); b.position.set(x, y, z); b.material = mat; b.parent = parent; b.receiveShadows = true;
  if (o.rx) b.rotation.x = o.rx; if (o.ry) b.rotation.y = o.ry; if (o.rz) b.rotation.z = o.rz; return b;
}
// triangular prism in the XY plane (base on y=0 from -w/2..w/2, apex at y=h), extruded along z
function tri(name, w, h, d, mat, parent) {
  const a = [[-w / 2, 0], [w / 2, 0], [0, h]]; const P = [];
  for (const z of [d / 2, -d / 2]) for (const [x, y] of a) P.push(x, y, z);
  const I0 = [0, 1, 2, 5, 4, 3, 0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 2, 3, 0]; const I = I0.concat(I0.slice().reverse()); // both windings: no culling surprises
  const m = new B.Mesh(name, G.scene); const vd = new B.VertexData(); vd.positions = P; vd.indices = I; const n = []; B.VertexData.ComputeNormals(P, I, n); vd.normals = n;
  const U = []; for (let i = 0; i < P.length; i += 3) U.push(P[i] / 2 + 0.5, P[i + 1] / 2 + (P[i + 2] > 0 ? 0 : 0.5)); vd.uvs = U; vd.applyToMesh(m); // UVs so mergeStatic can merge it with boxes of the same material
  m.convertToFlatShadedMesh(); m.material = mat; m.parent = parent; m.receiveShadows = true; return m;
}
function textPlane(name, wpx, hpx, draw, wm, hm, parent, emissive = true) {
  const s = G.scene; const dt = new B.DynamicTexture(name + 'T', { width: wpx, height: hpx }, s, true); const c = dt.getContext(); c.clearRect(0, 0, wpx, hpx); draw(c, wpx, hpx); dt.hasAlpha = true; dt.update();
  const m = new B.StandardMaterial(name + 'M', s); m.diffuseTexture = dt; m.useAlphaFromDiffuseTexture = true; m.specularColor = B.Color3.Black(); m.backFaceCulling = false;
  if (emissive) { m.emissiveTexture = dt; m.disableLighting = true; }
  const p = B.MeshBuilder.CreatePlane(name, { width: wm, height: hm }, s); p.material = m; p.parent = parent; p.isPickable = false; return p;
}
function star(c, cx, cy, R, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r : R; c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } c.closePath(); }
function crown(c, x, y, w, h) { c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y + h * 0.3); c.lineTo(x + w * 0.25, y + h * 0.6); c.lineTo(x + w * 0.5, y); c.lineTo(x + w * 0.75, y + h * 0.6); c.lineTo(x + w, y + h * 0.3); c.lineTo(x + w, y + h); c.closePath(); }

export function buildHouse(w, P) {
  const s = G.scene; const H = new B.TransformNode('house', s); H.parent = w.root; H.position.copyFrom(P.house);
  const hx = P.house.x, hz = P.house.z; const { W, front: F, back: K, floor: FL, loft: LF, eave: EV, ridge: RG } = HOUSE;
  const D = F - K, zc = (F + K) / 2, X = W / 2;
  const wood = pbr('houseWood', { tex: Tex.planks(s), uv: 1, rough: 0.8, bump: Tex.normalNoise(s, 'tNrmH', 50), bumpLevel: 0.4, color: '#6a4e40' });
  const woodDark = pbr('houseWoodDark', { tex: Tex.planks(s), uv: 1, rough: 0.75, color: '#3a2a22' });
  const trim = pbr('houseTrim', { color: '#1f1714', rough: 0.7 });
  const inWood = pbr('houseWoodIn', { tex: Tex.planks(s), uv: 1, rough: 0.7, color: '#8a6450' });
  const floorMat = pbr('floorMat', { tex: Tex.planks(s), uv: 2, rough: 0.5, color: '#7a5240', clear: 0.35 });
  const roofMat = pbr('roofMat', { tex: Tex.planks(s), uv: 3, rough: 0.9, color: '#3a2c2e' });
  const stone = pbr('rockMat', { tex: Tex.stone(s), uv: 2, bump: Tex.normalNoise(s, 'tNrmR', 30), bumpLevel: 1.2, rough: 0.9 });
  const fireStone = pbr('fireStone', { tex: Tex.stone(s), uv: 1.5, rough: 0.9, color: '#b9aaa0' });
  const glassWarm = pbr('glassWarm', { color: '#ffd9a8', rough: 0.05, alpha: 0.42, emissive: '#ffb45a', ei: 0.55, backface: false });
  const glassPurple = pbr('glassPurple', { color: '#d9a8ff', rough: 0.05, alpha: 0.42, emissive: '#b04dff', ei: 0.75, backface: false });
  const neon = glowMat('neonPurple', '#c04dff', 2.6), warmGlow = glowMat('sconceGlow', '#ffb45a', 2.4);
  const camWall = m => { w.cam(m); return m; };

  // ---------- floor, foundation, loft ----------
  box('found', W + 0.5, 0.42, D + 0.5, stone, 0, 0.12, zc, H);
  box('floor', W - 0.1, 0.1, D - 0.1, floorMat, 0, FL - 0.05, zc, H);
  w.groundOverrides.push((x, z) => (Math.abs(x - hx) < X + 0.2 && z - hz > K - 0.2 && z - hz < F + 0.2) ? FL : null);
  const LE = HOUSE.loftEdge;
  box('loftSlab', W - 0.3, 0.26, LE - K, floorMat, 0, LF - 0.13, (LE + K) / 2, H);
  box('loftBeam', W - 0.3, 0.35, 0.3, trim, 0, LF - 0.35, LE, H);
  w.groundOverrides.push((x, z) => (Math.abs(x - hx) < X - 0.2 && z - hz < LE && z - hz > K + 0.2) ? LF : null);

  // ---------- walls with openings (one call per wall, ground + upper storey) ----------
  // openings: [a0, a1, y0, y1, glass?] along the wall axis; the wall spans a = A0..A1, y = FL..EV
  const glassList = [];
  function wall(name, axis, fixed, A0, A1, ops, mat = wood) {
    const t = 0.3; const cuts = [A0, A1]; for (const o of ops) cuts.push(o[0], o[1]); cuts.sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) { const a0 = cuts[i], a1 = cuts[i + 1]; if (a1 - a0 < 0.01) continue; const am = (a0 + a1) / 2;
      const holes = ops.filter(o => o[0] <= am && o[1] >= am).map(o => [o[2], o[3]]).sort((p, q) => p[0] - q[0]);
      let y = FL; const spans = []; for (const [y0, y1] of holes) { if (y0 > y) spans.push([y, y0]); y = Math.max(y, y1); } if (y < EV) spans.push([y, EV]);
      for (const [y0, y1] of spans) { const len = a1 - a0, hgt = y1 - y0;
        const m = axis === 'x' ? box(name, len, hgt, t, mat, am, (y0 + y1) / 2, fixed, H) : box(name, t, hgt, len, mat, fixed, (y0 + y1) / 2, am, H); camWall(m); } }
    for (const o of ops) if (o[4]) glassList.push({ axis, fixed, a: (o[0] + o[1]) / 2, y: (o[2] + o[3]) / 2, wd: o[1] - o[0], ht: o[3] - o[2], mat: o[4] });
  }
  const gw = glassWarm, gp = glassPurple;
  wall('wFront', 'x', F, -X, X, [[-1.1, 1.1, FL, 3.25, null], [-6.4, -3.0, 1.25, 3.35, gw], [3.0, 6.4, 1.25, 3.35, gw], [-2.4, 2.4, 4.3, 6.75, gp], [-7.6, -5.4, 4.6, 6.2, gw], [5.4, 7.6, 4.6, 6.2, gp]]);
  wall('wBack', 'x', K, -X, X, [[-7.4, -3.8, 1.5, 3.1, gw], [-3.2, 3.2, 4.4, 6.7, gw], [5.2, 7.6, 1.4, 3.2, gp]]);
  for (const sx of [-1, 1]) wall('wSide', 'z', sx * X, K, F, [[0.8, 4.2, 1.25, 3.35, sx < 0 ? gw : gp], [-8.4, -6.2, 4.6, 6.3, gw], ...(sx > 0 ? [[-8.6, -6.0, 1.4, 3.2, gw]] : [])]);
  for (const g of glassList) { const p = B.MeshBuilder.CreatePlane('glass', { width: g.wd, height: g.ht }, s); p.material = g.mat; p.parent = H; p.isPickable = false;
    if (g.axis === 'x') p.position.set(g.a, g.y, g.fixed); else { p.position.set(g.fixed, g.y, g.a); p.rotation.y = Math.PI / 2; }
    // mullions + sill
    const mv = g.axis === 'x' ? box('mull', 0.08, g.ht, 0.36, trim, g.a, g.y, g.fixed, H) : box('mull', 0.36, g.ht, 0.08, trim, g.fixed, g.y, g.a, H);
    const mh = g.axis === 'x' ? box('mull', g.wd, 0.08, 0.36, trim, g.a, g.y + g.ht * 0.12, g.fixed, H) : box('mull', 0.36, 0.08, g.wd, trim, g.fixed, g.y + g.ht * 0.12, g.a, H);
    const sl = g.axis === 'x' ? box('sill', g.wd + 0.3, 0.1, 0.5, trim, g.a, g.y - g.ht / 2 - 0.05, g.fixed, H) : box('sill', 0.5, 0.1, g.wd + 0.3, trim, g.fixed, g.y - g.ht / 2 - 0.05, g.a, H); }
  // colliders (all heights) for the outer walls, door gap in front
  w.addBox(hx, hz + K, X, 0.2); w.addBox(hx - X, hz + zc, 0.2, D / 2); w.addBox(hx + X, hz + zc, 0.2, D / 2);
  w.addBox(hx - 5.55, hz + F, 4.45, 0.2); w.addBox(hx + 5.55, hz + F, 4.45, 0.2);
  // corner posts + band between storeys + eave fascia
  for (const sx of [-1, 1]) for (const z of [K, F]) box('corner', 0.42, EV - 0.1, 0.42, trim, sx * X, (EV + 0.1) / 2, z, H);
  box('bandF', W + 0.3, 0.28, 0.42, trim, 0, LF, F, H); box('bandB', W + 0.3, 0.28, 0.42, trim, 0, LF, K, H);
  for (const sx of [-1, 1]) box('bandS', 0.42, 0.28, D + 0.3, trim, sx * X, LF, zc, H);

  // ---------- roof: main gable (ridge along x) + front cross gable ----------
  const half = D / 2, ang = Math.atan2(RG, half), slant = Math.hypot(half, RG) + 0.9;
  for (const sz of [1, -1]) { const r = box('roof', W + 1.4, 0.24, slant, roofMat, 0, EV + RG / 2 + 0.05, zc + sz * (half / 2 + 0.2), H, { rx: sz * ang }); w.cam(r); }
  box('ridgeCap', W + 1.5, 0.22, 0.4, trim, 0, EV + RG + 0.12, zc, H);
  for (const sx of [-1, 1]) { const g = tri('gableSide', D, RG, 0.3, wood, H); g.rotation.y = Math.PI / 2; g.position.set(sx * X, EV, zc); }
  // front cross gable over the big window
  const GW = 6.8, GH = 3.0, ga = Math.atan2(GH, GW / 2), gs = Math.hypot(GW / 2, GH) + 0.6, gl = F - zc + 0.7;
  const fg = tri('gableFront', GW, GH, 0.3, wood, H); fg.position.set(0, EV, F);
  const gg = tri('gableGlass', 4.2, 1.9, 0.05, glassPurple, H); gg.position.set(0, EV + 0.15, F + 0.17);
  box('gMull', 0.08, 1.9, 0.1, trim, 0, EV + 1.1, F + 0.2, H);
  for (const sx of [-1, 1]) { const r = box('groof', gs, 0.24, gl, roofMat, sx * (GW / 4 + 0.1), EV + GH / 2 + 0.05, F - gl / 2 + 0.7, H, { rz: -sx * ga }); w.cam(r); }
  box('gRidge', 0.36, 0.22, gl, trim, 0, EV + GH + 0.1, F - gl / 2 + 0.7, H);
  // interior exposed beams under the vaulted roof
  for (const x of [-6, -2, 2, 6]) box('tieBeam', 0.3, 0.32, D - 0.4, trim, x, EV - 0.15, zc, H);
  box('ridgeBeam', W - 0.4, 0.35, 0.35, trim, 0, EV + RG - 0.35, zc, H);

  // ---------- stone chimney + fireplace (left side) ----------
  const chZ = -1.5;
  box('chimney', 1.7, 11.6, 2.0, stone, -X - 0.95, 5.8, chZ, H); box('chimCap', 2.0, 0.3, 2.3, trim, -X - 0.95, 11.7, chZ, H); w.addBox(hx - X - 0.95, hz + chZ, 0.85, 1.0);
  box('hearthWall', 1.0, EV - FL - 0.4, 3.6, fireStone, -X + 0.65, (EV + FL) / 2 - 0.2, chZ, H);
  box('firebox', 0.3, 1.3, 1.9, pbr('soot', { color: '#120c0a', rough: 1 }), -X + 1.06, FL + 0.75, chZ, H);
  box('hearth', 1.6, 0.18, 4.0, fireStone, -X + 1.0, FL + 0.09, chZ, H);
  box('mantel', 0.55, 0.2, 4.0, woodDark, -X + 1.25, FL + 1.95, chZ, H);
  w.addBox(hx - X + 0.75, hz + chZ, 0.65, 1.9);
  const ember = B.MeshBuilder.CreateSphere('ember', { diameter: 0.7, segments: 8 }, s); ember.scaling.set(0.5, 0.45, 1.6); ember.position.set(-X + 1.15, FL + 0.38, chZ); ember.parent = H; ember.material = glowMat('emberMat', '#ff7a2a', 2.6);
  const flame = B.MeshBuilder.CreateCylinder('flame', { height: 0.8, diameterTop: 0, diameterBottom: 0.5, tessellation: 6 }, s); flame.position.set(-X + 1.15, FL + 0.75, chZ); flame.parent = H; flame.material = glowMat('flameMat', '#ffb04a', 2.4); flame.metadata = { dynamic: true };
  const fl = new B.PointLight('fireL', V3(-X + 1.8, 1.1, chZ), s); fl.parent = H; fl.diffuse = new B.Color3(1, 0.5, 0.2); fl.intensity = 1.1; fl.range = 9;
  w.updaters.push((dt, t) => { const k = Math.sin(t * 13) * 0.08 + Math.sin(t * 7.3) * 0.1; fl.intensity = 1.0 + k; flame.scaling.y = 1 + k * 2; });
  for (const dz of [-1.6, -1.2, 1.3, 1.65]) { const c = B.MeshBuilder.CreateCylinder('candle', { height: 0.3 + (dz > 0 ? 0.1 : 0), diameter: 0.08 }, s); c.position.set(-X + 1.25, FL + 2.2, chZ + dz); c.parent = H; c.material = pbr('wax', { color: '#f4ecdf', rough: 0.6 });
    const f = B.MeshBuilder.CreateSphere('cf', { diameter: 0.06 }, s); f.position.set(-X + 1.25, FL + 2.42, chZ + dz); f.parent = H; f.material = warmGlow; }
  // LIL SYNN poster + neon star above the mantel
  const poster = textPlane('posterSynn', 256, 320, (c, W2, H2) => { c.fillStyle = '#140a18'; c.fillRect(0, 0, W2, H2); c.strokeStyle = '#6a4a2a'; c.lineWidth = 10; c.strokeRect(5, 5, W2 - 10, H2 - 10);
    c.strokeStyle = '#d0408a'; c.lineWidth = 5; crown(c, 88, 40, 80, 46); c.stroke(); c.fillStyle = '#d0408a'; c.font = 'bold 74px sans-serif'; c.textAlign = 'center'; c.fillText('LIL', W2 / 2, 160); c.fillText('SYNN', W2 / 2, 240); }, 1.3, 1.62, H, false);
  poster.position.set(-X + 1.17, FL + 3.4, chZ - 0.7); poster.rotation.y = -Math.PI / 2;
  const nStar = textPlane('neonStarFP', 128, 128, (c) => { c.strokeStyle = '#d27bff'; c.lineWidth = 7; c.shadowColor = '#c04dff'; c.shadowBlur = 14; star(c, 64, 66, 52, 22); c.stroke(); }, 0.7, 0.7, H);
  nStar.position.set(-X + 1.17, FL + 2.75, chZ + 0.9); nStar.rotation.y = -Math.PI / 2;

  // ---------- great room: purple sofa, rug, coffee table, crystal ball ----------
  const velvet = pbr('velvet', { color: '#3a1d48', rough: 0.9, sheen: 0.8 }), velvetDk = pbr('velvetDk', { color: '#221626', rough: 0.95, sheen: 0.5 });
  const sofa = new B.TransformNode('sofa', s); sofa.parent = H; sofa.position.set(-6.6, FL, chZ); sofa.rotation.y = -Math.PI / 2;
  box('sofaBase', 3.4, 0.45, 1.0, velvetDk, 0, 0.3, 0, sofa); box('sofaBack', 3.4, 0.6, 0.25, velvetDk, 0, 0.75, 0.45, sofa); for (const sx of [-1, 1]) box('sofaArm', 0.25, 0.55, 1.0, velvetDk, sx * 1.6, 0.5, 0, sofa);
  for (const dx of [-1, 0, 1]) { const pl = box('pillow', 0.6, 0.45, 0.16, velvet, dx * 1.0, 0.8, 0.28, sofa); pl.rotation.x = -0.25; }
  w.addBox(hx - 6.6, hz + chZ, 0.55, 1.75, 0, 1.0);
  const rug = B.MeshBuilder.CreateDisc('rug', { radius: 2.6, tessellation: 40 }, s); rug.rotation.x = Math.PI / 2; rug.scaling.y = 1.4; rug.position.set(-7.8, FL + 0.02, chZ); rug.parent = H; rug.material = pbr('rugMat', { color: '#4a2a5a', rough: 1, sheen: 0.6 });
  box('coffee', 1.0, 0.1, 1.8, woodDark, -8.1, FL + 0.45, chZ, H); for (const dz of [-0.75, 0.75]) box('coffeeLeg', 0.9, 0.4, 0.14, woodDark, -8.1, FL + 0.2, chZ + dz, H); w.addBox(hx - 8.1, hz + chZ, 0.5, 0.9, 0, 0.6);
  const orb = B.MeshBuilder.CreateSphere('orb', { diameter: 0.28, segments: 12 }, s); orb.position.set(-8.1, FL + 0.66, chZ + 0.4); orb.parent = H; orb.material = glowMat('orbMat', '#b24dff', 1.8);
  const cnd = B.MeshBuilder.CreateCylinder('candle', { height: 0.22, diameter: 0.1 }, s); cnd.position.set(-8.1, FL + 0.61, chZ - 0.4); cnd.parent = H; cnd.material = pbr('wax');
  // bookshelf by the fireplace + turntable crate
  box('shelfFP', 0.45, 2.4, 1.6, woodDark, -X + 0.45, FL + 1.2, chZ + 3.4, H); w.addBox(hx - X + 0.45, hz + chZ + 3.4, 0.3, 0.8);
  const bookCols = ['#7a1f2b', '#2e2a4a', '#4a3a24', '#5a2a6a', '#a07a2a'];
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) box('bookA', 0.3, 0.42, 0.18, pbr('book' + ((r * 6 + i) % 5), { color: bookCols[(r * 6 + i) % 5], rough: 0.7 }), -X + 0.55, FL + 0.35 + r * 0.55, chZ + 2.8 + i * 0.22, H);

  // ---------- dining table at (-3, 0): the gift scene ----------
  box('table', 2.2, 0.08, 1.2, woodDark, -3, 1.15, 0, H); for (const [dx, dz] of [[-1, -0.5], [1, -0.5], [-1, 0.5], [1, 0.5]]) box('tl', 0.08, 0.78, 0.08, woodDark, -3 + dx, 0.76, dz, H);
  for (const dx of [-1.6, 1.6]) { box('chair', 0.5, 0.06, 0.5, woodDark, -3 + dx, 0.85, 0, H); box('cb', 0.06, 0.7, 0.5, woodDark, -3 + dx * 1.15, 1.2, 0, H); }
  w.addBox(hx - 3, hz, 1.2, 0.7, 0, 1.25);
  const gift = box('gift', 0.22, 0.12, 0.22, pbr('giftMat', { color: '#ff4fa3', rough: 0.5, sheen: 1 }), -3.3, 1.25, 0.1, H); w.gift = gift;
  box('cup', 0.12, 0.14, 0.12, pbr('cupMat', { color: '#1c1420', rough: 0.3 }), -2.4, 1.26, -0.2, H);
  const pend = B.MeshBuilder.CreateCylinder('pendant', { height: 0.25, diameterTop: 0.1, diameterBottom: 0.45, tessellation: 12 }, s); pend.position.set(-3, 3.2, 0); pend.parent = H; pend.material = trim;
  const pb = B.MeshBuilder.CreateSphere('pendGlow', { diameter: 0.2 }, s); pb.position.set(-3, 3.05, 0); pb.parent = H; pb.material = warmGlow;
  box('pendCord', 0.02, EV - 3.3, 0.02, trim, -3, (EV + 3.3) / 2, 0, H);

  // ---------- kitchen under the loft (back left) ----------
  const counterTop = pbr('counterTop', { color: '#2a2228', rough: 0.25, clear: 0.6 });
  box('counter', 6.0, 0.95, 0.75, woodDark, -6.2, FL + 0.47, K + 0.6, H); box('ctop', 6.1, 0.07, 0.82, counterTop, -6.2, FL + 0.98, K + 0.6, H);
  box('uppers', 4.2, 0.9, 0.4, woodDark, -6.8, 2.8, K + 0.4, H);
  box('fridge', 1.0, 2.2, 0.8, pbr('fridgeMat', { color: '#18151a', metal: 0.6, rough: 0.3 }), -2.6, FL + 1.1, K + 0.6, H);
  w.addBox(hx - 5.2, hz + K + 0.6, 3.1, 0.45, 0, 2.6);
  box('island', 3.0, 0.95, 1.1, woodDark, -5.8, FL + 0.47, K + 3.0, H); box('itop', 3.1, 0.07, 1.2, counterTop, -5.8, FL + 0.98, K + 3.0, H); w.addBox(hx - 5.8, hz + K + 3.0, 1.55, 0.6, 0, 1.1);
  for (const dx of [-1, 0, 1]) { const g = B.MeshBuilder.CreateSphere('kPend', { diameter: 0.22 }, s); g.position.set(-5.8 + dx, 3.3, K + 3.0); g.parent = H; g.material = warmGlow; box('kCord', 0.02, LF - 3.4, 0.02, trim, -5.8 + dx, (LF + 3.4) / 2, K + 3.0, H); }
  // the tall bookshelf on the back wall (red book; lesson 6 hidden-door candidate)
  box('shelf', 2.6, 3.2, 0.45, woodDark, 1.2, FL + 1.6, K + 0.4, H); w.addBox(hx + 1.2, hz + K + 0.4, 1.3, 0.3, 0, 3.6);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 10; i++) box('book', 0.18, 0.44, 0.3, pbr('book' + ((r * 10 + i) % 5), { color: bookCols[(r * 10 + i) % 5], rough: 0.7 }), 0.15 + i * 0.23, FL + 0.4 + r * 0.6, K + 0.5, H);
  w.redBook = box('redBook', 0.18, 0.46, 0.3, pbr('redBookMat', { color: '#c0392b', rough: 0.5 }), 2.45, FL + 1.6, K + 0.52, H);

  // ---------- LIL SYNN studio: UPSTAIRS on the loft, back right (owner 2026-12-05 4:53 PM PT: "upstairs") ----------
  const SO = { x: 5.5, y: LF - FL, z: -8.0 }; // studio origin; story.js STUDIO uses the same numbers
  const studio = new B.TransformNode('studio', s); studio.parent = H; studio.position.set(SO.x, SO.y, SO.z);
  const black = pbr('studioBlack', { color: '#16121c', rough: 0.4, metal: 0.2 });
  const sign = textPlane('neonSynn', 512, 320, (c, W2) => { c.shadowColor = '#d040ff'; c.shadowBlur = 22; c.strokeStyle = '#e38bff'; c.lineWidth = 7; crown(c, 206, 18, 100, 58); c.stroke();
    c.fillStyle = '#e070ff'; c.font = 'italic 900 118px sans-serif'; c.textAlign = 'center'; c.fillText('LIL', W2 / 2, 185); c.fillText('SYNN', W2 / 2, 300); }, 2.2, 1.375, H);
  sign.position.set(SO.x, LF + 2.35, K + 0.17); sign.rotation.y = Math.PI;
  const hood = textPlane('posterHood', 200, 280, (c, W2, H2) => { const g = c.createLinearGradient(0, 0, 0, H2); g.addColorStop(0, '#2a0f45'); g.addColorStop(1, '#5a1e8a'); c.fillStyle = g; c.fillRect(0, 0, W2, H2);
    for (let i = 0; i < 60; i++) { c.fillStyle = 'rgba(255,255,255,' + Math.random() * 0.8 + ')'; c.fillRect(Math.random() * W2, Math.random() * H2, 2, 2); }
    c.fillStyle = '#0a0510'; c.beginPath(); c.ellipse(100, 120, 48, 58, 0, 0, Math.PI * 2); c.fill(); c.fillRect(40, 160, 120, 120); c.fillStyle = '#e8d8ff'; c.fillRect(74, 118, 22, 7); c.fillRect(104, 118, 22, 7);
    c.strokeStyle = '#4a3020'; c.lineWidth = 8; c.strokeRect(4, 4, W2 - 8, H2 - 8); }, 0.9, 1.26, H, false);
  hood.position.set(X - 0.17, LF + 1.9, K + 2.2); hood.rotation.y = Math.PI / 2;
  const gal = textPlane('posterGalaxy', 200, 280, (c, W2, H2) => { c.fillStyle = '#0a0618'; c.fillRect(0, 0, W2, H2); for (let i = 0; i < 900; i++) { const a = i * 0.11, r = i * 0.09; c.fillStyle = `hsla(${280 + (i % 40)},90%,${60 + (i % 30)}%,0.7)`; c.fillRect(100 + Math.cos(a) * r, 140 + Math.sin(a) * r * 0.6, 2, 2); }
    const g = c.createRadialGradient(100, 140, 0, 100, 140, 40); g.addColorStop(0, 'rgba(255,220,255,1)'); g.addColorStop(1, 'rgba(160,60,255,0)'); c.fillStyle = g; c.fillRect(0, 0, W2, H2); c.strokeStyle = '#4a3020'; c.lineWidth = 8; c.strokeRect(4, 4, W2 - 8, H2 - 8); }, 0.9, 1.26, H);
  gal.position.set(X - 0.17, LF + 1.9, K + 3.6); gal.rotation.y = Math.PI / 2;
  const gold = pbr('goldRec', { color: '#e6c25a', metal: 1, rough: 0.25 });
  for (const [x, y] of [[8.4, LF + 2.6], [8.4, LF + 1.5]]) { box('recFrame', 0.8, 0.95, 0.06, trim, x, y, K + 0.19, H); const d = B.MeshBuilder.CreateCylinder('record', { height: 0.02, diameter: 0.6, tessellation: 24 }, s); d.rotation.x = Math.PI / 2; d.position.set(x, y + 0.05, K + 0.23); d.parent = H; d.material = gold; }
  // desk with three monitors, speakers, keys, synth stack, chair
  box('desk', 3.8, 0.08, 1.0, black, 0, 1.05, -1.6, studio); box('dl', 0.08, 0.7, 0.9, black, -1.8, 0.7, -1.6, studio); box('dr', 0.08, 0.7, 0.9, black, 1.8, 0.7, -1.6, studio);
  const screen = glowMat('screen', '#5a3cff', 0.9), screenG = glowMat('screenGal', '#b24dff', 1.3);
  for (const dx of [-1.05, 0, 1.05]) { box('mon', 1.0, 0.6, 0.06, black, dx, 1.55, -1.9, studio); const sc = B.MeshBuilder.CreatePlane('scr', { width: 0.92, height: 0.52 }, s); sc.position.set(dx, 1.55, -1.86); sc.rotation.y = Math.PI; sc.parent = studio; sc.material = dx === 0 ? screenG : screen; }
  for (const dx of [-2.15, 2.15]) { box('spk', 0.45, 0.7, 0.45, black, dx, 1.45, -1.7, studio); const cone = B.MeshBuilder.CreateCylinder('cone', { height: 0.02, diameter: 0.3 }, s); cone.rotation.x = Math.PI / 2; cone.position.set(dx, 1.4, -1.47); cone.parent = studio; cone.material = glowMat('spkRing', '#7a3cff', 1.2); }
  box('keys', 1.4, 0.06, 0.3, pbr('keysMat', { color: '#efeaf6', rough: 0.4 }), 0, 1.12, -1.35, studio);
  for (let i = 0; i < 3; i++) { box('synthStand', 0.06, 0.4 + i * 0.4, 0.06, black, -2.9, 0.37 + (0.4 + i * 0.4) / 2, -1.0 - i * 0.35, studio); const k = box('synth', 1.3, 0.1, 0.4, black, -2.9, 0.6 + i * 0.4, -1.0 - i * 0.35, studio); k.rotation.x = 0.25;
    box('synthKeys', 1.1, 0.02, 0.18, pbr('keysMat'), -2.9, 0.66 + i * 0.4, -0.92 - i * 0.35, studio); }
  const chair = box('chairSeat', 0.6, 0.12, 0.6, black, 0, 0.85, -0.7, studio); box('chairBack', 0.6, 0.8, 0.1, black, 0, 1.3, -0.4, studio); box('chairPole', 0.06, 0.45, 0.06, black, 0, 0.6, -0.7, studio);
  const stand = B.MeshBuilder.CreateCylinder('stand', { height: 1.6, diameter: 0.04 }, s); stand.position.set(0.8, 1.15, 1.1); stand.parent = studio; stand.material = black;
  const micHead = B.MeshBuilder.CreateSphere('mh', { diameter: 0.12 }, s); micHead.position.set(0.8, 1.98, 1.1); micHead.parent = studio; micHead.material = pbr('micMat', { color: '#ff4fd8', metal: 0.8, rough: 0.25, emissive: '#ff2fb8', ei: 0.4 });
  const lava = B.MeshBuilder.CreateCylinder('lava', { height: 0.4, diameterTop: 0.08, diameterBottom: 0.16, tessellation: 10 }, s); lava.position.set(-1.6, 1.3, -1.7); lava.parent = studio; lava.material = glowMat('lavaMat', '#ff3fae', 1.6);
  const led = B.MeshBuilder.CreateBox('led', { width: 4.2, height: 0.04, depth: 0.04 }, s); led.position.set(0, 0.45, -1.95); led.parent = studio; led.material = neon;
  const shag = B.MeshBuilder.CreateDisc('studioRug', { radius: 1.8, tessellation: 32 }, s); shag.rotation.x = Math.PI / 2; shag.position.set(0, FL + 0.02, -0.4); shag.parent = studio; shag.material = pbr('rugMat');
  const studioL = new B.PointLight('studioL', V3(0, 2.4, -1.0), s); studioL.parent = studio; studioL.diffuse = new B.Color3(0.75, 0.3, 1); studioL.intensity = 0.9; studioL.range = 7; w.studioLight = studioL;
  { const a1 = w.addBox(hx + SO.x, hz + SO.z - 1.6, 1.9, 0.55); a1.bottom = LF; const a2 = w.addBox(hx + SO.x - 2.9, hz + SO.z - 1.4, 0.7, 0.6); a2.bottom = LF; }
  // warm interior light (great room)
  const inL = new B.PointLight('inL', V3(-3, 4.2, 0.5), s); inL.parent = H; inL.diffuse = new B.Color3(1, 0.82, 0.66); inL.intensity = 0.9; inL.range = 15; w.interiorLight = inL;

  // ---------- stairs to the loft (right wall, walkable) ----------
  const SZ = 4.3, SD = 0.95, SR = 0.4, SX = X - 0.95;
  for (let i = 0; i < 9; i++) { box('stair', 1.6, 0.16, SD, woodDark, SX, FL + SR * (i + 1) - 0.08, SZ - (i + 0.5) * SD, H); box('riser', 1.6, SR, 0.06, trim, SX, FL + SR * (i + 0.5), SZ - i * SD, H); }
  box('stringer', 0.12, 0.3, 9 * SD + 0.4, trim, SX - 0.82, FL + 1.9, SZ - 4.5 * SD, H, { rx: -Math.atan2(9 * SR, 9 * SD) });
  w.groundOverrides.push((x, z) => { if (Math.abs(x - (hx + SX)) >= 0.8) return null; const t = (SZ - (z - hz)) / SD; if (t < 0 || t >= 9) return null; return FL + SR * (Math.floor(t) + 1); });
  const sRail = w.addBox(hx + SX - 0.85, hz + SZ - 4.5 * SD, 0.05, 4.5 * SD); sRail.bottom = FL + 0.8; // inner side of the stairs (lets you walk under the upper half)
  for (let i = 0; i <= 9; i += 3) box('sPost', 0.08, 1.0, 0.08, trim, SX - 0.82, FL + SR * (i + 1) + 0.5, SZ - (i + 0.5) * SD, H);

  // ---------- loft: railing, bed, telescope, lamp, shelves ----------
  for (let x = -X + 0.4; x < SX - 0.9; x += 0.35) box('baluster', 0.05, 0.95, 0.05, trim, x, LF + 0.48, LE + 0.05, H);
  box('loftRail', SX - 0.9 + X - 0.4, 0.08, 0.1, trim, (SX - 0.9 - X + 0.4) / 2, LF + 1.0, LE + 0.05, H);
  const lr = w.addBox(hx + (SX - 0.9 - X + 0.4) / 2, hz + LE + 0.05, (SX - 0.9 + X - 0.4) / 2, 0.08); lr.bottom = LF;
  const bedMat = pbr('bedMat', { color: '#4a2a5e', rough: 0.95, sheen: 0.7 });
  box('bedFrame', 2.4, 0.4, 2.2, woodDark, -6.5, LF + 0.2, K + 1.5, H); box('bed', 2.3, 0.3, 2.1, bedMat, -6.5, LF + 0.55, K + 1.5, H);
  for (const dx of [-0.55, 0.55]) box('bedPillow', 0.8, 0.2, 0.4, velvet, -6.5 + dx, LF + 0.8, K + 0.7, H);
  box('headboard', 2.4, 1.2, 0.12, woodDark, -6.5, LF + 0.6, K + 0.45, H); const bl = w.addBox(hx - 6.5, hz + K + 1.5, 1.2, 1.1); bl.bottom = LF;
  const tel = new B.TransformNode('telescope', s); tel.parent = H; tel.position.set(-1.2, LF, K + 1.4);
  for (let i = 0; i < 3; i++) { const lg = box('tLeg', 0.04, 1.2, 0.04, black, Math.cos(i * 2.1) * 0.25, 0.55, Math.sin(i * 2.1) * 0.25, tel); lg.rotation.z = Math.cos(i * 2.1) * 0.25; lg.rotation.x = -Math.sin(i * 2.1) * 0.25; }
  const tube = B.MeshBuilder.CreateCylinder('tTube', { height: 1.2, diameterTop: 0.14, diameterBottom: 0.2, tessellation: 14 }, s); tube.parent = tel; tube.position.set(0, 1.3, -0.2); tube.rotation.x = -1.0; tube.material = pbr('telMat', { color: '#1d1a22', metal: 0.7, rough: 0.35 });
  const tlc = w.addCircle(hx - 1.2, hz + K + 1.4, 0.35); tlc.bottom = LF;
  box('loftShelf', 2.0, 2.0, 0.4, woodDark, -3.6, LF + 1.0, K + 0.4, H);
  for (let i = 0; i < 8; i++) box('bookL', 0.18, 0.4, 0.28, pbr('book' + (i % 5)), -4.4 + i * 0.22, LF + 1.4, K + 0.5, H);
  const lamp = B.MeshBuilder.CreateSphere('loftLamp', { diameter: 0.3 }, s); lamp.position.set(-8.3, LF + 0.9, K + 0.8); lamp.parent = H; lamp.material = warmGlow;
  const ls = w.addBox(hx - 3.6, hz + K + 0.4, 1.0, 0.25); ls.bottom = LF;

  // ---------- front door (open), neon tubes, star, sconces ----------
  const door = box('door', 1.9, 2.75, 0.1, pbr('doorMat', { color: '#151014', rough: 0.6 }), -1.0, FL + 1.4, F - 0.95, H, { ry: Math.PI / 2 });
  const dStar = textPlane('doorStar', 128, 128, (c) => { c.shadowColor = '#c04dff'; c.shadowBlur = 16; c.strokeStyle = '#e09bff'; c.lineWidth = 8; star(c, 64, 66, 52, 22); c.stroke(); }, 0.6, 0.6, H);
  dStar.position.set(-0.93, FL + 1.9, F - 0.95); dStar.rotation.y = -Math.PI / 2;
  box('doorFrame', 2.6, 0.22, 0.4, trim, 0, 3.32, F + 0.05, H); for (const sx of [-1, 1]) box('jamb', 0.2, 2.95, 0.4, trim, sx * 1.2, FL + 1.45, F + 0.05, H);
  for (const sx of [-1, 1]) { const t = B.MeshBuilder.CreateBox('neonTube', { width: 0.06, height: 1.3, depth: 0.06 }, s); t.position.set(sx * 1.55, 2.05, F + 0.22); t.parent = H; t.material = neon;
    const sc = B.MeshBuilder.CreateBox('sconce', { width: 0.18, height: 0.32, depth: 0.18 }, s); sc.position.set(sx * 2.35, 2.5, F + 0.25); sc.parent = H; sc.material = warmGlow; box('sconceCap', 0.26, 0.06, 0.26, trim, sx * 2.35, 2.69, F + 0.25, H); }
  const pl = makeLantern('#ffc27a'); pl.root.parent = H; pl.root.position.set(0, 3.6, F + 1.6); pl.light.intensity = 0.9; pl.light.range = 9;
  const pPurple = new B.PointLight('porchPurple', V3(0, 2.2, F + 0.9), s); pPurple.parent = H; pPurple.diffuse = new B.Color3(0.75, 0.3, 1); pPurple.intensity = 0.55; pPurple.range = 5;

  // ---------- wraparound porch: deck, posts, railings, roof, steps ----------
  const PD = 3.1, PZ = F + PD; const PX = X + 0.3;
  box('porch', PX * 2, 0.24, PD, woodDark, 0, HOUSE.porch - 0.12, F + PD / 2, H); box('porchSkirt', PX * 2, 0.3, 0.1, trim, 0, 0.15, PZ - 0.05, H);
  w.groundOverrides.push((x, z) => (Math.abs(x - hx) < PX && z - hz > F && z - hz < PZ) ? HOUSE.porch : null);
  const postXs = [-PX + 0.15, -6.5, -2.0, 2.0, 6.5, PX - 0.15];
  for (const x of postXs) { box('post', 0.26, 3.6, 0.26, trim, x, HOUSE.porch + 1.8, PZ - 0.2, H); w.addCircle(hx + x, hz + PZ - 0.2, 0.18); }
  for (const sx of [-1, 1]) box('post', 0.26, 3.6, 0.26, trim, sx * (PX - 0.15), HOUSE.porch + 1.8, F + 0.3, H);
  const railRun = (x0, z0, x1, z1) => { const len = Math.hypot(x1 - x0, z1 - z0), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (const y of [0.62, 1.38]) box('rail', ax ? len : 0.08, 0.08, ax ? 0.08 : len, trim, cx, y, cz, H);
    const n = Math.floor(len / 0.32); for (let i = 1; i < n; i++) { const t = i / n; box('bal', 0.05, 0.74, 0.05, trim, x0 + (x1 - x0) * t, 1.0, z0 + (z1 - z0) * t, H); }
    w.addBox(hx + cx, hz + cz, ax ? len / 2 : 0.08, ax ? 0.08 : len / 2); };
  railRun(-PX + 0.15, PZ - 0.2, -1.6, PZ - 0.2); railRun(1.6, PZ - 0.2, PX - 0.15, PZ - 0.2);
  for (const sx of [-1, 1]) railRun(sx * (PX - 0.15), F + 0.3, sx * (PX - 0.15), PZ - 0.2);
  const pra = Math.atan2(0.75, PD + 0.4); box('porchRoof', PX * 2 + 0.6, 0.2, PD + 0.9, roofMat, 0, 4.15, F + PD / 2 + 0.2, H, { rx: pra }); box('porchBeam', PX * 2, 0.3, 0.3, trim, 0, 3.95, PZ - 0.2, H);
  for (let i = 0; i < 2; i++) { box('step', 3.0, 0.14, 0.55, woodDark, 0, 0.29 - i * 0.14, PZ + 0.27 + i * 0.55, H); }
  w.groundOverrides.push((x, z) => { const dz = z - hz - PZ; if (Math.abs(x - hx) > 1.5 || dz < 0 || dz > 1.1) return null; return dz < 0.55 ? 0.36 : 0.22; });
  for (const sx of [-1, 1]) { box('stepRail', 0.08, 0.08, 1.3, trim, sx * 1.55, 1.0, PZ + 0.5, H, { rx: 0.45 }); box('stepPost', 0.14, 1.1, 0.14, trim, sx * 1.55, 0.55, PZ + 1.1, H); }
  // porch chairs
  for (const sx of [-1, 1]) { const cx = sx * 5.2; box('pChair', 0.8, 0.1, 0.8, woodDark, cx, HOUSE.porch + 0.45, F + 1.2, H); box('pChairB', 0.8, 0.8, 0.1, woodDark, cx, HOUSE.porch + 0.85, F + 0.8, H, { rx: -0.2 }); box('pCush', 0.7, 0.12, 0.7, velvet, cx, HOUSE.porch + 0.56, F + 1.2, H); w.addBox(hx + cx, hz + F + 1.2, 0.42, 0.45); }

  // ---------- tool shed (back left), purple-lit window ----------
  const shed = new B.TransformNode('shed', s); shed.parent = H; shed.position.set(-15, 0, -9);
  box('shedBody', 3.4, 2.6, 2.8, wood, 0, 1.3, 0, shed); const sr = tri('shedGable', 3.4, 1.0, 2.8, wood, shed); sr.position.y = 2.6;
  for (const sx of [-1, 1]) box('shedRoof', 2.0, 0.14, 3.2, roofMat, sx * 0.85, 3.1, 0, shed, { rz: -sx * 0.53 });
  box('shedDoor', 0.9, 1.9, 0.06, trim, -0.6, 0.95, 1.42, shed); const swin = B.MeshBuilder.CreatePlane('shedWin', { width: 0.6, height: 0.6 }, s); swin.position.set(0.8, 1.6, 1.42); swin.rotation.y = Math.PI; swin.parent = shed; swin.material = glassPurple;
  w.addBox(hx - 15, hz - 9, 1.75, 1.45);
  w.house = H; return H;
}
