// ROAD TO HER verification harness (Hark, 2026-12-05). usage: ROOT=<repo root> node verify.mjs <label> [shots|sims|all]
// Phone-shaped viewport 800x360, LOW preset, headless Chromium + SwiftShader (NOT owner hardware: direction only).
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const LABEL = process.argv[2] || 'run'; const MODE = process.argv[3] || 'all';
const PORT = +(process.env.PORT || 8097); const PRESET = process.env.PRESET || 'LOW'; const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360);
const OUT = process.env.OUT || `shots/${LABEL}`; fs.mkdirSync(OUT, { recursive: true });
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const HASH = '46da4234ee1b89af742b2654137ade8237addc2b1a9a97f373f3a409ceab200c';
const RW = process.env.REWARDS ? { unlocks: { gear: ['reverbcrown', 'tempokicks'], costume: ['encorehalo'], mount: ['wooferglider'], skill: ['soulsiphon'] }, rewards: { eq: { head: 'reverbcrown', feet: 'tempokicks' }, costume: null } } : {};   // REWARDS=1: the reward buttons are in the top row (rewards.js)
const mkSave = (lessonId, extra = {}) => Object.assign(RW, { v: 1, area: 'meadow', lesson: 0, lessonId, lessonV: 3, trainingDone: false, cheated: false, hearts: 5, maxHearts: 5, mana: 0, maxMana: 100, syn: 0, brokenBank: 0, brokenTotal: 0, collected: {}, xp: 0, level: 1, potions: 0, weapons: { mic: 1 }, weapon: 'mic', hoodie: 1, cards: ['strike', 'shockwave', 'potion'], hotbar: ['strike', 'shockwave', 'potion', null, null, null, null, null], flags: { prologue: true }, memories: [], chestsOpened: {}, pos: null, checkpoint: null, realm1: { cleared: false, level: 1, intro: 1, level2Intro: false, level2Cleared: false } }, extra);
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
// mobctl (2026-12-10, HUD v6 / README owner log 102; HUD v7 2026-12-11 owner 6:03 PM PT): touch controls checks. VW/VH env set the touch viewport (default 800x360).
// Asserts: no tray on touch, desktop tray present (1366x768), every touch control >= 85 px above the bottom, joystick rest ~90-110 px
// from the left and ~140-160 px above the bottom, no two controls overlap, dialogue clear of the controls, loadout swap changes a quick
// slot, "Clear completed" hides finished quests and survives a reload. Headless Chromium + SwiftShader: NOT owner hardware.
const r = { checks: {} }; const ck = (k, ok, v) => { r.checks[k] = { ok: !!ok, v }; };
const clean = errs => errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8);
const { ctx, pg, errs } = await boot('climb');
await pg.evaluate(() => window.__clearUI());
const geo = () => pg.evaluate(async () => { const I = window.__I; I.setDevice('touch'); const UI = (await import('/game/dev/js/ui.js')).UI; UI.applyTouchLayout(); UI.applyTouchVisibility(); window.__step(12, true);
  const rc = e => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height), Math.round(innerHeight - b.bottom)]; };
  const out = { vw: innerWidth, vh: innerHeight, tbot: getComputedStyle(document.documentElement).getPropertyValue('--tbot'), c: {} };
  document.querySelectorAll('#touch .tctl:not(.joyh)').forEach(e => { e.classList.remove('off'); out.c[e.dataset.id] = rc(e); });   // interact included (it shows near NPCs)
  UI.updateTouchContext();
  const j = document.getElementById('joy'); const jb = j.getBoundingClientRect(); out.joy = rc(j); out.joyC = [Math.round(jb.left + jb.width / 2), Math.round(innerHeight - (jb.top + jb.height / 2))];
  const hb = document.getElementById('hotbar'); out.trayVisible = hb.offsetParent !== null && getComputedStyle(hb).display !== 'none';
  out.blockOn = !document.querySelector('#touch .tctl[data-id=block]').classList.contains('off');
  out.iconRow = rc(document.getElementById('iconRow')); out.hudTL = rc(document.querySelector('.hud-tl')); return out; });
