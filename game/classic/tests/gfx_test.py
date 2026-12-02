# Graphics presets test: boots each preset (?q=low|medium|high|ultra), enters level 2, checks zero page errors, saves a screenshot.
import os, asyncio, subprocess, time, sys
from playwright.async_api import async_playwright
ROOT = os.environ.get('ROOT', '/workspace/work/repo'); PORT = int(os.environ.get('PORT', 8768))
async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1); ok = True
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            for q in ('low', 'medium', 'high', 'ultra'):
                pg = await b.new_page(viewport={'width': 640, 'height': 400}); errs = []
                pg.on('pageerror', lambda e: errs.append(str(e)))
                pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
                await pg.goto(f'http://localhost:{PORT}/game/classic/?q={q}&shot=1&dev=1')
                await pg.wait_for_function('window.__LSBH && window.__LSBH.L', timeout=60000)
                await pg.evaluate('__LSBH.startLevel(2)'); await pg.wait_for_timeout(3500)
                await pg.screenshot(path=f'/tmp/gfx_{q}.png')
                m = await pg.evaluate('(() => { const m = __LSBH.motes; return m && m.points ? m.points.geometry.attributes.position.count : 0; })()')
                print(q, 'motes:', m)
                r = await pg.evaluate('(() => { let n = 0; __LSBH.hero.root.traverse(o => { if (o.material && o.material.userData && o.material.userData.rim) n++; }); return n; })()')
                print(q, 'rim mats:', r)
                if (q == 'low') != (r == 0): errs.append(f'rim {r} wrong for {q}')
                if (q == 'low') != (m == 0): errs.append(f'motes count {m} wrong for {q}')
                print(q, 'errors:', errs); ok = ok and not errs; await pg.close()
            await b.close()
    finally: srv.terminate()
    print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
asyncio.run(main())
