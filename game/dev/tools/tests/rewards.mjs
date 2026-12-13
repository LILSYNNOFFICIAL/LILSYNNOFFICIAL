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
// rewards.mjs (2026-12-12, owner 5:40-5:43 AM PT "gear, mount, one attack that is psychic power which drains hp and mp from target",
// "some mobs the magic ones will have mp"): fires every unlock through g.emit('unlock'), then proves the Soul Siphon HP / MP math,
// MP-gated mob casting, gear stats feeding damage / defense / speed, the gear panel + save, mount speed and every dismount rule,
// and that the reward buttons / target bars don't overlap the HUD. Headless Chromium + SwiftShader: NOT owner hardware.
const r = { checks: {} }; const ck = (k, ok, v) => { r.checks[k] = { ok: !!ok, v }; };
const clean = errs => errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8);
const { ctx, pg, errs } = await boot('climb');
await pg.evaluate(() => window.__clearUI());
await pg.evaluate(async () => { window.__RW = (await import('/game/dev/js/rewards.js')); window.__RD = (await import('/game/dev/js/rewards-data.js')); window.__D = (await import('/game/dev/js/status-data.js')); window.__E = (await import('/game/dev/js/entities.js')).Enemy; window.__S = (await import('/game/dev/js/status.js')).Status; window.__step(30); });
// before any unlock: locked
const L = await pg.evaluate(() => { const g = window.RTH, s = g.s; const R = window.__RW.Rewards;
  return { card: s.cards.includes('soulsiphon'), mount: R.summon(), gearBtn: (document.getElementById('btnRwGear') || { classList: { contains: () => true } }).classList.contains('off'), mountBtn: (document.getElementById('btnRwMount') || { classList: { contains: () => true } }).classList.contains('off'), spd: g.speedMul(), dmg: g.dmgMul() }; });