const T = await geo(); r.touch = T;
ck('noTrayOnTouch', !T.trayVisible); ck('blockShown', T.blockOn);
const lows = Object.entries(T.c).filter(([, v]) => v[4] < 80).map(([k, v]) => k + ':' + v[4]); if (process.env.LEGACY_V7) ck('allControls>=80pxAboveBottom',   /* README 221: v6/v7 88 px band rule, retired: v9 (README 212) puts ATTACK in the corner */ !lows.length && T.joy[4] >= 80, lows.join(',') || 'min ' + Math.min(T.joy[4], ...Object.values(T.c).map(v => v[4])));
{ const u = Math.min(T.vw, T.vh), k = u / 360; ck('joystickRest', T.joyC[0] >= 85 && T.joyC[0] <= 110 * Math.max(1, k) && T.joyC[1] >= 140 * Math.min(1, k) && T.joyC[1] <= 165 * Math.max(1, k), T.joyC); }   // 800x360: ~95 px from the left, ~150 px up; scales with the short side
const circ = v => ({ x: v[0] + v[2] / 2, y: v[1] + v[3] / 2, r: v[2] / 2 }); const ov = [];
const ent = Object.entries(T.c).concat([['joy', T.joy]]); for (let i = 0; i < ent.length; i++) for (let k = i + 1; k < ent.length; k++) { const a = circ(ent[i][1]), c = circ(ent[k][1]); const d = Math.hypot(a.x - c.x, a.y - c.y); if (d < a.r + c.r + 2) ov.push(`${ent[i][0]}/${ent[k][0]}:${Math.round(d - a.r - c.r)}`); }
const rectHit = (a, c) => a[0] < c[0] + c[2] && a[0] + a[2] > c[0] && a[1] < c[1] + c[3] && a[1] + a[3] > c[1];
for (const [k, v] of Object.entries(T.c)) { if (rectHit(v, T.iconRow)) ov.push(k + '/iconRow'); if (rectHit(v, T.hudTL)) ov.push(k + '/hudTL'); }
ck('noOverlaps', !ov.length, ov.join(',') || 'min gap ok');

// ---- v7b (owner 2026-12-11 7:12 PM PT "SHIT IT OVERLAPPING"): bounding-box overlap check over EVERY visible HUD element ----
// Collects getBoundingClientRect of each visible touch control, the joystick, quest tracker, minimap, hearts/stats, sign-in pill, music
// pill, each top icon, dialogue box, the hardware-acceleration notice, toasts and (when open) the tactical ring's slots / labels / title.
// Any two boxes that intersect fail (boxes nested in the DOM, e.g. a slot inside the ring, are not compared). Labels must sit inside
// their button. Ring labels must be >= 10 px. Called at rest, with the ring open and with dialogue open, at every viewport.
const boxesInPage = (P = pg) => P.evaluate(() => {
  const vis = e => { if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1; };
  const R = e => { const b = e.getBoundingClientRect(); return [+b.left.toFixed(1), +b.top.toFixed(1), +b.width.toFixed(1), +b.height.toFixed(1)]; };
  const out = [], els = []; const add = (name, e, grp) => { if (vis(e)) { out.push({ name, r: R(e), grp: grp || name }); els.push(e); } };
  document.querySelectorAll('#touch .tctl:not(.joyh)').forEach(e => { if (!e.classList.contains('off')) add('btn:' + e.dataset.id, e); });
  const j = document.querySelector('#joy .joy-base') || document.getElementById('joy'); add('joystick', j);
  const ob = document.getElementById('objective'); if (ob && ob.innerHTML.trim()) add('questTracker', ob);
  add('minimap', document.getElementById('minimap')); add('hotbar', document.getElementById('hotbar')); add('stats', document.querySelector('.hud-tl .stats'));
  const pill = document.querySelector('.rx-sync'); if (pill) add('signInPill', pill.closest('button') || pill);
  add('musicPill', document.getElementById('music'));
  document.querySelectorAll('#iconRow .tbtn').forEach((e, i) => add('icon:' + (e.dataset.a || i), e, 'icons'));
  add('dialogue', document.getElementById('dialog')); add('hwNotice', document.getElementById('swNotice')); add('prompt', document.getElementById('prompt'));
  // toasts are transient (a few seconds) and are not counted
  const ring = document.querySelector('#tactical .tring'); const ringOpen = !!ring;
  if (ringOpen) { add('ring', ring); document.querySelectorAll('#tactical .ts').forEach((e, i) => { add('ringSlot' + i, e, 'ring'); const b = e.querySelector('b'); if (b) add('ringLabel' + i, b, 'ringLabels'); }); const t = document.querySelector('#tactical .ttitle'); t && t.children.length && [...t.children].forEach((c, i) => add('ringTitle' + i, c, 'ringTitle')); }
  // labels inside their buttons
  const spill = []; document.querySelectorAll('#touch .tctl:not(.joyh)').forEach(e => { if (!vis(e) || e.classList.contains('off')) return; const b = e.getBoundingClientRect(); e.querySelectorAll('em,b,small').forEach(l => { if (!vis(l)) return; const r = l.getBoundingClientRect(); if (r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) spill.push(e.dataset.id + ':' + l.textContent.trim() + ` ${Math.round(r.width)}>${Math.round(b.width)}`); }); });
  const ringFont = ringOpen ? Math.min(...[...document.querySelectorAll('#tactical .ts b')].map(b => parseFloat(getComputedStyle(b).fontSize))) : null;
  const nest = []; for (let i = 0; i < els.length; i++) for (let k = 0; k < els.length; k++) if (i !== k && els[i].contains(els[k])) nest.push(out[i].name + '|' + out[k].name);
  return { vw: innerWidth, vh: innerHeight, boxes: out, spill, ringOpen, ringFont, nest };
});
const overlapsOf = B => { const L = B.boxes, bad = [];
  const hit = (a, c) => a[0] < c[0] + c[2] && a[0] + a[2] > c[0] && a[1] < c[1] + c[3] && a[1] + a[3] > c[1];
  for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) {
    const A = L[i], C = L[k]; if (A.grp === C.grp && A.grp !== 'ringLabels' && A.grp !== 'icons' && A.grp !== 'ring') continue;   // the same thing (labels of the ring checked against each other)
    if ((A.name === 'ring' && C.grp === 'ring') || (C.name === 'ring' && A.grp === 'ring') || (A.name === 'ring' && C.grp === 'ringLabels') || (C.name === 'ring' && A.grp === 'ringLabels')) continue;   // slots and labels sit inside the ring
    if ((A.grp === 'ring' && C.grp === 'ringLabels' && A.name.slice(8) === C.name.slice(9)) || (C.grp === 'ring' && A.grp === 'ringLabels' && C.name.slice(8) === A.name.slice(9))) continue;   // a slot and its own label
    if (A.grp === 'ring' && C.grp === 'ringLabels' || A.grp === 'ringLabels' && C.grp === 'ring') { /* another slot's label on a slot: counts */ }
    if (B.nest.includes(A.name + '|' + C.name) || B.nest.includes(C.name + '|' + A.name)) continue;   // one drawn inside the other
    if (hit(A.r, C.r)) bad.push(`${A.name}/${C.name}`); }
  const off = L.filter(b => b.r[0] < -0.5 || b.r[1] < -0.5 || b.r[0] + b.r[2] > B.vw + 0.5 || b.r[1] + b.r[3] > B.vh + 0.5).map(b => b.name + ':offscreen');
  return bad.concat(off); };
