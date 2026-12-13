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
for (const L of (process.env.JBONLY ? [] : ['move', 'controls', 'strike'])) {
  const { ctx, pg, errs } = await boot(L); await pg.evaluate(() => window.__clearUI()); await pg.evaluate(() => window.__step(240));
  const a = await info(pg); await pg.evaluate(() => window.__step(300)); const b = await info(pg);
  b.moved = a.pos.length && b.pos.length ? Math.max(...b.pos.map((p, i) => a.pos[i] ? Math.hypot(p[0] - a.pos[i][0], p[1] - a.pos[i][1]) : 0)) : 0;
  r[L] = b; r[L + 'Err'] = clean(errs);
  if (L === 'move') {
    ck('move:mobsExist', b.roam >= 3 && b.pen >= 2 && b.vis === b.n, b); ck('move:allPassive', b.passive === b.n, b.passive); ck('move:theyRoam', b.moved > 0.5, b.moved);
    ck('move:weakSlow', b.hp.every(h => h <= 11) && b.speed.every(v => v <= 1.2), [b.hp, b.speed]);
    // walk the player to the outer meadow: shot of the roamers, minimap
    await pg.evaluate(() => { const g = window.RTH; g.player.teleport ? g.player.teleport(new BABYLON.Vector3(30, g.world.groundAt(30, 36) + 0.1, 36)) : g.player.pos.set(30, 0, 36); g.player.a.setYaw(0.6); g.cam.yaw = 0.6; window.__step(40, true); });
    await pg.screenshot({ timeout: 120000, path: `${OUT}/trainmobs_outer_meadow.png` });
    await pg.evaluate(() => { const g = window.RTH; const P = new BABYLON.Vector3(44, 0, 56); g.player.teleport(new BABYLON.Vector3(P.x, g.world.groundAt(P.x, P.z) + 0.1, P.z)); g.player.a.setYaw(0.1); g.cam.yaw = 0.1; window.__step(240, true); });
    const c = await info(pg); r.nearRange = c; ck('move:penFillsWhenNear', c.pen >= 4, c.pen);
    await pg.screenshot({ timeout: 120000, path: `${OUT}/trainmobs_range_pen.png` });
    const hurt = await pg.evaluate(() => { const g = window.RTH; const h0 = g.s.hearts; const e = g.enemies.find(e => e.rangeMob && !e.roamer); g.player.teleport(e.pos.add(new BABYLON.Vector3(0.6, 0.1, 0))); window.__step(240); return [h0, g.s.hearts]; });
    ck('move:harmlessBeforeAttackLesson', hurt[0] === hurt[1], hurt);
  }
  if (L === 'controls') ck('controls:passive', b.n >= 5 && b.passive === b.n, b);
  if (L === 'strike') ck('strike:activeAndWeak', b.n >= 5 && b.passive === 0, b);
  await ctx.close();
}
if (!process.env.JBONLY) { const { ctx, pg, errs } = await boot('combat'); await pg.evaluate(() => window.__clearUI()); await pg.evaluate(() => window.__step(120));
  r.combat = await pg.evaluate(() => { const g = window.RTH; const m = g.story.lesson.marker(); const t = g.enemies.find(e => !e.rangeMob); return { lesson: g.s.lessonId, markerIsField: !!(t && m === t.pos), field: g.enemies.filter(e => !e.rangeMob).length, range: g.enemies.filter(e => e.rangeMob).length }; });
  ck('combat:markerNotOnPracticeMobs', r.combat.markerIsField && r.combat.range >= 5, r.combat); r.combatErr = clean(errs); await ctx.close(); }

