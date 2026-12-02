# Boss smoke: start level 41 (World 1 boss), walk into the arena, let the fight run, strike while staggered; no page errors.
import os, asyncio, subprocess, time, sys
from playwright.async_api import async_playwright
async def main():
    srv = subprocess.Popen(['python3','-m','http.server',os.environ.get('PORT','8769')], cwd=os.environ.get('ROOT','/workspace/work/repo'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    errs=[]; out=[]
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
            pg = await b.new_page(viewport={'width': 270, 'height': 480})
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto('http://localhost:'+os.environ.get('PORT','8769')+'/game/classic/?q=low&dev=1')
            await pg.wait_for_function('window.__LSBH && window.__LSBH.L', timeout=60000)
            for lv in [41, 123, 369]:
                await pg.evaluate(f"(()=>{{const X=__LSBH; X.SAVE().cheats.godMode=true; X.startLevel({lv});}})()"); await pg.wait_for_timeout(800)
                await pg.click('#btnGo'); await pg.wait_for_timeout(500)
                for i in range(30):
                    if await pg.evaluate('__LSBH.G.state') != 'cut': break
                    await pg.evaluate('__LSBH.CUT.finish()'); await pg.wait_for_timeout(100)
                await pg.evaluate("(()=>{const X=__LSBH; const A=X.L.arena; X.P.pos.set(0,0,A.gateZ-5);})()"); await pg.wait_for_timeout(1500)
                for i in range(30):
                    if await pg.evaluate('__LSBH.G.state') == 'cut': await pg.evaluate('__LSBH.CUT.finish()')
                    await pg.wait_for_timeout(100)
                t0=time.time(); seen=set()
                while time.time()-t0 < 25:
                    st = await pg.evaluate("(()=>{const B=__LSBH.B; if(!B) return null; if(B.state==='stunned'){ __LSBH.P.pos.set(B.pos.x+1.6,0,B.pos.z); __LSBH.RPG.useCard('strike'); } return [B.state, B.phase, B.pat&&B.pat.name, B.dead, __LSBH.G.state];})()")
                    if st: seen.add(st[2]);
                    if st and (st[3] or st[4] in ('win','complete')): break
                    if st and st[4]=='cut': await pg.evaluate('__LSBH.CUT.finish()')
                    await pg.wait_for_timeout(250)
                out.append((lv, st, sorted(x for x in seen if x)))
            await b.close()
    finally: srv.terminate()
    for o in out: print(o)
    print('errors', sorted(set(errs))[:8]); sys.exit(1 if errs else 0)
asyncio.run(main())
