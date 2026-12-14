// swim.mjs (2026-12-13, Hark): Sunken World real swimming + art pass (README owner log 147, js/sunken.js).
// Proves: a Sunken World 'realm' level (default 176) builds its lagoons off the paths; he wades in from the beach and swims (lesson 12 system);
// dive -> underwater + swim camera under + teal fog + air drains; rise -> air refills; the current drifts him; touching the pearl gives
// SYN once and saves the flag; he walks back out up the beach; the meadow pool (lesson 12) still swims, dives and puts the dry fog back
// (shared swimLook). LEVELS2=170,172,185,205: the 'lake' / 'water' levels are one open swim zone (swim where deep, walk the
// causeway / path), guardian / boss (guardian / boss) build lagoons clear of the arena. Prints perf at spawn and at the lagoon.
// usage: ROOT=<repo> PORT=8123 [OUT=dir] [LV=170] node swim.mjs   (headless Chromium + SwiftShader: NOT owner hardware)
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const PORT = +(process.env.PORT || 8123); const PART = process.env.PART || 'all';
const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360); const OUT = process.env.OUT || 'shots/swim'; fs.mkdirSync(OUT, { recursive: true });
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
const LV = +(process.env.LV || 176);
const lvSave = n => mkSave('move', { area: 'level', level: 99, flags: { prologue: true, skipTraining: 1, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, trainingDone: true, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { ['r' + Math.ceil(n / 41)]: 1, r1: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } });
const keyHold = async (pg, key, steps) => { await pg.keyboard.down(key); await pg.waitForTimeout(60); await pg.evaluate(n => window.__step(n), steps); await pg.keyboard.up(key); await pg.waitForTimeout(30); };
// ---------- Sunken level ----------
{ const { ctx, pg, errs } = await boot(lvSave(LV)); pg.on('console', m => { if (/sunken|lagoon/i.test(m.text())) console.log('PAGE', m.text().slice(0, 300)); });
  await pg.waitForFunction((n) => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === n, LV, { timeout: 200000 }).catch(() => {});
  await pg.evaluate(() => { window.__clearUI(); const b = document.getElementById('clsLater'); if (b) b.click(); window.__step(5); });
  r.perfSpawn = await pg.evaluate(() => window.__perf()); await shot(pg, 'L' + LV + '_spawn');
  const info = await pg.evaluate(() => { const w = window.RTH.world, P = w.layout; const L = w.lagoons || [];
    return { n: w.levelSpec && w.levelSpec.n, biome: w.levelSpec && w.levelSpec.biome, area: window.RTH.s.area, count: L.length, zones: L.map(o => { const z = o.zone; let minDp = 1e9; for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) minDp = Math.min(minDp, w._dp(z.x0 + (z.x1 - z.x0) * i / 6, z.z0 + (z.z1 - z.z0) * j / 6));
      return { x0: +z.x0.toFixed(1), x1: +z.x1.toFixed(1), z0: +z.z0.toFixed(1), z1: +z.z1.toFixed(1), surface: +z.surface.toFixed(2), deep: +(z.surface - z.floorAt(z.cx, z.cz)).toFixed(2), minDp: +minDp.toFixed(1), cur: z.cur }; }) }; });
  r.info = info; console.log('INFO', JSON.stringify(info)); if (!info.count) { const dbg = await pg.evaluate(async () => { const S = await import('/game/dev/js/sunken.js'); const w = window.RTH.world, P = w.layout, L = w.levelSpec;
    const out = []; for (const side of [-1, 1]) for (let cz = 30; cz <= 150; cz += 20) for (let ax = 14; ax <= 50; ax += 6) { const x = side * ax; out.push([x, cz, +w._dp(x, cz).toFixed(1)]); }
    const lag = S.planLagoons(L, P, w.heightFn, w._dp); return { lag: lag.length, kind: L.kind, lanes: P.lanes.map(l => l[2]), rest: [P.rest.x, P.rest.z], pocket: [P.pocket.x, P.pocket.z], sample: out.slice(0, 40) }; }); console.log('DBG', JSON.stringify(dbg)); console.log(JSON.stringify(r)); process.exit(1); } ck('lagoons_built', info.count >= 1 && info.zones.every(z => z.deep > 3.5), info.count); ck('lagoons_off_path', info.zones.every(z => z.minDp > 4), info.zones.map(z => z.minDp));
  const all = await pg.evaluate(async () => { const R = await import('/game/dev/js/realms.js'), S = await import('/game/dev/js/sunken.js'); const out = {};
    for (let n = 165; n <= 205; n++) { const L = R.levelSpec(n); if ((L.biome || 'realm') !== 'realm') continue; const P = R.makeLayout(L); const H0 = R.heightFor(L, P); out[n] = S.planLagoons(L, P, H0, (x, z) => Math.min(...P.paths.map(p => R.distPoly(x, z, p)))).length; } return out; });
  ck('every_realm_sunken_level_has_a_lagoon', Object.values(all).every(c => c >= 1), all);
  // wade in from the beach
  const wade = await pg.evaluate(() => { const g = window.RTH, z = g.world.lagoons[0].zone; window.__tp(z.cx, 0, z.z0 - 2.5, 0); return { y: +g.player.pos.y.toFixed(2), surface: +z.surface.toFixed(2) }; });
  await keyHold(pg, 'w', 200);
  const inW = await pg.evaluate(() => { const g = window.RTH, p = g.player, z = g.world.lagoons[0].zone; return { swimming: p.swimming, z: +p.pos.z.toFixed(2), z0: z.z0, y: +p.pos.y.toFixed(2), air: p.air }; });
  ck('wades_in_and_swims', inW.swimming && inW.z > inW.z0 + 2, { wade, inW });
  await shot(pg, 'L' + LV + '_swim_surface');
  r.perfLagoon = await pg.evaluate(() => window.__perf());
  // dive
  await keyHold(pg, 'c', 150);
  const dv = await pg.evaluate(() => { const g = window.RTH, p = g.player; window.RTH_G.scene.render(); return { under: p.underwater, camUnder: !!g.cam.underCam, fog: +window.RTH_G.scene.fogDensity.toFixed(3), air: +(p.air || 0).toFixed(2), y: +p.pos.y.toFixed(2), uwcam: document.body.classList.contains('uwcam') }; });
  ck('dive_underwater_cam_fog_air', dv.under && dv.camUnder && Math.abs(dv.fog - 0.11) < 0.005 && dv.air < 14, dv);
  await shot(pg, 'L' + LV + '_underwater');
  await keyHold(pg, ' ', 150); await pg.evaluate(() => window.__step(60));
  const up = await pg.evaluate(() => { const g = window.RTH, p = g.player; window.RTH_G.scene.render(); return { under: p.underwater, camUnder: !!g.cam.underCam, fog: +window.RTH_G.scene.fogDensity.toFixed(4), air: +(p.air || 0).toFixed(2), swimming: p.swimming }; });
  ck('rise_air_refills_fog_back', !up.under && !up.camUnder && up.fog < 0.05 && up.air > dv.air, up);
  // current: 3 s of no input at the surface
  const cur = await pg.evaluate(() => { const g = window.RTH, p = g.player, z = g.world.lagoons[0].zone; p.pos.x = z.cx; p.pos.z = z.cz; p.vel.x = 0; p.vel.z = 0; window.__step(30); const a = p.pos.z; window.__step(180); return { dz: +(p.pos.z - a).toFixed(2), want: +(z.cur[1] * 3).toFixed(2), swimming: p.swimming }; });
  ck('current_drifts_him', cur.swimming && Math.sign(cur.dz) === Math.sign(cur.want) && Math.abs(cur.dz - cur.want) < 0.7, cur);
  // pearl
  const pr = await pg.evaluate(() => { const g = window.RTH, o = g.world.lagoons[0]; const syn0 = g.s.syn; const pp = o.pearl.position; g.player.pos.x = pp.x; g.player.pos.z = pp.z + 0.4; g.player.pos.y = pp.y - 0.3; window.__step(3);
    const got = o.got, syn = g.s.syn - syn0, flag = !!g.s.flags[o.key]; g.player.pos.y = pp.y - 0.3; window.__step(3); return { got, syn, flag, syn2: g.s.syn - syn0, hidden: !o.pearl.isEnabled() }; });
  ck('pearl_once_syn_flag', pr.got && pr.syn === 3 && pr.flag && pr.syn2 === 3 && pr.hidden, pr);
  // walk out up the beach (turn round, hold W)
  await pg.evaluate(() => { const g = window.RTH, z = g.world.lagoons[0].zone; g.player.pos.x = z.cx; g.player.pos.z = z.z0 + 6; g.player.pos.y = z.surface - 1.25; g.player.a.yaw = Math.PI; g.cam.yaw = Math.PI; if (g.cam.recenter) g.cam.recenter(Math.PI); window.__step(10); });
  const yawFix = await pg.evaluate(() => window.RTH.cam.yaw);
  await keyHold(pg, 'w', 260);
  const out = await pg.evaluate(() => { const g = window.RTH, p = g.player, z = g.world.lagoons[0].zone; return { swimming: p.swimming, onGround: p.onGround, z: +p.pos.z.toFixed(2), z0: z.z0, y: +p.pos.y.toFixed(2), surface: +z.surface.toFixed(2) }; });
  ck('walks_out_up_the_beach', !out.swimming && out.onGround && out.y > out.surface - 0.6, { yawFix, out });
  // a look from the shore
  await pg.evaluate(() => { const g = window.RTH, z = g.world.lagoons[0].zone; window.__tp(z.cx, 0, z.z0 - 4, 0); g.cam.pitch = 0.3; window.__step(30); });
  await shot(pg, 'L' + LV + '_shore');
  // guardian / boss levels: lagoons stay clear of the arena
  for (const n of (process.env.LEVELS2 || '170,172,185,205').split(',').map(Number)) {
    await pg.evaluate(n => { window.RTH.enterLevel(n, false); }, n);
    await pg.waitForFunction((n) => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === n && window.RTH.state === 'play', n, { timeout: 200000 }).catch(() => {});
    await pg.waitForTimeout(1500); await pg.evaluate(() => { window.__clearUI(); const b = document.getElementById('clsLater'); if (b) b.click(); window.__step(5); });
    const a = await pg.evaluate(() => { const w = window.RTH.world, P = w.layout; return { n: w.levelSpec.n, kind: w.levelSpec.kind, count: (w.lagoons || []).length, arenaD: Math.min(...(w.lagoons || []).map(o => { const z = o.zone; const dx = Math.max(z.x0 - P.arena.x, 0, P.arena.x - z.x1), dz = Math.max(z.z0 - P.arena.z, 0, P.arena.z - z.z1); return +Math.hypot(dx, dz).toFixed(1); })) }; });
    if (a.count === 0 && a.kind === 'level') { const o = await pg.evaluate(() => { const g = window.RTH, w = g.world, P = w.layout, z = w.openWater; if (!z) return { none: true };
        let onPath = 0, wet = 0; for (const poly of P.paths) for (let k = 0; k < poly.length - 1; k++) for (let t = 0; t <= 1; t += 0.1) { const x = poly[k][0] + (poly[k + 1][0] - poly[k][0]) * t, zz = poly[k][1] + (poly[k + 1][1] - poly[k][1]) * t; onPath++; if (w.groundAt(x, zz) < z.surface - 0.85) wet++; }
        let deep = null; for (let x = -40; x <= 40 && !deep; x += 2) for (let zz = 20; zz <= 150 && !deep; zz += 3) if (w.groundAt(x, zz) < z.surface - 2.5 && w._dp(x, zz) > 6) deep = [x, zz];
        if (!deep) return { onPath, wet, deep: null };
        g.player.pos.x = deep[0]; g.player.pos.z = deep[1]; g.player.pos.y = z.surface - 1.25; g.player.vel.x = g.player.vel.z = 0; window.__step(90); const swim = g.player.swimming;
        return { onPath, wet, deep, swim, y: +g.player.pos.y.toFixed(2), surface: +z.surface.toFixed(2) }; });
      await keyHold(pg, 'c', 90); const o2 = await pg.evaluate(() => (window.RTH_G.scene.render(), { under: window.RTH.player.underwater, camUnder: !!window.RTH.cam.underCam, fog: +window.RTH_G.scene.fogDensity.toFixed(3) }));
      await shot(pg, 'L' + n + '_open_under');
      ck('L' + n + '_open_water_swim', o.swim && o2.under && o2.camUnder && Math.abs(o2.fog - 0.11) < 0.005, { o, o2 }); ck('L' + n + '_path_mostly_dry', o.wet / o.onPath < 0.1, { wet: o.wet, of: o.onPath });
      await pg.evaluate(() => { const P = window.RTH.world.layout; window.__tp(P.rest.x + 2, 0, P.rest.z - 6, 0); }); continue; }
    ck('L' + n + '_lagoons_clear_of_arena', a.n === n && a.count >= 1 && (a.kind === 'level' || a.arenaD > 20), a);
    if (n === 205) { r.perf205 = await pg.evaluate(() => window.__perf()); await shot(pg, 'L205_spawn'); }
  }
  r.errsLevel = clean(errs); await ctx.close(); }
