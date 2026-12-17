// STORE MOUNT MODELS (2026-12-16, README owner log 161): every store mount (mountdex.js DEX) gets a code-built low-poly model.
// Same rules as js/mounts.js: primitives only, repeated parts are instances, 4-6 small materials (pbr cached by name + glowC), no textures,
// no lights. Dragons / wolves reuse buildDragon / buildWolf with the element tint; this file adds the beasts (bear, lion, tiger, panther,
// stag, unicorn), the Roc (giant bird) and the speaker board. Front is +z. Budget aim <= ~6k triangles a mount (tools/tests/mounts161.mjs).
import { G, pbr } from './gfx.js';
import { sphere, cyl, inst, noPick, leg, wingMesh, glowC, buildWolf, buildDragon } from './mounts.js';
import { DEX, SPECIES, ELEMENTS } from './mountdex.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const MGLIDE = { sink: 2.6, time: 2.5 };   // store dragon glide: m/s fall while holding Jump, seconds per jump (PROPOSED)

// species body plans: torso y / scale, leg dims [thigh, shin, thighD, shinD, paw], hips (x, z), head pos, ride height
const PLAN = {
  bear: { ty: 0.95, ts: [0.95, 0.85, 1.55], legs: [0.42, 0.36, 0.32, 0.22, [0.26, 0.12, 0.32]], hx: 0.32, hz: [0.5, -0.55], hip: 0.92, head: [0, 1.25, 1.05], hs: [0.6, 0.55, 0.6], ride: 1.2 },
  lion: { ty: 1.0, ts: [0.72, 0.66, 1.65], legs: [0.5, 0.44, 0.22, 0.14, [0.2, 0.1, 0.26]], hx: 0.24, hz: [0.6, -0.62], hip: 1.0, head: [0, 1.4, 1.15], hs: [0.5, 0.48, 0.55], ride: 1.18 },
  tiger: { ty: 0.95, ts: [0.7, 0.62, 1.75], legs: [0.48, 0.42, 0.22, 0.14, [0.2, 0.1, 0.26]], hx: 0.24, hz: [0.62, -0.65], hip: 0.95, head: [0, 1.25, 1.2], hs: [0.5, 0.45, 0.52], ride: 1.12 },
  panther: { ty: 0.88, ts: [0.56, 0.52, 1.75], legs: [0.46, 0.4, 0.18, 0.11, [0.16, 0.08, 0.22]], hx: 0.2, hz: [0.62, -0.66], hip: 0.88, head: [0, 1.12, 1.15], hs: [0.42, 0.38, 0.46], ride: 1.02 },
  stag: { ty: 1.18, ts: [0.55, 0.6, 1.45], legs: [0.6, 0.58, 0.15, 0.08, [0.1, 0.1, 0.13]], hx: 0.18, hz: [0.5, -0.52], hip: 1.15, head: [0, 1.95, 1.0], hs: [0.32, 0.32, 0.46], ride: 1.38 },
  unicorn: { ty: 1.2, ts: [0.62, 0.66, 1.6], legs: [0.6, 0.58, 0.17, 0.1, [0.13, 0.12, 0.15]], hx: 0.2, hz: [0.56, -0.58], hip: 1.17, head: [0, 1.95, 1.12], hs: [0.32, 0.36, 0.6], ride: 1.42 },
};

function mats(T, key) {
  return { fur: pbr('mbFur' + key, { color: T.body, rough: 0.85 }), dark: pbr('mbDark' + key, { color: T.dark, rough: 0.9 }), light: pbr('mbLight' + key, { color: T.light, rough: 0.8 }),
    nose: pbr('wolfNose', { color: '#2e1026', rough: 0.4 }), glow: glowC('mbGlow', T.glow, 1.4), eye: glowC('mbEye', T.glow, 1.8) };
}

