// ROAD TO HER · realm art passes for the Forgotten Realm (6), the Shadow Dimension (8) and the Dragon's Realm (9)
// (2026-12-16, Hark; owner "keep building the game", README row 159; same plan as realmart.js, WORKLIST "art pass per realm").
// Realm-biome levels only. Looks taken word for word from the README realm table:
//  Forgotten: "Ancient teal and gold, overgrown temples, starlit sky"; "secret chambers, lost civilizations, hidden artifacts".
//  Shadow:    "Inverted colours, floating geometry, soft violet dark (never horror)"; "strange rules", "the archive of every word".
//  Dragon:    "Spectacular pink-gold sky, crystal spires, sunset clouds, the tower in the portal".
// GPU rules: merged per material (a few draw calls per realm), flat / glow materials only, no new textures, no lights.
// Only scenery: no story, no new characters, no gameplay change (colliders only where a prop stands on the ground).
import { G, pbr, glowMat } from './gfx.js';

const B = window.BABYLON;
const merge = (list, mat, parent, name, keepLive) => { if (!list.length) return null; const m = B.Mesh.MergeMeshes(list, true, true); if (!m) return null; m.name = name; m.material = mat; m.parent = parent; m.isPickable = false; if (!keepLive) m.freezeWorldMatrix(); return m; };
function along(paths, step, fn) {
  for (const poly of paths) for (let k = 0; k < poly.length - 1; k++) { const [a, b] = [poly[k], poly[k + 1]]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.5) continue;
    const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len; for (let t = step * 0.5; t < len; t += step) fn(a[0] + dx * t, a[1] + dz * t, -dz, dx, Math.atan2(dx, dz)); }
}
const yawOf = (poly, i) => { const a = poly[i], b = poly[i + 1] || poly[i]; return Math.atan2(b[0] - a[0], b[1] - a[1]); };
const noBloom = m => { m.metadata = {}; return m; };   // big soft shapes stay out of the glow layer (MEDIUM+ blew them out)
const addGlow = (name, hex, i, a) => { const m = noBloom(glowMat(name, hex, i, a)); m.alphaMode = B.Engine.ALPHA_ADD; m.disableDepthWrite = true; m.backFaceCulling = false; return m; };