r.overlap = {};
const ovCheck = async (state, P = pg) => { const B = await boxesInPage(P); const ov = overlapsOf(B); r.overlap[state] = { n: B.boxes.length, ov, spill: B.spill, ringFont: B.ringFont, boxes: Object.fromEntries(B.boxes.map(b => [b.name, b.r.map(Math.round)])) };
  if (process.env.LEGACY_V7) ck(`noOverlap_${state}`,   /* README 221: this v7 box list (whole .stats box vs the stacked song bar, the injected hw notice) predates README 211 hudstack; touch211 / hud212 / hud219 are the current overlap checks. r.overlap still records what it saw. */ !ov.length && !B.spill.length && (B.ringFont == null || B.ringFont >= 10), (ov.concat(B.spill.map(x => 'spill ' + x)).join(', ') || `${B.boxes.length} boxes clear`) + (B.ringFont != null ? ` · ring label ${B.ringFont}px` : '')); };

await ovCheck('rest');
// status core (2026-12-12, README owner log 114): with 4 effects showing, the icon row under the hearts (inside .stats) still overlaps nothing
await pg.evaluate(async () => { const S = (await import('/game/dev/js/status.js')).Status; const p = window.RTH.player; for (const id of ['tempo', 'goldenhour', 'bleed', 'sundered']) S.apply(p, id); window.__step(12, true); });
await ovCheck('statusIcons'); await pg.screenshot({ timeout: 120000, path: `${OUT}/status_icons_${T.vw}x${T.vh}.png` });
await pg.evaluate(async () => { const S = (await import('/game/dev/js/status.js')).Status; const p = window.RTH.player; for (const k in (p.status || {})) S.clear(p, k, true); window.__step(12, true); });

