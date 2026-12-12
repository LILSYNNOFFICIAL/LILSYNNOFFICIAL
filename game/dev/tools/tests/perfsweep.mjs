// ROAD TO HER verification harness (Hark, 2026-12-05). usage: ROOT=<repo root> node verify.mjs <label> [shots|sims|all]
// Phone-shaped viewport 800x360, LOW preset, headless Chromium + SwiftShader (NOT owner hardware: direction only).
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const LABEL = process.argv[2] || 'run'; const MODE = process.argv[3] || 'all';
const PORT = +(process.env.PORT || 8097); const PRESET = process.env.PRESET || 'LOW'; const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360);
const OUT = process.env.OUT || `shots/${LABEL}`; fs.mkdirSync(OUT, { recursive: true });
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const HASH = '46da4234ee1b89af742b2654137ade8237addc2b1a9a97f373f3a409ceab200c';
const mkSave = (lessonId, extra = {}) => Object.assign({ v: 1, area: 'meadow', lesson: 0, lessonId, lessonV: 3, trainingDone: false, cheated: false, hearts: 5, maxHearts: 5, mana: 0, maxMana: 100, syn: 0, brokenBank: 0, brokenTotal: 0, collected: {}, xp: 0, level: 1, potions: 0, weapons: { mic: 1 }, weapon: 'mic', hoodie: 1, cards: ['strike', 'shockwave', 'potion'], hotbar: ['strike', 'shockwave', 'potion', null, null, null, null, null], flags: { prologue: true }, memories: [], chestsOpened: {}, pos: null, checkpoint: null, realm1: { cleared: false, level: 1, intro: 1, level2Intro: false, level2Cleared: false } }, extra);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function boot(lessonId, saveOverride = null) {
  const ctx = await b.newContext({ viewport: { width: VW, height: VH } }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 240)); });
  await pg.route(/supabase\.co|vendor\/supabase|jsdelivr|unpkg|googleapis|drive\.google/, r => r.abort());
  await pg.addInitScript(([hash, preset, save]) => { if (!sessionStorage.getItem('_init')) { sessionStorage.setItem('_init', '1'); localStorage.setItem('rth_access', hash); localStorage.setItem('rth3_settings_v1', JSON.stringify({ quality: preset })); localStorage.setItem('rth3_save_v1', JSON.stringify(save)); sessionStorage.setItem('rth_autostart', 'continue'); } }, [HASH, PRESET, mkSave(lessonId === 'PROLOGUE' ? 'move' : lessonId, lessonId === 'portal' ? { flags: { prologue: true, bowGiven: 1 } } : lessonId === 'PROLOGUE' ? { flags: {} } : (saveOverride || {}))]);
  await pg.addInitScript(() => { const iv = setInterval(() => { const E = window.BABYLON && window.BABYLON.Effect; if (!E || E.__hooked) return; E.__hooked = 1; clearInterval(iv); const orig = E.prototype._processCompilationErrors; window.__fxErr = []; E.prototype._processCompilationErrors = function (...a) { try { const d = this.defines || ''; window.__fxErr.push({ name: String(this.name && (this.name.vertex || this.name.vertexElement || this.name)).slice(0, 40), lights: (d.match(/#define LIGHT\d+/g) || []).length, flags: (d.match(/#define (MORPHTARGETS|NUM_BONE_INFLUENCERS \d|BONETEXTURE|SHADOW\d+|INSTANCES|THIN_INSTANCES|REFLECTION|CLIPPLANE\d*|USE_LOCAL_REFLECTIONMAP_CUBIC|NUM_MORPH_INFLUENCERS \d+|SS_REFRACTION|DETAIL|BUMP|PREPASS)/g) || []).join(',') }); } catch (e) {} return orig.apply(this, a); }; }, 5); });
  await pg.goto(`http://localhost:${PORT}/game/dev/index.html`, { timeout: 180000 });
  try { await pg.waitForSelector('[data-offline]', { timeout: 60000 }); await pg.click('[data-offline]'); } catch (e) { errs.push('no offline button'); }
  await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.world && window.RTH.player, null, { timeout: 180000 });
  await pg.waitForTimeout(4000);
  // manual 60 Hz stepping from here on (deterministic): stop Babylon's loop, expose a step helper
  await pg.evaluate(async () => {
    const I = (await import('/game/dev/js/input.js')).Input; window.__I = I; const G = window.RTH_G; const g = window.RTH;
    G.engine.stopRenderLoop(); G.lockScale = true;
    window.__step = (n, render = false) => { for (let i = 0; i < n; i++) { I.update(1 / 60); g.update(1 / 60); G.time = (G.time || 0) + 1 / 60; } if (render) G.scene.render(); };
    window.__clearUI = () => { try { document.querySelectorAll('#authGate').forEach(e => e.remove()); } catch (e) {} let k = 0; while (k++ < 40 && (g.cut || (window.__dlg && window.__dlg()))) { if (g.cut) g.cut.skip ? g.cut.skip() : null; window.__step(2); } };
  });
  return { ctx, pg, errs };
}

// perfsweep.mjs (Hark 2026-12-12, owner: "Fresno level and maybe others are lagging hard on mobile")
// usage: ROOT=<repo> PORT=8123 node perfsweep.mjs <label> perf   env LEVELS=1002,3,... SPOTS=1
// measures per spot: avg scene.render ms (20 frames), avg logic step ms (20 x 1/60 s), draw calls, active meshes, drawn triangles (thin instances counted)
const measure = (pg) => pg.evaluate((TOP) => { window.__TOP = TOP; const G = window.RTH_G, sc = G.scene, g = window.RTH; const si = new BABYLON.SceneInstrumentation(sc);
  for (let i = 0; i < 3; i++) sc.render();
  let t = performance.now(); for (let i = 0; i < 12; i++) sc.render(); const render = (performance.now() - t) / 12; const draw = si.drawCallsCounter.current; si.dispose();
  t = performance.now(); window.__step(12); const step = (performance.now() - t) / 12;
  const am = sc.getActiveMeshes(); let tris = 0, inst = 0; for (let i = 0; i < am.length; i++) { const m = am.data[i]; const n = (m.getTotalIndices ? m.getTotalIndices() : 0) / 3; const k = m.hasThinInstances ? m.thinInstanceCount : 1; tris += n * Math.max(1, k); inst += m.hasThinInstances ? k : 0; }
  const top = window.__TOP ? Array.from({ length: am.length }, (_, i) => am.data[i]).map(m => [m.name + (m.parent ? "<" + m.parent.name + (m.parent.parent ? "<" + m.parent.parent.name : "") : ""), Math.round((m.getTotalIndices ? m.getTotalIndices() : 0) / 3 * Math.max(1, m.hasThinInstances ? m.thinInstanceCount : 1)), m.hasThinInstances ? m.thinInstanceCount : 0]).sort((a, b) => b[1] - a[1]).slice(0, 14) : undefined;
  return { top, render: +render.toFixed(1), step: +step.toFixed(2), draw, active: am.length, tris: Math.round(tris), thin: inst, meshes: sc.meshes.length, enabled: sc.meshes.filter(m => m.isEnabled()).length, mats: sc.materials.length, texMB: (() => { try { return +window.RTH_perfStats().texMB.toFixed(1); } catch (e) { return null; } })(), preset: G.preset, rw: G.engine.getRenderWidth() }; }, !!process.env.TOP);
const look = (pg, x, z, yaw, pitch, zoom) => pg.evaluate(([x, z, yaw, pitch, zoom]) => { const g = window.RTH, w = g.world; g.player.teleport(new BABYLON.Vector3(x, w.groundAt(x, z), z), yaw); g.cam.yaw = yaw; g.cam.pitch = pitch; g.cam.zoom = zoom; g.cam.dist = zoom; g.cam.curDist = zoom; window.__step(40); g.cam.yaw = yaw; g.cam.pitch = pitch; window.__step(2, true); }, [x, z, yaw, pitch, zoom]);
const shot = async (pg, name) => { if (process.env.SHOT) { await pg.evaluate(() => window.__step(1, true)); await pg.screenshot({ path: `${OUT}/${name}.png` }); } };
const res = {};
const LEVELS = (process.env.LEVELS || '1002').split(',').map(s => s.trim());
for (const L of LEVELS) { const r = {};
  let save = null, lesson = 'move';
  if (L !== 'meadow') { const n = +L; save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, TRAILERPARK: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: Math.max(n, 12), done: n > 1000 ? { 1001: 1 } : {}, intro: { ['r' + Math.max(1, Math.ceil(n / 41))]: 1, r1: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } }; if (n <= 2) save = { area: 'realm1', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, realm1: { cleared: n > 1, level: n, intro: 1, level2Intro: true } }; }
  const t0 = Date.now(); const { ctx, pg, errs } = await boot(lesson, save);
  try {
    if (L !== 'meadow' && +L > 2) await pg.waitForFunction((n) => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === n, +L, { timeout: 200000 });
    await pg.evaluate(() => window.__clearUI && window.__clearUI()); r.boot = Math.round((Date.now() - t0) / 1000);
    r.spawn = await measure(pg); await shot(pg, 'L' + L + '_spawn');
    if (L === '1002' || L === '1001') { const spots = [['lane', 0, -40, 0, 0.18, 22], ['vanness', 4, 700, 0, 0.22, 10], ['side', 300, 400, 1.57, 0.25, 10], ['lane_n', 4, 1800, 0, 0.18, 10]];
      for (const [nm, x, z, yaw, p, zm] of spots) { await look(pg, x, z, yaw, p, zm); r[nm] = await measure(pg); await shot(pg, 'L' + L + '_' + nm); } }
    else if (process.env.SPOTS) { const sp = await pg.evaluate(() => { const P = window.RTH.world.layout; return P ? [[P.rest.x + 6, P.rest.z - 10], [P.exit.x, P.exit.z - 20]] : []; }); let i = 0; for (const [x, z] of sp) { await look(pg, x, z, -0.5, 0.22, 10); r['s' + i] = await measure(pg); await shot(pg, 'L' + L + '_s' + i); i++; } }
  } catch (e) { r.error = String(e).slice(0, 300); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 4); res[L] = r; console.log('L' + L, JSON.stringify(r)); await ctx.close(); }
fs.writeFileSync(`${OUT}/perf.json`, JSON.stringify(res, null, 1)); await b.close(); srv.close(); process.exit(0);
