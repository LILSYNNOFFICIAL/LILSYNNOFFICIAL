// music208.mjs (README 208): music rules headless: training = I Did It Again once then random; last level = Rescue You (Acoustic) once then random; credits = Rescue You (loops); none of the 4 reserved songs in the rotation; every synced Drive track is. Direction only.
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
  if (process.env.XSETTINGS) await pg.addInitScript(x => { window.__vxSettings = x; }, JSON.parse(process.env.XSETTINGS));   // pass 2: e.g. '{"gfxSafe":1}' = start as a device that already lost its context once
  await pg.addInitScript(([hash, preset, save]) => { if (!sessionStorage.getItem('_init')) { sessionStorage.setItem('_init', '1'); localStorage.setItem('rth_access', hash); localStorage.setItem('rth3_settings_v1', JSON.stringify(Object.assign({ quality: preset }, window.__vxSettings || {}))); localStorage.setItem('rth3_save_v1', JSON.stringify(save)); sessionStorage.setItem('rth_autostart', 'continue'); } }, [HASH, PRESET, mkSave(lessonId === 'PROLOGUE' ? 'move' : lessonId, lessonId === 'portal' ? { flags: { prologue: true, bowGiven: 1 } } : lessonId === 'PROLOGUE' ? { flags: {} } : (saveOverride || {}))]);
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
const base = { area: 'level', trainingDone: true, level: 40, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true } };
const res = { label: LABEL }; const clean = e => e.filter(x => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|drive\.google|music play blocked|NotSupportedError|no supported source/i.test(x)).slice(0, 8);
const { ctx, pg, errs } = await boot('move', { flags: { prologue: true } });
try {
  res.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s; const Au = (await import('/game/dev/js/audio.js')).Audio; const L = Au.list; const out = {};
    const byId = id => (L.tracks.find(t => t.id === id) || {}).title; const ended = () => Au.el.dispatchEvent(new Event('ended'));
    out.titles = { title: byId(L.titleTrackId), training: byId(L.trainingTrackId), ending: byId(L.endingTrackId), credits: byId(L.creditsTrackId) };
    const pool = Au.pool().map(t => t.id), R = [L.titleTrackId, L.trainingTrackId, L.endingTrackId, L.creditsTrackId];
    out.tracks = L.tracks.length; out.pool = pool.length; out.reservedInPool = R.filter(id => pool.includes(id)).map(byId); out.newSongInPool = pool.includes('1iNiWxdxB0TUBUHML0wgnOeq6rDzsQoV7');
    // training: fixed at boot of a training save, locked until heard once, then random
    if (!Au.el) Au.el = new window.Audio(); out.trainFixedAtBoot = Au.fixedId === L.trainingTrackId;
    Au.playId(L.trainingTrackId, true); out.trainCurrent = Au.current && Au.current.title; out.trainLocked = Au.locked(); Au.next(); out.trainSkipBlocked = Au.current.id === L.trainingTrackId;
    Au.fixedId = null; ended(); out.afterTrain = Au.current && Au.current.title; out.afterTrainRandom = pool.includes(Au.current.id); out.trainSongFlag = !!s.flags.trainSong;
    // last level: Rescue You (Acoustic) once (locked), then random
    Au.playEnding(); out.endingCurrent = Au.current.title; out.endingLocked = Au.locked(); ended(); out.afterEnding = Au.current.title; out.afterEndingRandom = pool.includes(Au.current.id);
    // credits: Rescue You, locked, loops on 'ended'
    Au.playCredits(); out.creditsCurrent = Au.current.title; out.creditsLocked = Au.locked(); ended(); out.creditsLoops = Au.current.id === L.creditsTrackId; Au.endCredits && Au.endCredits();
    // random: 60 picks, no immediate repeats, never a reserved song
    let rep = 0, resv = 0, prev = null; Au.bag = []; Au.fixedId = null; Au.endingMode = false; for (let k = 0; k < 60; k++) { Au.next(true); const c = Au.current.id; if (c === prev) rep++; if (R.includes(c)) resv++; prev = c; }
    out.random60 = { repeats: rep, reserved: resv }; try { Au.el.pause(); } catch (e) {} return out; });
  // the finale concert uses the ending song (concert.js): read the source rule
  res.concertUsesEnding = /const id = trackId \|\| L\.endingTrackId/.test(fs.readFileSync(path.join(ROOT, 'game/dev/js/concert.js'), 'utf8'));
} catch (e) { res.error = String(e).slice(0, 400); }
res.errors = clean(errs); console.log(JSON.stringify(res)); try { await ctx.close(); } catch (e) {}
await b.close(); srv.close(); process.exit(0);
