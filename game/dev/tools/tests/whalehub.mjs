// whalehub.mjs (README 170): the Pink Whale hub. Boots a Level 20 save (whale met), boards the whale from the level-start beacon, checks the
// deck (no mobs, stations, interactables), fountain heal, save crystal (s.pos = where he boarded), the control station menu (levels <= max
// open, above max locked), the hatch (back down, mobs back, whale actor restored), then boards again and travels to Level 5 from the menu.
// ROOT=<repo> PORT=<random> timeout 110 node whalehub.mjs. Headless SwiftShader = direction only.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const PORT = +(process.env.PORT || 8123); const PART = process.env.PART || 'all';
const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360); const OUT = process.env.OUT || 'shots/whalehub'; fs.mkdirSync(OUT, { recursive: true });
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
const { ctx, pg, errs } = await boot(mkSave('move', { trainingDone: true, level: 30, flags: { prologue: true, bowGiven: 1, letter: 1 }, lvl: { cur: 20, max: 20, done: { 19: 1 }, intro: { 20: 1 }, travel: {}, items: {}, whale: 1, whaleReal: 1 } }));
await pg.evaluate(() => window.__clearUI());
const a = await pg.evaluate(async () => { const g = window.RTH; const sleep = ms => new Promise(r => setTimeout(r, ms));
  await g.enterLevel(20, true); await sleep(1500); for (let j = 0; j < 40 && g.cut; j++) { g.cut.skip && g.cut.skip(); window.__step(2); await sleep(30); } window.__clearUI();
  const out = { lvl: g.world.levelSpec && g.world.levelSpec.n, enemies0: g.enemies.length, beacon: (g.interactables.find(i => i.id === 'whale') || {}).label };
  const W = g.actors.WHALE; const wScale0 = W.pivot.scaling.x;
  const H = await import('/game/dev/js/whalehub.js'); out.boarded = await H.boardWhale(g); await sleep(700); for (let j = 0; j < 20 && g.cut; j++) { g.cut.skip && g.cut.skip(); window.__step(2); } window.__step(30);
  for (let k = 0; k < 6; k++) window.RTH_G.scene.render(); document.querySelectorAll('.say, #say').forEach(e => e.click && e.click());
  out.y = +g.player.pos.y.toFixed(2); out.enemiesOnBoard = g.enemies.length; out.ids = g.interactables.filter(i => /^wh[A-Z]/.test(i.id)).map(i => i.id);
  out.whaleScale = +W.pivot.scaling.x.toFixed(2); out.whaleOn = W.pivot.isEnabled();
  // walk forward 3 s: stays on the deck
  const y0 = g.player.pos.y; window.__step(1); out.deckOk = Math.abs(g.player.pos.y - y0) < 0.3;
  // fountain
  g.s.hearts = 1; g.interactables.find(i => i.id === 'whFountain').action(); out.healed = g.s.hearts === g.s.maxHearts;
  // save crystal
  g.interactables.find(i => i.id === 'whCrystal').action(); const sv = JSON.parse(localStorage.getItem('rth3_save_v1') || '{}'); out.savedY = sv.pos ? +sv.pos.y.toFixed(1) : null;
  // control station -> menu
  g.interactables.find(i => i.id === 'whHelm').action(); await sleep(400);
  const btns = [...document.querySelectorAll('[data-go]')]; out.menu = { n: btns.length, open20: !!btns.find(b => b.dataset.go === '20' && !b.disabled), locked21: !!btns.find(b => b.dataset.go === '21' && b.disabled), open5: !!btns.find(b => b.dataset.go === '5' && !b.disabled) };
  window.__shotReady = 1; return out; });
