// ROAD TO HER graphics pass 2 harness (Hark, 2026-12-14): ONE boot per level x preset, fixed camera pose, screenshots at several
// viewports (resized in the same touch-capable page; the 1440x900 view switches the HUD to keyboard/mouse) + one perf sample.
// usage: ROOT=<repo> PORT=<n> LV=meadow|<n> PRESET=LOW|HIGH TAG=before|after OUT=dir [VIEWS=800x360,390x844,1440x900] node pass2.mjs
// Headless Chromium + SwiftShader: NOT owner hardware, direction only. Fits one ~2 min run per level x preset.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const PORT = +(process.env.PORT || 8150); const PRESET = process.env.PRESET || 'LOW'; const LV = process.env.LV || 'meadow';
const TAG = process.env.TAG || 'run'; const OUT = process.env.OUT || 'shots/pass2'; fs.mkdirSync(OUT, { recursive: true });
const VIEWS = (process.env.VIEWS || '800x360,390x844,1440x900').split(',').map(v => v.split('x').map(Number));
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.env': 'application/octet-stream' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const HASH = '46da4234ee1b89af742b2654137ade8237addc2b1a9a97f373f3a409ceab200c';
const baseSave = { v: 1, area: 'meadow', lesson: 0, lessonId: 'move', lessonV: 3, trainingDone: false, cheated: false, hearts: 5, maxHearts: 5, mana: 0, maxMana: 100, syn: 0, brokenBank: 0, brokenTotal: 0, collected: {}, xp: 0, level: 1, potions: 0, weapons: { mic: 1 }, weapon: 'mic', hoodie: 1, cards: ['strike', 'shockwave', 'potion'], hotbar: ['strike', 'shockwave', 'potion', null, null, null, null, null], flags: { prologue: true }, memories: [], chestsOpened: {}, pos: null, checkpoint: null, realm1: { cleared: false, level: 1, intro: 1, level2Intro: false, level2Cleared: false } };
const levelSave = n => Object.assign({}, baseSave, { area: 'level', trainingDone: true, level: 1, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { ['r' + Math.ceil(n / 41)]: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } });
const quiet = e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|ERR_ABORTED/i.test(e);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const [vw0, vh0] = (process.env.BOOTVIEW || '480x270').split('x').map(Number);   // boot small (SwiftShader HIGH at 1440x900 cannot even load inside 2 min), resize per shot
const ctx = await b.newContext({ viewport: { width: vw0, height: vh0 }, hasTouch: true, deviceScaleFactor: 1 }); const pg = await ctx.newPage();
const errs = []; pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 240)); });
await pg.route(/supabase\.co|vendor\/supabase|jsdelivr|unpkg|googleapis|drive\.google|\.mp3|\.m4a/, r => r.abort());
await pg.addInitScript(([hash, preset, save]) => { if (!sessionStorage.getItem('_init')) { sessionStorage.setItem('_init', '1'); localStorage.setItem('rth_access', hash); localStorage.setItem('rth3_settings_v1', JSON.stringify({ quality: preset, rotateHintOff: 1 })); localStorage.setItem('rth3_save_v1', JSON.stringify(save)); sessionStorage.setItem('rth_autostart', 'continue'); } }, [HASH, PRESET, LV === 'meadow' ? baseSave : levelSave(+LV)]);
const res = { lv: LV, preset: PRESET, tag: TAG }; const T0 = Date.now(); const tl = m => console.error('[t+' + ((Date.now() - T0) / 1000).toFixed(0) + 's] ' + m);
try {
  await pg.goto(`http://localhost:${PORT}/game/dev/index.html`, { timeout: 120000 });
  try { await pg.waitForSelector('[data-offline]', { timeout: 40000 }); await pg.click('[data-offline]'); } catch (e) { errs.push('no offline button'); }
  await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.world && window.RTH.player, null, { timeout: 150000 });
  tl('play'); if (LV !== 'meadow') await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 60000 }).catch(() => errs.push('no level'));
  // stop Babylon's loop right away (SwiftShader HIGH frames are seconds each) and step the game by hand: no render while clearing / posing
  await pg.evaluate(async (lv) => { const g = window.RTH, G = window.RTH_G, B = BABYLON; G.engine.stopRenderLoop(); G.lockScale = true; document.querySelectorAll('#authGate,#swNotice').forEach(e => e.remove());
    const step = n => { for (let i = 0; i < n; i++) { try { g.update(1 / 60); } catch (e) {} G.time = (G.time || 0) + 1 / 60; } };
    let k = 0; while (k++ < 40 && g.cut) { g.cut.skip && g.cut.skip(); step(3); }
    try { const UI = (await import(document.baseURI + 'js/ui.js')).UI; for (let i = 0; i < 30 && UI.dialogVisible && UI.dialogVisible(); i++) { UI.dlgSkip ? UI.dlgSkip() : UI.dlgNext(); step(2); } } catch (e) {}
    const w = g.world; if (lv !== 'meadow') { const x = 0, z = 4; g.player.teleport(new B.Vector3(x, w.groundAt(x, z), z), 0); g.cam.yaw = 0; }
    g.cam.pitch = 0.2; g.cam.zoom = 8; g.cam.dist = 8; g.cam.curDist = 8; step(40); if (lv !== 'meadow') g.cam.yaw = 0; g.cam.pitch = 0.2; step(1); }, LV);
  tl('posed');
  // frames are grabbed from the canvas right after a manual render (render loop stopped, governor reset to the preset's full
  // render scale / effects): a page screenshot of HIGH at 1440x900 does not finish inside 2 min under SwiftShader. 3D frame only, no HUD.
  await pg.evaluate(async (lp) => { const G = window.RTH_G; if (lp) G.lowPlus = true; const gfx = await import(document.baseURI + 'js/gfx.js'); const gp = await import(document.baseURI + 'js/graphics-pipeline.js');
    gfx.applyQuality(G.scene); try { gp.ssaoShed(false); } catch (e) {} }, !!process.env.LOWPLUS);
  for (const [vw, vh] of VIEWS) {
    await pg.setViewportSize({ width: vw, height: vh }); await pg.waitForTimeout(250);
    const url = await pg.evaluate(() => { const G = window.RTH_G, sc = G.scene, g = window.RTH; G.engine.resize(); for (let i = 0; i < 3; i++) { if (g.update) try { g.update(1 / 60); } catch (e) {} sc.render(); } return G.engine.getRenderingCanvas().toDataURL('image/png'); });
    tl('shot ' + vw); fs.writeFileSync(`${OUT}/${TAG}_${LV}_${PRESET}_${vw}x${vh}.png`, Buffer.from(url.split(',')[1], 'base64'));
  }
  if (process.env.PERF !== '0') res.perf = await pg.evaluate(async () => { const g = window.RTH, G = window.RTH_G, sc = G.scene; const si = new BABYLON.SceneInstrumentation(sc); let n = 0, dc = 0; for (let i = 0; i < 2; i++) sc.render(); const t0 = performance.now(); for (; n < 6; n++) { sc.render(); dc += si.drawCallsCounter.current; } G.engine._gl.finish(); const ms = (performance.now() - t0) / n; si.dispose(); const ps = window.RTH_perfStats();
    const seen = new Set(); let tu = 0; for (const t of sc.textures) { if (t.isRenderTarget || !t.getSize) continue; const it = t.getInternalTexture && t.getInternalTexture(); if (it) { if (seen.has(it)) continue; seen.add(it); } const z = t.getSize(); if (z && z.width) tu += z.width * z.height * 4 * (t.noMipmap ? 1 : 1.33) * (t.isCube ? 6 : 1); }
    return { name: g.world.levelSpec ? g.world.levelSpec.name : 'meadow', renderMs: +ms.toFixed(1), fpsEq: +(1000 / ms).toFixed(1), draws: Math.round(dc / n), tris: ps.tris, active: ps.meshes, meshes: sc.meshes.length, mats: sc.materials.length, texMB: +ps.texMB.toFixed(1), texUniqueMB: +(tu / 1048576).toFixed(1), preset: G.preset, glow: !!G.glow, glowLow: !!(G.glow && G.glow._rthLow), lowPlus: !!G.lowPlus, ssao: !!G.ssao, wx: g.dn ? g.dn.wx : null, ps: sc.particleSystems.length }; });
} catch (e) { res.error = String(e).slice(0, 300); }
res.errors = errs.filter(quiet).slice(0, 8);
fs.writeFileSync(`${OUT}/${TAG}_${LV}_${PRESET}.json`, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
await b.close(); srv.close(); process.exit(0);
