// devmounts.mjs (2026-12-13, owner 3:00 AM PT code DEVMOUNT = Pink Wolf mount with its own attacks, 3:01 AM PT code DEVFLY = Dev Dragon that flies).
// Proves: each code unlocks + equips + summons its mount outdoors; speedMul x2.0 (= "+100 run speed") and he really covers ~2x the ground;
// wolf Fang Snap / Pounce Rush / Moon Howl deal damage (+ Stun / Fear) and the normal ATTACK button bites; a hit does not knock him off (sturdy);
// a mount is refused / dropped indoors (manor); the dragon takes off, climbs, stops at the ceiling, hovers, descends and lands on the ground,
// and dropping it inside the manor in the air puts him on the floor (never under it). PART=fresno also flies over Fresno (1002) and reads perf.
// usage: ROOT=<repo> PORT=8123 [OUT=dir] [PART=all|fresno] node devmounts.mjs   (headless Chromium + SwiftShader: NOT owner hardware)
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const PORT = +(process.env.PORT || 8123); const PART = process.env.PART || 'all';
const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360); const OUT = process.env.OUT || 'shots/devmounts'; fs.mkdirSync(OUT, { recursive: true });
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ogg': 'audio/ogg', '.mp4': 'video/mp4', '.ktx2': 'image/ktx2', '.env': 'application/octet-stream' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const HASH = '46da4234ee1b89af742b2654137ade8237addc2b1a9a97f373f3a409ceab200c';
const mkSave = (lessonId, extra = {}) => Object.assign({ v: 1, area: 'meadow', lesson: 0, lessonId, lessonV: 3, trainingDone: false, cheated: false, hearts: 5, maxHearts: 5, mana: 0, maxMana: 100, syn: 0, brokenBank: 0, brokenTotal: 0, collected: {}, xp: 0, level: 1, potions: 0, weapons: { mic: 1 }, weapon: 'mic', hoodie: 1, cards: ['strike', 'shockwave', 'potion'], hotbar: ['strike', 'shockwave', 'potion', null, null, null, null, null], flags: { prologue: true, bowGiven: 1, letter: 1 }, memories: [], chestsOpened: {}, pos: null, checkpoint: null, realm1: { cleared: false, level: 1, intro: 1, level2Intro: false, level2Cleared: false } }, extra);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function boot(save, keepStorage = null) {
  const ctx = keepStorage || await b.newContext({ viewport: { width: VW, height: VH }, hasTouch: true }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 240)); });
  await pg.route(/supabase\.co|vendor\/supabase|jsdelivr|unpkg|googleapis|drive\.google/, r => r.abort());
  await pg.addInitScript(() => { sessionStorage.setItem('rth_autostart', 'continue'); });   // skip PLAY NOW like verify.mjs (this missing line was the 'boot stall')
  if (save) await pg.addInitScript(([hash, save]) => { if (!localStorage.getItem('_minit')) { localStorage.setItem('_minit', '1'); localStorage.setItem('rth_access', hash); localStorage.setItem('rth3_settings_v1', JSON.stringify({ quality: 'LOW' })); localStorage.setItem('rth3_save_v1', JSON.stringify(save)); } }, [HASH, save]);
  await pg.goto(`http://localhost:${PORT}/game/dev/index.html`, { timeout: 180000 });
  try { await pg.waitForSelector('[data-offline]', { timeout: 60000 }); await pg.click('[data-offline]'); } catch (e) { errs.push('no offline button'); }
  try { await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.world && window.RTH.player, null, { timeout: 180000 }); } catch (e) { await pg.screenshot({ timeout: 120000, path: `${OUT}/bootfail.png` }).catch(() => {}); const txt = await pg.evaluate(() => document.body.innerText.slice(0, 400)).catch(() => ''); console.log(JSON.stringify({ bootFail: true, txt, errs, state: await pg.evaluate(() => window.RTH && window.RTH.state) })); process.exit(2); }
  await pg.waitForTimeout(3000);
  await pg.evaluate(async () => {
    const I = (await import('/game/dev/js/input.js')).Input; const G = window.RTH_G; const g = window.RTH;
    G.engine.stopRenderLoop(); G.lockScale = true;
    window.__step = (n, render = false) => { for (let i = 0; i < n; i++) { I.update(1 / 60); g.update(1 / 60); G.time = (G.time || 0) + 1 / 60; } if (render) G.scene.render(); };
    window.__clearUI = () => { try { document.querySelectorAll('#authGate').forEach(e => e.remove()); } catch (e) {} let k = 0; while (k++ < 40 && (g.cut || (window.__dlg && window.__dlg()))) { if (g.cut) g.cut.skip ? g.cut.skip() : null; window.__step(2); } };
    const B = window.BABYLON; window.__tp = (x, y, z, yaw = 0) => { g.player.teleport(new B.Vector3(x, y, z), yaw); g.player.pos.y = g.world.groundAt(x, z, y + 0.1); /* teleport looks 5 m up and landed on the upper storey */ if (g.cam && g.cam.recenter) g.cam.recenter(yaw); window.__step(20); };
    window.__perf = () => { const sc = G.scene; const si = new B.SceneInstrumentation(sc); si.captureFrameTime = true; const dc = []; const t0 = performance.now(); for (let i = 0; i < 12; i++) { sc.render(); dc.push(si.drawCallsCounter.current); } const ms = (performance.now() - t0) / 12; si.dispose();
      return { ms: Math.round(ms), tris: Math.round(sc.getActiveIndices() / 3), draw: Math.round(dc.slice(2).reduce((a, b_) => a + b_, 0) / (dc.length - 2)), active: sc.getActiveMeshes().length, meshes: sc.meshes.length, enabledManor: sc.meshes.filter(m => m.isEnabled() && /^manor_|^m[A-Z]/.test(m.name)).length, byRoot: window.__DUMP ? (() => { const am = sc.getActiveMeshes(), c = {}; for (let i = 0; i < am.length; i++) { let n = am.data[i]; while (n.parent) n = n.parent; c[n.name] = (c[n.name] || 0) + 1; } return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 12); })() : undefined }; };
  });
  return { ctx, pg, errs };
}