// ---------- quadruped beasts ----------
function buildBeast(parent, sp, T, key) {
  const s = G.scene, P = PLAN[sp]; const root = new B.TransformNode('mountBeast_' + sp, s); root.parent = parent; const M = mats(T, key);
  const body = new B.TransformNode('mbBody', s); body.parent = root;
  const [tw, th, tl] = P.ts; const ty = P.ty;
  sphere('mbTorso', M.fur, body, V3(0, ty, 0), V3(tw, th, tl), 10);
  sphere('mbChest', M.fur, body, V3(0, ty + 0.06, tl * 0.32), V3(tw * 1.08, th * 1.1, tl * 0.5), 8);
  sphere('mbBelly', M.light, body, V3(0, ty - th * 0.25, tl * 0.08), V3(tw * 0.7, th * 0.5, tl * 0.65), 8);
  if (sp === 'bear') sphere('mbHump', M.fur, body, V3(0, ty + th * 0.42, tl * 0.2), V3(tw * 0.8, th * 0.5, tl * 0.4), 8);
  // neck + head
  const [hx, hy, hz] = P.head; const neckLong = sp === 'stag' || sp === 'unicorn';
  const nk = sphere('mbNeck', M.fur, body, V3(0, (ty + hy) / 2 + 0.05, (tl * 0.4 + hz) / 2), V3(tw * 0.55, neckLong ? 0.9 : 0.55, 0.45), 9); nk.rotation.x = neckLong ? -0.5 : -0.8;
  const head = new B.TransformNode('mbHead', s); head.parent = body; head.position.set(hx, hy, hz);
  sphere('mbSkull', M.fur, head, V3(0, 0, 0), V3(...P.hs), 8);
  const snLen = neckLong ? 0.5 : sp === 'bear' ? 0.3 : 0.34; const sn = cyl('mbSnout', M.light, head, V3(0, -0.07, P.hs[2] * 0.45 + snLen * 0.4), snLen, neckLong ? 0.18 : 0.2, neckLong ? 0.26 : 0.3, 9); sn.rotation.x = Math.PI / 2;
  sphere('mbNoseTip', M.nose, head, V3(0, -0.03, P.hs[2] * 0.45 + snLen * 0.88), V3(0.12, 0.08, 0.07), 6);
  const jaw = B.MeshBuilder.CreateBox('mbJaw', { width: 0.2, height: 0.05, depth: snLen * 0.9 }, s); jaw.material = M.light; jaw.parent = head; jaw.position.set(0, -0.19, P.hs[2] * 0.45 + snLen * 0.35);
  const eye = sphere('mbEyeL', M.eye, head, V3(-P.hs[0] * 0.3, 0.06, P.hs[2] * 0.36), V3(0.07, 0.055, 0.05), 6); inst(eye, 'mbEyeR', head, V3(P.hs[0] * 0.3, 0.06, P.hs[2] * 0.36));
  // ears: round (bear, lion, tiger) or pointed (panther, stag, unicorn)
  if (sp === 'bear' || sp === 'lion' || sp === 'tiger') { const e0 = sphere('mbEar', M.dark, head, V3(-P.hs[0] * 0.36, P.hs[1] * 0.42, -0.05), V3(0.14, 0.14, 0.07), 6); inst(e0, 'mbEarR', head, V3(P.hs[0] * 0.36, P.hs[1] * 0.42, -0.05)); }
  else { const e0 = cyl('mbEar', M.fur, head, V3(-P.hs[0] * 0.32, P.hs[1] * 0.5, -0.06), 0.24, 0, 0.12, 4); e0.rotation.z = 0.35; inst(e0, 'mbEarR', head, V3(P.hs[0] * 0.32, P.hs[1] * 0.5, -0.06), V3(0, 0, -0.35)); }
  // species pieces
  const tuft = (sp === 'lion' || sp === 'unicorn') && cyl('mbTuft', sp === 'unicorn' ? M.glow : M.dark, body, V3(0, -5, 0), 0.34, 0, 0.2, 5);   // source of mane / ruff instances (hidden under ground)
  if (sp === 'lion') { const mane = sphere('mbMane', M.dark, head, V3(0, 0.02, -0.12), V3(0.95, 0.95, 0.6), 8); void mane;
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; inst(tuft, 'mbManeI', head, V3(Math.cos(a) * 0.42, Math.sin(a) * 0.42, -0.2), V3(-1.3, 0, a - Math.PI / 2), V3(1.2, 1.1, 1.2)); } }
  if (sp === 'tiger') { const st = B.MeshBuilder.CreateBox('mbStripe', { width: tw * 1.03, height: 0.06, depth: 0.08 }, s); st.material = M.dark; st.parent = body; st.position.set(0, ty + th * 0.18, 0.5); st.rotation.x = 0.25;
    for (let k = 1; k < 7; k++) inst(st, 'mbStripeI', body, V3(0, ty + th * 0.18, 0.5 - k * 0.22), V3(0.25 + (k % 2) * 0.2, 0, 0), V3(1 - Math.abs(k - 3) * 0.05, 1, 1));
    const gs = B.MeshBuilder.CreateBox('mbGlowStripe', { width: 0.05, height: 0.02, depth: tl * 0.75 }, s); gs.material = M.glow; gs.parent = body; gs.position.set(0, ty + th * 0.5, 0); }
  if (sp === 'panther') { const gs = B.MeshBuilder.CreateBox('mbGlowStripe', { width: 0.04, height: 0.02, depth: tl * 0.8 }, s); gs.material = M.glow; gs.parent = body; gs.position.set(0, ty + th * 0.5, 0);
    for (const sx of [-1, 1]) { const r = B.MeshBuilder.CreateBox('mbSideGlow', { width: 0.02, height: 0.04, depth: tl * 0.5 }, s); r.material = M.glow; r.parent = body; r.position.set(sx * tw * 0.5, ty, 0); } }
  if (sp === 'bear') { const cl = cyl('mbChestGlow', M.glow, body, V3(0, ty + 0.05, tl * 0.56), 0.02, 0.3, 0.3, 6); cl.rotation.x = Math.PI / 2 - 0.3; }
  if (sp === 'stag') { const ant = cyl('mbAntler', M.glow, head, V3(-0.12, 0.35, -0.05), 0.6, 0.03, 0.06, 5); ant.rotation.set(-0.3, 0, 0.45);
    inst(ant, 'mbAntlerR', head, V3(0.12, 0.35, -0.05), V3(-0.3, 0, -0.45));
    for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) inst(ant, 'mbTine', head, V3(sx * (0.2 + k * 0.08), 0.45 + k * 0.1, -0.02 + k * 0.03), V3(-0.6 + k * 0.2, 0, sx * (-0.2 + k * 0.25)), V3(0.6, 0.5 - k * 0.08, 0.6)); }
  if (sp === 'unicorn') { const horn = cyl('mbHorn', M.glow, head, V3(0, 0.32, 0.22), 0.62, 0, 0.1, 6); horn.rotation.x = 0.55;
    for (let k = 0; k < 6; k++) inst(tuft, 'mbManeI', body, V3(0, hy - 0.05 - k * 0.15, hz - 0.3 - k * 0.11), V3(-1.9, 0, 0), V3(1, 0.9 - k * 0.07, 1)); }
  if (sp === 'stag' || sp === 'unicorn') { const sd = B.MeshBuilder.CreateBox('mbSaddle', { width: tw * 1.02, height: 0.08, depth: 0.5 }, s); sd.material = M.dark; sd.parent = body; sd.position.set(0, ty + th * 0.48, -0.05);
    const sr = B.MeshBuilder.CreateBox('mbSaddleGlow', { width: tw * 1.04, height: 0.02, depth: 0.52 }, s); sr.material = M.glow; sr.parent = body; sr.position.set(0, ty + th * 0.48 - 0.05, -0.05); }
  // legs
  const L0 = leg('mbFL', body, V3(-P.hx, P.hip, P.hz[0]), M, P.legs, null);
  const legs = [L0.node, leg('mbFR', body, V3(P.hx, P.hip, P.hz[0]), M, P.legs, L0.src).node, leg('mbBL', body, V3(-P.hx, P.hip, P.hz[1]), M, P.legs, L0.src).node, leg('mbBR', body, V3(P.hx, P.hip, P.hz[1]), M, P.legs, L0.src).node];
  if (sp === 'stag' || sp === 'unicorn') { const hoofY = -(P.legs[0] + P.legs[1]) - 0.02; const hf = cyl('mbHoofGlow', M.glow, legs[0], V3(0, hoofY + 0.07, 0.05), 0.03, 0.16, 0.16, 6); for (let k = 1; k < 4; k++) inst(hf, 'mbHoofGlowI', legs[k], V3(0, hoofY + 0.07, 0.05)); }
  else { const claw = cyl('mbClaw', M.glow, legs[0], V3(0, -(P.legs[0] + P.legs[1]) - 0.05, P.legs[4][2] * 0.6), 0.1, 0, 0.05, 4); claw.rotation.x = 1.3; for (let k = 1; k < 4; k++) inst(claw, 'mbClawI', legs[k], claw.position, V3(1.3, 0, 0)); }
  // tail
  const tail = new B.TransformNode('mbTail', s); tail.parent = body; tail.position.set(0, ty + th * 0.2, -tl * 0.5); tail.rotation.x = sp === 'bear' ? -1.2 : -2.3;
  const tlen = sp === 'bear' ? 0.18 : sp === 'stag' ? 0.25 : 0.85; cyl('mbTailA', sp === 'unicorn' ? M.glow : M.fur, tail, V3(0, tlen / 2, 0), tlen, sp === 'bear' ? 0.14 : 0.06, sp === 'bear' ? 0.18 : 0.1, 6);
  if (sp === 'lion') sphere('mbTailTuft', M.dark, tail, V3(0, tlen, 0), V3(0.16, 0.22, 0.16), 6);
  else if (sp === 'panther' || sp === 'tiger') sphere('mbTailTip', M.glow, tail, V3(0, tlen, 0), V3(0.09, 0.14, 0.09), 6);
  noPick(root); root.setEnabled(false);
  let ph = 0; const gallop = sp === 'stag' || sp === 'unicorn';
  const anim = (dt, speed, t, extra = {}) => {
    ph += dt * (3 + speed * (gallop ? 9 : 10)); const a = Math.sin(ph) * (gallop ? 0.8 : 0.62) * Math.min(1, speed * 1.6);
    if (gallop) { legs[0].rotation.x = a; legs[1].rotation.x = a * 0.85; legs[2].rotation.x = -a; legs[3].rotation.x = -a * 0.85; }
    else { legs[0].rotation.x = a; legs[3].rotation.x = a * 0.9; legs[1].rotation.x = -a; legs[2].rotation.x = -a * 0.9; }
    body.position.y = Math.abs(Math.sin(ph)) * 0.06 * speed + Math.sin(t * 2) * 0.008;
    head.rotation.x = Math.sin(ph * 2) * 0.05 * speed - (extra.howl > 0 ? 0.6 : 0); jaw.position.y = -0.19 - (extra.bite > 0 || extra.howl > 0 ? 0.08 : 0);
    tail.rotation.z = Math.sin(t * 2.3) * 0.25; body.rotation.x = extra.pounce > 0 ? -0.22 : 0;
  };
  return { root, anim, rideY: P.ride, kind: sp };
}

