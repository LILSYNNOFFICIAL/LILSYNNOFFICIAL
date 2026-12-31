// maps215.mjs (2026-12-30, Hark, README 215 + 218 + 220): OWNER DIRECTIVE D4 "Logan on EVERY map" + D20 handoffs + D21 tracker, one boot.
// Hops: Level 9 (a regular level) -> Level 1 (Realm 1, Whispering Woods) -> the Level 0 meadow -> Level 9 again -> the Pink Whale hub
// (boardWhale) -> the Cloud Kingdom dream world (openDreamWorld) -> a Cat quest map (startCatQuest) -> Level 1002 (Fresno) [FRESNO=1].
// On each: a Logan interact on the map (inside the hub / dream world / Cat map: within 60 m of where you arrive), his mesh exists, walking up = verb "Forge" and his forge opens.
// handoff: an NPC fetch quest with the items in the bag -> the giver's action verb reads "Give", pressing it hands the items over
// (taken from s.inv), the chain moves on and a reward (+ maybe a stone / buff card) lands.  tracker: Level 1 shows a checklist (ul.ql li)
// with the NPC quest line; the header click minimizes it (body.qmin, saved) and brings it back.
// usage: ROOT=<repo> PORT=<random> [FRESNO=1] node maps215.mjs      prints JSON + PASS
import { boot, baseSave, quiet, done, settle, BASE } from './lib215.mjs'; import fs from 'fs';
const PORT = +(process.env.PORT || 8216); const OUT = process.env.OUT || 'shots/maps215'; fs.mkdirSync(OUT, { recursive: true });
const save = baseSave({ level: 40, lvl: { cur: 9, max: 30, done: { 3: 1, 4: 1, 5: 1, 6: 1, 7: 1, 8: 1 }, intro: { 9: 1, 1: 1, r1: 1, 1002: 1 }, travel: {}, items: {}, whale: 1, whaleReal: 1 }, flags: { prologue: true, skipTraining: 1, bowGiven: 1, letter: 1, classAsked: 1, loganMet: 1, whaleHubSeen: 1, specAsked: 1 } });
const res = { pass: true, fails: [], maps: {} }; const fail = m => { res.fails.push(m); res.pass = false; };
const { pg, errs, close } = await boot({ save, port: PORT });
const check = async (name) => { await settle(pg); await pg.waitForTimeout(1800); const r = await pg.evaluate(async BASE => { const g = window.RTH, L = window.__rthLogan; const UI = (await import(BASE + 'js/ui.js')).UI; const p = g.player.pos;
    const lg = g.interactables.filter(i => /logan/i.test(i.id)).map(i => { const q = typeof i.pos === 'function' ? i.pos() : i.pos; return { id: i.id, d: Math.round(Math.hypot(q.x - p.x, q.z - p.z)), q: [q.x, q.y, q.z] }; }).sort((a, b) => a.d - b.d);
    const o = { area: [g.world && g.world.levelSpec && g.world.levelSpec.n, g.s.area, !!g._whaleHub, !!g._dream, !!g.catPlay].join('|'), dream: g._dream && g._dream.T && g._dream.T.id, logans: lg.slice(0, 3) };
    if (lg[0]) { const q = lg[0].q; g.player.teleport(new BABYLON.Vector3(q[0] + 1, q[1], q[2])); await new Promise(r => setTimeout(r, 500)); g.updateInteract(); o.near = g.near && g.near.id; o.verb = g.near && g.near.verb;
      if (g.near && /logan/i.test(g.near.id)) { g.near.action(); await new Promise(r => setTimeout(r, 400)); for (let i = 0; i < 10 && UI.dialogVisible(); i++) { UI.dlgSkip ? UI.dlgSkip() : UI.dlgNext(); await new Promise(r => setTimeout(r, 80)); } o.forge = (document.querySelector('#panel .ph h2') || {}).textContent; UI.closeModal(); g.paused = false; } }
    return o; }, BASE).catch(e => ({ err: String(e) })); res.maps[name] = r; console.log(name, JSON.stringify(r));
  await pg.screenshot({ path: `${OUT}/${name}.png`, timeout: 120000 }).catch(() => {});
  if (!r.logans || !r.logans.length || (/hub|dream|cat/.test(name) && r.logans[0].d > 60) || r.verb !== 'Forge' || !/Logan/.test(r.forge || '')) fail('no usable Logan on ' + name); return r; };
