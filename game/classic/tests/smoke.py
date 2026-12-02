# Headless smoke test for Broken Hearts: boot, title, PLAY (fresh save -> intro -> training), level 1, pause, main menu.
import asyncio, json, sys, subprocess, time, os
from playwright.async_api import async_playwright

ROOT = os.environ.get('ROOT', '/workspace/work/repo')
PORT = int(os.environ.get('PORT', 8765))
BASE = f'http://localhost:{PORT}/game/classic/?q=low'

async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
    errs, cons = [], []
    out = {}
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            pg = await b.new_page(viewport={'width': 540, 'height': 960})
            pg.set_default_timeout(int(os.environ.get('PW_TIMEOUT', 180000))); pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: cons.append(m.type + ': ' + m.text) if m.type in ('error', 'warning') else None)
            await pg.goto(BASE)
            await pg.wait_for_function('window.__LSBH && window.__LSBH.L', timeout=60000)
            out['title_state'] = await pg.evaluate('__LSBH.G.state')
            # fresh save: PLAY -> intro cutscene on level 0
            await pg.click('#btnPlay')
            await pg.wait_for_timeout(2500)
            out['after_play'] = await pg.evaluate('[__LSBH.G.state, __LSBH.G.n, __LSBH.CUT.active]')
            # advance through the intro by clicking/Space many times
            for i in range(80):
                st = await pg.evaluate('__LSBH.G.state')
                if st != 'cut': break
                await pg.keyboard.press('Space'); await pg.wait_for_timeout(120)
            await pg.wait_for_timeout(800)
            out['after_intro'] = await pg.evaluate('[__LSBH.G.state, __LSBH.G.n]')
            if await pg.evaluate("__LSBH.G.state") == 'levelcard':
                await pg.click('#btnGo'); await pg.wait_for_timeout(800)
            out['training'] = await pg.evaluate('[__LSBH.G.state, __LSBH.G.n, (__LSBH.TR||{}).i]')
            # walk a little
            await pg.keyboard.down('KeyW'); await pg.wait_for_timeout(1200); await pg.keyboard.up('KeyW')
            # extra checks script hook
            extra = os.environ.get('EXTRA')
            if extra: out['extra'] = await pg.evaluate(extra)
            # level 1
            await pg.evaluate('__LSBH.startLevel(1)'); await pg.wait_for_timeout(1500)
            await pg.click('#btnGo'); await pg.wait_for_timeout(1500)
            for i in range(40):
                if await pg.evaluate('__LSBH.G.state') != 'cut': break
                await pg.keyboard.press('Space'); await pg.wait_for_timeout(100)
            await pg.keyboard.down('KeyW'); await pg.wait_for_timeout(1500); await pg.keyboard.up('KeyW')
            out['level1'] = await pg.evaluate('[__LSBH.G.state, __LSBH.G.n, __LSBH.P.pos.z.toFixed(1)]')
            await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
            out['paused'] = await pg.evaluate('__LSBH.G.state')
            await pg.click('#btnMainMenu'); await pg.wait_for_timeout(1500)
            out['menu'] = await pg.evaluate('__LSBH.G.state')
            await pg.screenshot(path=os.environ.get('SHOT', '/tmp/smoke_title.png'))
            await b.close()
    finally:
        srv.terminate()
    out['pageerrors'] = errs
    out['console'] = cons[:20]
    print(json.dumps(out, indent=1))
    sys.exit(1 if errs else 0)

asyncio.run(main())
