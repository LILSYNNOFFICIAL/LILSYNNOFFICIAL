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
// AUDIT 2026-12-18 (Hark): codes change state in play? menus/systems present? (direction only, headless)
const res = { label: LABEL };
const { ctx, pg, errs } = await boot('climb', null);
await pg.evaluate(() => window.__clearUI && window.__clearUI());
res.codes = await pg.evaluate(async () => {
  const g = window.RTH; const { Store } = await import('/game/dev/js/save.js');
  const snap = () => JSON.stringify({ s: g.s, t: Store.codes.toggles, m: Store.codes.master || 0 });
  const strip = o => { const j = JSON.parse(o); delete j.s.pos; delete j.s.playTime; delete j.s.t; return j; };
  const diff = (a, b, p = '') => { const out = []; if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) { if (JSON.stringify(a) !== JSON.stringify(b)) out.push(p); return out; } for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) out.push(...diff(a[k], b[k], p + '.' + k)); return out; };
  const out = {};
  for (const c of ['LILSYNN','369','BOSSMASTER','LOSTKITTENS','PINK','BLACKCAT','CATDAD','PINKSTORM','WINGS','SONICBOOM','MUSICBOX','SHADOWMAN','CELLO','UNDERWATER','PINKMAGIC','MEOW','PURPLERAIN','FASTLANE','GALAXY','JUNE23','GODMODE']) {
    const a = strip(snap()); let msg = ''; try { msg = g.enterCode(c); } catch (e) { msg = 'ERR ' + e.message; } for (let i = 0; i < 30; i++) { try { g.update(1/60); } catch (e) {} }
    const b = strip(snap()); out[c] = { msg: String(msg).replace(/<[^>]+>/g, '').slice(0, 90), changed: diff(a, b).filter(p => !/\.codes|cheated/.test(p)).slice(0, 6) };
  }
  return out; });
res.systems = await pg.evaluate(async () => {
  const ui = await import('/game/dev/js/ui.js'); const cards = await import('/game/dev/js/cards.js').catch(() => ({}));
  const C = cards.CARDS || ui.CARDS || {}; const cr = await import('/game/dev/js/credits.js');
  const credits = JSON.stringify(cr.CREDITS);
  const g = window.RTH; let pause = ''; try { g.pause(); pause = (document.querySelector('.modal, #modal, .pm') || document.body).innerText.slice(0, 900); } catch (e) { pause = 'ERR ' + e.message; }
  return { weapons: Object.keys(ui.WEAPONS), cardIds: Object.keys(C), hasWish: 'wish' in C, hasSword: Object.keys(ui.WEAPONS).some(k => /sword/i.test(k)),
    creditsKeeper: /keeper/i.test(credits), creditsShard: /shardwright/i.test(credits), creditsSig: /signature|sig\.png|svg/i.test(credits), pause };
});
res.errs = errs.slice(0, 8);
console.log(JSON.stringify(res, null, 1));
await ctx.close(); await b.close(); srv.close(); process.exit(0);
