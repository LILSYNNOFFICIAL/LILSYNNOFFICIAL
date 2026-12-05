import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=path.resolve('../repo'); const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.json':'application/json'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/'))p+='index.html'; fs.readFile(path.join(ROOT,p),(e,d)=>{if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'}); r.end(d);});}).listen(8103);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const [W,H]=(process.env.SZ||'1600x900').split('x').map(Number); const N=+(process.env.N||8);
const pg=await b.newPage({viewport:{width:W,height:H}}); await pg.route(/supabase\.co|drive/, r=>r.abort());
await pg.goto('http://localhost:8103/game/dev/index.html?nointro'); await pg.waitForFunction(()=>window.RTH_intro&&window.RTH_intro.tbg&&window.RTH_intro.tbg.shown,null,{timeout:30000});
fs.mkdirSync('anim',{recursive:true});
await pg.evaluate(()=>{const t=window.RTH_intro.tbg; t.stop(); document.getElementById('tbgHeader').style.display='none'; const g=document.getElementById('accessGate'); if(g) g.style.display='none';});
for(let i=0;i<=N;i++){ const t=i*16/N; await pg.evaluate(t=>{const x=window.RTH_intro.tbg; x.timeOverride=t; x.draw();},t); await pg.waitForTimeout(150); await pg.screenshot({path:`anim/f${String(i).padStart(3,'0')}.png`}); }
await b.close(); srv.close();
