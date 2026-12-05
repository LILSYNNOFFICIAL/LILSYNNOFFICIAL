import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=path.resolve('../repo'); const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json','.glb':'model/gltf-binary','.webp':'image/webp','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/'))p+='index.html'; fs.readFile(path.join(ROOT,p),(e,d)=>{if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'}); r.end(d);});}).listen(8098);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
for (const [w,h,t] of [[1366,768,'desk'],[800,360,'phone']]) {
 const pg=await (await b.newContext({viewport:{width:w,height:h},hasTouch:t==='phone'})).newPage(); pg.on('pageerror',e=>console.log(t,'ERR',e.message));
 await pg.route(/supabase\.co/, r=> r.abort());
 await pg.goto('http://localhost:8098/game/',{waitUntil:'domcontentloaded'}); await pg.waitForSelector('#accessCode'); await pg.waitForTimeout(800);
 await pg.screenshot({path:`shots/game-${t}-gate.png`});
 await pg.fill('#accessCode','gold  microphone '); await pg.click('.cg-enter'); await pg.waitForTimeout(300);
 console.log(t,'gold passes:', await pg.evaluate(()=>!document.getElementById('accessGate')));
 await pg.evaluate(()=>localStorage.clear()); await pg.reload({waitUntil:'domcontentloaded'}); await pg.waitForSelector('#accessCode');
 await pg.fill('#accessCode','nope'); await pg.click('.cg-enter'); await pg.waitForTimeout(300);
 console.log(t,'wrong denied:', await pg.evaluate(()=>!!document.getElementById('accessGate') && document.getElementById('accessErr').textContent));
 await pg.fill('#accessCode','synith'); await pg.click('.cg-enter'); await pg.waitForTimeout(300);
 console.log(t,'SYNITH passes:', await pg.evaluate(()=>!document.getElementById('accessGate')));
 await pg.reload({waitUntil:'domcontentloaded'}); await pg.waitForTimeout(500); console.log(t,'remembered on reload:', await pg.evaluate(()=>!document.getElementById('accessGate')));
 await pg.waitForSelector('#boot.show',{timeout:30000}).then(()=>console.log(t,'game boot screen showing')).catch(()=>console.log(t,'no boot'));
}
await b.close(); srv.close();
