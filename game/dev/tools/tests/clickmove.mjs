// ROAD TO HER click-to-move test (Hark, 2026-12-12, README owner log 120). usage: ROOT=<repo root> node clickmove.mjs
// Owner 5:55 AM PT: "in the underground area i cant click to go to an area - i have to use wasd". Real mouse clicks (playwright mouse ->
// Input 'worldClick' -> game.clickAt) on the floor a few metres from LIL SYNN, then 60 Hz steps; PASS = he ends within 1.2 m of the spot.
// Covers: the meadow (outdoor), THE UNDERGROUND under the meadow (cave.js), underground / sewer / pyramidIn / landmark biome levels (ceilings),
// one outdoor realm level, and that a camera drag still does not move him. Headless Chromium + SwiftShader: NOT owner hardware.
// Phone-shaped viewport 800x360, LOW preset, headless Chromium + SwiftShader (NOT owner hardware: direction only).
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const LABEL = 'clickmove'; const MODE = 'clickmove';
const PORT = +(process.env.PORT || 8113); const PRESET = process.env.PRESET || 'LOW'; const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360);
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

// one click test from the current spot: aim the camera behind him (yaw), pick a floor point `dist` m ahead (`side` m to the right)
const clickTest = (pg, o) => pg.evaluate(async ({ yaw, dist, side, pitch, zoom }) => {
  const g = window.RTH, w = g.world, p = g.player, V = BABYLON.Vector3; const UI = (await import('/game/dev/js/ui.js')).UI;
  // the training lessons keep opening Shadow Man's lines: close any dialogue / cutscene first (clickAt ignores clicks while one is open)
  for (let k = 0; k < 40 && (g.cut || UI.dialogVisible()); k++) { if (g.cut && g.cut.skip) g.cut.skip(); if (UI.dialogVisible()) UI.dlgSkip(); window.__step(2); }
  g.cam.yaw = yaw; g.cam.pitch = pitch; g.cam.zoom = zoom; g.cam.dist = zoom; g.cam.curDist = zoom; window.__step(30); g.cam.yaw = yaw; g.cam.pitch = pitch; window.__step(2, true);
  const f = new V(Math.sin(yaw), 0, Math.cos(yaw)), r = new V(Math.cos(yaw), 0, -Math.sin(yaw));
  const tx = p.pos.x + f.x * dist + r.x * side, tz = p.pos.z + f.z * dist + r.z * side; const ty = w.groundAt(tx, tz, p.pos.y + 1);
  const sc = g._screenOf(new V(tx, ty, tz)); const cv = document.querySelector('canvas').getBoundingClientRect();
  return { st: { cut: !!g.cut, dlg: UI.dialogVisible(), frozen: !!p.frozen, modal: !!UI.modalOpen(), paused: !!g.paused }, start: [p.pos.x, p.pos.y, p.pos.z], target: [tx, ty, tz], sx: sc ? sc.x + cv.left : null, sy: sc ? sc.y + cv.top : null };
}, o);
const after = (pg, n = 240) => pg.evaluate((n) => { const g = window.RTH, p = g.player; let moved = false; const s0 = p.pos.clone(); for (let i = 0; i < n; i++) { window.__step(1); if (!p.clickGoal && i > 5) break; } window.__step(1, true);
  return { end: [p.pos.x, p.pos.y, p.pos.z], goal: !!p.clickGoal, moved: BABYLON.Vector3.Distance(s0, p.pos), why: p._clickEnd || null, lesson: g.story && g.story.lesson ? g.story.lesson.id || g.story.lesson.k : null }; }, n);
