# Cat helper (2026-12-02): after training the cat picks up loose broken hearts within 3.5 m of the player, not ones farther away.
import os, asyncio, json, subprocess, time
from playwright.async_api import async_playwright
ROOT = os.environ.get('ROOT', '/workspace/work/repo'); PORT = int(os.environ.get('PORT', 8772))
async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    errs = []; out = {}
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
            pg = await b.new_page(viewport={'width': 270, 'height': 480}); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(f'http://localhost:{PORT}/game/classic/?q=low')
            await pg.wait_for_function('window.__LSBH && window.__LSBH.L', timeout=90000)
            await pg.evaluate('__LSBH.startLevel(1)'); await pg.wait_for_timeout(1500)
            for i in range(80):
                st = await pg.evaluate('__LSBH.G.state')
                if st == 'play': break
                if st == 'levelcard': await pg.evaluate("document.querySelector('#btnGo').click()")
                else: await pg.keyboard.press('Escape')
                await pg.wait_for_timeout(200)
            # park the player next to a heart (2.5 m, same height), the far heart check uses another one 5 m away
            out['setup'] = await pg.evaluate("""()=>{const X=__LSBH,L=X.L,P=X.P;const hs=L.hearts.filter(h=>!h.taken);if(hs.length<2)return 'few';
              const near=hs[0], far=hs[1]; for(const h of hs.slice(2)){h.obj.position.y+=50;}  // keep others out of the way
              const hp=near.obj.position; P.pos.set(hp.x+2.5,Math.max(0,hp.y-0.9),hp.z); P.vel.set(0,0,0);
              far.obj.position.set(P.pos.x-5,hp.y,P.pos.z+0.01); far.base=hp.y; window.__ct={near,far,h0:P.hearts}; return 'ok'}""")
            t0 = await pg.evaluate('__LSBH.G.time')
            for i in range(900):  # up to ~6 s of game time (swiftshader can run at a few fps)
                await pg.evaluate("()=>{const P=__LSBH.P;P.vel.set(0,P.vel.y,0)}"); await pg.wait_for_timeout(200)
                if await pg.evaluate('__ct.near.taken') or await pg.evaluate('__LSBH.G.time') - t0 > 6: break
            out['gameTime'] = await pg.evaluate('__LSBH.G.time') - t0
            out['res'] = await pg.evaluate("({near:__ct.near.taken, far:__ct.far.taken, gained:__LSBH.P.hearts-__ct.h0, state:__LSBH.G.state, cat:__LSBH.catDbg && __LSBH.catDbg()})")
            await b.close()
    finally: srv.terminate()
    out['errs'] = errs[:5]; ok = out.get('res', {}).get('near') and not out['res'].get('far') and not errs
    print(json.dumps(out)); print('PASS' if ok else 'FAIL')
asyncio.run(main())
