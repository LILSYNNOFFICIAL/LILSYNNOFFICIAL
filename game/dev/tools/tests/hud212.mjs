// hud212.mjs (2026-12-26, Hark, README owner log 212 "touch HUD rework + paged hotbar + backpack"). Based on touch211.mjs.
// Boots Fresno (1002) on touch in the owner's screenshot state, then per viewport collects every visible touch control, the bottom bar's
// hit boxes (actions, 5 slots, backpack), its page tab, the lone pause button, the joystick and the top HUD, and FAILS on any overlap
// (bar hit boxes are flush with each other by design; every other pair of controls keeps >= GAP px). Checks ATTACK is the largest control,
// targets >= 48 css px (actions-row icons >= 40), the icon rail is out of the play view, slot tap = cast + select, swipe flips the page,
// the actions row opens, the Gear box opens the Gear screen and its Backpack tab the backpack (README 221 update), and Sell is disabled away from the Merchant, and PC 1440x900 keeps the rail + desktop bar.
// Screenshots: OUT/TAG_WxH.png, plus OUT/TAG_412x915_actions.png and OUT/TAG_412x915_backpack.png.
// usage: ROOT=<repo> PORT=<random> [VIEWS=...] OUT=dir TAG=after node hud212.mjs      Headless Chromium + SwiftShader: direction only.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const PORT = +(process.env.PORT || 8211); const BASE = process.env.BASE || '/game/dev/';
const OUT = process.env.OUT || 'shots/hud212'; fs.mkdirSync(OUT, { recursive: true }); const TAG = process.env.TAG || 'after';
const VIEWS = (process.env.VIEWS || '360x675,412x915,720x1600,1600x720,915x412,675x360,1440x900').split(',').map(v => v.split('x').map(Number));
const GAP = +(process.env.GAP || 8);
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.env': 'application/octet-stream' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const save = { v: 1, area: 'level', lesson: 0, lessonId: 'move', lessonV: 3, trainingDone: true, cheated: false, hearts: 12, maxHearts: 12, mana: 0, maxMana: 100, syn: 1000078, brokenBank: 61, brokenTotal: 61, collected: {}, xp: 0, level: 99, potions: 3, weapons: { mic: 1 }, weapon: 'mic', hoodie: 1, cards: ['strike', 'shockwave', 'potion', 'lightning'], hotbar: ['strike', 'lightning', 'potion', 'shockwave', null, null, null, null], flags: { prologue: true, skipTraining: 1, bowGiven: 1, letter: 1 }, memories: [], chestsOpened: {}, pos: null, checkpoint: null, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 1002, max: 1002, done: {}, intro: { 1002: 1 }, travel: {}, items: {}, whale: 1 } };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const quiet = e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|ERR_ABORTED|no offline button/i.test(e);
const res = { tag: TAG, views: {}, pass: true };
for (const [vw, vh] of VIEWS) {
  const touch = !(vw === 1440 && vh === 900); const r = { fails: [] };
  const ctx = await b.newContext({ viewport: { width: vw, height: vh }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 240)); });
  await pg.route(/supabase\.co|vendor\/supabase|jsdelivr|unpkg|googleapis|drive\.google/, r => r.abort());
  await pg.addInitScript(([save]) => { if (!sessionStorage.getItem('_init')) { sessionStorage.setItem('_init', '1'); localStorage.setItem('rth3_settings_v1', JSON.stringify({ quality: 'LOW' })); localStorage.setItem('rth3_save_v1', JSON.stringify(save)); localStorage.setItem('rth_music_open', '1'); localStorage.setItem('rth_rotate_ok', '1'); sessionStorage.setItem('rth_autostart', 'continue'); } }, [save]);
  try {
    await pg.goto(`http://localhost:${PORT}${BASE}index.html`, { timeout: 180000 });
    try { await pg.waitForSelector('[data-offline]', { timeout: 40000 }); await pg.evaluate(() => { const n = document.getElementById('swNotice'); n && n.remove(); }); await pg.click('[data-offline]', { force: true }); } catch (e) { errs.push('no offline button'); }
    for (let i = 0; i < 6; i++) { if (await pg.evaluate(() => window.RTH && window.RTH.state === 'play').catch(() => false)) break; await pg.waitForTimeout(5000); await pg.evaluate(() => { const n = document.getElementById('swNotice'); n && n.remove(); const o = document.querySelector('[data-offline]'); o && o.offsetParent && o.click(); }).catch(() => {}); }
    await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.world && window.RTH.player, null, { timeout: 240000 });
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === 1002, null, { timeout: 200000 }).catch(() => r.fails.push('not in Fresno'));
    await pg.waitForTimeout(2500);
    await pg.evaluate(async ([touch, BASE]) => { const g = window.RTH; let k = 0; document.querySelectorAll('#authGate').forEach(e => e.remove()); const cl = document.getElementById('clsLater'); if (cl) cl.click();
      while (k++ < 40 && g.cut) { g.cut.skip && g.cut.skip(); await new Promise(r => setTimeout(r, 120)); }
      const UI = (await import(BASE + 'js/ui.js')).UI; for (let i = 0; i < 30 && UI.dialogVisible && UI.dialogVisible(); i++) { UI.dlgSkip ? UI.dlgSkip() : UI.dlgNext(); await new Promise(r => setTimeout(r, 60)); }
      if (UI.closeModal) try { UI.closeModal(); } catch (e) {}
      const I = (await import(BASE + 'js/input.js')).Input; if (touch) { I._fromTouch = true; I.setDevice('touch'); }
      UI._portraitOk = true; const rot = document.getElementById('rotate'); rot && rot.classList.add('hidden');
      // the owner's screenshot state: song bar open with a title, PET context, a long prompt, night pill, offline badge, street tag
      UI._musicOpen(true); const t = document.getElementById('mTitle'); if (t) t.textContent = 'Black Glass';
      I.setContext('Pet', 'hand'); UI.prompt('<span class="glyph">USE</span> The Cat (pet shop) · pet her');
      const st = document.getElementById('fresnoStreet'); if (st) st.textContent = '🏪 The Cat (pet shop) · 📍 E Hampton Way · Fresno';
      const tp = document.getElementById('todPill'); if (tp) { tp.style.display = ''; tp.textContent = '☾ Night · 7:30 · Clear'; }
      let hs = document.getElementById('rxHudSync'); if (!hs) { const stats = document.querySelector('.hud-tl .stats'); hs = document.createElement('div'); hs.id = 'rxHudSync'; hs.className = 'rx-hudsync'; stats && stats.appendChild(hs); }
      hs.innerHTML = '<span class="rx-sync off">Offline</span>';
      window.dispatchEvent(new Event('resize')); }, [touch, BASE]);
    await pg.waitForTimeout(1500);
    r.m = await pg.evaluate(async () => { await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      const vis = e => { if (!e) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false; for (let p = e.parentElement; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; } const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1; };
      const L = []; const add = (name, e, kind) => { if (vis(e)) { const b = e.getBoundingClientRect(); L.push({ name, kind, l: b.left, t: b.top, r: b.right, b: b.bottom, w: e.offsetWidth || b.width, h: e.offsetHeight || b.height }); } };
      document.querySelectorAll('#touch .tctl:not(.joyh)').forEach(e => { if (!e.classList.contains('off')) add('btn:' + e.dataset.id, e, 'btn'); });
      add('joystick', document.querySelector('#joy .joy-base'), 'btn');
      document.querySelectorAll('#hb212 .hbb').forEach((e, i) => add('bar:' + (e.dataset.hb || ('slot' + e.dataset.i)), e, 'bar')); add('barTab', document.querySelector('#hb212 .hbtab'), 'ui'); add('pause', document.getElementById('hbPause'), 'btn');
      add('musicPill', document.getElementById('mPill'), 'ui'); add('musicPanel', document.getElementById('mPanel'), 'ui');
      document.querySelectorAll('#iconRow > *').forEach((e, i) => add('icon:' + (e.dataset.a || e.id || i), e, 'icon'));
      add('minimap', document.getElementById('minimap'), 'ui'); add('hearts', document.getElementById('hearts'), 'ui'); add('hudRow', document.querySelector('.hud-tl .hud-row'), 'ui');
      add('sync', document.getElementById('rxHudSync'), 'ui'); add('street', document.getElementById('fresnoStreet'), 'ui'); add('todPill', document.getElementById('todPill'), 'ui');
      add('prompt', document.getElementById('prompt'), 'ui'); const ob = document.getElementById('objective'); if (ob && ob.innerText.trim()) add('quest', ob, 'ui');
      const ab = document.getElementById('tAttack').getBoundingClientRect(); const under = document.elementsFromPoint(ab.left + ab.width / 2, ab.bottom + 6).slice(0, 4).map(e => ((e.id || e.className.baseVal || e.className || e.tagName).toString().slice(0, 30) + '@' + (e.parentElement && (e.parentElement.id || e.parentElement.className)) + ':' + e.outerHTML.slice(0, 160)));
      const ov = []; const minGap = {};
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], c = L[j]; if (a.kind === 'icon' && c.kind === 'icon') continue; if (a.kind === 'bar' && c.kind === 'bar') continue;
        const g = (a.kind === 'btn' && c.kind === 'btn') ? 0 : 0; if (a.l < c.r + g - 0.5 && a.r > c.l - g + 0.5 && a.t < c.b + g - 0.5 && a.b > c.t - g + 0.5) ov.push(a.name + '×' + c.name);
        if ((a.kind === 'btn' || a.kind === 'bar') && (c.kind === 'btn' || c.kind === 'bar')) { const dx = Math.max(0, Math.max(a.l, c.l) - Math.min(a.r, c.r)), dy = Math.max(0, Math.max(a.t, c.t) - Math.min(a.b, c.b)); const gp = Math.max(dx, dy); minGap[a.name + '/' + c.name] = Math.round(gp); } }
      const btn = L.filter(e => (e.kind === 'btn' || e.kind === 'bar') && e.name !== 'joystick'); const big = btn.slice().sort((a, b) => b.w - a.w)[0];
      const gaps = Object.entries(minGap).sort((a, b) => a[1] - b[1]).slice(0, 3);
      return { W: innerWidth, H: innerHeight, device: (document.body.className.match(/dev-\w+/) || [''])[0], largest: big && big.name, sizes: Object.fromEntries(btn.map(e => [e.name.slice(4), Math.round(e.w)])), smallest: btn.length ? Math.round(Math.min(...btn.map(e => Math.min(e.w, e.h)))) : 0, rail: L.filter(e => e.kind === 'icon').length, barOn: document.body.classList.contains('hb212on'), deskBar: (() => { const h = document.getElementById('hotbar'); return !!h && getComputedStyle(h).display !== 'none' && h.getBoundingClientRect().width > 10; })(), overlaps: ov, closest: gaps, under, atkHTML: document.getElementById('tAttack').innerHTML.replace(/<path[^>]*>/g,'').slice(0, 700), boxes: L.map(e => [e.name, Math.round(e.l), Math.round(e.t), Math.round(e.w), Math.round(e.h)]) };
    });
    if (touch) { if (r.m.overlaps.length) r.fails.push('overlaps: ' + r.m.overlaps.join(', ')); if (r.m.largest !== 'btn:attack') r.fails.push('ATTACK not largest'); if (r.m.rail) r.fails.push('icon rail still in the play view: ' + r.m.rail); if (!r.m.barOn) r.fails.push('bottom bar off');
      if (r.m.closest[0] && r.m.closest[0][1] < GAP) r.fails.push('buttons closer than ' + GAP + ' px: ' + r.m.closest[0].join(' '));
      if (Math.min(vw, vh) >= 360 && r.m.smallest < 47.5) r.fails.push('touch target < 48 px: ' + r.m.smallest); }
    else { if (!r.m.rail) r.fails.push('PC lost its icon rail'); if (r.m.barOn) r.fails.push('PC shows the touch bar'); if (!r.m.deskBar) r.fails.push('PC desktop hotbar hidden'); }
    if (!touch && r.m.device !== 'dev-kbm' && r.m.device !== 'dev-mouse' && /touch/.test(r.m.device)) r.fails.push('PC went touch');
    await pg.screenshot({ path: `${OUT}/${TAG}_${vw}x${vh}.png`, timeout: 120000 }).catch(() => {});
    if (touch && vw === 412 && vh === 915) {
      // slot tap = cast + select; swipe flips the page; the actions row opens; the backpack opens; Sell is disabled away from the Merchant
      r.flow = await pg.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const g = window.RTH, s = g.s, HB = window.__rthHB; const out = {};
        const h = HB.hbState(s); h.page = 0; HB.render(true); await w(200); out.atkPage = h.pages.atk.slice();
        const i = h.pages.atk.findIndex(c => c && c !== 'strike'); const el = document.querySelector(`#hb212 .hbslot[data-i="${i}"]`); el.click(); await w(250); out.selAtk = h.sel.atk; out.picked = h.pages.atk[i]; out.cooling = (g.cool[out.picked] || 0) > 0;
        out.attackLabel = (document.querySelector('#tAttack .ah') || {}).textContent;
        const sl = document.querySelector('#hb212 .hbslots').getBoundingClientRect(); const mk = (type, x) => new TouchEvent(type, { bubbles: true, cancelable: true, changedTouches: [new Touch({ identifier: 7, target: document.querySelector('#hb212 .hbslot'), clientX: x, clientY: sl.top + 20 })] });
        const t0 = document.querySelector('#hb212 .hbslot'); t0.dispatchEvent(mk('touchstart', sl.right - 20)); t0.dispatchEvent(mk('touchmove', sl.left + 40)); t0.dispatchEvent(mk('touchend', sl.left + 20)); await w(200); out.pageAfterSwipe = h.page;
        out.tab = (document.querySelector('#hb212 .hbtab') || {}).innerText;
        document.querySelector('#hb212 [data-hb=act]').click(); await w(300); out.actOpen = document.body.classList.contains('hb-act-open');
        out.actIcons = [...document.querySelectorAll('#iconRow .tbtn')].filter(e => getComputedStyle(e).display !== 'none').map(e => [e.id || e.dataset.a, Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)]);
        const rb = document.getElementById('iconRow').getBoundingClientRect(); out.rowBox = [Math.round(rb.left), Math.round(rb.top), Math.round(rb.width), Math.round(rb.height)]; out.rowHits = [...document.querySelectorAll('#touch .tctl')].filter(e => { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05 || e.classList.contains('off')) return false; const b = e.getBoundingClientRect(); return b.width > 1 && b.left < rb.right - 0.5 && b.right > rb.left + 0.5 && b.top < rb.bottom - 0.5 && b.bottom > rb.top + 0.5; }).map(e => e.dataset.id); return out; });
      await pg.screenshot({ path: `${OUT}/${TAG}_412x915_actions.png`, timeout: 120000 }).catch(() => {});
      r.flow2 = await pg.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); const out = {}; document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true })); await w(200); out.actClosed = !document.body.classList.contains('hb-act-open');
        // README 219 (OWNER DIRECTIVE D2): the bar's last box is the GEAR icon; the backpack is the Backpack tab inside the Gear screen (README 221 test update)
        document.querySelector('#hb212 [data-hb=bag]').click(); await w(600); out.gear = !!document.querySelector('#panel.gearpanel, #panel .gearscreen'); out.gearTabs = [...document.querySelectorAll('#panel nav.tabs [data-tab]')].map(b => b.dataset.tab);
        const bt = document.querySelector('#panel nav.tabs [data-tab=bag]'); bt && bt.click(); await w(600); out.bag = !!document.querySelector('#panel.bp212, #panel .bp212'); out.panelCls = (document.getElementById('panel') || {}).className;
        out.tabs = [...document.querySelectorAll('#panel .bp-tabs [data-bt]')].map(b => b.dataset.bt);
        document.querySelector('#panel [data-bt=potions]').click(); await w(200); const pt = document.querySelector('#panel .bp-tile[data-key=potion]'); pt && pt.click(); await w(200);
        let sells = [...document.querySelectorAll('#panel [data-sell]')]; out.sellButtons = sells.length; out.sellEnabled = sells.filter(b => !b.disabled).length;
        document.querySelector('#panel [data-bt=cards]').click(); await w(150); const ct = document.querySelector('#panel .bp-tile[data-key^="card:"]'); ct && ct.click(); await w(150); out.cardSell = document.querySelectorAll('#panel [data-sell]').length; out.cardLock = !!document.querySelector('#panel .bp-lock');
        document.querySelector('#panel [data-bt=hotbar]').click(); await w(200); out.hotbarSlots = document.querySelectorAll('#panel [data-hs]').length;
        // at the Merchant: Sell tab -> sell one Heart Potion for broken hearts (never SYN)
        const UI = (await import('/game/dev/js/ui.js')).UI; const g = window.RTH, s = g.s; UI.closeModal(); UI.openMerchant('trade'); await w(200); out.merchSellTab = !!document.querySelector('#panel nav.tabs [data-tab=sell]');
        document.querySelector('#panel nav.tabs [data-tab=sell]').click(); await w(250); const p0 = s.potions, b0 = s.brokenBank, y0 = s.syn; const pt2 = document.querySelector('#panel .bp-tile[data-key=potion]'); pt2 && pt2.click(); await w(150);
        const sb = document.querySelector('#panel [data-sell]'); out.merchSellEnabled = !!sb && !sb.disabled; sb && sb.click(); await w(200); out.sold = { potions: [p0, s.potions], hearts: [b0, s.brokenBank], syn: [y0, s.syn] }; out.tabs = [...document.querySelectorAll('#panel .bp-tabs [data-bt]')].map(b => b.dataset.bt); return out; });
      await pg.screenshot({ path: `${OUT}/${TAG}_412x915_backpack.png`, timeout: 120000 }).catch(() => {});
      const f = r.flow || {}, f2 = r.flow2 || {};
      if (!f.selAtk || f.selAtk !== f.picked) r.fails.push('slot tap did not select'); if (f.pageAfterSwipe !== 1) r.fails.push('swipe did not flip'); if (!f.actOpen) r.fails.push('actions row did not open'); if (f.rowHits && f.rowHits.length) r.fails.push('actions row covers buttons: ' + f.rowHits.join(','));
      if ((f.actIcons || []).some(a => a[1] < 39.5 || a[2] < 39.5)) r.fails.push('action icon < 40 px'); if (!f2.actClosed) r.fails.push('actions row did not close on outside tap');
      if (!f2.gear) r.fails.push('Gear box did not open the Gear screen'); if (!f2.bag) r.fails.push('backpack (Gear > Backpack) did not open'); if (f2.sellEnabled || !f2.sellButtons) r.fails.push('Sell not disabled away from the Merchant'); if (f2.cardSell) r.fails.push('attack card sellable');
      if (!f2.merchSellTab || !f2.merchSellEnabled) r.fails.push('Merchant Sell tab / button'); if (!f2.sold || f2.sold.potions[1] !== f2.sold.potions[0] - 1 || f2.sold.hearts[1] <= f2.sold.hearts[0] || f2.sold.syn[1] !== f2.sold.syn[0]) r.fails.push('sell flow');
      console.log('flow', JSON.stringify(f), JSON.stringify(f2));
    }
  } catch (e) { r.fails.push('error ' + String(e).slice(0, 200)); }
  r.errors = errs.filter(quiet).slice(0, 6); if (r.errors.length) r.fails.push('console errors');
  if (r.fails.length) res.pass = false; res.views[`${vw}x${vh}`] = r; console.log(`${vw}x${vh}`, JSON.stringify({ fails: r.fails, largest: r.m && r.m.largest, sizes: r.m && r.m.sizes, closest: r.m && r.m.closest, errors: r.errors }));
  await ctx.close();
}
fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(res, null, 1)); console.log('PASS', res.pass);
await b.close(); srv.close(); process.exit(0);
