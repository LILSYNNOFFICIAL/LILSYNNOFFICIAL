// Shared world utilities: terrain, colliders, props, particles.
import { rockPBR } from './graphics-pipeline.js';   // owner log 153: shared PBR rock set (2K high tier / 1K low)
export function rockMat(s) { const k = rockPBR(s); return pbr('rockMat', { tex: k.albedo, uv: 1.4, bump: k.normal, bumpLevel: 0.9, rough: 0.86, color: '#e6ddd2' }); }
import { G, Tex, pbr, glowMat, spriteMat, grassMaterial, fbm2, addShadowCaster, addSceneryCaster, thinLow } from './gfx.js';
import { Store } from './save.js';
import { bakeTerrainLight } from './lighting.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export class World {
  constructor(name) {
    this.name = name; this.root = new B.TransformNode(name, G.scene);
    this.circles = []; this.boxes = []; this.camMeshes = []; this.updaters = []; this.interactables = []; this.hazards = [];
    this.swimZones = []; // deep water: { x0, x1, z0, z1, surface, floor } (axis-aligned; pool lesson 12)
    this.heightFn = () => 0; this.groundOverrides = []; this.staticProps = []; this.pieceBoxes = [];
  }
  height(x, z) { return this.heightFn(x, z); }
  // highest standable surface at (x,z) not above y+step
  swimAt(x, z) { for (const s of this.swimZones) if (x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1) return s; return null; }
  groundAt(x, z, y = 1e9, step = 0.5) {
    if (this.cave && this.cave.under(y)) return this.cave.floorAt(x, z); // the Underground (cave.js, 2026-12-09)
    const sz = this.swimZones.length ? this.swimAt(x, z) : null; if (sz && !sz.open) return sz.floorAt ? sz.floorAt(x, z) : sz.floor; /* open water (sz.open): the real ground below, docks and all */ // the basin floor replaces the terrain inside deep water (floorAt: a shaped lake bed, js/sunken.js 2026-12-13)
    let g = this.heightFn(x, z);
    for (const o of this.groundOverrides) { const h = o(x, z); if (h != null && h <= y + step && h > g) g = h; }
    for (const c of this.circles) if (c.top != null) { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz < c.r * c.r && c.top <= y + step && c.top > g) g = c.top; }
    for (const b of this.boxes) if (b.top != null && b.walk) { const p = this._boxLocal(b, x, z); if (Math.abs(p.x) < b.hw && Math.abs(p.z) < b.hd && b.top <= y + step && b.top > g) g = b.top; }
    return g;
  }
  _boxLocal(b, x, z) { const dx = x - b.x, dz = z - b.z; if (!b.rot) return { x: dx, z: dz }; const c = Math.cos(-b.rot), s = Math.sin(-b.rot); return { x: dx * c - dz * s, z: dx * s + dz * c }; }
  // push a moving circle (player) out of obstacles; y = feet height
  collide(pos, r, y) {
    if (this.cave && this.cave.under(y)) { this.cave.constrain(pos, r); return; }
    for (const c of this.circles) {
      if (c.top != null && y >= c.top - 0.15) continue; if (c.bottom != null && y + 1.6 < c.bottom) continue;
      const dx = pos.x - c.x, dz = pos.z - c.z; const d2 = dx * dx + dz * dz, rr = c.r + r;
      if (d2 < rr * rr && d2 > 1e-8) { const d = Math.sqrt(d2); pos.x = c.x + dx / d * rr; pos.z = c.z + dz / d * rr; }
    }
    for (const b of this.boxes) {
      if (b.crawl && this.crouching) continue;
      if (b.top != null && y >= b.top - 0.15) continue; if (b.bottom != null && y + 1.6 < b.bottom) continue;
      const p = this._boxLocal(b, pos.x, pos.z); const ex = b.hw + r - Math.abs(p.x), ez = b.hd + r - Math.abs(p.z);
      if (ex > 0 && ez > 0) {
        if (ex < ez) p.x += Math.sign(p.x || 1) * ex; else p.z += Math.sign(p.z || 1) * ez;
        if (!b.rot) { pos.x = b.x + p.x; pos.z = b.z + p.z; }
        else { const c = Math.cos(b.rot), s = Math.sin(b.rot); pos.x = b.x + p.x * c - p.z * s; pos.z = b.z + p.x * s + p.z * c; }
      }
    }
    if (this.colliders) for (const f of this.colliders) f(pos, r, y); // big streamed maps (Fresno) collide through a grid
    if (this.bounds) { const bd = this.bounds; const d = Math.hypot(pos.x - bd.x, pos.z - bd.z); if (d > bd.r) { pos.x = bd.x + (pos.x - bd.x) / d * bd.r; pos.z = bd.z + (pos.z - bd.z) / d * bd.r; } }
  }
  // ---- cutscene staging guard (owner 2026-12-12 5:31 AM PT "in cutscenes the characters stand in the middle of furniture") ----
  // Static props are merged by material (mergeStatic / mergeList), so after the build a chair is part of one big mesh and its own
  // box is gone. recordPieces keeps every piece's world box (name + min/max) taken just before the merge; propBoxes() turns those,
  // plus the props that stay separate meshes, into the furniture list a standing actor must not overlap (body height only).
  recordPieces(list) { for (const m of list) { try { m.computeWorldMatrix(true); const bb = m.getBoundingInfo().boundingBox; const a = bb.minimumWorld, b = bb.maximumWorld;
    this.pieceBoxes.push({ n: m.name, x0: a.x, y0: a.y, z0: a.z, x1: b.x, y1: b.y, z1: b.z }); } catch (e) { /* a piece without geometry */ } } }
  propBoxes() {
    if (this._props && this._propsN === this.pieceBoxes.length) return this._props;
    const SKIP = /stair|riser|stringer|floor|found|rug|slab|roof|ground|terrain|water|pool|sky|grass|blade|flower|leaf|shadow|blob|heart|pickup|glow|fx|particle|portal|light|lamp|sign|poster|text|neon|led|scr|beam|cord|glass|window|frame|rec|wall|step|path|fence|rail|baluster|trim|ivy|vine|moss|petal|cloud/i;
    const ok = b => !SKIP.test(b.n) && b.x1 - b.x0 <= 4 && b.z1 - b.z0 <= 4 && Math.max(b.x1 - b.x0, b.z1 - b.z0) >= 0.2 && b.y1 - b.y0 >= 0.12;
    const out = this.pieceBoxes.filter(ok);
    if (this.root) for (const m of this.root.getChildMeshes(false)) { if ((m.metadata && (m.metadata.merged || m.metadata.dynamic)) || m instanceof B.InstancedMesh || m.skeleton || !m.isEnabled() || !m.isVisible) continue;
      const bb = m.getBoundingInfo().boundingBox, a = bb.minimumWorld, c = bb.maximumWorld; const pb = { n: m.name, x0: a.x, y0: a.y, z0: a.z, x1: c.x, y1: c.y, z1: c.z }; if (ok(pb)) out.push(pb); }
    this._props = out; this._propsN = this.pieceBoxes.length; return out;
  }
  // does a standing circle (feet y, radius r) overlap a prop at body height (feet+0.3 .. feet+1.3)? returns the worst box or null
  propHit(x, z, r, y, props = this.propBoxes()) { let worst = null, wd = 0;
    for (const b of props) { if (b.y1 < y + 0.3 || b.y0 > y + 1.3) continue; if (x < b.x0 - r || x > b.x1 + r || z < b.z0 - r || z > b.z1 + r) continue;
      const cx = Math.max(b.x0, Math.min(x, b.x1)), cz = Math.max(b.z0, Math.min(z, b.z1)); const d = Math.hypot(x - cx, z - cz); const pen = (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) ? r + 1 : r - d; if (pen > 0.01 && pen > wd) { wd = pen; worst = b; } }
    return worst; }
  // push a standing actor to the nearest clear floor: out of colliders (collide) and out of prop boxes; facing is left alone
  unclipStand(pos, r, y) {
    const props = this.propBoxes(); const q = pos.clone(); this.collide(q, r, y);
    for (let it = 0; it < 6; it++) { const b = this.propHit(q.x, q.z, r, y, props); if (!b) break;
      const opts = [[b.x0 - r - 0.02 - q.x, 0], [b.x1 + r + 0.02 - q.x, 0], [0, b.z0 - r - 0.02 - q.z], [0, b.z1 + r + 0.02 - q.z]].sort((u, v) => Math.hypot(u[0], u[1]) - Math.hypot(v[0], v[1]));
      q.x += opts[0][0]; q.z += opts[0][1]; this.collide(q, r, y); }
    if (this.propHit(q.x, q.z, r, y, props)) {   // boxed in: nearest clear spot on a small spiral around the mark
      let found = null; for (let rad = 0.25; rad <= 2.5 && !found; rad += 0.25) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; const t = pos.clone(); t.x += Math.cos(a) * rad; t.z += Math.sin(a) * rad;
        const t2 = t.clone(); this.collide(t2, r, y); if (Math.abs(t2.x - t.x) + Math.abs(t2.z - t.z) > 1e-3) continue; const gy = this.groundAt(t.x, t.z, y + 0.4); if (Math.abs(gy - y) > 0.3) continue; if (!this.propHit(t.x, t.z, r, y, props)) { found = t; break; } }
      if (found) { q.x = found.x; q.z = found.z; } }
    const moved = Math.abs(q.x - pos.x) + Math.abs(q.z - pos.z) > 1e-4; if (moved) { pos.x = q.x; pos.z = q.z; } return moved;
  }
  addCircle(x, z, r, top = null) { const c = { x, z, r, top }; this.circles.push(c); return c; }
  addBox(x, z, hw, hd, rot = 0, top = null, walk = false) { const b = { x, z, hw, hd, rot, top, walk }; this.boxes.push(b); return b; }
  cam(m) { m.metadata = Object.assign(m.metadata || {}, { cam: true }); this.camMeshes.push(m); return m; }
  own(m) { m.parent = m.parent || this.root; return m; }
  update(dt, t) { if (this._blobs && !this._blobMesh) this._buildBlobs(); for (const u of this.updaters) u(dt, t); }
  // baked contact shadows under static scenery (trees, rocks): one thin-instanced quad, zero runtime shadow-map cost
  blob(x, z, r) { (this._blobs = this._blobs || []).push([x, this.heightFn(x, z) + 0.04, z, r]); }
  _buildBlobs() {
    const s = G.scene; const q = B.MeshBuilder.CreateGround(this.name + '_blobs', { width: 2, height: 2 }, s);
    const m = new B.StandardMaterial(this.name + '_blobM', s); m.diffuseColor = B.Color3.Black(); m.specularColor = B.Color3.Black(); m.disableLighting = true; m.opacityTexture = Tex.dot(s); m.alpha = 0.42; m.disableDepthWrite = true; m.zOffset = -2;
    q.material = m; q.isPickable = false; const buf = new Float32Array(this._blobs.length * 16);
    this._blobs.forEach(([x, y, z, r], i) => B.Matrix.Compose(V3(r, 1, r), B.Quaternion.Identity(), V3(x, y, z)).copyToArray(buf, i * 16));
    q.thinInstanceSetBuffer('matrix', buf, 16, true); q.thinInstanceRefreshBoundingInfo(false); q.freezeWorldMatrix(); this.own(q); this._blobMesh = q;
  }
  // merge static child meshes by material to cut draw calls (keeps camera-collision flags)
  mergeStatic(node) {
    const groups = new Map();
    for (const m of node.getChildMeshes(false)) {
      if (m instanceof B.InstancedMesh || !m.material || !m.isEnabled() || !m.getTotalVertices() || (m.metadata && (m.metadata.dynamic || m.metadata.merged || m.metadata.instancedTemplate)) || m.hasThinInstances || m.skeleton || m.billboardMode) continue;
      if (m.getChildren().length) continue;
      const k = m.material.uniqueId + (m.isVisible ? 'v' : 'i'); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m);
    }
    let n = 0;
    for (const [, list] of groups) { if (list.length < 2) continue; const cam = list.some(m => m.metadata && m.metadata.cam); const recv = list.some(m => m.receiveShadows);
      this.recordPieces(list); const merged = B.Mesh.MergeMeshes(list, true, true); if (!merged) continue; merged.parent = node === this.root ? this.root : null; merged.metadata = Object.assign(merged.metadata || {}, { merged: true }); if (node !== this.root) merged.setParent(this.root); merged.receiveShadows = recv; merged.isPickable = cam; if (cam) this.cam(merged); addShadowCaster(merged, false); merged.freezeWorldMatrix(); n += list.length; }
    this.camMeshes = this.camMeshes.filter(m => !m.isDisposed());
    return n;
  }
  // merge an explicit list of static meshes by material (rocks, standing stones); keeps camera-collision picking
  mergeList(list) {
    const groups = new Map();
    for (const m of list) { if (!m || m.isDisposed() || !m.material || m.getChildren().length) continue; const k = m.material.uniqueId; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); }
    for (const [, l] of groups) { if (l.length < 2) continue; const cam = l.some(m => m.metadata && m.metadata.cam); this.recordPieces(l); const merged = B.Mesh.MergeMeshes(l, true, true); if (!merged) continue;
      merged.setParent(this.root); merged.metadata = { merged: true }; merged.receiveShadows = true; merged.isPickable = cam; if (cam) this.cam(merged); merged.freezeWorldMatrix(); }
    this.camMeshes = this.camMeshes.filter(m => !m.isDisposed()); this.staticProps = [];
  }
  // Level teardown. Materials are disposed only when no mesh outside this world still uses them (the blob-shadow,
  // glow and cached pbr materials are shared with characters and the next level); procedural textures are kept
  // (cached, small) so nothing outside the world ends up sampling a disposed texture.
  dispose() {
    for (const f of this.disposers || []) { try { f(); } catch (e) {} } this.disposers = [];
    const own = new Set(this.root.getChildMeshes(false)); const mats = new Set(); for (const m of own) if (m.material) mats.add(m.material);
    this.root.dispose(false, false);
    for (const mt of mats) { const users = mt.getBindedMeshes ? mt.getBindedMeshes().filter(m => !m.isDisposed()) : []; if (!users.length) mt.dispose(false, false); }
    this.updaters = []; this.swimZones = []; if (G.densityMeshes) G.densityMeshes = G.densityMeshes.filter(m => !m.isDisposed()); G.blobs = G.blobs.filter(b => !b.isDisposed());
  }

  // ---------- builders ----------
  terrain(size, subdiv, colorFn, uv = 60) {
    const s = G.scene;
    const g = B.MeshBuilder.CreateGround(this.name + '_ground', { width: size, height: size, subdivisions: subdiv, updatable: false }, s);
    const pos = g.getVerticesData(B.VertexBuffer.PositionKind); const cols = [];
    for (let i = 0; i < pos.length; i += 3) { const x = pos[i] + (this.originX || 0), z = pos[i + 2] + (this.originZ || 0); pos[i + 1] = this.heightFn(x, z); const c = colorFn(x, z, pos[i + 1]); cols.push(c[0], c[1], c[2], 1); }
    if (this.bakeLight !== false) bakeTerrainLight(pos, cols, subdiv, size); // lighting pass 2026-12-12: baked sky-occlusion + ridge light (build time only)
    g.setVerticesData(B.VertexBuffer.PositionKind, pos); g.setVerticesData(B.VertexBuffer.ColorKind, cols);
    const idx = g.getIndices(); const nrm = []; B.VertexData.ComputeNormals(pos, idx, nrm); g.setVerticesData(B.VertexBuffer.NormalKind, nrm);
    g.position.x = this.originX || 0; g.position.z = this.originZ || 0;
    const m = pbr(this.name + '_groundMat', { tex: Tex.stone(s), uv, rough: 0.95, bump: Tex.normalNoise(s, 'tNrmG', 40), bumpLevel: 0.35, unique: true });
    m.albedoTexture = this._detailTex(); m.albedoTexture.uScale = m.albedoTexture.vScale = uv;
    g.material = m; g.receiveShadows = true; g.isPickable = true; g.metadata = { ground: true };
    g.freezeWorldMatrix(); this.own(g); this.ground = g; return g;
  }
  // terrain detail: greyscale of a real CC0 grass photo (assets/textures/grass_detail.webp) multiplied by the level's vertex colours
  _detailTex() { const s = G.scene; if (this._dt && !this._dt._rthDead) return this._dt;
    const t = new B.Texture('assets/textures/grass_detail.webp', s, false, true, B.Texture.TRILINEAR_SAMPLINGMODE); t.wrapU = t.wrapV = 1; t.anisotropicFilteringLevel = 8;
    t.onDisposeObservable.addOnce(() => { t._rthDead = true; }); this._dt = t; return t; }

  grass(count, areaFn, tint = [1, 1, 1]) {
    count = Math.round(count * thinLow(0.6));   // README 172: thinner on phones at LOW
    const s = G.scene; if (!count) return;
    const blade = B.MeshBuilder.CreatePlane('blade', { width: 0.7, height: 0.55 }, s);
    blade.bakeTransformIntoVertices(B.Matrix.Translation(0, 0.27, 0));
    const b2 = blade.clone('b2'); b2.rotation.y = Math.PI / 2; b2.bakeCurrentTransformIntoVertices();
    const tuft = B.Mesh.MergeMeshes([blade, b2], true);
    tuft.material = grassMaterial(s); tuft.material.setVector3('tint', V3(...tint));
    const mats = []; let n = 0, tries = 0;
    while (n < count && tries < count * 4) { tries++;
      const p = areaFn(); if (!p) continue; const y = this.heightFn(p.x, p.z);
      const sc = 0.7 + Math.random() * 0.8; const m = B.Matrix.Compose(V3(sc, sc * (0.8 + Math.random() * 0.6), sc), B.Quaternion.FromEulerAngles(0, Math.random() * 6.28, 0), V3(p.x, y - 0.03, p.z));
      mats.push(m); n++; }
    const buf = new Float32Array(mats.length * 16); mats.forEach((m, i) => m.copyToArray(buf, i * 16));
    tuft.thinInstanceSetBuffer('matrix', buf, 16, true); tuft.isPickable = false; tuft.alwaysSelectAsActiveMesh = true;
    tuft.metadata = { full: mats.length, frac: () => Math.min(1, G.P.grass / Math.max(1, this._grassBuilt || G.P.grass)) }; (G.densityMeshes = G.densityMeshes || []).push(tuft); this._grassBuilt = G.P.grass; tuft.freezeWorldMatrix();
    this.own(tuft); this.grassMesh = tuft;
    this.updaters.push(() => { const m = tuft.material; m.setFloat('time', G.time); if (G.playerPos) m.setVector3('playerPos', G.playerPos); const c = s.activeCamera; if (c) m.setVector3('camPos', c.globalPosition); m.setColor3('fogColor', s.fogColor); m.setFloat('fogDensity', s.fogDensity); });
    return tuft;
  }
  // Flower field: every flower of every colour baked into ONE static mesh with a 2x2 colour atlas (perf pass 2026-12-04:
  // was one thin-instanced mesh + material per colour = 4 draw calls; now 1). Same planes, sizes, placement rules and look.
  flowers(count, areaFn, colors) {
    count = Math.round(count * thinLow(0.6));   // README 172
    const s = G.scene; if (!count) return;
    const cols = colors.slice(0, 4); const tex = Tex.flowerAtlas(s, 'tFlowerAtlas' + this.name + cols.join(''), cols);
    const p1 = B.MeshBuilder.CreatePlane('fl', { size: 0.42 }, s); p1.bakeTransformIntoVertices(B.Matrix.Translation(0, 0.2, 0));
    const p2 = p1.clone(); p2.rotation.y = Math.PI / 2; p2.bakeCurrentTransformIntoVertices();
    const base = B.Mesh.MergeMeshes([p1, p2], true);
    const bp = base.getVerticesData(B.VertexBuffer.PositionKind), bn = base.getVerticesData(B.VertexBuffer.NormalKind), bu = base.getVerticesData(B.VertexBuffer.UVKind), bi = base.getIndices(); base.dispose();
    const nv = bp.length / 3; const per = Math.floor(count / cols.length);
    const P = [], N = [], U = [], I = []; const v = new B.Vector3(), w = new B.Vector3(); let k = 0;
    cols.forEach((col, ci) => {
      const u0 = (ci % 2) * 0.5, v0 = (1 - Math.floor(ci / 2)) * 0.5; let n = 0;
      for (let i = 0; i < per * 3 && n < per; i++) { const p = areaFn(); if (!p) continue; const sc = 0.6 + Math.random() * 0.7;
        const m = B.Matrix.Compose(V3(sc, sc, sc), B.Quaternion.FromEulerAngles(0, Math.random() * 6.28, 0), V3(p.x, this.heightFn(p.x, p.z), p.z));
        for (let j = 0; j < nv; j++) { B.Vector3.TransformCoordinatesFromFloatsToRef(bp[j * 3], bp[j * 3 + 1], bp[j * 3 + 2], m, v); P.push(v.x, v.y, v.z);
          B.Vector3.TransformNormalFromFloatsToRef(bn[j * 3], bn[j * 3 + 1], bn[j * 3 + 2], m, w); w.normalize(); N.push(w.x, w.y, w.z);
          U.push(u0 + bu[j * 2] * 0.5, v0 + bu[j * 2 + 1] * 0.5); }
        for (const x of bi) I.push(x + k * nv); k++; n++; }
    });
    if (!k) return;
    const f = new B.Mesh('fl_merged', s); const vd = new B.VertexData(); vd.positions = P; vd.normals = N; vd.uvs = U; vd.indices = I; vd.applyToMesh(f, false);
    const m = new B.StandardMaterial('flm' + this.name, s); m.diffuseTexture = tex; m.diffuseTexture.hasAlpha = true; m.useAlphaFromDiffuseTexture = false; m.backFaceCulling = false;
    m.emissiveColor = new B.Color3(0.25, 0.2, 0.25); m.specularColor = B.Color3.Black(); f.material = m;
    f.isPickable = false; f.metadata = { noCull: true }; f.freezeWorldMatrix(); this.own(f); this.flowerMesh = f;
  }
  // stylised but solid tree: tapered trunk + clustered displaced canopy blobs.
  // Map art pass 2026-12-05 (Hark): the canopy reads as a soft leafy mass instead of flat triangles:
  //  - smooth (shared-vertex) icospheres, one subdivision more than before (LOW 2 = 80 tris per blob, was a 20-tri flat icosahedron)
  //  - normals bent toward the crown centre, so the clustered blobs light as one rounded crown with no facet edges
  //  - baked vertex AO (darker underside and inside, warmer sunlit top) + a little hue jitter per blob
  //  - a leaf-bed texture (Tex.leafClump) on the blobs and alpha-cutout leaf cards on the silhouette (one extra sub-mesh)
  //  - a cheaper LOD (sub 1, fewer cards) past ~40 m on LOW (60 m otherwise), culled at the old distance; still one instanced template
  treeTemplate(key, opts = {}) {
    const s = G.scene; const h = opts.h || 9, tr = opts.trunk || 0.6; const lite = G.preset === 'LOW';
    const blobs = opts.blobs || 7; const cr = opts.crown || 4.2; const col = opts.leaf || '#7fbf5a';
    const barkM = pbr('barkMat', { tex: Tex.bark(s), uv: 1, bump: Tex.normalNoise(s, 'tNrmB', 60), bumpLevel: 1, rough: 0.95 });
    const leafM = pbr('leafMat' + (opts.leafKey || key), lite ? { color: col, tex: Tex.leafClump(s), uv: 2, rough: 0.92, unique: true } : { color: col, tex: Tex.leafClump(s), uv: 2, rough: 0.9, sss: 0.5, sheen: 0.3, unique: true });
    const cardM = pbr('leafCardMat' + (opts.leafKey || key), { color: col, tex: Tex.leafCard(s), rough: 0.92, backface: false, unique: true });
    cardM.emissiveColor = B.Color3.FromHexString(col).scale(0.12); leafM.emissiveColor = B.Color3.FromHexString(col).scale(0.05);   // pass 2: light through the leaves (cheap subsurface look, no sss on LOW)
    cardM.albedoTexture.hasAlpha = true; cardM.useAlphaFromAlbedoTexture = true; cardM.transparencyMode = B.PBRMaterial.PBRMATERIAL_ALPHATEST; cardM.alphaCutOff = 0.45;
    const sub0 = opts.sub || Math.max(2, (G.P.treeSub || 1) + 1 - (G.P.treeSub >= 3 ? 1 : 0)); // LOW 2 · MEDIUM 3 · HIGH 3 (opts.sub: the giant landmark trees)
    const build = (lod) => {
      let seed = 1 + key.split('').reduce((a, c) => a + c.charCodeAt(0) * 7, 0); const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const trunk = B.MeshBuilder.CreateCylinder('trunk', { height: h, diameterTop: tr * 0.9, diameterBottom: tr * 2.2, tessellation: lod ? 7 : 12, subdivisions: lod ? 2 : 4 }, s);
      trunk.position.y = h / 2;
      const tp = trunk.getVerticesData('position'); for (let i = 0; i < tp.length; i += 3) { const n = fbm2(tp[i] * 2 + tp[i + 1] * 0.3, tp[i + 2] * 2, 5, 2); tp[i] *= 0.85 + n * 0.35; tp[i + 2] *= 0.85 + n * 0.35; }
      trunk.setVerticesData('position', tp); trunk.createNormals(true); trunk.bakeCurrentTransformIntoVertices();
      const tc = new Float32Array(trunk.getTotalVertices() * 4); const tpp = trunk.getVerticesData('position');
      for (let i = 0; i < tc.length / 4; i++) { const k = 0.6 + 0.4 * Math.min(1, tpp[i * 3 + 1] / 1.6); tc.set([k, k, k, 1], i * 4); } trunk.setVerticesData(B.VertexBuffer.ColorKind, tc); // root-darkening
      trunk.material = barkM;
      const C = V3(0, h + cr * 0.15, 0); const parts = []; const blobC = [];
      for (let i = 0; i < blobs; i++) {
        const rad = cr * (0.55 + rnd() * 0.4); const a = i / blobs * Math.PI * 2; const rr = i === 0 ? 0 : cr * 0.7;
        const off = V3(Math.cos(a) * rr, h + (i === 0 ? cr * 0.4 : (rnd() - 0.3) * cr * 0.5), Math.sin(a) * rr); blobC.push([off, rad]);
        const b = B.MeshBuilder.CreateIcoSphere('leaf', { radius: rad, subdivisions: lod ? 1 : sub0, flat: false }, s);
        const p = b.getVerticesData('position'); for (let j = 0; j < p.length; j += 3) { const n = fbm2(p[j] * 0.7 + i * 3, p[j + 1] * 0.7 + p[j + 2] * 0.5, 9, 3); const k = 0.8 + n * 0.4; p[j] = p[j] * k + off.x; p[j + 1] = p[j + 1] * k * 0.8 + off.y; p[j + 2] = p[j + 2] * k + off.z; }
        b.setVerticesData('position', p); const idx = b.getIndices(); const nr = []; B.VertexData.ComputeNormals(p, idx, nr);
        const jit = (rnd() - 0.5) * 0.12; const cc = new Float32Array(p.length / 3 * 4);
        for (let j = 0, v = 0; j < p.length; j += 3, v++) { let rx = p[j] - C.x, ry = (p[j + 1] - C.y) * 1.25, rz = p[j + 2] - C.z; const rl = Math.hypot(rx, ry, rz) || 1; rx /= rl; ry /= rl; rz /= rl;
          let nx = nr[j] * 0.35 + rx * 0.65, ny = nr[j + 1] * 0.35 + ry * 0.65, nz = nr[j + 2] * 0.35 + rz * 0.65; const nl = Math.hypot(nx, ny, nz) || 1; nr[j] = nx / nl; nr[j + 1] = ny / nl; nr[j + 2] = nz / nl;
          const out = Math.min(1, rl / (cr * 1.25)); const ao = (0.5 + 0.5 * Math.max(0, Math.min(1, (ry + 0.75) / 1.5))) * (0.72 + 0.28 * out);
          cc.set([Math.min(1, ao * (1.04 + jit)), ao, Math.max(0, ao * (0.96 - jit)), 1], v * 4); }
        b.setVerticesData(B.VertexBuffer.NormalKind, nr); b.setVerticesData(B.VertexBuffer.ColorKind, cc); b.material = leafM; parts.push(b);
      }
      // leaf cards on the crown silhouette: double-sided quads facing out from the crown centre, normals = that direction (lit like the blob under them)
      const nCards = lod ? 14 : (lite ? 30 : 40); /* pass 2 (owner: blocky canopies): was 8 / 12 / 18; +36 tris a tree on LOW, all one instanced template */ const P = [], N = [], U = [], CC = [], I = [];
      for (let i = 0; i < nCards; i++) { const [o, rad] = blobC[1 + (i % (blobs - 1))] || blobC[0]; const th = rnd() * Math.PI * 2, ph = (rnd() - 0.35) * 1.6;
        const dir = V3(Math.cos(th) * Math.cos(ph), Math.sin(ph), Math.sin(th) * Math.cos(ph)); const cpos = o.add(dir.scale(rad * (0.88 + rnd() * 0.28))); /* pass 2: some cards stick out past the blob (ragged silhouette), was rad x 0.86 */
        let d = cpos.subtract(C); d.y *= 1.25; d.normalize(); const up = Math.abs(d.y) > 0.9 ? V3(1, 0, 0) : V3(0, 1, 0); const t1 = B.Vector3.Cross(up, d).normalize(), t2 = B.Vector3.Cross(d, t1).normalize();
        const sz = cr * (0.42 + rnd() * 0.36); const rot = rnd() * 6.28, cs = Math.cos(rot), sn = Math.sin(rot); const base = P.length / 3; const ao = 0.75 + 0.3 * Math.max(0, d.y);
        for (const [qx, qy, uu, vv] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { const ax = (qx * cs - qy * sn) * sz, ay = (qx * sn + qy * cs) * sz;
          P.push(cpos.x + t1.x * ax + t2.x * ay, cpos.y + t1.y * ax + t2.y * ay, cpos.z + t1.z * ax + t2.z * ay); N.push(d.x, d.y, d.z); U.push(uu, vv); CC.push(Math.min(1, ao * 1.04), ao, ao * 0.96, 1); }
        I.push(base, base + 1, base + 2, base, base + 2, base + 3); }
      const cards = new B.Mesh('leafCards', s); const vd = new B.VertexData(); vd.positions = P; vd.normals = N; vd.uvs = U; vd.colors = CC; vd.indices = I; vd.applyToMesh(cards); cards.material = cardM;
      // canopy blobs share one material: merge them first so the tree is 3 sub-meshes (trunk, canopy, leaf cards) = 3 draw calls per tree type
      const canopy = B.Mesh.MergeMeshes(parts, true, true);
      const tree = B.Mesh.MergeMeshes([trunk, canopy, cards], true, true, undefined, false, true); tree.isVisible = false; tree.isPickable = false;
      return tree;
    };
    const tree = build(false); tree.name = 'tree_' + key; tree.metadata = Object.assign(tree.metadata || {}, { instancedTemplate: true });
    const far = build(true); far.name = 'tree_' + key + '_lod1'; far.metadata = { instancedTemplate: true }; far.parent = tree.parent;
    const cull = lite ? 80 : 130; tree.addLODLevel(lite ? 40 : 60, far); addSceneryCaster(tree); tree.addLODLevel(cull, null);
    tree.onDisposeObservable.addOnce(() => { if (!far.isDisposed()) far.dispose(); });
    return tree;
  }
  placeTree(tpl, x, z, scale = 1, collR = 0.7) {
    const t = tpl.createInstance('t'); t.position.set(x, this.heightFn(x, z) - 0.2, z); t.scaling.setAll(scale); t.rotation.y = Math.random() * 6.28;
    t.isPickable = false; this.own(t); t.freezeWorldMatrix(); this.blob(x, z, 2.4 * scale);
    this.addCircle(x, z, collR * scale);
    const camC = B.MeshBuilder.CreateCylinder('tc', { height: 8 * scale, diameter: collR * 2 * scale, tessellation: 6 }, G.scene); camC.position.set(x, t.position.y + 4 * scale, z); camC.isVisible = false; camC.isPickable = true; this.own(camC); this.cam(camC);
    return t;
  }
  rock(x, z, size = 1.5, opts = {}) {
    const s = G.scene; const r = B.MeshBuilder.CreateIcoSphere('rock', { radius: size, subdivisions: G.P.rockSub + (size > 2.5 ? 1 : 0) }, s);
    const p = r.getVerticesData('position'); const seed = opts.seed != null ? opts.seed : Math.random() * 100; // opts.seed: a fixed shape for hero rocks (waterfall cliff)
    for (let j = 0; j < p.length; j += 3) { const n = fbm2(p[j] / size * 1.2 + seed, p[j + 1] / size * 1.2 + p[j + 2] / size, 4, 3); const k = 0.7 + n * 0.6; p[j] *= k * (opts.sx || 1); p[j + 1] *= k * (opts.sy || 0.75); p[j + 2] *= k * (opts.sz || 1); }
    r.setVerticesData('position', p); r.createNormals(true);
    r.material = opts.mat || rockMat(s);   // shared Poly Haven Rock Face 03 PBR set (owner log 153; was Tex.stone + noise normal)
    const y = this.heightFn(x, z); r.position.set(x, y + (opts.lift ?? size * 0.25), z); r.rotation.y = Math.random() * 6; r.receiveShadows = true; this.own(r); this.cam(r); if (!opts.keep) this.staticProps.push(r); this.blob(x, z, size * 1.25 * (opts.sx || 1));
    const topY = opts.top !== undefined ? opts.top : (opts.standable ? r.position.y + size * (opts.sy || 0.75) * 0.9 : null);
    this.addCircle(x, z, size * 0.85 * (opts.sx || 1), topY);
    r.freezeWorldMatrix(); return r;
  }
  particles(name, opts) {
    const s = G.scene; const ps = new B.ParticleSystem(name, Math.floor((opts.cap || 300) * (G.P.particles || 1)), s);
    ps.particleTexture = opts.tex || Tex.dot(s); ps.emitter = opts.emitter || V3(0, 0, 0);
    const box = opts.box || [10, 2, 10]; ps.minEmitBox = V3(-box[0], 0, -box[2]); ps.maxEmitBox = V3(box[0], box[1], box[2]);
    ps.color1 = B.Color4.FromHexString(opts.c1 || '#ffffffff'); ps.color2 = B.Color4.FromHexString(opts.c2 || opts.c1 || '#ffffffff'); ps.colorDead = new B.Color4(0, 0, 0, 0);
    ps.minSize = opts.minSize || 0.05; ps.maxSize = opts.maxSize || 0.15; ps.minLifeTime = opts.life?.[0] || 2; ps.maxLifeTime = opts.life?.[1] || 5;
    ps.emitRate = (opts.rate || 30) * (G.P.particles || 1); ps.blendMode = B.ParticleSystem.BLENDMODE_ADD;
    ps.gravity = opts.gravity || V3(0, 0, 0); ps.direction1 = opts.d1 || V3(-0.2, 0.2, -0.2); ps.direction2 = opts.d2 || V3(0.2, 0.5, 0.2);
    ps.minEmitPower = opts.power?.[0] ?? 0.1; ps.maxEmitPower = opts.power?.[1] ?? 0.4; ps.updateSpeed = 0.016;
    // noise = a procedural texture re-rendered every frame (an extra pass): skipped on LOW
    let nt = null; if (opts.noise && !G.P.lite) { nt = new B.NoiseProceduralTexture('pn' + name, 64, s); nt.animationSpeedFactor = 2; nt.brightness = 0.5; nt.refreshRate = 2; ps.noiseTexture = nt; ps.noiseStrength = V3(opts.noise, opts.noise * 0.5, opts.noise); }
    ps.start(); this.root.onDisposeObservable.add(() => { ps.dispose(false); nt && nt.dispose(); }); return ps;
  }
}

