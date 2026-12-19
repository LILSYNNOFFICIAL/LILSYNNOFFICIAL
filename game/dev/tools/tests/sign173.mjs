// sign173.mjs (2026-12-18, README 173): CHRISTMAS TREE LANE sign reads right from both sides (two one-sided planes back to back). ROOT=<repo> PORT=<random> node sign173.mjs
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const PORT = +(process.env.PORT || 8123); const PART = process.env.PART || 'all';
const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360); const OUT = process.env.OUT || 'shots/sign173'; fs.mkdirSync(OUT, { recursive: true });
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
r.lv = await pg.evaluate(() => ({ n: window.RTH.world.levelSpec && window.RTH.world.levelSpec.n, lane: window.RTH_G.scene.meshes.filter(m => /lane/i.test(m.name)).map(m => m.name) }));
const sg = await pg.evaluate(() => { const sc = window.RTH_G.scene; const m = sc.getMeshByName('laneSign_merged') || sc.getMeshByName('laneSign'); if (!m) return { none: true };
  const n = m.getVerticesData('normal'), zs = []; for (let i = 2; i < n.length; i += 3) zs.push(Math.sign(Math.round(n[i] * 10))); return { verts: m.getTotalVertices(), cull: m.material.backFaceCulling, plus: zs.filter(z => z > 0).length, minus: zs.filter(z => z < 0).length, name: m.name }; });
ck('sign_two_faces', !sg.none && sg.verts === 8 && sg.cull && sg.plus === 4 && sg.minus === 4, sg);
if (sg.none) { console.log(JSON.stringify(r)); process.exit(0); }
const sp = await pg.evaluate(() => { const d = window.RTH.world._fresnoData; const s = window.RTH_G.scene.getMeshByName('laneSign_merged'); const p = s.getAbsolutePosition(); window.__tp(p.x + 1, 0, p.z - 14, 0); window.RTH_G.scene.render(); return [p.x, p.z]; });
await shot(pg, 'from_south'); await pg.evaluate(([x, z]) => { window.__tp(x + 1, 0, z + 14, Math.PI); window.RTH_G.scene.render(); }, sp); await shot(pg, 'from_north');
r.errs = clean(errs); r.pass = Object.values(r.checks).every(c => c.ok) && !r.errs.length; console.log(JSON.stringify(r)); await b.close(); srv.close(); process.exit(0);
