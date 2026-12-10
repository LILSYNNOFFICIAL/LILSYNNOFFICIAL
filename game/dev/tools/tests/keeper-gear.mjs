// 2026-12-09 (Hark): Keeper + Shardwright abilities, store-gear wear + Merchant "Repair everything", Dragon 80,000,000-HP damage scale. usage: ROOT=<repo> OUT=<dir> node keeper-gear.mjs x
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
const stats = pg => pg.evaluate(async () => { const G = window.RTH_G, sc = G.scene; const si = new BABYLON.SceneInstrumentation(sc); const dc = [];
  for (let i = 0; i < 6; i++) { sc.render(); dc.push(si.drawCallsCounter.current); } si.dispose();
  const act = sc.getActiveMeshes(); let verts = 0; for (const m of sc.meshes) { if (m.isEnabled() && (m.isVisible || m.sourceMesh)) { const src = m.sourceMesh || m; verts += src.getTotalVertices ? src.getTotalVertices() : 0; } }
  return { meshes: sc.meshes.length, active: act.length, verts, draw: Math.round(dc.reduce((a, b) => a + b, 0) / dc.length), materials: sc.materials.length, textures: sc.textures.length, ps: window.RTH_perfStats(), preset: G.preset, rw: G.engine.getRenderWidth(), rh: G.engine.getRenderHeight() }; });
const res = { label: LABEL };
const n = 83;
const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { r3: 1, r2: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 }, syn: 500, level: 40 };
const { ctx, pg, errs } = await boot('move', save); const r = {};
try {
  await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
  r.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, w = g.world, P = w.layout; const out = { n: w.levelSpec.n, keeper: !!w.levelSpec.keeper, shard: !!w.levelSpec.shardwright };
    const UIm = (await import('/game/dev/js/ui.js')).UI; const said = []; const oSay = UIm.say.bind(UIm); UIm.say = (a, b, ...r) => { said.push(a + ': ' + String(b).slice(0, 90)); return oSay(a, b, ...r); };
    const toasts = []; const oT = UIm.toast.bind(UIm); UIm.toast = (t, ...r) => { toasts.push(String(t).slice(0, 100)); return oT(t, ...r); };
    const act = id => { const it = g.interactables.find(i => i.id === id); if (!it) return false; it.action(); window.__step(3); window.__clearUI(); return true; };
    out.k1 = act('keeper'); out.k2 = act('keeper'); out.k3 = act('keeper');
    out.keeperCaches = g.interactables.filter(i => /^keeper\d/.test(i.id)).map(i => i.id);
    for (const id of out.keeperCaches) act(id);
    out.s1 = act('shard'); out.s2 = act('shard'); out.portal = !!g.interactables.find(i => i.id === 'shardPortal');
    const sc = g.interactables.find(i => /^shard\d/.test(i.id)); if (sc) act(sc.id);
    const before = g.player.pos.clone(); act('shardPortal'); out.portalMoved = +BABYLON.Vector3.Distance(before, g.player.pos).toFixed(1); out.nearExit = +Math.hypot(g.player.pos.x - P.exit.x, g.player.pos.z - P.exit.z).toFixed(1);
    // store gear wear + merchant repair all
    const { Net } = await import('/game/dev/js/online.js'); const D = await import('/game/dev/js/durability.js'); const Gm = await import('/game/dev/js/gear.js');
    Net.items = new Map([['bh_wpn_heartsteal_blade', { qty: 1, equipped: true }], ['bh_cloth_chrome_bomber', { qty: 1, equipped: true }], ['bh_boost_revive_token', { qty: 1, equipped: true }]]); Gm.resetStoreStatsCache();
    for (let k = 0; k < 40; k++) { D.wearWeapon(g); D.wearGear(g); }
    out.dura = JSON.parse(JSON.stringify(s.dura)); out.rows = D.repairRows(s).map(r => [r.key, Math.ceil(r.d), r.cost && r.cost.syn, r.cost && r.cost.hearts]);
    out.allCost = D.repairAllCost(s); const syn0 = s.syn; g.spendSyn = () => {}; out.repaired = D.repairAll(g); out.synPaid = syn0 - s.syn; out.after = D.repairRows(s).map(r => Math.ceil(r.d));
    for (let k = 0; k < 400; k++) D.wearGear(g); out.bomberBroken = D.isBroken(s, 's.bh_cloth_chrome_bomber'); Gm.resetStoreStatsCache(); out.bomberStatsGone = !Gm.storeStats(g).items.includes('bh_cloth_chrome_bomber');
    UIm.openMerchant && UIm.openMerchant('repair'); out.merchantRepairAll = !!document.querySelector('[data-act^="repairall"], [data-a^="repairall"]') || document.querySelector('#panel') && /Repair everything/.test(document.querySelector('#panel').innerText);
    out.said = said; out.toasts = toasts.slice(-8); return out; });
  // dragon damage scale through game.damage
  r.b = await pg.evaluate(async () => { const g = window.RTH; const tgt = { pos: g.player.pos.add(new BABYLON.Vector3(0, 0, 2)), h: 1, dmgScale: 80000000 / 780, onHit: d => { tgt.got = d; return 'ok'; } }; g.damage(tgt, 10, { fx: true }); return { scaledFrom10: Math.round(tgt.got) }; });
  await pg.screenshot({ path: `${OUT}/merchant_repair.png` });
} catch (e) { r.error = String(e).slice(0, 400); }
r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); console.log('NPC2', JSON.stringify(r)); await ctx.close(); await b.close(); process.exit(0);
