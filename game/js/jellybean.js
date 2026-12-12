// PRACTICE GLOOMLINGS v2: "fat jellybean" training mobs (owner 2026-12-11 9:36 PM PT, README owner log 106):
// "MAKE THEM HAVE RAZOR SHARP TEETH AND BENDY ANTENNA AND CRAZY SPINNY EYES AND THEY HOP LIKE A FAT JELLYBEAN AND BITE YOU AND DO
//  VERY MINIMAL DAMAGE - THEY'RE FOR PRACTICE" + 9:37 PM PT "THEY CAN ALSO THROW JUICE AT YOU - LIKE PURPLE GOO THEY THROW UP LOL -
//  FREEZES YOU FOR 5 SECONDS". Used only by the training practice mobs (js/range.js: 3 meadow roamers + the range pen).
// GPU rule (README START HERE): every part is a hardware instance of ONE hidden template mesh per part (body, flash body, mouth,
// teeth, eye, pupil, antenna segment, antenna bulb, goo glob, goo coat), 9 shared materials, no textures (vertex colour on the body).
// All mobs of this kind = ~10 draw calls however many there are. Templates hang under the meadow's world root, so World.dispose()
// frees them with the meadow; mobs are disposed with g.enemies (levels-flow.js teardown). Animated by transforms only.
import { G, pbr, glowMat, blobShadow } from './gfx.js';
import { FX, Enemy } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { Status } from './status.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

// tuning (PROPOSED, change here)
export const JB = {
  BITE: 0.25,          // hearts per bite (a quarter heart)
  BITE_CD: [2.0, 2.6], // seconds between one mob's bites
  BITE_FLOOR: 0.5,     // a bite never takes you below half a heart: they are for practice (it becomes a harmless nibble)
  GOO_FREEZE: 5,       // seconds frozen by a goo hit (owner: "FREEZES YOU FOR 5 SECONDS")
  GOO_IMMUNE: 3,       // seconds of freeze immunity after a freeze ends (no chain-lock)
  GOO_CD: [10, 14],    // seconds between one mob's goo throws
  GOO_TELL: 0.6,       // the wind-up (cheeks puff, belly bulges) before the barf
  GOO_RANGE: [3.5, 11],
  SCALE: 1.15,         // root scale: ~1.1 m tall body, ~1.6 m to the antenna tips
  gooBusy: null,       // only one mob can goo at a time (the thrower, until its glob lands)
};
const H = 0.95, R = 0.4;   // body capsule height / radius (before SCALE)