// jellybean v2 (owner 2026-12-11 9:36 / 9:37 PM PT, README owner log 106): bite = a quarter heart with a cooldown, never below half a
// heart; goo freezes 5 s through player.applyStatus('frozen'), 3 s immunity after, Roll dodges, Block blocks. + close-up shots.
{ const { ctx, pg, errs } = await boot('strike'); await pg.evaluate(() => window.__clearUI()); await pg.evaluate(() => window.__step(120));
  const SH = process.env.SHOTS || OUT;
  // isolate one pen mob on open ground by the range line; freeze every other mob in place
  await pg.evaluate(async () => { const g = window.RTH; window.__JBm = await import('/game/dev/js/jellybean.js'); const ms = g.enemies.filter(e => e.rangeMob && e.alive);
    const e = ms.find(x => !x.roamer) || ms[0]; for (const o of g.enemies) if (o !== e) { o.update = () => {}; o.root.setEnabled(false); }
    const P = new BABYLON.Vector3(44, 0, 53); g.player.teleport(new BABYLON.Vector3(P.x, g.world.groundAt(P.x, P.z) + 0.1, P.z)); g.player.a.setYaw(0); g.cam.yaw = Math.PI;
    window.__rel = (f, rt) => { const c = window.RTH_G.scene.activeCamera; const d = c.getForwardRay().direction; const fx = d.x, fz = d.z, L = Math.hypot(fx, fz) || 1; const ux = fx / L, uz = fz / L; const p = g.player.pos; return { x: p.x + ux * f + uz * rt, z: p.z + uz * f - ux * rt, yaw: Math.atan2(-ux, -uz) }; };
    e.home = P.clone(); e.zone = { c: P.clone(), r: 1.5 }; e.leash = 30; e.aggro = 14; window.__JB = e; g.s.hearts = 5; window.__step(2); });
  r.jbTris = await pg.evaluate(() => window.__JBm.jellyTris());
  await pg.evaluate(async () => { const I = window.__I; I.setDevice('touch'); const UI = (await import('/game/dev/js/ui.js')).UI; UI.applyTouchLayout(); UI.applyTouchVisibility(); const n = document.getElementById('swNotice'); if (n) n.remove(); const st = document.createElement('style'); st.textContent = '#dialog{display:none!important}'; document.head.appendChild(st); window.__clearUI(); });
  const shot = async (name) => { for (let k = 0; k < 4; k++) { await pg.evaluate(() => window.RTH_G.scene.render()); await pg.waitForTimeout(400); } await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; for (let k = 0; k < 12 && UI.dialogOpen && UI.dialogOpen(); k++) { try { UI.dlgSkip(); } catch (e) {} try { UI.closeDialog(); } catch (e) {} window.__step(2); } document.querySelectorAll('.toast').forEach(t => t.remove()); window.__step(0, true); }); await pg.screenshot({ timeout: 120000, path: `${SH}/${name}` }); };
  // idle close-up (camera in front of the mob)
  const place = (f, rt) => pg.evaluate(([f, rt]) => { const g = window.RTH, e = window.__JB, q = window.__rel(f, rt); e.pos.set(q.x, g.world.groundAt(q.x, q.z), q.z); const cp = window.RTH_G.scene.activeCamera.position; q.yaw = Math.atan2(cp.x - q.x, cp.z - q.z); e.root.rotation.y = q.yaw; e.jb.yaw = q.yaw; e.jb.gt = 99; e.zone = null; e.state = 'idle'; e.passive = true; }, [f, rt]);
  await pg.evaluate(() => { const e = window.__JB; e.cool = 999; e.jb.gooCd = 999; e.zone = null; e.jb.gt = 99; });
  await pg.evaluate(() => { const c = window.RTH.cam; c.zoom = 2.4; c.pitch = 0.12; window.__step(90); }); await place(0.2, 0.95); await pg.evaluate(() => { window.__clearUI(); window.__step(20); const c = window.RTH_G.scene.activeCamera.position, e = window.__JB; e.root.rotation.y = e.jb.yaw = Math.atan2(c.x - e.pos.x, c.z - e.pos.z); window.__step(4); }); await shot('jb_idle_closeup.png'); await pg.evaluate(() => { const c = window.RTH.cam; c.zoom = 4.6; c.pitch = 0.32; window.__step(90); });
  // mid-hop stretch: let it hop sideways, capture airborne
  await pg.evaluate(() => { const e = window.__JB, p = window.RTH.player.pos; const q = window.__rel(3.0, 2.6); e.zone = { c: new BABYLON.Vector3(q.x, 0, q.z), r: 0.1 }; e._wp = null; let k = 0; while (k++ < 200 && !(e.jb.ph === 'air' && e.jb.at > e.jb.ad * 0.2)) window.__step(1); window.__step(0, true); });
  await shot('jb_midhop.png');
  // bite test
  const bite = await pg.evaluate(() => { const g = window.RTH, e = window.__JB, p = g.player.pos; e.passive = false; e.zone = null; e.state = 'chase'; e.cool = 0; e.jb.gooCd = 999; e.jb.gt = 0;
    e.pos.set(p.x, g.world.groundAt(p.x, p.z + 1.1), p.z + 1.1); g.s.hearts = 5; g._jbBites = 0; const h0 = g.s.hearts; let shot = false, hist = [];
    for (let i = 0; i < 360; i++) { window.__I._virt = {}; e.passive = false; e.jb.gooCd = 999; window.__step(1); if (g._jbBites > hist.length) hist.push(i / 60); }
    return { h0, h1: g.s.hearts, bites: g._jbBites, times: hist }; });
  r.bite = bite; const lost = +(bite.h0 - bite.h1).toFixed(3);
  ck('jb:biteMinimal', bite.bites >= 2 && Math.abs(lost - bite.bites * 0.25) < 1e-6, { lost, bites: bite.bites });
  ck('jb:biteCooldown', bite.bites <= 3 && bite.times.every((t, i) => i === 0 || t - bite.times[i - 1] >= 1.95), bite.times);
  // bite on the player screenshot: open mouth facing the camera
  await pg.evaluate(() => { const g = window.RTH, e = window.__JB, p = g.player.pos; const q = window.__rel(0.5, 1.05); e.pos.set(q.x, g.world.groundAt(q.x, q.z), q.z); e.cool = 0; g.player.inv = 5; let k = 0; while (k++ < 120 && !(e.jb.biteT > 0 && e.jb.biteT < 0.27)) { e.passive = false; window.__step(1); } window.__step(0, true); g.player.inv = 0; });
  await shot('jb_bite.png');
  const floor = await pg.evaluate(() => { const g = window.RTH, e = window.__JB; g.s.hearts = 0.6; e.cool = 0; for (let i = 0; i < 300; i++) { e.passive = false; e.jb.gooCd = 999; window.__step(1); } return g.s.hearts; });
  ck('jb:biteNeverBelowHalf', floor >= 0.5, floor);
  // goo: wind-up -> glob -> freeze 5 s
  const goo = await pg.evaluate(() => { const g = window.RTH, e = window.__JB, p = g.player, pp = p.pos; g.s.hearts = 5; const q = window.__rel(6, 1.8); e.pos.set(q.x, g.world.groundAt(q.x, q.z), q.z); e.state = 'chase'; e.cool = 999; e.jb.gooCd = 0; g._jbGooHits = 0;
    let tell = false, i = 0; for (; i < 300 && !g._jbGooHits; i++) { e.passive = false; e.cool = 999; window.__step(1); if (e.jb.tell > 0) tell = true; }
    const hit = g._jbGooHits; const t0 = i; window.__step(20); return { tell, hit, frozen: p.hasStatus('frozen'), pf: p.frozen, h: g.s.hearts, tint: document.getElementById('gooTint').classList.contains('on') }; });
  await shot('jb_goo_hit.png');
  const fr = await pg.evaluate(() => { const g = window.RTH, p = g.player, e = window.__JB; e.jb.gooCd = 999; e.cool = 999; const x0 = p.pos.x;
    window.__I._virt = { jump: true }; for (let i = 0; i < 240; i++) { window.__I._virt = { jump: true }; window.__step(1); } window.__I._virt = {};   // 20 + 240 frames = 4.33 s
    const at433 = p.hasStatus('frozen'), moved = Math.abs(p.pos.x - x0); window.__step(50); const at517 = p.hasStatus('frozen');   // 5.17 s
    const imm = (p.statusImmune || {}).frozen || 0; const again = window.__JBm.gooed(g); e.jb.gooCd = 0; let tells = 0; for (let i = 0; i < 90; i++) { e.passive = false; e.cool = 999; window.__step(1); if (e.jb.tell > 0) tells++; }
    return { at433, at517, imm: +imm.toFixed(2), againRefused: again === false, telegraphWhileImmune: tells, frozenAfter: p.frozen }; });
  r.goo = Object.assign(goo, fr);
  ck('jb:gooTelegraphAndFreeze', goo.tell && goo.hit === 1 && goo.frozen && goo.pf && goo.h === 5 && goo.tint, goo);
  ck('jb:freezeLasts5s', fr.at433 && !fr.at517 && !fr.frozenAfter, fr);
  ck('jb:immunityAfterFreeze', fr.imm > 2.5 && fr.againRefused && fr.telegraphWhileImmune === 0, fr);
  // Roll dodges, Block blocks (after immunity runs out)
  const dodge = await pg.evaluate(() => { const g = window.RTH, p = g.player, e = window.__JB, I = window.__I; window.__step(200); g._jbGooHits = 0; g._jbGooDodged = 0; g._jbGooBlocked = 0;
    const res = {};
    const one = (mode) => { const pp = p.pos; e.pos.set(pp.x, g.world.groundAt(pp.x, pp.z + 6), pp.z + 6); e.state = 'chase'; e.jb.gooCd = 0; e.cool = 999; const n0 = g._jbGoos || 0; let k = 0;
      while (k++ < 200 && (g._jbGoos || 0) === n0) { e.passive = false; e.cool = 999; window.__step(1); }
      for (let f = 0; f < 120; f++) { e.passive = false; e.cool = 999; e.jb.gooCd = 999; I._virt = mode === 'block' ? { block: true } : (mode === 'roll' && f >= 18 && f < 21 ? { dodge: true } : {}); window.__step(1); }
      I._virt = {}; return p.hasStatus('frozen'); };
    let hb = 0; for (let a = 0; a < 3 && !hb; a++) { res.blockFrozen = one('block'); hb = g._jbGooBlocked; if (p.hasStatus('frozen')) break; } if (p.hasStatus('frozen')) window.__step(500); window.__step(30);
    res.rollFrozen = one('roll'); res.blocked = g._jbGooBlocked; res.dodged = g._jbGooDodged; res.hits = g._jbGooHits; return res; });
  r.dodge = dodge; ck('jb:rollDodgesGoo', !dodge.rollFrozen, dodge); ck('jb:blockBlocksGoo', !dodge.blockFrozen && dodge.blocked >= 1, dodge);
  // a group in the meadow from ~8 m (reads at phone size?)
  await pg.evaluate(() => { const g = window.RTH; for (const o of g.enemies) { o.root.setEnabled(true); } const P = new BABYLON.Vector3(48, 0, 81); g.player.teleport(new BABYLON.Vector3(P.x, g.world.groundAt(P.x, P.z) + 0.1, P.z)); g.player.a.setYaw(0); g.cam.yaw = Math.PI; window.__step(4, true); });
  await shot('jb_group_8m.png');
  r.jbErr = clean(errs); await ctx.close(); }
for (const k of ['moveErr', 'controlsErr', 'strikeErr', 'combatErr']) r[k] = r[k] || [];
r.pass = Object.values(r.checks).every(c => c.ok) && !r.moveErr.length && !r.controlsErr.length && !r.strikeErr.length && !r.combatErr.length && !(r.jbErr || []).length;
console.log('TRAINMOBS', JSON.stringify(r)); await b.close(); srv.close(); process.exit(r.pass ? 0 : 1);
