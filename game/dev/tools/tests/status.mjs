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
// status.mjs (2026-12-12, owner 2:49 AM PT "build it with the proposed numbers", README owner log 114): the shared status core.
// Proves: apply / expire, stack cap, hard-control immunity + diminishing, boss halving, cleanse / dispel, mob self-buffs change stats,
// mob debuffs on hit, Off-Key from 5 note hits, Bass Shake from Bass Drop, BONK stun, Kind Heart, Second Wind, HUD icons appear and
// drain, mob icons over the locked target, no overlap at 800x360. Headless Chromium + SwiftShader: NOT owner hardware.
const r = { checks: {} }; const ck = (k, ok, v) => { r.checks[k] = { ok: !!ok, v }; };
const clean = errs => errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8);
const { ctx, pg, errs } = await boot('climb');
await pg.evaluate(() => window.__clearUI());
await pg.evaluate(async () => { const S = await import('/game/dev/js/status.js'); window.__S = S.Status; window.__D = (await import('/game/dev/js/status-data.js')); window.__E = (await import('/game/dev/js/entities.js')).Enemy; window.__step(30); });
const T = await pg.evaluate(async () => {
  const S = window.__S, g = window.RTH, p = g.player, step = window.__step, out = {}; const B = window.BABYLON;
  const clr = o => { for (const k in (o.status || {})) S.clear(o, k, true); o.statusImmune = {}; o.statusDR = {}; };
  // 1 apply / expire + speed
  const sp0 = g.speedMul(); S.apply(p, 'tempo'); const sp1 = g.speedMul(); const had = S.has(p, 'tempo'); step(6.2 * 60); out.tempo = { sp0, sp1, had, after: S.has(p, 'tempo'), sp2: g.speedMul() };
  // 2 stack cap
  for (let i = 0; i < 5; i++) S.apply(p, 'bleed'); out.bleed = p.status.bleed.stacks; clr(p);
  // 3 hard control: frozen 5 s, refused while running, 3 s immunity, diminishing re-apply (x0.5), 4th inside the window refused
  const a1 = S.apply(p, 'frozen'); const fr = p.frozen; const a2 = S.apply(p, 'frozen'); step(5.1 * 60); const free = !p.frozen && !S.has(p, 'frozen'); const imm = +(p.statusImmune.frozen || 0).toFixed(2);
  const a3 = S.apply(p, 'frozen'); step(3.0 * 60); const a4 = S.apply(p, 'frozen'); const d4 = p.status.frozen && p.status.frozen.dur; step(2.6 * 60 + 3.05 * 60); const a5 = S.apply(p, 'frozen'); const d5 = p.status.frozen && p.status.frozen.dur;
  step(1.3 * 60 + 3.05 * 60); const a6 = S.apply(p, 'frozen');
  out.hard = { a1, fr, a2, free, imm, a3, a4, d4, a5, d5, a6, frozenAfter: p.frozen }; clr(p); p.frozen = false; p._statusFroze = false; S._recalc(p);
  // 4 boss halving
  const boss = { boss: true, alive: true, pos: p.pos.clone() }; S.apply(boss, 'stun', { duration: 2 }); const bd = boss.status.stun.dur; for (let i = 0; i < 70; i++) S.tick(boss, 1 / 60); out.boss = { dur: bd, gone: !boss.status.stun, imm: +(boss.statusImmune.stun || 0).toFixed(1), again: S.apply(boss, 'stun') };
  // 5 cleanse / dispel
  S.apply(p, 'sournote'); S.apply(p, 'muted'); S.apply(p, 'tempo'); const c1 = S.cleanse(p, 9, 'potion'); const left1 = Object.keys(p.status); const c2 = S.cleanse(p, 1); const left2 = Object.keys(p.status);
  const d1 = S.dispel(p); out.cleanse = { c1, left1, c2, left2, d1, left3: Object.keys(p.status) }; clr(p); S._recalc(p);
  // Muted blocks cards
  S.apply(p, 'muted'); g.s.cards.includes('shockwave') || g.s.cards.push('shockwave'); g.cool.shockwave = 0; g.useCard('shockwave'); out.mutedBlocks = !(g.cool.shockwave > 0); clr(p); S._recalc(p); g.cool.shockwave = 0;
  // 6 mob self-buff changes stats (seeded RNG): fox Tempo on aggro -> faster chase; moss Golden Hour at low HP; armor Bass Wall halves physical
  const R0 = Math.random; Math.random = () => 0; g.cheats.GODMODE = true;   // mobs chase during these steps: keep him standing
  const at = p.pos.add(new B.Vector3(6, 0, 0)); const mk = k => { const e = new window.__E(k, at.clone(), { aggro: 30, leash: 40 }); g.enemies.push(e); return e; };
  const fox0 = mk('fox'); fox0.passive = true; step(2); const sp = fox0.statMods ? fox0.statMods.speed : 1; fox0.passive = false; fox0.state = 'chase'; step(1); out.foxBuff = { buffed: S.has(fox0, 'tempo'), speed: fox0.statMods.speed, before: sp };
  // measure chase speed with and without Tempo
  const meas = (e) => { e.pos.copyFrom(p.pos.add(new B.Vector3(8, 0, 0))); e.cool = 99; const x0 = B.Vector3.Distance(e.pos, p.pos); step(30); return (x0 - B.Vector3.Distance(e.pos, p.pos)) / 0.5; };
  const v1 = meas(fox0); S.clear(fox0, 'tempo'); fox0._stF = { tempo0: 1 }; const v0 = meas(fox0); out.foxSpeed = { withTempo: +v1.toFixed(2), without: +v0.toFixed(2) }; fox0.root.dispose(); fox0.alive = false;
  const moss = mk('moss'); moss.state = 'chase'; moss.hp = moss.maxHp * 0.3; const h0 = moss.hp; step(2); const regenOn = S.has(moss, 'goldenhour'); step(5.2 * 60); out.mossRegen = { on: regenOn, hp0: Math.round(h0), hp1: Math.round(moss.hp) }; moss.root.dispose(); moss.alive = false;
  const arm = mk('armor'); arm.state = 'chase'; step(2); const hpA = arm.hp; g.damage(arm, 10, { kb: 0 }); const physLoss = hpA - arm.hp; const hpB = arm.hp; g.damage(arm, 10, { kb: 0, card: true }); const magLoss = hpB - arm.hp;
  out.armor = { wall: S.has(arm, 'basswall'), physLoss: +physLoss.toFixed(2), magLoss: +magLoss.toFixed(2) }; arm.root.dispose(); arm.alive = false;
  // mob Mosh hits harder; mob debuff on hit (fox -> Bleed)
  g.cheats.GODMODE = false; g.s.hearts = 5; p.inv = 0; const blob = mk('blob'); S.apply(blob, 'mosh'); const hB = g.s.hearts; g.enemyHitsPlayer(blob, 0.5); out.mosh = { lost: +(hB - g.s.hearts).toFixed(2) }; blob.root.dispose(); blob.alive = false;
  p.inv = 0; const fox = mk('fox'); g.enemyHitsPlayer(fox, 0.5); out.foxBleed = S.has(p, 'bleed'); clr(p); S._recalc(p);
  // Off-Key from 5 note hits; Bass Drop -> Bass Shake; headbutt stun
  const dummy = mk('gloomling'); dummy.passive = true; dummy.maxHp = dummy.hp = 99999; for (let i = 0; i < 5; i++) g.damage(dummy, 1, { ranged: 'note', kb: 0 }); const ok1 = S.has(dummy, 'offkey');
  const hD = dummy.hp; g.damage(dummy, 10, { kb: 0 }); out.offkey = { on: ok1, loss: +(hD - dummy.hp).toFixed(2) };
  g.area(6.5, 0.1, '#9a4dff', 'bassdrop'); out.bassShake = { on: S.has(dummy, 'bassshake'), speed: dummy.statMods.speed };
  S.clear(dummy, 'stun'); dummy.statusImmune = {}; dummy.hit(1, p.pos, g, { stun: 1.0, kb: 0 }); out.bonk = { on: S.has(dummy, 'stun'), dur: dummy.status.stun && dummy.status.stun.dur };
  Math.random = R0;
  // Kind Heart eats one hit; Second Wind revives at 1 heart
  g.s.hearts = 5; p.inv = 0; S.apply(p, 'kindheart'); const k1 = g.hurt(1, dummy.pos, 'melee'); const k2s = S.has(p, 'kindheart'); out.kindheart = { blocked: k1 === false, gone: !k2s, hearts: g.s.hearts };
  S.apply(p, 'secondwind'); p.inv = 0; g.s.hearts = 0.5; g.hurt(1, null, 'env'); out.secondwind = { hearts: g.s.hearts, used: !S.has(p, 'secondwind') };
  // 7 HUD: 4+ icons, gold / purple rims, stack count, draining ring; mob icons over the locked target
  clr(p); S._recalc(p); S.apply(p, 'tempo'); S.apply(p, 'goldenhour'); S.apply(p, 'bleed'); S.apply(p, 'bleed'); S.apply(p, 'sundered');
  window.__I.setDevice('touch'); const UI = (await import('/game/dev/js/ui.js')).UI; UI.applyTouchLayout(); UI.applyTouchVisibility();
  g.setLock(dummy); S.apply(dummy, 'bassshake'); step(12, true);
  const row = document.getElementById('stRow'); const ics = [...row.querySelectorAll('.sti')]; const pA = ics.map(e => e.firstChild.style.getPropertyValue('--p'));
  out.hud = { n: ics.length, buffs: row.querySelectorAll('.sti.buff').length, debuffs: row.querySelectorAll('.sti.debuff').length, stack: (row.querySelector('.sti .sk') || {}).textContent, pA,
    rim: [getComputedStyle(row.querySelector('.sti.buff .rg')).getPropertyValue('--c').trim(), getComputedStyle(row.querySelector('.sti.debuff .rg')).getPropertyValue('--c').trim()],
    mob: (() => { const m = document.getElementById('stMob'); return { shown: !m.classList.contains('hidden'), n: m.children.length }; })() };
  step(60, true); out.hud.pB = [...row.querySelectorAll('.sti')].map(e => e.firstChild.style.getPropertyValue('--p'));
  return out; });
