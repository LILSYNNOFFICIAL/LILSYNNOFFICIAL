// mansion.mjs (2026-12-12, owner 5:40-5:43 AM PT: the training house as a Croft-scale mansion "with hidden stuff and unlockables").
// Proves: the farmhouse back door -> glass gallery -> Grand Foyer -> double stair -> landing -> master bedroom -> attic ladder path is
// walkable (no collider blocks it, the floor heights are right); every one of the 5 secret ways opens from its trigger (silver book,
// weight rack, salon embers + hearth lift down to the vault and back, the pool-bottom tile by diving onto it, the attic cord + ladder);
// each reward emits g.emit('unlock', { kind, id }) once (gear / mount / skill / costume); Star Notes count and pay out at 5 and 10;
// a manor secret completes the 'secret' training lesson; secrets / notes / rewards survive a reload; interiors are culled outside.
// MODE=perf only measures (works on the old house too, for a baseline). Headless Chromium + SwiftShader: NOT owner hardware.
// usage: ROOT=<repo root> PORT=8101 [MODE=perf] [OUT=dir] node mansion.mjs
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const PORT = +(process.env.PORT || 8101); const MODE = process.env.MODE || 'all';
const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360); const OUT = process.env.OUT || 'shots/mansion'; fs.mkdirSync(OUT, { recursive: true });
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
  try { await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.world && window.RTH.player, null, { timeout: 180000 }); } catch (e) { await pg.screenshot({ path: `${OUT}/bootfail.png` }).catch(() => {}); const txt = await pg.evaluate(() => document.body.innerText.slice(0, 400)).catch(() => ''); console.log(JSON.stringify({ bootFail: true, txt, errs, state: await pg.evaluate(() => window.RTH && window.RTH.state) })); process.exit(2); }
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
const r = { checks: {}, perf: {} }; const ck = (k, ok, v) => { r.checks[k] = { ok: !!ok, v }; };
const clean = errs => errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|no offline button/i.test(e)).slice(0, 8);
const shot = async (pg, name) => { await pg.evaluate(() => window.RTH_G.scene.render()); await pg.screenshot({ path: `${OUT}/${name}.png` }); };

const { ctx, pg, errs } = await boot(mkSave('secret')); if (process.env.DUMP) await pg.evaluate(() => { window.__DUMP = 1; });
await pg.evaluate(() => window.__clearUI());
// ---------- perf at fixed spots (same spots work on the old house) ----------
const SPOTS = { outsideFront: [0, 0, -9, Math.PI], greatRoom: [-1.6, 0.37, -24, Math.PI / 2], behindHouse: [6.4, 0, -36, Math.PI],
  foyer: [6.4, 0.37, -48, Math.PI], pool: [6.4 + 14, 0.37, -46 - 17.5, Math.PI], landing: [6.4, 4.57, -46 - 14, 0], library: [6.4 - 14, 0.37, -46 - 12, Math.PI],
  foyerOut: [6.4, 0.37, -46 - 9, 0], outsideAgain: [0, 0, -9, Math.PI], landingAgain: [6.4, 4.57, -46 - 14, 0], landingBack: [6.4, 4.57, -46 - 14, Math.PI], landingSide: [6.4 - 4, 4.57, -46 - 14, Math.PI / 2] };
