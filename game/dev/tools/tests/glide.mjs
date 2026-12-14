// glide.mjs (2026-12-13, Hark): Skybound gliding + air currents (README owner log 151, js/skybound.js) + the Sunken fall-rescue fix.
// Proves on a Skybound level (default 84): w.glide built (air currents beside the paths, 2 floating islands); hold Jump in the air ->
// canopy opens and he sinks at ~GLIDE.sink m/s (vs a free fall); gliding forward covers more ground than falling; an air current
// lifts him; he can land on a floating island and the Sky Feather gives SYN once; no gliding on a non-Skybound level (Sunken 176),
// and in deep Sunken water below y -6 the fall rescue no longer teleports him out. Prints perf at spawn.
// usage: ROOT=<repo> PORT=<random> [OUT=dir] [LV=84] node glide.mjs   (headless Chromium + SwiftShader: NOT owner hardware)
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const PORT = +(process.env.PORT || 8123); const PART = process.env.PART || 'all';
const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360); const OUT = process.env.OUT || 'shots/glide'; fs.mkdirSync(OUT, { recursive: true });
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
const lvSave = n => mkSave('move', { area: 'level', level: 99, flags: { prologue: true, skipTraining: 1, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, trainingDone: true, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { ['r' + Math.ceil(n / 41)]: 1, r1: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } });
const keyHold = async (pg, key, steps) => { await pg.keyboard.down(key); await pg.waitForTimeout(60); await pg.evaluate(n => window.__step(n), steps); await pg.keyboard.up(key); await pg.waitForTimeout(30); };
const SKY = +(process.env.LV || 84);
// air setup: put him at (x,z) h m above ground, in the air, after a double jump (so holding Jump cannot jump again)
const AIR = `window.__air = (x, z, h) => { window.__clearUI(); const md = document.getElementById('modal'); window.__modal = md && !md.classList.contains('hidden') ? (document.getElementById('panel') || md).innerText.slice(0, 120) : ''; if (window.__modal) { md.classList.add('hidden'); try { window.RTH.resume && window.RTH.resume(); } catch (e) {} } if (window.RTH.state !== 'play') window.__state = window.RTH.state; const g = window.RTH, p = g.player, w = g.world; p.frozen = false; p.pos.x = x; p.pos.z = z; p.pos.y = w.groundAt(x, z) + h; p.vy = 0; p.vel.x = 0; p.vel.z = 0; p.onGround = false; p.jumps = 2; p.coyote = 0; p.climbing = false; };
  window.__far = () => { const w = window.RTH.world, gl = w.glide, P = w.layout; for (const poly of P.paths) for (let k = 0; k < poly.length - 1; k++) for (let t = 0.1; t < 1; t += 0.2) { const x = poly[k][0] + (poly[k + 1][0] - poly[k][0]) * t, z = poly[k][1] + (poly[k + 1][1] - poly[k][1]) * t;   /* on the path, clear of currents / islands / props, flat for 30 m ahead (+z) */
      if (gl.cols.some(c => Math.hypot(c.x - x, c.z - z) < 14) || gl.islands.some(i => Math.hypot(i.x - x, i.z - z) < 14) || Math.hypot(x - P.exit.x, z - P.exit.z) < 12) continue; if (w.circles.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 3)) continue; const h = w.groundAt(x, z); if (Math.abs(w.groundAt(x + 4, z) - h) < 1.5 && Math.abs(w.groundAt(x, z + 4) - h) < 1.5) return [x, z]; } return [P.rest.x, P.rest.z - 6]; };`;
{ const { ctx, pg, errs } = await boot(lvSave(SKY));
  await pg.waitForFunction((n) => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === n, SKY, { timeout: 200000 }).catch(() => {});
  await pg.evaluate(() => { window.__clearUI(); const b = document.getElementById('clsLater'); if (b) b.click(); window.__step(5); }); await pg.evaluate(AIR);
  r.perfSpawn = await pg.evaluate(() => window.__perf()); await shot(pg, 'L' + SKY + '_spawn');
  const info = await pg.evaluate(() => { const w = window.RTH.world, gl = w.glide; if (!gl) return { none: true, n: w.levelSpec && w.levelSpec.n };
    return { n: w.levelSpec.n, cols: gl.cols.length, islands: gl.islands.length, minDp: Math.min(...gl.cols.map(c => w._dp ? w._dp(c.x, c.z) : 99)).toFixed(1), isleDp: gl.islands.map(i => +(w._dp(i.x, i.z) - i.rad).toFixed(1)) }; });
  r.info = info; ck('skybound_built', !info.none && info.cols >= 4 && info.islands === 2, info); ck('islands_clear_of_path', !info.none && info.isleDp.every(d => d > 2), info.isleDp);
  // sink rate: free fall vs glide, 1 s each from 25 m up
  const fall = await pg.evaluate(() => { const [x, z] = window.__far(); window.__air(x, z, 25); const p = window.RTH.player, y0 = p.pos.y; window.__step(60); return { dy: +(p.pos.y - y0).toFixed(2), gliding: !!p.gliding, at: [x, z], diag: { st: window.RTH.state, cut: !!window.RTH.cut, dlg: !!(window.__dlg && window.__dlg()), frozen: !!p.frozen, modal: window.__modal, st0: window.__state, ground: +window.RTH.world.groundAt(x, z).toFixed(2), y: +p.pos.y.toFixed(2), onG: p.onGround, dlgTxt: (document.querySelector('.dlg, #dialog, .dialog') || {}).innerText } }; });
  await pg.keyboard.down(' '); await pg.waitForTimeout(60);
  const gl = await pg.evaluate(() => { const [x, z] = window.__far(); window.__air(x, z, 25); const p = window.RTH.player; window.__step(20); const y0 = p.pos.y; window.__step(60); return { dy: +(p.pos.y - y0).toFixed(2), gliding: !!p.gliding, canopy: !!(p._canopy && p._canopy.isEnabled()) }; });
  ck('glide_slow_sink_canopy', gl.gliding && gl.canopy && gl.dy < -1.6 && gl.dy > -2.8 && fall.dy < -4, { fall, gl });
  await pg.evaluate(() => { const g = window.RTH; g.cam.pitch = 0.15; window.__step(2); }); await shot(pg, 'L' + SKY + '_glide');
  // distance: hold forward too, from 12 m up, until he lands
  await pg.keyboard.down('w'); await pg.waitForTimeout(60);
  const dist = await pg.evaluate(() => { const [x, z] = window.__far(); window.__air(x, z, 12); const p = window.RTH.player; window.__step(2); const a = [p.pos.x, p.pos.z]; let t = 0; while (!p.onGround && t < 900) { window.__step(1); t++; } return { d: +Math.hypot(p.pos.x - a[0], p.pos.z - a[1]).toFixed(1), s: +(t / 60).toFixed(2), landed: p.onGround }; });
  await pg.keyboard.up(' '); await pg.waitForTimeout(60);
  const dist0 = await pg.evaluate(() => { const [x, z] = window.__far(); window.__air(x, z, 12); const p = window.RTH.player; window.__step(2); const a = [p.pos.x, p.pos.z]; let t = 0; while (!p.onGround && t < 900) { window.__step(1); t++; } return { d: +Math.hypot(p.pos.x - a[0], p.pos.z - a[1]).toFixed(1), s: +(t / 60).toFixed(2) }; });
  await pg.keyboard.up('w'); await pg.waitForTimeout(60);
  ck('glide_goes_further', dist.landed && dist.d > dist0.d * 2.5 && dist.d > 25, { glide: dist, fall: dist0 });
  // air current lifts him
  await pg.keyboard.down(' '); await pg.waitForTimeout(60);
  const lift = await pg.evaluate(() => { const g = window.RTH, p = g.player, c = g.world.glide.cols[0]; window.__air(c.x, c.z, 3); window.__step(10); const y0 = p.pos.y; window.__step(90); return { dy: +(p.pos.y - y0).toFixed(2), top: +(c.top - p.pos.y).toFixed(2), gliding: !!p.gliding }; });
  ck('air_current_lifts', lift.gliding && lift.dy > 4, lift);
  await pg.evaluate(() => { const g = window.RTH, c = g.world.glide.cols[0]; g.player.pos.x = c.x - 6; g.player.pos.y = c.y0 + 1; g.player.pos.z = c.z - 6; g.player.onGround = true; window.__step(1); }); 
  await pg.keyboard.up(' '); await pg.waitForTimeout(60);
  await pg.evaluate(() => { const g = window.RTH, c = g.world.glide.cols[0]; window.__tp(c.x - 2, 0, c.z - 12, 0); g.cam.pitch = 0.05; window.__step(5); }); await shot(pg, 'L' + SKY + '_current');
  // island landing + feather once
  const isl = await pg.evaluate(() => { const g = window.RTH, p = g.player, i = g.world.glide.islands[0]; const syn0 = g.s.syn; p.pos.x = i.x + 0.2; p.pos.z = i.z + 0.2; p.pos.y = i.top + 3; p.vy = 0; p.vel.x = p.vel.z = 0; p.onGround = false; p.jumps = 2;
    let t = 0; while (!p.onGround && t < 300) { window.__step(1); t++; } const land = { onGround: p.onGround, y: +p.pos.y.toFixed(2), top: +i.top.toFixed(2) }; window.__step(5);
    const syn = g.s.syn - syn0, flag = !!g.s.flags[i.key]; p.pos.y = i.top + 0.5; window.__step(10); return { land, syn, flag, syn2: g.s.syn - syn0, hidden: !i.mesh.isEnabled() }; });
  ck('lands_on_island', isl.land.onGround && Math.abs(isl.land.y - isl.land.top) < 0.3, isl.land);
  ck('sky_feather_once', isl.syn === 3 && isl.syn2 === 3 && isl.flag && isl.hidden, isl);
  r.errsSky = clean(errs); await ctx.close(); }
// ---------- not Skybound: Sunken 176 -> no glide; deep water below -6 is not a fall ----------
{ const { ctx, pg, errs } = await boot(lvSave(176));
  await pg.waitForFunction((n) => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === n, 176, { timeout: 200000 }).catch(() => {});
  await pg.evaluate(() => { window.__clearUI(); const b = document.getElementById('clsLater'); if (b) b.click(); window.__step(5); }); 
  await pg.keyboard.down(' '); await pg.waitForTimeout(60);
  await pg.evaluate(AIR); const no = await pg.evaluate(() => { const g = window.RTH, p = g.player, P = g.world.layout; const x = P.rest.x + 3, z = P.rest.z - 8; window.__air(x, z, 25); window.__step(20); const y0 = p.pos.y; let gl = false; for (let i = 0; i < 60; i++) { window.__step(1); gl = gl || !!p.gliding; } return { glide: !!g.world.glide, gl, dy: +(p.pos.y - y0).toFixed(2) }; });
  await pg.keyboard.up(' '); await pg.waitForTimeout(60);
  ck('no_glide_outside_skybound', !no.glide && !no.gl && no.dy < -4, no);
  const deep = await pg.evaluate(() => { const g = window.RTH, w = g.world, p = g.player; let best = null;
    for (const o of (w.lagoons || [])) { const z = o.zone; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { const x = z.x0 + (z.x1 - z.x0) * i / 8, zz = z.z0 + (z.z1 - z.z0) * j / 8, f = w.groundAt(x, zz); if (!best || f < best.f) best = { x, z: zz, f }; } }
    if (!best) return { none: true }; p.pos.x = best.x; p.pos.z = best.z; p.pos.y = best.f + 0.05; p.vy = 0; window.__step(3); const d = Math.hypot(p.pos.x - best.x, p.pos.z - best.z); return { floor: +best.f.toFixed(2), y: +p.pos.y.toFixed(2), moved: +d.toFixed(2), swim: !!w.swimAt && !!w.swimAt(best.x, best.z) }; });
  let deep2 = null; if (deep.none || deep.floor >= -6) { await pg.evaluate(() => window.RTH.enterLevel(170, false)); await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === 170 && window.RTH.state === 'play', null, { timeout: 200000 }).catch(() => {});
    await pg.waitForTimeout(1500); deep2 = await pg.evaluate(() => { window.__clearUI(); const b = document.getElementById('clsLater'); if (b) b.click(); window.__step(5); const g = window.RTH, w = g.world, p = g.player; let best = null;
      for (let x = -60; x <= 60; x += 3) for (let z = -20; z <= 170; z += 3) { if (!w.swimAt || !w.swimAt(x, z)) continue; const f = w.groundAt(x, z); if (!best || f < best.f) best = { x, z, f }; }
      if (!best) return { none: true, n: w.levelSpec.n }; const h0 = g.s.hearts; p.pos.x = best.x; p.pos.z = best.z; p.pos.y = best.f + 0.05; p.vy = 0; p.vel.x = p.vel.z = 0; window.__step(3); return { n: w.levelSpec.n, floor: +best.f.toFixed(2), y: +p.pos.y.toFixed(2), moved: +Math.hypot(p.pos.x - best.x, p.pos.z - best.z).toFixed(2), hurt: h0 - g.s.hearts }; }); }
  r.deep = deep; r.deep2 = deep2; ck('deep_water_no_fall_rescue', (deep.none || deep.floor >= -6 || deep.moved < 1) && (!deep2 || deep2.none || deep2.floor >= -6 || (deep2.moved < 1 && !deep2.hurt)), { deep, deep2 });
  r.errsSunk = clean(errs); await ctx.close(); }
const bad = Object.entries(r.checks).filter(([, v]) => !v.ok).map(([k]) => k); r.pass = bad.length === 0 && !r.errsSky.length && !r.errsSunk.length; r.fail = bad;
console.log(JSON.stringify(r)); await b.close(); srv.close(); process.exit(0);
