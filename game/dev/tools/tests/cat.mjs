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
// trainmobs (2026-12-11, owner 6:03 + 6:04 PM PT "WHERE ARE THE MOBS ON THE TRAINING LEVEL?" / "MAKE EM SHOW SOONER"):
// at the very first training quest (lesson 'move') practice gloomlings exist: 3 roaming the outer meadow + 2 in the range pen,
// all passive; at the controls quest they are still passive; from the 'strike' lesson on they are weak + active; the 'combat'
// lesson marker never points at them. Headless Chromium + SwiftShader: NOT owner hardware.
// cat.mjs (2026-12-12, owner 2:53-2:56 AM PT, README owner log 115-117): the Cat as LIL SYNN's sprite.
// Proves: a heart 6 m from LIL SYNN is fetched and credited, one at 10 m is not; the Cat ignores passive mobs and damages a hostile
// one (Psi Bolt), lifts + slams it (Mind Lift), bursts when he is low (Psychic Burst); Pickpaw is deterministic with a seeded RNG,
// once per mob, bosses rare only, a held mob raises the rare chance, and stolen SYN goes through g.onPickup (the same s.syn path a
// picked-up SYN coin uses, which js/online.js syncs with rth_earn). Purr when close. Headless Chromium + SwiftShader: NOT owner hardware.
const r = { checks: {} }; const ck = (k, ok, v) => { r.checks[k] = { ok: !!ok, v }; };
const clean = errs => errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8);
const { ctx, pg, errs } = await boot('climb', { flags: { prologue: true, bowGiven: 1 } });
await pg.evaluate(() => window.__clearUI());
const T = await pg.evaluate(async () => {
  const g = window.RTH, p = g.player, step = window.__step, B = window.BABYLON, V = (x, y, z) => new B.Vector3(x, y, z); const out = {};
  const C = await import('/game/dev/js/cat.js'); const CAT = C.CAT; const S = (await import('/game/dev/js/status.js')).Status; const Enemy = (await import('/game/dev/js/entities.js')).Enemy;
  const cat = g.cat; out.catMode = cat.mode; out.catOn = cat.a.pivot.isEnabled();
  const near = () => cat.place(p.pos.add(V(-1, 0, -1)), 0);
  // keep practice mobs out of the way (they are passive in 'climb' anyway)
  g.enemies.forEach(e => { if (e.rangeMob) e.passive = true; });
  near(); step(30);
  // fetch: heart at 6 m credited, heart at 10 m left alone
  // 2026-12-13 (README 144): other pickups the meadow already had within 14 m (the Cat rightly fetches anything within 8 m of him) made bank 2:
  // move them away first so only the two test hearts count (and record what was there)
  out.clearedNearby = []; for (const it of g.pickups.items.slice()) { const ip = it.pos || (it.mesh && it.mesh.position); if (!ip) continue; if (Math.hypot(ip.x - p.pos.x, ip.z - p.pos.z) < 14) { out.clearedNearby.push(it.kind || it.type || '?'); if (g.pickups.remove) g.pickups.remove(it); else { it.mesh && it.mesh.dispose(); g.pickups.items.splice(g.pickups.items.indexOf(it), 1); } } }
  const bank0 = g.s.brokenBank; const f0 = g._catFetched || 0;
  const h6 = g.pickups.add('broken', p.pos.add(V(6, 0.4, 0)), { value: 1 }); const h10 = g.pickups.add('broken', p.pos.add(V(-10, 0.4, 0)), { value: 1 });
  let t = 0; while (t < 300 && g.pickups.items.includes(h6)) { step(1); t++; }
  step(120);
  out.fetch = { gone6: !g.pickups.items.includes(h6), frames: t, still10: g.pickups.items.includes(h10), bank: g.s.brokenBank - bank0, fetched: (g._catFetched || 0) - f0, catBack: Math.round(Math.hypot(cat.pos.x - p.pos.x, cat.pos.z - p.pos.z) * 10) / 10 };
  g.pickups.removeById && (h10.mesh.dispose(), g.pickups.items.splice(g.pickups.items.indexOf(h10), 1));
  // Purr
  near(); step(70); out.purr = S.has(p, 'purr');
  // passive mob ignored
  g.cheats.GODMODE = true; const pas = new Enemy('gloomling', p.pos.add(V(4, 0, 2)), { passive: true }); pas.passive = true; g.enemies.push(pas); const hp0 = pas.hp; const h0 = g._catHits || 0;
  near(); step(180); out.passive = { hpLost: hp0 - pas.hp, hits: (g._catHits || 0) - h0 }; pas.root.dispose(); pas.alive = false;
  // hostile mob: Psi Bolt + Mind Lift + slam
  const mob = new Enemy('blob', p.pos.add(V(6, 0, 0)), { aggro: 30, leash: 40, hpMul: 40 }); g.enemies.push(mob); mob.state = 'chase'; const hpM = mob.hp; const hh = g._catHits || 0, lf = g._catLifts || 0, sl = g._catSlams || 0;
  let maxLift = 0; for (let i = 0; i < 9 * 60; i++) { step(1); if (mob.status && mob.status.mindlift) maxLift = Math.max(maxLift, mob.pos.y - g.world.groundAt(mob.pos.x, mob.pos.z, mob.pos.y + 3)); }
  out.hostile = { hpLost: Math.round(hpM - mob.hp), hits: (g._catHits || 0) - hh, lifts: (g._catLifts || 0) - lf, slams: (g._catSlams || 0) - sl, maxLift: +maxLift.toFixed(2), boltDmgVsStrike: null };
  // Psychic Burst when he is low
  g.cheats.GODMODE = false; g.s.hearts = 1; p.inv = 99; mob.pos.copyFrom(p.pos.add(V(2, 0, 0))); const bu = g._catBursts || 0; step(20); out.burst = { n: (g._catBursts || 0) - bu, offbeat: S.has(mob, 'offbeat') }; p.inv = 0; g.s.hearts = 5;
  mob.root.dispose(); mob.alive = false; g.enemies = g.enemies.filter(e => e.alive);
  // Pickpaw (deterministic, seeded)
  const seq = a => { let i = 0; return () => a[Math.min(i++, a.length - 1)]; };
  const spy = []; const op = g.onPickup.bind(g); g.onPickup = it => { spy.push(it.kind + ':' + (it.value || 1)); return op(it); };
  const fox = new Enemy('fox', p.pos.add(V(3, 0, 0)), {}); fox.passive = true; g.enemies.push(fox);
  const syn0 = g.s.syn, cheat0 = g.s.cheatSyn || 0;
  CAT.rng = seq([0.5, 0.5]); const s1 = C.trySteal(g, cat, fox);
  CAT.rng = seq([0.5, 0.1]); const s2 = C.trySteal(g, cat, fox);
  const synAfter = g.s.syn;
  CAT.rng = seq([0.01, 0.01]); const s3 = C.trySteal(g, cat, fox);
  const boss = { boss: true, alive: true, pos: p.pos.add(V(4, 0, 0)), kind: 'shadowboss' }; const inv0 = (g.s.inv && g.s.inv.forge_minor) || 0;
  CAT.rng = seq([0.5, 0.1]); const b1 = C.trySteal(g, cat, boss);
  CAT.rng = seq([0.05]); const b2 = C.trySteal(g, cat, boss); const inv1 = (g.s.inv && g.s.inv.forge_minor) || 0;
  const m1 = new Enemy('moss', p.pos.add(V(-3, 0, 0)), {}); m1.passive = true; g.enemies.push(m1); const m2 = new Enemy('moss', p.pos.add(V(-3, 0, 2)), {}); m2.passive = true; g.enemies.push(m2);
  S.apply(m2, 'mindlift'); CAT.rng = seq([0.15, 0.9]); const h1 = C.trySteal(g, cat, m1); CAT.rng = seq([0.15, 0.9]); const h2 = C.trySteal(g, cat, m2);
  CAT.rng = Math.random; g.onPickup = op;
  out.steal = { fail: s1, common: s2, synGain: synAfter - syn0, cheatUnchanged: (g.s.cheatSyn || 0) === cheat0, again: s3, stolen: fox.stolen, bossCommonRoll: b1, bossRare: b2, bossCard: inv1 - inv0, notHeld: h1, held: h2, spy };
  [fox, m1, m2].forEach(e => { e.root.dispose(); e.alive = false; }); g.enemies = g.enemies.filter(e => e.alive);
  // live dash: the Cat runs a Pickpaw on a hostile mob on its own (seeded to succeed)
  CAT.rng = () => 0.01; const live = new Enemy('fox', p.pos.add(V(5, 0, 0)), { hpMul: 50 }); g.enemies.push(live); live.state = 'chase'; g.cheats.GODMODE = true; near(); cat.cat = Object.assign(cat.cat || {}, { stealCd: 0 });
  for (let i = 0; i < 240 && !live.stolen; i++) step(1); out.liveSteal = { stolen: !!live.stolen }; CAT.rng = Math.random; live.root.dispose(); live.alive = false; g.cheats.GODMODE = false;
  return out; });