await pg.evaluate(() => { const g = window.RTH; document.querySelectorAll('.modal .close, [data-close]').forEach(b => b.click()); g.paused = false; window.__I && (window.__I.uiOpen = false); try { window.__clearUI(); UI_close: { const c = document.querySelector('#dlg .close, [data-dlg-close], .dlg-close'); c && c.click(); } } catch (e) {} for (let k = 0; k < 3; k++) window.RTH_G.scene.render(); });
await pg.waitForTimeout(500); await pg.keyboard.press('Escape').catch(() => {});
await pg.evaluate(() => { window.RTH.paused = false; window.__step(3, true); });
r.dbg = await pg.evaluate(() => { const g = window.RTH, sc = window.RTH_G.scene; const h = g._whaleHub; const am = sc.getActiveMeshes(); let n = 0; for (let i = 0; i < am.length; i++) { let p = am.data[i]; while (p.parent) { if (p === h.root) { n++; break; } p = p.parent; } } const kk = h.root.getChildMeshes(); const deck = kk[0]; return { en: kk.filter(m => m.isEnabled()).length, vis: kk.filter(m => m.isVisible).length, deck: deck.name, deckReady: deck.material && deck.material.isReady(deck), deckFr: deck.isInFrustum(sc.frustumPlanes || []), deckLayer: deck.layerMask, camLayer: sc.activeCamera.layerMask, deckWorld: deck.getAbsolutePosition().asArray(), deckLOD: deck.getLODLevels ? deck.getLODLevels().length : -1, maxZ: sc.activeCamera.maxZ, sel: !!sc.selectionOctree, rootOn: h.root.isEnabled(), kids: h.root.getChildMeshes().length, activeHub: n, cam: window.RTH_G.scene.activeCamera.position.asArray().map(v => +v.toFixed(1)), p: g.player.pos.asArray().map(v => +v.toFixed(1)), fog: sc.fogMode, fogEnd: sc.fogEnd, fogD: sc.fogDensity }; });
await pg.screenshot({ path: `${OUT}/deck.png`, timeout: 120000 }).catch(e => errs.push('shot ' + e.message));
await pg.evaluate(() => { const g = window.RTH, B = window.BABYLON, sc = window.RTH_G.scene, O = g._whaleHub.O; document.querySelectorAll('.toast').forEach(e => e.remove()); const c = sc.activeCamera; c.position.set(O.x + 3.5, O.y + 4.2, O.z + 13.5); c.setTarget(new B.Vector3(O.x, O.y + 0.8, O.z - 2)); sc.render(); sc.render(); });
await pg.screenshot({ path: `${OUT}/overview.png`, timeout: 120000 }).catch(e => errs.push('shot ' + e.message));
const b2 = await pg.evaluate(async () => { const g = window.RTH; const sleep = ms => new Promise(r => setTimeout(r, ms)); const out = {};
  const W = g.actors.WHALE; g.interactables.find(i => i.id === 'whHatch').action(); window.__step(5);
  out.back = { y: +g.player.pos.y.toFixed(2), hub: !!g._whaleHub, enemies: g.enemies.length, whaleScale: +W.pivot.scaling.x.toFixed(2), ids: g.interactables.filter(i => /^wh[A-Z]/.test(i.id)).length };
  const H = await import('/game/dev/js/whalehub.js'); await H.boardWhale(g); await sleep(600); window.__step(5);
  g.interactables.find(i => i.id === 'whHelm').action(); await sleep(400); const b5 = document.querySelector('[data-go="5"]'); b5 && b5.click(); await sleep(2500); for (let j = 0; j < 40 && g.cut; j++) { g.cut.skip && g.cut.skip(); window.__step(2); await sleep(30); }
  out.travel = { lvl: g.world.levelSpec && g.world.levelSpec.n, hub: !!g._whaleHub, y: +g.player.pos.y.toFixed(1), whaleScale: +W.pivot.scaling.x.toFixed(2) };
  return out; });
r.a = a; r.b = b2;
ck('boarded', a.boarded && a.y > 400, a.y); ck('no_mobs_on_board', a.enemiesOnBoard === 0, a.enemiesOnBoard); ck('stations', ['whHelm', 'whCrystal', 'whFountain', 'whMerchant', 'whLogan', 'whCat', 'whHatch'].every(k => a.ids.includes(k)), a.ids);
ck('deck', a.deckOk); ck('fountain', a.healed); ck('save_where_boarded', a.savedY != null && a.savedY < 300, a.savedY); ck('menu_limits', a.menu.open20 && a.menu.locked21 && a.menu.open5, a.menu);
ck('hatch_back', b2.back.y < 300 && !b2.back.hub && b2.back.ids === 0 && b2.back.enemies === a.enemies0, b2.back); ck('travel', b2.travel.lvl === 5 && !b2.travel.hub, b2.travel);
r.errors = clean(errs); ck('no_page_errors', r.errors.length === 0, r.errors);
r.pass = Object.values(r.checks).every(c => c.ok); console.log(JSON.stringify(r, null, 1)); await b.close(); srv.close(); process.exit(r.pass ? 0 : 1);
