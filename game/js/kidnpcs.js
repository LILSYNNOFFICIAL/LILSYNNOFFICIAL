// ROAD TO HER · LOGAN + AUTUMN kid models (README 221, Hark design 2026-12-30; owner may change).
// Before: both kids were the generic hooded NPC (makeHooded) scaled to 0.7, so the blacksmith and the merchant looked like every
// other robed stranger. Now each one is its own procedural figure in the game's existing NPC style (primitive shapes, PBR, no
// textures), built at kid height (~1.3 m) so callers do NOT scale them:
//   LOGAN  = young blacksmith: linen shirt with rolled sleeves, a thick leather apron with a neck strap, leather gloves, work boots,
//            messy dark hair with amber goggles pushed up on it, soot smudges on cheek / apron / forearm, a hammer in his right hand
//            that swings slowly (as if working the anvil beside him).
//   AUTUMN = young merchant girl: autumn colours (rust skirt, burnt-orange top, mustard scarf), auburn hair in two braids with a leaf
//            clip, a leather satchel on a cross strap, little boots; opts.stall adds a small crate of gourds / apples beside her,
//            opts.lantern a lantern on that crate (dark maps). She sways gently.
// PHONE BUDGET: every part of one colour family is baked into ONE mesh with vertex colours (one PBR material per kid), metal
//   bits are a second mesh, the swinging arm a third: Logan = 3 draws, Autumn = 1 draw (+2 with the stall, +lantern). Low
//   tessellation everywhere: Logan ~1.3k triangles, Autumn ~1.4k (+0.3k stall). The old hooded kid was ~1.1k tris and 3 draws.
// API: makeLoganKid(name) / makeAutumnKid(name, { stall, lantern }) -> { root, arm }, same shape as makeHooded (root is a
//   TransformNode; parent it, position it, rotate it). __rthKids.tris(root) counts triangles (tests).
import { G, pbr, addShadowCaster, blobShadow } from './gfx.js';
import { makeLantern } from './world.js';
const B = window.BABYLON;
const MB = () => B.MeshBuilder;

// paint a part one colour (vertex colours), so parts of different colours can share one mesh + one material
function paint(m, hex) { const c = B.Color3.FromHexString(hex); const n = m.getTotalVertices(); const a = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { a[i * 4] = c.r; a[i * 4 + 1] = c.g; a[i * 4 + 2] = c.b; a[i * 4 + 3] = 1; } m.setVerticesData(B.VertexBuffer.ColorKind, a); return m; }
// part helpers: every part is created, placed, painted and collected; bake() merges a list into one mesh under parent
function kit(s, list) {
  const at = (m, x, y, z, hex, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.scaling.set(sx, sy, sz); paint(m, hex); list.push(m); return m; };
  return {
    box: (w, h, d, x, y, z, hex, r = [0, 0, 0]) => at(MB().CreateBox('kp', { width: w, height: h, depth: d }, s), x, y, z, hex, ...r),
    cyl: (h, dt, db, x, y, z, hex, tess = 8, r = [0, 0, 0]) => at(MB().CreateCylinder('kp', { height: h, diameterTop: dt, diameterBottom: db, tessellation: tess }, s), x, y, z, hex, ...r),
    sph: (d, x, y, z, hex, seg = 6, sc = [1, 1, 1], r = [0, 0, 0]) => at(MB().CreateSphere('kp', { diameter: d, segments: seg }, s), x, y, z, hex, ...r, ...sc),
    dot: (d, x, y, z, hex, sc = [1, 1, 1], r = [0, 0, 0]) => at(MB().CreatePolyhedron('kp', { type: 1, size: d / 2.83 }, s), x, y, z, hex, ...r, ...sc),
    tor: (d, t, x, y, z, hex, tess = 10, r = [0, 0, 0], sc = [1, 1, 1]) => at(MB().CreateTorus('kp', { diameter: d, thickness: t, tessellation: tess }, s), x, y, z, hex, ...r, ...sc),
  };
}
function bake(name, list, parent, mat) { if (!list.length) return null; const m = B.Mesh.MergeMeshes(list, true, true); if (!m) return null; m.name = name; m.parent = parent; m.material = mat; m.useVertexColors = true; m.isPickable = false; m.receiveShadows = true; return m; }
// one shared material per kid (albedo white x vertex colour); cached by name across maps
const clothMat = (name, rough = 0.88) => pbr(name, { color: '#ffffff', rough });
const metalMat = () => pbr('kidMetal', { color: '#8d8f98', metal: 0.85, rough: 0.38 });
// a slow idle on a node, removed when the node is disposed (level teardown)
function idle(node, fn) { const s = G.scene; const t0 = Math.random() * 6; const ob = s.onBeforeRenderObservable.add(() => { if (!node.isEnabled()) return; fn(t0 + performance.now() / 1000); });
  node.onDisposeObservable.addOnce(() => s.onBeforeRenderObservable.remove(ob)); }

