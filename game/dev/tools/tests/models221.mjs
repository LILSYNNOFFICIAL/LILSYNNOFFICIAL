// models221.mjs (2026-12-30, Hark, README 221): evidence for the old WORKLIST items 3 (Girl arms out -> arms-down clips) and 4 (new LIL SYNN
// model, attachWeapon handR -> mixamorig:RightHand). Both were superseded on 2026-12-05 when assets/models/runtime/GIRL.glb and LIL_SYNN.glb
// were re-skinned / re-rigged in place with the runtime skeleton (bone names handR / handL kept), so the assets/models/next/ files are
// not needed. This test checks the models the game actually loads: one boot on Level 9 (LOW), the runtime LIL SYNN has a handR bone, the
// equipped Melody Blade is parented to it and sits at the hand (world distance), and the Girl's Idle keeps both hands well below the
// shoulders and close to the body (arms down, not a T / A pose). Shots: weapon_in_hand.png, girl_idle.png.
// usage: ROOT=<repo> PORT=<random> node models221.mjs      prints JSON + PASS
import { boot, baseSave, quiet, done } from './lib215.mjs'; import fs from 'fs';
const PORT = +(process.env.PORT || 8222); const OUT = process.env.OUT || 'shots/models221'; fs.mkdirSync(OUT, { recursive: true });
const save = baseSave({ level: 40, weapons: { notes: 1, blade: 1 }, weapon: 'blade', lvl: { cur: 9, max: 30, done: { 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 }, intro: { 9: 1, 1: 1, r1: 1 }, travel: {}, items: {}, whale: 1 }, flags: { prologue: true, skipTraining: 1, bowGiven: 1, letter: 1, classAsked: 1, loganMet: 1, specAsked: 1 } });
const res = { pass: true, fails: [] }; const fail = m => { res.fails.push(m); res.pass = false; };
setTimeout(() => { console.log('GLOBAL TIMEOUT', JSON.stringify(res)); process.exit(0); }, 12 * 60 * 1000);
const { pg, errs, close } = await boot({ save, port: PORT, view: [1100, 620] });
const cam = (target, eye) => pg.evaluate(([t, e]) => { const sc = window.RTH_G.scene; window.__prevCam = window.__prevCam || sc.activeCamera; const c = sc.getCameraByName('shotCam') || new BABYLON.FreeCamera('shotCam', BABYLON.Vector3.Zero(), sc); c.minZ = 0.03; c.fov = 0.6; c.position.set(...e); c.setTarget(new BABYLON.Vector3(...t)); sc.activeCamera = c; }, [target, eye]);
// 1) weapon in LIL SYNN's hand
res.weapon = await pg.evaluate(async () => { const g = window.RTH; g.paused = true; g.s.weapon = 'blade'; g.attachWeapon(); g._wpnShow = true; g._wpn.setEnabled(true); const a = g.player.a; const hand = a.bone('handR');
  await new Promise(r => setTimeout(r, 800)); g._wpn.setEnabled(true); g._wpn.computeWorldMatrix(true); const hp = hand && (hand.getAbsolutePosition ? hand.getAbsolutePosition() : null); const wp = g._wpn.getAbsolutePosition();
  const bones = a.skeleton ? a.skeleton.bones.map(b => b.name) : []; const p = g.player.pos;
  return { hasHandR: !!hand, mixamo: bones.some(n => /mixamorig/.test(n)), parent: g._wpn.parent && g._wpn.parent.name, dist: hp ? +hp.subtract(wp).length().toFixed(3) : null, handY: hp ? +(hp.y - p.y).toFixed(2) : null, player: [p.x, p.y, p.z], yaw: g.player.yaw, hp: hp && [hp.x, hp.y, hp.z] }; });