async function doClick(pg, label, o, out) {
  const a = await clickTest(pg, o); if (a.sx == null) { out[label] = { pass: false, why: 'target off screen' }; return; }
  // a real mouse click: press + release in place within 300 ms (input.js free-cursor click)
  await pg.mouse.move(a.sx, a.sy); await pg.mouse.down(); await pg.waitForTimeout(40); await pg.mouse.up(); await pg.waitForTimeout(30);
  const gotGoal = await pg.evaluate(() => !!window.RTH.player.clickGoal); const goalPos = await pg.evaluate(() => { const cg = window.RTH.player.clickGoal; const q = cg && (typeof cg.pos === 'function' ? cg.pos() : cg.pos); return q ? [+q.x.toFixed(2), +q.y.toFixed(2), +q.z.toFixed(2)] : null; });
  const b = await after(pg); const d = Math.hypot(b.end[0] - a.target[0], b.end[2] - a.target[2]);
  const lg = await pg.evaluate(() => window.RTH._lastGround || {}); const src = lg.src + (lg.mesh ? ':' + lg.mesh : '');
  out[label] = { pass: gotGoal && d < 1.2, gotGoal, src, ...(gotGoal ? {} : { st: a.st }), missBy: +d.toFixed(2), walked: +b.moved.toFixed(2), why: b.why, lesson: b.lesson, goalPos, screen: [Math.round(a.sx), Math.round(a.sy)], target: a.target.map(v => +v.toFixed(2)) };
  if (process.env.SHOTS) await pg.screenshot({ timeout: 120000, path: `${OUT}/${label}.png`, timeout: 15000 }).catch(() => {});
}
const res = { label: LABEL }; const OK = []; const FAIL = [];
const report = (k, v) => { res[k] = v; for (const [n, r] of Object.entries(v)) { if (n === 'errors') continue; (r.pass ? OK : FAIL).push(k + '.' + n); } console.log(k, JSON.stringify(v)); };
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null; const want = k => !ONLY || ONLY.includes(k);

