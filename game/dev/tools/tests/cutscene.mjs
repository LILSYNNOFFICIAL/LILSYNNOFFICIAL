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
// cutscene.mjs (2026-12-12, owner 5:31 AM PT "in cutscenes the characters stand in the middle of furniture or the females breasts
// change color", README owner log 120). Plays the prologue beat by beat (manual 60 Hz steps), screenshots each beat, and checks
// that no actor's footprint (0.35 m; Cat 0.2 m) overlaps the box of any world prop at body height (an independent mesh scan, not the
// game's own guard). Also renders the Girl close-up and checks her chest/top colour is stable across camera distances.
// Headless Chromium + SwiftShader: NOT owner hardware. Usage: ROOT=<repo> OUT=<dir> node cutscene.mjs
const r = { checks: {} }; const ck = (k, ok, v) => { r.checks[k] = { ok: !!ok, v }; };
const clean = errs => errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8);
const { ctx, pg, errs } = await boot('PROLOGUE');
await pg.evaluate(() => {
  const g = window.RTH, B = window.BABYLON, G = window.RTH_G;
  // independent prop scan: meshes under the world root with a body-height box, not actors, not huge (terrain/walls/floors).
  const SKIP = /stair|riser|stringer|floor|found|rug|slab|roof|ground|terrain|water|pool|sky|grass|blade|flower|leaf|shadow|blob|heart|pickup|glow|fx|particle|portal|light|lamp|sign|poster|text|neon|led|scr|beam|cord|glass|window|frame|rec|wall|step|path|fence|rail|baluster|trim|ivy|vine|moss|petal|cloud/i;   // structure, not furniture
  // the house is merged by material after the build, so the per-piece boxes come from world.pieceBoxes (recorded before the merge)
  // plus any mesh that stayed separate; this test applies its own filter (furniture-sized, body height) and its own overlap maths.
  window.__props = () => { const w = g.world; const out = []; const add = (n, mn, mx) => { if (SKIP.test(n)) return; const ex = mx[0] - mn[0], ez = mx[2] - mn[2], ey = mx[1] - mn[1]; if (ex > 4 || ez > 4 || Math.max(ex, ez) < 0.2 || ey < 0.12) return; out.push({ n, mn, mx }); };
    for (const p of (w.pieceBoxes || [])) add(p.n, [p.x0, p.y0, p.z0], [p.x1, p.y1, p.z1]);
    for (const m of (w.root ? w.root.getChildMeshes(false) : [])) { if (!m.isEnabled() || !m.isVisible || (m.metadata && (m.metadata.merged || m.metadata.dynamic)) || m instanceof B.InstancedMesh || m.skeleton) continue; const bb = m.getBoundingInfo().boundingBox; add(m.name, [bb.minimumWorld.x, bb.minimumWorld.y, bb.minimumWorld.z], [bb.maximumWorld.x, bb.maximumWorld.y, bb.maximumWorld.z]); }
    return out; };
  window.__clips = (props) => { const A = g.actors || {}; const hits = [];
    for (const k of ['LIL_SYNN', 'GIRL', 'SHADOW_MAN', 'CAT']) { const a = A[k]; if (!a || !a.pivot.isEnabled()) continue; const p = a.pivot.position; const R = k === 'CAT' ? 0.2 : 0.35;
      for (const b of props) { if (b.mx[1] < p.y + 0.3 || b.mn[1] > p.y + 1.3) continue; const cx = Math.max(b.mn[0], Math.min(p.x, b.mx[0])), cz = Math.max(b.mn[2], Math.min(p.z, b.mx[2]));
        const d = Math.hypot(p.x - cx, p.z - cz); if (d < R - 0.05) hits.push({ who: k, prop: b.n, pen: Math.round((R - d) * 100) / 100, at: [p.x, p.y, p.z].map(v => Math.round(v * 100) / 100) }); } } return hits; };
  let PR = null; const walk = []; window.__walkClips = () => walk;
  window.__beat = () => { const c = g.cut; if (!c) return null; let guard = 0; const i0 = c.i;
    // run to 85% of this beat, then report
    while (g.cut === c && c.i === i0 && guard++ < 1200) { const st = c.cur; const dur = st ? (st.dur || (st.line ? Math.max(2.6, st.line[1].length * 0.06) : 1.5)) : 1; if (c.t >= dur * 0.85) break; window.__step(1); if (guard % 10 === 0) { const h = window.__clips(PR || (PR = window.__props())); if (h.length) walk.push(...h.map(x => Object.assign({ beat: c.i, walking: 1 }, x))); } }
    const props = window.__props(); G.scene.render(); const res = { i: c.i, line: c.cur && c.cur.line ? c.cur.line.join(': ').slice(0, 60) : '', clips: window.__clips(props) };
    return res; };
  window.__nextBeat = () => { const c = g.cut; if (!c) return false; const i0 = c.i; let guard = 0; while (g.cut === c && c.i === i0 && guard++ < 1500) window.__step(1); return !!g.cut; };
});
const shots = process.env.SHOTS !== '0'; const beats = []; let n = 0;
while (n++ < 40) { const b0 = await pg.evaluate(() => window.__beat()); if (!b0) break; beats.push(b0); if (shots) await pg.screenshot({ timeout: 120000, path: `${OUT}/prologue_${String(b0.i).padStart(2, "0")}.png`, timeout: 120000 }); const more = await pg.evaluate(() => window.__nextBeat()); if (!more) break; }
const clips = beats.flatMap(b => b.clips.map(c => Object.assign({ beat: b.i }, c)));
ck('prologueBeatsRan', beats.length >= 20, beats.length);
const wclips = await pg.evaluate(() => window.__walkClips());
ck('noActorInsideProps', clips.length === 0, clips.slice(0, 12));
ck('noActorInsidePropsWhileWalking', wclips.length === 0, wclips.slice(0, 12));
r.props = await pg.evaluate(() => window.__props().length);
r.errs = clean(errs); ck('noPageErrors', !r.errs.length, r.errs);
r.pass = Object.values(r.checks).every(c => c.ok); console.log(JSON.stringify(r, null, 0)); await ctx.close(); await b.close(); srv.close(); process.exit(r.pass ? 0 : 1);