const hasManor = await pg.evaluate(() => !!window.RTH.world.manor);
for (const [k, [x, y, z, yaw]] of Object.entries(SPOTS)) { if (process.env.SPOTS && !process.env.SPOTS.split(',').includes(k)) continue; if (!hasManor && /foyer|pool|landing|library/.test(k)) continue;
  r.perf[k] = await pg.evaluate(([x, y, z, yaw]) => { window.__tp(x, y, z, yaw); window.__step(15); const mm = window.RTH.world.manor; if (mm) { mm.visibility(); if (mm.shellCull) mm.shellCull(); } const out = window.__perf();
    // shell cull (owner log 141): same frame with the cull off; popPx = share of pixels that differ (0 = nothing visible was culled)
    if (mm && mm.shellCull) { const gl = window.RTH_G.engine._gl, W = gl.drawingBufferWidth, H = gl.drawingBufferHeight; const grab = () => { window.RTH_G.scene.render(); const a = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, a); return a; };
      { const cp = window.RTH_G.scene.activeCamera.globalPosition, o = mm.origin; out.camLocal = [+(cp.x - o.x).toFixed(1), +cp.y.toFixed(1), +(cp.z - o.z).toFixed(1)]; } out.culled = mm.shellCulled(); const on = grab(); const on2 = grab(); mm.shellCullOff = true; mm.shellCull(); const off = grab(); const pOff = window.__perf(); mm.shellCullOff = false; mm.shellCull();
      let d = 0; for (let i = 0; i < on.length; i += 4) if (Math.abs(on[i] - off[i]) > 24 || Math.abs(on[i + 1] - off[i + 1]) > 24 || Math.abs(on[i + 2] - off[i + 2]) > 24) d++;
      let dn = 0; for (let i = 0; i < on.length; i += 4) if (Math.abs(on[i] - on2[i]) > 24 || Math.abs(on[i + 1] - on2[i + 1]) > 24 || Math.abs(on[i + 2] - on2[i + 2]) > 24) dn++;
      out.popPx = +(d / (W * H)).toFixed(5); out.noisePx = +(dn / (W * H)).toFixed(5); /* same frame twice with the cull on: animation noise floor */ out.drawCullOff = pOff.draw; out.activeCullOff = pOff.active; }
    return out; }, [x, y, z, yaw]);
  await shot(pg, 'perf_' + k); if (process.env.POPSHOT) { await pg.evaluate(() => { const mm = window.RTH.world.manor; mm.shellCullOff = true; mm.shellCull(); }); await shot(pg, 'perf_' + k + '_cullOff'); await pg.evaluate(() => { const mm = window.RTH.world.manor; mm.shellCullOff = false; mm.shellCull(); }); } }
if (hasManor) r.manorStatic = await pg.evaluate(() => { const m = window.RTH.world.manor; const sc = window.RTH_G.scene; const all = sc.meshes.filter(x => /^manor_/.test(x.name)); return { staticMeshes: m.meshCount, tris: m.tris, groups: Object.fromEntries(Object.entries(m.groups).map(([k, v]) => [k, v.length])), totalManorMeshes: all.length }; });
if (MODE === 'perf' || !hasManor) { r.errs = clean(errs); console.log(JSON.stringify(r)); await ctx.close(); await b.close(); srv.close(); process.exit(0); }

