// directive215.mjs (2026-12-30, Hark, README 215-217): OWNER DIRECTIVE 2026-12-27 core systems in play, one boot of Level 5.
//  logan : Logan is placed on the map (interact 'logan', verb Forge); the global forge (K key / g.openForge away from him) does NOT open a
//          modal but marks him; teleport next to him -> E opens his forge with the tabs equip / stones / cards; the merchant is Autumn.
//  stats : forging the hoodie (rnd 0 = success) raises its level AND adds a bonus stat (s.eqx) -> Gear.takenMul really drops; a Fury Ruby
//          socketed in the weapon in hand -> Gear.dmgMul x1.08 and melee taken up (its -4 Defense); unsocket costs 3 hearts, stone back.
//  buffs : Moon Shell from the top bar: card spent, +100 magic defense (magic taken x0.6), a countdown on the bar, it EXPIRES by itself in
//          play and the number goes back; Fury + Bulwark overlap and one expiring leaves the other; a permanent Fire Ward works while slotted.
//  autumn: Autumn sells a stone, a buff card, a Health Pack (SYN leaves the wallet, the item lands in s.inv / s.hpacks).
//  cards : forging an ability card to Lv 3 adds an attribute (s.cardAff) and the card keeps working.
//  abil  : Level ups grant the base / class tables; nothing is ever removed from s.cards.
// usage: ROOT=<repo> PORT=<random> [PARTS=logan,stats,buffs,autumn,cards,abil] node directive215.mjs      prints JSON + PASS true/false
import { boot, baseSave, quiet, done, BASE } from './lib215.mjs'; import fs from 'fs';
const PORT = +(process.env.PORT || 8215); const OUT = process.env.OUT || 'shots/d215'; fs.mkdirSync(OUT, { recursive: true });
const PARTS = (process.env.PARTS || 'logan,stats,buffs,autumn,cards,abil,gear').split(',');
const save = baseSave({ inv: { stone_fury: 2, bc_moonshell: 2, bc_fury: 1, bc_bulwark: 1, bc_fireward: 1, forge_perfect: 3 }, cardLv: { lightning: 2 } });
const res = { pass: true, fails: [], parts: {} }; const fail = m => { res.fails.push(m); res.pass = false; };
const { pg, errs, close } = await boot({ save, port: PORT });
const ev = (f, a) => pg.evaluate(f, a);
await pg.waitForTimeout(2500);
if (PARTS.includes('logan')) { const r = res.parts.logan = await ev(async BASE => { const g = window.RTH, L = window.__rthLogan; const UI = (await import(BASE + 'js/ui.js')).UI; const out = {};
  const lg = L.loganOf(); out.logan = !!lg && lg.verb; const lp = lg && (typeof lg.pos === 'function' ? lg.pos() : lg.pos); out.loganMesh = !!g.world._logan;
  out.merchantLabel = (g.interactables.find(i => i.id === 'merchant') || {}).label;
  g.openForge(); await new Promise(r => setTimeout(r, 200)); out.globalOpened = UI.modalOpen(); out.marker = !!g.markerPos; if (UI.modalOpen()) UI.closeModal(); g.paused = false;
  g.player.teleport(new BABYLON.Vector3(lp.x + 1, lp.y, lp.z)); await new Promise(r => setTimeout(r, 600)); g.updateInteract(); out.near = g.near && g.near.id; out.verb = g.near && g.near.verb;
  if (g.near) { g.near.action(); } await new Promise(r => setTimeout(r, 400)); out.forgeOpen = UI.modalOpen(); out.tabs = [...document.querySelectorAll('#panel nav.tabs [data-tab]')].map(b => b.dataset.tab); out.title = (document.querySelector('#panel .ph h2') || {}).textContent;
  UI.closeModal(); g.paused = false; UI.openMerchant('trade'); await new Promise(r => setTimeout(r, 200)); out.merchTitle = (document.querySelector('#panel .ph h2') || {}).textContent; out.merchTabs = [...document.querySelectorAll('#panel nav.tabs [data-tab]')].map(b => b.dataset.tab); UI.closeModal(); g.paused = false; return out; }, BASE);
  await pg.screenshot({ path: OUT + '/logan.png', timeout: 120000 }).catch(() => {});
  if (r.logan !== 'Forge' || !r.loganMesh) fail('no Logan'); if (r.globalOpened) fail('global forge opened away from Logan'); if (!r.marker) fail('no marker to Logan');
  if (!/^logan/.test(r.near || '') || !r.forgeOpen || !['equip', 'stones', 'cards'].every(t => r.tabs.includes(t))) fail('Logan forge tabs'); if (!/Autumn/.test(r.merchantLabel || '') || !/Autumn/.test(r.merchTitle || '')) fail('Autumn name');
  if (!['stones', 'buffs'].every(t => r.merchTabs.includes(t))) fail('Autumn tabs'); }
