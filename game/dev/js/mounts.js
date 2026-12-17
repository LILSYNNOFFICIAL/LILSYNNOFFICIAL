// DEV MOUNTS (2026-12-13, owner 3:00 AM PT code DEVMOUNT: "PINK WOLF mount, +100 run speed, hella fast", with its own attacks;
// owner 3:01 AM PT code DEVFLY: a DRAGON you ride, same +100 run speed, that FLIES). README owner log 142-143.
// Speed: the game's speed unit is a multiplier on his run speed (player.js: walk 2.1 / run 5.0 / sprint 7.6 m/s x game.speedMul());
// gear and mounts are written as "+N%" (Blue Elephant "+40 speed" = x1.4, Woofer Glider +60% = x1.6), so "+100 run speed" = x2.0:
// run 10 m/s, sprint 15.2 m/s. The fastest mount, still steerable (the camera and collide keep up at 15 m/s).
// Models: built from primitives in code, every repeated part an instance of one source mesh, 4-5 small materials, no textures.
// Wolf attacks while ridden (Fang Snap / Pounce Rush / Moon Howl) go through game.damage + the status core. Every number PROPOSED.
import { G, glowMat, pbr } from './gfx.js';
import { Status } from './status.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

// ---------- tuning (PROPOSED) ----------
export const WOLF_ATK = {
  bite:   { name: 'Fang Snap',   ic: '🦷', dmg: 22, range: 2.8, cd: 0.45, bleed: 0.5 },          // basic attack: front bite, 50% chance to Bleed
  pounce: { name: 'Pounce Rush', ic: '💨', dmg: 38, range: 8, cd: 3.0, stun: 1.0, leap: 0.32 },  // dash at the target, hit + Stun 1 s
  breath: { name: 'Element Breath', ic: '🔥', dmg: 26, range: 7.5, cone: 0.6, cd: 1.1 },        // README 161 store dragons: cone in front (cos 0.6 ~ 53 deg), element status
  howl:   { name: 'Moon Howl',   ic: '🌙', dmg: 10, radius: 7, cd: 8.0, stun: 1.5, fear: 2 },    // ring round him: small hit, Stun (stagger) 1.5 s + Fear 2 s
};
export const FLY = { climb: 7.5, descend: 9, ceiling: 45, takeoff: 6.5, hoverDamp: 4 };        // m/s up / down, max height over the ground (m)
export const RIDE_Y = { wolf: 0.92, dragon: 1.42, car: 0.28 };                                            // his feet on the saddle

// ---------- helpers ----------
export const noPick = (root) => { for (const m of root.getChildMeshes(false)) { m.isPickable = false; m.receiveShadows = false; } };
export function sphere(name, mat, parent, pos, scl, seg = 8) { const m = B.MeshBuilder.CreateSphere(name, { diameter: 1, segments: seg }, G.scene); m.material = mat; m.parent = parent; m.position.copyFrom(pos); m.scaling.copyFrom(scl); return m; }
export function cyl(name, mat, parent, pos, h, dt, db, tess = 10) { const m = B.MeshBuilder.CreateCylinder(name, { height: h, diameterTop: dt, diameterBottom: db, tessellation: tess }, G.scene); m.material = mat; m.parent = parent; m.position.copyFrom(pos); return m; }
export const inst = (src, name, parent, pos, rot, scl) => { const i = src.createInstance(name); i.parent = parent; i.position.copyFrom(pos); if (rot) i.rotation.copyFrom(rot); if (scl) i.scaling.copyFrom(scl); return i; };

// a leg: hip node + thigh + shin + paw; the first leg owns the meshes, the others are instances of them
export function leg(prefix, parent, hip, mats, dims, src, pawSeg = 8) {
  const node = new B.TransformNode(prefix + 'Hip', G.scene); node.parent = parent; node.position.copyFrom(hip);
  const [h1, h2, d1, d2, paw] = dims; const parts = [[V3(0, -h1 / 2, 0)], [V3(0, -h1 - h2 / 2, 0.03)], [V3(0, -h1 - h2 - paw[1] * 0.3, 0.06)]];
  if (!src) {
    const a = cyl(prefix + 'Thigh', mats.fur, node, parts[0][0], h1, d1, d1 * 0.75, 9);
    const b = cyl(prefix + 'Shin', mats.dark, node, parts[1][0], h2, d1 * 0.7, d2, 8);
    const c = sphere(prefix + 'Paw', mats.dark, node, parts[2][0], V3(paw[0], paw[1], paw[2]), pawSeg);
    return { node, src: [a, b, c] };
  }
  src.forEach((s, k) => inst(s, prefix + 'Leg' + k, node, parts[k][0])); return { node, src };
}