// ---------- the walk: farmhouse -> gallery -> foyer -> stair -> landing -> master -> (attic later) ----------
const walk = await pg.evaluate(() => {
  const g = window.RTH, w = g.world, B = window.BABYLON; const out = { blocked: [], floor: [] };
  const seg = (a, b_, yExp, label) => { const n = Math.ceil(Math.hypot(b_[0] - a[0], b_[1] - a[1]) / 0.25); let y = yExp(0);
    for (let i = 0; i <= n; i++) { const t = i / n; const x = a[0] + (b_[0] - a[0]) * t, z = a[1] + (b_[1] - a[1]) * t; const gy = w.groundAt(x, z, y + 0.05); if (Math.abs(gy - yExp(t)) > 0.3) out.floor.push([label, +x.toFixed(2), +z.toFixed(2), +gy.toFixed(2), +yExp(t).toFixed(2)]); y = gy;
      const p = new B.Vector3(x, y, z); w.collide(p, 0.35, y); const d = Math.hypot(p.x - x, p.z - z); if (d > 0.05) out.blocked.push([label, +x.toFixed(2), +z.toFixed(2), +d.toFixed(2)]); } };
  const FL = 0.37, U = 4.57, RF = 8.77, OX = 6.4, OZ = -46;
  seg([4, -26], [6.4, -30], () => FL, 'greatRoom');
  seg([6.4, -30], [6.4, -36], () => FL, 'backDoor');
  seg([6.4, -36], [6.4, -46 + 1.0], () => FL, 'gallery');
  seg([6.4, -46 + 1.0], [6.4, OZ - 2], () => FL, 'frontDoor'); seg([OX, OZ - 2], [OX + 4.8, OZ - 1.0], () => FL, 'foyerToStair'); seg([OX + 4.8, OZ - 1.0], [OX + 6, OZ - 1.0], () => FL, 'stairFront'); seg([OX + 6, OZ - 1.0], [OX + 6, OZ - 1.75], () => FL, 'stairFoot');   // was one diagonal that cut outside the front wall
  seg([OX + 6, OZ - 1.75], [OX + 6, OZ - 12.15], t => FL + (U - FL) * Math.max(0, Math.min(1, (t * 10.4 - 0.05) / 10.5)), 'eastFlight');
  seg([OX + 6, OZ - 12.4], [OX + 6, OZ - 14], () => U, 'landingTop');
  seg([OX + 6, OZ - 14], [OX - 6.3, OZ - 14], () => U, 'landing');
  seg([OX - 6.3, OZ - 14], [OX - 12, OZ - 14], () => U, 'masterDoor');
  seg([OX - 12, OZ - 14], [OX - 12, OZ - 4.6], () => U, 'master');
  seg([OX + 2.5, OZ - 3], [OX + 2.5, OZ - 15.35], () => FL, 'foyerFloor'); seg([OX + 2.5, OZ - 15.35], [OX, OZ - 15.35], () => FL, 'aroundConsole');
  seg([OX, OZ - 15.35], [OX, OZ - 20], () => FL, 'toDining');   // the console table sits at lx 0, lz -14.4
  seg([OX, OZ - 20], [OX - 4.4, OZ - 20], () => FL, 'diningW'); seg([OX - 4.4, OZ - 20], [OX - 4.4, OZ - 24.9], () => FL, 'diningWS'); seg([OX - 4.4, OZ - 24.9], [OX - 6.8, OZ - 24.9], () => FL, 'diningToGym');   // the heavy bag hangs at lx -7.5 just inside the gym door
  seg([OX, OZ - 20], [OX + 4.4, OZ - 20], () => FL, 'diningE'); seg([OX + 4.4, OZ - 20], [OX + 4.4, OZ - 24.9], () => FL, 'diningES'); seg([OX + 4.4, OZ - 24.9], [OX + 8, OZ - 24.9], () => FL, 'diningToPool');   // around the dining table (lx -2.5..2.5)   // side doors are at lz -26.4..-23.4   // was lx 10: inside the pool basin
  seg([OX - 3, OZ - 13.9], [OX - 10, OZ - 13.9], () => FL, 'foyerToLibraryDoor'); seg([OX + 3, OZ - 13.9], [OX + 10, OZ - 13.9], () => FL, 'foyerToSalon');   // side doors moved behind the stairs (lz -15.2..-12.6)
  return out; });
ck('walkPathClear', !walk.blocked.length, walk.blocked.filter((x, i, a) => i === 0 || a[i - 1][0] !== x[0]).slice(0, 12));   // first blocked point of each segment
ck('walkFloorsRight', !walk.floor.length, walk.floor.slice(0, 8));
// stand in each room for a screenshot (and to see that rooms switch on)
const ROOMS = { foyerWide: [6.4, 0.37, -47.5, Math.PI], gallery: [6.4, 0.37, -38, Math.PI], salon: [6.4 + 9, 0.37, -46 - 4, Math.PI * 0.75], gym: [6.4 - 8, 0.37, -46 - 24, -Math.PI / 2], dining: [6.4, 0.37, -46 - 18, Math.PI],
  master: [6.4 - 10, 4.57, -46 - 6, -Math.PI * 0.6], trophy: [6.4 - 10, 4.57, -46 - 17, Math.PI], sun: [6.4 + 3, 4.57, -46 - 18, Math.PI * 0.6], exteriorBack: [6.4, 0, -46 + 14, Math.PI] };