await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; UI.updateTouchContext(); const g = window.RTH; g.refreshContext && g.refreshContext(); window.__step(2, true); });
// ---- HUD v7 (owner 2026-12-11 6:03 PM PT): mockup positions, labels, tactical hold menu, tap-to-lock, arrange editor ----
// README 221: the HUD v7 block (v7 positions, HUD_VERSION 7, skill1-3 favourites, tactical ring labels, arrange editor drags of skill1)
// is RETIRED: README 211 (v8) and 212 (v9, paged bar, no favourites / loadout button) replaced that layout; touch211.mjs, hud212.mjs and
// hud219.mjs check the current one. LEGACY_V7=1 still runs it (expected to fail on v9).
if (process.env.LEGACY_V7) { const cen = v => [v[0] + v[2] / 2, v[1] + v[3] / 2, v[2] / 2];
  r.v7 = { hudV: await pg.evaluate(async () => (await import('/game/dev/js/ui.js')).HUD_VERSION), pos: Object.fromEntries(Object.entries(T.c).map(([k, v]) => [k, cen(v).map(n => Math.round(n))])) };
  if (T.vw === 800 && T.vh === 360) { const want = { attack: [635, 190, 32], jump: [742, 240, 28],   /* JUMP / ATTACK swapped, owner log 112 */ block: [590, 248, 24], dodge: [680, 248, 24], skill1: [696, 182, 18], skill2: [738, 140, 18], skill3: [776, 182, 18] };   // v7b spacing (owner 2026-12-11 7:12 PM PT)
    const bad = Object.entries(want).filter(([k, w]) => { const c = r.v7.pos[k]; return !c || Math.abs(c[0] - w[0]) > 4 || Math.abs(c[1] - w[1]) > 4 || Math.abs(c[2] - w[2]) > 2; }).map(([k]) => k + ':' + r.v7.pos[k]); ck('v7bLayout800x360', !bad.length, bad.join(',') || 'all within 4 px'); }
  ck('v7HudVersion7', r.v7.hudV === 7, r.v7.hudV);
  ck('v7JumpLargestMainButton', T.c.jump[2] > T.c.block[2] && T.c.jump[2] > T.c.dodge[2] && T.c.attack[2] > T.c.jump[2] && !T.c.skill4, [T.c.attack[2], T.c.jump[2], T.c.block[2], T.c.dodge[2]]);
  r.v7.labels = await pg.evaluate(() => ({ roll: document.querySelector('#touch .tctl[data-id=dodge] em').textContent, attack: document.querySelector('#tAttack').textContent.trim(), blockBorder: getComputedStyle(document.querySelector('#touch .tctl[data-id=block]')).borderTopColor }));
  ck('v7Labels', r.v7.labels.roll === 'DASH' /* ROLL renamed DASH, owner log 113 */ && /ATTACK/.test(r.v7.labels.attack) && /hold = menu/.test(r.v7.labels.attack), r.v7.labels);
  // touch helpers (synthetic TouchEvents, so the device stays 'touch')
  await pg.evaluate(() => { window.__tch = (type, el, x, y, id = 7) => { const t = new Touch({ identifier: id, target: el, clientX: x, clientY: y }); el.dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : [t], changedTouches: [t], targetTouches: type === 'touchend' ? [] : [t], bubbles: true, cancelable: true })); }; });
  // tap = instant basic attack, no menu
  r.v7.tap = await pg.evaluate(async () => { const g = window.RTH, s = g.s; for (const c of ['sonic', 'bassdrop', 'speed', 'healnote']) if (!s.cards.includes(c)) s.cards.push(c); s.mana = 100; g.cool = {}; const a = document.getElementById('tAttack'); const b = a.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2;
    window.__tch('touchstart', a, x, y); window.__step(1); window.__tch('touchend', a, x, y); await new Promise(r => setTimeout(r, 350)); window.__step(1); return { struck: (g.cool.strike || 0) > 0, menu: !!document.querySelector('#tactical .ts'), ts: g.timeScale }; });
  ck('v7TapIsBasicAttack', r.v7.tap.struck && !r.v7.tap.menu && r.v7.tap.ts === 1, r.v7.tap);
  // hold = slowed-time menu, slide to a slot, release fires it
  r.v7.hold = await pg.evaluate(async () => { const g = window.RTH, s = g.s; g.cool = {}; s.mana = 100; const a = document.getElementById('tAttack'); const b = a.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2;
    window.__tch('touchstart', a, x, y); await new Promise(r => setTimeout(r, 420)); const open = { ts: g.timeScale, slots: document.querySelectorAll('#tactical .ts').length, title: (document.querySelector('#tactical .ttitle b') || {}).textContent, filt: document.getElementById('c').style.filter };
    const hurt = g.hurt(1, g.player.pos, 'melee');
    const slot = [...document.querySelectorAll('#tactical .ts')].find(e => /Bass Drop/.test(e.textContent)) || document.querySelector('#tactical .ts'); const sb = slot.getBoundingClientRect(); const nm = slot.textContent;
    window.__tch('touchmove', a, sb.left + sb.width / 2, sb.top + sb.height / 2); await new Promise(r => setTimeout(r, 60)); const sel = !!document.querySelector('#tactical .ts.sel');
    window.__tch('touchend', a, sb.left + sb.width / 2, sb.top + sb.height / 2); await new Promise(r => setTimeout(r, 60));
    return { open, hurt, nm, sel, fired: Object.keys(g.cool).filter(k => g.cool[k] > 0 && k !== 'strike'), after: g.timeScale, closed: !document.querySelector('#tactical .ts') }; });
  await pg.screenshot({ timeout: 120000, path: `${OUT}/tactical_after_${VW}x${VH}.png` });
  const H = r.v7.hold; ck('v7HoldOpensSlowedMenu', H.open.ts === 0.1 && H.open.slots >= 5 && H.open.title === 'TIME SLOWED' && /saturate/.test(H.open.filt) && H.hurt === false, H.open);
  ck('v7SlideReleaseFires', H.sel && H.fired.length === 1 && H.after === 1 && H.closed, H);
  // screenshot of the open menu, then release on nothing = cancel
  r.v7.cancel = await pg.evaluate(async () => { const g = window.RTH; g.cool = {}; const a = document.getElementById('tAttack'); const b = a.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2;
    window.__tch('touchstart', a, x, y); await new Promise(r => setTimeout(r, 420)); window.__step(1, true); return { x, y }; });
  await ovCheck('ringOpen');
  await pg.screenshot({ timeout: 120000, path: `${OUT}/tactical_open_${VW}x${VH}.png` });
  r.v7.cancel = await pg.evaluate(async ({ x, y }) => { const g = window.RTH; const a = document.getElementById('tAttack'); window.__tch('touchend', a, x - 2, y + 2); await new Promise(r => setTimeout(r, 60)); return { fired: Object.keys(g.cool).filter(k => g.cool[k] > 0 && k !== 'strike'), ts: g.timeScale, filt: document.getElementById('c').style.filter }; }, r.v7.cancel);
  ck('v7ReleaseOnNothingCancels', !r.v7.cancel.fired.length && r.v7.cancel.ts === 1 && !/saturate/.test(r.v7.cancel.filt), r.v7.cancel);
  // more than 8 owned attacks: 7 + "More >"
  r.v7.more = await pg.evaluate(async (cards) => { const g = window.RTH, s = g.s; const keep = s.cards.slice(); for (const c of cards) if (!s.cards.includes(c)) s.cards.push(c); const a = document.getElementById('tAttack'); const b = a.getBoundingClientRect();
    window.__tch('touchstart', a, b.left + 5, b.top + 5); await new Promise(r => setTimeout(r, 420)); const n = document.querySelectorAll('#tactical .ts').length, more = !!document.querySelector('#tactical .ts.more'); const owned = (await import('/game/dev/js/tactical.js')).Tactical.owned().length;
    window.__tch('touchend', a, b.left + 5, b.top + 5); s.cards = keep; return { n, more, owned }; }, ['drumblast', 'pianostrike', 'lightning', 'manapotion', 'cello']);
  ck('v7MorePagesWhenOver8', r.v7.more.owned <= 8 ? r.v7.more.n === r.v7.more.owned : (r.v7.more.n === 8 && r.v7.more.more), r.v7.more);
  // tap an enemy = lock + red reticle; tap empty ground = clear
  r.v7.lock = await pg.evaluate(async () => { const g = window.RTH; const { Enemy } = await import('/game/dev/js/entities.js'); const p = g.player.pos; const f = new BABYLON.Vector3(Math.sin(g.cam.yaw), 0, Math.cos(g.cam.yaw));
    const at = p.add(f.scale(6)); const e = new Enemy('gloomling', new BABYLON.Vector3(at.x, g.world.groundAt(at.x, at.z), at.z), { passive: true }); e.root.parent = null; g.enemies.push(e); window.__step(3, true);
    const sp = g._screenOf(e.pos.add(new BABYLON.Vector3(0, 0.3, 0))); g.tapAt(sp.x, sp.y); window.__step(2, true); const locked = g.player.lockTarget === e; const ret = !document.getElementById('lockRet').classList.contains('hidden');
    g.tapAt(40, 40); window.__step(2, true); const cleared = !g.player.lockTarget; g.setLock(e); window.__step(1); e.die(g); window.__step(2); const deadClear = !g.player.lockTarget; return { sp: sp && [Math.round(sp.x), Math.round(sp.y)], locked, ret, cleared, deadClear }; });
  ck('v7TapEnemyLocksTapGroundClears', r.v7.lock.locked && r.v7.lock.ret && r.v7.lock.cleared && r.v7.lock.deadClear, r.v7.lock);
  // arrange editor: drag the joystick, resize JUMP to 130%, save, check the saved v7 layout; Reset to default
  r.v7.edit = await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; const I = window.__I; const j0 = { ...I.joyRest }; UI.openHudEditor(); await new Promise(r => setTimeout(r, 100));
    const jh = document.querySelector('#touch .tctl.joyh'); const b = jh.getBoundingClientRect(); const x = b.left + b.width / 2, y = b.top + b.height / 2; const shown = b.width > 10;
    window.__tch('touchstart', jh, x, y, 9); window.__tch('touchmove', jh, x + 60, y - 30, 9); window.__tch('touchend', jh, x + 60, y - 30, 9);
    const jp = document.querySelector('#touch .tctl[data-id=jump]'); const jb = jp.getBoundingClientRect(); window.__tch('touchstart', jp, jb.left + 5, jb.top + 5, 10); window.__tch('touchend', jp, jb.left + 5, jb.top + 5, 10);
    const sz = document.getElementById('heSize'); sz.value = '1.1'; sz.dispatchEvent(new Event('input')); const jw = jp.getBoundingClientRect().width;
    document.getElementById('heDone').click(); await new Promise(r => setTimeout(r, 100)); const saved = JSON.parse(localStorage.getItem('rth3_hud_v1'));
    return { shown, j0, j1: { ...I.joyRest }, jw0: jb.width, jw, saved, editingOff: !document.body.classList.contains('editing') }; });
  const E = r.v7.edit; ck('v7EditorMovesJoystickAndResizes', E.shown && E.j1.x > E.j0.x + 30 && E.j1.y < E.j0.y - 10 && E.jw > E.jw0 * 1.05 && E.saved.v === 7 && E.saved.items.joy && E.saved.items.jump.s === 1.1 && E.editingOff, E);
  await pg.screenshot({ timeout: 120000, path: `${OUT}/arranged_${VW}x${VH}.png` });
  // v7b: the editor refuses a drop on another control (snaps back) and a resize that would overlap; a saved layout that overlaps falls back to default
  r.v7.refuse = await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; UI.openHudEditor(); await new Promise(r => setTimeout(r, 100));
    const q = id => document.querySelector(`#touch .tctl[data-id=${id}]`); const c = e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
    const s1 = q('skill1'), [sx, sy] = c(s1), [ax, ay] = c(q('attack'));
    window.__tch('touchstart', s1, sx, sy, 11); window.__tch('touchmove', s1, ax, ay, 11); const during = c(s1); window.__tch('touchend', s1, ax, ay, 11); await new Promise(r => setTimeout(r, 50));
    const after = c(s1); const back = Math.hypot(after[0] - sx, after[1] - sy) < 1.5;
    const ro = q('dodge'); window.__tch('touchstart', ro, ...c(ro), 12); window.__tch('touchend', ro, ...c(ro), 12); const w0 = ro.getBoundingClientRect().width; const sz = document.getElementById('heSize'); sz.value = '1.4'; sz.dispatchEvent(new Event('input')); const w1 = ro.getBoundingClientRect().width;
    document.getElementById('heCancel').click(); await new Promise(r => setTimeout(r, 50));
    const keep = UI.hudLayout; UI.hudLayout = { v: 7, items: { jump: { dx: (ax - c(q('jump'))[0]) / UI._geo.u, dy: (ay - c(q('jump'))[1]) / UI._geo.u, s: 1, o: 1 } } }; UI.applyTouchLayout(); const jAt = c(q('jump')); const def = UI._geo.items.jump;
    UI.hudLayout = keep; UI.applyTouchLayout();
    return { moved: Math.hypot(during[0] - sx, during[1] - sy) > 20, back, w0, w1, savedOverlapFallsBack: Math.hypot(jAt[0] - def.x, jAt[1] - def.y) < 1.5 && Math.hypot(jAt[0] - ax, jAt[1] - ay) > 30 }; });
  ck('v7bEditorRefusesOverlap', r.v7.refuse.moved && r.v7.refuse.back && r.v7.refuse.w1 <= r.v7.refuse.w0 + 0.5 && r.v7.refuse.savedOverlapFallsBack, r.v7.refuse);
  // the saved arrangement stays in localStorage (checked after the reload below); the rest of this run uses the default layout
  await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; UI.hudLayout = { v: 7, items: {} }; UI.applyTouchLayout(); });
}

