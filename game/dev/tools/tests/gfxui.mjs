// ROAD TO HER graphics + mobile HUD harness (Hark, 2026-12-13, owner log 153).
// usage: ROOT=<repo> PORT=<n> [BASE=/game/dev/] [PRESET=LOW|HIGH] [LEVELS=meadow,41,144] [VIEWS=375x812,812x375,800x360,390x844,844x390,1440x900] OUT=dir node gfxui.mjs <mode>
// modes: texlist (top textures by MB), perf (fps / tris / meshes / texMB per level, running render loop), hud (button rects inside the
// safe viewport, no overlaps, per viewport, touch), shots (one screenshot per level x view), gate (the real access-code gate with tester codes).
// Headless Chromium + SwiftShader: NOT owner hardware, direction only.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const MODE = process.argv[2] || 'perf';
const PORT = +(process.env.PORT || 8141); const PRESET = process.env.PRESET || 'LOW'; const BASE = process.env.BASE || '/game/dev/';
const OUT = process.env.OUT || 'shots/gfxui'; fs.mkdirSync(OUT, { recursive: true });
const LEVELS = (process.env.LEVELS || 'meadow,41,144').split(',');
const VIEWS = (process.env.VIEWS || '375x812,812x375,800x360,390x844,844x390,1440x900').split(',').map(v => v.split('x').map(Number));
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.env': 'application/octet-stream' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const HASH = '46da4234ee1b89af742b2654137ade8237addc2b1a9a97f373f3a409ceab200c';
const baseSave = { v: 1, area: 'meadow', lesson: 0, lessonId: 'move', lessonV: 3, trainingDone: false, cheated: false, hearts: 5, maxHearts: 5, mana: 0, maxMana: 100, syn: 0, brokenBank: 0, brokenTotal: 0, collected: {}, xp: 0, level: 1, potions: 0, weapons: { mic: 1 }, weapon: 'mic', hoodie: 1, cards: ['strike', 'shockwave', 'potion'], hotbar: ['strike', 'shockwave', 'potion', null, null, null, null, null], flags: { prologue: true }, memories: [], chestsOpened: {}, pos: null, checkpoint: null, realm1: { cleared: false, level: 1, intro: 1, level2Intro: false, level2Cleared: false } };
const levelSave = n => Object.assign({}, baseSave, { area: 'level', trainingDone: true, level: 1, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { ['r' + Math.ceil(n / 41)]: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const quiet = e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|ERR_ABORTED/i.test(e);
async function boot(lv, vw = 800, vh = 360, touch = false) {
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 240)); });
  await pg.route(/supabase\.co|vendor\/supabase|jsdelivr|unpkg|googleapis|drive\.google/, r => r.abort());
  const save = lv === 'meadow' ? baseSave : levelSave(+lv);
  if (process.env.PHONE) await pg.addInitScript(() => { window.__rthPhone = 1; });   // README 172: measure the phone LOW ground thinning on desktop
  await pg.addInitScript(([hash, preset, save]) => { if (!sessionStorage.getItem('_init')) { sessionStorage.setItem('_init', '1'); localStorage.setItem('rth_access', hash); localStorage.setItem('rth3_settings_v1', JSON.stringify({ quality: preset })); localStorage.setItem('rth3_save_v1', JSON.stringify(save)); sessionStorage.setItem('rth_autostart', 'continue'); } }, [HASH, PRESET, save]);
  await pg.goto(`http://localhost:${PORT}${BASE}index.html`, { timeout: 180000 });
  try { await pg.waitForSelector('[data-offline]', { timeout: 60000 }); await pg.click('[data-offline]'); } catch (e) { errs.push('no offline button'); }
  await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.world && window.RTH.player, null, { timeout: 240000 });
  if (lv !== 'meadow') await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }).catch(() => errs.push('no level'));
  await pg.waitForTimeout(3000);
  await pg.evaluate(async () => { const g = window.RTH; let k = 0; document.querySelectorAll('#authGate').forEach(e => e.remove()); while (k++ < 40 && g.cut) { g.cut.skip && g.cut.skip(); await new Promise(r => setTimeout(r, 120)); } try { const UI = (await import(document.baseURI + 'js/ui.js')).UI; for (let i = 0; i < 30 && UI.dialogVisible && UI.dialogVisible(); i++) { UI.dlgSkip ? UI.dlgSkip() : UI.dlgNext(); await new Promise(r => setTimeout(r, 60)); } } catch (e) {} });
  return { ctx, pg, errs };
}
const res = { mode: MODE, preset: PRESET, base: BASE };
if (MODE === 'texlist') {
  const { ctx, pg, errs } = await boot(LEVELS[0]);
  res.tex = await pg.evaluate(() => { const sc = window.RTH_G.scene; const L = []; for (const t of sc.textures) { if (t.isRenderTarget || !t.getSize) continue; const s = t.getSize(); if (!s || !s.width) continue; L.push({ n: (t.name || '').slice(-60), w: s.width, h: s.height, cube: !!t.isCube, mb: +(s.width * s.height * 4 * (t.noMipmap ? 1 : 1.33) * (t.isCube ? 6 : 1) / 1048576).toFixed(2) }); } L.sort((a, b) => b.mb - a.mb); return { total: +L.reduce((a, b) => a + b.mb, 0).toFixed(1), n: L.length, top: L.slice(0, 40) }; });
  res.errors = errs.filter(quiet); await ctx.close();
}
if (MODE === 'npcshot') {   // 2026-12-15: close-up of a non-lead NPC (NPC env, default KEEPER) on its level, for LOW lowq model before/after
  const lv = LEVELS[0], [vw, vh] = VIEWS[0]; const { ctx, pg, errs } = await boot(lv, vw, vh, false); const r = {}; const NPC = process.env.NPC || 'KEEPER';
  try {
    r.info = await pg.evaluate(async (NPC) => { const g = window.RTH, G = window.RTH_G, sc = G.scene, B = BABYLON; const re = new RegExp(NPC);
      const find = () => sc.meshes.find(m => { let p = m; while (p) { if (re.test(p.name)) return m.getTotalVertices() > 0 && m.isEnabled(); p = p.parent; } return false; });
      let km = null; for (let i = 0; i < 120 && !(km = find()); i++) await new Promise(r => setTimeout(r, 500)); if (!km) return { err: 'no ' + NPC };
      G.engine.stopRenderLoop(); const bb = km.getBoundingInfo().boundingBox; const c = bb.centerWorld, h = bb.extendSizeWorld.y * 2;
      const cam = new B.FreeCamera('npcShotCam', new B.Vector3(c.x + h * 0.55, c.y + h * 0.1, c.z - h * 0.75), sc); cam.minZ = 0.05; cam.setTarget(c); sc.activeCamera = cam;
      for (let i = 0; i < 4; i++) sc.render(); return { mesh: km.name, tris: (km.sourceMesh || km).getTotalIndices() / 3, h: +h.toFixed(2) }; }, NPC);
  } catch (e) { r.error = String(e).slice(0, 300); }
  await pg.screenshot({ path: `${OUT}/npc_${NPC}_${lv}_${PRESET}.png`, timeout: 120000 }).catch(() => {});
  r.errors = errs.filter(quiet).slice(0, 8); res.npc = r; console.log('NPC', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'tris') {   // 2026-12-15: biggest active triangle contributors per level (instances and thin instances counted), for the ~150k LOW budget
  res.levels = {};
  for (const lv of LEVELS) {
    const [vw, vh] = VIEWS[0]; const { ctx, pg, errs } = await boot(lv, vw, vh, false); let r = {};
    try {
      r = await pg.evaluate(async () => { const g = window.RTH, G = window.RTH_G, sc = G.scene; g.cam.pitch = 0.2; await new Promise(r => setTimeout(r, 1500)); G.engine.stopRenderLoop(); sc.render();
        const agg = {}; let tot = 0;
        for (const m of sc.getActiveMeshes().data.slice(0, sc.getActiveMeshes().length)) { const src = m.sourceMesh || m; const ti = (src.getTotalIndices ? src.getTotalIndices() : 0) / 3; const n = (src.thinInstanceCount || 0) > 0 && !m.sourceMesh ? src.thinInstanceCount : 1; const tri = ti * n; tot += tri;
          const key = (src.name || '?').replace(/[0-9_.]+$/, '').slice(0, 40); const a = agg[key] || (agg[key] = { tris: 0, count: 0 }); a.tris += tri; a.count++; }
        const top = Object.entries(agg).sort((a, b) => b[1].tris - a[1].tris).slice(0, 25).map(([k, v]) => ({ k, tris: Math.round(v.tris), n: v.count }));
        const geo = sc.getActiveMeshes().data.slice(0, sc.getActiveMeshes().length).filter(m => /^geometry/.test((m.sourceMesh || m).name)).map(m => { let p = m, ch = []; while (p) { ch.push(p.name); p = p.parent; } const src = m.sourceMesh || m; return { tris: src.getTotalIndices() / 3, chain: ch.slice(0, 6).join('<'), mat: src.material && src.material.name, dist: +BABYLON.Vector3.Distance(m.getAbsolutePosition(), sc.activeCamera.position).toFixed(1) }; });
        return { geo, name: g.world.levelSpec ? g.world.levelSpec.name : 'meadow', total: Math.round(tot), ps: window.RTH_perfStats().tris, preset: G.preset, top }; });
    } catch (e) { r.error = String(e).slice(0, 300); }
    r.errors = errs.filter(quiet).slice(0, 8); res.levels[lv] = r; console.log(lv, JSON.stringify(r)); await ctx.close();
  }
}
if (MODE === 'perf' || MODE === 'shots') {
  res.levels = {};
  for (const lv of LEVELS) {
    const [vw, vh] = VIEWS[0]; const { ctx, pg, errs } = await boot(lv, vw, vh, false); let r = {};
    try {
      r = await pg.evaluate(async () => { const g = window.RTH, G = window.RTH_G, sc = G.scene; g.cam.pitch = 0.2; await new Promise(r => setTimeout(r, 1500));
        G.engine.stopRenderLoop(); const si = new BABYLON.SceneInstrumentation(sc); let n = 0, dc = 0; for (let i = 0; i < 3; i++) sc.render(); const t0 = performance.now(); for (; n < 12; n++) { sc.render(); dc += si.drawCallsCounter.current; } G.engine._gl.finish(); const ms = (performance.now() - t0) / n; si.dispose(); const ps = window.RTH_perfStats(); const seen = new Set(); let tu = 0; for (const t of sc.textures) { if (t.isRenderTarget || !t.getSize) continue; const it = t.getInternalTexture && t.getInternalTexture(); if (it) { if (seen.has(it)) continue; seen.add(it); } const z = t.getSize(); if (z && z.width) tu += z.width * z.height * 4 * (t.noMipmap ? 1 : 1.33) * (t.isCube ? 6 : 1); }
        return { name: g.world.levelSpec ? g.world.levelSpec.name : 'meadow', renderMs: +ms.toFixed(1), fpsEq: +(1000 / ms).toFixed(1), draws: Math.round(dc / n), tris: ps.tris, active: ps.meshes, meshes: sc.meshes.length, mats: sc.materials.length, texMB: +ps.texMB.toFixed(1), texUniqueMB: +(tu / 1048576).toFixed(1), preset: G.preset, ssao: !!(G.ssao), env: sc.environmentTexture ? sc.environmentTexture.name : null, ps: sc.particleSystems.length }; });
    } catch (e) { r.error = String(e).slice(0, 300); }
    await pg.screenshot({ path: `${OUT}/${lv}_${PRESET}_${vw}x${vh}.png`, timeout: 120000 }).catch(() => {});
    r.errors = errs.filter(quiet).slice(0, 8); res.levels[lv] = r; console.log(lv, JSON.stringify(r)); await ctx.close();
  }
}
if (MODE === 'hud') {
  res.views = {};
  for (const lv of LEVELS) for (const [vw, vh] of VIEWS) {
    const touch = vw < 1000; const { ctx, pg, errs } = await boot(lv, vw, vh, touch); let r = {};
    try {
      // simulated notch / home-bar insets (headless has none): portrait top 47 + bottom 34, landscape left/right 47 + bottom 21 (iPhone-like)
      const sim = process.env.NOSAFE ? null : (vh > vw ? [47, 0, 34, 0] : vw < 1000 ? [0, 47, 21, 47] : null);
      if (sim) await pg.evaluate(([t, r, bb, l]) => { const st = document.createElement('style'); st.textContent = `:root{--sat:${t}px!important;--sar:${r}px!important;--sab:${bb}px!important;--sal:${l}px!important}#safeProbe{padding:${t}px ${r}px ${bb}px ${l}px!important}`; document.head.appendChild(st); window.dispatchEvent(new Event('resize')); }, sim);
      if (touch) await pg.evaluate(async () => { const I = (await import(document.baseURI + 'js/input.js')).Input; I._fromTouch = true; I.setDevice('touch'); I.setContext('Use', 'hand'); });
      await pg.waitForTimeout(800);
      r = await pg.evaluate(async () => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));   // settled layout (2 frames; SwiftShader frames can exceed 800 ms on big levels)
        const ins = (() => { const p = document.getElementById('safeProbe'); const cs = getComputedStyle(p); return { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 }; })();
        const W = innerWidth, H = innerHeight; const vis = el => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; for (let p = el; p; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden') return false; } const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2; };
        const sel = '#touch .tctl:not(.joyh), #joy .joy-base, #iconRow .tbtn, #music button, #hotbar .slot, #rotate button, #hearts, #minimap';
        const els = [...document.querySelectorAll(sel)].filter(vis); const list = els.map(el => { const b = el.getBoundingClientRect(); return { id: el.dataset.id || el.dataset.a || el.dataset.m || el.id || el.className.split(' ')[0], l: b.left, t: b.top, r: b.right, b: b.bottom }; });
        const out = []; for (const e of list) if (e.l < ins.l - 0.5 || e.t < ins.t - 0.5 || e.r > W - ins.r + 0.5 || e.b > H - ins.b + 0.5) out.push(e.id);
        const ov = []; for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) { const a = list[i], c = list[j]; if (a.l < c.r - 0.5 && a.r > c.l + 0.5 && a.t < c.b - 0.5 && a.b > c.t + 0.5) ov.push(a.id + '×' + c.id); }
        const txt = [...document.querySelectorAll('#hud *')].filter(e => vis(e) && /Be kind|Phase 1|build/i.test(e.textContent || '') && !e.children.length).map(e => e.textContent.slice(0, 40));
        const ctx = !document.querySelector('#touch .tctl[data-id=interact]').classList.contains('off'); return { W, H, ins, useShown: ctx, device: document.body.className.match(/dev-\w+/)?.[0], n: list.length, ids: list.map(e => e.id), outside: out, overlaps: ov, clutter: txt, rotateShown: !document.getElementById('rotate').classList.contains('hidden') };
      });
    } catch (e) { r.error = String(e).slice(0, 300); }
    await pg.screenshot({ path: `${OUT}/hud_${lv}_${vw}x${vh}.png`, timeout: 120000 }).catch(() => {});
    r.errors = errs.filter(quiet).slice(0, 6); res.views[`${lv}@${vw}x${vh}`] = r; console.log(lv + '@' + vw + 'x' + vh, JSON.stringify(r)); await ctx.close();
  }
}
if (MODE === 'vfx') {   // pooled combat VFX: dash ribbon, slash, jump / land dust, shield flash; particle-system count must not grow per hit
  const { ctx, pg, errs } = await boot(LEVELS[0]); const r = {};
  try {
    r.run = await pg.evaluate(async () => { const g = window.RTH, G = window.RTH_G, sc = G.scene; const I = (await import(document.baseURI + 'js/input.js')).Input; const V = (await import(document.baseURI + 'js/vfx.js')).VFX;
      G.engine.stopRenderLoop(); const step = (n, rd) => { for (let i = 0; i < n; i++) { I.update(1 / 60); g.update(1 / 60); } if (rd) sc.render(); };
      const ps0 = sc.particleSystems.length, m0 = sc.meshes.length, mat0 = sc.materials.length; const out = { ps0 };
      for (let k = 0; k < 3; k++) { V.dash(g.player); V.attack(g.player, 'melee'); V.attack(g.player, 'ranged'); V.attack(g.player, 'headbutt'); V.jump(g.player.pos); V.land(g.player.pos, 7); V.shield(g.player, sc.getMeshByName('blockBubble')); step(6, true); }
      out.trailOn = !!(V._dash && V._dash.mesh.isEnabled()); out.slashOn = !!(V._slash && V._slash.mesh.isEnabled());
      I._inject.dodge = true; step(3, true); out.dashTrailAfterInput = V._dash.mesh.isEnabled();
      for (let k = 0; k < 40; k++) { g.s && (g.cool.strike = 0); I._inject.attack = true; step(2); I._inject.jump = true; step(3); }
      for (let q = 0; q < 60; q++) step(1, true); /* 2026-12-15: VFX fades run on render frames, so render each of the 60 frames (one render per 60 updates left the ribbon on = test artifact) */ out.ps1 = sc.particleSystems.length; out.meshesGrowth = sc.meshes.length - m0; out.matsGrowth = sc.materials.length - mat0; out.trailOffLater = !V._dash.mesh.isEnabled();
      out.motes = !!(G.motes && G.motes.isStarted()); out.moteCap = G.motes ? G.motes.getCapacity() : 0; return out; });
    await pg.evaluate(async () => { const g = window.RTH, V = (await import(document.baseURI + 'js/vfx.js')).VFX; V.dash(g.player); V.attack(g.player, 'melee'); window.RTH_G.scene.render(); });
    await pg.screenshot({ path: `${OUT}/vfx_${PRESET}.png`, timeout: 120000 }).catch(() => {});
  } catch (e) { r.error = String(e).slice(0, 300); }
  r.errors = errs.filter(quiet).slice(0, 8); res.vfx = r; console.log('VFX', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'gate') {   // the real gate: PLAY NOW -> intro -> code box. Each tester code typed by hand.
  res.codes = {};
  for (const code of (process.env.CODES || 'GOLD MICROPHONE,SYNITH,WRONG CODE').split(',')) {
    const ctx = await b.newContext({ viewport: { width: 800, height: 360 } }); const pg = await ctx.newPage(); await pg.route(/supabase\.co|\.mp4/, r => r.abort());
    await pg.goto(`http://localhost:${PORT}${BASE}index.html`, { timeout: 120000 });
    // real flow: PLAY NOW -> intro video (aborted .mp4 errors out, or Skip) -> gate; the overlay must be gone before typing
    await pg.click('#rthPlayBtn', { timeout: 30000 }).catch(() => {}); await pg.click('#rthIntro .ri-skip', { timeout: 4000 }).catch(() => {});
    await pg.waitForFunction(() => !document.querySelector('#rthPlay:not(.out),#rthIntro:not(.out)'), null, { timeout: 30000 }).catch(() => {});
    await pg.waitForSelector('#accessCode', { state: 'visible', timeout: 30000 });
    await pg.fill('#accessCode', code); await pg.click('.cg-enter'); await pg.waitForTimeout(1500);
    res.codes[code] = await pg.evaluate(() => ({ gateGone: !document.getElementById('accessGate'), err: document.getElementById('accessErr')?.textContent || '' }));
    console.log(code, JSON.stringify(res.codes[code])); await ctx.close();
  }
}
fs.writeFileSync(`${OUT}/result_${MODE}.json`, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res).slice(0, 4000));
await b.close(); srv.close(); process.exit(0);