// ---------- meadow pool (lesson 12) still works with the shared swimLook ----------
{ const { ctx, pg, errs } = await boot(mkSave('move', { flags: { prologue: true } }));
  await pg.evaluate(() => { window.__clearUI(); const b = document.getElementById('clsLater'); if (b) b.click(); window.__step(5); });
  const m = await pg.evaluate(() => { const g = window.RTH, w = g.world, P = w.poolInfo, sc = window.RTH_G.scene; window.__tp(-6, 0, 30, 0); sc.render(); const dry = +sc.fogDensity.toFixed(4);
    g.player.pos.x = P.x + 1; g.player.pos.z = P.z; g.player.pos.y = P.surface - 1.25; window.__step(60); const swim = g.player.swimming; return { dry, swim, P: { s: P.surface, f: P.floor } }; });
  await keyHold(pg, 'c', 120);
  const m2 = await pg.evaluate(() => { const g = window.RTH, sc = window.RTH_G.scene; sc.render(); return { under: g.player.underwater, camUnder: !!g.cam.underCam, fog: +sc.fogDensity.toFixed(3), y: +g.player.pos.y.toFixed(2) }; });
  await shot(pg, 'meadow_pool_under');
  const m3 = await pg.evaluate(() => { const g = window.RTH, sc = window.RTH_G.scene; window.__tp(-6, 0, 30, 0); window.__step(10); sc.render(); sc.render(); return { fog: +sc.fogDensity.toFixed(4), camUnder: !!g.cam.underCam }; });
  ck('meadow_pool_swim_dive_fog_back', m.swim && m2.under && m2.camUnder && Math.abs(m2.fog - 0.11) < 0.005 && !m3.camUnder && Math.abs(m3.fog - m.dry) < 0.003, { m, m2, m3 });
  r.errsMeadow = clean(errs); await ctx.close(); }
const bad = Object.entries(r.checks).filter(([, v]) => !v.ok).map(([k]) => k); r.pass = bad.length === 0 && !r.errsLevel.length && !r.errsMeadow.length; r.fail = bad;
console.log(JSON.stringify(r)); await b.close(); srv.close(); process.exit(0);