// ---------- small reusable props ----------
// extruded star-shaped polygon (fan triangulated around c) -> no earcut dependency
function fanPrism(name, pts, c, depth) {
  const pos = [], idx = [], n = pts.length, d = depth / 2;
  pos.push(c.x, c.y, d, c.x, c.y, -d);
  for (const p of pts) pos.push(p.x, p.y, d, p.x, p.y, -d);
  for (let i = 0; i < n; i++) { const a = 2 + i * 2, b = 2 + ((i + 1) % n) * 2; idx.push(0, a, b, 1, b + 1, a + 1, a, a + 1, b + 1, a, b + 1, b); }
  const vd = new B.VertexData(); vd.positions = pos; vd.indices = idx; const nr = []; B.VertexData.ComputeNormals(pos, idx, nr); vd.normals = nr;
  const m = new B.Mesh(name, G.scene); vd.applyToMesh(m); return m;
}
export function heartMesh(name, broken = true) {
  const pts = [];
  for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2; const x = 16 * Math.pow(Math.sin(t), 3); const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); pts.push({ x: x / 34, y: y / 34 }); }
  if (!broken) return fanPrism(name, pts, { x: 0, y: -0.05 }, 0.12);
  const crack = [{ x: 0, y: 0.15 }, { x: -0.06, y: 0.04 }, { x: 0.05, y: -0.08 }, { x: -0.04, y: -0.2 }, { x: 0, y: -0.5 }];
  const halves = [1, -1].map(sg => {
    const side = pts.filter(p => sg * p.x > 0.002);
    const cx = sg * 0.2, cy = 0.0;
    const all = [...side, ...crack].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
    const m = fanPrism(name + sg, all, { x: cx, y: cy }, 0.1); m.position.x = sg * 0.035; m.rotation.z = -sg * 0.14; m.bakeCurrentTransformIntoVertices(); return m;
  });
  return B.Mesh.MergeMeshes(halves, true);
}

export function makeLantern(color = '#ffb347') {
  const s = G.scene; const root = new B.TransformNode('lantern', s);
  const cage = B.MeshBuilder.CreateCylinder('lc', { height: 0.3, diameterTop: 0.14, diameterBottom: 0.2, tessellation: 6 }, s); cage.material = pbr('brass', { color: '#b08a3e', metal: 0.9, rough: 0.35 }); cage.parent = root;
  const glow = B.MeshBuilder.CreateSphere('lg', { diameter: 0.14 }, s); glow.material = glowMat('lanternGlow' + color, color, 2.2); glow.parent = root; cage.metadata = { dynamic: true }; glow.metadata = { dynamic: true };
  const light = new B.PointLight('ll', V3(0, 0, 0), s); light.diffuse = B.Color3.FromHexString(color); light.intensity = 1.2; light.range = 7; light.parent = root;
  return { root, light };
}