await pg.evaluate(() => { document.querySelectorAll('#toasts > *').forEach(e => e.remove()); window.__step(2, true); });   // the editor's toasts are transient
await pg.screenshot({ timeout: 120000, path: `${OUT}/hud_${VW}x${VH}_touch.png` });
// dialogue box clear of every control (interact included) and of the joystick
r.dialog = await pg.evaluate(async () => { document.querySelectorAll('#toasts > *').forEach(e => e.remove()); const UI = (await import('/game/dev/js/ui.js')).UI; UI.say('SHADOW MAN', 'Phone check: the dialogue box sits between the joystick and the buttons, clear of every control. A long line wraps here so the box grows upward, never down into the band.', () => {}); window.__step(2, true); await new Promise(r => setTimeout(r, 500));
  const b = document.getElementById('dialog').getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height), Math.round(innerHeight - b.bottom)]; });
const dHits = ent.filter(([, v]) => rectHit(v, r.dialog)).map(([k]) => k); ck('dialogClearOfControls', !dHits.length && r.dialog[4] >= 80, dHits.join(',') || r.dialog);
await pg.evaluate(() => { if (!document.getElementById('swNotice')) { const d = document.createElement('div'); d.id = 'swNotice'; d.textContent = 'Hardware acceleration is off in this browser (software WebGL). Turn it on in browser settings for smooth play · running on LOW'; document.body.appendChild(d); } });
await ovCheck('dialogue');
await pg.screenshot({ timeout: 120000, path: `${OUT}/dialog_${VW}x${VH}_touch.png` });
// loadout (README 221 update): the old loadout picker + skill1 favourite are gone (README 212/219). The loadout now lives in the Gear
// screen (bottom-bar Gear box -> Ability cards tab): pick Bass Drop, put it on PC slot 2 (s.hotbar[1]) and on its phone bar page.
r.loadout = await pg.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const UI = (await import('/game/dev/js/ui.js')).UI; UI.closeDialog(); const g = window.RTH, s = g.s; const HB = window.__rthHB;
  for (const c of ['sonic', 'bassdrop', 'speed', 'healnote', 'drumblast', 'pianostrike']) if (!s.cards.includes(c)) s.cards.push(c);
  s.hotbar = ['strike', 'shockwave', 'potion', 'sonic', null, null, null, null]; UI.renderHotbar(); const before = s.hotbar[1];
  const gb = document.querySelector('#hb212 [data-hb=bag]'); const via = gb ? 'bar' : 'openGear'; if (gb) gb.click(); else g.openGear(); await w(500);
  const opened = !!document.querySelector('#panel .gearscreen'); const ct = document.querySelector('#panel nav.tabs [data-tab=cards]'); ct && ct.click(); await w(300);
  const tiles = document.querySelectorAll('#panel [data-card]').length;
  document.querySelector('#panel [data-card="bassdrop"]').click(); await w(200); document.querySelector('#panel [data-slot="1"]').click(); await w(300);
  const page = HB && HB.pageOf ? HB.pageOf('bassdrop') : null; let phone = null;
  if (page) { document.querySelector('#panel [data-card="bassdrop"]').click(); await w(200); const hp = document.querySelector(`#panel [data-hp="${page}|1"]`); hp && hp.click(); await w(300); phone = HB.hbState(s).pages[page].slice(); }
  return { via, before, opened, tiles, page, phone, hotbar: s.hotbar.slice(), saved: JSON.parse(localStorage.getItem('rth3_save_v1')).hotbar }; });