let T = null;   // the shared template set
function tpl(parent) {
  if (T && !T.body.isDisposed() && !T.bodyM._rthDead) return T;
  const s = G.scene; const hide = m => { m.isVisible = false; m.isPickable = false; m.parent = parent; m.metadata = { instancedTemplate: true }; return m; };
  const bodyM = pbr('jbBody', { color: '#ffffff', rough: 0.28, clear: 0.6, emissive: '#7a3cff', ei: 0.32, unique: true });
  const antM = pbr('jbAnt', { color: '#8a45ff', rough: 0.4, emissive: '#5a22c0', ei: 0.3, unique: true });
  const flashM = glowMat('jbFlash', '#ffffff', 1.2), mawM = glowMat('jbMaw', '#3a0624', 1), toothM = glowMat('jbTooth', '#ffffff', 1.15);
  const eyeM = glowMat('jbEye', '#ffffff', 1.05), pupilM = glowMat('jbPupil', '#0b0014', 1), bulbM = glowMat('jbBulb', '#d6ff3a', 1.7);
  const gooM = glowMat('jbGoo', '#b14dff', 1.25, 0.82), coatM = glowMat('jbCoat', '#a43cff', 1.1, 0.42); coatM.backFaceCulling = false;
  // body: a fat bean. Capsule, base at y=0, front belly bulges (bean curve), wider than deep; vertex colour violet top / pale belly
  const body = B.MeshBuilder.CreateCapsule('jbBodyT', { radius: R, height: H, tessellation: 16, subdivisions: 2, capSubdivisions: 5 }, s);
  { const p = body.getVerticesData('position'); const col = []; const top = B.Color3.FromHexString('#9a4dff'), back = B.Color3.FromHexString('#5d22c4'), belly = B.Color3.FromHexString('#f0d2ff');
    for (let i = 0; i < p.length; i += 3) { let x = p[i], y = p[i + 1] + H / 2, z = p[i + 2]; const yn = (y - H / 2) / (H / 2);
      z = z * 0.92 + 0.06 - 0.09 * yn * yn; x *= 1.12; p[i] = x; p[i + 1] = y; p[i + 2] = z;
      const bl = Math.max(0, Math.min(1, (z / R - 0.15) * 1.6)) * Math.max(0, Math.min(1, (0.62 - y / H) * 3));   // belly patch, front-low
      const bk = Math.max(0, Math.min(1, -z / R)) * 0.7; const c = B.Color3.Lerp(B.Color3.Lerp(top, back, bk), belly, bl); col.push(c.r, c.g, c.b, 1); }
    body.setVerticesData('position', p); body.setVerticesData('color', col); body.createNormals(true); }
  body.material = bodyM; hide(body);
  const flash = body.clone('jbFlashT'); flash.material = flashM; hide(flash);
  // mouth: a dark oval wrapped round the face (bean front), opened by scaling y; a row of 6 razor triangle teeth (top + bottom = 2 instances)
  const maw = B.MeshBuilder.CreateCylinder('jbMawT', { diameter: 1, height: 0.02, tessellation: 18 }, s); maw.rotation.x = Math.PI / 2; maw.scaling.set(0.48, 1, 0.2); maw.bakeCurrentTransformIntoVertices();
  const wrap = (m, k) => { const p = m.getVerticesData('position'); for (let i = 0; i < p.length; i += 3) p[i + 2] -= k * p[i] * p[i]; m.setVerticesData('position', p); m.createNormals(false); };
  wrap(maw, 1.25); maw.material = mawM; hide(maw);
  const teeth = []; for (let k = 0; k < 6; k++) { const c = B.MeshBuilder.CreateCylinder('jt', { height: 0.11, diameterTop: 0, diameterBottom: 0.075, tessellation: 3 }, s); c.rotation.x = Math.PI; c.position.set(-0.19 + k * 0.076, -0.05, 0.012); teeth.push(c); }
  const tooth = B.Mesh.MergeMeshes(teeth, true, true); tooth.name = 'jbTeethT'; wrap(tooth, 1.25); tooth.material = toothM; hide(tooth);
  const eye = B.MeshBuilder.CreateSphere('jbEyeT', { diameter: 0.34, segments: 7 }, s); eye.material = eyeM; hide(eye);
  const pupil = B.MeshBuilder.CreateCylinder('jbPupilT', { diameter: 0.13, height: 0.02, tessellation: 10 }, s); pupil.rotation.x = Math.PI / 2; pupil.bakeCurrentTransformIntoVertices(); pupil.material = pupilM; hide(pupil);
  const seg = B.MeshBuilder.CreateCylinder('jbSegT', { height: 0.17, diameterTop: 0.035, diameterBottom: 0.05, tessellation: 5, cap: B.Mesh.NO_CAP }, s); seg.bakeTransformIntoVertices(B.Matrix.Translation(0, 0.085, 0)); seg.material = antM; hide(seg);
  const bulb = B.MeshBuilder.CreateIcoSphere('jbBulbT', { radius: 0.075, subdivisions: 1 }, s); bulb.material = bulbM; hide(bulb);
  const glob = B.MeshBuilder.CreateIcoSphere('jbGooT', { radius: 0.2, subdivisions: 1 }, s); glob.material = gooM; hide(glob);
  const coat = B.MeshBuilder.CreateIcoSphere('jbCoatT', { radius: 0.5, subdivisions: 2 }, s); coat.material = coatM; hide(coat);
  T = { body, flash, maw, tooth, eye, pupil, seg, bulb, glob, coat, bodyM };
  return T;
}
// triangle cost of one mob (for HANDOFF): body + mouth + 2 teeth rows + 2 eyes + 2 pupils + 6 segments + 2 bulbs (flash body hidden)
export function jellyTris() { if (!T) return 0; const t = m => m.getTotalIndices() / 3; return t(T.body) + t(T.maw) + 2 * t(T.tooth) + 2 * t(T.eye) + 2 * t(T.pupil) + 6 * t(T.seg) + 2 * t(T.bulb); }

