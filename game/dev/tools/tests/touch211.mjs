// touch211.mjs (2026-12-23, Hark, README owner log 211 "the navigation is crowded and people are gonna be using the jump button most").
// Boots Fresno (level 1002) on touch with the music bar open, the time pill, the street tag, a long USE prompt + PET button and the
// Offline badge all showing (the owner's screenshot state), then for each viewport collects getBoundingClientRect of every visible touch
// button, the joystick, the music bar (pill + panel), the icon rail, the hearts / stats / minimap, the street tag, time pill, prompt,
// sync badge and quest tracker, and FAILS on any two that intersect (gap 0; touch buttons must keep >= GAP px between each other).
// Also checks JUMP is the largest control, touch targets >= 48 css px at k >= 1, and that PC (1440x900, mouse) keeps its layout.
// usage: ROOT=<repo> PORT=<random> [BASE=/game/dev/] [VIEWS=360x675,412x915,720x1600,1600x720,915x412,675x360] OUT=dir node touch211.mjs
// Headless Chromium + SwiftShader: NOT owner hardware, direction only.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const PORT = +(process.env.PORT || 8211); const BASE = process.env.BASE || '/game/dev/';
const OUT = process.env.OUT || 'shots/touch211'; fs.mkdirSync(OUT, { recursive: true }); const TAG = process.env.TAG || 'after';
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
      const L = []; const add = (name, e, kind) => { if (vis(e)) { const b = e.getBoundingClientRect(); L.push({ name, kind, l: b.left, t: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }); } };
      document.querySelectorAll('#touch .tctl:not(.joyh)').forEach(e => { if (!e.classList.contains('off')) add('btn:' + e.dataset.id, e, 'btn'); });
      add('joystick', document.querySelector('#joy .joy-base'), 'btn');
      add('musicPill', document.getElementById('mPill'), 'ui'); add('musicPanel', document.getElementById('mPanel'), 'ui');
      document.querySelectorAll('#iconRow > *').forEach((e, i) => add('icon:' + (e.dataset.a || e.id || i), e, 'icon'));
      add('minimap', document.getElementById('minimap'), 'ui'); add('hearts', document.getElementById('hearts'), 'ui'); add('hudRow', document.querySelector('.hud-tl .hud-row'), 'ui');
      add('sync', document.getElementById('rxHudSync'), 'ui'); add('street', document.getElementById('fresnoStreet'), 'ui'); add('todPill', document.getElementById('todPill'), 'ui');
      add('prompt', document.getElementById('prompt'), 'ui'); const ob = document.getElementById('objective'); if (ob && ob.innerText.trim()) add('quest', ob, 'ui');
      const ov = []; const minGap = {};
      for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], c = L[j]; if (a.kind === 'icon' && c.kind === 'icon') continue;
        const g = (a.kind === 'btn' && c.kind === 'btn') ? 0 : 0; if (a.l < c.r + g - 0.5 && a.r > c.l - g + 0.5 && a.t < c.b + g - 0.5 && a.b > c.t - g + 0.5) ov.push(a.name + '×' + c.name);
        if (a.kind === 'btn' && c.kind === 'btn') { const dx = Math.max(0, Math.max(a.l, c.l) - Math.min(a.r, c.r)), dy = Math.max(0, Math.max(a.t, c.t) - Math.min(a.b, c.b)); const gp = Math.max(dx, dy); minGap[a.name + '/' + c.name] = Math.round(gp); } }
      const btn = L.filter(e => e.kind === 'btn' && e.name !== 'joystick'); const big = btn.slice().sort((a, b) => b.w - a.w)[0];
      const gaps = Object.entries(minGap).sort((a, b) => a[1] - b[1]).slice(0, 3);
      return { W: innerWidth, H: innerHeight, device: (document.body.className.match(/dev-\w+/) || [''])[0], largest: big && big.name, sizes: Object.fromEntries(btn.map(e => [e.name.slice(4), Math.round(e.w)])), smallest: btn.length ? Math.round(Math.min(...btn.map(e => e.w))) : 0, overlaps: ov, closest: gaps, boxes: L.map(e => [e.name, Math.round(e.l), Math.round(e.t), Math.round(e.w), Math.round(e.h)]) };
    });
    if (touch) { if (r.m.overlaps.length) r.fails.push('overlaps: ' + r.m.overlaps.join(', ')); if (r.m.largest !== 'btn:jump') r.fails.push('largest is ' + r.m.largest);
      if (r.m.closest[0] && r.m.closest[0][1] < GAP) r.fails.push('buttons closer than ' + GAP + ' px: ' + r.m.closest[0].join(' '));
      if (Math.min(vw, vh) >= 360 && r.m.smallest < 47.5) r.fails.push('touch target < 48 px: ' + r.m.smallest); }
    else if (r.m.device !== 'dev-kbm' && r.m.device !== 'dev-mouse' && /touch/.test(r.m.device)) r.fails.push('PC went touch');
  } catch (e) { r.fails.push('error ' + String(e).slice(0, 200)); }
  await pg.screenshot({ path: `${OUT}/${TAG}_${vw}x${vh}.png`, timeout: 120000 }).catch(() => {});
  r.errors = errs.filter(quiet).slice(0, 6); if (r.errors.length) r.fails.push('console errors');
  if (r.fails.length) res.pass = false; res.views[`${vw}x${vh}`] = r; console.log(`${vw}x${vh}`, JSON.stringify({ fails: r.fails, largest: r.m && r.m.largest, sizes: r.m && r.m.sizes, closest: r.m && r.m.closest, errors: r.errors }));
  await ctx.close();
}
fs.writeFileSync(`${OUT}/${TAG}.json`, JSON.stringify(res, null, 1)); console.log('PASS', res.pass);
await b.close(); srv.close(); process.exit(0);
