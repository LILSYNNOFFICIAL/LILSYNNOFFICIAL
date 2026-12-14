// drive.mjs (2026-12-13, Hark): Shadow City driving (README owner log 152, js/shadowdrive.js + mounts.js buildCar + MOUNTS.neonride).
// Proves on a Shadow City level (default 124): the Neon Ride is parked beside the start; 'Drive' puts him in it (mount system, rideY);
// driving covers >= 2x the ground of running; driving into a mob rams it (hp down); a hit does not knock him out; 'Park' leaves the car
// where he stopped and he can drive it again from there; no car on a Skybound level (84); code FAST LANE makes it a 🔊 mount there.
// Prints perf at spawn and while driving.
// usage: ROOT=<repo> PORT=<random> [OUT=dir] [LV=124] node drive.mjs   (headless Chromium + SwiftShader: NOT owner hardware)
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const PORT = +(process.env.PORT || 8123); const PART = process.env.PART || 'all';
const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360); const OUT = process.env.OUT || 'shots/drive'; fs.mkdirSync(OUT, { recursive: true });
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
const lvSave = n => mkSave('move', { area: 'level', level: 99, flags: { prologue: true, skipTraining: 1, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, trainingDone: true, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { ['r' + Math.ceil(n / 41)]: 1, r1: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } });
const keyHold = async (pg, key, steps) => { await pg.keyboard.down(key); await pg.waitForTimeout(60); await pg.evaluate(n => window.__step(n), steps); await pg.keyboard.up(key); await pg.waitForTimeout(30); };
const LV = +(process.env.LV || 124);
const prep = async (pg) => pg.evaluate(() => { window.__clearUI(); const md = document.getElementById('modal'); if (md && !md.classList.contains('hidden')) { md.classList.add('hidden'); try { window.RTH.resume && window.RTH.resume(); } catch (e) {} } window.RTH.player.frozen = false; });
const it = (id) => `window.RTH.interactables.find(i => i.id === '${id}')`;
{ const { ctx, pg, errs } = await boot(lvSave(LV));
  await pg.waitForFunction((n) => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === n, LV, { timeout: 200000 }).catch(() => {});
  await prep(pg); r.perfSpawn = await pg.evaluate(() => window.__perf());
  const park = await pg.evaluate(() => { const g = window.RTH, w = g.world, D = w.drive; if (!D) return { none: true, n: w.levelSpec.n }; const s = g.player.pos;
    return { n: w.levelSpec.n, on: D.car.root.isEnabled(), spot: [+D.spot.x.toFixed(1), +D.spot.z.toFixed(1)], fromStart: +Math.hypot(D.spot.x - w.layout.start.x, D.spot.z - w.layout.start.z).toFixed(1), fromSpawn: +Math.hypot(D.spot.x - s.x, D.spot.z - s.z).toFixed(1), drive: !!window.RTH.interactables.find(i => i.id === 'neonDrive'), park: !!window.RTH.interactables.find(i => i.id === 'neonPark') }; });
  r.park = park; ck('car_parked_at_start', !park.none && park.on && park.fromStart < 9 && park.drive && park.park, park);
  await pg.evaluate(() => { const g = window.RTH, D = g.world.drive; window.__tp(D.spot.x - 2.5, 0, D.spot.z - 6, 0.35); g.cam.pitch = 0.25; window.__step(5); }); await shot(pg, 'L' + LV + '_parked');
  // walk run speed first (2 s of W from the start, facing +z)
  const runOne = async () => { await pg.evaluate(() => { const g = window.RTH, P = g.world.layout; window.__tp(P.start.x, 0, P.start.z + 2, 0); if (g.cam.recenter) g.cam.recenter(0); window.__step(5); });
    await pg.keyboard.down('w'); await pg.waitForTimeout(60); const d = await pg.evaluate(() => { const p = window.RTH.player, a = [p.pos.x, p.pos.z]; window.__step(120); return +Math.hypot(p.pos.x - a[0], p.pos.z - a[1]).toFixed(2); }); await pg.keyboard.up('w'); await pg.waitForTimeout(40); return d; };
  const walk = await runOne();
  const dr = await pg.evaluate((s) => { const g = window.RTH, D = g.world.drive; window.__tp(D.spot.x - 1.5, 0, D.spot.z, 0); eval(s).action(); window.__step(3); const R = window.RTH_Rewards || null; return { mounted: !!g.rideY, rideY: g.rideY, carHidden: !D.car.root.isEnabled(), mesh: !!g.scene }; }, it('neonDrive'));
  const mid = await pg.evaluate(async () => { const { Rewards } = await import('/game/dev/js/rewards.js'); return { mounted: Rewards.mounted(), id: Rewards.mountId }; });
  ck('drive_gets_in', mid.mounted && mid.id === 'neonride' && dr.carHidden && Math.abs(dr.rideY - 0.28) < 0.01, { dr, mid });
  const drive = await runOne();
  ck('driving_much_faster', drive > walk * 2 && drive > 15, { walk, drive });
  await pg.evaluate(() => { const g = window.RTH; g.cam.pitch = 0.3; window.__step(3); }); r.perfDrive = await pg.evaluate(() => window.__perf()); await shot(pg, 'L' + LV + '_driving');
  // ram: a mob 7 m ahead, drive into it
  const ram0 = await pg.evaluate(() => { const g = window.RTH, p = g.player, P = g.world.layout; const e = g.enemies.find(e => e.alive); if (!e) return { none: true }; window.__tp(P.start.x, 0, P.start.z + 2, 0); if (g.cam.recenter) g.cam.recenter(0);
    e.maxHp = e.hp = 5000; /* the Cat's psi assist one-shots a normal mob before the car gets there */ e.pos.x = p.pos.x; e.pos.z = p.pos.z + 7; e.pos.y = g.world.groundAt(e.pos.x, e.pos.z); window.__ramE = e; return { hp: e.hp, rams: g.world.drive.rams }; });
  await pg.keyboard.down('w'); await pg.waitForTimeout(60); const ram = await pg.evaluate(() => { const g = window.RTH, e = window.__ramE; const tr = []; const p = g.player; const od = g.damage.bind(g); window.__dmgLog = []; g.damage = (t, d, o) => { if (t === e) window.__dmgLog.push([Math.round(d), JSON.stringify(o || {}).slice(0, 80), (new Error().stack || '').split('\n').slice(2, 5).join(' | ').replace(/http:\/\/localhost:\d+\/game\/dev\/js\//g, '').slice(0, 300)]); return od(t, d, o); }; for (let i = 0; i < 60; i++) { window.__step(1); if (i % 4 === 0 || e.hp <= 0) tr.push([i, +e.hp.toFixed(0), +Math.hypot(p.vel.x, p.vel.z).toFixed(1), +Math.hypot(e.pos.x - p.pos.x, e.pos.z - p.pos.z).toFixed(1)]); if (g.world.drive.rams || e.hp <= 0) break; } g.damage = od; return { hp: e.hp, alive: e.alive, rams: g.world.drive.rams, tr, log: window.__dmgLog }; }); await pg.keyboard.up('w'); await pg.waitForTimeout(40);
  ck('drives_into_a_mob_rams_it', !ram0.none && ram.rams >= 1 && ram.log.some(l => /byMount/.test(l[1]) && l[0] >= 30), { ram0, ram });
  const hit = await pg.evaluate(async () => { const { Rewards } = await import('/game/dev/js/rewards.js'); const g = window.RTH; g.hurt(0.5, null); window.__step(5); return { mounted: Rewards.mounted(), hearts: g.s.hearts }; });
  ck('a_hit_does_not_knock_him_out', hit.mounted, hit);
  // park: the car stays where he stopped; drive again from there
  const pk = await pg.evaluate(async (s) => { const { Rewards } = await import('/game/dev/js/rewards.js'); const g = window.RTH, D = g.world.drive, p = g.player; window.__tp(p.pos.x + 3, 0, p.pos.z + 8, 0); for (let i = 0; i < 20; i++) window.__step(1); const where = [p.pos.x, p.pos.z];
    eval(s).action(); window.__step(5); return { mounted: Rewards.mounted(), carOn: D.car.root.isEnabled(), carFromHim: +Math.hypot(D.spot.x - where[0], D.spot.z - where[1]).toFixed(2), rideY: g.rideY }; }, it('neonPark'));
  ck('park_leaves_car_there', !pk.mounted && pk.carOn && pk.carFromHim < 2.5 && pk.rideY === 0, pk);
  const again = await pg.evaluate(async (s) => { const { Rewards } = await import('/game/dev/js/rewards.js'); const g = window.RTH, D = g.world.drive; const i = eval(s); const d = Math.hypot(D.spot.x - g.player.pos.x, D.spot.z - g.player.pos.z); i.action(); window.__step(3); const m = Rewards.mounted(); Rewards.dismount(''); window.__step(3); return { near: d < i.r, mounted: m }; }, it('neonDrive'));
  ck('drive_again_from_new_spot', again.near && again.mounted, again);
  await shot(pg, 'L' + LV + '_parked_again');
  // not Skybound: no car; FAST LANE makes it a mount there
  await pg.evaluate(() => window.RTH.enterLevel(84, false)); await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === 84 && window.RTH.state === 'play', null, { timeout: 200000 }).catch(() => {});
  await pg.waitForTimeout(1500); await prep(pg);
  const sky = await pg.evaluate(async () => { const { Rewards } = await import('/game/dev/js/rewards.js'); const g = window.RTH; const none = !g.world.drive && !g.interactables.find(i => i.id === 'neonDrive');
    const before = Rewards.ownedMount(); const msg = g.enterCode('FASTLANE'); window.__step(3); const owned = (g.s.unlocks && g.s.unlocks.mount || []).includes('neonride'); Rewards.selectMount('neonride'); const ok = Rewards.summon(); window.__step(3); const m = Rewards.mounted() && Rewards.mountId === 'neonride'; Rewards.dismount(''); return { n: g.world.levelSpec.n, none, before, msg, owned, ok, m }; });
  ck('no_car_on_skybound_fastlane_mount', sky.none && sky.owned && sky.m, sky);
  r.errs = clean(errs); await ctx.close(); }
const bad = Object.entries(r.checks).filter(([, v]) => !v.ok).map(([k]) => k); r.pass = bad.length === 0 && !r.errs.length; r.fail = bad;
console.log(JSON.stringify(r)); await b.close(); srv.close(); process.exit(0);