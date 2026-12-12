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
async function boot(lessonId, saveOverride = null, vp = null) {
  const ctx = await b.newContext({ viewport: vp ? { width: vp.width, height: vp.height } : { width: VW, height: VH }, hasTouch: !vp || vp.touch !== false }); const pg = await ctx.newPage();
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
// trainmobs (2026-12-11, owner 6:03 + 6:04 PM PT "WHERE ARE THE MOBS ON THE TRAINING LEVEL?" / "MAKE EM SHOW SOONER"):
// at the very first training quest (lesson 'move') practice gloomlings exist: 3 roaming the outer meadow + 2 in the range pen,
// all passive; at the controls quest they are still passive; from the 'strike' lesson on they are weak + active; the 'combat'
// lesson marker never points at them. Headless Chromium + SwiftShader: NOT owner hardware.
const r = { checks: {} }; const ck = (k, ok, v) => { r.checks[k] = { ok: !!ok, v }; };
const clean = errs => errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8);
const info = pg => pg.evaluate(() => { const g = window.RTH; const ms = g.enemies.filter(e => e.rangeMob && e.alive);
  return { lesson: g.s.lessonId, n: ms.length, roam: ms.filter(e => e.roamer).length, pen: ms.filter(e => !e.roamer).length, passive: ms.filter(e => e.passive).length, hp: ms.map(e => Math.round(e.maxHp)), speed: ms.map(e => e.d.speed), vis: ms.filter(e => e.body.isEnabled() && e.body.isVisible).length, pos: ms.map(e => [Math.round(e.pos.x), Math.round(e.pos.z)]) }; });
for (const L of ['move', 'controls', 'strike']) {
  const { ctx, pg, errs } = await boot(L); await pg.evaluate(() => window.__clearUI()); await pg.evaluate(() => window.__step(240));
  const a = await info(pg); await pg.evaluate(() => window.__step(300)); const b = await info(pg);
  b.moved = a.pos.length && b.pos.length ? Math.max(...b.pos.map((p, i) => a.pos[i] ? Math.hypot(p[0] - a.pos[i][0], p[1] - a.pos[i][1]) : 0)) : 0;
  r[L] = b; r[L + 'Err'] = clean(errs);
  if (L === 'move') {
    ck('move:mobsExist', b.roam >= 3 && b.pen >= 2 && b.vis === b.n, b); ck('move:allPassive', b.passive === b.n, b.passive); ck('move:theyRoam', b.moved > 0.5, b.moved);
    ck('move:weakSlow', b.hp.every(h => h <= 11) && b.speed.every(v => v <= 1.2), [b.hp, b.speed]);
    // walk the player to the outer meadow: shot of the roamers, minimap
    await pg.evaluate(() => { const g = window.RTH; g.player.teleport ? g.player.teleport(new BABYLON.Vector3(30, g.world.groundAt(30, 36) + 0.1, 36)) : g.player.pos.set(30, 0, 36); g.player.a.setYaw(0.6); g.cam.yaw = 0.6; window.__step(40, true); });
    await pg.screenshot({ path: `${OUT}/trainmobs_outer_meadow.png` });
    await pg.evaluate(() => { const g = window.RTH; const P = new BABYLON.Vector3(44, 0, 56); g.player.teleport(new BABYLON.Vector3(P.x, g.world.groundAt(P.x, P.z) + 0.1, P.z)); g.player.a.setYaw(0.1); g.cam.yaw = 0.1; window.__step(240, true); });
    const c = await info(pg); r.nearRange = c; ck('move:penFillsWhenNear', c.pen >= 4, c.pen);
    await pg.screenshot({ path: `${OUT}/trainmobs_range_pen.png` });
    const hurt = await pg.evaluate(() => { const g = window.RTH; const h0 = g.s.hearts; const e = g.enemies.find(e => e.rangeMob && !e.roamer); g.player.teleport(e.pos.add(new BABYLON.Vector3(0.6, 0.1, 0))); window.__step(240); return [h0, g.s.hearts]; });
    ck('move:harmlessBeforeAttackLesson', hurt[0] === hurt[1], hurt);
  }
  if (L === 'controls') ck('controls:passive', b.n >= 5 && b.passive === b.n, b);
  if (L === 'strike') ck('strike:activeAndWeak', b.n >= 5 && b.passive === 0, b);
  await ctx.close();
}
{ const { ctx, pg, errs } = await boot('combat'); await pg.evaluate(() => window.__clearUI()); await pg.evaluate(() => window.__step(120));
  r.combat = await pg.evaluate(() => { const g = window.RTH; const m = g.story.lesson.marker(); const t = g.enemies.find(e => !e.rangeMob); return { lesson: g.s.lessonId, markerIsField: !!(t && m === t.pos), field: g.enemies.filter(e => !e.rangeMob).length, range: g.enemies.filter(e => e.rangeMob).length }; });
  ck('combat:markerNotOnPracticeMobs', r.combat.markerIsField && r.combat.range >= 5, r.combat); r.combatErr = clean(errs); await ctx.close(); }
r.pass = Object.values(r.checks).every(c => c.ok) && !r.moveErr.length && !r.controlsErr.length && !r.strikeErr.length && !r.combatErr.length;
console.log('TRAINMOBS', JSON.stringify(r)); await b.close(); srv.close(); process.exit(r.pass ? 0 : 1);
