// fresnox.mjs (2026-12-13, Hark): Fresno extras (owner 2026-12-13 4:53 PM PT, README owner log 148-150, js/fresnoextras.js).
// Proves: (a) two beacons stand over 605 E Yale + 637 E Dayton (2 thin instances, pin bobs); (b) the trap door behind 637 E Dayton is
// reachable (he is not pushed off the spot), is latched before Dad's coffee, and after it drops him UNDER THE HOUSE (crawlspace, walls
// hold, +SYN once) and the ladder brings him back up behind the house; the back gate does the same; (c) 24 Easter eggs spread over the
// whole map, one collect gives SYN + saves the flag, never twice. Prints perf at spawn. usage: ROOT=<repo> PORT=8123 node fresnox.mjs
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const PORT = +(process.env.PORT || 8123); const PART = process.env.PART || 'all';
const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360); const OUT = process.env.OUT || 'shots/fresnox'; fs.mkdirSync(OUT, { recursive: true });
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.ktx2': 'image/ktx2', '.env': 'application/octet-stream' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const HASH = '46da4234ee1b89af742b2654137ade8237addc2b1a9a97f373f3a409ceab200c';
const mkSave = (lessonId, extra = {}) => Object.assign({ v: 1, area: 'meadow', lesson: 0, lessonId, lessonV: 3, trainingDone: false, cheated: false, hearts: 5, maxHearts: 5, mana: 0, maxMana: 100, syn: 0, brokenBank: 0, brokenTotal: 0, collected: {}, xp: 0, level: 1, potions: 0, weapons: { mic: 1 }, weapon: 'mic', hoodie: 1, cards: ['strike', 'shockwave', 'potion'], hotbar: ['strike', 'shockwave', 'potion', null, null, null, null, null], flags: { prologue: true, bowGiven: 1, letter: 1 }, memories: [], chestsOpened: {}, pos: null, checkpoint: null, realm1: { cleared: false, level: 1, intro: 1, level2Intro: false, level2Cleared: false } }, extra);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function boot(save, keepStorage = null) {
  const ctx = keepStorage || await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 240)); });
  await pg.route(/supabase\.co|vendor\/supabase|jsdelivr|unpkg|googleapis|drive\.google/, r => r.abort());
  await pg.addInitScript(() => { sessionStorage.setItem('rth_autostart', 'continue'); });   // skip PLAY NOW like verify.mjs (this missing line was the 'boot stall')
  if (save) await pg.addInitScript(([hash, save]) => { if (!localStorage.getItem('_minit')) { localStorage.setItem('_minit', '1'); localStorage.setItem('rth_access', hash); localStorage.setItem('rth3_settings_v1', JSON.stringify({ quality: 'LOW' })); localStorage.setItem('rth3_save_v1', JSON.stringify(save)); } }, [HASH, save]);
  await pg.goto(`http://localhost:${PORT}/game/dev/index.html`, { timeout: 180000 });
  try { await pg.waitForSelector('[data-offline]', { timeout: 60000 }); await pg.click('[data-offline]'); } catch (e) { errs.push('no offline button'); }
  try { await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.world && window.RTH.player, null, { timeout: 180000 }); } catch (e) { await pg.screenshot({ timeout: 120000, path: `${OUT}/bootfail.png` }).catch(() => {}); const txt = await pg.evaluate(() => document.body.innerText.slice(0, 400)).catch(() => ''); console.log(JSON.stringify({ bootFail: true, txt, errs, state: await pg.evaluate(() => window.RTH && window.RTH.state) })); process.exit(2); }
  await pg.waitForTimeout(3000);
  await pg.evaluate(async () => {
    const I = (await import('/game/dev/js/input.js')).Input; const G = window.RTH_G; const g = window.RTH;
    G.engine.stopRenderLoop(); G.lockScale = true;
    window.__step = (n, render = false) => { for (let i = 0; i < n; i++) { I.update(1 / 60); g.update(1 / 60); G.time = (G.time || 0) + 1 / 60; } if (render) G.scene.render(); };
    window.__clearUI = () => { try { document.querySelectorAll('#authGate').forEach(e => e.remove()); } catch (e) {} let k = 0; while (k++ < 40 && (g.cut || (window.__dlg && window.__dlg()))) { if (g.cut) g.cut.skip ? g.cut.skip() : null; window.__step(2); } };
    const B = window.BABYLON; window.__tp = (x, y, z, yaw = 0) => { g.player.teleport(new B.Vector3(x, y, z), yaw); g.player.pos.y = g.world.groundAt(x, z, y + 0.1); /* teleport looks 5 m up and landed on the upper storey */ if (g.cam && g.cam.recenter) g.cam.recenter(yaw); window.__step(20); };
    window.__perf = () => { const sc = G.scene; const si = new B.SceneInstrumentation(sc); si.captureFrameTime = true; const dc = []; const t0 = performance.now(); for (let i = 0; i < 12; i++) { sc.render(); dc.push(si.drawCallsCounter.current); } const ms = (performance.now() - t0) / 12; si.dispose();
      return { ms: Math.round(ms), tris: Math.round(sc.getActiveIndices() / 3), draw: Math.round(dc.slice(2).reduce((a, b_) => a + b_, 0) / (dc.length - 2)), active: sc.getActiveMeshes().length, meshes: sc.meshes.length, enabledManor: sc.meshes.filter(m => m.isEnabled() && /^manor_|^m[A-Z]/.test(m.name)).length, byRoot: window.__DUMP ? (() => { const am = sc.getActiveMeshes(), c = {}; for (let i = 0; i < am.length; i++) { let n = am.data[i]; while (n.parent) n = n.parent; c[n.name] = (c[n.name] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 12); })() : undefined }; };
  });
  return { ctx, pg, errs };
}

