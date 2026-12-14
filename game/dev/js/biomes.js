// ROAD TO HER: biomes, so every level is its own little world (owner 2026-12-07 4:19 PM PT): forests, jungles, outside and
// inside pyramids, inside famous landmarks, the spirit world, a glass mirror level, space with swirling nebulas and supernovas,
// water, lake, desert, underground, sewer. levels-data.js picks the biome per level (L.biome); realms.js calls biomeLook()
// before building and biomeProps() instead of the realm kit props. Primitive + procedural art only (no new assets).
import { G, Tex, pbr, glowMat, spriteMat } from './gfx.js';
import { artTex, rockBlock } from './meadow-training.js';
import { pineTemplate } from './meadow-scenery.js';
import { trailerProps } from './secret.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
export const INTERIOR = new Set(['pyramidIn', 'landmark', 'underground', 'sewer']);
export const NO_GRASS = new Set(['trailer', 'desert', 'pyramid', 'pyramidIn', 'landmark', 'underground', 'sewer', 'mirror', 'nebula', 'water']);
// colours: sky zenith/horizon/fog/sun, ground, path, leaves, accent (null keeps the realm's)
const LOOK = {
  forest: { sky: { zenith: [0.32, 0.52, 0.72], horizon: [0.78, 0.88, 0.82], fog: [0.6, 0.74, 0.66], sun: [1, 0.95, 0.82] }, ground: [0.2, 0.3, 0.14], path: [0.55, 0.45, 0.32], leaf: ['#1f5a2a', '#2f7a34', '#174a26'] },
  jungle: { sky: { zenith: [0.3, 0.55, 0.62], horizon: [0.82, 0.92, 0.78], fog: [0.62, 0.78, 0.6], sun: [1, 0.96, 0.78] }, ground: [0.18, 0.34, 0.1], path: [0.5, 0.38, 0.24], leaf: ['#2fae3a', '#58c83a', '#1e8a3a'] },
  lake: { sky: { zenith: [0.36, 0.6, 0.9], horizon: [0.88, 0.94, 0.98], fog: [0.78, 0.86, 0.92], sun: [1, 0.96, 0.86] }, ground: [0.32, 0.42, 0.2], path: [0.72, 0.66, 0.52], leaf: ['#4a8a3a', '#6aa84a', '#3a7040'] },
  desert: { sky: { zenith: [0.36, 0.58, 0.88], horizon: [0.98, 0.88, 0.7], fog: [0.96, 0.84, 0.66], sun: [1, 0.92, 0.74] }, ground: [0.86, 0.68, 0.42], path: [0.72, 0.56, 0.36], leaf: ['#6a8a3a', '#7a9a4a', '#5a7a30'] },
  pyramid: { sky: { zenith: [0.3, 0.5, 0.86], horizon: [1, 0.84, 0.62], fog: [0.98, 0.82, 0.62], sun: [1, 0.88, 0.66] }, ground: [0.84, 0.64, 0.38], path: [0.9, 0.78, 0.56], leaf: ['#5a7a2a', '#6a8a3a', '#4a6a2a'] },
  pyramidIn: { sky: { zenith: [0.06, 0.04, 0.02], horizon: [0.2, 0.14, 0.08], fog: [0.18, 0.12, 0.06], sun: [1, 0.7, 0.4] }, ground: [0.5, 0.38, 0.22], path: [0.78, 0.62, 0.36], leaf: ['#8a6a3a', '#9a7a4a', '#6a4a2a'], accent: '#ffc24a' },
  landmark: { sky: { zenith: [0.08, 0.06, 0.08], horizon: [0.26, 0.2, 0.2], fog: [0.26, 0.2, 0.18], sun: [1, 0.86, 0.7] }, ground: [0.62, 0.56, 0.5], path: [0.62, 0.12, 0.16], leaf: ['#8a6a3a', '#9a7a4a', '#6a4a2a'], accent: '#ffd27a' },
  spirit: { sky: { zenith: [0.2, 0.34, 0.5], horizon: [0.66, 0.86, 0.9], fog: [0.6, 0.8, 0.86], sun: [0.8, 0.95, 1] }, ground: [0.24, 0.36, 0.42], path: [0.7, 0.86, 0.9], leaf: ['#bfefff', '#9fdcff', '#e6fbff'], accent: '#8ff4ff' },
  mirror: { sky: { zenith: [0.62, 0.6, 0.82], horizon: [0.96, 0.94, 1], fog: [0.88, 0.86, 0.96], sun: [1, 1, 1] }, ground: [0.78, 0.8, 0.88], path: [0.96, 0.96, 1], leaf: ['#e8e8ff', '#c8d0ff', '#ffffff'], accent: '#b8c8ff' },
  nebula: { sky: { zenith: [0.03, 0.01, 0.08], horizon: [0.22, 0.08, 0.3], fog: [0.1, 0.04, 0.16], sun: [0.9, 0.8, 1] }, ground: [0.22, 0.18, 0.3], path: [0.6, 0.5, 0.86], leaf: ['#b07aff', '#ff7ad8', '#7ad8ff'], accent: '#c07aff' },
  water: { sky: { zenith: [0.3, 0.56, 0.9], horizon: [0.84, 0.92, 0.98], fog: [0.74, 0.86, 0.94], sun: [1, 0.96, 0.88] }, ground: [0.74, 0.66, 0.48], path: [0.6, 0.5, 0.36], leaf: ['#3a8a4a', '#5aa85a', '#2a7040'] },
  underground: { sky: { zenith: [0.02, 0.02, 0.04], horizon: [0.08, 0.08, 0.12], fog: [0.07, 0.07, 0.11], sun: [0.7, 0.8, 1] }, ground: [0.24, 0.22, 0.26], path: [0.46, 0.42, 0.4], leaf: ['#6a5a8a', '#4a6a8a', '#5a4a6a'], accent: '#6af0ff' },
  sewer: { sky: { zenith: [0.02, 0.03, 0.02], horizon: [0.08, 0.1, 0.07], fog: [0.08, 0.1, 0.06], sun: [0.8, 1, 0.7] }, ground: [0.22, 0.24, 0.2], path: [0.44, 0.42, 0.38], leaf: ['#4a5a3a', '#3a4a2a', '#5a6a3a'], accent: '#7aff5a' },
};
// fog density multiplier per biome on top of the realm kit's EXP2 density (owner log 153, 2026-12-13): thick humid jungle and
// spirit mist, dusty underground / sewer air, clear desert and open water. realms.js multiplies its fogD by this.
export const BIOME_FOG = { forest: 1.2, jungle: 1.45, lake: 0.85, desert: 0.7, pyramid: 0.75, pyramidIn: 1.4, landmark: 1.25, spirit: 1.35, mirror: 0.8, nebula: 0.9, water: 0.8, underground: 1.6, sewer: 1.7, trailer: 1, fresno: 1 };
export function biomeLook(L) { const b = L.biome; if (!b || b === 'realm' || L.secret || !LOOK[b]) return L.R; const o = LOOK[b]; return Object.assign({}, L.R, o, { accent: o.accent || L.R.accent, id: L.R.id + '_' + b }); }
// terrain shaping per biome (added to the realm's height)
export function biomeHeight(L, h, dp, x, z, P) { const b = L.biome;
  if (INTERIOR.has(b)) return h * 0.4 + smooth(12, 20, dp) * 14;                       // canyon walls up to the ceiling
  if (b === 'desert' || b === 'pyramid') return h + Math.sin(x * 0.08 + z * 0.03) * smooth(6, 14, dp) * 2.2;  // dunes
  if (b === 'lake') return (x * P.side < 0) ? h - smooth(7, 15, dp) * 4.5 : h;          // one shore drops into the lake
  if (b === 'water') return h - smooth(5, 11, dp) * 6;                                   // a causeway through open water
  return h; }