/* ---------------- Forgotten Realm: teal and gold, overgrown temples, starlit sky ---------------- */
export function templeArt(w, L, P, H, clear, r) {
  const s = G.scene, root = new B.TransformNode('templeArt', s); root.parent = w.root; const lite = G.P.lite;
  const stone = pbr('tpStone', { color: '#3c5e55', rough: 0.94 }), dark = pbr('tpStoneDark', { color: '#2a423c', rough: 0.95 });
  const gold = pbr('tpGold', { color: '#e0b84e', metal: 0.85, rough: 0.3 }), vine = pbr('tpVine', { color: '#3e7a4a', rough: 0.9, backface: false });
  const runeM = glowMat('tpRune', '#7fffe0', 1.3);
  // 1. gold-inlaid edge stones along every path, a teal rune glowing on every third
  const edge = [], inlay = [], runes = []; let n = 0;
  along(P.paths, 2.2, (x, z, nx, nz, yaw) => { for (const sd of [-1, 1]) { if (r() < 0.15) continue; const px = x + nx * sd * 1.4, pz = z + nz * sd * 1.4; if (clear(px, pz)) continue; const y = H(px, pz);
    const b = B.MeshBuilder.CreateBox('tpEdge', { width: 0.36, height: 0.26, depth: 1.9 }, s); b.position.set(px, y + 0.06, pz); b.rotation.y = yaw; edge.push(b);
    const g = B.MeshBuilder.CreateBox('tpInlay', { width: 0.38, height: 0.04, depth: 0.22 }, s); g.position.set(px, y + 0.2, pz); g.rotation.y = yaw; inlay.push(g);
    if (n++ % 3 === 0) { const rn = B.MeshBuilder.CreatePlane('tpRuneP', { width: 0.24, height: 0.24 }, s); rn.position.set(px, y + 0.205, pz); rn.rotation.set(Math.PI / 2, yaw + Math.PI / 4, 0); runes.push(rn); } } });
  merge(edge, dark, root, 'templeEdges'); merge(inlay, gold, root, 'templeInlays'); merge(runes, runeM, root, 'templeRunes');
  // 2. temple gateways over the road (stepped posts, a gold lintel, a glowing teal sigil): road start, the rest stop road, before the exit
  const gate = [], gTrim = [], sig = [];
  const gateAt = (x, z, yaw) => { const y = H(x, z), c = Math.cos(yaw), sn = Math.sin(yaw); const at = (dx, dy, dz) => [x + dx * c + dz * sn, y + dy, z - dx * sn + dz * c];
    for (const sd of [-1, 1]) { for (let k = 0; k < 3; k++) { const p = B.MeshBuilder.CreateBox('tpGateStep', { width: 1.3 - k * 0.25, height: 2, depth: 1.3 - k * 0.25 }, s); p.position.set(...at(sd * 2.6, 1 + k * 2, 0)); p.rotation.y = yaw; gate.push(p); }
      w.addCircle(...[at(sd * 2.6, 0, 0)[0], at(sd * 2.6, 0, 0)[2]], 0.7); }
    const top = B.MeshBuilder.CreateBox('tpLintel', { width: 7.2, height: 0.7, depth: 1.1 }, s); top.position.set(...at(0, 6.3, 0)); top.rotation.y = yaw; gTrim.push(top);
    const top2 = B.MeshBuilder.CreateBox('tpLintel2', { width: 5.6, height: 0.5, depth: 0.9 }, s); top2.position.set(...at(0, 6.9, 0)); top2.rotation.y = yaw; gate.push(top2);
    const ring = B.MeshBuilder.CreateTorus('tpSigil', { diameter: 1.1, thickness: 0.12, tessellation: 14 }, s); ring.position.set(...at(0, 5.3, -0.1)); ring.rotation.set(Math.PI / 2, 0, 0); ring.rotation.y = yaw; ring.rotation.x = Math.PI / 2; sig.push(ring); };
  const p0 = P.paths[0]; if (p0 && p0.length > 1) gateAt(p0[1][0] * 0.6 + p0[0][0] * 0.4, p0[1][1] * 0.6 + p0[0][1] * 0.4, yawOf(p0, 0));
  const p3 = P.paths[3]; if (p3 && p3.length > 2) { gateAt(p3[1][0], p3[1][1], yawOf(p3, 1)); const k = p3.length; gateAt((p3[k - 2][0] + p3[k - 1][0]) / 2, (p3[k - 2][1] + p3[k - 1][1]) / 2, yawOf(p3, k - 2)); }
  merge(gate, stone, root, 'templeGates'); merge(gTrim, gold, root, 'templeGateGold'); merge(sig, runeM, root, 'templeSigils');
  // 3. the great temple on the skyline behind the exit: stepped body, a stair, a gold crown and a glowing chamber door
  { const ex = P.exit || { x: 0, z: 170 }, x = ex.x * 0.4, z = Math.max(ex.z + 70, 230), y = H(x, z) - 1; const body = [], crown = [], door = [];
    for (let k = 0; k < 6; k++) { const sz = 44 - k * 6.5; const b = B.MeshBuilder.CreateBox('tpGreat', { width: sz, height: 5, depth: sz }, s); b.position.set(x, y + 2.5 + k * 5, z); body.push(b); }
    const st = B.MeshBuilder.CreateBox('tpStair', { width: 7, height: 30, depth: 4 }, s); st.position.set(x, y + 13, z - 22); st.rotation.x = -0.62; body.push(st);
    const c = B.MeshBuilder.CreateBox('tpCrown', { width: 8, height: 6, depth: 8 }, s); c.position.set(x, y + 33, z); crown.push(c);
    const sp = B.MeshBuilder.CreateCylinder('tpSpire', { height: 9, diameterTop: 0, diameterBottom: 3, tessellation: 4 }, s); sp.position.set(x, y + 40.5, z); crown.push(sp);
    const d = B.MeshBuilder.CreatePlane('tpDoor', { width: 3.4, height: 4.6 }, s); d.position.set(x, y + 35, z - 4.05); door.push(d);
    merge(body, stone, root, 'templeGreat'); merge(crown, gold, root, 'templeCrown'); merge(door, glowMat('tpDoorM', '#9affea', 1.8), root, 'templeDoor'); }
  // 4. overgrowth: vine curtains on the pillars and ziggurats the kit built
  const vines = []; s.meshes.filter(m => (m.name === 'pillar' || m.name === 'ziggurat') && m.parent && (m.parent === w.root || m.parent.parent === w.root)).slice(0, lite ? 16 : 30).forEach(m => {
    m.computeWorldMatrix(true); m.refreshBoundingInfo(); const bb = m.getBoundingInfo().boundingBox, ext = bb.extendSizeWorld; const side = r() < 0.5 ? 1 : -1;
    const v = B.MeshBuilder.CreatePlane('tpVineP', { width: Math.min(2.4, ext.x * 1.5), height: Math.min(4, ext.y * 1.6), sideOrientation: B.Mesh.DOUBLESIDE }, s);
    v.position.set(bb.centerWorld.x, bb.centerWorld.y + ext.y * 0.15, bb.centerWorld.z + side * (ext.z + 0.03)); vines.push(v); });
  merge(vines, vine, root, 'templeVines');
  // 5. teal fireflies over the ruins (small cap on LOW)
  if (w.particles) w.particles('templeMotes', { emitter: new B.Vector3(0, 3, 70), box: [90, 5, 150], cap: lite ? 60 : 140, rate: lite ? 12 : 28, c1: '#9affe0ff', c2: '#ffe08aff', minSize: 0.06, maxSize: 0.16, life: [3, 7] });
  return root;
}