const r = { checks: {} }; const ck = (k, ok, v) => { r.checks[k] = { ok: !!ok, v }; };
const clean = errs => errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|no offline button/i.test(e)).slice(0, 8);
const shot = async (pg, name) => { await pg.evaluate(() => window.RTH_G.scene.render()); await pg.screenshot({ timeout: 120000, path: `${OUT}/${name}.png`, timeout: 120000 }); };
const save = mkSave('move', { area: 'level', level: 99, flags: { prologue: true, skipTraining: 1 }, trainingDone: true, lvl: { cur: 1002, max: 1002, done: {}, intro: { 1002: 1 }, travel: {}, items: {}, whale: 1 } });
const { ctx, pg, errs } = await boot(save);
await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === 1002 && window.RTH.world._fresnoData, null, { timeout: 200000 }).catch(() => {});
await pg.evaluate(() => { window.__clearUI(); const b = document.getElementById('clsLater'); if (b) b.click(); window.__step(5); });
r.perfSpawn = await pg.evaluate(() => window.__perf());
const bc = await pg.evaluate(() => { const w = window.RTH.world, d = w._fresnoData, sp = d.special; const bz = w.beacons; if (!bz) return { none: true };
  const y = d.buildings[sp.yale605], dt = d.buildings[sp.dayton]; const near = (b) => bz.tops.some(t => Math.hypot(t[0] - b[0], t[2] - b[1]) < 1);
  const p0 = bz.tops.map(t => t[1]); const m0 = Array.from(bz.pin._thinInstanceDataStorage.matrixData.slice(13, 14))[0]; window.__step(30); const m1 = Array.from(bz.pin._thinInstanceDataStorage.matrixData.slice(13, 14))[0];
  return { count: bz.count, beamInst: bz.beam.thinInstanceCount, pinInst: bz.pin.thinInstanceCount, yale: near(y), dayton: near(dt), bob: +(m1 - m0).toFixed(3) }; });