// ---------- the Pink Wolf ----------
// tint (README 161, store wolves): { key, body, dark, light, glow } from mountdex ELEMENTS; no tint = the Pink Wolf as before
const _glow = {}; export const glowC = (name, hex, k = 1.5) => { const n = name + hex + k; const m = _glow[n]; if (m && !m._rthDead && m.getScene()) return m; const g = glowMat(name, hex, k); g.onDisposeObservable.addOnce(() => { g._rthDead = true; }); return (_glow[n] = g); };
export function buildWolf(parent, tint = null) {
  const s = G.scene; const root = new B.TransformNode('mountWolf', s); root.parent = parent; const T = tint || { key: '', body: '#ff8fc8', dark: '#e0579f', light: '#ffd6ea', glow: '#7ff6ff' };
  const mats = { fur: pbr('wolfFur' + T.key, { color: T.body, rough: 0.88 }), dark: pbr('wolfFurDark' + T.key, { color: T.dark, rough: 0.9 }), light: pbr('wolfMuzzle' + T.key, { color: T.light, rough: 0.85 }),
    nose: pbr('wolfNose', { color: '#2e1026', rough: 0.4 }), eye: glowC('wolfEye', T.glow, 1.6), rune: glowC('wolfRune', T.glow, 1.2) };
  const body = new B.TransformNode('wolfBody', s); body.parent = root;
  sphere('wolfTorso', mats.fur, body, V3(0, 0.84, -0.05), V3(0.6, 0.56, 1.5));
  sphere('wolfChest', mats.fur, body, V3(0, 0.92, 0.5), V3(0.72, 0.74, 0.78));
  sphere('wolfBelly', mats.light, body, V3(0, 0.7, 0.25), V3(0.48, 0.34, 0.9));
  sphere('wolfHaunch', mats.fur, body, V3(0, 0.86, -0.58), V3(0.64, 0.62, 0.72));
  sphere('wolfNeck', mats.fur, body, V3(0, 1.13, 0.86), V3(0.46, 0.58, 0.5)).rotation.x = -0.55;
  // ruff of fur round the neck + a ridge of tufts down the back (one cone, many instances)
  const tuft = cyl('wolfTuft', mats.dark, body, V3(0, 1.2, 0.62), 0.32, 0, 0.18, 5); tuft.rotation.x = -0.9;
  for (let k = 0; k < 7; k++) { const z = 0.45 - k * 0.22; inst(tuft, 'wolfTuftI', body, V3(0, 1.1 - k * 0.012, z), V3(-1.25, 0, 0), V3(1, 0.8 - k * 0.06, 1)); }
  for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) inst(tuft, 'wolfRuffI', body, V3(sx * 0.3, 1.05 - k * 0.12, 0.78), V3(-0.6, 0, sx * 1.1), V3(1.1, 0.9, 1.1));
  // head
  const head = new B.TransformNode('wolfHead', s); head.parent = body; head.position.set(0, 1.38, 1.1);
  sphere('wolfSkull', mats.fur, head, V3(0, 0, 0), V3(0.5, 0.44, 0.54));
  const snout = cyl('wolfSnout', mats.light, head, V3(0, -0.07, 0.34), 0.42, 0.17, 0.3, 10); snout.rotation.x = Math.PI / 2;
  sphere('wolfNoseTip', mats.nose, head, V3(0, -0.02, 0.56), V3(0.11, 0.08, 0.08), 8);
  const jaw = B.MeshBuilder.CreateBox('wolfJaw', { width: 0.18, height: 0.05, depth: 0.32 }, s); jaw.material = mats.light; jaw.parent = head; jaw.position.set(0, -0.17, 0.3);
  const ear = cyl('wolfEar', mats.fur, head, V3(-0.15, 0.27, -0.06), 0.3, 0, 0.19, 4); ear.rotation.set(-0.15, 0, 0.22);
  inst(ear, 'wolfEarR', head, V3(0.15, 0.27, -0.06), V3(-0.15, 0, -0.22));
  const eye = sphere('wolfEyeL', mats.eye, head, V3(-0.13, 0.06, 0.2), V3(0.075, 0.06, 0.05), 8); inst(eye, 'wolfEyeR', head, V3(0.13, 0.06, 0.2));
  // legs (front pair a little longer), tail
  const dims = [0.46, 0.4, 0.2, 0.12, [0.17, 0.1, 0.24]]; const L0 = leg('wolfFL', body, V3(-0.24, 0.9, 0.55), mats, dims, null);
  const legs = [L0.node, leg('wolfFR', body, V3(0.24, 0.9, 0.55), mats, dims, L0.src).node, leg('wolfBL', body, V3(-0.25, 0.88, -0.6), mats, dims, L0.src).node, leg('wolfBR', body, V3(0.25, 0.88, -0.6), mats, dims, L0.src).node];
  const tail = new B.TransformNode('wolfTail', s); tail.parent = body; tail.position.set(0, 1.0, -1.08); tail.rotation.x = -2.2;
  const t0 = cyl('wolfTailA', mats.fur, tail, V3(0, 0.25, 0), 0.5, 0.26, 0.16, 8); inst(t0, 'wolfTailB', tail, V3(0, 0.62, 0.03), null, V3(0.8, 0.7, 0.8));
  const tip = cyl('wolfTailTip', mats.rune, tail, V3(0, 0.9, 0.05), 0.28, 0, 0.2, 8); tip.scaling.set(1, 1, 1);
  // README 161 look pass: cheek fluff (longer face silhouette), glowing claws on each paw, a glowing rune stripe down the spine
  for (const sx of [-1, 1]) inst(tuft, 'wolfCheekI', head, V3(sx * 0.24, -0.1, 0.05), V3(-0.3, 0, sx * 1.6), V3(0.9, 0.7, 0.9));
  const claw = cyl('wolfClaw', mats.rune, legs[0], V3(0, -0.98, 0.16), 0.1, 0, 0.05, 4); claw.rotation.x = 1.3; for (let k = 1; k < 4; k++) inst(claw, 'wolfClawI', legs[k], V3(0, -0.98, 0.16), V3(1.3, 0, 0));
  const rune = B.MeshBuilder.CreateBox('wolfRune', { width: 0.05, height: 0.02, depth: 1.1 }, s); rune.material = mats.rune; rune.parent = body; rune.position.set(0, 1.135, -0.1);
  noPick(root); root.setEnabled(false);
  let ph = 0;
  const anim = (dt, speed, t, extra = {}) => {   // speed 0..1 of a full sprint
    ph += dt * (3 + speed * 11); const a = Math.sin(ph) * 0.65 * Math.min(1, speed * 1.6);
    legs[0].rotation.x = a; legs[3].rotation.x = a * 0.9; legs[1].rotation.x = -a; legs[2].rotation.x = -a * 0.9;
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * speed + Math.sin(t * 2) * 0.008;
    head.rotation.x = Math.sin(ph * 2) * 0.05 * speed - (extra.howl > 0 ? 0.9 * Math.min(1, extra.howl * 3) : 0); jaw.position.y = -0.17 - (extra.bite > 0 || extra.howl > 0 ? 0.07 : 0);
    tail.rotation.x = -2.2 + Math.sin(t * 3) * 0.12 + speed * 0.5; tail.rotation.z = Math.sin(t * 2.3) * 0.25;
    body.rotation.x = extra.pounce > 0 ? -0.25 : 0;
  };
  return { root, anim, rideY: RIDE_Y.wolf, kind: 'wolf' };
}