ck('lockedBeforeUnlock', !L.card && !L.mount && L.gearBtn && L.mountBtn, L);
const T = await pg.evaluate(async () => {
  const g = window.RTH, s = g.s, p = g.player, step = window.__step, out = {}; const B = window.BABYLON; const R = window.__RW.Rewards, RD = window.__RD, S = window.__S;
  const sp0 = g.speedMul(), dm0 = g.dmgMul();
  for (const u of RD.STARTER_UNLOCKS) g.emit('unlock', u); g.emit('unlock', { kind: 'gear', id: 'reverbcrown' });   // a repeat is a no-op
  out.unlocks = JSON.parse(JSON.stringify(s.unlocks)); out.eq = JSON.parse(JSON.stringify(s.rewards.eq)); out.card = s.cards.includes('soulsiphon'); out.hot = s.hotbar.includes('soulsiphon');
  // gear stats: 4 + 6 = +10% dmg, 8 + 5 = 13% def, 8 + 3 = +11% speed
  out.gear = { dmgRatio: +(g.dmgMul() / dm0).toFixed(4), spdRatio: +(g.speedMul() / sp0).toFixed(4), taken: +R.takenMul(g).toFixed(4) };
  g.cheats.GODMODE = false; g.s.hearts = 5; p.inv = 0; const R0 = Math.random; Math.random = () => 0.99; const h0 = s.hearts; g.hurt(1, p.pos.add(new B.Vector3(2, 0, 0)), 'melee'); out.gear.hurtLoss = +(h0 - s.hearts).toFixed(4);
  // take off the gloves -> damage drops
  R.equip('hands', null); out.gear.noGloves = +(g.dmgMul() / dm0).toFixed(4); R.equip('hands', 'fadergloves'); out.gear.badSlot = R.equip('head', 'tempokicks');
  // MP mobs: wisp has MP, gloomling none
  const at = p.pos.add(new B.Vector3(5, 0, 0)); const mk = (k, o = {}) => { const e = new window.__E(k, at.clone(), Object.assign({ aggro: 30, leash: 40 }, o)); g.enemies.push(e); return e; };
  const wisp = mk('wisp'); const gl = mk('gloomling'); wisp.passive = gl.passive = true; out.mp = { wisp: [wisp.mp, wisp.maxMp], gloom: gl.mp === undefined };
  // MP-gated casting: wisp at 6 m casts Hex Spark (spends 10 MP) until it hits 0, then never again
  g.cheats.GODMODE = true; wisp.passive = false; wisp.state = 'chase'; let casts = 0; const off = g.on('mobCast', () => casts++);
  for (let i = 0; i < 60 * 20; i++) { wisp.pos.copyFrom(p.pos.add(new B.Vector3(6, 0, 0))); step(1); }
  out.cast = { casts, mpLeft: wisp.mp }; const c0 = casts; wisp.castCd = 0; for (let i = 0; i < 60 * 6; i++) { wisp.pos.copyFrom(p.pos.add(new B.Vector3(6, 0, 0))); step(1); } out.cast.after0 = casts - c0;
  // Muted mob can't cast even with MP
  wisp.mp = 30; S.apply(wisp, 'muted', { duration: 10 }); wisp.castCd = 0; const c1 = casts; for (let i = 0; i < 60 * 3; i++) { wisp.pos.copyFrom(p.pos.add(new B.Vector3(6, 0, 0))); step(1); } out.cast.muted = casts - c1; S.clear(wisp, 'muted'); off();
  // real cast damage when not god: 0.5 heart magic hit x (1 - 13%)
  g.cheats.GODMODE = false; s.hearts = 5; p.inv = 0; wisp.mp = 30; wisp.castCd = 0; const hb = s.hearts; for (let i = 0; i < 3; i++) { wisp.pos.copyFrom(p.pos.add(new B.Vector3(6, 0, 0))); step(1); if (s.hearts < hb) break; } out.cast.hurt = +(hb - s.hearts).toFixed(4); g.cheats.GODMODE = true;
  wisp.passive = true; wisp.state = 'idle';
  // Soul Siphon on the wisp (has MP) and the gloomling (no MP): exact math
  Math.random = () => 0.99;   // no crits
  const sip = (e) => { e.hp = e.maxHp = 1000; e.passive = true; g.setLock(e); p.pos.copyFrom(e.pos.add(new B.Vector3(0, 0, -4))); g.cool.soulsiphon = 0; s.hearts = 3; s.mana = 50; const hp0 = e.hp, mp0 = e.mp; g.useCard('soulsiphon'); return { dealt: +(hp0 - e.hp).toFixed(3), mpTaken: mp0 != null ? mp0 - e.mp : null, hearts: +(s.hearts - 3).toFixed(4), mana: +(s.mana - 50).toFixed(3), cd: +g.cool.soulsiphon.toFixed(2), last: R.last }; };
  wisp.mp = 30; out.sipW = sip(wisp); out.sipG = sip(gl);
  out.sipExpected = { w: window.__RW.siphonCalc({ mp: 30 }, out.sipW.dealt), g: window.__RW.siphonCalc({}, out.sipG.dealt) };
  // MP only drains what is left: wisp at 4 MP
  wisp.mp = 4; out.sipLow = sip(wisp);
  // out of range: refused, no cooldown
  gl.pos.copyFrom(p.pos.add(new B.Vector3(0, 0, 30))); wisp.pos.copyFrom(p.pos.add(new B.Vector3(0, 0, -30))); g.setLock(null); g.cool.soulsiphon = 0; s.mana = 50; g.useCard('soulsiphon'); out.sipFar = { cd: g.cool.soulsiphon || 0, mana: s.mana };
  Math.random = R0;
  // drain the wisp's MP to 0 with siphons -> it can't cast any more
  wisp.mp = 30; for (let k = 0; k < 2; k++) { g.cool.soulsiphon = 0; s.mana = 50; g.setLock(wisp); p.pos.copyFrom(wisp.pos.add(new B.Vector3(0, 0, -4))); g.useCard('soulsiphon'); } out.drainedTo = wisp.mp;
  wisp.passive = false; wisp.state = 'chase'; wisp.castCd = 0; let cz = 0; const off2 = g.on('mobCast', () => cz++); for (let i = 0; i < 60 * 5; i++) { wisp.pos.copyFrom(p.pos.add(new B.Vector3(6, 0, 0))); step(1); } off2(); out.castAfterDrain = cz; wisp.passive = true;
  wisp.root.dispose(); wisp.alive = false; gl.root.dispose(); gl.alive = false; g.setLock(null);
  // mount: speed, no attacks, dismount on hit / cutscene / indoors; potions still allowed
  out.mountStartIndoors = R.indoors(g); g.player.teleport(new B.Vector3(-6, 0, 30), 0); step(2);   // 2026-12-13: the indoors hook is now live (farmhouse / manor): summon from open meadow
  const spOff = g.speedMul(); const ok = R.summon(); const spOn = g.speedMul(); out.mount = { ok, ratio: +(spOn / spOff).toFixed(3), mounted: R.mounted(), btnOn: document.getElementById('btnRwMount').classList.contains('on') };
  g.cool.strike = 0; const st0 = g.cool.strike; g.strike(); out.mount.strikeBlocked = (g.cool.strike || 0) === st0; g.cool.shockwave = 0; g.useCard('shockwave'); out.mount.cardBlocked = !(g.cool.shockwave > 0);
  s.potions = 1; s.hearts = 3; g.cool.potion = 0; g.useCard('potion'); out.mount.potionOk = s.hearts === 5; out.mount.stillOn = R.mounted();
  // measure travel: walk forward 1 s mounted vs not
  g.cheats.GODMODE = false; s.hearts = 5; p.inv = 0; const Rm = Math.random; Math.random = () => 0.99; out.mount.hurtLanded = g.hurt(0.5, p.pos.add(new B.Vector3(1, 0, 0)), 'melee'); Math.random = Rm; step(1); out.mount.offOnHit = !R.mounted();
  R.summon(); g.indoors = true; step(1); out.mount.offIndoors = !R.mounted(); out.mount.refusedIndoors = !R.summon(); g.indoors = false;
  R.summon(); g.cut = { update() {}, skip() {} }; R.tick(g, 1 / 60); out.mount.offCut = !R.mounted(); g.cut = null;
  out.mount.resummon = R.summon(); R.dismount(''); g.cheats.GODMODE = true;
  // save: rewards ride along in the save object
  const sv = JSON.parse(JSON.stringify(s)); out.save = { eq: sv.rewards && sv.rewards.eq, unlocks: sv.unlocks && Object.keys(sv.unlocks), costume: sv.rewards && sv.rewards.costume };
  return out; });