const inst = (src, parent, name) => { const m = src.createInstance(name); m.parent = parent; m.isPickable = false; return m; };
// build a practice gloomling (an Enemy without the generic blob body; same hit / die / lock-on / minimap rules)
export function makeJelly(g, w, pos, opts = {}) {
  const t = tpl(w.root); const s = G.scene;
  const e = Object.create(Enemy.prototype);
  const d = { hp: 22, speed: 1.1, dmg: JB.BITE, r: 0.5, xp: 1, size: 0.9, hop: true };
  Object.assign(e, { kind: 'gloomling', jelly: true, d, hp: 22 * (opts.hpMul || 0.45), alive: true, home: pos.clone(), alt: undefined, sky: false,
    state: 'idle', t: Math.random() * 5, cool: 0, flash: 0, stun: 0, kb: V3(0, 0, 0), aggro: opts.aggro ?? 6, leash: opts.leash ?? 9, lunge: 0, passive: !!opts.passive, hpBar: null, y: pos.y, h: 0.65 * JB.SCALE, r: 0.6 });
  e.maxHp = e.hp;
  e.mat = { emissiveColor: new B.Color3(0, 0, 0) };   // compatibility (daynight / Enemy code write it); the flash is the flash-body instance
  const root = new B.TransformNode('en_jelly', s); root.position.copyFrom(pos); root.scaling.setAll(JB.SCALE); e.root = root;
  const hopN = new B.TransformNode('jbHop', s); hopN.parent = root; const sq = new B.TransformNode('jbSq', s); sq.parent = hopN;
  const body = inst(t.body, sq, 'jbBody'); body.isPickable = true; body.metadata = { enemy: e }; e.body = body;
  const flash = inst(t.flash, sq, 'jbFlash'); flash.isPickable = true; flash.metadata = { enemy: e }; flash.setEnabled(false);
  const mouthN = new B.TransformNode('jbMouth', s); mouthN.parent = sq; mouthN.position.set(0, 0.36, 0.425);
  const maw = inst(t.maw, mouthN, 'jbMaw'); const up = inst(t.tooth, mouthN, 'jbTU'); const lo = inst(t.tooth, mouthN, 'jbTL'); lo.rotation.z = Math.PI;
  const eyes = [-1, 1].map(sx => { const n = new B.TransformNode('jbEyeN', s); n.parent = sq; n.position.set(sx * 0.17, 0.68, 0.33); n.rotation.y = sx * 0.18; inst(t.eye, n, 'jbEye');
    const spin = new B.TransformNode('jbSpin', s); spin.parent = n; spin.position.z = 0.165; const p = inst(t.pupil, spin, 'jbPupil'); p.position.set(0.075, 0, 0.004);
    return { spin, sp: (7 + Math.random() * 9) * (Math.random() < 0.5 ? -1 : 1) * (sx > 0 ? 1.3 : 1) }; });
  const ants = [-1, 1].map(sx => { let par = sq; const joints = []; for (let k = 0; k < 3; k++) { const j = new B.TransformNode('jbJ', s); j.parent = par; j.position.set(k ? 0 : sx * 0.13, k ? 0.17 : H * 0.93, k ? 0 : -0.02); inst(t.seg, j, 'jbSeg'); joints.push(j); par = j; }
    const b = inst(t.bulb, par, 'jbBulb'); b.position.y = 0.19; return { sx, joints, ax: 0, vx: 0, az: 0, vz: 0 }; });
  blobShadow(root, 0.5);
  e.jb = { hopN, sq, flashM: flash, mouthN, maw, up, lo, eyes, ants, ph: 'ground', gt: Math.random() * 0.8, at: 0, ad: 0.42, hh: 0.4, vx: 0, vz: 0, s: 0, sv: 0, biteT: 0, bit: false, tell: 0, mouth: 0, gooCd: 3 + Math.random() * 4, yaw: Math.random() * 6.28, lastVy: 0 };
  root.rotation.y = e.jb.yaw;
  e.update = function (dt, game) { jellyUpdate(this, dt, game); };
  return e;
}

