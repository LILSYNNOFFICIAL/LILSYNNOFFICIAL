// kids221.mjs (2026-12-30, Hark, README 221): Logan (young blacksmith) + Autumn (young merchant) have their own procedural models.
// One boot on Level 9: Logan's body / swinging hammer arm / hammer meshes exist under his NPC root (no hooded robe), Autumn's body +
// crate exist at the merchant, triangles and draws per kid stay within the phone budget (Logan <= 1600 tris / 4 draws, Autumn body + crate <= 1600 tris,
// <= 5 draws incl. stall + the lantern she always had), the hammer arm actually moves between frames, then close-up shots of each (+ the Pink Whale deck with both).
// usage: ROOT=<repo> PORT=<random> [VIEW=1100x620] node kids221.mjs     prints JSON + PASS; shots in shots/kids221/
import { boot, baseSave, quiet, done, settle } from './lib215.mjs'; import fs from 'fs';
const PORT = +(process.env.PORT || 8221); const OUT = process.env.OUT || 'shots/kids221'; fs.mkdirSync(OUT, { recursive: true });
const view = (process.env.VIEW || '1100x620').split('x').map(Number);
const save = baseSave({ level: 40, lvl: { cur: 9, max: 30, done: { 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 }, intro: { 9: 1, 1: 1, r1: 1 }, travel: {}, items: {}, whale: 1, whaleReal: 1 }, flags: { prologue: true, skipTraining: 1, bowGiven: 1, letter: 1, classAsked: 1, loganMet: 1, whaleHubSeen: 1, specAsked: 1 } });
const res = { pass: true, fails: [] }; const fail = m => { res.fails.push(m); res.pass = false; };
setTimeout(() => { console.log('GLOBAL TIMEOUT', JSON.stringify(res)); process.exit(0); }, 14 * 60 * 1000);
const { pg, errs, close } = await boot({ save, port: PORT, view });
await pg.waitForTimeout(2500);
const probe = () => pg.evaluate(async () => { const g = window.RTH, sc = window.RTH_G.scene, K = window.__rthKids; const o = {};
  const node = n => sc.transformNodes.find(t => t.name === n && !t.isDisposed());
  const lg = node('loganKid'), au = node('merchant'); o.logan = !!lg; o.autumn = !!au;
  if (lg) { o.lStats = K.kidStats(lg); o.lMeshes = lg.getChildMeshes(false).map(m => m.name).filter(n => !/blob/.test(n)); o.lHooded = o.lMeshes.some(n => /robe|hood/.test(n)); const arm = lg.getChildTransformNodes(false).find(t => /Arm$/.test(t.name)); o.arm0 = arm && arm.rotation.x; await new Promise(r => setTimeout(r, 2700)); o.arm1 = arm && arm.rotation.x; }
  if (au) { o.aStats = K.kidStats(au); o.aMeshes = au.getChildMeshes(false).map(m => m.name).filter(n => !/blob/.test(n)); o.aHooded = o.aMeshes.some(n => /robe|hood/.test(n)); const bm = au.getChildMeshes(false).filter(m => /Body|Crate/.test(m.name)); o.aBody = { tris: bm.reduce((a, m) => a + m.getTotalIndices() / 3, 0) }; }
  return o; });
res.level9 = await probe(); console.log('level9', JSON.stringify(res.level9));
{ const r = res.level9; if (!r.logan || r.lHooded || !r.lMeshes.some(n => /Hammer/.test(n)) || r.lStats.tris > 1600 || r.lStats.draws > 4) fail('logan model'); if (r.arm0 === r.arm1) fail('logan hammer does not move');
  if (!r.autumn || r.aHooded || !r.aMeshes.some(n => /Crate/.test(n)) || r.aBody.tris > 1600 || r.aStats.draws > 5) fail('autumn model'); }
// close-ups: put the camera in front of each kid (the follow camera is paused for the shot)
const shot = async (who, file, dist = 2.6, h = 1.0) => { await pg.evaluate(([who, dist, h]) => { const g = window.RTH, sc = window.RTH_G.scene; const t = sc.transformNodes.find(n => n.name === who && !n.isDisposed()); if (!t) return;
    const p = t.getAbsolutePosition(); const f = t.getDirection(BABYLON.Axis.Z); const ang = Math.atan2(f.x, f.z) + 0.35; g.paused = true;
    const eye = new BABYLON.Vector3(p.x + Math.sin(ang) * dist, p.y + h, p.z + Math.cos(ang) * dist); g.player.teleport(new BABYLON.Vector3(p.x + Math.sin(ang - 1.6) * 5, p.y, p.z + Math.cos(ang - 1.6) * 5));
    window.__prevCam = sc.activeCamera; const c = new BABYLON.FreeCamera('shotCam', eye, sc); c.minZ = 0.05; c.fov = 0.7; c.setTarget(new BABYLON.Vector3(p.x, p.y + h * 0.62, p.z)); sc.activeCamera = c; }, [who, dist, h]);
  await pg.waitForTimeout(3000); await pg.screenshot({ path: `${OUT}/${file}.png`, timeout: 120000 }).catch(e => fail('shot ' + e));
  await pg.evaluate(() => { const sc = window.RTH_G.scene; const c = sc.activeCamera; if (window.__prevCam) sc.activeCamera = window.__prevCam; if (c && c.name === 'shotCam') c.dispose(); window.RTH.paused = false; }); };
await shot('loganKid', 'logan_close', 2.2, 1.15); await shot('merchant', 'autumn_close', 2.2, 1.15); await shot('loganNpc', 'logan_wide', 4.5, 1.6);
// the Pink Whale deck: both kids there too
await pg.evaluate(() => setTimeout(async () => { const m = await import('/game/dev/js/whalehub.js'); await m.boardWhale(window.RTH); }, 0)); await pg.waitForTimeout(6000); await settle(pg);
res.whale = await pg.evaluate(() => { const sc = window.RTH_G.scene, K = window.__rthKids; const f = n => sc.transformNodes.find(t => t.name === n && !t.isDisposed()); const l = f('whLoganKid'), a = f('whMerchantKid'); return { logan: l && K.kidStats(l), autumn: a && K.kidStats(a) }; });
console.log('whale', JSON.stringify(res.whale)); if (!res.whale.logan || !res.whale.autumn || res.whale.logan.tris > 1600 || res.whale.autumn.tris > 1600) fail('whale kids');
await shot('whLoganKid', 'whale_logan', 3, 1.2); await shot('whMerchantKid', 'whale_autumn', 3, 1.2);
res.errors = errs.filter(quiet).slice(0, 8); if (res.errors.length) fail('console errors');
console.log(JSON.stringify({ fails: res.fails, errors: res.errors })); console.log('PASS', res.pass); await close(); await done(); process.exit(0);
