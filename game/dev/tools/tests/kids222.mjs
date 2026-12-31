// kids222.mjs (2026-12-30, Hark, README 222): Logan's hammer arc clears his face.
// One boot on Level 9. (1) Numeric sweep: Logan's swing is frozen at 41 phases (__rthKids.pose.logan = 0..1) and, for 16 camera
// azimuths x 3 eye heights (1.15 m close-up, 1.6 m, 2.6 m follow-cam-like) x 2 distances (2.2 m, 4 m), every sample point of the hammer
// (head box corners + centre, 6 points along the handle) is tested against his face (a 0.16 m sphere at the head centre): a hammer point
// that is nearer the camera than the face centre and inside the face's angular radius = the hammer covers his face -> FAIL.
// Also: top-of-swing hammer head height <= 1.05 m (below the eyes ~1.18 m), the arm still moves in real time, blow period ~2.4 s.
// (2) Close-up shots at the top of the swing (phase 0.62) from front, 3/4 left, 3/4 right, right side (hammer side), left side.
// usage: ROOT=<repo> PORT=<random> node kids222.mjs     prints JSON + PASS; shots in shots/kids222/
import { boot, baseSave, quiet, done } from './lib215.mjs'; import fs from 'fs';
const PORT = +(process.env.PORT || 8222); const OUT = process.env.OUT || 'shots/kids222'; fs.mkdirSync(OUT, { recursive: true });
const save = baseSave({ level: 40, lvl: { cur: 9, max: 30, done: { 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 }, intro: { 9: 1, 1: 1, r1: 1 }, travel: {}, items: {}, whale: 1, whaleReal: 1 }, flags: { prologue: true, skipTraining: 1, bowGiven: 1, letter: 1, classAsked: 1, loganMet: 1, whaleHubSeen: 1, specAsked: 1 } });
const res = { pass: true, fails: [] }; const fail = m => { res.fails.push(m); res.pass = false; };
setTimeout(() => { console.log('GLOBAL TIMEOUT', JSON.stringify(res)); process.exit(0); }, 12 * 60 * 1000);
const { pg, errs, close } = await boot({ save, port: PORT, view: [900, 700] });
await pg.waitForTimeout(2000);
res.sweep = await pg.evaluate(async () => { const sc = window.RTH_G.scene, K = window.__rthKids, V = BABYLON.Vector3;
  const lg = sc.transformNodes.find(t => t.name === 'loganKid' && !t.isDisposed()); if (!lg) return { err: 'no loganKid' };
  const arm = lg.getChildTransformNodes(false).find(t => /Arm$/.test(t.name)); const ham = lg.getChildMeshes(false).find(m => /Hammer$/.test(m.name));
  // real-time motion + period: sample the arm for ~5 s
  K.pose.logan = null; const samp = []; const t0 = performance.now(); while (performance.now() - t0 < 5200) { samp.push([performance.now() - t0, arm.rotation.x]); await new Promise(r => setTimeout(r, 40)); }
  const xs = samp.map(s => s[1]); const moved = Math.max(...xs) - Math.min(...xs);
  const pts = () => { lg.computeWorldMatrix(true); arm.computeWorldMatrix(true); ham.computeWorldMatrix(true); ham.refreshBoundingInfo(); const bb = ham.getBoundingInfo().boundingBox;
    const p = bb.vectorsWorld.map(v => v.clone()); p.push(bb.centerWorld.clone()); const W = arm.getWorldMatrix();
    for (let i = 0; i <= 5; i++) p.push(V.TransformCoordinates(new V(0, -0.44, 0.05 + 0.33 * i / 5), W)); return p; };
  const face = () => V.TransformCoordinates(new V(0, 1.16, 0.01), lg.getWorldMatrix()); const R = 0.16;
  const base = lg.getAbsolutePosition(); const f = lg.getDirection(BABYLON.Axis.Z); const fwd = Math.atan2(f.x, f.z);
  let covers = 0, worst = null, topHeadY = 0, maxHeadY = -9; const tests = [];
  for (let k = 0; k <= 40; k++) { const ph = k / 40; K.pose.logan = ph; arm.rotation.x = 0; await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const P = pts(), F = face(); const headY = ham.getBoundingInfo().boundingBox.maximumWorld.y - base.y; maxHeadY = Math.max(maxHeadY, headY); if (Math.abs(ph - 0.625) < 0.013) topHeadY = headY;
    for (let az = 0; az < 16; az++) for (const h of [1.15, 1.6, 2.6]) for (const d of [2.2, 4]) { const ang = fwd + az * Math.PI / 8; const eye = new V(base.x + Math.sin(ang) * d, base.y + h, base.z + Math.cos(ang) * d);
      const toF = F.subtract(eye); const dF = toF.length(); const rad = Math.asin(Math.min(1, R / dF)); tests.push(1);
      for (const p of P) { const toP = p.subtract(eye); const dP = toP.length(); if (dP >= dF) continue; const a = Math.acos(Math.max(-1, Math.min(1, V.Dot(toP, toF) / (dP * dF))));
        if (a < rad) { covers++; if (!worst || a < worst.a) worst = { phase: ph, az: az * 22.5, h, d, a: +a.toFixed(3), rad: +rad.toFixed(3) }; } } } }
  K.pose.logan = null;
  return { moved: +moved.toFixed(2), armRange: [+Math.min(...xs).toFixed(2), +Math.max(...xs).toFixed(2)], cams: tests.length, covers, worst, topHeadY: +topHeadY.toFixed(3), maxHeadY: +maxHeadY.toFixed(3), samples: samp.length,
    // blow period: time between the two strongest downstrokes (rotation.x crossing 0.1 upward fast)
    strikes: samp.filter((s, i) => i && samp[i - 1][1] < 0 && s[1] >= 0).map(s => Math.round(s[0])) };
});
console.log('sweep', JSON.stringify(res.sweep));
{ const s = res.sweep; if (s.err) fail(s.err); else { if (s.covers) fail('hammer covers face ' + JSON.stringify(s.worst)); if (s.moved < 0.3) fail('arm does not move'); if (s.maxHeadY > 1.05) fail('hammer too high ' + s.maxHeadY);
  if (s.strikes.length >= 2) { const d = s.strikes[1] - s.strikes[0]; res.period = d; if (d < 2000 || d > 2800) fail('blow period ' + d); } } }