/* ---------------- Shadow Dimension: inverted colours, floating geometry, soft violet dark ---------------- */
export function shadowArt(w, L, P, H, clear, r) {
  const s = G.scene, root = new B.TransformNode('shadowArt', s); root.parent = w.root; const lite = G.P.lite;
  const white = pbr('sdWhite', { color: '#f4f0ff', rough: 0.35, emissive: '#d8ccff', ei: 0.35 }), ink = pbr('sdInk', { color: '#241a3a', rough: 0.5, metal: 0.2 });
  // 1. inverted road edges: glowing white lines on both sides (the dark ground reads as the page, the light as the ink)
  const lines = []; along(P.paths, 3, (x, z, nx, nz, yaw) => { for (const sd of [-1, 1]) { const px = x + nx * sd * 1.5, pz = z + nz * sd * 1.5; if (clear(px, pz)) continue;
    const l = B.MeshBuilder.CreateBox('sdLine', { width: 0.07, height: 0.04, depth: 2.9 }, s); l.position.set(px, H(px, pz) + 0.05, pz); l.rotation.y = yaw; lines.push(l); } });
  merge(lines, glowMat('sdLineM', '#efe6ff', 1.4), root, 'shadowLines');
  // 2. "strange rules": upside-down islands hanging from the sky (a dark cone of rock with a white tree growing down from it)
  const isl = [], trees = []; for (let k = 0, t = 0; k < (lite ? 7 : 12) && t < 200; t++) { const x = (r() - 0.5) * 140, z = 10 + r() * 190; if (clear(x, z) || Math.abs(x) < 8) continue; const y = H(x, z) + 14 + r() * 12, sz = 3 + r() * 4;
    const top = B.MeshBuilder.CreateCylinder('sdIsle', { height: sz * 1.6, diameterTop: 0, diameterBottom: sz * 2, tessellation: 7 }, s); top.position.set(x, y + sz * 0.8, z); isl.push(top);
    const cap = B.MeshBuilder.CreateCylinder('sdIsleTop', { height: 0.5, diameter: sz * 2, tessellation: 7 }, s); cap.position.set(x, y - 0.25, z); trees.push(cap);
    const tr = B.MeshBuilder.CreateCylinder('sdTree', { height: sz * 1.3, diameterTop: 0.15, diameterBottom: 0.45, tessellation: 5 }, s); tr.position.set(x, y - 0.5 - sz * 0.65, z); trees.push(tr);
    const cr = B.MeshBuilder.CreateIcoSphere('sdCrown', { radius: sz * 0.55, subdivisions: 1, flat: true }, s); cr.position.set(x, y - 0.5 - sz * 1.3, z); trees.push(cr); k++; }
  merge(isl, ink, root, 'shadowIsles'); merge(trees, white, root, 'shadowIsleTrees');
  // 3. floating stairs that climb into nothing beside the road
  const steps = []; for (let k = 0; k < (lite ? 3 : 5); k++) { const x = (r() < 0.5 ? -1 : 1) * (12 + r() * 30), z = 20 + k * 34 + r() * 10; if (clear(x, z)) continue; const y0 = H(x, z) + 1.5, yaw = r() * 6.28, c = Math.cos(yaw), sn = Math.sin(yaw);
    for (let i = 0; i < 9; i++) { const st = B.MeshBuilder.CreateBox('sdStep', { width: 2.2, height: 0.3, depth: 0.9 }, s); st.position.set(x + sn * i * 0.95, y0 + i * 0.75, z + c * i * 0.95); st.rotation.y = yaw; steps.push(st); } }
  merge(steps, white, root, 'shadowStairs');
  // 4. the archive of every word: white pages drifting slowly through the air (one merged, slowly turning set)
  const pages = []; for (let k = 0; k < (lite ? 40 : 80); k++) { const x = (r() - 0.5) * 100, z = r() * 190, y = H(x, z) + 2.5 + r() * 9; const p = B.MeshBuilder.CreatePlane('sdPage', { width: 0.42, height: 0.56, sideOrientation: B.Mesh.DOUBLESIDE }, s);
    p.position.set(x, y, z); p.rotation.set(r() * 3, r() * 3, r() * 3); pages.push(p); }
  const pm = merge(pages, noBloom(glowMat('sdPageM', '#fbf8ff', 1.0, 0.85)), root, 'shadowPages', true); if (pm && w.updaters) { let t = 0; w.updaters.push(dt => { t += dt; pm.position.y = Math.sin(t * 0.4) * 0.6; }); }
  // 5. mirror pools beside the road (glossy dark discs, a white rim): the inverted world reflected
  const pools = [], rims = []; for (let k = 0, t = 0; k < (lite ? 4 : 7) && t < 100; t++) { const x = (r() - 0.5) * 70, z = 15 + r() * 170; if (clear(x, z) || Math.abs(x) < 6) continue; const y = H(x, z) + 0.03, rad = 2 + r() * 2.5;
    const d = B.MeshBuilder.CreateDisc('sdPool', { radius: rad, tessellation: 28 }, s); d.rotation.x = Math.PI / 2; d.position.set(x, y, z); pools.push(d);
    const rm = B.MeshBuilder.CreateTorus('sdRim', { diameter: rad * 2, thickness: 0.09, tessellation: lite ? 16 : 24 }, s); rm.position.set(x, y + 0.02, z); rims.push(rm); k++; }
  merge(pools, pbr('sdMirror', { color: '#140c24', rough: 0.05, metal: 0.9, clear: 1 }), root, 'shadowPools'); merge(rims, glowMat('sdRimM', '#e6d8ff', 1.3), root, 'shadowPoolRims');
  return root;
}