// tests: KIDPOSE.logan = 0..1 freezes Logan's swing at that phase (0.62 = top of the swing); null = real time
export const KIDPOSE = { logan: null };

// ---------------- LOGAN, the young blacksmith ----------------
export function makeLoganKid(name = 'loganKid') {
  const s = G.scene; const root = new B.TransformNode(name, s); const body = [], metal = [], arm = []; const K = kit(s, body);
  const SKIN = '#c58a62', HAIR = '#24150c', SHIRT = '#b8ab92', APRON = '#6a3b1f', LEATHER = '#3a2414', PANTS = '#3b342e', BOOT = '#1f1712', SOOT = '#1b1716', AMBER = '#d88a2a';
  // legs + boots
  for (const sx of [-0.085, 0.085]) { K.cyl(0.46, 0.12, 0.13, sx, 0.31, 0, PANTS, 7); K.box(0.13, 0.1, 0.21, sx, 0.05, 0.03, BOOT); }
  // torso (linen shirt) + belt
  K.cyl(0.44, 0.27, 0.31, 0, 0.75, 0, SHIRT, 9); K.cyl(0.06, 0.315, 0.315, 0, 0.56, 0, LEATHER, 9);
  // leather apron: bib + long front panel + neck strap + side ties, soot smudges on it
  K.box(0.24, 0.3, 0.03, 0, 0.82, 0.15, APRON); K.box(0.34, 0.56, 0.035, 0, 0.42, 0.165, APRON, [-0.04, 0, 0]);   // the bib overlaps the long panel: one apron
  K.tor(0.24, 0.022, 0, 0.98, 0.04, APRON, 8, [1.25, 0, 0]); K.box(0.42, 0.03, 0.05, 0, 0.6, 0.12, APRON);
  K.cyl(0.006, 0.1, 0.1, 0.07, 0.4, 0.186, SOOT, 6, [Math.PI / 2 - 0.04, 0, 0]); K.cyl(0.006, 0.075, 0.075, -0.08, 0.78, 0.167, SOOT, 6, [Math.PI / 2, 0, 0]);   // soot smudges (flat discs on the apron)
  // left arm hangs: rolled sleeve, bare forearm (soot), glove
  K.cyl(0.2, 0.1, 0.11, -0.19, 0.84, 0, SHIRT, 7, [0, 0, -0.12]); K.cyl(0.05, 0.115, 0.115, -0.2, 0.74, 0, SHIRT, 7); K.cyl(0.2, 0.085, 0.09, -0.215, 0.61, 0.01, SKIN, 7, [0, 0, -0.08]);
  K.cyl(0.004, 0.05, 0.05, -0.215, 0.63, 0.047, SOOT, 6, [Math.PI / 2, 0, 0]); K.dot(0.1, -0.225, 0.49, 0.02, LEATHER, [1, 1.15, 1]);
  // neck, head, ears, eyes, soot on the cheek
  K.cyl(0.08, 0.09, 0.1, 0, 1.0, 0, SKIN, 7); K.sph(0.3, 0, 1.16, 0.01, SKIN, 5, [1, 1.06, 1]);
  for (const sx of [-1, 1]) { K.dot(0.06, sx * 0.148, 1.15, 0, SKIN, [0.5, 1, 0.8]); K.dot(0.045, sx * 0.055, 1.18, 0.152, '#1a120e', [1, 1.2, 0.5]); K.box(0.07, 0.016, 0.02, sx * 0.058, 1.225, 0.148, HAIR, [0, 0, sx * -0.15]); }
  K.cyl(0.004, 0.055, 0.055, 0.075, 1.12, 0.143, SOOT, 6, [Math.PI / 2 - 0.5, 0.45, 0]);   // soot on his cheek
  // messy dark hair: a cap + a few tufts, and the goggles pushed up on it (strap + two amber lenses)
  K.sph(0.32, 0, 1.22, -0.015, HAIR, 4, [1.02, 0.78, 1.02]); for (const [x, z, r] of [[-0.08, 0.1, -0.5], [0.04, 0.12, -0.7], [0.11, 0.06, -0.3], [-0.12, -0.05, 0.3]]) K.cyl(0.1, 0.0, 0.07, x, 1.34, z, HAIR, 4, [r, 0, x * 3]);
  K.tor(0.31, 0.025, 0, 1.25, 0, LEATHER, 10, [0.28, 0, 0], [1, 1, 1.02]);
  for (const sx of [-0.06, 0.06]) { K.cyl(0.035, 0.085, 0.085, sx, 1.27, 0.125, LEATHER, 8, [1.1, 0, 0]); K.cyl(0.02, 0.06, 0.06, sx, 1.276, 0.142, AMBER, 8, [1.1, 0, 0]); }
  // right arm in its own pivot (shoulder), holding the hammer: it swings
  const pivot = new B.TransformNode(name + 'Arm', s); pivot.parent = root; pivot.position.set(0.19, 0.94, 0);
  const KA = kit(s, arm); KA.cyl(0.2, 0.1, 0.11, 0, -0.1, 0, SHIRT, 7); KA.cyl(0.05, 0.115, 0.115, 0, -0.2, 0, SHIRT, 7); KA.cyl(0.2, 0.085, 0.09, 0, -0.32, 0.02, SKIN, 7);
  KA.dot(0.1, 0, -0.44, 0.05, LEATHER, [1, 1.1, 1]); KA.cyl(0.42, 0.035, 0.04, 0, -0.44, 0.22, '#6b4a2c', 6, [Math.PI / 2, 0, 0]);
  const KM = kit(s, metal); KM.box(0.09, 0.16, 0.09, 0, -0.44, 0.42, '#8d8f98'); KM.box(0.05, 0.05, 0.035, 0, -0.415, 0.475, '#c9cbd2');   // hammer head + bright face
  K.box(0.06, 0.05, 0.02, 0, 0.6, 0.15, '#b08a3a');   // apron buckle (painted brass, part of the body mesh)
  const mB = bake(name + 'Body', body, root, clothMat('loganKidMat')); const mA = bake(name + 'ArmMesh', arm, pivot, clothMat('loganKidMat'));
  bake(name + 'Hammer', metal, pivot, metalMat());
  addShadowCaster(root, true, true); blobShadow(root, 0.42);
  // work loop: lift slowly, strike quickly, rest (about one blow every 2.4 s).
  // README 222: the old lift went to -1.4 rad, so the hammer head ended up right in front of his face (y ~1.28, x 0.19, z 0.5) at
  // the top of the swing. Now the arm is tilted outward (rotation.z 0.55, applied before the pitch, so the whole swing runs in a
  // plane ~0.23 m outside his right shoulder, hammer at x ~0.42) and the lift stops at -0.6 rad: the hammer head tops out at
  // shoulder height (centre ~0.87 m, top ~0.97 m, below his chin ~1.0 m) out to his right and in front of his chest, then strikes down (+0.25 rad,
  // head ~0.45 m) and eases back to rest. It never crosses his face from any side (tools/tests/kids222.mjs checks every phase).
  pivot.rotation.z = 0.55;
  idle(pivot, t => { const p = KIDPOSE.logan != null ? KIDPOSE.logan : (t % 2.4) / 2.4;
    const a = p < 0.62 ? 0.1 - 0.7 * (p / 0.62) : p < 0.72 ? -0.6 + 0.85 * ((p - 0.62) / 0.1) : 0.25 - 0.15 * ((p - 0.72) / 0.28); pivot.rotation.x = a; });
  return { root, arm: pivot, kind: 'logan' };
}