r.t = T;
const nG = Object.keys(T.unlocks.gear || {}).length;
ck('unlockEvent', T.unlocks.gear.length === 5 && T.unlocks.costume.length === 1 && T.unlocks.mount[0] === 'wooferglider' && T.unlocks.skill[0] === 'soulsiphon' && T.card && T.hot && Object.keys(T.eq).length === 5, { u: T.unlocks, eq: T.eq });
ck('gearStatsApply', Math.abs(T.gear.dmgRatio - 1.10) < 1e-3 && Math.abs(T.gear.spdRatio - 1.11) < 1e-3 && Math.abs(T.gear.taken - 0.87) < 1e-3 && Math.abs(T.gear.hurtLoss - 0.87) < 0.02 && Math.abs(T.gear.noGloves - 1.04) < 1e-3 && T.gear.badSlot === false, T.gear);
ck('mobMpPools', T.mp.wisp[0] === 30 && T.mp.wisp[1] === 30 && T.mp.gloom, T.mp);
ck('mpGatedCasting', T.cast.casts === 3 && T.cast.mpLeft === 0 && T.cast.after0 === 0 && T.cast.muted === 0 && Math.abs(T.cast.hurt - 0.435) < 0.02, T.cast);
const eqv = (a, b) => Math.abs(a - b) < 0.01;
ck('siphonMathHasMp', T.sipW.dealt > 9 && T.sipW.mpTaken === 15 && eqv(T.sipW.hearts, T.sipExpected.w.hearts) && eqv(T.sipW.mana, 15 * 0.6 - 5) && eqv(T.sipExpected.w.hearts, T.sipW.dealt * 0.5 / 20) && eqv(T.sipW.cd, 8), { got: T.sipW, exp: T.sipExpected.w });
ck('siphonMathNoMp', T.sipG.dealt > 9 && T.sipG.mpTaken === null && eqv(T.sipG.hearts, T.sipG.dealt * 0.5 / 20) && eqv(T.sipG.mana, -5), T.sipG);
ck('siphonDrainsOnlyMpLeft', T.sipLow.mpTaken === 4 && eqv(T.sipLow.mana, 4 * 0.6 - 5), T.sipLow);
ck('siphonOutOfRange', T.sipFar.cd === 0 && T.sipFar.mana === 50, T.sipFar);
ck('drainStopsCasting', T.drainedTo === 0 && T.castAfterDrain === 0, { mp: T.drainedTo, casts: T.castAfterDrain });
ck('mount', T.mount.ok && Math.abs(T.mount.ratio - 1.6) < 0.01 && T.mount.btnOn && T.mount.strikeBlocked && T.mount.cardBlocked && T.mount.potionOk && T.mount.stillOn && T.mount.offOnHit && T.mount.offIndoors && T.mount.refusedIndoors && T.mount.offCut && T.mount.resummon, T.mount);
console.error('MID ' + JSON.stringify(r.checks));
ck('savedInSave', T.save.eq && Object.keys(T.save.eq).length === 5 && T.save.unlocks.length === 4, T.save);
// screenshots: mounted + halo + target bars, then the gear panel; overlap of the reward buttons vs the HUD at this viewport
await pg.evaluate(async () => { const g = window.RTH, p = g.player, B = window.BABYLON, R = window.__RW.Rewards; window.__I.setDevice('touch'); const UI = (await import('/game/dev/js/ui.js')).UI; UI.applyTouchLayout(); UI.applyTouchVisibility();
  g.s.rewards.costume = 'encorehalo'; R.syncLook(); R.syncButtons(); const w = new window.__E('wisp', p.pos.add(new B.Vector3(Math.sin(p.yaw) * 4, 0, Math.cos(p.yaw) * 4)), { passive: true }); w.passive = true; w.mp = 12; w.hp = w.maxHp * 0.6; g.enemies.push(w); g.setLock(w); R.summon(); window.__step(12, true); });