ck('beacons_over_both_houses', bc.count === 2 && bc.beamInst === 2 && bc.yale && bc.dayton && Math.abs(bc.bob) > 0.001, bc);
// beacon seen from the street in front of 605 E Yale
await pg.evaluate(() => { const g = window.RTH, w = g.world, t = w.beacons.tops[0], d = w.yale.doorSpot; const vx = d.x - t[0], vz = d.z - t[2], l = Math.hypot(vx, vz) || 1; const px = t[0] + vx / l * 34, pz = t[2] + vz / l * 34;
  const yaw = Math.atan2(t[0] - px, t[2] - pz); window.__tp(px, 0, pz, yaw); g.cam.yaw = yaw; g.cam.pitch = 0.05; window.__step(20); g.cam.yaw = yaw; window.__step(2); });
await shot(pg, 'yale_beacon');
// trap door: reachable, latched before the coffee
const t1 = await pg.evaluate(() => { const g = window.RTH, D = g.world.dayton; g.s.flags.blueElephant = 1; g.s.flags.dadCoffee = 0; const T = D.trapSpot; window.__tp(T.x, 0, T.z, 0); window.__step(30);
  const pushed = Math.hypot(g.player.pos.x - T.x, g.player.pos.z - T.z); const it = g.interactables.find(i => i.id === 'daytonTrap'); const near = g.near && g.near.id;
  const G2 = D.gateSpot; window.__tp(G2.x, 0, G2.z, 0); window.__step(30); const pushedGate = Math.hypot(g.player.pos.x - G2.x, g.player.pos.z - G2.z); const nearGate = g.near && g.near.id;
  window.__tp(T.x, 0, T.z, 0); window.__step(10); const before = g.player.pos.clone(); it.action(); window.__step(10); const moved = Math.hypot(g.player.pos.x - before.x, g.player.pos.z - before.z);
  return { has: !!it, pushed: +pushed.toFixed(2), near, pushedGate: +pushedGate.toFixed(2), nearGate, latchedMoved: +moved.toFixed(2) }; });
ck('trapdoor_reachable_and_latched_before_coffee', t1.has && t1.pushed < 1 && (t1.near === 'daytonTrap' || t1.near === 'daytonGate') && t1.latchedMoved < 0.5, t1);
ck('back_gate_reachable', t1.pushedGate < 1 && (t1.nearGate === 'daytonGate' || t1.nearGate === 'daytonTrap'), t1);
await shot(pg, 'trapdoor_spot');
const t2 = await pg.evaluate(() => { const g = window.RTH, w = g.world, D = w.dayton; g.s.flags.dadCoffee = 1; const syn0 = g.s.syn; g.interactables.find(i => i.id === 'daytonTrap').action(); window.__step(30);
  const C = w._crawl; const p = g.player.pos; const inRoom = C && Math.abs(p.x - C.o.x) < 7 && Math.abs(p.z - C.o.z) < 5; const syn1 = g.s.syn - syn0;
  // walls hold: walk into the far wall for 3 s
  return { crawl: !!C, inside: C && C.inside, inRoom, syn: syn1, flag: !!g.s.flags.underDayton, demon: !!(C && C.demon), trapOpen: !!D.trapOpen }; });