// ---------- the Dev Dragon ----------
export function wingMesh(name, mat) {   // a fan membrane: shoulder + finger tips (local +x outwards), both sides drawn
  const tips = [[0, 0, 0.55], [1.2, 0.25, 0.75], [2.3, 0.35, 0.45], [3.1, 0.3, -0.1], [2.5, 0.12, -0.75], [1.6, 0.05, -1.05], [0.6, 0, -0.85], [0, 0, -0.45]];
  const pos = [0, 0, 0]; for (const t of tips) pos.push(t[0], t[1], t[2]);
  const fixed = []; for (let k = 1; k < tips.length; k++) fixed.push(0, k, k + 1);
  const vd = new B.VertexData(); vd.positions = pos; vd.indices = fixed; const nrm = []; B.VertexData.ComputeNormals(pos, vd.indices, nrm); vd.normals = nrm;
  const m = new B.Mesh(name, G.scene); vd.applyToMesh(m); m.material = mat; return m;
}
export function buildDragon(parent, tint = null) {   // tint (README 161, store dragons): element colours, glowing spines / spade / throat
  const s = G.scene; const root = new B.TransformNode('mountDragon', s); root.parent = parent; const T = tint || { key: '', body: '#5b2b93', dark: '#3a1a63', light: '#f2c55c', glow: '#ffd84d', mem: '#c23aa4' };
  const mem = pbr('dragonWing' + T.key, { color: T.mem || T.dark, rough: 0.7 }); mem.backFaceCulling = false; mem.twoSidedLighting = true;
  const mats = { fur: pbr('dragonScale' + T.key, { color: T.body, rough: 0.55, metal: 0.15 }), dark: pbr('dragonScaleDark' + T.key, { color: T.dark, rough: 0.6 }), light: pbr('dragonBelly' + T.key, { color: T.light, rough: 0.6 }),
    horn: tint ? glowC('dragonSpineG', T.glow, 1.1) : pbr('dragonHorn', { color: '#f4ead8', rough: 0.5 }), eye: glowC('dragonEye', T.glow, 1.8), mem, throat: glowC('dragonThroat', T.glow, 1.4) };
  const body = new B.TransformNode('dragonBody', s); body.parent = root;
  sphere('dragonTorso', mats.fur, body, V3(0, 1.25, -0.1), V3(0.95, 0.9, 2.3), 10);
  sphere('dragonBellyM', mats.light, body, V3(0, 1.0, 0.05), V3(0.72, 0.5, 1.9), 6);
  sphere('dragonChest', mats.fur, body, V3(0, 1.38, 0.85), V3(0.95, 0.95, 0.95), 8);
  // neck: 4 shrinking spheres curving up and forward, head on top
  const nk = sphere('dragonNeck', mats.fur, body, V3(0, 1.75, 1.3), V3(0.6, 0.62, 0.62), 6);
  const nkPts = [[0, 2.1, 1.6, 0.54], [0, 2.45, 1.85, 0.48], [0, 2.75, 2.1, 0.44]]; for (const [x, y, z, k] of nkPts) inst(nk, 'dragonNeckI', body, V3(x, y, z), null, V3(k, k, k));
  const head = new B.TransformNode('dragonHead', s); head.parent = body; head.position.set(0, 3.0, 2.38);
  sphere('dragonSkull', mats.fur, head, V3(0, 0, 0), V3(0.58, 0.48, 0.66));
  const snout = B.MeshBuilder.CreateBox('dragonSnout', { width: 0.38, height: 0.26, depth: 0.6 }, s); snout.material = mats.fur; snout.parent = head; snout.position.set(0, -0.06, 0.45);
  const jaw = B.MeshBuilder.CreateBox('dragonJaw', { width: 0.32, height: 0.08, depth: 0.55 }, s); jaw.material = mats.light; jaw.parent = head; jaw.position.set(0, -0.22, 0.4);
  const horn = cyl('dragonHornL', mats.horn, head, V3(-0.18, 0.28, -0.22), 0.55, 0, 0.13, 6); horn.rotation.set(-1.0, 0, 0.25);
  inst(horn, 'dragonHornR', head, V3(0.18, 0.28, -0.22), V3(-1.0, 0, -0.25)); inst(horn, 'dragonHornS', head, V3(-0.12, 0.08, 0.6), V3(-0.5, 0, 0.1), V3(0.4, 0.4, 0.4)); inst(horn, 'dragonHornS2', head, V3(0.12, 0.08, 0.6), V3(-0.5, 0, -0.1), V3(0.4, 0.4, 0.4));
  const eye = sphere('dragonEyeL', mats.eye, head, V3(-0.2, 0.08, 0.22), V3(0.09, 0.07, 0.06), 5); inst(eye, 'dragonEyeR', head, V3(0.2, 0.08, 0.22));
  // spines down the neck, back and tail (one cone, instances)
  const spine = cyl('dragonSpine', mats.horn, body, V3(0, 2.0, 1.4), 0.32, 0, 0.16, 5); spine.rotation.x = -0.5;
  const spinePts = [[2.35, 1.72], [2.68, 1.97], [3.25, 2.25], [1.95, 0.4], [1.92, -0.1], [1.85, -0.6], [1.7, -1.1]]; for (const [y, z] of spinePts) inst(spine, 'dragonSpineI', body, V3(0, y, z), V3(-0.5, 0, 0));
  // tail: shrinking spheres down and back + a spade
  const tl = sphere('dragonTail', mats.fur, body, V3(0, 1.15, -1.5), V3(0.55, 0.5, 0.75), 6); const tail = [tl];
  const tPts = [[1.0, -2.05, 0.46], [0.85, -2.55, 0.38], [0.7, -3.0, 0.3], [0.58, -3.4, 0.23], [0.5, -3.75, 0.17]]; for (const [y, z, k] of tPts) tail.push(inst(tl, 'dragonTailI', body, V3(0, y, z), null, V3(k / 0.55, k / 0.5, k / 0.6)));
  const spade = cyl('dragonSpade', mats.horn, body, V3(0, 0.5, -4.05), 0.5, 0, 0.36, 4); spade.rotation.x = -Math.PI / 2 - 0.2; spade.scaling.set(1, 1, 0.25);
  // legs: thick, clawed
  const dims = [0.62, 0.52, 0.34, 0.22, [0.3, 0.16, 0.42]]; const L0 = leg('dragonFL', body, V3(-0.5, 1.25, 0.75), mats, dims, null, 6);   // README 161 tris trim: paws / eyes / tail / neck / belly / throat segments (8.4k -> ~6.4k)
  const legs = [L0.node, leg('dragonFR', body, V3(0.5, 1.25, 0.75), mats, dims, L0.src).node, leg('dragonBL', body, V3(-0.55, 1.22, -0.85), mats, dims, L0.src).node, leg('dragonBR', body, V3(0.55, 1.22, -0.85), mats, dims, L0.src).node];
  // wings: arm bone + membrane, the right wing an instance mirrored
  const wings = [];
  for (const sx of [-1, 1]) { const w = new B.TransformNode('dragonWing' + sx, s); w.parent = body; w.position.set(sx * 0.55, 1.75, 0.45); wings.push(w); }
  const wm = wingMesh('dragonWingM', mats.mem); wm.parent = wings[1]; const bone = cyl('dragonWingBone', mats.dark, wings[1], V3(1.55, 0.18, 0.55), 3.2, 0.06, 0.14, 6); bone.rotation.z = Math.PI / 2 + 0.06; bone.rotation.y = -0.2;
  inst(wm, 'dragonWingML', wings[0], V3(0, 0, 0), null, V3(-1, 1, 1)); inst(bone, 'dragonWingBoneL', wings[0], V3(-1.55, 0.18, 0.55), V3(0, 0.2, -(Math.PI / 2 + 0.06)));
  // README 161: a glowing throat that brightens while breathing (scaled up in anim)
  const throat = sphere('dragonThroatG', mats.throat, head, V3(0, -0.24, 0.12), V3(0.28, 0.14, 0.34), 6); throat.visibility = 0.9;
  noPick(root); root.setEnabled(false);
  let ph = 0, fl = 0;
  const anim = (dt, speed, t, extra = {}) => {
    const flying = !!extra.flying; fl += ((flying ? 1 : 0) - fl) * Math.min(1, dt * 4);
    ph += dt * (2.5 + speed * 7) * (1 - fl);
    const a = Math.sin(ph) * 0.5 * Math.min(1, speed * 1.6) * (1 - fl);
    legs[0].rotation.x = a + fl * 0.9; legs[3].rotation.x = a * 0.9 - fl * 0.6; legs[1].rotation.x = -a + fl * 0.9; legs[2].rotation.x = -a * 0.9 - fl * 0.6;
    // wings: folded on the ground (tucked up), big slow beats in the air, faster while climbing
    const beat = Math.sin(t * (flying ? (extra.climb ? 7.5 : 4.2) : 1.2));
    const flap = fl * (0.1 + beat * 0.6) + (1 - fl) * (-0.25 + beat * 0.02);   // ground: drooped along the flanks
    wings[1].rotation.z = flap; wings[0].rotation.z = -flap; const fold = (1 - fl) * 1.25; wings[1].rotation.y = fold; wings[0].rotation.y = -fold;   // ground: swept back
    body.position.y = (1 - fl) * Math.abs(Math.sin(ph)) * 0.05 * speed + fl * beat * -0.08;
    body.rotation.x = fl * (extra.climb ? -0.25 : extra.dive ? 0.25 : 0.05);
    const br = extra.breath > 0 ? 1 : 0; jaw.position.y = -0.22 - br * 0.12; throat.scaling.set(0.28 + br * 0.12, 0.14 + br * 0.08, 0.34);
    head.rotation.x = Math.sin(t * 1.3) * 0.05 + br * 0.12; for (let k = 1; k < tail.length; k++) tail[k].position.x = Math.sin(t * 2 - k * 0.6) * 0.06 * k;
  };
  return { root, anim, rideY: RIDE_Y.dragon, kind: 'dragon' };
}