const r = { checks: {} }; const ck = (k, ok, v) => { r.checks[k] = { ok: !!ok, v }; };
const clean = errs => errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|no offline button/i.test(e)).slice(0, 8);
const shot = async (pg, name) => { await pg.evaluate(() => window.RTH_G.scene.render()); await pg.screenshot({ timeout: 120000, path: `${OUT}/${name}.png`, timeout: 120000 }); };
const save = PART === 'fresno' ? mkSave('move', { area: 'level', flags: { prologue: true, skipTraining: 1 }, trainingDone: true, lvl: { cur: 1002, max: 1002, done: {}, intro: { 1002: 1 }, travel: {}, items: {}, whale: 1 } }) : mkSave('move', { flags: { prologue: true } });
const { ctx, pg, errs } = await boot(save);
await pg.evaluate(() => window.__clearUI());
await pg.evaluate(async () => { const g = window.RTH; window.__R = (await import('/game/dev/js/rewards.js')).Rewards; window.__I = (await import('/game/dev/js/input.js')).Input; window.__S = (await import('/game/dev/js/status.js')).Status; window.__E = (await import('/game/dev/js/entities.js')).Enemy; window.__M = await import('/game/dev/js/mounts.js');
  window.__walk = (n) => { const p = g.player, a = p.pos.clone(); for (let i = 0; i < n; i++) window.__step(1); return BABYLON.Vector3.Distance(new BABYLON.Vector3(a.x, 0, a.z), new BABYLON.Vector3(p.pos.x, 0, p.pos.z)); };
  window.__perf2 = () => { const sc = window.RTH_G.scene; const si = new BABYLON.SceneInstrumentation(sc); const dc = []; const t0 = performance.now(); for (let i = 0; i < 8; i++) { sc.render(); dc.push(si.drawCallsCounter.current); } const ms = (performance.now() - t0) / 8; si.dispose(); return { ms: Math.round(ms), draw: Math.round(dc.slice(2).reduce((a, b) => a + b, 0) / (dc.length - 2)), tris: Math.round(sc.getActiveIndices() / 3), active: sc.getActiveMeshes().length }; };
});
// an open outdoor spot (meadow: the clickmove.mjs patch; Fresno: where the level put him)
const outdoor = PART === 'fresno' ? null : [-6, 30];
const tpOut = () => pg.evaluate((o) => { const g = window.RTH; if (o) window.__tp(o[0], 0, o[1], 0); else window.__step(5); window.__clearUI(); return { indoors: window.__R.indoors(g) }; }, outdoor);

