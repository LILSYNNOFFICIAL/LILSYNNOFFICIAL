# Account panel test: boots online and with esm.sh blocked (offline), opens ACCOUNT, checks the panel and messages.
import asyncio, subprocess, time, sys, os
from playwright.async_api import async_playwright
from urllib.parse import urlparse
_u = urlparse(os.environ.get('HTTPS_PROXY', ''))
PROXY = {'proxy': {'server': f'{_u.scheme}://{_u.hostname}:{_u.port}', 'bypass': 'localhost', **({'username': _u.username, 'password': _u.password or ''} if _u.username else {})}} if _u.hostname else {}
ROOT = os.environ.get('ROOT', '/workspace/work/repo'); PORT = int(os.environ.get('PORT', 8767))
BASE = f'http://localhost:{PORT}/game/classic/?q=low'
async def run(p, offline):
    b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], **PROXY)
    pg = await b.new_page(ignore_https_errors=True, viewport={'width': 540, 'height': 960}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    if offline: await pg.route('**/*', lambda r: r.abort() if 'localhost' not in r.request.url else r.continue_())
    await pg.goto(BASE); await pg.wait_for_function('window.__LSBH && window.__LSBH.L && window.LSAuth', timeout=60000)
    pg.on('console', lambda m: print('  console', m.type, m.text[:160]) if m.type == 'error' else None)
    await pg.click('#btnAccount'); await pg.wait_for_timeout(400)
    shown = await pg.evaluate("document.getElementById('account').classList.contains('show')")
    await pg.fill('#acEmail', 'nobody-test@example.com'); await pg.fill('#acPass', 'wrongpass123'); await pg.click('#acGo')
    await pg.wait_for_timeout(6000); msg = await pg.inner_text('#acMsg')
    await pg.click('#acBack'); closed = not await pg.evaluate("document.getElementById('account').classList.contains('show')")
    await b.close(); return shown, msg, closed, errs
async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    ok = True
    try:
        async with async_playwright() as p:
            for off in (False, True):
                shown, msg, closed, errs = await run(p, off)
                print("offline" if off else 'online', {'shown': shown, 'msg': msg, 'closed': closed, 'errors': errs})
                ok = ok and shown and closed and not errs and bool(msg)
    finally: srv.terminate()
    print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
asyncio.run(main())
