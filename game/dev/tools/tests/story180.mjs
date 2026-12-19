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
// README 180 (Hark 2026-12-18 night): story additions. usage: ROOT=... PORT=... node story180.mjs <label> <finale|memories|attic>
const res = { label: LABEL, mode: MODE }; const clean = e => e.filter(x => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|drive\.google/i.test(x)).slice(0, 8);
const base = { area: 'level', trainingDone: true, level: 40, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true } };
if (MODE === 'finale') {
  const save = Object.assign({}, base, { lvl: { cur: 369, max: 369, done: {}, intro: { r9: 1, 369: 1 }, travel: {}, items: {}, whale: 1 } });
  const { ctx, pg, errs } = await boot('move', save);
  try { await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    res.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const H = await import('/game/dev/js/hearts.js'); const out = { order: [], lines: [] }; g.cheats.GODMODE = true;
      let toTitle = 0; g.toTitle = () => { toTitle++; };
      for (const a of H.heartAreas()) for (const id of a.ids) s.collected[id] = 1;
      s.memories = []; for (let r = 1; r <= 9; r++) s.memories.push('feather_' + r);   // the Shadow Man lore ending
      const skipCuts = async () => { for (let k = 0; k < 80; k++) { if (g.cut) { const c = g.cut; const st = c.cur; if (st && st.line && st.line[1]) out.lines.push(st.line[1].slice(0, 60)); c.skip(); } window.__step(2); await sleep(25); } };
      const it = () => g.interactables.find(i => i.id === 'boss'); it().action(); await sleep(400); await skipCuts();
      let b = g.boss; for (let k = 0; k < 6 && b.state !== 'done'; k++) { b.state = 'stagger'; b.stagger = 5; b.hp = 0.5; b.onHit(5, {}); window.__step(100); await sleep(20); }
      await sleep(500); await skipCuts(); await sleep(800); await skipCuts(); b = g.boss;
      for (let k = 0; k < 6 && b.state !== 'done'; k++) { b.state = 'stagger'; b.stagger = 5; b.hp = 0.5; b.onHit(5, {}); window.__step(100); await sleep(20); }
      for (let k = 0; k < 40 && !document.getElementById('credits'); k++) { await skipCuts(); const cd = document.querySelector('#card, .card'); await sleep(250); }
      out.bowTied = !!s.flags.bowTied; out.hairBow = !!(g.actors.GIRL._hairBow); out.endings = s.endings; out.ngPlus = !!s.flags.ngPlus; out.finished = !!s.flags.finished;
      out.credits = !!document.getElementById('credits'); out.creditsKeeper = /Keeper/.test((document.getElementById('credits') || {}).textContent || ''); out.creditsShard = /Shardwright/.test((document.getElementById('credits') || {}).textContent || '');
      const cr = document.getElementById('crClose'); if (cr) cr.click(); await sleep(400); out.toTitle = toTitle; out.atticCall = !!s.flags.atticCall;
      out.sawTie = out.lines.some(l => /ties it back/.test(l)); out.sawSunset = out.lines.some(l => /together at sunset/.test(l)); out.lines = out.lines.slice(-14); return out; });
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); console.log(JSON.stringify(res)); try { await ctx.close(); } catch (e) {}
}
if (MODE === 'memories') {
  const N = +(process.env.LV || 9);
  const save = Object.assign({}, base, { level: 60, lvl: { cur: N, max: N, done: {}, intro: { r1: 1, r2: 1, r3: 1, [N]: 1 }, travel: {}, items: {}, whale: 1 } });
  const { ctx, pg, errs } = await boot('move', save);
  try { await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    res.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const L = g.world.levelSpec; const out = { n: L.n, i: L.i, realm: L.R.id };
      const find = id => g.interactables.find(i => i.id === id); out.ids = g.interactables.map(i => i.id).filter(i => /rmem|mmem|smfeather/.test(i));
      const it = find('rmem') || find('mmem') || find('smfeather'); if (!it) return out;
      g.player.teleport(it.pos.clone(), 0); window.__step(3);
      out.before = (s.memories || []).slice(); it.action(); await sleep(300); out.afterFaded = (s.memories || []).slice();
      s.flags.keeperMemories = 1; const it2 = find(it.id); if (it2) { it2.action(); await sleep(300); }
      out.after = (s.memories || []).slice(); const ui = await import('/game/dev/js/storyplus.js'); out.rows = ui.journalRows(s).map(r => r.title);
      try { g.pause && g.pause(); await sleep(200); } catch (e) {} return out; });
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); console.log(JSON.stringify(res)); try { await ctx.close(); } catch (e) {}
}
if (MODE === 'attic') {
  const save = mkSave('move', { trainingDone: true, area: 'meadow', flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true, door_attic: 1, door_rooftop: 1 }, level: 40 });
  const { ctx, pg, errs } = await boot('move', save); pg.on('close', () => { res.pageClosed = 1; }); pg.on('crash', () => { res.crash = 1; });
  const E = async (k, f) => { try { res[k] = await pg.evaluate(f); } catch (e) { res[k + '_err'] = String(e).slice(0, 300); } console.log(k, JSON.stringify(res[k]), res[k + '_err'] || ''); };
  await E('s0', async () => { window.__clearUI(); const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)); for (let k = 0; k < 40 && !g.world._inAttic; k++) await sleep(100); const W = g.world; return { has: !!W._inAttic, ids: g.interactables.filter(i => /^letter\d/.test(i.id)).map(i => i.id) }; });
  await E('s1', async () => { const g = window.RTH, W = g.world; const l0 = g.interactables.find(i => i.id === 'letter0'); g.player.teleport(l0.pos.clone(), 0); window.__step(2); return { pos: l0.pos.y, inAttic: W._inAttic(), en: l0.enabled() }; });
  if (!process.env.ONLY3) await E('s2', async () => { const g = window.RTH, s = g.s, W = g.world, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = {}; const l0 = g.interactables.find(i => i.id === 'letter0');
      for (const u of W.updaters) try { u(1 / 60, 1); } catch (e) {} out.fixedSong = (await import('/game/dev/js/audio.js')).Audio.fixedId;
      l0.action(); await sleep(150); let P = document.getElementById('rthPaper'); out.paper = !!P; if (!P) return out; P._test.hold(true); await sleep(500); P._test.hold(false); await sleep(900); out.foldedBack = P._test.k() < 0.05; P._test.hold(true);
      for (let k = 0; k < 60 && document.getElementById('rthPaper'); k++) { if (P._test.k() >= 1) { out.full = true; P._test.done && P._test.done(); } await sleep(150); } out.letter0 = s.memories.includes('letter_0'); return out; });
  await E('s3', async () => { const g = window.RTH, s = g.s, W = g.world, sleep = ms => new Promise(r => setTimeout(r, ms)); const sp = await import('/game/dev/js/storyplus.js');
      s.flags.finished = 1; const pr = sp.lastLetter(g, W); for (let k = 0; k < 200; k++) { if (g.cut) g.cut.skip(); const pp = document.getElementById('rthPaper'); if (pp) { pp._test.hold(true); if (pp._test.done) pp._test.done(); } window.__step(2); await sleep(60); if (s.flags.atticRead) break; }
      await Promise.race([pr, sleep(5000)]); const pq = document.getElementById('rthPaper'); return { k: pq && pq._test.k(), hasDone: !!(pq && pq._test.done), btn: pq && pq.querySelector('.hold').textContent, cut: !!g.cut, paper: !!pq, atticRead: !!s.flags.atticRead, lastKept: s.memories.includes('letter_last'), rows: sp.journalRows(s).map(r => r.title) }; });
  res.errors = clean(errs); try { await ctx.close(); } catch (e) {}
}
if (MODE === 'codes') {
  const save = Object.assign({}, base, { lvl: { cur: 5, max: 5, done: {}, intro: { r1: 1, 5: 1 }, travel: {}, items: {}, whale: 1 } });
  const { ctx, pg, errs } = await boot('move', save);
  try { await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    res.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = {}; const { WEAPONS } = await import('/game/dev/js/ui.js');
      const mh0 = s.maxHearts; g.enterCode('SHADOWMAN'); out.heartsNow = [mh0, s.maxHearts];
      g.enterCode('CELLO'); out.cello = s.cards.includes('cello'); g.enterCode('MUSICBOX'); out.musicbox = ['blade', 'wand', 'hammer'].every(k => s.weapons[k] >= 1);
      g.enterCode('LILSYNN'); out.sword5 = [s.weapon, s.swordLv, WEAPONS.sword.name, WEAPONS.sword.dmg]; g.enterCode('369'); out.sword369 = [s.swordLv, WEAPONS.sword.name, WEAPONS.sword.dmg];
      for (const c of ['PINK', 'PINKSTORM', 'WINGS', 'LOSTKITTENS', 'BLACKCAT', 'CATDAD']) g.enterCode(c); out.flags = ['pinkQuest', 'pinkStorm', 'wings', 'lostKittens'].map(k => !!s.flags[k]);
      window.__step(130); const cat = g.story.cat; out.crown = !!(cat._crown && cat._crown.isEnabled()); out.black = !!cat._black;
      // Cat knock-out + revive
      { const U = (await import('/game/dev/js/ui.js')).UI; out.modalTxt = (document.querySelector('#modal') || {}).innerText && document.querySelector('#modal').innerText.slice(0, 80); for (let k = 0; k < 5 && U.modalOpen(); k++) U.closeModal(); window.__I.uiOpen = false; g.paused = false; }
      s.flags.pinkStorm = 0; const e = g.enemies.find(x => x.alive); out.hasEnemy = !!e; if (e) { g.cheats.GODMODE = false; e.hp = e.maxHp = 1e9; s.catx = { lv: 1, xp: 0, hp: 1, down: 0 }; const cp = cat.pos.clone(); for (let k = 0; k < 90; k++) { e.hp = 1e9; e.alive = true; e.pos.copyFrom ? e.pos.copyFrom(cp) : 0; if (e.root) e.root.position.copyFrom(cp); window.__step(1); }
        const U = (await import('/game/dev/js/ui.js')).UI; out.dbg = { modal: U.modalOpen(), dlg: U.dialogVisible(), ts: g.timeScale, dist: Math.hypot(e.pos.x - cat.pos.x, e.pos.z - cat.pos.z), passive: !!e.passive, hp: s.catx.hp, en: cat.a.pivot.isEnabled(), cut: !!g.cut, st: g.state, god: !!(g.cheats && g.cheats.GODMODE) }; { const X = await import('/game/dev/js/extras1218.js'); if (e.root) e.root.position.copyFrom(cat.pos); out.dbg2 = { cat: !!(g.story && g.story.cat), same: g.story.cat === cat, epos: [e.pos.x, cat.pos.x], catx: JSON.stringify(s.catx) }; X.extrasTick(g, 1.0); out.dbg2.after = JSON.stringify(s.catx); } out.down = s.catx.down; s.catx.down = 0.05; window.__step(10); out.revived = [s.catx.down, s.catx.hp, s.catx.max]; }
      // WINGS glide
      g.player.onGround = false; g.player.vy = -8; window.__I.held.jump = true; const { extrasTick } = await import('/game/dev/js/extras1218.js'); extrasTick(g, 1 / 60); out.glideVy = g.player.vy; window.__I.held.jump = false;
      g.enterCode('BOSSMASTER'); await sleep(900); out.bossModal = document.querySelectorAll('[data-boss]').length;
      return out; });
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); try { await ctx.close(); } catch (e) {}
}
if (MODE === 'wish') {
  const save = Object.assign({}, base, { lvl: { cur: 5, max: 5, done: {}, intro: { r1: 1, 5: 1 }, travel: {}, items: {}, whale: 1 } });
  const { ctx, pg, errs } = await boot('move', save);
  try { await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    res.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = {}; const { Store } = await import('/game/dev/js/save.js'); const X = await import('/game/dev/js/extras1218.js');
      const U = (await import('/game/dev/js/ui.js')).UI; for (let k = 0; k < 5 && U.modalOpen(); k++) U.closeModal(); window.__I.uiOpen = false;
      X.bowWish(g); out.lockedWithoutNG = !s.flags.wish; Store.codes.ngPlus = 1; X.bowWish(g); out.unlocked = [!!s.flags.wish, s.wishLeft, s.hotbar.includes('wish')]; for (let k = 0; k < 40; k++) { if (U.dialogVisible && U.dialogVisible()) U.dlgSkip && U.dlgSkip(); window.__step(1); }
      const e = g.enemies.find(x => x.alive); if (e) { e.pos.copyFrom ? 0 : 0; if (e.root) e.root.position.copyFrom(g.player.pos.add(new BABYLON.Vector3(2, 0, 0))); window.__step(1); }
      out.enemyHp0 = e && e.hp; g.useCard('wish'); window.__step(2); out.enemyAlive = e && e.alive; out.left = s.wishLeft; g.cool.wish = 0; s.wishLeft = 0; g.useCard('wish'); out.spentLeft = s.wishLeft;
      const cs = g.interactables.find(i => i.id === 'catShades'); out.shadesThere = !!cs; if (cs) { cs.action(); window.__step(130); out.shades = [!!s.flags.catShades, !!g.story.cat._shades]; }
      Store.codes.ngPlus = 0; return out; });
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); try { await ctx.close(); } catch (e) {}
}
if (MODE === 'stars') {
  const save = Object.assign({}, base, { lvl: { cur: 5, max: 5, done: {}, intro: { r1: 1, 5: 1, 6: 1 }, travel: {}, items: {}, whale: 1 } });
  const { ctx, pg, errs } = await boot('move', save);
  try { await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    res.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = {}; const U = (await import('/game/dev/js/ui.js')).UI; for (let k = 0; k < 5 && U.modalOpen(); k++) U.closeModal(); window.__I.uiOpen = false;
      const w = g.world; w.goal.met = true; w.quests = []; const ex = g.interactables.find(i => i.id === 'exit'); out.exit = !!ex; if (!ex) return out; ex.action(); let txt = '';
      for (let k = 0; k < 30; k++) { const c = document.querySelector('#card'); if (c && c.innerText) txt = c.innerText; if (s.lvl.stars) break; await sleep(100); } await sleep(300); const c2 = document.querySelector('#card'); out.card = (c2 && c2.innerText || txt).slice(0, 220); out.stars = s.lvl.stars; return out; });
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); try { await ctx.close(); } catch (e) {}
}
if (MODE === 'ach') {
  const save = Object.assign({}, base, { flags: Object.assign({}, base.flags, { catShades: 1, magicMic: 1 }), lvl: { cur: 5, max: 5, done: { 41: 1 }, intro: { r1: 1, 5: 1 }, travel: {}, items: {}, whale: 1 } });
  const { ctx, pg, errs } = await boot('move', save);
  try { await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    res.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const U = (await import('/game/dev/js/ui.js')).UI; for (let k = 0; k < 5 && U.modalOpen(); k++) U.closeModal(); window.__I.uiOpen = false;
      window.__step(200); const out = { ach: s.ach }; try { U.openJournal(); } catch (e) { out.jerr = String(e).slice(0, 200); } await sleep(300); out.ptxt = (document.querySelector('#panel') || {}).innerText; out.ptxt = out.ptxt && out.ptxt.slice(0, 120); const m = document.querySelector('#panel'); out.journal = m && /Achievements/i.test(m.innerText); out.jtxt = m && (m.innerText.match(/Achievements[^\n]*/i) || [''])[0]; out.kit = m && (m.innerText.match(/Lost kittens[^\n]*/i) || [''])[0]; out.road = m && (m.innerText.match(/Memories on the road[^\n]*/i) || [''])[0]; return out; });
  } catch (e) { res.error = String(e).slice(0, 400); }
  res.errors = clean(errs); try { await ctx.close(); } catch (e) {}
}
console.log(JSON.stringify(res, null, 1));
await b.close(); srv.close(); process.exit(0);
