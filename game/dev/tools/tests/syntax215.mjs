// syntax215.mjs (Hark 2026-12-30): imports every js/*.js in Chromium and lists real SyntaxErrors (node --check misses some, e.g. a quote inside a string). ROOT=<repo> node syntax215.mjs
import { chromium } from 'playwright'; import { serve } from './lib215.mjs'; import fs from 'fs'; import { ROOT } from './lib215.mjs';
const srv = serve(8303); const b = await chromium.launch(); const pg = await b.newPage();
await pg.goto('http://localhost:8303/game/dev/tools/tests/package.json');
const files = fs.readdirSync(ROOT + '/game/dev/js').filter(f => f.endsWith('.js'));
const r = await pg.evaluate(async files => { const out = []; for (const f of files) { try { await import('/game/dev/js/' + f); } catch (e) { if (e instanceof SyntaxError) out.push(f + ': ' + e.message); } } return out; }, files);
console.log(r.join('\n') || 'no syntax errors'); await b.close(); srv.close();