r.t = T;
ck('applyExpire', T.tempo.had && !T.tempo.after && Math.abs(T.tempo.sp1 / T.tempo.sp0 - 1.5) < 0.01 && T.tempo.sp2 === T.tempo.sp0, T.tempo);
ck('stackCap3', T.bleed === 3, T.bleed);
ck('hardControl', T.hard.a1 && T.hard.fr && !T.hard.a2 && T.hard.free && T.hard.imm > 2.8 && !T.hard.a3 && T.hard.a4 && Math.abs(T.hard.d4 - 2.5) < 0.01 && T.hard.a5 && Math.abs(T.hard.d5 - 1.25) < 0.01 && !T.hard.a6, T.hard);
ck('bossHalved15sImmune', Math.abs(T.boss.dur - 1) < 0.01 && T.boss.gone && T.boss.imm > 14 && !T.boss.again, T.boss);
ck('cleanseDispel', T.cleanse.c1 === 1 && !T.cleanse.left1.includes('sournote') && T.cleanse.left1.includes('muted') && T.cleanse.c2 === 1 && !T.cleanse.left2.includes('muted') && T.cleanse.d1 === 1 && T.cleanse.left3.length === 0, T.cleanse);
ck('mutedBlocksCards', T.mutedBlocks, T.mutedBlocks);
ck('mobSelfBuffChangesStats', T.foxBuff.buffed && T.foxBuff.speed === 1.5 && T.foxSpeed.withTempo > T.foxSpeed.without * 1.3 && T.mossRegen.on && T.mossRegen.hp1 > T.mossRegen.hp0 && T.armor.wall && T.armor.physLoss < T.armor.magLoss * 0.7, { fox: T.foxBuff, speed: T.foxSpeed, moss: T.mossRegen, armor: T.armor });
ck('mobMoshAndDebuffOnHit', T.mosh.lost > 0.5 && T.foxBleed, { mosh: T.mosh, bleed: T.foxBleed });
ck('offKeyBassShakeBonk', T.offkey.on && T.offkey.loss > 11.5 && T.bassShake.on && Math.abs(T.bassShake.speed - 0.6) < 0.01 && T.bonk.on, { offkey: T.offkey, bass: T.bassShake, bonk: T.bonk });
ck('kindHeartSecondWind', T.kindheart.blocked && T.kindheart.gone && T.secondwind.hearts === 1 && T.secondwind.used, { kh: T.kindheart, sw: T.secondwind });
ck('hudIconsDrain', T.hud.n === 4 && T.hud.buffs === 2 && T.hud.debuffs === 2 && T.hud.stack === '2' && T.hud.pB.some((v, i) => parseFloat(v) < parseFloat(T.hud.pA[i])) && T.hud.mob.shown && T.hud.mob.n >= 1, T.hud);
// overlap at this viewport: the status row vs every other HUD box
const ov = await pg.evaluate(() => { const R = e => e && e.offsetParent !== null ? e.getBoundingClientRect() : null; const row = R(document.getElementById('stRow')); const hit = (a, c) => a && c && a.left < c.right && a.right > c.left && a.top < c.bottom && a.bottom > c.top;
  const others = { tracker: document.getElementById('objective'), minimap: document.getElementById('minimap'), music: document.getElementById('music'), icons: document.getElementById('iconRow'), pill: (document.querySelector('.rx-sync') || {}).closest ? document.querySelector('.rx-sync').closest('button') || document.querySelector('.rx-sync') : null, joystick: document.querySelector('#joy .joy-base') };
  document.querySelectorAll('#touch .tctl:not(.joyh):not(.off)').forEach(e => others['btn:' + e.dataset.id] = e);
  const bad = Object.entries(others).filter(([k, e]) => e && (e.innerHTML || '').trim() !== '' || k === 'minimap' || k === 'joystick').filter(([k, e]) => hit(row, R(e))).map(([k]) => k);
  return { row: row && [row.left, row.top, row.width, row.height].map(Math.round), tracker: R(document.getElementById('objective')) && (b => [b.left, b.top, b.width, b.height].map(Math.round))(R(document.getElementById('objective'))), bad }; });
ck('statusRowNoOverlap', !ov.bad.length && ov.row, ov);
await pg.screenshot({ timeout: 120000, path: `${OUT}/status_hud_${VW}x${VH}.png` });
r.errs = clean(errs); ck('noPageErrors', !r.errs.length, r.errs);
r.pass = Object.values(r.checks).every(c => c.ok); console.log(JSON.stringify(r, null, 0)); await ctx.close(); await b.close(); srv.close(); process.exit(r.pass ? 0 : 1);
