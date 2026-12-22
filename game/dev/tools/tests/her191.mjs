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
  if (process.env.NG) await pg.addInitScript(() => { window.__ng = 1; });
  if (process.env.XSETTINGS) await pg.addInitScript(x => { window.__vxSettings = x; }, JSON.parse(process.env.XSETTINGS));   // pass 2: e.g. '{"gfxSafe":1}' = start as a device that already lost its context once
  await pg.addInitScript(([hash, preset, save]) => { if (!sessionStorage.getItem('_init')) { sessionStorage.setItem('_init', '1'); localStorage.setItem('rth_access', hash); localStorage.setItem('rth3_settings_v1', JSON.stringify(Object.assign({ quality: preset }, window.__vxSettings || {}))); if (!window.__ng) { localStorage.setItem('rth3_rosie_mode', '1'); localStorage.setItem('rth3_save_rosie_v1', JSON.stringify(save)); } else { localStorage.setItem('rth3_save_v1', JSON.stringify(save)); localStorage.setItem('rth3_codes_v1', JSON.stringify({ unlocked: [], toggles: {}, ngPlus: 1 })); } sessionStorage.setItem('rth_autostart', 'continue'); } }, [HASH, PRESET, mkSave(lessonId === 'PROLOGUE' ? 'move' : lessonId, lessonId === 'portal' ? { flags: { prologue: true, bowGiven: 1 } } : lessonId === 'PROLOGUE' ? { flags: {} } : (saveOverride || {}))]);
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

// README 191 (Hark 2026-12-19): Play as Her. usage: ROOT=... PORT=... node her191.mjs <label> <open|kit|finale>
const res = { label: LABEL, mode: MODE }; const clean = e => e.filter(x => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|drive\.google/i.test(x)).slice(0, 8);
if (MODE === 'open') {
  const { ctx, pg, errs } = await boot('PROLOGUE');
  try { await pg.waitForTimeout(1500);
    res.a = await pg.evaluate(async () => { const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = { lines: [], rosie: !!(await import('/game/dev/js/save.js')).Store.rosie };
      for (let k = 0; k < 160 && !g.s.flags.prologue; k++) { if (g.cut) { const c = g.cut; const st = c.cur; if (st && st.line && st.line[1]) out.lines.push(st.line[0] + ': ' + st.line[1].slice(0, 70)); if (st && st.act) {} c.advance && c.advance(); c.t = 99; } window.__step(6); await sleep(30); }
      out.prologue = !!g.s.flags.prologue; out.glasses = !!g.s.flags.hasGlasses; const him = g.story.A.GIRL; out.eyes = !!(him._hisEyes && !him._hisEyes.isDisposed() && him._hisEyes.isEnabled()); out.lessons = g.story.list.map(l => l.obj).slice(0, 3); return out; });
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); console.log(JSON.stringify(res)); try { await ctx.close(); } catch (e) {}
}
if (MODE === 'ng') {
  const { ctx, pg, errs } = await boot('PROLOGUE');
  try { await pg.waitForTimeout(1500);
    res.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = { lines: [], ng: !!(await import('/game/dev/js/save.js')).Store.codes.ngPlus };
      const skip = async n => { for (let k = 0; k < n; k++) { if (g.cut) { const c = g.cut; const st = c.cur; if (st && st.line && st.line[1]) out.lines.push(st.line[0] + ': ' + st.line[1].slice(0, 50)); c.advance && c.advance(); c.t = 99; } window.__step(6); await sleep(30); } };
      for (let k = 0; k < 120 && !s.flags.ngChase; k++) await skip(1); out.chase = !!s.flags.ngChase; out.dragonSeen = !!(g.actors.DRAGON);
      window.__step(200); const h0 = s.hearts; for (let k = 0; k < 60; k++) window.__step(20); out.hurt = h0 - s.hearts; out.girlDist = +(BABYLON.Vector3.Distance(g.story.girl.pos, g.player.pos)).toFixed(1);
      s.hearts = s.maxHearts; for (let k = 0; k < 6; k++) { g.story.girl.place(g.player.pos.add(new BABYLON.Vector3(0, 0, 3))); g.cool.strike = 0; g.strike(); window.__step(2); }
      out.hits = s.ngHits; for (let k = 0; k < 160 && s.flags.ngChase; k++) await skip(1); out.calm = !s.flags.ngChase && !!s.flags.ngDone; out.bowGiven = !!s.flags.bowGiven; out.wish = !!s.flags.wish; out.tail = out.lines.slice(-4); return out; });
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); console.log(JSON.stringify(res)); try { await ctx.close(); } catch (e) {}
}
if (MODE === 'kit') {
  const { ctx, pg, errs } = await boot('move', { level: 22, trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true } });
  try { await pg.waitForTimeout(1500);
    res.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s; const out = {}; await new Promise(r => setTimeout(r, 2500)); window.__step(200);
      out.weapons = Object.keys(s.weapons); out.cards = s.cards.filter(c => ['arcanearrow','starburst','moonheal','musicheal','singaoe','ultimatevocal','harmony','sonic'].includes(c)); out.weapon = s.weapon;
      s.weapon = 'notes'; g.cool.strike = 0; g.strike(); out.shove = true; s.mana = 99; s.hearts = 1; s.maxHearts = 5; g.cool = {}; g.useCard('moonheal'); out.healed = s.hearts; g.useCard('starburst'); g.useCard('ultimatevocal'); out.mana = s.mana;
      return out; });
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); console.log(JSON.stringify(res)); try { await ctx.close(); } catch (e) {}
}
if (MODE === 'finale') {
  const save = { area: 'level', trainingDone: true, level: 40, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 369, max: 369, done: {}, intro: { r9: 1, 369: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save);
  try { await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    res.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = { lines: [] }; g.cheats.GODMODE = true; g.toTitle = () => {};
      const H = await import('/game/dev/js/hearts.js'); for (const a of H.heartAreas()) for (const id of a.ids) s.collected[id] = 1;
      const skipCuts = async () => { for (let k = 0; k < 60; k++) { if (g.cut) { const c = g.cut; const st = c.cur; if (st && st.line && st.line[1]) out.lines.push(st.line[0] + ': ' + st.line[1].slice(0, 56)); c.skip(); } window.__step(2); await sleep(25); } };
      const it = () => g.interactables.find(i => i.id === 'boss'); it().action(); await sleep(400); await skipCuts(); out.mirrorName = g.boss && g.boss.name;
      let b = g.boss; for (let k = 0; k < 6 && b.state !== 'done'; k++) { b.state = 'stagger'; b.stagger = 5; b.hp = 0.5; b.onHit(5, {}); window.__step(100); await sleep(20); }
      await sleep(500); await skipCuts(); return out; });
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); console.log(JSON.stringify(res)); try { await ctx.close(); } catch (e) {}
}