// ---------- the Roc (giant bird): runs like a big ratite, wings half open, flaps when fast ----------
function buildBird(parent, T, key) {
  const s = G.scene; const root = new B.TransformNode('mountRoc', s); root.parent = parent; const M = mats(T, key);
  const mem = pbr('mbWing' + key, { color: T.dark, rough: 0.8 }); mem.backFaceCulling = false; mem.twoSidedLighting = true;
  const body = new B.TransformNode('rocBody', s); body.parent = root;
  sphere('rocTorso', M.fur, body, V3(0, 1.25, 0), V3(0.8, 0.8, 1.35), 10);
  sphere('rocBreast', M.light, body, V3(0, 1.15, 0.35), V3(0.7, 0.7, 0.7), 10);
  const nk = sphere('rocNeck', M.fur, body, V3(0, 1.7, 0.6), V3(0.36, 0.7, 0.36), 8); nk.rotation.x = -0.35;
  const head = new B.TransformNode('rocHead', s); head.parent = body; head.position.set(0, 2.1, 0.8);
  sphere('rocSkull', M.fur, head, V3(0, 0, 0), V3(0.38, 0.34, 0.42), 9);
  const beak = cyl('rocBeak', pbr('rocBeak', { color: '#f2c55c', rough: 0.5 }), head, V3(0, -0.05, 0.32), 0.36, 0, 0.16, 6); beak.rotation.x = Math.PI / 2;
  const eye = sphere('rocEyeL', M.eye, head, V3(-0.14, 0.05, 0.12), V3(0.06, 0.06, 0.05), 6); inst(eye, 'rocEyeR', head, V3(0.14, 0.05, 0.12));
  const crest = cyl('rocCrest', M.glow, head, V3(0, 0.2, -0.12), 0.34, 0, 0.08, 4); crest.rotation.x = -1.0; inst(crest, 'rocCrestI', head, V3(0, 0.14, -0.22), V3(-1.3, 0, 0), V3(0.8, 0.8, 0.8));
  // wings: membrane-fan mesh (mounts.js) tinted dark + a glowing edge bone
  const wings = []; for (const sx of [-1, 1]) { const w = new B.TransformNode('rocWing' + sx, s); w.parent = body; w.position.set(sx * 0.38, 1.45, 0.05); wings.push(w); }
  const wm = wingMesh('rocWingM', mem); wm.parent = wings[1]; wm.scaling.set(0.62, 1, 0.7); const bone = cyl('rocWingEdge', M.glow, wings[1], V3(1.0, 0.13, 0.4), 2.0, 0.03, 0.07, 5); bone.rotation.z = Math.PI / 2; bone.rotation.y = -0.2;
  inst(wm, 'rocWingML', wings[0], V3(0, 0, 0), null, V3(-0.62, 1, 0.7)); inst(bone, 'rocWingEdgeL', wings[0], V3(-1.0, 0.13, 0.4), V3(0, 0.2, -Math.PI / 2));
  const tf = cyl('rocTail', M.dark, body, V3(0, 1.3, -0.85), 0.7, 0, 0.5, 4); tf.rotation.x = -Math.PI / 2 - 0.3; tf.scaling.set(1, 1, 0.2);
  inst(tf, 'rocTailL', body, V3(-0.18, 1.3, -0.82), V3(-Math.PI / 2 - 0.3, -0.35, 0), V3(0.8, 0.9, 0.2)); inst(tf, 'rocTailR', body, V3(0.18, 1.3, -0.82), V3(-Math.PI / 2 - 0.3, 0.35, 0), V3(0.8, 0.9, 0.2));
  const lm = { fur: pbr('rocLeg', { color: '#e0a83a', rough: 0.6 }), dark: pbr('rocLeg', { color: '#e0a83a', rough: 0.6 }) }; const dims = [0.42, 0.5, 0.12, 0.07, [0.18, 0.06, 0.3]];
  const L0 = leg('rocL', body, V3(-0.2, 0.95, 0.0), lm, dims, null); const legs = [L0.node, leg('rocR', body, V3(0.2, 0.95, 0.0), lm, dims, L0.src).node];
  noPick(root); root.setEnabled(false);
  let ph = 0;
  const anim = (dt, speed, t) => { ph += dt * (3 + speed * 12); const a = Math.sin(ph) * 0.8 * Math.min(1, speed * 1.6); legs[0].rotation.x = a; legs[1].rotation.x = -a;
    const flap = 0.15 + Math.sin(t * (2 + speed * 8)) * (0.1 + speed * 0.45); wings[1].rotation.z = flap; wings[0].rotation.z = -flap; wings[1].rotation.y = 0.5 - speed * 0.4; wings[0].rotation.y = -(0.5 - speed * 0.4);
    body.position.y = Math.abs(Math.sin(ph)) * 0.07 * speed; head.rotation.x = Math.sin(ph * 2) * 0.08 * speed; };
  return { root, anim, rideY: 1.62, kind: 'bird' };
}

