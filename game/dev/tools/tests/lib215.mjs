// lib215.mjs (2026-12-30, Hark, README 215+): shared boot helper for the OWNER DIRECTIVE 2026-12-27 tests (directive215.mjs ...).
// boot({ save, view: [w,h], touch }) -> { pg, errs, close }. Serves ROOT over http, blocks the network (Supabase, Drive, CDNs), injects the
// save + LOW quality, autostarts 'continue', clicks Offline, waits for play, skips cutscenes / dialogs / the class chooser.
// Headless Chromium + SwiftShader: direction only, not the owner's phone or PC.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
export const ROOT = path.resolve(process.env.ROOT || '../../../..'); export const BASE = process.env.BASE || '/game/dev/';
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.env': 'application/octet-stream', '.mp4': 'video/mp4' };
export function serve(port) { return http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(port); }
export function baseSave(over = {}) { return Object.assign({ v: 1, area: 'level', lesson: 0, lessonId: 'move', lessonV: 3, trainingDone: true, cheated: false, hearts: 12, maxHearts: 12, mana: 100, maxMana: 100, syn: 5000, brokenBank: 400, brokenTotal: 400, collected: {}, xp: 0, level: 12, potions: 3, weapons: { mic: 1 }, weapon: 'mic', hoodie: 1, cards: ['strike', 'shockwave', 'potion', 'lightning'], hotbar: ['strike', 'lightning', 'potion', 'shockwave', null, null, null, null], flags: { prologue: true, skipTraining: 1, bowGiven: 1, letter: 1, classAsked: 1, loganMet: 1 }, memories: [], chestsOpened: {}, pos: null, checkpoint: null, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 5, max: 5, done: {}, intro: { 5: 1, r1: 1 }, travel: {}, items: {}, whale: 0 } }, over); }
export const quiet = e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|ERR_ABORTED|no offline button|favicon/i.test(e);
let browser = null;
export async function boot({ save, view = [1100, 620], touch = false, port }) {
  if (!browser) browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const srv = serve(port); const ctx = await browser.newContext({ viewport: { width: view[0], height: view[1] }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('pageerror: ' + e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | '))); pg.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /directive|logan|stone find/i.test(m.text()))) errs.push(m.text().slice(0, 300)); });
  await pg.route(/supabase\.co|vendor\/supabase|jsdelivr|unpkg|googleapis|drive\.google/, r => r.abort());
  await pg.addInitScript(([save]) => { if (!sessionStorage.getItem('_init')) { sessionStorage.setItem('_init', '1'); localStorage.setItem('rth3_settings_v1', JSON.stringify({ quality: 'LOW', gfxChosen: 1 })); localStorage.setItem('rth3_save_v1', JSON.stringify(save)); localStorage.setItem('rth_rotate_ok', '1'); localStorage.setItem('rth_known_user', '1'); sessionStorage.setItem('rth_autostart', 'continue'); } }, [save]);
  await pg.goto(`http://localhost:${port}${BASE}index.html`, { timeout: 180000 });
  try { await pg.waitForSelector('[data-offline]', { timeout: 40000 }); await pg.evaluate(() => { const n = document.getElementById('swNotice'); n && n.remove(); }); await pg.click('[data-offline]', { force: true }); } catch (e) {}
  for (let i = 0; i < 8; i++) { if (await pg.evaluate(() => window.RTH && window.RTH.state === 'play').catch(() => false)) break; await pg.waitForTimeout(5000); await pg.evaluate(() => { const n = document.getElementById('swNotice'); n && n.remove(); const o = document.querySelector('[data-offline]'); o && o.offsetParent && o.click(); }).catch(() => {}); }
  await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.world && window.RTH.player, null, { timeout: 240000 });
  await settle(pg);
  return { pg, errs, close: async () => { await ctx.close(); srv.close(); } };
}
export async function settle(pg) { await pg.waitForTimeout(1500); await pg.evaluate(async BASE => { const g = window.RTH; document.querySelectorAll('#authGate').forEach(e => e.remove()); const cl = document.getElementById('clsLater'); if (cl) cl.click();
  let k = 0; while (k++ < 60 && g.cut) { g.cut.skip && g.cut.skip(); await new Promise(r => setTimeout(r, 120)); }
  const UI = (await import(BASE + 'js/ui.js')).UI; for (let i = 0; i < 40 && UI.dialogVisible && UI.dialogVisible(); i++) { UI.dlgSkip ? UI.dlgSkip() : UI.dlgNext(); await new Promise(r => setTimeout(r, 60)); }
  if (UI.modalOpen && UI.modalOpen()) { try { UI.closeModal(); } catch (e) {} } g.paused = false; }, BASE).catch(() => {}); await pg.waitForTimeout(1200); }
export async function done() { if (browser) await browser.close(); browser = null; }