if (PART !== 'fresno') {
  ck('outdoorSpot', !(await tpOut()).indoors);
  // ---------- DEVMOUNT ----------
  const a = await pg.evaluate(() => { const g = window.RTH, R = window.__R; const base = g.speedMul(); const msg = g.enterCode('DEVMOUNT'); window.__step(10);
    return { msg: String(msg).slice(0, 60), unlocked: (g.s.unlocks.mount || []).includes('pinkwolf'), sel: g.s.rewards && g.s.rewards.mount, mounted: R.mounted(), id: R.mountId, ratio: +(g.speedMul() / base).toFixed(3), rideY: g.rideY }; });
  ck('devmount_unlocks_equips_rides', a.unlocked && a.sel === 'pinkwolf' && a.mounted && a.id === 'pinkwolf', a); ck('devmount_speed_x2', Math.abs(a.ratio - 2) < 0.01, a.ratio);
  // real ground covered: hold W for 1.5 s with and without the wolf (same spot, same heading)
  const walkFor = async (mounted) => { await pg.evaluate((m) => { const R = window.__R; if (!m && R.mounted()) R.dismount(''); if (m && !R.mounted()) R.summon(); window.__tp(-6, 0, 30, 0); }, mounted);
    await pg.keyboard.down('w'); await pg.waitForTimeout(80); const d = await pg.evaluate(() => window.__walk(90)); await pg.keyboard.up('w'); await pg.evaluate(() => window.__step(30)); return d; };
  const dOn = await walkFor(true); const dOff = await walkFor(false); ck('devmount_covers_2x_ground', dOn / dOff > 1.8 && dOn / dOff < 2.4, { wolf: +dOn.toFixed(2), foot: +dOff.toFixed(2), ratio: +(dOn / dOff).toFixed(2) });
  await pg.evaluate(() => { window.__tp(-6, 0, 30, 0); window.__R.summon(); window.__step(5); }); await shot(pg, 'wolf_ride');
  await pg.evaluate(() => { const g = window.RTH; g.cam.yaw = g.player.a.yaw + Math.PI * 0.6; g.cam.pitch = 0.2; window.__step(20); }); await shot(pg, 'wolf_side');
  // ---------- wolf attacks ----------
  const at = await pg.evaluate(() => { const g = window.RTH, p = g.player, R = window.__R, W = window.__M.WolfAtk, V = BABYLON.Vector3, E = window.__E, S = window.__S; const out = {};
    const f = new V(Math.sin(p.a.yaw), 0, Math.cos(p.a.yaw)); const mk = (d) => { const e = new E('blob', p.pos.add(f.scale(d)), { hpMul: 30 }); e.passive = true; g.enemies.push(e); return e; };
    for (const k in W.cd) W.cd[k] = 0; let e = mk(2); let h0 = e.hp; R.mountAttack(g, 'bite'); out.bite = +(h0 - e.hp).toFixed(1);
    for (const k in W.cd) W.cd[k] = 0; g.cool.strike = 0; h0 = e.hp; g.strike(); out.strikeButtonBites = +(h0 - e.hp).toFixed(1); out.lastKind = W.last && W.last.kind;
    e.alive = false; e.root && e.root.setEnabled(false); g.enemies.splice(g.enemies.indexOf(e), 1);
    e = mk(6); h0 = e.hp; const p0 = p.pos.clone(); for (const k in W.cd) W.cd[k] = 0; R.mountAttack(g, 'pounce'); out.pounce = +(h0 - e.hp).toFixed(1); out.pounceStun = S.has(e, 'stun'); out.pounceMoved = +V.Distance(p0, p.pos).toFixed(2);
    e.alive = false; e.root && e.root.setEnabled(false); g.enemies.splice(g.enemies.indexOf(e), 1);
    const ring = [mk(3), mk(-3)]; ring[1].pos.x += 2; const hs = ring.map(x => x.hp); for (const k in W.cd) W.cd[k] = 0; R.mountAttack(g, 'howl');
    out.howl = ring.map((x, i) => +(hs[i] - x.hp).toFixed(1)); out.howlStun = ring.map(x => S.has(x, 'stun')); out.howlFear = ring.map(x => S.has(x, 'fear'));
    out.cooldownRefuses = R.mountAttack(g, 'howl') === 0; ring.forEach(x => { x.alive = false; x.root && x.root.setEnabled(false); g.enemies.splice(g.enemies.indexOf(x), 1); });
    const hb = g.s.hearts; g.cheats.GODMODE = false; p.inv = 0; g.hurt(0.5, p.pos.add(f), 'physical'); window.__step(3); out.hurtDealt = +(hb - g.s.hearts).toFixed(2); out.stillMountedAfterHit = R.mounted(); g.s.hearts = hb;
    return out; });
  ck('wolf_bite_damages', at.bite > 0, at.bite); ck('wolf_attack_button_bites', at.strikeButtonBites > 0 && at.lastKind === 'bite', at); ck('wolf_pounce_damages_stuns_moves', at.pounce > 0 && at.pounceStun && at.pounceMoved > 3, at);
  ck('wolf_howl_area_stun_fear', at.howl.every(x => x > 0) && at.howlStun.every(Boolean) && at.howlFear.every(Boolean), at); ck('wolf_cooldown', at.cooldownRefuses); ck('wolf_sturdy_not_knocked_off', at.stillMountedAfterHit, at);
  // ---------- indoors: refused in the manor foyer, dropped when he walks in ----------
  const ind = await pg.evaluate(() => { const g = window.RTH, R = window.__R; window.__tp(6.4, 0.37, -50, Math.PI); window.__step(4); const droppedInside = !R.mounted(); const refused = !R.summon(); return { indoors: R.indoors(g), droppedInside, refused }; });
  ck('mount_dropped_and_refused_indoors', ind.indoors && ind.droppedInside && ind.refused, ind);
}
// ---------- DEVFLY ----------
await tpOut();
const fa = await pg.evaluate(() => { const g = window.RTH, R = window.__R; if (R.mounted()) R.dismount(''); window.__step(2); const base = g.speedMul(); g.enterCode('DEVFLY'); window.__step(10);
  return { unlocked: (g.s.unlocks.mount || []).includes('devdragon'), sel: g.s.rewards.mount, mounted: R.mounted(), id: R.mountId, ratio: +(g.speedMul() / base).toFixed(3) }; });