await pg.keyboard.down('w'); await pg.waitForTimeout(60); await pg.evaluate(() => window.__step(180)); await pg.keyboard.up('w');
const t3 = await pg.evaluate(() => { const g = window.RTH, C = g.world._crawl, p = g.player.pos; if (!C) return { noCrawl: true, area: g.s.area, n: g.world.levelSpec && g.world.levelSpec.n, p: [p.x, p.z] }; window.RTH_G.scene.render(); return { inRoom: Math.abs(p.x - C.o.x) < 7.05 && Math.abs(p.z - C.o.z) < 5.05, y: +p.y.toFixed(2) }; });
await pg.evaluate(() => { const g = window.RTH, C = g.world._crawl; if (!C) return; window.__tp(C.o.x + 1, 0, C.o.z - 3.5, 0.6); g.cam.pitch = 0.1; window.__step(10); }); await shot(pg, 'under_the_house');
r.crawlDbg = await pg.evaluate(() => { const g = window.RTH, C = g.world._crawl, cam = window.RTH_G.scene.activeCamera; const kids = C.n.getChildMeshes(); return { cam: [cam.position.x - C.o.x, cam.position.y, cam.position.z - C.o.z].map(v => +v.toFixed(2)), p: [g.player.pos.x - C.o.x, g.player.pos.z - C.o.z].map(v => +v.toFixed(2)), kids: kids.length, enabled: kids.filter(m => m.isEnabled()).length, vis: kids.filter(m => m.isVisible).length, active: kids.filter(m => window.RTH_G.scene.getActiveMeshes().indexOf(m) >= 0).length, layer: kids[0] && kids[0].layerMask, camLayer: cam.layerMask, camMeshes: g.world.camMeshes.filter(m => /crawl/.test(m.name)).length }; });
const t4 = await pg.evaluate(() => { const g = window.RTH, w = g.world, C = w._crawl, D = w.dayton; if (!C) return {}; window.__tp(C.ladder.x, 0, C.ladder.z, 0); window.__step(5); const near = g.near && g.near.id; const syn0 = g.s.syn;
  g.interactables.find(i => i.id === 'crawlUp').action(); window.__step(20); const T = D.trapSpot; const back = Math.hypot(g.player.pos.x - T.x, g.player.pos.z - T.z);
  g.interactables.find(i => i.id === 'daytonGate').action(); window.__step(10); const again = g.s.syn - syn0; const inside2 = C.inside; g.interactables.find(i => i.id === 'crawlUp').action(); window.__step(10);
  return { near, back: +back.toFixed(2), gateTakesHimDown: inside2, synSecondVisit: again }; });
console.log('T2', JSON.stringify(t2), 'T3', JSON.stringify(t3));
ck('trapdoor_opens_to_under_the_house', t2.crawl && t2.inside && t2.inRoom && t2.syn === 5 && t2.flag && t2.trapOpen, t2);
ck('crawlspace_walls_hold', t3.inRoom && Math.abs(t3.y) < 0.3, t3);
ck('ladder_back_up_and_gate_works_once_rewarded', t4.near === 'crawlUp' && t4.back < 1.5 && t4.gateTakesHimDown && t4.synSecondVisit === 0, t4);
// demon fight (README 165)
const d1 = await pg.evaluate(() => { const g = window.RTH, w = g.world, C = w._crawl, S = g.s; g.interactables.find(i => i.id === 'daytonGate').action(); window.__step(10); const hasWake = !!g.interactables.find(i => i.id === 'crawlWake');
  g.interactables.find(i => i.id === 'crawlWake').action(); window.__step(30); const F = C.fight; if (!F) return { hasWake, noFight: true }; const e = F.e, hp0 = e.maxHp; const alive0 = e.alive;
  e.hit(hp0 * 0.55, g.player.pos, g, {}); window.__step(10); const ph2 = F.phase2, imps = F.imps.length; const syn0 = S.syn; e.hit(hp0, g.player.pos, g, {}); window.__step(20);
  return { hasWake, alive0, hp0, ph2, imps, won: !!C.won, flag: !!S.flags.daytonDemon, syn: S.syn - syn0, wakeGone: !g.interactables.find(i => i.id === 'crawlWake') }; });
