// test183.mjs (README 206): in-play checks for README 183: the Sunken guardian fragments lines (L185) and Second Wind from the Pink Whale fountain. Headless SwiftShader = direction only.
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
// README 206 (Hark 2026-12-21): in-play probes for README 183. usage: ROOT=... PORT=... node test183.mjs <label> guardian|wind
const res = { label: LABEL, mode: MODE }; const clean = e => e.filter(x => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|drive\.google/i.test(x)).slice(0, 8);
const base = { area: 'level', trainingDone: true, level: 40, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true } };
const skipCuts = `async (out, n = 300) => { const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)); for (let k = 0; k < n && g.cut; k++) { const c = g.cut, st = c.cur; if (st && st.line && st.line[1]) { const L = st.line[0] + ': ' + st.line[1].slice(0, 200); if (out.lines[out.lines.length - 1] !== L) out.lines.push(L); } c.advance && c.advance(); c.t = 99; window.__step(3); await sleep(15); } }`;
if (MODE === 'guardian') {
  const save = Object.assign({}, base, { level: 60, lvl: { cur: 185, max: 185, done: {}, intro: { r5: 1, 185: 1 }, travel: {}, items: {}, whale: 1 } });
  const { ctx, pg, errs } = await boot('move', save);
  try { await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    res.a = await pg.evaluate(async (sk) => { const skip = eval(sk); const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = { lines: [], n: g.world.levelSpec.n }; g.cheats.GODMODE = true;
      for (let k = 0; k < 5; k++) { const b = document.getElementById('clsLater'); if (b) b.click(); window.__step(2); await sleep(50); } out.obj = g.world.levelSpec.obj; out.bossInteract = !!g.interactables.find(i => i.id === 'boss'); const it = g.interactables.find(i => i.id === 'sunkenGuardian'); out.talk = !!it; out.ally = !!(g._guardian && g._guardian.pivot); if (!it) return out; const syn0 = s.syn;
      g.player.teleport(it.pos.add(new BABYLON.Vector3(-2, 0, -2))); window.__step(10); const pr = it.action(); window.__c0 = g.cut; pr && pr.catch && pr.catch(e => { out.err = String(e && e.stack || e).slice(0, 300); }); window.__step(2); await skip(out); out.cutAfter = !!g.cut; if (g.cut) { const U = (await import('/game/dev/js/ui.js')).UI; out.dbg = { i: g.cut.i, t: g.cut.t, rev: U.csReviewing && U.csReviewing(), st: g.state, modal: U.modalOpen(), mtxt: (document.querySelector('#panel') || {}).textContent ? document.querySelector('#panel').textContent.slice(0, 160) : '' }; } window.__step(20); await sleep(200);
      out.flag = !!s.flags.sunkenFrag; out.syn = s.syn - syn0; it.action(); window.__step(2); await skip({ lines: [] }); window.__step(10); out.synAfter2 = s.syn - syn0;
      // shot of the ally beside the arena
      const sc = window.RTH_G.scene, c = sc.activeCamera, q = g._guardian.pivot.position; document.querySelectorAll('.toast').forEach(e => e.remove()); c.position.set(q.x - 6, q.y + 3.5, q.z - 6); c.setTarget(new BABYLON.Vector3(q.x, q.y + 1.4, q.z)); sc.render(); sc.render();
      out.fragments = out.lines.some(l => /UNDERWATER GUARDIAN: .*fragments/.test(l)); out.reply = out.lines.some(l => /^LIL SYNN: Fragments of what/.test(l)); return out; }, skipCuts);
    await pg.screenshot({ path: `${OUT}/sunken_guardian.png`, timeout: 120000 }).catch(() => {});
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); console.log(JSON.stringify(res)); try { await ctx.close(); } catch (e) {}
}
if (MODE === 'wind') {
  const save = Object.assign({}, base, { level: 30, lvl: { cur: 20, max: 20, done: { 19: 1 }, intro: { 20: 1 }, travel: {}, items: {}, whale: 1, whaleReal: 1 } });
  const { ctx, pg, errs } = await boot('move', save);
  try { await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    res.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = {}; const St = (await import('/game/dev/js/status.js')).Status;
      const H = await import('/game/dev/js/whalehub.js'); out.boarded = await H.boardWhale(g); await sleep(700); for (let j = 0; j < 20 && g.cut; j++) { g.cut.skip && g.cut.skip(); window.__step(2); } window.__step(30);
      const f = g.interactables.find(i => i.id === 'whFountain'); out.fountain = !!f; if (!f) return out; s.hearts = 1; f.action(); await sleep(600); window.__step(5);
      out.healed = s.hearts === s.maxHearts; out.hasWind = St.has(g.player, 'secondwind'); out.toast = [...document.querySelectorAll('.toast')].map(e => e.textContent).filter(t => /Second Wind/.test(t)).slice(0, 1)[0] || '';
      // a real fall: hurt him down to 0 (inv cleared, no cheats) -> Second Wind stands him up at 1 heart, once
      g.cheats.GODMODE = false; g.cheats.INFINITEHEARTS = false; s.revives = 0; s.hearts = 0.5; g.player.inv = 0; const r1 = g.hurt(1, g.player.pos.add(new BABYLON.Vector3(1, 0, 0)), 'melee'); await sleep(200); window.__step(5);
      out.hurtApplied = r1; out.afterFall = s.hearts; out.windUsed = !St.has(g.player, 'secondwind'); out.frozen = !!g.player.frozen;
      // second fall: no wind left -> the normal 'You faded' path (not a second free stand-up)
      s.hearts = 0.5; g.player.inv = 0; g.hurt(1, g.player.pos.add(new BABYLON.Vector3(1, 0, 0)), 'melee'); await sleep(300); out.secondFallFaded = !!g.player.frozen || s.hearts === s.maxHearts; return out; });
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); console.log(JSON.stringify(res)); try { await ctx.close(); } catch (e) {}
}
await b.close(); srv.close(); process.exit(0);