try { await pg.screenshot({ path: `${OUT}/rewards_mounted_${VW}x${VH}.png`, timeout: 60000 });
r.tgt = await pg.evaluate(() => { const el = document.getElementById('rwTgt'); const p = window.RTH.player; const R = window.__RW.Rewards; const why0 = R._why; R._t = 0; R.tick(window.RTH, 1 / 60); return { why0, why: R._why, maxHp: p.lockTarget && p.lockTarget.maxHp, lock: !!p.lockTarget, kind: p.lockTarget && p.lockTarget.kind, el: el && el.className, tf: el && el.style.transform, mp: el && el.children[1].style.display, scr: !!window.RTH._screenOf }; });
ck('targetBars', r.tgt.lock && r.tgt.el === 'rwtgt' && r.tgt.mp === '', r.tgt); } catch (e) { r.shotErr = (r.shotErr || []).concat(String(e).slice(0, 80)); }
await pg.evaluate(() => { const g = window.RTH, R = window.__RW.Rewards; g.cool.soulsiphon = 0; R.dismount(''); g.s.mana = 50; g.useCard('soulsiphon'); window.__step(3, true); });
try { await pg.screenshot({ path: `${OUT}/rewards_siphon_${VW}x${VH}.png`, timeout: 60000 }); } catch (e) { r.shotErr = (r.shotErr || []).concat(String(e).slice(0, 80)); }
const ov = await pg.evaluate(() => { const R = e => e && e.offsetParent !== null ? e.getBoundingClientRect() : null; const hit = (a, c) => a && c && a.left < c.right - 1 && a.right > c.left + 1 && a.top < c.bottom - 1 && a.bottom > c.top + 1;
  const mine = ['btnRwGear', 'btnRwMount'].map(id => [id, R(document.getElementById(id))]); const others = {}; document.querySelectorAll('#touch .tctl:not(.joyh):not(.off)').forEach(e => others['btn:' + e.dataset.id] = e);
  for (const id of ['objective', 'minimap', 'music', 'stRow', 'hotbar']) others[id] = document.getElementById(id); document.querySelectorAll('#iconRow .tbtn').forEach((e, i) => { if (!['btnRwGear', 'btnRwMount'].includes(e.id)) others['icon:' + (e.id || i)] = e; });
  const bad = []; for (const [id, a] of mine) { if (!a) { bad.push(id + ':hidden'); continue; } if (a.right > innerWidth + 1 || a.bottom > innerHeight + 1 || a.left < -1 || a.top < -1) bad.push(id + ':offscreen'); for (const [k, e] of Object.entries(others)) if (hit(a, R(e))) bad.push(id + '~' + k); }
  return { bad, mine: mine.map(([id, a]) => a && [id, Math.round(a.left), Math.round(a.top), Math.round(a.width)]), row: (b => b && [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)])(R(document.getElementById('iconRow'))) }; });
ck('rewardButtonsNoOverlap', !ov.bad.length, ov);
await pg.evaluate(() => { window.__RW.Rewards.openPanel(); });
await pg.waitForTimeout(400);
const pn = await pg.evaluate(() => { const P = document.getElementById('panel'); const b = P.getBoundingClientRect(); return { fits: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight + 1, items: P.querySelectorAll('.rwitem').length, on: P.querySelectorAll('.rwitem.on').length, minH: Math.min(...[...P.querySelectorAll('.rwitem')].map(e => e.getBoundingClientRect().height)), scroll: P.scrollHeight > P.clientHeight }; });
ck('panelFitsTouch', pn.fits && pn.items === 6 && pn.on === 6 && pn.minH >= 36, pn);
try { await pg.screenshot({ path: `${OUT}/rewards_panel_${VW}x${VH}.png`, timeout: 60000 }); } catch (e) { r.shotErr = (r.shotErr || []).concat(String(e).slice(0, 80)); }
r.errs = clean(errs); ck('noPageErrors', !r.errs.length, r.errs);
r.pass = Object.values(r.checks).every(c => c.ok); console.log(JSON.stringify(r, null, 0)); await ctx.close(); await b.close(); srv.close(); process.exit(r.pass ? 0 : 1);