r.t = T;
ck('catJoinedFollowing', T.catOn && (T.catMode === 'follow' || T.catMode === 'job'), [T.catOn, T.catMode]);
ck('fetches6mNot10m', T.fetch.gone6 && T.fetch.bank === 1 && T.fetch.fetched >= 1 && T.fetch.still10, T.fetch);
ck('purrWhenClose', T.purr, T.purr);
ck('ignoresPassiveMobs', T.passive.hpLost === 0 && T.passive.hits === 0, T.passive);
ck('psiBoltDamagesHostile', T.hostile.hits >= 3 && T.hostile.hpLost > 0, T.hostile);
ck('mindLiftAndSlam', T.hostile.lifts >= 1 && T.hostile.slams >= 1 && T.hostile.maxLift > 0.8, T.hostile);
ck('psychicBurstWhenLow', T.burst.n === 1 && T.burst.offbeat, T.burst);
ck('pickpawSeededOncePerMob', T.steal.fail === null && T.steal.common && T.steal.common.kind === 'syn' && T.steal.again === null && T.steal.stolen, T.steal);
ck('stolenSynViaPickupPath', T.steal.synGain === 2 && T.steal.cheatUnchanged && T.steal.spy.includes('syn:2'), { gain: T.steal.synGain, spy: T.steal.spy });
ck('bossRareOnly', T.steal.bossCommonRoll === null && T.steal.bossRare && T.steal.bossRare.rare && T.steal.bossCard === 1, { b1: T.steal.bossCommonRoll, b2: T.steal.bossRare, card: T.steal.bossCard });
ck('heldMobRaisesRare', T.steal.notHeld === null && T.steal.held && T.steal.held.rare, { notHeld: T.steal.notHeld, held: T.steal.held });
ck('livePickpawDash', T.liveSteal.stolen, T.liveSteal);
await pg.screenshot({ path: `${OUT}/cat_${VW}x${VH}.png` });
r.errs = clean(errs); ck('noPageErrors', !r.errs.length, r.errs);
r.pass = Object.values(r.checks).every(c => c.ok); console.log(JSON.stringify(r, null, 0)); await ctx.close(); await b.close(); srv.close(); process.exit(r.pass ? 0 : 1);
