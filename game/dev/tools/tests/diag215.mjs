// diag215.mjs: boot diagnostics (errors + state every 10 s, screenshot) for lib215 saves. ROOT=<repo> PORT=<n> node diag215.mjs
import { chromium } from 'playwright'; import { serve, baseSave, BASE } from './lib215.mjs';
const PORT = +(process.env.PORT || 8399); const srv = serve(PORT);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await (await b.newContext({ viewport: { width: 1100, height: 620 } })).newPage(); const errs = [];
pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push(m.type() + ': ' + m.text().slice(0, 300)); });
await pg.route(/supabase\.co|vendor\/supabase|jsdelivr|unpkg|googleapis|drive\.google/, r => r.abort());
const save = baseSave();
await pg.addInitScript(([save]) => { if (!sessionStorage.getItem('_init')) { sessionStorage.setItem('_init', '1'); localStorage.setItem('rth3_settings_v1', JSON.stringify({ quality: 'LOW', gfxChosen: 1 })); localStorage.setItem('rth3_save_v1', JSON.stringify(save)); localStorage.setItem('rth_rotate_ok', '1'); localStorage.setItem('rth_known_user', '1'); sessionStorage.setItem('rth_autostart', 'continue'); } }, [save]);
await pg.goto(`http://localhost:${PORT}${BASE}index.html`, { timeout: 180000 });
for (let i = 0; i < +(process.env.N || 9); i++) { await pg.waitForTimeout(10000); await pg.evaluate(() => { const n = document.getElementById('swNotice'); n && n.remove(); const o = document.querySelector('[data-offline]'); o && o.offsetParent && o.click(); }).catch(() => {});
  const st = await pg.evaluate(() => ({ state: window.RTH && window.RTH.state, world: !!(window.RTH && window.RTH.world), lv: window.RTH && window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n, vis: [...document.querySelectorAll('.screen.show, #modal:not(.hidden), #authGate')].map(e => e.id) })).catch(e => String(e));
  console.log(i, JSON.stringify(st)); if (st && st.state === 'play' && st.world) break; }
await pg.screenshot({ path: 'shots/diag215.png', timeout: 120000 }).catch(() => {});
console.log(errs.slice(0, 15).join('\n')); await b.close(); srv.close(); process.exit(0);