if (PARTS.includes('stats')) { const r = res.parts.stats = await ev(async BASE => { const g = window.RTH, s = g.s; const F = await import(BASE + 'js/forge.js'); const G = (await import(BASE + 'js/gear.js')).Gear; const St = await import(BASE + 'js/stones.js'); const out = {};
  out.t0 = [G.takenMul(g, 'melee'), G.takenMul(g, 'magic')]; out.d0 = G.dmgMul(g, {});
  const t = { type: 'gear', id: 'hoodie', name: 'Neon Hoodie', lv: s.hoodie, max: 30 }; const r1 = F.forgeAttempt(g, t, [], () => 0); out.forge = r1; out.hoodie = s.hoodie; out.eqx = JSON.stringify(s.eqx);
  window.__rthChar.invalidate(); out.t1 = [G.takenMul(g, 'melee'), G.takenMul(g, 'magic')];
  const r2 = St.socketStone(s, 'w.' + s.weapon, 0, 'fury'); window.__rthChar.invalidate(); out.sock = r2.ok; out.sockErr = r2.err; out.inv = JSON.stringify(s.inv); out.worn = St.wornKeys(s); out.cnt = St.socketCount(s, 'w.' + s.weapon); out.d1 = G.dmgMul(g, {}); out.tm1 = G.takenMul(g, 'melee'); out.stats = JSON.stringify(window.__rthChar.charStats());
  const h0 = s.brokenBank, n0 = s.inv.stone_fury; const r3 = St.unsocketStone(s, 'w.' + s.weapon, 0); window.__rthChar.invalidate(); out.unsock = [r3.ok, h0 - s.brokenBank, s.inv.stone_fury - n0]; out.d2 = G.dmgMul(g, {}); St.socketStone(s, 'w.' + s.weapon, 0, 'fury'); window.__rthChar.invalidate();
  return out; }, BASE);
  if (!r.forge.ok || r.hoodie !== 2 || !r.eqx || !(r.t1[0] < r.t0[0] || r.t1[1] < r.t0[1])) fail('forge bonus not applied'); if (!r.sock || Math.abs(r.d1 / r.d0 - 1.08) > 0.005) fail('stone dmg'); if (!(r.tm1 > r.t1[0])) fail('stone drawback');
  if (!r.unsock[0] || r.unsock[1] !== 3 || r.unsock[2] !== 1 || Math.abs(r.d2 - r.d0) > 1e-6) fail('unsocket'); }