ck('devfly_unlocks_equips_rides', fa.unlocked && fa.sel === 'devdragon' && fa.mounted && fa.id === 'devdragon', fa); ck('devfly_speed_x2', Math.abs(fa.ratio - 2) < 0.01, fa.ratio);
const ground = await pg.evaluate(() => window.__perf2()); await shot(pg, 'dragon_ground');
const fl = await pg.evaluate(() => { const g = window.RTH, p = g.player, I = window.__I, w = g.world, F = window.__M.FLY; const h = () => +(p.pos.y - w.groundAt(p.pos.x, p.pos.z, p.pos.y)).toFixed(2); const out = {};
  I.inject('jump'); window.__step(1); I._virt.jump = true; window.__step(120); out.after2s = h(); out.air = !!p.dragonAir;
  window.__step(600); out.atCeiling = h(); I._virt.jump = false; window.__step(30); const h1 = h(); window.__step(60); out.hoverDrift = +Math.abs(h() - h1).toFixed(2); out.ceiling = F.ceiling;
  return out; });
ck('dragon_climbs', fl.air && fl.after2s > 5, fl); ck('dragon_ceiling', fl.atCeiling <= fl.ceiling + 0.1 && fl.atCeiling > fl.ceiling - 3, fl); ck('dragon_hovers', fl.hoverDrift < 0.5, fl);
const air = await pg.evaluate(() => window.__perf2()); r.perf = { ground, air };
await pg.evaluate(() => { const g = window.RTH; g.cam.pitch = 0.35; window.__step(20); }); await shot(pg, 'dragon_air');
if (PART !== 'fresno') {
  // flies over the treetops (colliders ignored up high) and lands back on the ground
  const ld = await pg.evaluate(() => { const g = window.RTH, p = g.player, I = window.__I, w = g.world; I._virt.crouch = true; let k = 0; while (p.dragonAir && k++ < 900) window.__step(1); I._virt.crouch = false; window.__step(5);
    return { landed: !p.dragonAir, onGround: !!p.onGround, aboveGround: +(p.pos.y - w.groundAt(p.pos.x, p.pos.z, p.pos.y + 1)).toFixed(3), frames: k, stillMounted: window.__R.mounted() }; });
  ck('dragon_lands_on_ground', ld.landed && ld.onGround && Math.abs(ld.aboveGround) < 0.05 && ld.stillMounted, ld);
  // into the manor while in the air: dropped, on the floor, not under it
  const di = await pg.evaluate(() => { const g = window.RTH, p = g.player, I = window.__I, w = g.world, R = window.__R; I.inject('jump'); window.__step(1); I._virt.jump = true; window.__step(40); I._virt.jump = false;
    p.pos.x = 6.4 - 10; p.pos.z = -46 - 10; p.pos.y = 2.6; window.__step(4); const fy = w.groundAt(p.pos.x, p.pos.z, p.pos.y + 0.5);
    return { mounted: R.mounted(), air: !!p.dragonAir, y: +p.pos.y.toFixed(2), floor: +fy.toFixed(2), indoors: R.indoors(g) }; });
  ck('dragon_dropped_indoors_lands_on_floor', !di.mounted && !di.air && di.indoors && di.y >= di.floor - 0.05 && di.y < di.floor + 0.6, di);
  // cutscene drops him too
  const cu = await pg.evaluate(() => { const g = window.RTH, R = window.__R; window.__tp(-6, 0, 30, 0); R.summon(); window.__step(2); const was = R.mounted(); g.cut = { skip() {} }; R.tick(g, 1 / 60); const after = R.mounted(); g.cut = null; return { was, after }; });
  ck('dragon_off_in_cutscene', cu.was && !cu.after, cu);
  // touch: the DOWN button only exists while flying
  const tb = await pg.evaluate(() => { const g = window.RTH, R = window.__R, I = window.__I; R.summon(); window.__step(2); const el0 = document.getElementById('flyDown'); const vis0 = !!(el0 && !el0.classList.contains('hidden'));
    I.inject('jump'); window.__step(1); I._virt.jump = true; window.__step(30); I._virt.jump = false; const el = document.getElementById('flyDown'); const vis1 = !!(el && !el.classList.contains('hidden')); return { groundVisible: vis0, airVisible: vis1, device: I.device }; });
  ck('touch_down_button_only_while_flying', !tb.groundVisible && (tb.device !== 'touch' || tb.airVisible), tb);
}
r.errs = clean(errs); const bad = Object.entries(r.checks).filter(([, v]) => !v.ok).map(([k]) => k); r.pass = bad.length === 0 && r.errs.length === 0; r.fail = bad;
console.log(JSON.stringify(r)); await ctx.close(); await b.close(); srv.close(); process.exit(0);