// ---------- NEON RIDE (Shadow City car, 2026-12-13, README owner log 152; js/shadowdrive.js) ----------
// An open-top neon convertible, 1.8 x 3.6 m, he sits in the middle (doors hide his legs). Boxes + one wheel cylinder (3 instances),
// 4 small materials (body, dark trim, pink glow, headlight glow), no textures, no lights. Front is +z like the other mounts.
export function buildCar(parent) {
  const s = G.scene; const root = new B.TransformNode('mountCar', s); root.parent = parent;
  const mats = { body: pbr('carBody', { color: '#22113a', rough: 0.35, metal: 0.6 }), dark: pbr('carTrim', { color: '#0d0814', rough: 0.7 }), neon: glowMat('carNeon', '#ff4fd8', 1.4), lamp: glowMat('carLamp', '#fff3d6', 1.6) };
  const box = (n, m, x, y, z, w, h, d) => { const b = B.MeshBuilder.CreateBox(n, { width: w, height: h, depth: d }, s); b.material = m; b.parent = root; b.position.set(x, y, z); return b; };
  box('carFloor', mats.dark, 0, 0.34, 0, 1.7, 0.16, 3.5);
  box('carHood', mats.body, 0, 0.62, 1.15, 1.7, 0.44, 1.25); box('carTrunk', mats.body, 0, 0.6, -1.28, 1.7, 0.4, 0.95);
  for (const sx of [-1, 1]) box('carDoor' + sx, mats.body, sx * 0.8, 0.66, -0.05, 0.12, 0.5, 1.6);
  const ws = box('carGlass', mats.neon, 0, 1.02, 0.5, 1.5, 0.42, 0.04); ws.rotation.x = -0.45; ws.visibility = 0.55;
  box('carSkirt', mats.neon, 0, 0.24, 0, 1.76, 0.04, 3.4);
  const l0 = box('carLamp', mats.lamp, -0.55, 0.66, 1.79, 0.36, 0.12, 0.04); inst(l0, 'carLampR', root, V3(0.55, 0.66, 1.79));
  const wheels = []; const w0 = cyl('carWheel', mats.dark, root, V3(-0.86, 0.34, 1.12), 0.26, 0.66, 0.66, 14); w0.rotation.z = Math.PI / 2; wheels.push(w0);
  for (const [x, z] of [[0.86, 1.12], [-0.86, -1.18], [0.86, -1.18]]) wheels.push(inst(w0, 'carWheelI', root, V3(x, 0.34, z), V3(0, 0, Math.PI / 2)));
  noPick(root); root.setEnabled(false);
  let spin = 0;
  const anim = (dt, speed) => { spin += dt * speed * 15.2 / 0.33; for (const wl of wheels) wl.rotation.x = spin; root.rotation.x = 0; root.position.y = Math.abs(Math.sin(spin * 0.15)) * 0.015 * speed; };
  return { root, anim, rideY: RIDE_Y.car, kind: 'car' };
}