// 1) the meadow (outdoor) + 2) THE UNDERGROUND under it
if (want('meadow') || want('underground')) {
  const { ctx, pg, errs } = await boot('move', mkSave('move', { flags: { prologue: true, caveFound: 1 } })); const out = {};
  try {
    await pg.evaluate(() => window.__clearUI());
    if (want('meadow')) {
      // an open patch of meadow: the first heading whose next 6 m has no collider (a blocked walk is not what this test checks)
      const my = await pg.evaluate(() => { const g = window.RTH, w = g.world, V = BABYLON.Vector3; const x0 = -6, z0 = 30;
        const blocked = (x, z) => w.circles.some(c => c.top == null && Math.hypot(x - c.x, z - c.z) < c.r + 0.9) || w.boxes.some(b => { const q = w._boxLocal(b, x, z); return b.top == null && Math.abs(q.x) < b.hw + 0.9 && Math.abs(q.z) < b.hd + 0.9; });
        for (let k = 0; k < 16; k++) { const yaw = k / 16 * 6.283; let ok = true; for (let t = 0; t <= 6 && ok; t += 0.5) { const x = x0 + Math.sin(yaw) * t, z = z0 + Math.cos(yaw) * t; if (blocked(x, z) || Math.abs(w.groundAt(x, z) - w.groundAt(x0, z0)) > 0.4) ok = false; } if (ok) { g.player.teleport(new V(x0, 0, z0), yaw); window.__step(20); return yaw; } }
        g.player.teleport(new V(x0, 0, z0), 0); window.__step(20); return 0; });
      await doClick(pg, 'meadow_ahead', { yaw: my, dist: 5, side: 0, pitch: 0.25, zoom: 7 }, out);
      await doClick(pg, 'meadow_right', { yaw: my, dist: 4, side: 2, pitch: 0.25, zoom: 7 }, out);
      // a camera drag (moves > 6 px) must NOT set a click goal
      const a = await clickTest(pg, { yaw: my, dist: 5, side: 0, pitch: 0.25, zoom: 7 });
      await pg.mouse.move(a.sx, a.sy); await pg.mouse.down(); for (let i = 1; i <= 6; i++) { await pg.mouse.move(a.sx + i * 12, a.sy); await pg.waitForTimeout(16); } await pg.mouse.up();
      out.meadow_dragIsNotClick = { pass: !(await pg.evaluate(() => !!window.RTH.player.clickGoal)) };
    }
    if (want('underground')) {
      const ent = await pg.evaluate(async () => { const g = window.RTH; const C = await import('/game/dev/js/cave.js'); const pr = C.enterCave(g, 'A'); for (let i = 0; i < 60; i++) { await new Promise(r => setTimeout(r, 50)); window.__step(1); } await pr; window.__clearUI(); window.__step(10);
        return { active: !!(g.world.cave && g.world.cave.active), y: g.player.pos.y }; });
      out.enteredCave = { pass: ent.active && ent.y < -30, ...ent };
      const N = (await pg.evaluate(async () => (await import('/game/dev/js/cave.js')).CAVE_NODES));
      // chambers: Pool Grotto, Root Hall, Crossroads, Storm Sanctum; plus inside a tunnel (A -> B)
      const spots = [['grotto', N.A.x - 1.5, N.A.z + 1.5, -0.4], ['rootHall', N.B.x - 3, N.B.z - 3, 0.6], ['crossroads', N.E.x - 3, N.E.z - 3, 0.7], ['sanctum', N.F.x - 6, N.F.z + 1, Math.PI], ['tunnelAB', (N.A.x + N.B.x) / 2, (N.A.z + N.B.z) / 2, Math.atan2(N.B.x - N.A.x, N.B.z - N.A.z)]];
      for (const [nm, x, z, yaw] of spots) {
        await pg.evaluate(([x, z, yaw]) => { const g = window.RTH, c = g.world.cave; g.player.teleport(new BABYLON.Vector3(x, c.floorAt(x, z), z), yaw); g.cam.recenter(yaw); window.__step(20); }, [x, z, yaw]);
        await doClick(pg, 'cave_' + nm, { yaw, dist: nm === 'tunnelAB' ? 5 : 4.5, side: nm === 'tunnelAB' ? 0 : 1.2, pitch: 0.3, zoom: 6 }, out);
      }
    }
  } catch (e) { out.error = { pass: false, why: String(e).slice(0, 300) }; }
  out.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 6); report('meadow', out); await ctx.close();
}
// 3) levels: biome underground (4, 9), sewer (126), pyramidIn (45), landmark (48), outdoor realm (6), forest (7)
const LEVELS = (process.env.LEVELS || '4,9,126,45,48,6,7').split(',').map(Number);
for (const n of LEVELS) { if (!want('levels') && !want('L' + n)) continue;
  const save = mkSave('move', { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { ['r' + Math.ceil(n / 41)]: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } });
  const { ctx, pg, errs } = await boot('move', save); const out = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    const info = await pg.evaluate(() => { const g = window.RTH, w = g.world, L = w.levelSpec, P = w.layout; for (const e of g.enemies.slice()) if (e.alive && e.root) e.root.setEnabled(false); g.enemies = [];
      // stand on the main path, facing along it
      const poly = P.paths[0]; const a = poly[1] || poly[0], b = poly[2] || poly[1]; const yaw = Math.atan2(b[0] - a[0], b[1] - a[1]);
      g.player.teleport(new BABYLON.Vector3(a[0], w.groundAt(a[0], a[1]), a[1]), yaw); g.cam.recenter && g.cam.recenter(yaw); window.__step(20); return { biome: L.biome, name: L.name, yaw }; });
    out.info = { pass: true, ...info };
    await doClick(pg, 'ahead', { yaw: info.yaw, dist: 5, side: 0, pitch: 0.25, zoom: 7 }, out);
    await doClick(pg, 'right', { yaw: info.yaw, dist: 4, side: 2.5, pitch: 0.25, zoom: 7 }, out);
  } catch (e) { out.error = { pass: false, why: String(e).slice(0, 300) }; }
  out.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 6); report('L' + n, out); await ctx.close();
}
console.log(FAIL.length ? 'FAIL ' + FAIL.join(' ') : 'PASS', `(${OK.length} ok)`);
fs.writeFileSync(`${OUT}/clickmove.json`, JSON.stringify(res, null, 1));
await b.close(); srv.close(); process.exit(FAIL.length ? 1 : 0);
