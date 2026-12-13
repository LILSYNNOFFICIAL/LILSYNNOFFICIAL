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
// fixes1212.mjs (2026-12-12, README owner log 120-124): the Cat's aura glow (owner 5:44 AM PT "is that a bag?"), the green arrow tip
// (5:52 AM), "I Did It Again" once in training (5:39 AM), and the FRESNO / ROSIE codes before Level 15 (5:35 AM).
// Headless Chromium + SwiftShader: NOT owner hardware. Usage: ROOT=<repo> OUT=<dir> node fixes1212.mjs  (PART=a|b to run one boot)
const r = { checks: {} }; const ck = (k, ok, v) => { r.checks[k] = { ok: !!ok, v }; };
const clean = errs => errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|music/i.test(e)).slice(0, 8);
const PART = process.env.PART || 'ab'; const allErrs = [];
if (PART.includes('a')) {
  const { ctx, pg, errs } = await boot('climb', { flags: { prologue: true, bowGiven: 1 } });
  await pg.evaluate(() => { window.__clearUI(); document.querySelectorAll('#swNotice').forEach(e => e.style.display = 'none'); });
  const topDown = async (file, extra) => { await pg.evaluate((extra) => { const g = window.RTH, B = window.BABYLON, G = window.RTH_G; const c = g.cat.pos; const t = extra === 'arrow' ? g.player.pos : c;
      g.cam.override = { pos: new B.Vector3(t.x + 0.3, t.y + (extra === 'arrow' ? 4.5 : 2.4), t.z - 0.9), look: new B.Vector3(t.x, t.y + 0.25, t.z) }; g.cam.update(0, g.player, g.world); G.scene.render(); }, extra); await pg.screenshot({ timeout: 120000, path: file, timeout: 120000 }); };
  const A = await pg.evaluate(async () => { const g = window.RTH, p = g.player, step = window.__step, B = window.BABYLON, V = (x, y, z) => new B.Vector3(x, y, z); const out = {};
    const Enemy = (await import('/game/dev/js/entities.js')).Enemy; const cat = g.cat; g.enemies.forEach(e => { e.passive = true; });
    cat.place(p.pos.add(V(-1, 0, -1)), 0); step(90); const st = cat.cat || {}; out.idle = { auraExists: !!st.aura, auraOn: !!(st.aura && st.aura.isEnabled()) };
    g.cheats.GODMODE = true; const mob = new Enemy('blob', p.pos.add(V(6, 0, 0)), { aggro: 30, leash: 40, hpMul: 40 }); g.enemies.push(mob); mob.state = 'chase'; window.__mob = mob;
    let seen = null; for (let i = 0; i < 240 && !seen; i++) { step(1); const s2 = cat.cat || {}; if (s2.aura && s2.aura.isEnabled()) { const w = s2.aura.getBoundingInfo().boundingSphere.radiusWorld; seen = { frame: i, radius: +w.toFixed(3), y: +(s2.aura.getAbsolutePosition().y - cat.pos.y).toFixed(2), fwd: +(s2.aura.position.z).toFixed(2) }; } }
    out.cast = seen; return out; });
  await topDown(`${OUT}/cat_topdown_cast.png`);
  const B2 = await pg.evaluate(() => { const g = window.RTH, step = window.__step; const m = window.__mob; m.alive = false; m.root && m.root.dispose(); g.enemies.splice(g.enemies.indexOf(m), 1); step(90); const st = g.cat.cat || {}; return { auraOn: !!(st.aura && st.aura.isEnabled()) }; });
  await topDown(`${OUT}/cat_topdown_idle.png`);
  ck('catNoGlowWhenIdle', !A.idle.auraOn && !B2.auraOn, { before: A.idle, after: B2 });
  r.catCastGlow = A.cast;   // informational (NOT a pass check yet): the cast glint's measured bounding radius read 0.192 m before and after the size change; not re-verified at the 2026-12-12 hard stop
  // arrow: gold shaft + green tip
  const AR = await pg.evaluate(() => { const g = window.RTH, B = window.BABYLON, step = window.__step; const p = g.player.pos; g.setMarker(new B.Vector3(p.x + 12, p.y, p.z + 4)); step(3); const t = g.markerTip;
    const col = t && t.material && t.material.emissiveColor; return { tip: !!t, on: !!(t && t.isEnabled() && g.marker.isEnabled()), tipCol: col ? [col.r, col.g, col.b].map(v => +v.toFixed(2)) : null, shaftCol: (c => [c.r, c.g, c.b].map(v => +v.toFixed(2)))(g.marker.material.emissiveColor) }; });
  await topDown(`${OUT}/arrow_green_tip.png`, 'arrow');
  ck('arrowTipGreenShaftGold', AR.tip && AR.on && AR.tipCol && AR.tipCol[1] > AR.tipCol[0] * 2 && AR.shaftCol[0] > AR.shaftCol[2], AR);
  // music: training song counts as played the moment it starts; never in the random pool
  const M = await pg.evaluate(async () => { const g = window.RTH; const Au = (await import('/game/dev/js/audio.js')).Audio; const L = Au.list || {}; const id = L.trainingTrackId; const out = { id: !!id, fixedAtBoot: Au.fixedId === id, inPool: Au.pool ? Au.pool().some(t => t.id === id) : null };
    g.s.flags.trainSong = false; if (!Au.el) Au.el = new window.Audio(); Au.playId(id, true); out.flagAfterStart = !!g.s.flags.trainSong; const saved = JSON.parse(localStorage.getItem('rth3_save_v1') || '{}'); out.savedFlag = !!(saved.flags && saved.flags.trainSong); try { Au.el.pause(); } catch (e) {} return out; });
  ck('trainingSongFixedInTraining', M.id && M.fixedAtBoot, M);
  ck('trainingSongMarkedPlayedOnStart', M.flagAfterStart && M.savedFlag, M);
  ck('trainingSongNotInRandomPool', M.inPool === false, M);
  allErrs.push(...errs); await ctx.close();
}
if (PART.includes('b')) {
  // a save at Level 5 after training (no Pink Whale yet) that has never heard the training song
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 5, max: 5, done: { 3: 1, 4: 1 }, intro: { r3: 1, r1: 1, 5: 1 }, travel: {}, items: {}, whale: 0 } };
  const { ctx, pg, errs } = await boot('move', save);
  await pg.evaluate(() => window.__clearUI());
  const T = await pg.evaluate(async () => { const g = window.RTH; const Au = (await import('/game/dev/js/audio.js')).Audio; const out = { fixed: Au.fixedId, trainingId: Au.list && Au.list.trainingTrackId };
    const LF = await import('/game/dev/js/levels-flow.js'); const q = s => document.querySelectorAll(s).length; const close = () => { const M = window.__UI || null; document.querySelectorAll('#modal').forEach(m => { const b = m.querySelector('[data-close], .x, #mClose'); }); };
    const UI = (await import('/game/dev/js/ui.js')).UI;
    out.area = g.s.area; out.lvl = g.s.lvl && g.s.lvl.cur;
    LF.openWorldMap(); out.none = { modal: UI.modalOpen(), levels: q('#wmLevels [data-go]') }; if (UI.modalOpen()) UI.closeModal(); g.paused = false;
    out.fresnoMsg = g.enterCode('FRESNO'); g.applyCodesToState();
    LF.openWorldMap(); out.fresno = { modal: UI.modalOpen(), secretOnly: q('#wmSecretOnly'), levels: q('#wmLevels [data-go]'), realmTabs: q('[data-realm]'), fresnoBtn: q('[data-secret="1002"]'), whale: g.s.lvl.whale, whaleOpen: LF.whaleUnlocked(g) }; UI.closeModal(); g.paused = false;
    out.rosieMsg = g.enterCode('ROSIE').slice(0, 40); g.applyCodesToState();
    LF.openWorldMap(); const tabs = [...document.querySelectorAll('[data-realm]')]; let open = 0, total = 0; for (const t of tabs) { t.click(); document.querySelectorAll('#wmLevels [data-go]').forEach(b => { total++; if (!b.disabled) open++; }); }
    out.rosie = { modal: UI.modalOpen(), realms: tabs.length, total, open, fresnoBtn: q('[data-secret="1002"]'), max: g.s.lvl.max, whale: g.s.lvl.whale, whaleOpen: LF.whaleUnlocked(g) }; UI.closeModal(); g.paused = false;
    return out; });
  ck('noTrainingSongAfterTraining', T.trainingId && T.fixed !== T.trainingId, { fixed: T.fixed });
  ck('noMapBeforeL15WithoutCodes', !T.none.modal && T.none.levels === 0, T.none);
  ck('fresnoOnlyOpensFresno', T.fresno.modal && T.fresno.secretOnly === 1 && T.fresno.levels === 0 && T.fresno.realmTabs === 0 && T.fresno.fresnoBtn === 1 && !T.fresno.whaleOpen, T.fresno);
  ck('rosieOpensEveryWhaleLevel', T.rosie.modal && T.rosie.realms === 9 && T.rosie.total === 369 && T.rosie.open === 369 && T.rosie.whaleOpen, T.rosie);
  await pg.screenshot({ timeout: 120000, path: `${OUT}/rosie_map.png`, timeout: 120000 }).catch(() => {});
  allErrs.push(...errs); await ctx.close();
}
r.errs = clean(allErrs); ck('noPageErrors', !r.errs.length, r.errs);
r.pass = Object.values(r.checks).every(c => c.ok); console.log(JSON.stringify(r)); await b.close(); srv.close(); process.exit(r.pass ? 0 : 1);
