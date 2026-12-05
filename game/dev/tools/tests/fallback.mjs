import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT=path.resolve('../repo'); const types={'.js':'text/javascript','.html':'text/html','.css':'text/css','.webp':'image/webp','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.woff2':'font/woff2'};
const srv=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]); if(p.endsWith('/'))p+='index.html'; fs.readFile(path.join(ROOT,p),(e,d)=>{if(e){r.writeHead(404);r.end();return;} r.writeHead(200,{'Content-Type':types[path.extname(p)]||'application/octet-stream'}); r.end(d);});}).listen(8107);
const PU=new URL(process.env.HTTPS_PROXY); const proxy={server:PU.protocol+'//'+PU.host,username:decodeURIComponent(PU.username)||undefined,password:decodeURIComponent(PU.password)||undefined,bypass:'localhost,127.0.0.1'};
const b=await chromium.launch({proxy,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const ctx=await b.newContext({viewport:{width:800,height:360},hasTouch:true}); const pg=await ctx.newPage(); const errs=[]; pg.on('pageerror',e=>errs.push(e.message));
await pg.route(u=>/supabase\.co|vendor\/supabase|drive/.test(u.href)&&!/game-media/.test(u.href), r=>r.abort());
// 1) muted fallback: unmuted play() rejected like a strict browser would
await pg.addInitScript(()=>{ const o=HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play=function(){ if(this.tagName==='VIDEO'&&!this.muted&&!window.__allowSound) return Promise.reject(new DOMException('blocked','NotAllowedError')); return o.call(this); }; });
await pg.goto('http://localhost:8107/game/dev/index.html'); await pg.waitForSelector('#rthPlayBtn img'); await pg.waitForTimeout(800);
await pg.tap('#rthPlayBtn'); await pg.waitForTimeout(2500);
const a=await pg.evaluate(()=>{const v=window.RTH_intro.video; return {t:+v.currentTime.toFixed(2),paused:v.paused,muted:v.muted,hint:document.getElementById('rthIntro').classList.contains('muted')};});
await pg.screenshot({path:'shots/title-fallback-muted.png'});
await pg.evaluate(()=>{window.__allowSound=1;}); await pg.mouse.click(400,180); await pg.waitForTimeout(800);
const c=await pg.evaluate(()=>{const v=window.RTH_intro.video; return {t:+v.currentTime.toFixed(2),paused:v.paused,muted:v.muted,hint:document.getElementById('rthIntro').classList.contains('muted')};});
console.log('muted fallback before tap',JSON.stringify(a),'after tap anywhere',JSON.stringify(c));
await pg.click('#rthIntro .ri-skip'); await pg.waitForTimeout(1500);
await pg.fill('#accessCode','SYNITH'); await pg.click('.cg-enter'); await pg.waitForTimeout(500);
// 2) stored access: reload -> PLAY NOW -> intro -> straight to loading (no gate)
await pg.reload(); await pg.waitForSelector('#rthPlayBtn img'); await pg.keyboard.press('Space'); await pg.waitForTimeout(1500);
const d=await pg.evaluate(()=>({introPlaying:!!document.getElementById('rthIntro'), gate:!!document.getElementById('accessGate')}));
await pg.click('#rthIntro .ri-skip'); await pg.waitForTimeout(1500);
const e=await pg.evaluate(()=>({gate:!!document.getElementById('accessGate'), rthIn:document.body.classList.contains('rth-in'), tbg:window.RTH_intro.visible}));
console.log('stored access: during intro',JSON.stringify(d),'after skip',JSON.stringify(e));
// 3) start the game: title art hides and frees its context
try { await pg.waitForSelector('[data-offline]',{timeout:90000}); await pg.click('[data-offline]'); } catch(x){ console.log('no offline btn'); }
await pg.waitForFunction(()=>window.RTH&&window.RTH.state==='title',null,{timeout:60000}).catch(()=>console.log('no title'));
await pg.waitForTimeout(1500); await pg.click('#titleMenu [data-act="new"]'); await pg.waitForTimeout(5000);
console.log('after New Game', JSON.stringify(await pg.evaluate(()=>({state:window.RTH.state,tbgVisible:window.RTH_intro.visible,canvasGone:!document.querySelector('#tbg canvas'),headerShown:getComputedStyle(document.getElementById('tbgHeader')).display}))));
await pg.screenshot({path:'shots/title-fallback-game.png'});
console.log('pageerrors',JSON.stringify(errs));
await b.close(); srv.close();