r.rooms = {};
for (const [k, [x, y, z, yaw]] of Object.entries(ROOMS)) { r.rooms[k] = await pg.evaluate(([x, y, z, yaw]) => { window.__tp(x, y, z, yaw); window.RTH.world.manor.visibility(); window.__step(5); return { on: window.RTH.world.manor.enabledRooms(), y: +window.RTH.player.pos.y.toFixed(2) }; }, [x, y, z, yaw]); await shot(pg, 'room_' + k); }
ck('outsideInteriorsOff', (await pg.evaluate(() => { window.__tp(0, 0, -9, Math.PI); window.RTH.world.manor.visibility(); return window.RTH.world.manor.enabledRooms().length; })) === 0, 'rooms on at the garden');

// ---------- secrets + rewards ----------
const S = await pg.evaluate(async () => {
  const g = window.RTH, w = g.world, m = w.manor, step = window.__step, out = { unlocks: [], steps: {} }; const O = m.origin;
  window.__unl = out.unlocks; g.on('unlock', e => window.__unl.push(e.kind + ':' + e.id));
  const act = (id) => { const it = g.interactables.find(i => i.id === id); if (!it) return 'missing:' + id; if (!it.enabled()) return 'disabled:' + id; it.action(); return 'ok'; };
  const tpL = (lx, y, lz, yaw = 0) => window.__tp(O.x + lx, y, O.z + lz, yaw);
  out.lessonBefore = g.s.lessonId || null; const L = g.story && g.story.cur ? g.story.cur.id : null; out.curLesson = L;
  // 1 bookcase -> Hidden Study -> Bassline Coat
  tpL(-18.6, 0.37, -14.4); out.steps.bookcase = act('mdoor_bookcase'); step(130); out.steps.bookcaseOpen = m.doors.bookcase.open;
  tpL(-19.4, 0.37, -15.2); for (let i = 0; i < 60; i++) { g.player.pos.z -= 0.06; step(1); } out.steps.inStudy = +(g.player.pos.z - O.z).toFixed(2);
  tpL(-18.6, 0.37, -19.6); out.steps.coat = act('mreward_bassline'); step(10);
  // 2 weight rack -> Mirror Closet -> Fader Gloves
  tpL(-17.3, 0.37, -36.0); out.steps.rack = act('mdoor_rack'); step(120); tpL(-20.3, 0.37, -35.6); out.steps.gloves = act('mreward_fadergloves'); step(10);
  // 3 salon embers -> hearth lift -> Vault (Soul Siphon + Tempo Kicks) -> ride back up
  tpL(19.8, 0.37, -8.0); out.steps.hearth = act('mdoor_hearth'); step(100); out.steps.liftOn = m.lift.on;
  tpL(21.25, 0.6, -8.0); let minY = 99; for (let i = 0; i < 360; i++) { step(1); minY = Math.min(minY, g.player.pos.y); } out.steps.liftDownY = +minY.toFixed(2);
  out.steps.inVaultStorey = m.enabledRooms().includes('vault');
  tpL(16.8, -3.6, -9.6); out.steps.siphon = act('mreward_soulsiphon'); tpL(19.6, -3.6, -11.6); out.steps.kicks = act('mreward_tempokicks'); step(5);
  window.__shotVault = 1;
  return out; });