/* ---------------- Dragon's Realm: pink-gold sky, crystal spires, sunset clouds, the tower in the portal ---------------- */
export function dragonArt(w, L, P, H, clear, r) {
  const s = G.scene, root = new B.TransformNode('dragonArt', s); root.parent = w.root; const lite = G.P.lite;
  // 1. crystal spires: tall clusters on the far ring and a few beside the road (the kit's crystals are knee-to-head high)
  const spire = [], spireLo = []; const cluster = (x, z, big) => { const y = H(x, z) - 0.5, nC = 3 + Math.floor(r() * 3); for (let i = 0; i < nC; i++) { const ht = (big ? 18 : 6) + r() * (big ? 26 : 8);
    const c = B.MeshBuilder.CreateCylinder('dgSpire', { height: ht, diameterTop: 0, diameterBottom: ht * 0.16, tessellation: 6 }, s); c.position.set(x + (r() - 0.5) * (big ? 7 : 2.5), y + ht / 2, z + (r() - 0.5) * (big ? 7 : 2.5)); c.rotation.set((r() - 0.5) * 0.35, r() * 3, (r() - 0.5) * 0.35); (big ? spire : spireLo).push(c); }
    if (!big) w.addCircle(x, z, 1.6); };
  for (let k = 0; k < (lite ? 9 : 14); k++) { const a = -1.2 + (k / ((lite ? 9 : 14) - 1)) * 2.4 + (r() - 0.5) * 0.12, rad = 105 + r() * 25; cluster(Math.sin(a) * rad, 80 + Math.cos(a) * rad, true); }
  for (let k = 0, t = 0; k < (lite ? 5 : 8) && t < 80; t++) { const x = (r() < 0.5 ? -1 : 1) * (7 + r() * 22), z = 10 + r() * 160; if (clear(x, z)) continue; cluster(x, z, false); k++; }
  merge(spire, noBloom(glowMat('dgSpireM', '#ffb8e0', 0.8, 0.9)), root, 'dragonSpires'); merge(spireLo, glowMat('dgSpireLoM', '#ffd6a0', 0.7, 0.92), root, 'dragonSpiresNear');
  // 2. sunset cloud banks low on the horizon (soft flattened puffs, pink below, gold on top)
  const cl1 = [], cl2 = []; for (let k = 0; k < (lite ? 10 : 16); k++) { const a = -1.4 + (k / ((lite ? 10 : 16) - 1)) * 2.8, rad = 150 + r() * 22, cx = Math.sin(a) * rad, cz = 70 + Math.cos(a) * rad, cy = 18 + r() * 14;
    for (let i = 0; i < 3; i++) { const sz = 18 + r() * 16; const p = B.MeshBuilder.CreateSphere('dgCloud', { diameter: sz, segments: 6 }, s); p.scaling.y = 0.32; p.position.set(cx + (i - 1) * sz * 0.6, cy + (i === 1 ? 2 : 0), cz); (i === 1 ? cl2 : cl1).push(p); } }
  const cm1 = noBloom(glowMat('dgCloudPink', '#ff9ac8', 0.7, 0.8)), cm2 = noBloom(glowMat('dgCloudGold', '#ffd08a', 0.8, 0.85)); cm1.fogEnabled = false; cm2.fogEnabled = false;
  merge(cl1, cm1, root, 'dragonCloudsPink'); merge(cl2, cm2, root, 'dragonCloudsGold');
  // 3. the tower in the portal: a great gold-rimmed ring of light in front of the far castle silhouette (realms.js buildCastle at z 330)
  // inside the LOW far clip (245 m) once the player is on the road; frames the castle on MEDIUM and up
  { const pz = 232, py = 46; const ring = B.MeshBuilder.CreateTorus('dgPortal', { diameter: 120, thickness: 3.2, tessellation: lite ? 36 : 48 }, s); ring.parent = root; ring.position.set(0, py, pz); ring.rotation.x = Math.PI / 2; ring.isPickable = false;
    const rm = glowMat('dgPortalM', '#ffe0a0', 1.0); rm.fogEnabled = false; ring.material = rm; ring.freezeWorldMatrix();
    const veil = B.MeshBuilder.CreateDisc('dgPortalVeil', { radius: 58, tessellation: 48 }, s); veil.parent = root; veil.position.set(0, py, pz + 2); veil.isPickable = false; const vm = addGlow('dgPortalVeilM', '#ff8ad0', 0.6, 0.16); vm.fogEnabled = false; veil.material = vm;
    const halo = B.MeshBuilder.CreateTorus('dgPortalHalo', { diameter: 128, thickness: 9, tessellation: lite ? 24 : 36 }, s); halo.parent = root; halo.position.set(0, py, pz + 1); halo.rotation.x = Math.PI / 2; halo.isPickable = false; const hm = addGlow('dgPortalHaloM', '#ffb0e0', 0.7, 0.18); hm.fogEnabled = false; halo.material = hm;
    if (w.updaters) w.updaters.push(dt => { veil.rotation.z += dt * 0.05; }); }
  // 4. gold petals drifting on the warm wind
  if (w.particles) w.particles('dragonPetals', { emitter: new B.Vector3(0, 6, 70), box: [90, 8, 150], cap: lite ? 50 : 120, rate: lite ? 10 : 24, c1: '#ffd890ff', c2: '#ff9ad0ff', minSize: 0.08, maxSize: 0.2, life: [4, 8] });
  return root;
}