// a hop is fired without awaiting it (an async world change can wait on a cutscene / dialog that settle() then skips)
const go = async (js) => { await pg.evaluate(src => { setTimeout(() => { try { const r = (0, eval)('(' + src + ')')(); r && r.catch && r.catch(e => console.warn('hop', e)); } catch (e) { console.warn('hop', e); } }, 0); }, js.toString()).catch(e => fail('hop ' + e)); await pg.waitForTimeout(3000); for (let i = 0; i < 40; i++) { await settle(pg); if (await pg.evaluate(() => window.RTH.state === 'play' && !window.RTH.cut && window.RTH.world).catch(() => false)) break; await pg.waitForTimeout(2000); } };
setTimeout(() => { console.log('GLOBAL TIMEOUT', JSON.stringify(res)); process.exit(0); }, 20 * 60 * 1000);
await check('level9');
// handoff on Level 9 (the realm's quest giver beside the merchant)
res.handoff = await pg.evaluate(async BASE => { const g = window.RTH, s = g.s; const UI = (await import(BASE + 'js/ui.js')).UI; const it = g.interactables.find(i => i.id === 'npcq'); if (!it) return { err: 'no giver' };
  s.npcq = s.npcq || { step: {}, act: {}, bounty: {} }; s.npcq.step.r1 = 1; s.npcq.act.r1 = { kind: 'fetch', mob: 'moss', item: 'q_1a', label: 'lantern', need: 3, have: 0 }; s.inv = s.inv || {}; s.inv.q_1a = 3;
  g.player.teleport(it.pos.add(new BABYLON.Vector3(1, 0, 0))); await new Promise(r => setTimeout(r, 500)); g.updateInteract(); g.refreshContext(); const o = { near: g.near && g.near.id, verb: g._verbOf(g.near), label: g.near && g.near.labelFn && g.near.labelFn(), chip: (document.getElementById('tCtxLabel') || {}).textContent };
  let got = null; const off = g.on('questReward', r => { got = r; }); const h = []; const off2 = g.on('handoff', x => h.push(x)); const y0 = s.syn;
  g.near.action(); for (let i = 0; i < 20 && UI.dialogVisible(); i++) { UI.dlgNext(); await new Promise(r => setTimeout(r, 120)); } off(); off2();
  o.items = s.inv.q_1a || 0; o.step = s.npcq.step.r1; o.reward = !!got; o.bonus = got && got.bonus; o.handoff = h.length; o.syn = s.syn - y0; g.updateInteract(); g.refreshContext(); o.verbAfter = g._verbOf(g.near); return o; }, BASE);
console.log('handoff', JSON.stringify(res.handoff)); { const h = res.handoff; if (h.verb !== 'Give' || !/Give 3 lantern/.test(h.label || '') || h.items !== 0 || h.step !== 2 || !h.reward || h.handoff !== 1 || h.verbAfter !== 'Talk') fail('handoff'); }
await go(() => window.RTH.enterLevel(1)); await check('realm1');
// tracker on Level 1 (a one-line objective before README 220) + minimize
res.tracker = await pg.evaluate(async () => { const g = window.RTH, s = g.s; s.npcq.act.r1 = { kind: 'hunt', mob: 'moss', need: 4, have: 1 }; const UI = (await import('/game/dev/js/ui.js')).UI; if (UI._obj) UI.objective(...UI._obj); await new Promise(r => setTimeout(r, 300));
  const ob = document.getElementById('objective'); const o = { lines: [...ob.querySelectorAll('ul.ql > li')].map(l => l.textContent.trim().slice(0, 60)) };
  ob.querySelector(':scope > b').click(); await new Promise(r => setTimeout(r, 200)); o.min = document.body.classList.contains('qmin'); o.listHidden = getComputedStyle(ob.querySelector('ul.ql')).display === 'none';
  o.saved = JSON.parse(localStorage.getItem('rth3_settings_v1') || '{}').questMin; ob.querySelector(':scope > b').click(); await new Promise(r => setTimeout(r, 200)); o.back = !document.body.classList.contains('qmin'); return o; });
console.log('tracker', JSON.stringify(res.tracker)); { const t = res.tracker; if (!t.lines || t.lines.length < 2 || !t.min || !t.listHidden || t.saved !== true || !t.back) fail('tracker'); }
await go(() => window.RTH.enterMeadow()); await check('meadow');
await go(() => window.RTH.enterLevel(9)); await check('level9b');
await go(async () => { const m = await import('/game/dev/js/whalehub.js'); await m.boardWhale(window.RTH); }); await check('whalehub');
await go(async () => { const g = window.RTH; if (g._whaleHub && g._whaleHub.leave) await g._whaleHub.leave(); }).catch(() => {});
// README 221: every README 5.5 dream world (DREAMS=CLOUDKINGDOM,... to pick; default all six)
for (const code of (process.env.DREAMS || 'CLOUDKINGDOM,GIANTGARDEN,CRYSTALSYMPHONY,SWEETKINGDOM,MUSICALDIMENSIONS,KITTENSANCTUARY').split(',')) {
  await go(new Function(`return (async () => { const m = await import('/game/dev/js/dreamworlds.js'); await m.openDreamWorld(window.RTH, '${code}'); })`)()); const dr = await check('dream_' + code.toLowerCase()); const want = (await pg.evaluate(c => import('/game/dev/js/dreamworlds.js').then(m => m.DREAMS[c].id), code)); if (dr.dream !== want) fail('not inside dream world ' + code + ' (got ' + dr.dream + ')');
  await go(async () => { const g = window.RTH; if (g._dream && g._dream.leave) await g._dream.leave(); }); }
await go(async () => { const m = await import('/game/dev/js/catquests.js'); await m.startCatQuest(window.RTH, Object.keys(m.CAT_QUESTS)[0]); }); await check('cat_map');
if (process.env.FRESNO) { await go(() => window.RTH.enterLevel(1002)); await check('fresno'); }
res.errors = errs.filter(quiet).slice(0, 8); if (res.errors.length) fail('console errors');
console.log(JSON.stringify({ fails: res.fails, errors: res.errors })); console.log('PASS', res.pass); await close(); await done(); process.exit(0);
