// README 210 test: no code gate; fresh visitor -> account popup on Create account; saved session -> straight to the title.
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=path.resolve('../../../..'); const OUT='shots'; fs.mkdirSync(OUT,{recursive:true});
const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.json':'application/json','.png':'image/png','.glb':'model/gltf-binary','.woff2':'font/woff2','.svg':'image/svg+xml'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/'))p+='index.html'; fs.readFile(path.join(ROOT,p),(e,d)=>{if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'}); r.end(d);});}).listen(8114);
const PU = new URL(process.env.HTTPS_PROXY || 'http://none:1'); const proxy = process.env.HTTPS_PROXY ? { server: PU.protocol + '//' + PU.host, username: decodeURIComponent(PU.username) || undefined, password: decodeURIComponent(PU.password) || undefined, bypass: 'localhost,127.0.0.1' } : undefined;
const b=await chromium.launch({proxy,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const MODE=process.env.MODE||'fresh';
const VPS=(process.env.VP||'1280x720,720x1280,800x360,360x800').split(',').map(s=>s.split('x').map(Number));
for (const [W,H] of VPS) {
  const ctx=await b.newContext({viewport:{width:W,height:H}}); const pg=await ctx.newPage(); const errs=[];
  pg.on('pageerror',e=>errs.push('pageerror '+e.message)); pg.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,200));});
  if (MODE==='session') await pg.addInitScript(()=>{ if(!sessionStorage.getItem('_i')){sessionStorage.setItem('_i','1'); const now=Math.floor(Date.now()/1000);
    localStorage.setItem('lsbh_auth', JSON.stringify({access_token:'x.y.z',token_type:'bearer',expires_in:3600,expires_at:now+3600,refresh_token:'fake-refresh',user:{id:'00000000-0000-0000-0000-000000000000',email:'test@example.com',aud:'authenticated'}})); localStorage.setItem('rth_known_user','1'); }});
  await pg.goto('http://localhost:8114/game/dev/index.html'+(process.env.NOINTRO?'?nointro':''),{waitUntil:'domcontentloaded'});
  const r={vp:W+'x'+H};
  if (!process.env.NOINTRO) { await pg.waitForSelector('#rthPlayBtn',{timeout:20000}); r.codeScreenAtStart=!!(await pg.$('#accessGate')); await pg.click('#rthPlayBtn'); await pg.waitForTimeout(1500); await pg.evaluate(()=>{ if(window.RTH_intro && !window.RTH_intro.done && window.RTH_intro.skip) window.RTH_intro.skip(); }); }
  if (MODE==='fresh') {
    await pg.waitForSelector('#authGate .ag-tabs',{timeout:30000}).catch(()=>errs.push('TEST: no account popup'));
    await pg.waitForTimeout(1500);
    r.popup=await pg.evaluate(()=>{const g=document.getElementById('authGate'); const on=[...document.querySelectorAll('.ag-tab')].map(b=>[b.textContent.trim(),b.classList.contains('on'),Math.round(b.getBoundingClientRect().width),Math.round(b.getBoundingClientRect().height)]);
      return {shown:!!g&&getComputedStyle(g).opacity>0.5, tabs:on, submit:(document.querySelector('#authGate button[type=submit]')||{}).textContent, codeGate:!!document.getElementById('accessGate')||!!document.getElementById('accessCode'), state:window.RTH&&window.RTH.state, tbg:!!(window.RTH_intro&&window.RTH_intro.visible)};});
    await pg.screenshot({path:`${OUT}/auth210-fresh-${W}x${H}.png`});
    // one tap to Sign in
    await pg.click('.ag-tab[data-mode=in]'); await pg.waitForTimeout(400);
    r.afterTap=await pg.evaluate(()=>({submit:(document.querySelector('#authGate button[type=submit]')||{}).textContent, forgot:!!document.querySelector('[data-forgot]'), offlineBtn:!!document.querySelector('[data-offline]')}));
    await pg.click('[data-forgot]'); await pg.waitForTimeout(300); r.forgotView=await pg.evaluate(()=>!!document.querySelector('#authGate .ag-h') && document.querySelector('#authGate .ag-h').textContent);
  } else {
    let t0=Date.now(); await pg.waitForFunction(()=>window.RTH&&window.RTH.state==='title',null,{timeout:110000}).catch(()=>errs.push('TEST: never reached title'));
    r.secs=((Date.now()-t0)/1000).toFixed(1);
    r.st=await pg.evaluate(()=>({state:window.RTH&&window.RTH.state, popupEverVisible:!!document.querySelector('#authGate .ag-tabs'), codeGate:!!document.getElementById('accessGate')}));
    await pg.waitForTimeout(1500); await pg.screenshot({path:`${OUT}/auth210-session-${W}x${H}.png`});
  }
  r.errs=errs; console.log(JSON.stringify(r)); await ctx.close();
}
await b.close(); srv.close();