function smooth(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
function thin(name, mesh, mat, list, parent) { mesh.material = mat; mesh.parent = parent; mesh.isPickable = false; mesh.receiveShadows = true; const buf = new Float32Array(Math.max(1, list.length) * 16); list.forEach((m, i) => m.copyToArray(buf, i * 16)); mesh.thinInstanceSetBuffer('matrix', buf, 16, true); if (!list.length) mesh.setEnabled(false); return mesh; }
const M = (x, y, z, s = 1, ry = 0, sy = s, sx = s) => B.Matrix.Compose(V3(sx, sy, s), B.Quaternion.RotationYawPitchRoll(ry, 0, 0), V3(x, y, z));
const MR = (x, y, z, sx, sy, sz, ry, rx = 0, rz = 0) => B.Matrix.Compose(V3(sx, sy, sz), B.Quaternion.RotationYawPitchRoll(ry, rx, rz), V3(x, y, z));
function waterMat(name, col) { const s = G.scene; const m = pbr(name, { color: col, metal: 0.1, rough: 0.05, alpha: 0.8, keepBump: true, bump: Tex.normalNoise(s, 'tNrmW', 20), bumpLevel: 0.35, env: 1.4, unique: true }); m.bumpTexture.uScale = m.bumpTexture.vScale = 18; return m; }
function nebulaTex(k, c1, c2) { return artTex('nebula' + k, 256, (c, n) => { c.clearRect(0, 0, n, n);
  for (let i = 0; i < 26; i++) { const x = n / 2 + Math.cos(i * 0.9 + k) * n * 0.22 * Math.random(), y = n / 2 + Math.sin(i * 1.3 + k) * n * 0.2 * Math.random(), r = n * (0.12 + Math.random() * 0.26); const g = c.createRadialGradient(x, y, 0, x, y, r); const col = i % 2 ? c1 : c2; g.addColorStop(0, col + '55'); g.addColorStop(1, col + '00'); c.fillStyle = g; c.fillRect(0, 0, n, n); }
  for (let i = 0; i < 60; i++) { c.fillStyle = '#ffffff' + (Math.random() > 0.5 ? 'cc' : '66'); c.fillRect(Math.random() * n, Math.random() * n, 1.5, 1.5); } }, true); }

export function biomeProps(w, L, P, H, clear, r) {
  const b = L.biome, s = G.scene, R = w.look, lite = G.P.lite, root = new B.TransformNode('biome_' + b, s); root.parent = w.root;
  const scatter = (n, minD, maxD, fn, spanX = 150) => { let k = 0; for (let t = 0; t < n * 12 && k < n; t++) { const x = (r() - 0.5) * spanX, z = -20 + r() * 210; const dp = w._dp(x, z); if (dp < minD || dp > maxD || clear(x, z)) continue; fn(x, z, dp); k++; } };
  const own = (m, mat, x, y, z) => { m.position.set(x, y, z); m.material = mat; m.parent = root; m.receiveShadows = true; return m; };
  const accent = glowMat('bAccent' + b, R.accent, 1.5);
  const trees = (opts, n, minD = 6.5, maxD = 42) => { const tpls = opts.map((o, k) => { const t = o.pine ? pineTemplate('BP' + b + k, o) : w.treeTemplate('BT' + b + '_' + k, Object.assign({ leafKey: 'BT' + b + '_' + k }, o)); t.parent = w.root; return t; }); scatter(n, minD, maxD, (x, z) => w.placeTree(tpls[Math.floor(r() * tpls.length)], x, z, 0.75 + r() * 0.6)); };
  const ceiling = (col, y = 17) => { const c = B.MeshBuilder.CreateGround('ceiling', { width: 320, height: 320 }, s); c.rotation.x = Math.PI; c.position.set(0, y, 80); c.material = pbr('ceil' + b, { color: col, rough: 0.95, backface: false }); c.parent = root; c.isPickable = false; w._noCycle = true; return c; };
  const torches = (col, n, d = 5) => { const list = []; for (const poly of P.paths) for (let k = 0; k < poly.length - 1; k++) { const a = poly[k], c = poly[k + 1]; const len = Math.hypot(c[0] - a[0], c[1] - a[1]); for (let t = 4; t < len; t += 12) for (const sd of [-1, 1]) { if (list.length >= n) break; const nx = -(c[1] - a[1]) / len, nz = (c[0] - a[0]) / len; const x = a[0] + (c[0] - a[0]) * t / len + nx * sd * d, z = a[1] + (c[1] - a[1]) * t / len + nz * sd * d; list.push([x, H(x, z), z]); } }
    thin('tPost', B.MeshBuilder.CreateCylinder('tPost', { height: 1.6, diameterTop: 0.1, diameterBottom: 0.16, tessellation: 6 }, s), pbr('tPostM', { color: '#3a2a1a', rough: 0.8 }), list.map(p => M(p[0], p[1] + 0.8, p[2])), root);
    thin('tFlame', B.MeshBuilder.CreateSphere('tFlame', { diameter: 0.34, segments: 6 }, s), glowMat('tFlameM' + b, col, 2.6), list.map(p => M(p[0], p[1] + 1.75, p[2], 1, 0, 1.5)), root); return list; };
  const water = (y, col, size = 360) => { const wm = B.MeshBuilder.CreateGround('bWater', { width: size, height: size, subdivisions: 1 }, s); wm.position.set(0, y, 80); wm.material = waterMat('bWaterM' + b, col); wm.parent = root; wm.isPickable = false; w.updaters.push(dt => { wm.material.bumpTexture.uOffset += dt * 0.02; wm.material.bumpTexture.vOffset += dt * 0.012; }); w.waterY = y; return wm; };
  const rocks = (n, mat, sz = 1.2, minD = 4, maxD = 30) => scatter(n, minD, maxD, (x, z) => w.rock(x, z, sz * (0.5 + r()), { mat }));

  if (b === 'forest') { trees([{ pine: 1, h: 18, r: 4.2 }, { pine: 1, h: 14, r: 3.4 }, { h: 16, crown: 5.6, trunk: 1.1, leaf: R.leaf[0] }, { h: 12, crown: 4.4, leaf: R.leaf[1] }], lite ? 170 : 320, 6);
    rocks(lite ? 14 : 24, pbr('mossRock', { tex: Tex.moss(s), uv: 2, rough: 0.95 })); }
  if (b === 'jungle') { // palms + broad leaves + hanging vines
    const trunkM = pbr('palmTrunk', { color: '#6a4a2a', rough: 0.9 }), frondM = pbr('palmFrond', { color: R.leaf[0], rough: 0.7, backface: false }); const tr = [], fr = [], big = [];
    scatter(lite ? 70 : 130, 6, 40, (x, z) => { const y = H(x, z), h = 7 + r() * 6, lean = (r() - 0.5) * 0.4; tr.push(MR(x, y + h / 2, z, 1, h, 1, r() * 6, lean)); for (let k = 0; k < 7; k++) fr.push(MR(x + Math.sin(lean) * h * 0.5, y + h, z, 1, 1, 1, k * 0.9 + r(), 0.5 + r() * 0.3)); });
    scatter(lite ? 80 : 160, 2.5, 14, (x, z) => big.push(MR(x, H(x, z) + 0.5, z, 1 + r(), 1 + r(), 1 + r(), r() * 6, 0.9)));
    const t = B.MeshBuilder.CreateCylinder('palmT', { height: 1, diameterTop: 0.35, diameterBottom: 0.6, tessellation: 7 }, s); thin('palmT', t, trunkM, tr, root);
    const f = B.MeshBuilder.CreatePlane('palmF', { width: 1.2, height: 5.5, sideOrientation: B.Mesh.DOUBLESIDE }, s); f.bakeTransformIntoVertices(B.Matrix.Translation(0, 2.6, 0)); thin('palmF', f, frondM, fr, root);
    const lf = B.MeshBuilder.CreateDisc('bigLeaf', { radius: 0.9, tessellation: 8, sideOrientation: B.Mesh.DOUBLESIDE }, s); lf.scaling.x = 0.55; lf.bakeCurrentTransformIntoVertices(); thin('bigLeaf', lf, pbr('bigLeafM', { color: R.leaf[2], rough: 0.6, backface: false }), big, root);
    w.particles('motes', { emitter: V3(0, 1.4, 70), box: [50, 3, 90], cap: 160, rate: 26, c1: '#ffe36aff', c2: '#9aff7aaa', minSize: 0.05, maxSize: 0.1 }); }
  if (b === 'lake') { const wy = H(P.rest.x, P.rest.z) - 0.6; water(wy, '#2a6a8a');
    trees([{ h: 12, crown: 4.6, leaf: R.leaf[0] }, { h: 9, crown: 3.8, leaf: R.leaf[1] }, { pine: 1, h: 13, r: 3.2 }], lite ? 80 : 150, 7);
    const reeds = []; scatter(lite ? 120 : 260, 4, 22, (x, z) => { const y = H(x, z); if (y > wy + 0.6 || y < wy - 1.2) return; for (let k = 0; k < 4; k++) reeds.push(M(x + (r() - 0.5), wy + 0.5, z + (r() - 0.5), 1, r() * 6, 1 + r())); });
    thin('reeds', B.MeshBuilder.CreateCylinder('reed', { height: 1.4, diameterTop: 0.02, diameterBottom: 0.06, tessellation: 4 }, s), pbr('reedM', { color: '#6a8a3a', rough: 0.9 }), reeds, root);
    const pads = []; for (let k = 0; k < 40; k++) { const x = -P.side * (14 + r() * 30), z = r() * 170; if (H(x, z) < wy - 0.5) pads.push(M(x, wy + 0.03, z, 0.6 + r() * 0.5, r() * 6, 1)); }
    thin('pads', B.MeshBuilder.CreateDisc('pad', { radius: 0.6, tessellation: 10 }, s), pbr('padM', { color: '#3a8a3a', rough: 0.6 }), pads.map(m => m.multiply(B.Matrix.RotationX(Math.PI / 2))), root);
    const dock = own(B.MeshBuilder.CreateBox('dock', { width: 2, height: 0.25, depth: 9 }, s), pbr('dockM', { tex: Tex.wood ? Tex.wood(s) : null, color: '#8a6a4a', rough: 0.85 }), -P.side * 10, wy + 0.4, P.rest.z + 6); dock.rotation.y = Math.PI / 2; }
  if (b === 'desert' || b === 'pyramid') { const sandRock = pbr('sandRock', { tex: Tex.stone(s), uv: 1.2, color: '#e0b884', rough: 0.95 });
    const cact = []; scatter(lite ? 40 : 80, 5, 40, (x, z) => cact.push(M(x, H(x, z) + 1.4, z, 1, r() * 6, 1 + r() * 0.8)));
    const cm = B.MeshBuilder.CreateCylinder('cactus', { height: 2.8, diameter: 0.45, tessellation: 8 }, s); const arm = B.MeshBuilder.CreateCylinder('arm', { height: 1.1, diameter: 0.3, tessellation: 6 }, s); arm.position.set(0.45, 0.3, 0); arm.rotation.z = 0.0; const arm2 = arm.clone(); arm2.position.set(-0.4, 0.6, 0);
    const cactus = B.Mesh.MergeMeshes([cm, arm, arm2], true); thin('cact', cactus, pbr('cactM', { color: '#4a7a3a', rough: 0.8 }), cact, root);
    rocks(lite ? 16 : 30, sandRock, 1.6, 6, 40);
    w.particles('mist', { emitter: V3(0, 0.3, 70), box: [60, 0.6, 90], cap: 40, rate: 4, c1: '#ffe0b018', c2: '#ffffff0c', minSize: 3, maxSize: 6, life: [6, 10] });
    if (b === 'pyramid') { const pm = pbr('pyrM', { tex: Tex.stone(s), uv: 6, color: '#e8c890', rough: 0.9 }); const capM = glowMat('pyrCap', '#ffd25a', 1.8);
      const spots = [[-P.side * 60, 120, 46], [-P.side * 95, 60, 64], [P.side * 80, 170, 38], [P.side * 70, 20, 30]];
      for (const [x, z, sz] of spots) { const p = own(B.MeshBuilder.CreateCylinder('pyramid', { height: sz * 0.66, diameterTop: 0, diameterBottom: sz * 1.41, tessellation: 4 }, s), pm, x, H(x, z) + sz * 0.33 - 1, z); p.rotation.y = Math.PI / 4; const c = own(B.MeshBuilder.CreateCylinder('pyrCap', { height: sz * 0.08, diameterTop: 0, diameterBottom: sz * 0.17, tessellation: 4 }, s), capM, x, H(x, z) + sz * 0.62, z); c.rotation.y = Math.PI / 4; w.addCircle(x, z, sz * 0.6); }
      scatter(lite ? 6 : 10, 4, 12, (x, z) => { const h = 6 + r() * 3; own(B.MeshBuilder.CreateCylinder('obel', { height: h, diameterTop: 0.4, diameterBottom: 1.1, tessellation: 4 }, s), pm, x, H(x, z) + h / 2, z); w.addCircle(x, z, 0.7); }); } }
  if (b === 'pyramidIn' || b === 'landmark' || b === 'underground' || b === 'sewer') {
    const wallCol = { pyramidIn: '#a8844e', landmark: '#d8ccbc', underground: '#3a3640', sewer: '#3e4436' }[b]; ceiling(wallCol, b === 'landmark' ? 20 : 16);
    torches(b === 'sewer' ? '#9aff6a' : b === 'underground' ? '#6af0ff' : '#ffb04a', lite ? 30 : 60, b === 'landmark' ? 6 : 4.5);
    const wallM = pbr('wallM' + b, { tex: b === 'sewer' || b === 'landmark' ? (Tex.brick ? Tex.brick(s) : Tex.stone(s)) : Tex.stone(s), uv: 3, color: wallCol, rough: 0.9 });
    if (b === 'pyramidIn') { const glyph = artTex('glyphs', 256, (c, n) => { c.fillStyle = '#00000000'; c.clearRect(0, 0, n, n); c.strokeStyle = '#ffd27a'; c.lineWidth = 4; for (let i = 0; i < 18; i++) { const x = 20 + (i % 6) * 38, y = 30 + Math.floor(i / 6) * 70; c.beginPath(); if (i % 3 === 0) c.arc(x, y, 12, 0, 6.3); else if (i % 3 === 1) { c.moveTo(x - 12, y + 14); c.lineTo(x, y - 14); c.lineTo(x + 12, y + 14); c.closePath(); } else { c.moveTo(x, y - 16); c.lineTo(x, y + 16); c.moveTo(x - 10, y - 6); c.lineTo(x + 10, y - 6); } c.stroke(); } }, true);
      const gm = spriteMat('glyphM', glyph, '#ffd27a', 1.2, false); const gl = []; scatter(lite ? 14 : 26, 9, 13, (x, z) => gl.push(MR(x, H(x, z) + 2.6, z, 3, 3, 1, r() * 6)));
      thin('glyphs', B.MeshBuilder.CreatePlane('glyph', { size: 1, sideOrientation: B.Mesh.DOUBLESIDE }, s), gm, gl, root);
      const sar = []; scatter(8, 4, 10, (x, z) => sar.push(M(x, H(x, z) + 0.5, z, 1, r() * 6))); thin('sarc', B.MeshBuilder.CreateBox('sarc', { width: 1, height: 1, depth: 2.4 }, s), pbr('sarcM', { color: '#d8a83a', metal: 0.8, rough: 0.3 }), sar, root);
      const col = []; scatter(lite ? 24 : 40, 5, 11, (x, z) => col.push(M(x, H(x, z) + 7, z, 1))); thin('pcol', B.MeshBuilder.CreateBox('pcol', { width: 1.4, height: 14, depth: 1.4 }, s), wallM, col, root); }
    if (b === 'landmark') { const marble = pbr('marbleM', { color: '#efe6da', metal: 0.05, rough: 0.18, env: 1.2 }); const gold = pbr('goldM', { color: '#e8b84a', metal: 0.9, rough: 0.25 });
      const cols = []; for (const poly of [P.paths[0], P.paths[3]]) for (let k = 0; k < poly.length - 1; k++) { const a = poly[k], c = poly[k + 1]; const len = Math.hypot(c[0] - a[0], c[1] - a[1]); const nx = -(c[1] - a[1]) / len, nz = (c[0] - a[0]) / len; for (let t = 0; t < len; t += 7) for (const sd of [-1, 1]) { const x = a[0] + (c[0] - a[0]) * t / len + nx * sd * 7.5, z = a[1] + (c[1] - a[1]) * t / len + nz * sd * 7.5; if (!clear(x, z)) cols.push([x, H(x, z), z]); } }
      thin('lcol', B.MeshBuilder.CreateCylinder('lcol', { height: 18, diameter: 1.4, tessellation: 14 }, s), marble, cols.map(p => M(p[0], p[1] + 9, p[2])), root); cols.forEach(p => w.addCircle(p[0], p[2], 0.75));
      thin('lcap', B.MeshBuilder.CreateBox('lcap', { width: 2, height: 0.6, depth: 2 }, s), gold, cols.map(p => M(p[0], p[1] + 17.8, p[2])), root);
      const ch = []; for (let z = 10; z < 170; z += 22) ch.push(M(0, 15, z)); thin('chand', B.MeshBuilder.CreateTorus('chand', { diameter: 3, thickness: 0.25, tessellation: 20 }, s), glowMat('chandM', '#ffe2a0', 2.2), ch, root);
      const art = []; scatter(lite ? 10 : 18, 10, 13, (x, z) => art.push(MR(x, H(x, z) + 4, z, 2.6, 3.4, 1, r() * 6))); thin('paint', B.MeshBuilder.CreatePlane('paint', { size: 1, sideOrientation: B.Mesh.DOUBLESIDE }, s), pbr('paintM', { tex: Tex.stone(s), color: '#7a4a6a', rough: 0.7 }), art, root); }
    if (b === 'underground') { const stal = [], up = [], cry = []; scatter(lite ? 60 : 120, 4, 16, (x, z) => stal.push(M(x, H(x, z) + 1.2, z, 0.6 + r(), r() * 6, 1 + r() * 1.5)));
      for (let k = 0; k < (lite ? 50 : 100); k++) { const x = (r() - 0.5) * 120, z = r() * 180; up.push(B.Matrix.Compose(V3(0.8 + r(), 1 + r() * 2, 0.8 + r()), B.Quaternion.RotationAxis(V3(1, 0, 0), Math.PI), V3(x, 15, z))); }
      scatter(lite ? 30 : 60, 3, 12, (x, z) => cry.push(MR(x, H(x, z) + 0.5, z, 0.4, 1 + r(), 0.4, r() * 6, (r() - 0.5) * 0.6)));
      const cone = () => B.MeshBuilder.CreateCylinder('stal', { height: 2.4, diameterTop: 0, diameterBottom: 1, tessellation: 7 }, s); const rockM = pbr('caveRock', { tex: Tex.stone(s), uv: 1, color: '#4a4452', rough: 0.95 });
      thin('stal', cone(), rockM, stal, root); thin('stalUp', cone(), rockM, up, root); thin('cry', B.MeshBuilder.CreateCylinder('cry', { height: 1.6, diameterTop: 0, diameterBottom: 0.5, tessellation: 5 }, s), glowMat('cryM', R.accent, 1.8), cry, root);
      const mush = []; scatter(lite ? 30 : 60, 2, 9, (x, z) => mush.push(M(x, H(x, z) + 0.2, z, 0.5 + r() * 0.4))); thin('cmush', B.MeshBuilder.CreateSphere('cmush', { diameter: 1, slice: 0.5, segments: 6 }, s), glowMat('cmushM', '#ff7ad8', 1.4), mush, root); }
    if (b === 'sewer') { const sl = []; const poly = P.paths[3]; for (let k = 0; k < poly.length - 1; k++) { const a = poly[k], c = poly[k + 1]; const len = Math.hypot(c[0] - a[0], c[1] - a[1]); const nx = -(c[1] - a[1]) / len, nz = (c[0] - a[0]) / len; for (let t = 0; t < len; t += 4) { const x = a[0] + (c[0] - a[0]) * t / len + nx * 4.2, z = a[1] + (c[1] - a[1]) * t / len + nz * 4.2; sl.push(MR(x, H(x, z) + 0.08, z, 2.8, 1, 4.6, Math.atan2(c[0] - a[0], c[1] - a[1]))); } }
      thin('sludge', B.MeshBuilder.CreateGround('sludge', { width: 1, height: 1 }, s), glowMat('sludgeM', '#5aff3a', 0.7, 0.85), sl, root);
      const pipes = []; scatter(lite ? 30 : 60, 8, 13, (x, z) => pipes.push(MR(x, H(x, z) + 3 + r() * 6, z, 1, 14, 1, r() * 6, Math.PI / 2))); thin('pipes', B.MeshBuilder.CreateCylinder('pipe', { height: 1, diameter: 0.7, tessellation: 10 }, s), pbr('pipeM', { color: '#5a5a4a', metal: 0.6, rough: 0.5 }), pipes, root);
      const gr = []; scatter(12, 3, 8, (x, z) => gr.push(M(x, H(x, z) + 0.04, z, 1.4))); thin('grate', B.MeshBuilder.CreateBox('grate', { width: 1, height: 0.06, depth: 1 }, s), pbr('grateM', { color: '#2a2a26', metal: 0.8, rough: 0.4 }), gr, root);
      w.particles('mist', { emitter: V3(0, 0.3, 70), box: [20, 0.6, 90], cap: 50, rate: 6, c1: '#9aff7a18', c2: '#ffffff0c', minSize: 2, maxSize: 4, life: [5, 9] }); } }
  if (b === 'spirit') { // pale ghost trees, floating stones and lanterns, wisp motes
    trees([{ h: 13, crown: 4.6, leaf: R.leaf[0] }, { h: 10, crown: 3.8, leaf: R.leaf[1] }, { h: 8, crown: 3.2, leaf: R.leaf[2] }], lite ? 90 : 170, 6.5);
    const fl = []; for (let k = 0; k < (lite ? 30 : 60); k++) { const x = (r() - 0.5) * 120, z = r() * 180; fl.push([x, H(x, z) + 4 + r() * 8, z, 0.6 + r() * 1.6]); }
    const stones = B.MeshBuilder.CreateIcoSphere('fstone', { radius: 1, subdivisions: 1 }, s); const sm = pbr('spiritStone', { color: '#8aa8b8', rough: 0.7, emissive: '#8ff4ff', ei: 0.15 }); thin('fstone', stones, sm, fl.map(p => M(p[0], p[1], p[2], p[3])), root);
    w.updaters.push(dt => { root.getChildMeshes().forEach(m => { if (m.name === 'fstone') m.position.y = Math.sin(G.time * 0.6) * 0.5; }); });
    const lan = []; scatter(lite ? 30 : 60, 3, 18, (x, z) => lan.push(M(x, H(x, z) + 2 + r() * 3, z, 0.35))); thin('slan', B.MeshBuilder.CreateSphere('slan', { diameter: 1, segments: 6 }, s), glowMat('slanM', '#bff8ff', 2), lan, root);
    w.particles('motes', { emitter: V3(0, 1.6, 70), box: [50, 4, 90], cap: 220, rate: 40, c1: '#bff8ffff', c2: '#ffffffaa', minSize: 0.05, maxSize: 0.12 }); }
  if (b === 'mirror') { // glass mirror world: polished floor, mirror slabs, crystal shards
    const glass = pbr('mirrorGlass', { color: '#e8ecff', metal: 1, rough: 0.03, env: 2.2, unique: true }); const crys = pbr('mirrorCrys', { color: '#c8d4ff', metal: 0.6, rough: 0.05, alpha: 0.7, env: 2, emissive: R.accent, ei: 0.1 });
    if (w.ground && w.ground.material) { w.ground.material.metallic = 0.85; w.ground.material.roughness = 0.08; w.ground.material.environmentIntensity = 1.6; }
    const slabs = []; scatter(lite ? 30 : 60, 5, 30, (x, z) => { const h = 3 + r() * 7; slabs.push(MR(x, H(x, z) + h / 2, z, 2 + r() * 2, h, 0.25, r() * 6)); w.addCircle(x, z, 1.2); });
    thin('slab', B.MeshBuilder.CreateBox('slab', { size: 1 }, s), glass, slabs, root);
    const sh = []; scatter(lite ? 60 : 120, 2.5, 20, (x, z) => sh.push(MR(x, H(x, z) + 0.6, z, 0.4, 1 + r() * 2, 0.4, r() * 6, (r() - 0.5) * 0.8))); thin('shard', B.MeshBuilder.CreateCylinder('shard', { height: 1.6, diameterTop: 0, diameterBottom: 0.6, tessellation: 4 }, s), crys, sh, root); }
  if (b === 'nebula') { // space: swirling nebulas, supernovas, asteroids
    const neb = []; const cols = [['#c07aff', '#ff6ad0'], ['#6ad8ff', '#7a6aff'], ['#ff8a5a', '#ff4a9a']];
    for (let k = 0; k < 3; k++) { const p = B.MeshBuilder.CreatePlane('nebula', { size: 300 + k * 60 }, s); p.material = spriteMat('nebM' + k, nebulaTex(k, cols[k][0], cols[k][1]), '#ffffff', 1.2, false); p.material.useAlphaFromDiffuseTexture = true; p.material.disableDepthWrite = true; p.material.fogEnabled = false;
      p.position.set([-260, 220, 40][k], 90 + k * 30, [200, 140, 380][k]); p.billboardMode = B.Mesh.BILLBOARDMODE_ALL; p.parent = root; p.isPickable = false; neb.push(p); }
    w.updaters.push(dt => neb.forEach((p, k) => { p.rotation.z += dt * (0.01 + k * 0.006) * (k % 2 ? -1 : 1); }));
    const nova = B.MeshBuilder.CreateSphere('supernova', { diameter: 1, segments: 12 }, s); nova.material = glowMat('novaM', '#fff0d0', 3, 0.9); nova.material.fogEnabled = false; nova.parent = root; nova.isPickable = false; let nt = 4 + r() * 6, nx = 0;
    w.updaters.push(dt => { nt -= dt; if (nt <= 0) { nt = 14 + Math.random() * 12; nx = 1; nova.position.set((Math.random() - 0.5) * 500, 80 + Math.random() * 120, 300 + Math.random() * 100); nova.material.emissiveColor = B.Color3.FromHexString(['#fff0d0', '#ffb0f0', '#b0e0ff'][Math.floor(Math.random() * 3)]).scale(3); }
      if (nx > 0) { nx += dt * 0.5; const k = Math.min(1, nx - 1); nova.scaling.setAll(6 + k * 70); nova.visibility = 1 - k; if (k >= 1) nx = 0; } nova.setEnabled(nx > 0); });
    const ast = []; for (let k = 0; k < (lite ? 40 : 80); k++) { const a = r() * 6.28, d = 40 + r() * 90; ast.push(MR(Math.cos(a) * d, -6 + r() * 40, 80 + Math.sin(a) * d, 1 + r() * 4, 1 + r() * 3, 1 + r() * 4, r() * 6, r() * 3)); }
    thin('ast', B.MeshBuilder.CreateIcoSphere('ast', { radius: 1, subdivisions: 1 }, s), pbr('astM', { tex: Tex.stone(s), color: '#6a6078', rough: 0.9 }), ast, root);
    const cry = []; scatter(lite ? 30 : 60, 3, 14, (x, z) => cry.push(MR(x, H(x, z) + 0.5, z, 0.4, 1 + r() * 1.4, 0.4, r() * 6, (r() - 0.5) * 0.6))); thin('ncry', B.MeshBuilder.CreateCylinder('ncry', { height: 1.6, diameterTop: 0, diameterBottom: 0.5, tessellation: 5 }, s), glowMat('ncryM', R.accent, 1.8), cry, root); }
  if (b === 'water') { const wy = H(P.rest.x, P.rest.z) - 0.8; water(wy, '#1f6aa0', 500);
    const buoys = []; scatter(30, 6, 30, (x, z) => { if (H(x, z) < wy) buoys.push(M(x, wy + 0.3, z, 0.7)); }); thin('buoy', B.MeshBuilder.CreateSphere('buoy', { diameter: 1, segments: 8 }, s), pbr('buoyM', { color: '#ff5a4a', rough: 0.5 }), buoys, root);
    rocks(lite ? 20 : 36, pbr('seaRock', { tex: Tex.stone(s), uv: 1.2, color: '#6a6a70', rough: 0.9 }), 2, 8, 40);
    const lx = -P.side * 34, lz = 120; own(B.MeshBuilder.CreateCylinder('lighthouse', { height: 18, diameterTop: 2.2, diameterBottom: 3.6, tessellation: 16 }, s), pbr('lhM', { color: '#f4f0ea', rough: 0.6 }), lx, wy + 9, lz); own(B.MeshBuilder.CreateSphere('lhLamp', { diameter: 2.4, segments: 10 }, s), glowMat('lhLampM', '#fff2b0', 2.6), lx, wy + 19, lz);
    trees([{ h: 9, crown: 3.4, leaf: R.leaf[0] }], lite ? 20 : 40, 4, 9); }
  if (b === 'trailer') trailerProps(w, L, P, H, clear, r, root);
  // fresno: the real street map is built in realms.js buildLevel (js/fresno.js)
  return root;
}