// README 205 (Hark 2026-12-21): NG+ end of training, she and the Dragon go through the black portal. NG=1 ... node her191.mjs <label> ngportal
if (MODE === 'ngportal') {
  const { ctx, pg, errs } = await boot('move', { flags: { prologue: true, bowGiven: 1, ngOpen: 1, ngDone: 1, trainSong: true } });
  try { await pg.waitForTimeout(1500);
    res.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, st = g.story, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = { lines: [], ng: !!(await import('/game/dev/js/save.js')).Store.codes.ngPlus };
      let duck = 0, dragonOn = 0, herOnDragon = 0; const p = st.portalScene(); let done = false; p.then(() => { done = true; }, e => { out.err = String(e).slice(0, 200); done = true; });
      for (let k = 0; k < 200 && !done; k++) { if (g.cut) { const c = g.cut; const cs = c.cur; if (cs && cs.line && cs.line[1]) { const L = cs.line[0] + ': ' + cs.line[1].slice(0, 60); if (out.lines[out.lines.length - 1] !== L) out.lines.push(L); }
          const D = st.A.DRAGON; if (D.pivot.isEnabled && D.pivot.isEnabled()) dragonOn++; if (D.pivot.isEnabled && D.pivot.isEnabled() && st.girl.a.pivot.position.y > D.pivot.position.y + 1) herOnDragon++; if (st.duck) duck++;
          if (c.t !== undefined && cs && cs.dur) c.t = Math.max(c.t, 0); if (cs && !cs.dur) { c.advance && c.advance(); } } window.__step(12); await sleep(20); }
      out.done = done; out.duck = duck; out.dragonOn = dragonOn; out.herOnDragon = herOnDragon; out.portalBlack = !!s.flags.portalBlack; out.ngPortal = !!s.flags.ngPortal; out.portalState = g.world.portal && g.world.portal.state;
      out.girlHidden = !st.girl.a.pivot.isEnabled(); out.cello = !!(g.interactables || []).find(i => i.id === 'playCello'); out.obj = (document.querySelector('#objective, .objective') || {}).textContent || ''; return out; });
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); console.log(JSON.stringify(res)); try { await ctx.close(); } catch (e) {}
}
await b.close(); srv.close(); process.exit(0);
