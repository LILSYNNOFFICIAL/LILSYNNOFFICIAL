import { chromium } from 'playwright';
import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve('../repo'); const OUT = process.argv[2] || 'shots'; fs.mkdirSync(OUT,{recursive:true});
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.wasm':'application/wasm','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/'))p+='index.html'; const f=path.join(ROOT,p); fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'}); r.end(d);});}).listen(8099);
const vps = [[1366,768,'desk'],[800,360,'phone']];
const b = await chromium.launch({ args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const tag=process.argv[3]; const [w,h]= tag==='phone'?[800,360]:[1366,768];
{
  const ctx = await b.newContext({ viewport:{width:w,height:h}, hasTouch: tag==='phone' });
  const pg = await ctx.newPage(); pg.on('pageerror',e=>console.log(tag,'ERR',e.message));
  await pg.route(/supabase/, r=>r.abort()); await pg.route(/googleapis/, r=>r.abort());
  await pg.addInitScript(()=>{ localStorage.setItem('rth3_settings_v1', JSON.stringify({quality:'LOW'})); localStorage.setItem('rth_access','1'); });
  await pg.goto('http://localhost:8099/game/dev/index.html',{waitUntil:'domcontentloaded'});
  if (await pg.$('#accessCode')) { await pg.fill('#accessCode','gold microphone'); await pg.click('#accessForm button'); }
  await pg.waitForSelector('[data-offline]',{timeout:180000}).then(()=>pg.click('[data-offline]')).catch(()=>console.log('no offline btn'));
  await pg.waitForFunction(()=>window.RTH && window.RTH.state==='title',{timeout:180000});
  if (tag==='phone') await pg.evaluate(()=>{document.body.classList.add('dev-touch');document.body.classList.remove('dev-kbm');});
  await pg.click('[data-act=new]'); await pg.waitForTimeout(500); await pg.click('#nYes').catch(()=>{});
  await pg.waitForFunction(()=>window.RTH.state==='play',{timeout:180000});
  for (let i=0;i<12;i++){ await pg.waitForTimeout(1500); const sk=await pg.$('#skipBtn'); if (sk && await sk.isVisible()) await sk.click().catch(()=>{}); else if (i>3) break; }
  await pg.waitForTimeout(1500);
  await pg.evaluate(()=>{ for (const e of BABYLON.EngineStore.Instances) e.stopRenderLoop(); });
  await pg.screenshot({path:`${OUT}/hud-${tag}-play.png`});
  await pg.evaluate(async()=>{ const m=await import('/game/dev/js/ui.js'); m.UI.say('LIL SYNN','Morning. The big wooden house in the Enchanted Meadow. I need to find her before the sun goes down.',()=>{}); });
  await pg.waitForTimeout(2500);
  await pg.evaluate(()=>{ document.querySelectorAll('.modal,.dlg,#dialog').forEach(e=>{}); for (const e of BABYLON.EngineStore.Instances) e.stopRenderLoop(); });
  await pg.screenshot({path:`${OUT}/hud-${tag}.png`});
  const r = await pg.evaluate(()=>{ const q=s=>{const e=document.querySelector(s); if(!e) return null; const b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom), getComputedStyle(e).display];}; return {tc:q('.hud-tc'),tr:q('.hud-tr'),tl:q('.hud-tl'),hotbar:q('.hotbar'),vw:innerWidth}; });
  console.log(tag, JSON.stringify(r));
}
await b.close(); srv.close();
