// mountthumbs.mjs (README 169): renders every store mount (mountdex.js DEX) with its own in-game model via mountthumbs.html,
// writes PNGs to OUT (default shots/mountthumbs); tools/mountthumbs-pack.py turns them into assets/store/mounts/<id>.webp.
// Usage: ROOT=<repo root> PORT=<port> timeout 110 node mountthumbs.mjs [ids...]. Headless SwiftShader = direction only.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const PORT = +(process.env.PORT || 8124); const OUT = process.env.OUT || 'shots/mountthumbs'; fs.mkdirSync(OUT, { recursive: true });
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png', '.env': 'application/octet-stream' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 600, height: 600 } }); const errs = [];
pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 240)); });
await pg.goto(`http://localhost:${PORT}/game/dev/tools/tests/mountthumbs.html`, { timeout: 60000 });
await pg.waitForFunction(() => window.__ready, null, { timeout: 60000 });
const want = process.argv.slice(2); const ids = want.length ? want : await pg.evaluate(() => window.__ids);
const done = [];
for (const id of ids) { const url = await pg.evaluate(id => window.__shot(id), id); if (process.env.DBG) console.log(id, JSON.stringify(await pg.evaluate(() => window.__last))); fs.writeFileSync(path.join(OUT, id + '.png'), Buffer.from(url.split(',')[1], 'base64')); done.push(id); }
console.log(JSON.stringify({ done: done.length, ids: done, errs: errs.slice(0, 8) }));
await b.close(); srv.close(); process.exit(errs.length ? 1 : 0);
