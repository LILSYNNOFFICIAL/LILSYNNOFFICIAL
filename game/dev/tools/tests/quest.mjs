// ROAD TO HER verification harness (Hark, 2026-12-05). usage: ROOT=<repo root> node verify.mjs <label> [shots|sims|all]
// Phone-shaped viewport 800x360, LOW preset, headless Chromium + SwiftShader (NOT owner hardware: direction only).
import { firefox } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const LABEL = process.argv[2] || 'run'; const MODE = process.argv[3] || 'all';
const PORT = +(process.env.PORT || 8097); const PRESET = process.env.PRESET || 'LOW'; const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360);
const OUT = process.env.OUT || `shots/${LABEL}`; fs.mkdirSync(OUT, { recursive: true });
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const HASH = '46da4234ee1b89af742b2654137ade8237addc2b1a9a97f373f3a409ceab200c';
const mkSave = (lessonId, extra = {}) => Object.assign({ v: 1, area: 'meadow', lesson: 0, lessonId, lessonV: 3, trainingDone: false, cheated: false, hearts: 5, maxHearts: 5, mana: 0, maxMana: 100, syn: 0, brokenBank: 0, brokenTotal: 0, collected: {}, xp: 0, level: 1, potions: 0, weapons: { mic: 1 }, weapon: 'mic', hoodie: 1, cards: ['strike', 'shockwave', 'potion'], hotbar: ['strike', 'shockwave', 'potion', null, null, null, null, null], flags: { prologue: true }, memories: [], chestsOpened: {}, pos: null, checkpoint: null, realm1: { cleared: false, level: 1, intro: 1, level2Intro: false, level2Cleared: false } }, extra);
const b = await firefox.launch({ headless: false, firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.disable-fail-if-major-performance-caveat': true, 'layers.acceleration.force-enabled': true } });
async function boot(lessonId, saveOverride = null) {
  const ctx = await b.newContext({ viewport: { width: VW, height: VH } }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 240)); });
  await pg.route(/supabase\.co|vendor\/supabase|jsdelivr|unpkg|googleapis|drive\.google/, r => r.abort());
  await pg.addInitScript(([hash, preset, save]) => { if (!sessionStorage.getItem('_init')) { sessionStorage.setItem('_init', '1'); localStorage.setItem('rth_access', hash); localStorage.setItem('rth3_settings_v1', JSON.stringify({ quality: preset })); localStorage.setItem('rth3_save_v1', JSON.stringify(save)); sessionStorage.setItem('rth_autostart', 'continue'); } }, [HASH, PRESET, mkSave(lessonId === 'PROLOGUE' ? 'move' : lessonId, lessonId === 'portal' ? { flags: { prologue: true, bowGiven: 1 } } : lessonId === 'PROLOGUE' ? { flags: {} } : (saveOverride || {}))]);
  await pg.addInitScript(() => { const iv = setInterval(() => { const E = window.BABYLON && window.BABYLON.Effect; if (!E || E.__hooked) return; E.__hooked = 1; clearInterval(iv); const orig = E.prototype._processCompilationErrors; window.__fxErr = []; E.prototype._processCompilationErrors = function (...a) { try { const d = this.defines || ''; window.__fxErr.push({ name: String(this.name && (this.name.vertex || this.name.vertexElement || this.name)).slice(0, 40), lights: (d.match(/#define LIGHT\d+/g) || []).length, flags: (d.match(/#define (MORPHTARGETS|NUM_BONE_INFLUENCERS \d|BONETEXTURE|SHADOW\d+|INSTANCES|THIN_INSTANCES|REFLECTION|CLIPPLANE\d*|USE_LOCAL_REFLECTIONMAP_CUBIC|NUM_MORPH_INFLUENCERS \d+|SS_REFRACTION|DETAIL|BUMP|PREPASS)/g) || []).join(',') }); } catch (e) {} return orig.apply(this, a); }; }, 5); });
  const URL = process.env.URL || `http://localhost:${PORT}/game/dev/index.html`;
  await pg.goto(URL, { timeout: 180000, waitUntil: 'commit' });
  try { await pg.waitForSelector('[data-offline]', { timeout: 90000 }); await pg.click('[data-offline]'); } catch (e) { errs.push('no offline button'); }
  try { await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.world && window.RTH.player, null, { timeout: 240000 }); } catch (e) { errs.push('never play'); }
  await pg.waitForTimeout(15000);
  return { ctx, pg, errs };
}

const { pg, errs } = await boot(process.env.LESSON || 'controls', process.env.SAVE ? JSON.parse(process.env.SAVE) : { flags: { prologue: true, bowGiven: 1 } });
const log = (...a) => console.log('Q', ...a);
const ev = async (fn, arg) => { try { return await pg.evaluate(fn, arg); } catch (e) { return 'ERR ' + e.message.slice(0, 300); } };
const shot = async n => { await pg.screenshot({ path: `${OUT}/${n}.jpg` }); };
const draws = () => ev(() => { const G = window.RTH_G; return { active: G.scene.getActiveMeshes().length, draw: G.engine._drawCalls ? G.engine._drawCalls.current : null, fps: Math.round(G.engine.getFps()) }; });
log('boot', JSON.stringify(await ev(() => ({ lesson: RTH.story.lesson && RTH.story.lesson.id, obj: document.getElementById('objective').innerText.slice(0, 400) }))));
await shot('1-controls');
for (let k = 0; k < 30; k++) { if (!(await ev(() => !!RTH.cut))) break; await pg.waitForTimeout(1000); }
await ev(() => { if (RTH.talking) RTH_UI && 0; });
// walk + jump to tick a couple of control steps
await pg.keyboard.down('KeyW'); await pg.waitForTimeout(2500); await pg.keyboard.up('KeyW');
log('after move', JSON.stringify(await ev(() => ({ o: document.getElementById('objective').innerText.slice(0, 200), cut: !!RTH.cut, fr: RTH.player.frozen, st: RTH.story.lesson.id, p: RTH.player.pos.asArray() }))));
await pg.keyboard.press('Space'); await pg.waitForTimeout(250); await pg.keyboard.press('Space'); await pg.waitForTimeout(1200);
log('after jump', JSON.stringify(await ev(() => document.getElementById('objective').innerText.slice(0, 200))));
await shot('2-controls-progress');
// jump to the dive lesson
log('dive', JSON.stringify(await ev(() => { const st = RTH.story; const i = st.list.findIndex(l => l.id === 'dive'); st.go(i); const pi = RTH.world.poolInfo; RTH.player.teleport(new BABYLON.Vector3(pi.hole.x, pi.floor + 3, pi.hole.z)); return { i, pool: pi, depth: pi.surface - pi.floor }; })));
await pg.waitForTimeout(4000); await ev(() => { if (RTH.cut) RTH.cut.skip(); }); await pg.waitForTimeout(1500);
log('pool', JSON.stringify(await ev(() => ({ y: RTH.player.pos.y, swim: RTH.player.swimming, near: RTH.near && RTH.near.id }))));
await shot('3-pool-bottom');
log('enter', JSON.stringify(await ev(async () => { const m = await import('/game/dev/js/cave.js'); await m.enterCave(RTH, 'A'); return { active: RTH.world.cave.active, y: RTH.player.pos.y }; })));
await pg.waitForTimeout(4000);
log('cave', JSON.stringify(await draws()), JSON.stringify(await ev(() => ({ y: RTH.player.pos.y, gy: RTH.world.groundAt(RTH.player.pos.x, RTH.player.pos.z, RTH.player.pos.y), lesson: RTH.story.lesson.id, cam: RTH_G.scene.activeCamera.position.asArray() }))));
await shot('4-cave-grotto');
// walk forward through the cave a bit
await pg.keyboard.down('KeyW'); await pg.waitForTimeout(3000); await pg.keyboard.up('KeyW');
log('walked', JSON.stringify(await ev(() => RTH.player.pos.asArray())));
await shot('5-cave-walk');
// go to the sanctum, touch the crystal
log('sanctum', JSON.stringify(await ev(() => { const N = RTH.world.cave.nodes.F; RTH.player.teleport(new BABYLON.Vector3(N.x - 4, N.y + 2, N.z - 4), 0.7); RTH.cam.recenter(0.7); return RTH.player.pos.asArray(); })));
await pg.waitForTimeout(2500); await shot('6-sanctum');
log('touch', JSON.stringify(await ev(() => { const it = RTH.interactables.find(i => i.id === 'stormCrystal'); it.action(); return !!it; })));
for (let k = 0; k < 6; k++) { await pg.waitForTimeout(700); await ev(() => { if (RTH.cut) RTH.cut.skip(); }); }
await pg.waitForTimeout(1500);
log('unlocked', JSON.stringify(await ev(() => ({ l: RTH.s.flags.lightning, hb: RTH.s.hotbar, lesson: RTH.story.lesson.id, targets: RTH.targets.length }))));
// face a shard and bolt it
log('bolt', JSON.stringify(await ev(() => { const t = RTH.targets.find(t => t.caveShard); const p = RTH.player.pos; const d = t.pos.subtract(p); RTH.player.a.setYaw(Math.atan2(d.x, d.z)); RTH.cam.recenter(Math.atan2(d.x, d.z)); RTH.useCard('lightning'); return { f: [0, 1, 2].map(i => RTH.s.flags['shard' + i]) }; })));
await pg.waitForTimeout(60); await shot('7-lightning-cave');
await pg.waitForTimeout(2600);
for (let k = 0; k < 3; k++) { await ev(() => { RTH.cool.lightning = 0; const t = RTH.targets.find(t => t.caveShard); if (!t) return; const d = t.pos.subtract(RTH.player.pos); RTH.player.a.setYaw(Math.atan2(d.x, d.z)); RTH.cam.recenter(Math.atan2(d.x, d.z)); RTH.useCard('lightning'); }); await pg.waitForTimeout(1500); }
log('shards', JSON.stringify(await ev(() => ({ f: [0, 1, 2].map(i => RTH.s.flags['shard' + i]), lesson: RTH.story.lesson.id }))));
await pg.waitForTimeout(2500); await ev(() => { if (RTH.cut) RTH.cut.skip(); });
// exit at the range
log('exit', JSON.stringify(await ev(async () => { const m = await import('/game/dev/js/cave.js'); const it = RTH.interactables.find(i => i.id === 'caveExitGn'); await it.action(); return { active: RTH.world.cave.active, p: RTH.player.pos.asArray(), lesson: RTH.story.lesson.id, en: RTH.enemies.length }; })));
await pg.waitForTimeout(6000); await ev(() => { if (RTH.cut) RTH.cut.skip(); }); await pg.waitForTimeout(3000);
log('range', JSON.stringify(await ev(() => ({ en: RTH.enemies.filter(e => e.rangeMob).length, lesson: RTH.story.lesson.id, obj: document.getElementById('objective').innerText.slice(0, 300) }))), JSON.stringify(await draws()));
await ev(() => { const e = RTH.enemies.find(e => e.rangeMob); if (!e) return; RTH.player.teleport(e.pos.add(new BABYLON.Vector3(0, 0, -6))); RTH.player.a.setYaw(0); RTH.cam.recenter(0); });
await pg.waitForTimeout(800);
for (let k = 0; k < 4; k++) { await ev(() => { RTH.cool.lightning = 0; const e = RTH.enemies.find(e => e.rangeMob && e.alive); if (!e) return; const d = e.pos.subtract(RTH.player.pos); RTH.player.a.setYaw(Math.atan2(d.x, d.z)); RTH.cam.recenter(Math.atan2(d.x, d.z)); RTH.useCard('lightning'); }); await pg.waitForTimeout(k === 0 ? 50 : 1800); if (k === 0) await shot('8-lightning-range'); }
log('boltkills', JSON.stringify(await ev(() => ({ lesson: RTH.story.lesson.id, n: RTH.story.tmpB && RTH.story.tmpB.n }))));
await shot('9-range');
// cat quest
log('cat', JSON.stringify(await ev(async () => { const m = await import('/game/dev/js/catquests.js'); m.startCatQuest(RTH, 'rooftop'); return 1; })));
await pg.waitForTimeout(5000);
log('catmap', JSON.stringify(await ev(() => ({ cat: !!RTH.catPlay, p: RTH.player.pos.asArray(), obj: document.getElementById('objective').innerText.slice(0, 200) }))), JSON.stringify(await draws()));
await pg.keyboard.down('KeyW'); await pg.keyboard.press('Space'); await pg.waitForTimeout(900); await pg.keyboard.up('KeyW');
await shot('10-cat-rooftop');
log('leave', JSON.stringify(await ev(async () => { const m = await import('/game/dev/js/catquests.js'); await m.leaveCatQuest(RTH, true); return { cat: !!RTH.catPlay, q: RTH.s.catq, p: RTH.player.pos.asArray() }; })));
await pg.waitForTimeout(4000);
for (const q of ['garden', 'alley']) { await ev(async q => { const m = await import('/game/dev/js/catquests.js'); m.startCatQuest(RTH, q); }, q); await pg.waitForTimeout(5000); await shot('11-cat-' + q); log(q, JSON.stringify(await ev(() => document.getElementById('objective').innerText.slice(0, 200)))); await ev(async () => { const m = await import('/game/dev/js/catquests.js'); await m.leaveCatQuest(RTH, false); }); await pg.waitForTimeout(3500); }
// ROSIE + level quests
log('rosie', JSON.stringify(await ev(() => RTH.enterCode('ROSIE'))));
log('level', JSON.stringify(await ev(async () => { await RTH.enterLevel(4, false); return 1; })));
await pg.waitForTimeout(9000);
log('lvq', JSON.stringify(await ev(() => ({ q: (RTH.world.quests || []).map(q => q.t() + (q.done() ? ' ✔' : '')), obj: document.getElementById('objective').innerText.slice(0, 300), exit: RTH.world.exit.open }))));
await shot('12-level-quests');
console.log('ERRS', JSON.stringify(errs.filter(e => !/supabase|CORS|Cross-Origin/.test(e)).slice(0, 30)));
await b.close(); process.exit(0);