// close-ups at the top of the swing
const views = [['front', 0], ['q3_left', -Math.PI / 4], ['q3_right', Math.PI / 4], ['side_right', Math.PI / 2], ['side_left', -Math.PI / 2]];
for (const [file, off] of views) {
  await pg.evaluate(([off]) => { const g = window.RTH, sc = window.RTH_G.scene; window.__rthKids.pose.logan = 0.62; const t = sc.transformNodes.find(n => n.name === 'loganKid' && !n.isDisposed());
    const p = t.getAbsolutePosition(); const f = t.getDirection(BABYLON.Axis.Z); const ang = Math.atan2(f.x, f.z) + off; g.paused = true; const dist = 1.9;
    g.player.teleport(new BABYLON.Vector3(p.x + Math.sin(ang + Math.PI) * 6, p.y, p.z + Math.cos(ang + Math.PI) * 6));
    const eye = new BABYLON.Vector3(p.x + Math.sin(ang) * dist, p.y + 1.05, p.z + Math.cos(ang) * dist);
    window.__prevCam = window.__prevCam || sc.activeCamera; const c = new BABYLON.FreeCamera('shotCam', eye, sc); c.minZ = 0.05; c.fov = 0.75; c.setTarget(new BABYLON.Vector3(p.x, p.y + 0.85, p.z)); sc.activeCamera = c; }, [off]);
  await pg.waitForTimeout(2500); await pg.screenshot({ path: `${OUT}/logan_top_${file}.png`, timeout: 120000 }).catch(e => fail('shot ' + e));
  await pg.evaluate(() => { const sc = window.RTH_G.scene; const c = sc.activeCamera; sc.activeCamera = window.__prevCam; if (c && c.name === 'shotCam') c.dispose(); }); }
await pg.evaluate(() => { window.__rthKids.pose.logan = null; window.RTH.paused = false; });
res.errors = errs.filter(quiet).slice(0, 8); if (res.errors.length) fail('console errors');
console.log(JSON.stringify({ fails: res.fails, errors: res.errors, period: res.period })); console.log('PASS', res.pass); await close(); await done(); process.exit(0);
