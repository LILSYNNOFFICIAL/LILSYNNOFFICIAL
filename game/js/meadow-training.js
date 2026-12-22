// Level 0 training pieces (README 6.15 lessons 10, 11, 17; owner brief 2026-12-05 "keep going"), added 2026-12-05 by Hark:
// vine wall to climb, a low stone culvert to crawl through, and the two-stones-and-a-lever puzzle grove.
// Content only from the README lesson list; no new story.
// Art pass 2026-12-05 (Hark, dev-art): faceted rock outcrop with an ivy face, stone culvert through an earth bank,
// rune boulders / engraved plates / iron lever / lantern posts. Static parts share a few materials so
// world.mergeStatic folds them into a handful of draw calls; everything that moves is metadata.dynamic.
import { G, Tex, pbr, glowMat, addShadowCaster, fbm2 } from './gfx.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const TRAIN = {
  vine: V3(19.5, 0, 23.5), crawl: V3(14, 0, 20), grove: V3(-13, 0, 11),
  plates: [V3(-15, 0, 12.5), V3(-11, 0, 12.5)], stones: [V3(-16.8, 0, 9.2), V3(-9.4, 0, 9.6)], lever: V3(-13, 0, 15),
};
export const TRAIN_CLEAR = [[11.5, 17.5, 23.5, 27], [-19, 6, -7, 17]];

// ---------- shared art helpers (also used by meadow-property.js) ----------
// own named canvas textures (never the shared Tex.* objects, whose uv settings leak to every user); rebuilt after a level teardown
const ownTex = {};
export function artTex(name, size, draw, alpha = false) {
  const c = ownTex[name]; if (c && !c._rthDead) return c;
  const t = new B.DynamicTexture(name, { width: size, height: size }, G.scene, true);
  const ctx = t.getContext(); draw(ctx, size); t.hasAlpha = alpha; t.update(true);
  t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 4;
  t.onDisposeObservable.addOnce(() => { t._rthDead = true; if (ownTex[name] === t) delete ownTex[name]; });
  ownTex[name] = t; return t;
}
// deterministic random so the dressing is the same every boot
export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// chunky faceted stone block: an icosphere pushed out to a rounded box, then fbm-dented. Low-poly stylised look,
// vertices are per-face so the facets shade flat. w/h/d are full sizes; round 0 = box, 1 = ellipsoid.
export function rockBlock(name, w, h, d, o = {}) {
  const m = B.MeshBuilder.CreateIcoSphere(name, { radius: 1, subdivisions: o.sub ?? 2 }, G.scene);
  const p = m.getVerticesData('position'); const seed = o.seed ?? 7, r = o.round ?? 0.35, nz = o.noise ?? 0.1;
  for (let j = 0; j < p.length; j += 3) {
    const l = Math.hypot(p[j], p[j + 1], p[j + 2]) || 1; const dx = p[j] / l, dy = p[j + 1] / l, dz = p[j + 2] / l;
    let k = (1 / Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz))) * (1 - r) + r;
    k *= 1 + (fbm2(dx * 2.2 + seed, dy * 2.2 + dz * 1.9 + seed * 0.37, 3, 3) - 0.5) * nz * 2;
    if (o.flatTop && dy > 0.55) k = Math.min(k, 1 / dy); // keep a level top (walkable caps)
    p[j] = dx * k * w / 2; p[j + 1] = dy * k * h / 2; p[j + 2] = dz * k * d / 2;
  }
  m.setVerticesData('position', p); m.createNormals(false);
  if (o.uv) { const uv = m.getVerticesData('uv'); for (let i = 0; i < uv.length; i++) uv[i] *= o.uv; m.setVerticesData('uv', uv); }
  m.receiveShadows = true; return m;
}
// ground-hugging patch (leaf litter etc.): a subdivided square whose vertices follow the terrain
export function groundPatch(name, x, z, size, H, mat, lift = 0.03, rot = 0) {
  const g = B.MeshBuilder.CreateGround(name, { width: size, height: size, subdivisions: 6, updatable: false }, G.scene);
  const p = g.getVerticesData('position'); const c = Math.cos(rot), s = Math.sin(rot);
  for (let j = 0; j < p.length; j += 3) { const lx = p[j], lz = p[j + 2]; const wx = x + lx * c - lz * s, wz = z + lx * s + lz * c; p[j] = wx; p[j + 1] = H(wx, wz) + lift; p[j + 2] = wz; }
  g.setVerticesData('position', p); g.createNormals(false); g.material = mat; g.isPickable = false; g.receiveShadows = true; return g;
}
const leafCols = ['#d2541c', '#e0781e', '#b8281e', '#e8a52a', '#8e1730', '#c4621a', '#a8461c'];
export function litterMat() {
  const t = artTex('trainLitterTex', 256, (c, S) => { c.clearRect(0, 0, S, S); const R = rng(41);
    for (let i = 0; i < 1100; i++) { const x = R() * S, y = R() * S; const dc = Math.hypot(x - S / 2, y - S / 2) / (S / 2); if (R() < dc * dc * 1.1) continue; // thins out to the edge
      c.save(); c.translate(x, y); c.rotate(R() * 6.28); c.fillStyle = leafCols[(R() * leafCols.length) | 0]; c.globalAlpha = 0.9; c.filter = 'brightness(' + (0.7 + R() * 0.3) + ')'; const l = 2.5 + R() * 3;
      c.beginPath(); c.ellipse(0, 0, l, l * 0.55, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(60,30,10,.5)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-l, 0); c.lineTo(l, 0); c.stroke(); c.restore(); } }, true);
  const m = pbr('trainLitter', { tex: t, rough: 0.9 }); m.useAlphaFromAlbedoTexture = true; m.transparencyMode = B.PBRMaterial.PBRMATERIAL_ALPHATEST; m.alphaCutOff = 0.4; return m;
}
export function grassMat() {
  const m = pbr('trainGrass', { tex: Tex.grassBlade(G.scene), color: '#b9c27a', rough: 0.9, backface: false }); // shared blade texture: no uv change
  m.useAlphaFromAlbedoTexture = true; m.transparencyMode = B.PBRMaterial.PBRMATERIAL_ALPHATEST; m.alphaCutOff = 0.45; return m;
}
// crossed-quad grass tuft
export function tuft(x, y, z, size, mat, seed) { const a = B.MeshBuilder.CreatePlane('tuft', { width: size, height: size * 0.8 }, G.scene); const b = a.clone('tuft'); b.rotation.y = Math.PI / 2;
  const t = B.Mesh.MergeMeshes([a, b], true); t.position.set(x, y + size * 0.38, z); t.rotation.y = seed * 2.3; t.material = mat; t.isPickable = false; return t; }

