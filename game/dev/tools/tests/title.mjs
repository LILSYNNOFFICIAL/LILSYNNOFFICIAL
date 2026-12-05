// ROAD TO HER title sequence test (2026-12-05): PLAY NOW -> intro video -> animated bg + header + gate -> code -> menu.
// usage: BR=chromium|firefox node title.mjs [webm]   (webm: serve a VP9 test copy of the intro, for browsers without H.264)
import { chromium, firefox } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve('../repo'); const BR = process.env.BR || 'chromium'; const WEBM = process.argv[2] === 'webm'; const PORT = +(process.env.PORT || 8099);
const types = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(path.join(ROOT, p), (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const VID = WEBM ? '../title-src/test-intro.webm' : '../title-src/rth-intro-1080.mp4';
const PU = new URL(process.env.HTTPS_PROXY || 'http://none:1'); const proxy = process.env.HTTPS_PROXY ? { server: PU.protocol + '//' + PU.host, username: decodeURIComponent(PU.username) || undefined, password: decodeURIComponent(PU.password) || undefined, bypass: 'localhost,127.0.0.1' } : undefined;
const b = BR === 'firefox'
  ? await firefox.launch({ proxy, headless: false, env: { ...process.env, LIBGL_ALWAYS_SOFTWARE: '1' }, firefoxUserPrefs: { 'webgl.force-enabled': true, 'webgl.disabled': false, 'network.proxy.type': 0, 'network.proxy.allow_hijacking_localhost': false, 'webgl.disable-fail-if-major-performance-caveat': true, 'media.autoplay.default': 0 } })
  : await chromium.launch({ proxy, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const only = process.env.VP ? process.env.VP.split(',') : null;
const VPS = [[1366, 768, 'desk1366'], [1920, 1080, 'desk1920'], [800, 360, 'phoneL'], [360, 800, 'phoneP']].filter(v => !only || only.includes(v[2]));
const out = {};
for (const [w, h, tag] of VPS) {
  const T = BR + '-' + tag; const res = out[T] = { errs: [] };
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: tag.startsWith('phone'), isMobile: false });
  const pg = await ctx.newPage();
  pg.on('pageerror', e => res.errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') res.errs.push(m.type() + ': ' + m.text().slice(0, 180)); });
  await pg.route(u => /supabase\.co|vendor\/supabase|googleapis|drive\.google/.test(u.href) && !/storage\/v1\/object\/public\/game-media/.test(u.href), r => r.abort());   // the real intro video loads from Supabase Storage
  await pg.goto(`http://localhost:${PORT}/game/dev/index.html`, { waitUntil: 'domcontentloaded' });
  await pg.waitForSelector('#rthPlayBtn img'); await pg.waitForTimeout(1200);
  res.playScreen = await pg.evaluate(() => ({ gateHidden: getComputedStyle(document.getElementById('accessGate')).display === 'none', play: !!document.getElementById('rthPlayBtn'), aria: document.getElementById('rthPlayBtn').getAttribute('aria-label') }));
  await pg.screenshot({ path: `shots/title-${T}-0-playnow.png` });
  if (tag === 'phoneL') await pg.keyboard.press('Enter'); else await pg.click('#rthPlayBtn');
  await pg.waitForTimeout(2500);
  res.video = await pg.evaluate(() => { const v = window.RTH_intro.video; return v ? { t: +v.currentTime.toFixed(2), paused: v.paused, muted: v.muted, err: v.error && v.error.code, rs: v.readyState, introDone: window.RTH_intro.done, mutedHint: document.getElementById('rthIntro') && document.getElementById('rthIntro').classList.contains('muted') } : { none: true, introDone: window.RTH_intro.done }; });
  await pg.screenshot({ path: `shots/title-${T}-1-video.png` });
  if (!res.video.introDone) { await pg.click('#rthIntro .ri-skip').catch(() => {}); }
  await pg.waitForFunction(() => window.RTH_intro.tbg && window.RTH_intro.tbg.shown, null, { timeout: 30000 }).catch(() => res.errs.push('tbg never shown'));
  await pg.waitForTimeout(1500);
  await pg.screenshot({ path: `shots/title-${T}-2-gate.png` });
  // loop proof + timing
  res.loop = await pg.evaluate(() => { const t = window.RTH_intro.tbg, P = window.RTH_intro.PERIOD; if (!t || t.static) return { static: true };
    const a = t.snapshot(0), z = t.snapshot(P), m = t.snapshot(P / 2), e = t.snapshot(P - 1 / 30), n1 = t.snapshot(1 / 30);
    const diff = (x, y) => { let s = 0, mx = 0; for (let i = 0; i < x.px.length; i += 4) for (let c = 0; c < 3; c++) { const d = Math.abs(x.px[i + c] - y.px[i + c]); s += d; if (d > mx) mx = d; } return { mean: +(s / (x.px.length / 4 * 3)).toFixed(4), max: mx }; };
    const ms = []; for (let i = 0; i < 6; i++) ms.push(t.snapshot(i * 1.3).ms);
    return { size: a.w + 'x' + a.h, t0_vs_P: diff(a, z), t0_vs_half: diff(a, m), lastFrame_vs_t0: diff(e, a), t0_vs_firstFrame: diff(a, n1), gpuMsPerFrame: ms.map(x => +x.toFixed(1)), kind: t.cur };
  });
  // rAF cadence of the live loop over 3 s
  res.cadence = await pg.evaluate(async () => { const t = window.RTH_intro.tbg; const f0 = t.frames, s = performance.now(); await new Promise(r => setTimeout(r, 3000)); return { drawsPerSec: +((t.frames - f0) / ((performance.now() - s) / 1000)).toFixed(1), cpuMsAvg: +t.frameMs.toFixed(2) }; });
  // wrong code, then right code
  await pg.fill('#accessCode', 'nope'); await pg.click('.cg-enter'); await pg.waitForTimeout(300);
  res.denied = await pg.evaluate(() => document.getElementById('accessErr').textContent);
  await pg.fill('#accessCode', 'gold microphone'); await pg.click('.cg-enter');
  await pg.waitForTimeout(2500); await pg.screenshot({ path: `shots/title-${T}-3-loading.png` });
  try { await pg.waitForSelector('[data-offline]', { timeout: 120000 }); await pg.click('[data-offline]'); } catch (e) { res.errs.push('no offline button'); }
  try { await pg.waitForFunction(() => window.RTH && window.RTH.state === 'title', null, { timeout: 60000 }); } catch (e) { res.errs.push('never reached title'); }
  await pg.waitForTimeout(2500);
  await pg.screenshot({ path: `shots/title-${T}-4-menu.png` });
  res.menu = await pg.evaluate(() => { const r = [...document.querySelectorAll('#titleMenu .mitem')].filter(b => !b.hidden).map(b => { const q = b.getBoundingClientRect(); return [b.textContent.trim(), Math.round(q.x), Math.round(q.y), Math.round(q.width), Math.round(q.height)]; }); const hd = document.getElementById('tbgHeader').getBoundingClientRect();
    return { items: r, header: [Math.round(hd.x), Math.round(hd.y), Math.round(hd.width), Math.round(hd.height)], tbgVisible: window.RTH_intro.visible, tbgRunning: !!(window.RTH_intro.tbg && window.RTH_intro.tbg.running) }; });
  // start game -> layer hides
  if (process.env.START) { await pg.click('#titleMenu [data-act="new"]').catch(() => {}); await pg.waitForTimeout(4000); res.afterStart = await pg.evaluate(() => ({ state: window.RTH.state, tbg: window.RTH_intro.visible, canvasGone: !document.querySelector('#tbg canvas') })); await pg.screenshot({ path: `shots/title-${T}-5-game.png` }); }
  res.errs = [...new Set(res.errs)].filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|tracklist|drive-audio|downloadable font|GPU stall|software WebGL|NS_BINDING|Cross-Origin Request Blocked|WEBGL_debug_renderer_info/i.test(e));
  console.log(T, JSON.stringify(res));
  await ctx.close();
}
await b.close(); srv.close();