console.log('weapon', JSON.stringify(res.weapon)); { const w = res.weapon; if (!w.hasHandR || w.dist == null || w.dist > 0.12 || !/hand/i.test(w.parent || '')) fail('weapon not in hand'); }
{ const h = res.weapon.hp, y = res.weapon.yaw; if (h) { await cam(h, [h[0] + Math.sin(y + 1.2) * 1.3, h[1] + 0.35, h[2] + Math.cos(y + 1.2) * 1.3]); await pg.evaluate(() => { const g = window.RTH; g.player.a.attack(0.04); g._wpnShow = true; g._wpn.setEnabled(true); }); await pg.waitForTimeout(2500);   /* a very slow attack keeps the weapon shown (it shows only while attacking) */ await pg.screenshot({ path: `${OUT}/weapon_in_hand.png`, timeout: 120000 }).catch(e => fail('shot ' + e)); } }
// 2) the Girl's idle pose (the model the game loads)
res.girl = await pg.evaluate(async () => { const g = window.RTH; const { loadActor } = await import('/game/dev/js/actors.js'); const A = await loadActor('GIRL'); const p = g.player.pos, y = g.player.yaw || 0;
  const at = new BABYLON.Vector3(p.x + Math.sin(y) * 3, p.y, p.z + Math.cos(y) * 3); A.setEnabled(true); A.setPos(at.x, g.world.groundAt ? g.world.groundAt(at.x, at.z, at.y) : at.y, at.z); A.setYaw(y + Math.PI);
  for (let i = 0; i < 20; i++) { A.update(1 / 30, 0); await new Promise(r => setTimeout(r, 60)); }
  const D = A.pivot.getDescendants(false); for (let k = 0; k < 4; k++) { A.pivot.computeWorldMatrix(true); D.forEach(d => d.computeWorldMatrix && d.computeWorldMatrix(true)); }   // world matrices of the bone nodes are lazy
  const B = n => { const b = A.bone(n); return b && b.getAbsolutePosition ? b.getAbsolutePosition() : null; }; const hl = B('handL'), hr = B('handR'), sl = B('upperarmL') || B('shoulderL'), sr = B('upperarmR') || B('shoulderR'), hips = B('root') || B('spine');
  const base = A.pivot.getAbsolutePosition(); window.__girl = A; const r2 = v => v && [+(v.x - base.x).toFixed(2), +(v.y - base.y).toFixed(2), +(v.z - base.z).toFixed(2)];
  return { bones: A.skeleton ? A.skeleton.bones.map(b => b.name) : [], groups: Object.keys(A.groups || {}), handL: r2(hl), handR: r2(hr), shoulderL: r2(sl), shoulderR: r2(sr), at: [base.x, base.y, base.z], yaw: y }; });
console.log('girl', JSON.stringify(res.girl));
{ const G = res.girl; const ok = G.handL && G.handR && G.shoulderL && G.shoulderR; const spanH = ok ? Math.hypot(G.handL[0] - G.handR[0], G.handL[2] - G.handR[2]) : 9; const spanS = ok ? Math.hypot(G.shoulderL[0] - G.shoulderR[0], G.shoulderL[2] - G.shoulderR[2]) : 0;
  G.handsBelowShoulders = ok ? +(Math.min(G.shoulderL[1] - G.handL[1], G.shoulderR[1] - G.handR[1])).toFixed(2) : null; G.handSpan = +spanH.toFixed(2); G.shoulderSpan = +spanS.toFixed(2);
  if (!ok || G.handsBelowShoulders < 0.35 || spanH > Math.max(0.75, spanS * 2.2)) fail('girl arms not down'); }
{ const a = res.girl.at, y = res.girl.yaw + Math.PI; await cam([a[0], a[1] + 1.0, a[2]], [a[0] + Math.sin(y + 0.3) * 3.2, a[1] + 1.3, a[2] + Math.cos(y + 0.3) * 3.2]); await pg.waitForTimeout(2500); await pg.screenshot({ path: `${OUT}/girl_idle.png`, timeout: 120000 }).catch(e => fail('shot ' + e)); }
res.errors = errs.filter(quiet).slice(0, 8); if (res.errors.length) fail('console errors');
console.log(JSON.stringify({ fails: res.fails, errors: res.errors, girl: { below: res.girl.handsBelowShoulders, span: res.girl.handSpan, shoulders: res.girl.shoulderSpan } })); console.log('PASS', res.pass); await close(); await done(); process.exit(0);