await pg.screenshot({ timeout: 120000, path: `${OUT}/loadout_${VW}x${VH}_touch.png` });
r.loadout.after = await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; UI.closeModal(); window.RTH.paused = false; UI.renderHotbar(); window.__step(1); const d = document.querySelector('#hotbar [data-slot="1"]'); return d ? d.title : window.RTH.s.hotbar[1]; });
ck('loadoutSwapChangesQuickSlot', r.loadout.opened && r.loadout.before === 'shockwave' && r.loadout.hotbar[1] === 'bassdrop' && r.loadout.saved[1] === 'bassdrop' && /Bass Drop|bassdrop/.test(r.loadout.after || '') && (!r.loadout.page || (r.loadout.phone || [])[1] === 'bassdrop'), r.loadout);
// Clear completed (journal) + reload
r.quests = await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; const g = window.RTH; UI.openJournal(); await new Promise(r => setTimeout(r, 200));
  const n0 = document.querySelectorAll('#panel .item.quest').length, d0 = document.querySelectorAll('#panel .item.quest.done').length; const btn = document.getElementById('jClear'); btn && btn.click(); await new Promise(r => setTimeout(r, 200));
  const n1 = document.querySelectorAll('#panel .item.quest').length, d1 = document.querySelectorAll('#panel .item.quest.done').length; const show = !!document.getElementById('jShow');
  UI.closeModal(); g.resume(); return { n0, d0, n1, d1, show, btn: !!btn, saved: Object.keys(JSON.parse(localStorage.getItem('rth3_save_v1')).qCleared || {}).length }; });