await pg.evaluate(() => { const m = window.RTH.world.manor; window.__tp(m.origin.x + 18.5, -3.6, m.origin.z - 6, Math.PI * 0.9); m.visibility(); }); await shot(pg, 'secret_vault');
const S2 = await pg.evaluate(async () => {
  const g = window.RTH, m = g.world.manor, step = window.__step, out = { steps: {} }; const O = m.origin; const tpL = (lx, y, lz, yaw = 0) => window.__tp(O.x + lx, y, O.z + lz, yaw);
  const act = (id) => { const it = g.interactables.find(i => i.id === id); if (!it) return 'missing:' + id; if (!it.enabled()) return 'disabled:' + id; it.action(); return 'ok'; };
  // ride back up: stand on the plate at the bottom
  tpL(21.25, -3.6, -8.0); let maxY = -99; for (let i = 0; i < 660; i++) { step(1); maxY = Math.max(maxY, g.player.pos.y); } out.steps.liftUpY = +maxY.toFixed(2);
  // 4 pool tile: dive onto it -> gate slides -> Moon Grotto -> Woofer Glider
  tpL(17.6, 0.12, -33.6); g.player.pos.y = -2.4; step(3); for (let i = 0; i < 30; i++) { g.player.pos.y = Math.min(g.player.pos.y, -2.3); step(1); }
  out.steps.poolGate = m.isOpen('poolgate'); step(150); out.steps.gateOpen = m.doors.poolgate.open;
  tpL(19.2, 0.37, -37.0); for (let i = 0; i < 60; i++) { g.player.pos.z -= 0.05; step(1); } out.steps.inGrotto = +(g.player.pos.z - O.z).toFixed(2);
  tpL(19.25, 0.37, -40.2); out.steps.mount = act('mreward_wooferglider'); step(5);
  // 5 attic cord -> ladder -> attic -> Reverb Crown
  tpL(-12.0, 4.57, -5.4, Math.PI); out.steps.attic = act('mdoor_attic'); step(150); out.steps.atticOpen = m.doors.attic.open;
  const w = g.world; out.steps.ladderTop = +w.groundAt(O.x - 12, O.z - 9.5, 8.6).toFixed(2); out.steps.ladderMid = +w.groundAt(O.x - 12, O.z - 7.3, 6.8).toFixed(2);
  tpL(-12.0, 4.57, -5.0, Math.PI); for (let i = 0; i < 120; i++) { g.player.pos.z -= 0.045; step(1); } out.steps.climbY = +g.player.pos.y.toFixed(2);
  tpL(-10.5, 8.77, -3.4); out.steps.crown = act('mreward_reverbcrown'); step(5);
  // Star Notes: visit each
  const before = Object.keys(g.s.manor.notes).length; for (const q of m.notes) { window.__tp(O.x + q[0] + 0.3, Math.max(q[1] - 1.2, -2.6), O.z + q[2] + 0.3); g.player.pos.y = q[1] - 1.1; m.visibility(); step(1); g.player.pos.y = q[1] - 1.1; step(1); }
  out.notesLeft = m.notes.map((q, i) => i).filter(i => !g.s.manor.notes[i]);
  out.notes = Object.keys(g.s.manor.notes).length - before;
  out.secrets = Object.keys(g.s.manor.secrets).sort(); out.rewards = Object.keys(g.s.manor.rewards).sort();
  out.lessonDone = (() => { try { const st = g.story; const ls = st.lessons ? st.lessons() : []; const sec = ls.find(l => l.id === 'secret'); return sec ? sec.check() : 'no lesson'; } catch (e) { return 'err ' + e.message; } })();
  g.save(); out.saved = JSON.parse(localStorage.getItem('rth3_save_v1') || '{}').manor || null;
  return out; });