function zoneGoal(e, zone) {
  const j = e.jb; j._wt = (j._wt || 0) - 1;
  if (!j._wp || Math.hypot(j._wp.x - e.pos.x, j._wp.z - e.pos.z) < 0.4 || Math.random() < 0.06) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * zone.r; j._wp = { x: zone.c.x + Math.cos(a) * r, z: zone.c.z + Math.sin(a) * r }; }
  return j._wp;
}
function jellyUpdate(e, dt, game) {
  if (!e.alive) return; const j = e.jb, pl = game.player, w = game.world; e.t += dt;
  Status.tick(e, dt); if (!e.alive) return; const ca = !!(e.statMods && e.statMods.cantAct);   // status core: stun / Mind Lift etc. hold it still
  const to = pl.pos.subtract(e.pos); to.y = 0; const dist = to.length();
  // hit flash: swap to the white flash-body instance for a moment
  if (e.flash > 0) e.flash -= dt; const fl = e.flash > 0; if (fl !== j._fl) { j._fl = fl; j.flashM.setEnabled(fl); e.body.setEnabled(!fl); }
  if (e.kb.lengthSquared() > 0.01) { e.pos.addInPlace(e.kb.scale(dt)); e.kb.scaleInPlace(Math.pow(0.002, dt)); }
  const active = !e.passive && game.combatEnabled && !(game.calm > 0) && !(e.stun > 0) && !ca;
  if (e.stun > 0) { e.stun -= dt; e.root.rotation.y += dt * 8; }
  // brain: where to hop next
  let goal = null, stop = 0.2, chase = false;
  if (active) {
    if (e.state === 'idle' && dist < e.aggro) { e.state = 'chase'; game.onAggro && game.onAggro(e); }
    if (e.state === 'chase' && (B.Vector3.Distance(e.pos, e.home) > e.leash + 6 || dist > e.leash + 8)) e.state = 'return';
    if (e.state === 'chase') { goal = pl.pos; stop = 1.0; chase = true; }
    else if (e.state === 'return') { goal = e.home; if (Math.hypot(e.home.x - e.pos.x, e.home.z - e.pos.z) < 0.8) e.state = 'idle'; }
  } else if (e.state !== 'idle' && !(e.stun > 0)) e.state = 'idle';
  if (!goal && !(e.stun > 0) && e.zone) goal = zoneGoal(e, e.zone);
  // attacks (only while active, on the ground)
  e.cool -= dt; j.gooCd -= dt;
  if (chase && j.ph === 'ground' && j.biteT <= 0 && j.tell <= 0) {
    if (dist < 1.35 && e.cool <= 0) { j.biteT = 0.42; j.bit = false; e.cool = JB.BITE_CD[0] + Math.random() * (JB.BITE_CD[1] - JB.BITE_CD[0]); }
    else if (dist > JB.GOO_RANGE[0] && dist < JB.GOO_RANGE[1] && j.gooCd <= 0 && !JB.gooBusy && !pl.hasStatus('frozen') && !((pl.statusImmune || {}).frozen > 0) && !game.cut) { j.tell = JB.GOO_TELL; JB.gooBusy = e; }
  }
  // hop locomotion: wait (crouch) -> take off (stretch) -> arc -> land (squash + jiggle). Only moves while airborne.
  let hopY = 0;
  if (j.ph === 'ground') {
    j.gt -= dt;
    const busy = j.biteT > 0 || j.tell > 0 || e.stun > 0 || ca;
    if (!busy && goal && j.gt <= 0) { const gx = goal.x - e.pos.x, gz = goal.z - e.pos.z, L = Math.hypot(gx, gz);
      if (L > stop + 0.15) { const len = Math.min(L - stop, chase ? 1.25 : 0.75); j.ad = chase ? 0.4 : 0.46; j.hh = chase ? 0.42 : 0.34; j.vx = gx / L * len / j.ad; j.vz = gz / L * len / j.ad; j.ph = 'air'; j.at = 0; j.sv += 5.5; j.yaw = Math.atan2(gx, gz);
        for (const a of j.ants) a.vx -= 9; }
      else j.gt = 0.3; }
    if (j.gt < 0.14 && goal && !busy) j.s += (-0.2 - j.s) * Math.min(1, dt * 18);   // anticipation crouch
  } else {
    j.at += dt; const u = Math.min(1, j.at / j.ad); hopY = 4 * j.hh * u * (1 - u); e.pos.x += j.vx * dt; e.pos.z += j.vz * dt;
    if (u >= 1) { j.ph = 'ground'; hopY = 0; j.gt = chase ? 0.18 + Math.random() * 0.12 : 0.55 + Math.random() * 0.9; j.sv -= 7.5; for (const a of j.ants) a.vx += 13; }
  }
  if (w) { w.collide(e.pos, 0.45, e.pos.y); e.pos.y = w.groundAt(e.pos.x, e.pos.z, e.pos.y + 0.5); }
  // facing
  const wantYaw = chase ? Math.atan2(to.x, to.z) : j.yaw; let dy = wantYaw - e.root.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); if (!(e.stun > 0)) e.root.rotation.y += dy * Math.min(1, dt * 10);
  // bite: mouth gapes, then SNAPS shut (damage on the snap), a little lunge
  let mouth = 0.32 + Math.sin(e.t * 3.1) * 0.06, lunge = 0;
  if (j.biteT > 0) { j.biteT -= dt; const k = 0.42 - j.biteT;
    if (k < 0.2) { mouth = 0.32 + k / 0.2 * 0.85; lunge = k / 0.2 * 0.18; } else { mouth = 0.02; lunge = Math.max(0, 0.18 - (k - 0.2) * 1.2);
      if (!j.bit) { j.bit = true; j.sv -= 3; if (dist < 1.7 && active) bite(e, game); } } }
  // goo wind-up: cheeks / belly puff, shaking, eyes spin wild; then the barf
  let puff = 0;
  if (j.tell > 0) { j.tell -= dt; const u = 1 - j.tell / JB.GOO_TELL; puff = Math.sin(u * Math.PI * 0.5) * 0.28; mouth = 0.04; lunge = Math.sin(e.t * 60) * 0.02;
    if (j.tell <= 0) { if (active && game.state === 'play') throwGoo(e, game); else if (JB.gooBusy === e) JB.gooBusy = null; j.barfT = 0.35; j.gooCd = JB.GOO_CD[0] + Math.random() * (JB.GOO_CD[1] - JB.GOO_CD[0]); j.sv += 3; } }
  if (j.barfT > 0) { j.barfT -= dt; mouth = 1.15; }
  // squash / stretch spring (jiggle)
  const vy = j.ph === 'air' ? 4 * j.hh * (1 - 2 * Math.min(1, j.at / j.ad)) / j.ad : 0;
  j.sv += (-j.s * 170 - j.sv * 8) * dt; j.s += j.sv * dt; const st = Math.max(-0.35, Math.min(0.35, j.s + vy * 0.03));
  j.hopN.position.y = hopY; j.hopN.position.z = lunge;
  j.sq.scaling.set(1 - st * 0.55 + puff, 1 + st, 1 - st * 0.55 + puff * 1.3);
  j.mouth += (mouth - j.mouth) * Math.min(1, dt * (mouth < j.mouth ? 40 : 16));
  j.maw.scaling.y = 0.25 + j.mouth * 1.25; j.up.position.y = 0.022 + j.mouth * 0.05; j.lo.position.y = -0.022 - j.mouth * 0.05;
  // crazy spinny eyes: each pupil whirls round its eye at its own speed / direction (faster while winding up)
  const wild = j.tell > 0 ? 2.6 : (chase ? 1.5 : 1); for (const ey of j.eyes) ey.spin.rotation.z += ey.sp * wild * dt;
  // bendy antennae: a damped spring per antenna driven by hops / landings / turns, each segment bends more than the one below
  for (const a of j.ants) { a.vx += (-a.ax * 60 - a.vx * 5) * dt; a.ax += a.vx * dt; a.vz += (-a.az * 50 - a.vz * 4.5 - dy * 6 * a.sx) * dt; a.az += a.vz * dt;
    a.joints.forEach((jn, k) => { const f = 0.55 + k * 0.35; jn.rotation.x = 0.12 + a.ax * 0.12 * f + Math.sin(e.t * 4.2 + k * 0.9 + a.sx) * 0.07;
      jn.rotation.z = (k ? 0 : -a.sx * 0.38) + a.az * 0.1 * f + Math.sin(e.t * 3.3 + k * 1.1) * 0.06 * a.sx - (k ? a.sx * 0.15 : 0); }); }
}
function bite(e, game) {
  const s = game.s, p = game.player; const at = e.pos.add(V3(0, 0.5 * JB.SCALE, 0)).add(p.pos.subtract(e.pos).normalize().scale(0.45));
  FX.burst(at, '#ffffff', 8, { min: 0.03, max: 0.08 }); Audio.sfx && Audio.sfx('bonk');
  if (p.inv > 0 || game.cut) return;
  if (s.hearts - JB.BITE < JB.BITE_FLOOR) { FX.floatText('nibble', p.pos.add(V3(0, 2, 0)), 'cyan'); p.inv = 0.6; return; }   // practice: never bites you out
  game.enemyHitsPlayer(e, JB.BITE); e._bites = (e._bites || 0) + 1; game._jbBites = (game._jbBites || 0) + 1;
}