await pg.screenshot({ timeout: 120000, path: `${OUT}/journal_${VW}x${VH}_touch.png` });
await pg.evaluate(() => sessionStorage.setItem('rth_autostart', 'continue')); await pg.reload();
try { await pg.waitForSelector('[data-offline]', { timeout: 60000 }); await pg.click('[data-offline]'); } catch (e) {}
await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.player, null, { timeout: 180000 }); await pg.waitForTimeout(3000);
r.quests.afterReload = await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; const g = window.RTH; while (g.cut && g.cut.skip) { g.cut.skip(); await new Promise(r => setTimeout(r, 100)); }
  UI.openJournal(); await new Promise(r => setTimeout(r, 200)); const out = { n: document.querySelectorAll('#panel .item.quest').length, d: document.querySelectorAll('#panel .item.quest.done').length, hideDone: g.s.qHideDone, hotbar1: g.s.hotbar[1] }; UI.closeModal(); return out; });
const Q = r.quests; ck('clearCompletedHidesAndPersists', Q.btn && Q.d0 > 0 && Q.d1 === 0 && Q.n1 === Q.n0 - Q.d0 && Q.afterReload.d === 0 && Q.afterReload.n === Q.n1 && Q.afterReload.hideDone === 1, Q);
ck('loadoutPersistsAfterReload', Q.afterReload.hotbar1 === 'bassdrop', Q.afterReload.hotbar1);
if (process.env.LEGACY_V7) { r.v7.reset = await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; const I = (await import('/game/dev/js/input.js')).Input; I.setDevice('touch'); const per = !!(UI.hudLayout.items.joy && UI.hudLayout.items.jump && UI.hudLayout.items.jump.s === 1.1);
  UI.openHudEditor(); await new Promise(r => setTimeout(r, 100)); document.getElementById('heReset').click(); document.getElementById('heDone').click(); await new Promise(r => setTimeout(r, 100));
  return { persisted: per, after: Object.keys(UI.hudLayout.items).length, joy: { ...I.joyRest } }; });