export function buildTraining(w, H) {
  const s = G.scene; const root = new B.TransformNode('training', s); root.parent = w.root;
  const rock = pbr('trainRock', { tex: Tex.stone(s).clone(), uv: 1.4, color: '#d8c6b0', rough: 0.92 }); // own texture clone (file texture: clones fine)
  const moss = pbr('trainSod', { tex: Tex.stone(s).clone(), uv: 2, color: '#93a06a', rough: 0.97 }); // sage sod: grey grain tinted to sit with the terrain (moss tex read neon olive)
  const earth = moss; // leaf-brown bank, matches the autumn floor
  const wood = pbr('houseWoodDark');
  const iron = pbr('trainIron', { color: '#34302d', metal: 0.75, rough: 0.5 });
  const litter = litterMat(), grass = grassMat();
  const own = (m, x, y, z, mat) => { m.position.set(x, y, z); m.material = mat; m.parent = root; return m; };
  const box = (n, wd, h, d, m, x, y, z) => { const b = B.MeshBuilder.CreateBox(n, { width: wd, height: h, depth: d }, s); b.position.set(x, y, z); b.material = m; b.parent = root; b.receiveShadows = true; return b; };
  const R = rng(1205);

  // ---- lesson 10: vine wall (3.4 m rock outcrop, ivy-covered climbable south face; walkable mossy top, jump off anywhere) ----
  const V = TRAIN.vine, vy = H(V.x, V.z), hw = 2.6, hd = 1.6, ht = 3.4;
  // layered strata on the climb side, big rounded masses behind and at the flanks (all one material -> one merged mesh)
  const strata = [[5.5, 1.5, 1.5, 0, 0.35, -0.82, 0.3], [5.1, 1.2, 1.45, 0.12, 1.55, -0.86, 0.25], [5.3, 1.15, 1.5, -0.1, 2.62, -0.83, 0.3]];
  strata.forEach(([a, b, c, dx, y, dz, rd], i) => own(rockBlock('vineStrata', a, b, c, { seed: 3 + i * 5, round: rd, noise: 0.07, uv: 2 }), V.x + dx, vy + y, V.z + dz, rock));
  for (const [a, b, c, dx, y, dz, sd] of [[3.0, 3.5, 1.9, -1.15, 1.35, 0.55, 21], [2.9, 3.2, 2.0, 1.25, 1.25, 0.45, 27], [1.1, 2.9, 2.9, -2.15, 1.1, 0.05, 33], [1.1, 2.6, 2.8, 2.15, 0.95, -0.05, 39], [1.6, 1.2, 1.2, 2.55, 0.25, 1.2, 45], [1.4, 1.0, 1.3, -2.6, 0.2, 1.3, 51]])
    own(rockBlock('vineRock', a, b, c, { seed: sd, round: 0.45, noise: 0.12, uv: 2 }), V.x + dx, vy + y, V.z + dz, rock);
  for (let i = 0; i < 5; i++) { const sz = 0.35 + R() * 0.3; const side = i % 2 ? 1 : -1; own(rockBlock('vineRubble', sz * 1.3, sz, sz, { seed: 60 + i, round: 0.5, noise: 0.15, sub: 1 }), V.x + side * (2.3 + R() * 0.6), vy + sz * 0.25, V.z - hd - 0.1 - R() * 0.5, rock); }
  // mossy cap: level top so the walkable surface matches the collision top
  own(rockBlock('vineCap', hw * 2 - 0.1, 0.3, hd * 2 - 0.05, { seed: 71, round: 0.6, noise: 0.06, flatTop: true }), V.x, vy + ht - 0.1, V.z + 0.05, moss);
  // silhouette breakers: tall crags at the back corners (standable), slanted buttresses beside the climb face (outside x0..x1)
  for (const [dx, dz, a, b, c, top, sd, ry] of [[-1.9, 1.35, 1.5, 4.6, 1.3, 4.3, 401, 0.3], [1.6, 1.45, 1.8, 4.1, 1.2, 3.95, 402, -0.25], [0.2, 1.75, 1.6, 3.7, 1.0, 3.6, 403, 0.1]]) {
    const cr = own(rockBlock('vineCrag', a, b, c, { seed: sd, round: 0.4, noise: 0.14 }), V.x + dx, vy + top - b / 2, V.z + dz, rock); cr.rotation.y = ry; w.addCircle(V.x + dx, V.z + dz, Math.min(a, c) * 0.4, vy + top - 0.15); }
  for (const sx of [-1, 1]) { const bt = own(rockBlock('vineButtress', 1.0, 2.9, 1.4, { seed: 410 + sx, round: 0.45, noise: 0.12 }), V.x + sx * 2.75, vy + 1.0, V.z - hd + 0.35, rock); bt.rotation.set(0.12, sx * 0.4, -sx * 0.12); w.addCircle(V.x + sx * 2.85, V.z - hd + 0.35, 0.55); }
  w.addBox(V.x, V.z, hw, hd, 0, vy + ht, true);
  w.climbFaces = w.climbFaces || []; w.climbFaces.push({ x0: V.x - hw + 0.3, x1: V.x + hw - 0.3, z: V.z - hd, dir: 1, top: vy + ht });
  // ivy: a hand-drawn curtain (two offset layers) + leaf clusters standing off the rock + strands spilling over the top lip
  const ivyTex = artTex('trainIvyTex', 512, (c, S) => { c.clearRect(0, 0, S, S); const Q = rng(77); const greens = ['#3f9a35', '#5cb043', '#2e7d2c', '#4ea83a', '#6fbf4a', '#367f2a'];
    for (let k = 0; k < 11; k++) { let x = (k + 0.5) / 11 * S + (Q() - 0.5) * 24, y = -10; const end = S * (0.45 + Q() * 0.6); const pts = []; while (y < end) { pts.push([x, y]); y += 13; x += (Q() - 0.5) * 14; }
      c.strokeStyle = '#4a3a22'; c.lineWidth = 3; c.beginPath(); pts.forEach(([a, b], i) => i ? c.lineTo(a, b) : c.moveTo(a, b)); c.stroke();
      for (const [a, b] of pts) for (let n = 0; n < (b < S * 0.3 ? 4 : 2); n++) { const lx = a + (Q() - 0.5) * 26, ly = b + (Q() - 0.5) * 14, r = 6 + Q() * 6; c.save(); c.translate(lx, ly); c.rotate((Q() - 0.5) * 1.6);
        c.fillStyle = Q() < 0.06 ? ['#c4521c', '#d9a02a'][(Q() * 2) | 0] : greens[(Q() * greens.length) | 0];
        c.beginPath(); c.moveTo(0, r * 0.9); c.quadraticCurveTo(-r * 1.2, r * 0.2, -r * 0.8, -r * 0.4); c.quadraticCurveTo(-r * 0.3, -r * 0.3, 0, -r); c.quadraticCurveTo(r * 0.3, -r * 0.3, r * 0.8, -r * 0.4); c.quadraticCurveTo(r * 1.2, r * 0.2, 0, r * 0.9); c.fill();
        c.strokeStyle = 'rgba(20,50,15,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, r * 0.8); c.lineTo(0, -r * 0.7); c.stroke(); c.restore(); } }
    // README 204 (ivy top edge, PROPOSED polish): the leaves were clipped flat at the top of the sheet, a ruler-straight edge. Erase a ragged band (uneven depth 4-38 px) and hang a fringe of single leaves and short tendrils from it.
    c.save(); c.globalCompositeOperation = 'destination-out'; const Z = rng(404); let depth = 18; for (let x = 0; x < S; x += 6) { depth = Math.max(4, Math.min(38, depth + (Z() - 0.5) * 16)); c.fillRect(x, 0, 6, depth); } c.restore();
    for (let x = 6; x < S; x += 14 + Z() * 14) { const y = 14 + Z() * 26, r = 5 + Z() * 5; c.save(); c.translate(x, y); c.rotate((Z() - 0.5) * 1.4); c.fillStyle = greens[(Z() * greens.length) | 0]; c.beginPath(); c.moveTo(0, r * 0.9); c.quadraticCurveTo(-r * 1.2, r * 0.2, -r * 0.8, -r * 0.4); c.quadraticCurveTo(-r * 0.3, -r * 0.3, 0, -r); c.quadraticCurveTo(r * 0.3, -r * 0.3, r * 0.8, -r * 0.4); c.quadraticCurveTo(r * 1.2, r * 0.2, 0, r * 0.9); c.fill(); c.restore(); }
  }, true);
  const ivy = pbr('trainIvy', { tex: ivyTex, rough: 0.75, backface: false }); ivy.useAlphaFromAlbedoTexture = true; ivy.transparencyMode = B.PBRMaterial.PBRMATERIAL_ALPHATEST; ivy.alphaCutOff = 0.35;
  const quad = (wd, h, u0, v0, us, vs) => { const q = B.MeshBuilder.CreatePlane('ivy', { width: wd, height: h, sideOrientation: B.Mesh.DOUBLESIDE }, s); const uv = q.getVerticesData('uv'); for (let i = 0; i < uv.length; i += 2) { uv[i] = u0 + uv[i] * us; uv[i + 1] = v0 + uv[i + 1] * vs; } q.setVerticesData('uv', uv); return q; };
  const fz = V.z - hd;
  own(quad(hw * 2 - 0.4, ht + 0.1, 0, 0, 1.6, 1), V.x, vy + ht / 2 - 0.02, fz - 0.05, ivy);
  own(quad(hw * 2 - 1.4, ht - 0.6, 0.43, 0.3, 0.9, 0.85), V.x + 0.15, vy + ht / 2 + 0.25, fz - 0.1, ivy);
  const lip = own(quad(hw * 2 - 0.4, 0.7, 0.1, 0.5, 1.4, 0.25), V.x, vy + ht + 0.06, fz + 0.3, ivy); lip.rotation.x = Math.PI / 2 - 0.25; // spills over the top edge
  for (let i = 0; i < 22; i++) { const q = own(quad(0.38, 0.38, R() * 0.7, 0.75 + R() * 0.2, 0.25, 0.25), V.x - hw + 0.45 + R() * (hw * 2 - 0.9), vy + ht * 0.45 + R() * ht * 0.5, fz - 0.1 - R() * 0.12, ivy); q.rotation.set((R() - 0.5) * 0.6, (R() - 0.5) * 0.8, (R() - 0.5) * 0.8); }
  for (let i = 0; i < 6; i++) { const len = 0.8 + R() * 1.3, x = V.x + (i < 3 ? -1 : 1) * (hw - 0.05 - R() * 0.2); own(quad(0.35, len, R() * 0.6, R() * 0.3, 0.2, 0.6), x, vy + ht - len / 2 + 0.05, V.z - hd + 0.3 + R() * 2.4, ivy).rotation.y = Math.PI / 2; }
  // top: grass, leaves, and a small lookout (flat sitting stone + cairn) facing the house
  for (let i = 0; i < 9; i++) { const sz = 0.5 + R() * 0.3; const t = tuft(0, 0, 0, sz, grass, i); const [tx, ty, tz] = [V.x - hw + 0.4 + R() * (hw * 2 - 0.8), vy + ht + 0.02, V.z - hd + 0.4 + R() * (hd * 2 - 0.8)]; t.position.set(tx, ty + sz * 0.38, tz); t.parent = root; }
  const lt = B.MeshBuilder.CreateGround('vineLitter', { width: hw * 2 - 0.3, height: hd * 2 - 0.3 }, s); own(lt, V.x, vy + ht + 0.06, V.z, litter);
  own(rockBlock('vineSeat', 0.9, 0.35, 0.6, { seed: 81, round: 0.5, noise: 0.08, sub: 1 }), V.x + 1.3, vy + ht + 0.17, V.z + 0.6, rock);
  [[0.55, 0.3], [0.42, 0.25], [0.28, 0.2]].reduce((y, [d, h], i) => { own(rockBlock('cairn', d, h, d * 0.9, { seed: 90 + i, round: 0.6, noise: 0.1, sub: 1 }), V.x - 1.7, vy + ht + y + h / 2, V.z + 0.9, rock); return y + h * 0.85; }, 0.02);

  // ---- lesson 11: crawl culvert (0.9 m clearance, 4 m long along x): old stone culvert through an earth bank ----
  const C = TRAIN.crawl, cy = H(C.x, C.z), len = 4;
  const dark = pbr('trainCulvertIn', { tex: Tex.stone(s).clone(), uv: 1.2, color: '#6e6258', rough: 0.95 });
  box('culvertFloor', len + 0.4, 0.06, 1.9, dark, C.x, cy + 0.03, C.z);
  const tube = B.MeshBuilder.CreateCylinder('culvertTube', { height: len + 0.3, diameter: 1.92, tessellation: 18, cap: B.Mesh.NO_CAP, sideOrientation: B.Mesh.BACKSIDE }, s);
  tube.rotation.z = Math.PI / 2; tube.bakeCurrentTransformIntoVertices(); tube.rotation.z = 0; own(tube, C.x, cy + 0.02, C.z, dark);
  for (const sx of [-1, 1]) { const ex = C.x + sx * (len / 2 + 0.12);
    for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; const key = i === 4; const vb = own(rockBlock('voussoir', 0.5, key ? 0.42 : 0.32, key ? 0.5 : 0.42, { seed: 100 + i + sx * 20, round: 0.3, noise: 0.08, sub: 1 }), ex, cy + Math.sin(a) * 1.13, C.z + Math.cos(a) * 1.13, rock); vb.rotation.x = Math.PI / 2 - a; }
    for (const sz of [-1, 1]) own(rockBlock('headwall', 0.55, 1.35, 0.85, { seed: 130 + sx * 3 + sz, round: 0.3, noise: 0.08 }), ex + sx * 0.02, cy + 0.55, C.z + sz * 1.68, rock);
    own(rockBlock('lintel', 0.55, 0.32, 1.9, { seed: 140 + sx, round: 0.3, noise: 0.06 }), ex + sx * 0.02, cy + 1.4, C.z, rock); }
  own(rockBlock('culvertCap', len + 0.3, 0.55, 3.7, { seed: 151, round: 0.75, noise: 0.07 }), C.x, cy + 1.33, C.z, earth); // bottom stays above the 0.95 m tube crown
  for (const sz of [-1, 1]) own(rockBlock('culvertBank', len + 0.7, 1.6, 1.25, { seed: 160 + sz, round: 0.8, noise: 0.08 }), C.x, cy + 0.42, C.z + sz * 1.72, earth);
  for (let i = 0; i < 22; i++) { const sz = 0.45 + R() * 0.35; const t = tuft(0, 0, 0, sz, grass, i + 20); const side = i < 12 ? 0 : (i % 2 ? 1 : -1); const [tx, ty, tz] = [C.x - len / 2 + R() * len, side ? cy + 0.15 + R() * 0.3 : cy + 1.36 + R() * 0.12, side ? C.z + side * (2.1 + R() * 0.4) : C.z + (R() - 0.5) * 2.6]; t.position.set(tx, ty + sz * 0.38, tz); t.parent = root; }
  for (const [dx, dz, r] of [[-0.9, -0.3, 0.3], [1.0, 0.4, -0.5]]) { const p = B.MeshBuilder.CreateGround('capLitter', { width: 1.9, height: 1.8 }, s); own(p, C.x + dx, cy + 1.6, C.z + dz, litter).rotation.set(0.05, r, 0.08); }
  // a little light inside: glowing mushrooms + a warm patch on the floor (no realtime light)
  const shroom = glowMat('culvertShroom', '#ffb36a', 1.3);
  for (const [dx, sz, h] of [[-0.6, 1, 0.18], [-0.45, 1, 0.12], [0.5, -1, 0.15], [0.65, -1, 0.22]]) { const m = B.MeshBuilder.CreateSphere('shroom', { diameter: 0.16, segments: 6, slice: 0.5 }, s); m.scaling.y = 0.6; own(m, C.x + dx, cy + h, C.z + sz * 0.78, shroom); }
  // (no additive floor glow: one draw call saved; the mushrooms carry the light)
  for (const dz of [-1.3, 1.3]) w.addBox(C.x, C.z + dz, len / 2 + 0.2, 0.3, 0, cy + 1.4, true);
  w.addBox(C.x, C.z, len / 2 + 0.2, 1.0, 0, cy + 1.4, true).crawl = true; // collides unless crouching (player.js)
  w.crawlZones = w.crawlZones || []; w.crawlZones.push({ x0: C.x - len / 2 - 0.4, x1: C.x + len / 2 + 0.4, z0: C.z - 0.9, z1: C.z + 0.9 });

  // ---- lesson 17: two stones and a lever (rune boulders, engraved plates, iron lever, lantern posts) ----
  const Gc = TRAIN.grove;
  const plateTex = artTex('trainPlateTex', 256, (c, S) => { const g = c.createRadialGradient(S / 2, S / 2, 10, S / 2, S / 2, S / 2); g.addColorStop(0, '#b9ad9c'); g.addColorStop(1, '#8f8475'); c.fillStyle = g; c.fillRect(0, 0, S, S);
    const Q = rng(9); for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${Q() < 0.5 ? '60,50,40' : '230,220,200'},${0.06 + Q() * 0.08})`; c.fillRect(Q() * S, Q() * S, 2 + Q() * 3, 2 + Q() * 3); }
    c.strokeStyle = 'rgba(55,45,35,.85)'; for (const [r, lw] of [[118, 5], [96, 3], [60, 3]]) { c.lineWidth = lw; c.beginPath(); c.arc(S / 2, S / 2, r, 0, Math.PI * 2); c.stroke(); }
    c.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; c.save(); c.translate(S / 2 + Math.cos(a) * 108, S / 2 + Math.sin(a) * 108); c.rotate(a + Math.PI / 2); c.beginPath(); c.moveTo(-5, -6); c.lineTo(0, 6); c.lineTo(5, -6); if (i % 2) { c.moveTo(-4, 0); c.lineTo(4, 0); } c.stroke(); c.restore(); }
    c.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; c.lineTo(S / 2 + Math.cos(a) * 40, S / 2 + Math.sin(a) * 40); } c.closePath(); c.stroke(); });
  const plateMat = pbr('trainPlateMat', { tex: plateTex, rough: 0.8 });
  const plates = TRAIN.plates.map((p, i) => { const y = H(p.x, p.z);
    const d = B.MeshBuilder.CreateCylinder('plate' + i, { diameter: 1.5, height: 0.14, tessellation: 20 }, s); own(d, p.x, y + 0.05, p.z, plateMat); d.receiveShadows = true;
    const ring = B.MeshBuilder.CreateTorus('plateRing', { diameter: 1.19, thickness: 0.05, tessellation: 28 }, s); ring.scaling.y = 0.35; ring.position.set(p.x, y + 0.125, p.z); ring.material = glowMat('plateGlow' + i, '#ffcf6a', 0.8); ring.parent = root; ring.metadata = { dynamic: true };
    return { p, y, ring, on: false }; });
  // rune boulders: still 0.95 m pushable cubes underneath (collision circle + position contract unchanged), dressed as carved stone
  const runeTex = artTex('trainRuneTex', 128, (c, S) => { c.clearRect(0, 0, S, S); c.strokeStyle = '#fff'; c.lineWidth = 6; c.lineCap = 'round'; c.shadowColor = '#fff'; c.shadowBlur = 6;
    c.beginPath(); c.moveTo(50, 22); c.lineTo(50, 106); c.moveTo(50, 30); c.lineTo(84, 52); c.lineTo(50, 74); c.moveTo(50, 74); c.lineTo(88, 104); c.moveTo(28, 64); c.lineTo(40, 64); c.moveTo(96, 28); c.lineTo(104, 40); c.stroke(); }, true);
  const runeStone = pbr('trainRuneStone', { tex: Tex.stone(s).clone(), uv: 0.6, color: '#d2c0aa', rough: 0.9 });
  const stones = TRAIN.stones.map((p, i) => { const y = H(p.x, p.z);
    const m = rockBlock('pushStone' + i, 0.98, 0.95, 0.98, { seed: 200 + i * 7, round: 0.28, noise: 0.05 }); own(m, p.x, y + 0.475, p.z, runeStone); m.metadata = { dynamic: true }; addShadowCaster(m);
    const rm = new B.StandardMaterial('runeGlow' + i, s); rm.disableLighting = true; rm.diffuseColor = B.Color3.Black(); rm.specularColor = B.Color3.Black(); rm.emissiveColor = B.Color3.FromHexString('#ffb04a').scale(0.55); rm.opacityTexture = runeTex; rm.zOffset = -3; rm.backFaceCulling = true;
    const faces = [0, 1, 2, 3].map(k => { const q = B.MeshBuilder.CreatePlane('rune', { size: 0.62 }, s); const a = k * Math.PI / 2; q.position.set(Math.sin(a) * 0.512, 0.02, Math.cos(a) * 0.512); q.rotation.y = a + Math.PI; return q; });
    const top = B.MeshBuilder.CreatePlane('rune', { size: 0.5 }, s); top.position.y = 0.49; top.rotation.x = Math.PI / 2; faces.push(top);
    const rn = B.Mesh.MergeMeshes(faces, true); rn.name = 'pushStoneRunes' + i; rn.material = rm; rn.parent = m; rn.isPickable = false; rn.metadata = { dynamic: true };
    const c = w.addCircle(p.x, p.z, 0.6, y + 0.95); return { m, c, home: p.clone(), rm }; });
  const L = TRAIN.lever, ly = H(L.x, L.z);
  own(rockBlock('leverPlinth', 0.9, 0.62, 0.7, { seed: 230, round: 0.3, noise: 0.06 }), L.x, ly + 0.28, L.z, rock);
  for (const dx of [-0.11, 0.11]) box('leverBracket', 0.05, 0.3, 0.32, iron, L.x + dx, ly + 0.7, L.z);
  box('leverAxle', 0.34, 0.06, 0.06, iron, L.x, ly + 0.66, L.z);
  const arm = B.MeshBuilder.CreateCylinder('leverArm', { height: 1.0, diameterTop: 0.07, diameterBottom: 0.1, tessellation: 8 }, s); arm.setPivotPoint(V3(0, -0.5, 0)); arm.position.set(L.x, ly + 1.16, L.z); arm.rotation.x = -0.6; arm.material = wood; arm.parent = root; arm.metadata = { dynamic: true };
  { const parts = [[-0.42, 0.12], [0.36, 0.1]].map(([y, d]) => { const band = B.MeshBuilder.CreateCylinder('leverBand', { height: 0.07, diameter: d, tessellation: 8 }, s); band.position.y = y; return band; });
    const kb = B.MeshBuilder.CreateSphere('leverKnob', { diameter: 0.15, segments: 6 }, s); kb.position.y = 0.52; parts.push(kb);
    const ironBits = B.Mesh.MergeMeshes(parts, true); ironBits.name = 'leverIron'; ironBits.material = iron; ironBits.parent = arm; ironBits.metadata = { dynamic: true }; }
  const lamps = [-1.6, 1.6].map(dx => { const x = L.x + dx, y = H(x, L.z);
    box('groveLampPost', 0.14, 1.75, 0.14, wood, x, y + 0.87, L.z); box('groveLampArm', 0.42, 0.08, 0.08, wood, x - Math.sign(dx) * 0.16, y + 1.7, L.z);
    own(rockBlock('lampFoot', 0.42, 0.25, 0.42, { seed: 240 + dx, round: 0.4, noise: 0.1, sub: 1 }), x, y + 0.08, L.z, rock);
    const lx = x - Math.sign(dx) * 0.3; box('lampCap', 0.3, 0.06, 0.3, iron, lx, y + 1.6, L.z); box('lampBase', 0.26, 0.05, 0.26, iron, lx, y + 1.25, L.z); box('lampHook', 0.03, 0.08, 0.03, iron, lx, y + 1.66, L.z);
    for (const [ox, oz] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) box('lampBar', 0.025, 0.34, 0.025, iron, lx + ox, y + 1.42, L.z + oz);
    const g = B.MeshBuilder.CreateBox('groveLamp', { width: 0.2, height: 0.28, depth: 0.2 }, s); g.position.set(lx, y + 1.42, L.z); g.material = glowMat('groveLampOff' + dx, '#5a4632', 0.35); g.parent = root; g.metadata = { dynamic: true }; return g; });
  // grove dressing: a broken ring of small standing stones (gaps north and south), leaf litter
  const ringStones = [];
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2 + 0.2; if (Math.abs(Math.sin(a)) > 0.93) continue; const x = Gc.x + Math.cos(a) * 5.9, z = Gc.z + Math.sin(a) * 5.3; const h = 0.8 + R() * 0.7;
    const st = own(rockBlock('standingStone', 0.5 + R() * 0.2, h, 0.4, { seed: 300 + i, round: 0.35, noise: 0.12, sub: 1 }), x, H(x, z) + h * 0.42, z, rock); st.rotation.set((R() - 0.5) * 0.15, -a, (R() - 0.5) * 0.15); ringStones.push(st); w.addCircle(x, z, 0.35); }
  for (const [dx, dz, sz, r] of [[0, 0, 7, 0], [-3.5, 2.5, 4, 0.7], [3.8, -1.5, 4.5, 1.3], [0, 4.5, 4, 2.1], [-3, -3, 3.5, 2.8]]) groundPatch('groveLitter', Gc.x + dx, Gc.z + dz, sz, H, litter, 0.035, r).parent = root;
  for (let i = 0; i < 10; i++) { const a = R() * 6.28, r = 4.6 + R() * 1.6; const x = Gc.x + Math.cos(a) * r, z = Gc.z + Math.sin(a) * r; { const sz = 0.5 + R() * 0.3; const t = tuft(0, 0, 0, sz, grass, i + 40); const [tx, ty, tz] = [x, H(x, z), z]; t.position.set(tx, ty + sz * 0.38, tz); t.parent = root; } }

  const puzzle = { plates, stones, solved: false,
    ready: () => plates.every(p => p.on),
    pull: () => { if (puzzle.solved) return true; if (!puzzle.ready()) return false; puzzle.solved = true; arm.rotation.x = 0.6; lamps.forEach((g, i) => g.material = glowMat('groveLampOn' + i, '#ffc96a', 2.2)); return true; },
    reset: () => { stones.forEach(st => { st.m.position.x = st.home.x; st.m.position.z = st.home.z; }); } };
  w.puzzle = puzzle;
  // pushing: walking into a stone slides it along the dominant axis of the push (slow, deliberate: "no rushing")
  w.updaters.push((dt) => {
    const pp = G.playerPos; if (!pp) return;
    for (const st of stones) {
      const dx = st.m.position.x - pp.x, dz = st.m.position.z - pp.z; const d = Math.hypot(dx, dz);
      if (d < 1.08 && d > 0.2 && Math.abs(pp.y - (st.m.position.y - 0.475)) < 0.4) {
        const ax = Math.abs(dx) > Math.abs(dz); const step = 1.4 * dt; const nx = st.m.position.x + (ax ? Math.sign(dx) * step : 0), nz = st.m.position.z + (ax ? 0 : Math.sign(dz) * step);
        if (Math.hypot(nx - TRAIN.grove.x, nz - TRAIN.grove.z) < 5.4 && !stones.some(o => o !== st && Math.hypot(o.m.position.x - nx, o.m.position.z - nz) < 1.0)) { st.m.position.x = nx; st.m.position.z = nz; st.m.position.y = H(nx, nz) + 0.475; }
      }
      st.c.x = st.m.position.x; st.c.z = st.m.position.z; st.c.top = st.m.position.y + 0.475;
    }
    for (const pl of plates) { const on = stones.some(st => Math.hypot(st.m.position.x - pl.p.x, st.m.position.z - pl.p.z) < 0.45); if (on !== pl.on) { pl.on = on; pl.ring.material = glowMat(on ? 'plateOn' : 'plateOff', on ? '#ffd27a' : '#ffcf6a', on ? 2.4 : 0.8); if (on && w.onPlate) w.onPlate(); } }
    for (const st of stones) { const lit = plates.some(pl => pl.on && Math.hypot(st.m.position.x - pl.p.x, st.m.position.z - pl.p.z) < 0.45); st.rm.emissiveColor.copyFrom(B.Color3.FromHexString('#ffb04a').scale(lit ? 1.8 : 0.55)); }
  });
  return root;
}