// ---------- wolf attacks (rewards.js calls these while he rides the Pink Wolf) ----------
export const WolfAtk = {
  cd: { bite: 0, pounce: 0, howl: 0, breath: 0 }, fx: { bite: 0, howl: 0, pounce: 0, breath: 0 }, last: null,
  tick(dt) { for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt); for (const k in this.fx) this.fx[k] = Math.max(0, this.fx[k] - dt); },
  // returns the number of targets hit (0 = whiffed or on cooldown); deps = { FX, Audio, UI }
  use(g, kind, deps = {}) {
    const A = WOLF_ATK[kind]; if (!A || !g || !g.player) return 0; if (this.cd[kind] > 0) { return 0; }
    const p = g.player, FX = deps.FX, Audio = deps.Audio; const mul = g.dmgMul ? g.dmgMul() : 1; let hits = 0; this.cd[kind] = A.cd;
    const flat = v => V3(v.x, 0, v.z);
    if (kind === 'bite') {
      const t = g.autoFace(A.range + 1); this.fx.bite = 0.2;
      const f = V3(Math.sin(p.a.yaw), 0, Math.cos(p.a.yaw));
      for (const e of g.allTargets()) { const d = flat(e.pos.subtract(p.pos)); const L = d.length(); if (L > A.range + (e.r || 0.4)) continue; if (L > 0.3 && B.Vector3.Dot(d.normalize(), f) < 0.3) continue;
        g.damage(e, A.dmg * mul, { kb: 2, byMount: true }); hits++; if (Math.random() < A.bleed && e.alive !== false) Status.apply(e, 'bleed', { source: 'wolf' }); }
      Audio && Audio.sfx('swing'); if (hits && FX) FX.burst(p.pos.add(f.scale(1.6)).add(V3(0, 0.9, 0)), '#ff8fc8', 10, { up: 0.3, g: 0.5 });
      void t;
    } else if (kind === 'pounce') {
      const t = g.autoFace(A.range); this.fx.pounce = 0.4;
      if (t) { const d = flat(t.pos.subtract(p.pos)); const L = d.length(); if (L > 1.4) { const step = d.normalize().scale(Math.max(0, L - 1.3)); const np = p.pos.add(step); g.world.collide(np, p.radius || 0.35, p.pos.y); p.pos.x = np.x; p.pos.z = np.z; p.pos.y = g.world.groundAt(np.x, np.z, p.pos.y + 1); }
        g.damage(t, A.dmg * mul, { kb: 4, byMount: true }); hits = 1; if (t.alive !== false) Status.apply(t, 'stun', { duration: A.stun, source: 'wolf' });
        FX && FX.ring(t.pos, 1.4, '#ff8fc8', 0.35); }
      else { const f = V3(Math.sin(p.a.yaw), 0, Math.cos(p.a.yaw)); const np = p.pos.add(f.scale(4)); g.world.collide(np, p.radius || 0.35, p.pos.y); p.pos.x = np.x; p.pos.z = np.z; p.pos.y = g.world.groundAt(np.x, np.z, p.pos.y + 1); }
      Audio && Audio.sfx('dash');
    } else if (kind === 'breath') {   // deps.element = { glow, status, name } (mountdex ELEMENTS)
      const el = deps.element || {}; const col = el.glow || '#ff8a2a'; g.autoFace(A.range); this.fx.breath = 0.45;
      const f = V3(Math.sin(p.a.yaw), 0, Math.cos(p.a.yaw)); const mouth = p.pos.add(f.scale(2.2)).add(V3(0, 2.6, 0));
      for (const e of g.allTargets()) { const d = flat(e.pos.subtract(p.pos)); const L = d.length(); if (L > A.range + (e.r || 0.4)) continue; if (L > 0.5 && B.Vector3.Dot(d.normalize(), f) < A.cone) continue;
        g.damage(e, A.dmg * mul, { kb: 3, magic: true, byMount: true }); hits++; if (el.status && e.alive !== false && Math.random() < 0.6) Status.apply(e, el.status, { duration: el.status === 'stun' ? 0.6 : undefined, source: 'dragon' }); }
      if (FX) for (let k = 1; k <= 4; k++) FX.burst(mouth.add(f.scale(k * 1.5)).add(V3(0, -k * 0.45, 0)), col, 8 + k * 3, { up: 0.1, g: -0.2, min: 0.12 + k * 0.05, max: 0.25 + k * 0.08 });
      Audio && Audio.sfx('dash');
    } else if (kind === 'howl') {
      this.fx.howl = 0.9; FX && FX.ring(p.pos, A.radius, '#ffb3dc', 0.6); FX && FX.ring(p.pos, A.radius * 0.6, '#ffffff', 0.45);
      for (const e of g.allTargets()) { if (B.Vector3.Distance(flat(e.pos), flat(p.pos)) > A.radius + (e.r || 0.4)) continue; g.damage(e, A.dmg * mul, { kb: 3, area: true, byMount: true }); hits++;
        if (e.alive !== false) { Status.apply(e, 'stun', { duration: A.stun, source: 'wolf' }); Status.apply(e, 'fear', { duration: A.fear, source: 'wolf' }); } }
      Audio && Audio.sfx('levelup'); g.cam && g.cam.shake && g.cam.shake(0.12);
    }
    this.last = { kind, hits, t: performance.now() }; g.emit && g.emit('mountAttack', this.last); return hits || -1;
  },
};