if (PARTS.includes('buffs')) { const r = res.parts.buffs = await ev(async BASE => { const g = window.RTH, s = g.s; const G = (await import(BASE + 'js/gear.js')).Gear; const BB = window.__rthBuffBar; const C = window.__rthChar; const w = ms => new Promise(r => setTimeout(r, ms)); const out = {};
  C.invalidate(); const m0 = G.takenMul(g, 'magic'); BB.setSlot(0, 'moonshell'); BB.setSlot(1, 'fury'); BB.setSlot(2, 'bulwark'); BB.setSlot(3, 'fireward');
  out.bar = !!document.querySelector('#buffBar .bb-slot'); out.barVisible = getComputedStyle(document.getElementById('buffBar')).display !== 'none';
  const n0 = s.inv.bc_moonshell; document.querySelector('#buffBar [data-bb="0"]').click(); await w(150); C.invalidate(); out.spent = n0 - (s.inv.bc_moonshell || 0); out.m1 = G.takenMul(g, 'magic'); out.ratio = out.m1 / m0;
  out.timer = (document.querySelector('#buffBar .bb-e b') || {}).textContent; out.fire = C.charStats().fire;
  BB.activate(1); BB.activate(2); C.invalidate(); out.both = JSON.stringify(C.charStats());
  // speed the timers up: Moon Shell and Fury end after a few frames of play (headless SwiftShader runs ~1 fps, dt capped), Bulwark keeps going
  for (const e of s.mods) { if (e.k === 'card:moonshell' || e.k === 'card:fury') e.left = 0.06; }
  const l0 = s.mods.map(e => e.left); await w(6000); out.l0 = l0; out.dbg = { paused: g.paused, state: g.state, cut: !!g.cut };  C.invalidate(); out.after = JSON.stringify(C.charStats()); out.mods = s.mods.map(e => e.k); out.m2 = G.takenMul(g, 'magic');
  // refresh, not stack
  BB.activate(2); out.bulwarkCount = s.mods.filter(e => e.k === 'card:bulwark').length; return out; }, BASE);
  await pg.screenshot({ path: OUT + '/buffbar.png', timeout: 120000 }).catch(() => {});
  if (!r.bar || !r.barVisible) fail('no top bar'); if (r.spent !== 1 || Math.abs(r.ratio - 0.6) > 0.01) fail('moon shell'); if (!r.timer) fail('no countdown'); if (r.fire !== 50) fail('fire ward');
  if (!r.mods.includes('card:bulwark') || r.mods.includes('card:moonshell') || r.mods.includes('card:fury')) fail('expiry'); if (Math.abs(r.m2 - r.m1 / 0.6) > 0.01) fail('stats did not return'); if (r.bulwarkCount !== 1) fail('stacked same card'); }
if (PARTS.includes('autumn')) { const r = res.parts.autumn = await ev(async () => { const g = window.RTH, s = g.s, L = window.__rthLogan; const y0 = s.syn; const o = {};
  L.autumnBuy('stone:swift'); L.autumnBuy('bc:allegro'); L.autumnBuy('hpack'); o.paid = y0 - s.syn; o.inv = [s.inv.stone_swift, s.inv.bc_allegro, s.hpacks]; s.hearts = 4; o.hp = L.useHealthPack(); o.hearts = s.hearts; o.hpCard = s.cards.includes('hpack');
  L.autumnBuy('stone:moon'); o.epicRefused = !s.inv.stone_moon; return o; });
  if (r.paid !== 45 + 20 + 6 || r.inv.join() !== '1,1,1' || !r.hp || r.hearts !== 9 || !r.epicRefused) fail('autumn shop'); }
if (PARTS.includes('cards')) { const r = res.parts.cards = await ev(async BASE => { const g = window.RTH, s = g.s; const F = await import(BASE + 'js/forge.js'); const o = {};
  const t = { type: 'card', id: 'lightning', name: 'Lightning', lv: 2, max: 10 }; o.r = F.forgeAttempt(g, t, [], () => 0); o.lv = s.cardLv.lightning; o.aff = (s.cardAff || {}).lightning; const Cd = await import(BASE + 'js/cards.js'); o.mul = Cd.cardMul(s, 'lightning'); o.cool = Math.abs(o.mul - 1.3 * 1.12) < 1e-6; return o; }, BASE);
  if (!r.r.ok || r.lv !== 3 || !r.aff || !r.aff.length || !r.cool) fail('card forging'); }