await pg.evaluate(() => { const m = window.RTH.world.manor; window.__tp(m.origin.x + 19.2, 0.37, m.origin.z - 36.5, Math.PI); m.visibility(); }); await shot(pg, 'secret_grotto');
await pg.evaluate(() => { const m = window.RTH.world.manor; window.__tp(m.origin.x - 14, 8.77, m.origin.z - 6, -Math.PI / 2); m.visibility(); }); await shot(pg, 'secret_attic');
await pg.evaluate(() => { const m = window.RTH.world.manor; window.__tp(m.origin.x - 12, 4.57, m.origin.z - 3.2, Math.PI); m.visibility(); }); await shot(pg, 'secret_ladder');
r.S = S; r.S2 = S2;
const U = await pg.evaluate(() => window.__unl.concat()); S.unlocks = U; // events seen this session (S listener stays attached)
const all = await pg.evaluate(() => null);
ck('bookcaseOpensStudy', S.steps.bookcase === 'ok' && S.steps.bookcaseOpen && S.steps.inStudy < -16.3, S.steps);
ck('rackOpensCloset', S.steps.rack === 'ok' && S.steps.gloves === 'ok', S.steps);
ck('hearthLiftDownToVault', S.steps.hearth === 'ok' && S.steps.liftOn && S.steps.liftDownY < -3.4 && S.steps.inVaultStorey, S.steps);
ck('liftBackUp', S2.steps.liftUpY > 0.3, S2.steps.liftUpY);
ck('poolTileOpensGrotto', S2.steps.poolGate && S2.steps.gateOpen && S2.steps.inGrotto < -38.4 && S2.steps.mount === 'ok', S2.steps);
ck('atticCordLadder', S2.steps.attic === 'ok' && S2.steps.atticOpen && S2.steps.ladderTop > 8.5 && S2.steps.ladderMid > 5 && S2.steps.climbY > 7 && S2.steps.crown === 'ok', S2.steps);
ck('starNotesAll10', !S2.notesLeft.length, { visited: S2.notes, left: S2.notesLeft });
const evs = await pg.evaluate(() => null);
r.unlockEvents = S.unlocks;
const want = ['gear:bassline', 'gear:fadergloves', 'skill:soulsiphon', 'gear:tempokicks', 'mount:wooferglider', 'gear:reverbcrown', 'costume:encorehalo', 'gear:metronome'];
ck('unlockEventsEachOnce', want.every(k => S.unlocks.filter(x => x === k).length === 1) && S.unlocks.length === want.length, S.unlocks);
ck('secretLessonCountsManor', S2.lessonDone === true, S2.lessonDone);
ck('savedInSaveFile', S2.saved && Object.keys(S2.saved.secrets).length === 5 && Object.keys(S2.saved.notes).length === 10 && Object.keys(S2.saved.rewards).length === 8, S2.saved && { s: Object.keys(S2.saved.secrets), n: Object.keys(S2.saved.notes).length, r: Object.keys(S2.saved.rewards) });
r.errs1 = clean(errs);
// ---------- reload: everything stays found and open, no second unlock toast-event for rewards already in s.unlocks ----------
const pg2 = await ctx.newPage(); const errs2 = []; pg2.on('pageerror', e => errs2.push('pageerror: ' + e.message));
await pg2.route(/supabase\.co|vendor\/supabase|jsdelivr|unpkg|googleapis|drive\.google/, rr => rr.abort());
await pg2.addInitScript(() => { sessionStorage.setItem('rth_autostart', 'continue'); });
console.log('PRE_RELOAD ' + JSON.stringify(r.checks));
await pg.close();
await pg2.goto(`http://localhost:${PORT}/game/dev/index.html`, { timeout: 180000 }); try { await pg2.waitForSelector('[data-offline]', { timeout: 60000 }); await pg2.click('[data-offline]'); } catch (e) {}
await pg2.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.world && window.RTH.world.manor, null, { timeout: 180000 }); await pg2.waitForTimeout(2500);
const R2 = await pg2.evaluate(() => { const m = window.RTH.world.manor; return { open: ['bookcase', 'rack', 'hearth', 'poolgate', 'attic'].map(n => m.doors[n].open), interactsLeft: window.RTH.interactables.filter(i => /^mdoor_|^mreward_/.test(i.id)).map(i => i.id), notesShown: m.notes.length - Object.keys(window.RTH.s.manor.notes).length }; });
ck('reloadKeepsSecrets', R2.open.every(Boolean) && !R2.interactsLeft.length && R2.notesShown === 0, R2);
r.errs = clean(errs.concat(errs2)); ck('noPageErrors', !r.errs.length, r.errs);
r.pass = Object.values(r.checks).every(c => c.ok); console.log(JSON.stringify(r)); await ctx.close(); await b.close(); srv.close(); process.exit(r.pass ? 0 : 1);