// ---------------- AUTUMN, the young merchant ----------------
export function makeAutumnKid(name = 'autumnKid', opts = {}) {
  const s = G.scene; const root = new B.TransformNode(name, s); const body = []; const K = kit(s, body);
  const SKIN = '#e3ad86', HAIR = '#8c3517', TOP = '#d9772a', SKIRT = '#a8432a', SCARF = '#e2a531', STOCK = '#4a2a1c', BOOT = '#5a3420', BAG = '#7a4a26', LEAF = '#e8561e';
  // boots, stockings, skirt (rust, flared) with a darker hem
  for (const sx of [-0.075, 0.075]) { K.box(0.11, 0.1, 0.18, sx, 0.05, 0.02, BOOT); K.cyl(0.3, 0.09, 0.1, sx, 0.24, 0, STOCK, 6); }
  K.cyl(0.36, 0.27, 0.5, 0, 0.53, 0, SKIRT, 10); K.cyl(0.04, 0.51, 0.51, 0, 0.36, 0, '#7e2f1c', 10);
  // top (burnt orange) + scarf (mustard) with a hanging end
  K.cyl(0.34, 0.24, 0.28, 0, 0.86, 0, TOP, 9); K.tor(0.22, 0.06, 0, 1.02, 0, SCARF, 8); K.box(0.07, 0.2, 0.03, 0.06, 0.92, 0.13, SCARF, [0.1, 0, 0.12]);
  // arms: sleeves + hands, the left resting on the satchel, the right a little forward (offering)
  K.cyl(0.3, 0.08, 0.09, -0.16, 0.85, 0.01, TOP, 7, [0, 0, -0.18]); K.dot(0.07, -0.19, 0.69, 0.03, SKIN);
  K.cyl(0.3, 0.08, 0.09, 0.16, 0.86, 0.06, TOP, 7, [-0.5, 0, 0.16]); K.dot(0.07, 0.19, 0.73, 0.17, SKIN);
  // satchel on a cross strap (strap over the right shoulder, bag on the left hip) + flap
  K.box(0.03, 0.62, 0.025, 0.0, 0.84, 0.135, BAG, [0, 0, 0.62]); K.box(0.2, 0.17, 0.08, -0.2, 0.62, 0.08, BAG); K.box(0.21, 0.08, 0.09, -0.2, 0.68, 0.085, '#5e3519');
  // head, eyes, a little blush
  K.cyl(0.07, 0.08, 0.09, 0, 1.07, 0, SKIN, 7); K.sph(0.28, 0, 1.22, 0.01, SKIN, 5, [1, 1.05, 1]);
  for (const sx of [-1, 1]) { K.dot(0.042, sx * 0.05, 1.235, 0.143, '#231410', [1, 1.25, 0.5]); K.dot(0.05, sx * 0.075, 1.18, 0.135, '#e98a74', [1, 0.6, 0.4]); }
  // auburn hair: cap with a fringe, two braids with tied ends, a leaf clip
  K.sph(0.3, 0, 1.27, -0.02, HAIR, 4, [1.04, 0.85, 1.06]); K.box(0.2, 0.035, 0.04, 0, 1.315, 0.125, HAIR, [0.55, 0, 0]);   // fringe
  for (const sx of [-1, 1]) { K.cyl(0.3, 0.06, 0.08, sx * 0.13, 1.05, -0.04, HAIR, 6, [0.15, 0, sx * -0.12]); K.dot(0.07, sx * 0.15, 0.88, -0.02, SCARF); K.cyl(0.06, 0.035, 0.055, sx * 0.15, 0.83, -0.02, HAIR, 5); }
  K.dot(0.09, 0.1, 1.36, 0.06, LEAF, [1, 0.35, 0.6], [0, 0.4, 0.5]);
  const mB = bake(name + 'Body', body, root, clothMat('autumnKidMat'));
  // optional little stall: a crate with gourds and apples (+ a lantern on it)
  let crate = null;
  if (opts.stall || opts.lantern) { const cl = [], KC = kit(s, cl); const cx = 0.55, cz = 0.2;
    KC.box(0.5, 0.36, 0.36, cx, 0.18, cz, '#7d5532'); KC.box(0.52, 0.04, 0.38, cx, 0.31, cz, '#5e3e22'); KC.box(0.52, 0.04, 0.38, cx, 0.06, cz, '#5e3e22');
    for (const [x, z, d, c] of [[-0.12, -0.05, 0.16, '#e0731f'], [0.06, 0.06, 0.14, '#d8941f'], [0.15, -0.07, 0.11, '#b8301f'], [-0.03, 0.08, 0.1, '#c8381f']]) KC.sph(d, cx + x, 0.38 + d * 0.35, cz + z, c, 3, [1, 0.8, 1]);
    crate = bake(name + 'Crate', cl, root, clothMat('autumnCrateMat', 0.9));
    if (opts.lantern) { const l = makeLantern(opts.lanternColor || '#ffb347'); l.root.parent = root; l.root.position.set(0.72, 0.36, 0.3); l.root.scaling.setAll(0.75); } }
  addShadowCaster(mB, false, true); blobShadow(root, 0.4);
  idle(root, t => { if (mB) { mB.rotation.z = Math.sin(t * 1.1) * 0.025; mB.position.y = Math.sin(t * 2.2) * 0.006; } });
  return { root, arm: null, kind: 'autumn', crate };
}

// tests: triangle + draw count of a kid
export function kidStats(root) { const ms = root.getChildMeshes(false).filter(m => m.getTotalIndices && m.getTotalIndices() && m.isEnabled() && m.isVisible && !/blob/i.test(m.name));
  return { draws: ms.length, tris: ms.reduce((a, m) => a + m.getTotalIndices() / 3, 0) }; }
window.__rthKids = { makeLoganKid, makeAutumnKid, kidStats, pose: KIDPOSE };