// ---------- speaker board: deck, two woofer cones underneath, glow rim, side fins, a speaker grille on the nose ----------
function buildBoard(parent, T, key) {
  const s = G.scene; const root = new B.TransformNode('mountBoard', s); root.parent = parent; root.position.y = 0.12; const M = mats(T, key);
  const deck = B.MeshBuilder.CreateBox('bdDeck', { width: 0.8, height: 0.1, depth: 1.8 }, s); deck.material = pbr('bdDeck' + key, { color: T.body, rough: 0.35, metal: 0.55 }); deck.parent = root;
  const nose = cyl('bdNose', deck.material, root, V3(0, 0, 0.9), 0.1, 0.8, 0.8, 12); nose.scaling.z = 0.35; inst(nose, 'bdTail', root, V3(0, 0, -0.9), null, V3(1, 1, 0.35));
  const rim = B.MeshBuilder.CreateBox('bdRim', { width: 0.84, height: 0.03, depth: 1.84 }, s); rim.material = M.glow; rim.parent = root; rim.position.y = 0.05;
  const cones = []; const c0 = cyl('bdCone', M.dark, root, V3(0, -0.1, 0.48), 0.08, 0.55, 0.3, 14); cones.push(c0); cones.push(inst(c0, 'bdConeB', root, V3(0, -0.1, -0.48)));
  const core = cyl('bdCore', M.glow, root, V3(0, -0.15, 0.48), 0.04, 0.2, 0.2, 10); cones.push(core); cones.push(inst(core, 'bdCoreB', root, V3(0, -0.15, -0.48)));
  const fin = B.MeshBuilder.CreateBox('bdFin', { width: 0.04, height: 0.16, depth: 0.5 }, s); fin.material = M.glow; fin.parent = root; fin.position.set(-0.42, -0.04, -0.55); inst(fin, 'bdFinR', root, V3(0.42, -0.04, -0.55));
  const gr = cyl('bdGrille', M.dark, root, V3(0, 0.06, 0.72), 0.02, 0.3, 0.3, 10); void gr;
  noPick(root); root.setEnabled(false);
  const anim = (dt, speed, t) => { root.position.y = 0.12 + Math.sin(t * 6) * 0.025; root.rotation.x = -speed * 0.06; for (const c of cones) c.scaling.x = c.scaling.z = 1 + Math.sin(t * 18) * 0.06 * (0.4 + speed); };
  return { root, anim, rideY: 0.25, kind: 'board' };
}

// the one entry point: a DEX entry (mountdex.js) -> { root, anim, rideY, kind }
export function buildStoreMount(parent, id) {
  const d = DEX[id]; if (!d) return null; const E = ELEMENTS[d.element] || ELEMENTS.neon; const key = '_' + d.element; const sp = d.species;
  const T = { key, body: E.body, dark: E.dark, light: E.light, glow: E.glow, mem: E.dark };
  if (sp === 'dragon') return buildDragon(parent, T);
  if (sp === 'wolf') return buildWolf(parent, d.element === 'pink' ? null : T);
  if (sp === 'bird') return buildBird(parent, T, key);
  if (sp === 'board') return buildBoard(parent, T, key);
  return buildBeast(parent, sp, T, key);
}
export { SPECIES };