if (PARTS.includes('abil')) { const r = res.parts.abil = await ev(async () => { const g = window.RTH, s = g.s; const o = {}; const before = s.cards.slice(); o.base = ['riffjab', 'stompbeat', 'twinnotes', 'powerchord'].filter(c => s.cards.includes(c));
  s.cls = 'maestro'; s.cards.push('chordburst'); s.level = 49; s.xp = 0; g.addXP(g.xpNeeded() + 1); await new Promise(r => setTimeout(r, 300)); o.lv = s.level; o.got50 = s.cards.includes('grandfinale'); o.kept = before.every(c => s.cards.includes(c)); o.table = window.__rthAbil.table().length;
  // D11: specialization at Lv 40 (Rank II) -> real stats; Rank III at Lv 70 doubles them
  s.spec = null; const UI = (await import('/game/dev/js/ui.js')).UI; if (UI.modalOpen()) UI.closeModal(); window.__rthAbil.openSpecChoice(); await new Promise(r => setTimeout(r, 200)); document.querySelector('#panel [data-spec="virtuoso"]').click(); await new Promise(r => setTimeout(r, 100)); document.getElementById('spGo').click(); await new Promise(r => setTimeout(r, 200));
  window.__rthChar.invalidate(); o.spec = s.spec; o.mag2 = window.__rthChar.charStats().mag; s.level = 70; window.__rthChar.invalidate(); o.mag3 = window.__rthChar.charStats().mag; o.rank = window.__rthAbil.rankName(); g.paused = false; return o; });
  if (r.base.length !== 4 || !r.got50 || !r.kept || r.table < 10) fail('abilities'); if (r.spec !== 'virtuoso' || r.mag3 - r.mag2 !== 12 || !/Rank III/.test(r.rank)) fail('specialization'); }
if (PARTS.includes('gear')) { const r = res.parts.gear = await ev(async BASE => { const g = window.RTH, s = g.s; const UI = (await import(BASE + 'js/ui.js')).UI; const w = ms => new Promise(r => setTimeout(r, ms)); const o = {};
  // the Gear screen: card -> PC slot 2 (replaces Lightning, which stays owned); Settings > Game & view holds View mode + Cards & Gear
  g.openCards(); await w(300); o.title = (document.querySelector('#panel .ph h2') || {}).textContent; document.querySelector('#panel [data-tab=cards]').click(); await w(200);
  const old = s.hotbar[1]; const pick = s.cards.find(c => c === 'riffjab') || s.cards.find(c => !s.hotbar.includes(c) && c !== 'potion'); o.pick = pick; document.querySelector(`#panel [data-card="${pick}"]`).click(); await w(150); document.querySelector('#panel [data-slot="1"]').click(); await w(200);
  o.slot1 = s.hotbar[1]; o.oldKept = s.cards.includes(old); o.old = old; o.newBadges = (s.newCards || []).length;
  document.querySelector('#panel [data-tab=buffs]').click(); await w(150); o.buffSlots = document.querySelectorAll('#panel [data-bs]').length;
  UI.closeModal(); g.paused = false; UI.openSettings(() => UI.closeModal(), 'game'); await w(200); o.settingsTabs = [...document.querySelectorAll('#panel [data-tab]')].map(b => b.dataset.tab); o.viewBtns = document.querySelectorAll('#panel [data-view]').length; o.gearBtn = !!document.getElementById('sgGear');
  document.querySelector('#panel [data-view=over]').click(); await w(200); o.view = g.cam.mode; document.querySelector('#panel [data-view=normal]').click(); await w(150); UI.closeModal(); g.paused = false; return o; }, BASE);
  if (r.title !== 'Gear' || r.slot1 !== r.pick || !r.oldKept || r.buffSlots !== 5 || r.settingsTabs[0] !== 'game' || r.viewBtns !== 3 || !r.gearBtn || r.view !== 'over') fail('gear screen / settings'); }
res.errors = errs.filter(quiet).slice(0, 8); if (res.errors.length) fail('console errors');
console.log(JSON.stringify(res, null, 1)); console.log('PASS', res.pass); await close(); await done(); process.exit(0);