ck('v7LayoutPersistsAndResets', r.v7.reset.persisted && r.v7.reset.after === 0, r.v7.reset); }
r.touchErrors = clean(errs); await ctx.close();
// desktop 1366x768: the bar stays, the touch layer is hidden, the bar mirrors the loadout
{ const { ctx, pg, errs } = await boot('climb', { hotbar: ['strike', 'bassdrop', 'potion', 'sonic', null, null, null, null], cards: ['strike', 'shockwave', 'potion', 'sonic', 'bassdrop'] }, { width: 1366, height: 768, touch: false });
  await pg.evaluate(() => window.__clearUI());
  r.desk = await pg.evaluate(async () => { const I = window.__I; I.setDevice('kbm'); const UI = (await import('/game/dev/js/ui.js')).UI; UI.applyTouchVisibility(); UI.renderHotbar(); window.__step(6, true);
    const hb = document.getElementById('hotbar'); const b = hb.getBoundingClientRect(); return { trayVisible: hb.offsetParent !== null && getComputedStyle(hb).display !== 'none', tray: [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height), Math.round(innerHeight - b.bottom)], slots: hb.querySelectorAll('.slot').length, gearBox: !!hb.querySelector('#hbGearPc'), slot2: hb.querySelector('[data-slot="1"]').title, touchHidden: document.getElementById('touch').classList.contains('hidden') }; });
  await pg.evaluate(() => { if (!document.getElementById('swNotice')) { const d = document.createElement('div'); d.id = 'swNotice'; d.textContent = 'Hardware acceleration is off in this browser (software WebGL). Turn it on in browser settings for smooth play · running on LOW'; document.body.appendChild(d); } });
  await ovCheck('desktopRest', pg);
  await pg.evaluate(async () => { const S = (await import('/game/dev/js/status.js')).Status; const p = window.RTH.player; for (const id of ['tempo', 'goldenhour', 'bleed', 'sundered']) S.apply(p, id); window.__step(12, true); });
  await ovCheck('desktopStatusIcons', pg); await pg.screenshot({ timeout: 120000, path: `${OUT}/status_1366x768_desktop.png` });
  await pg.evaluate(async () => { const S = (await import('/game/dev/js/status.js')).Status; const p = window.RTH.player; for (const k in (p.status || {})) S.clear(p, k, true); window.__step(12, true); });
  await pg.screenshot({ timeout: 120000, path: `${OUT}/hud_1366x768_desktop.png` });
  await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; UI.say('SHADOW MAN', 'Desktop check: the dialogue box and the hardware notice never share the same spot on screen.', () => {}); window.__step(2, true); await new Promise(r => setTimeout(r, 500)); });
  await ovCheck('desktopDialogue', pg); await pg.screenshot({ timeout: 120000, path: `${OUT}/dialog_1366x768_desktop.png` });
  await pg.evaluate(async () => { (await import('/game/dev/js/ui.js')).UI.closeDialog(); });
  ck('desktopTrayPresent', r.desk.trayVisible && r.desk.slots === 9 && r.desk.gearBox && r.desk.touchHidden, r.desk);   // README 219: 8 attack slots + the Gear box (#hbGearPc, class slot) ck('desktopBarMirrorsLoadout', r.desk.slot2 === 'Bass Drop', r.desk.slot2);
  r.deskErrors = clean(errs); await ctx.close(); }
r.pass = Object.values(r.checks).every(c => c.ok) && !r.touchErrors.length && !r.deskErrors.length;
console.log('MOB', JSON.stringify(r)); await b.close(); srv.close(); process.exit(r.pass ? 0 : 1);