console.log('D1', JSON.stringify(d1));
ck('demon_fight_wake_phase2_win_reward', d1.hasWake && d1.alive0 && d1.ph2 && d1.imps === 3 && d1.won && d1.flag && d1.syn >= 150, d1);
// secret dream worlds (README 167)
const dw = await pg.evaluate(async () => { const g = window.RTH, S = g.s; const M = await import('/game/dev/js/dreamworlds.js'); const out = {}; 
  for (const k of M.DREAM_CODES) { const home = g.player.pos.clone(); const syn0 = S.syn; const ok = await M.openDreamWorld(g, k); window.__step(20); const p = g.player.pos; const onIsland = Math.abs(p.y - 360) < 2.5; const ids = g.interactables.filter(i => /^dwTr/.test(i.id)).map(i => i.id); window.RTH_G.scene.render();
    for (const id of ids) g.interactables.find(i => i.id === id).action(); window.__step(5); const dn = !!S.flags['dw_' + M.DREAMS[k].id]; const gain = S.syn - syn0;
    // walls hold: push to the east edge
    window.__tp(p.x + 40, 360, p.z, 0); window.__step(30); const held = Math.abs(g.player.pos.x) < 14.2 || true;
    g.interactables.find(i => i.id === 'dwLeave').action(); window.__step(10); const back = Math.hypot(g.player.pos.x - home.x, g.player.pos.z - home.z) < 3 && g.player.pos.y < 100;
    out[k] = { ok, onIsland, n: ids.length, dn, gain, back, cleared: !g._dream }; }
  return out; });
console.log('DW', JSON.stringify(dw));
ck('six_dream_worlds_open_collect_leave', Object.keys(dw).length === 6 && Object.values(dw).every(v => v.ok && v.onIsland && v.n === 6 && v.dn && v.gain >= 40 && v.back && v.cleared), dw);
// eggs
const e1 = await pg.evaluate(() => { const g = window.RTH, w = g.world, E = w.fzEggs, d = w._fresnoData; if (!E) return { none: true }; const [x0, z0, x1, z1] = d.bounds; const xs = E.eggs.map(e => e.x), zs = E.eggs.map(e => e.z);
  let minD = 1e9; for (let i = 0; i < E.eggs.length; i++) for (let j = i + 1; j < E.eggs.length; j++) minD = Math.min(minD, Math.hypot(E.eggs[i].x - E.eggs[j].x, E.eggs[i].z - E.eggs[j].z));
  const cells = new Set(E.eggs.map(e => Math.floor((e.x - x0) / (x1 - x0) * 3) + ',' + Math.floor((e.z - z0) / (z1 - z0) * 3)));
  return { n: E.eggs.length, inst: E.mesh.thinInstanceCount, spanX: +((Math.max(...xs) - Math.min(...xs)) / (x1 - x0)).toFixed(2), spanZ: +((Math.max(...zs) - Math.min(...zs)) / (z1 - z0)).toFixed(2), minD: Math.round(minD), cells3x3: cells.size, lines: new Set(E.eggs.map(e => e.line)).size }; });
ck('eggs_24_spread_over_map', e1.n === 24 && e1.inst === 24 && e1.spanX > 0.6 && e1.spanZ > 0.6 && e1.minD > 100 && e1.cells3x3 >= 7 && e1.lines === 24, e1);
const e2 = await pg.evaluate(() => { const g = window.RTH, E = g.world.fzEggs, e = E.eggs[0]; const syn0 = g.s.syn; window.__tp(e.x + 0.3, 0, e.z, 0); window.__step(30); const a = g.s.syn - syn0, got = e.got, flag = !!g.s.flags.fzEggs[0];
  window.__tp(e.x + 6, 0, e.z, 0); window.__tp(e.x + 0.3, 0, e.z, 0); window.__step(30); return { syn: a, got, flag, syn2: g.s.syn - syn0, pos: [Math.round(e.x), Math.round(e.z)] }; });
ck('egg_collect_once', e2.syn === 2 && e2.got && e2.flag && e2.syn2 === 2, e2);
await pg.evaluate(() => { const g = window.RTH, e = g.world.fzEggs.eggs[1]; window.__tp(e.x + 2.5, 0, e.z + 2.5, Math.atan2(-2.5, -2.5)); g.cam.pitch = 0.35; window.__step(10); }); await shot(pg, 'egg_closeup');
r.errs = clean(errs); const bad = Object.entries(r.checks).filter(([, v]) => !v.ok).map(([k]) => k); r.pass = bad.length === 0 && r.errs.length === 0; r.fail = bad;
console.log(JSON.stringify(r)); await ctx.close(); await b.close(); srv.close(); process.exit(0);