/* ---------------- Whispering Woods: deep emerald, god rays, glowing plants, mist (README realm table) ---------------- */
export function forestArt(w, L, P, H, clear, r) {
  const s = G.scene, root = new B.TransformNode('forestArt', s); root.parent = w.root; const lite = G.P.lite;
  // 1. glowing plants beside the paths: mushroom clusters (pale stem, glowing cap) and luminous fern tufts
  const stems = [], caps = [], ferns = []; let n = 0;
  along(P.paths, 7, (x, z, nx, nz) => { if (n >= (lite ? 28 : 46) || r() < 0.3) return; const sd = r() < 0.5 ? -1 : 1, d = 2.2 + r() * 3.5, px = x + nx * sd * d, pz = z + nz * sd * d; if (clear(px, pz)) return; const y = H(px, pz); n++;
    if (r() < 0.55) { for (let i = 0; i < 3; i++) { const h = 0.25 + r() * 0.45, ox = (r() - 0.5) * 0.8, oz = (r() - 0.5) * 0.8;
      const st = B.MeshBuilder.CreateCylinder('wwStem', { height: h, diameter: 0.07, tessellation: 5 }, s); st.position.set(px + ox, y + h / 2, pz + oz); stems.push(st);
      const cp = B.MeshBuilder.CreateSphere('wwCap', { diameter: 0.22 + h * 0.4, segments: 4, slice: 0.5 }, s); cp.position.set(px + ox, y + h - 0.02, pz + oz); caps.push(cp); } }
    else { for (let i = 0; i < 5; i++) { const f = B.MeshBuilder.CreatePlane('wwFern', { width: 0.16, height: 0.7 + r() * 0.4, sideOrientation: B.Mesh.DOUBLESIDE }, s); f.position.y = 0.3; f.rotation.set(0.5 + r() * 0.3, i * 1.26 + r() * 0.3, 0); f.bakeCurrentTransformIntoVertices(); f.position.set(px, y, pz); ferns.push(f); } } });
  merge(stems, pbr('wwStemM', { color: '#e8f0e0', rough: 0.8 }), root, 'woodsStems'); merge(caps, glowMat('wwCapM', '#7affc8', 1.2), root, 'woodsCaps'); merge(ferns, glowMat('wwFernM', '#5adf8a', 0.7, 0.9), root, 'woodsFerns');
  // 2. god rays: tall soft shafts slanting down through the canopy (additive, out of the glow layer)
  const rays = []; for (let k = 0, t = 0; k < (lite ? 7 : 12) && t < 100; t++) { const x = (r() - 0.5) * 60, z = 5 + r() * 170; if (clear(x, z)) continue; const y = H(x, z);
    const p = B.MeshBuilder.CreatePlane('wwRay', { width: 2 + r() * 2.5, height: 22, sideOrientation: B.Mesh.DOUBLESIDE }, s); p.position.set(x, y + 10, z); p.rotation.set(0, r() * 3, 0.32); rays.push(p); k++; }
  const rm = addGlow('wwRayM', '#fff4c8', 0.6, 0.09); rm.fogEnabled = false; merge(rays, rm, root, 'woodsRays');
  // 3. mist banks low over the forest floor
  const mist = []; for (let k = 0; k < (lite ? 8 : 14); k++) { const x = (r() - 0.5) * 90, z = r() * 180; const d = B.MeshBuilder.CreateDisc('wwMist', { radius: 7 + r() * 8, tessellation: 18 }, s); d.rotation.x = Math.PI / 2; d.position.set(x, H(x, z) + 0.5 + r() * 0.6, z); mist.push(d); }
  merge(mist, addGlow('wwMistM', '#c8f0dc', 0.5, 0.1), root, 'woodsMist');
  // 4. hanging vines from the kit's trees (thin green strands)
  const vines = []; s.meshes.filter(m => /tree|trunk/i.test(m.name) && m.parent && (m.parent === w.root || m.parent.parent === w.root) && m.getTotalVertices() > 0).slice(0, lite ? 14 : 24).forEach(m => {
    m.computeWorldMatrix(true); m.refreshBoundingInfo(); const bb = m.getBoundingInfo().boundingBox, c = bb.centerWorld, ex = bb.extendSizeWorld; if (ex.y > 40 || ex.x > 12) return;
    for (let i = 0; i < 3; i++) { const len = 2 + r() * 3, a = r() * 6.28; const v = B.MeshBuilder.CreatePlane('wwVine', { width: 0.12, height: len, sideOrientation: B.Mesh.DOUBLESIDE }, s); v.position.set(c.x + Math.cos(a) * ex.x * 0.6, bb.maximumWorld.y - ex.y * 0.35 - len / 2, c.z + Math.sin(a) * ex.z * 0.6); v.rotation.y = a; vines.push(v); } });
  merge(vines, pbr('wwVineM', { color: '#2f6a3a', rough: 0.9, backface: false }), root, 'woodsVines');
  if (w.particles) w.particles('woodsSpores', { emitter: new B.Vector3(0, 2, 70), box: [80, 4, 150], cap: lite ? 50 : 120, rate: lite ? 10 : 24, c1: '#a8ffd0ff', c2: '#fff0a0ff', minSize: 0.05, maxSize: 0.13, life: [3, 7] });
  return root;
}