// ---- goo (lobbed glob, freezes 5 s through the generic status hook player.applyStatus) ----
const globs = [];
function throwGoo(e, game) {
  const t = tpl(game.world.root); const m = t.glob.createInstance('jbGoo'); m.isPickable = false;
  const start = e.pos.add(V3(0, 0.45 * JB.SCALE, 0)).add(V3(Math.sin(e.root.rotation.y), 0, Math.cos(e.root.rotation.y)).scale(0.5)); m.position.copyFrom(start);
  const tgt = game.player.pos.add(V3(0, 0.9, 0)); const dx = tgt.x - start.x, dz = tgt.z - start.z, L = Math.hypot(dx, dz), Tf = Math.max(0.6, Math.min(1.1, L / 9)), gr = 14;
  globs.push({ m, v: V3(dx / Tf, (tgt.y - start.y + 0.5 * gr * Tf * Tf) / Tf, dz / Tf), life: 2.2, gr, by: e });
  FX.burst(start, '#b14dff', 10, { min: 0.04, max: 0.1 }); Audio.sfx && Audio.sfx('swing'); game._jbGoos = (game._jbGoos || 0) + 1;
}
function splat(p, txt, game) { FX.burst(p, '#b14dff', 18, { min: 0.05, max: 0.14 }); FX.burst(p, '#e9c6ff', 6, { min: 0.03, max: 0.07 }); if (txt) FX.floatText(txt, game.player.pos.add(V3(0, 2.1, 0)), 'cyan'); }
export function gooed(game) {
  const p = game.player; const t = tpl(game.world.root); let coat = null; const tint = document.getElementById('gooTint') || Object.assign(document.createElement('div'), { id: 'gooTint' });
  if (!tint.parentNode) document.body.appendChild(tint);
  return p.applyStatus('frozen', { duration: JB.GOO_FREEZE, immunity: JB.GOO_IMMUNE, name: "Goo'd", source: 'goo',
    onStart: () => { coat = t.coat.createInstance('jbCoat'); coat.isPickable = false; coat.parent = p.a.pivot; coat.position.y = 0.95; tint.classList.add('on'); UI.toast && UI.toast(`GOOED! Frozen ${Math.round((p.status.frozen && p.status.frozen.dur) || JB.GOO_FREEZE)} s`, 1800); Audio.sfx && Audio.sfx('hurt'); game.cam && game.cam.shake && game.cam.shake(0.12); },
    tick: (st) => { if (coat && !coat.isDisposed()) { const k = st.dur - st.t; coat.scaling.set(1.0 + Math.sin(k * 9) * 0.06, 2.0 + Math.sin(k * 7 + 1) * 0.08, 1.0 + Math.cos(k * 8) * 0.06); coat.rotation.y = Math.sin(k * 5) * 0.2; } },
    onEnd: () => { if (coat && !coat.isDisposed()) coat.dispose(); coat = null; tint.classList.remove('on'); FX.burst(p.pos.add(V3(0, 1, 0)), '#b14dff', 16); } });
}
export function tickJelly(dt, game) {
  const p = game.player; const ch = p.pos.add(V3(0, 0.95, 0));
  for (let i = globs.length - 1; i >= 0; i--) { const o = globs[i]; o.life -= dt; o.v.y -= o.gr * dt; o.m.position.addInPlace(o.v.scale(dt)); o.m.rotation.y += dt * 6; const sc = 1 + Math.sin(o.life * 25) * 0.12; o.m.scaling.set(sc, 2 - sc, sc);
    let end = false;
    if (B.Vector3.Distance(o.m.position, ch) < 0.8) { end = true;
      if (game.cut || game.tactical) splat(o.m.position, null, game);
      else if (p.inv > 0) { splat(o.m.position, 'DODGE', game); game.emit && game.emit('gooDodge'); game._jbGooDodged = (game._jbGooDodged || 0) + 1; }
      else if (game.blocking) { splat(o.m.position, 'BLOCK', game); Audio.sfx && Audio.sfx('bonk'); game.emit && game.emit('block', 'magic'); game._jbGooBlocked = (game._jbGooBlocked || 0) + 1; }
      else { splat(o.m.position, null, game); if (!gooed(game)) FX.floatText('IMMUNE', p.pos.add(V3(0, 2.1, 0)), 'cyan'); else game._jbGooHits = (game._jbGooHits || 0) + 1; } }
    else if (o.life <= 0 || (game.world && o.m.position.y < game.world.groundAt(o.m.position.x, o.m.position.z, o.m.position.y + 1) + 0.05)) { end = true; splat(o.m.position, null, game); }
    if (end) { o.m.dispose(); globs.splice(i, 1); if (JB.gooBusy === o.by) JB.gooBusy = null; } }
  if (JB.gooBusy && (!JB.gooBusy.alive || (JB.gooBusy.jb.tell <= 0 && !globs.some(o => o.by === JB.gooBusy)))) JB.gooBusy = null;
}
// world teardown: drop globs, unfreeze, forget the template set (World.dispose frees the meshes)
export function disposeJelly(game) {
  for (const o of globs) o.m.dispose(); globs.length = 0; JB.gooBusy = null;
  if (game && game.player && game.player.hasStatus && game.player.hasStatus('frozen')) game.player.clearStatus('frozen');
  T = null;
}
