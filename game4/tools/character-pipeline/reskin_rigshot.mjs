// usage: node rigshot.mjs <glbUrl> <outPrefix> <clip:frame,clip:frame...> [alpha]
import { chromium } from 'playwright';
const [url, out, spec, alpha='1.5708', beta='1.48', radius=''] = process.argv.slice(2);
const b = await chromium.launch({ headless: true, args: ['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-proxy-server'] });
const p = await b.newPage({ viewport: { width: 400, height: 500 } });
p.on('console', m => { if (m.type()==='error') console.log('ERR', m.text()); });
await p.goto('http://localhost:8766/view.html'); await p.waitForFunction(() => window.load);
console.log(JSON.stringify(await p.evaluate(u => load(u), url)));
if (radius) await p.evaluate(r => { sc.activeCamera.radius = +r; }, radius);
for (const s of spec.split(',')) { const [clip, fr] = s.split(':');
  await p.evaluate(([c, f, a, be]) => pose(c, +f, +a, +be), [clip, fr, alpha, beta]); await p.waitForTimeout(400);
  await p.screenshot({ path: `${out}_${clip}_${fr}.png` }); }
await b.close();
