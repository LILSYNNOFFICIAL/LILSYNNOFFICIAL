# Store test: /game/shop/ storefront + in-game 🛒 overlay (title, pause, O key, merchant) at 390x844 and 1280x720.
# ROOT / PORT / SHOTS env override. Reads the live catalogue from Supabase (anon); never buys anything.
import asyncio, json, sys, subprocess, time, os
from playwright.async_api import async_playwright
from urllib.parse import urlparse
_u = urlparse(os.environ.get('HTTPS_PROXY', ''))
PROXY = {'proxy': {'server': f'{_u.scheme}://{_u.hostname}:{_u.port}', 'bypass': 'localhost', **({'username': _u.username, 'password': _u.password or ''} if _u.username else {})}} if _u.hostname else {}

ROOT = os.environ.get('ROOT', '/workspace/work/repo')
PORT = int(os.environ.get('PORT', '8765'))
SHOTS = os.environ.get('SHOTS', '/workspace/work/shots')
PREFIX = os.environ.get('PREFIX', 'shop')
ONLY = os.environ.get('ONLY', '')  # 'web' or 'game' to run half
SIZES = [(390, 844, 'm'), (1280, 720, 'd')]
ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']

async def web(b, w, h, tag, out, errs):
    pg = await b.new_page(viewport={'width': w, 'height': h}, is_mobile=(w < 500), has_touch=(w < 500), ignore_https_errors=True)
    pg.on('pageerror', lambda e: errs.append(f'web{tag}: {e}'))
    await pg.goto(f'http://localhost:{PORT}/game/shop/')
    await pg.wait_for_function("document.querySelectorAll('#shopRoot .sH').length >= 3 || document.querySelector('#shopRoot .sEmpty')", timeout=40000)
    await pg.wait_for_timeout(2500)
    r = {}
    r['cards_packs'] = await pg.evaluate("document.querySelectorAll('#shopRoot .sGrid .sCard[data-pack]').length")
    r['sections'] = await pg.evaluate("[...document.querySelectorAll('#shopRoot .sH h3')].map(e=>e.textContent)")
    r['empty'] = await pg.evaluate("[...document.querySelectorAll('.sEmpty')].map(e=>e.textContent)")
    r['deal'] = await pg.evaluate("!!document.querySelector('.sCard.deal .badge.deal')")
    r['overflowX'] = await pg.evaluate("document.documentElement.scrollWidth > innerWidth + 1")
    await pg.screenshot(path=f'{SHOTS}/{PREFIX}_web_{tag}.png', animations='disabled', timeout=90000)
    await pg.evaluate("document.querySelector('.sTabs').scrollIntoView()"); await pg.wait_for_timeout(2500)
    await pg.screenshot(path=f'{SHOTS}/{PREFIX}_web_{tag}_tabs.png', animations='disabled', timeout=90000)
    await pg.evaluate("document.querySelector('#shopRoot .sH').scrollIntoView()"); await pg.wait_for_timeout(2500)
    await pg.screenshot(path=f'{SHOTS}/{PREFIX}_web_{tag}_hot.png', animations='disabled', timeout=90000)
    await pg.click('.sTabs button[data-tab="items"]'); await pg.wait_for_timeout(400)
    r['items'] = await pg.evaluate("document.querySelectorAll('.sTabs ~ .sGrid .sCard[data-id]').length")
    await pg.locator('.sTabs ~ .sGrid button[data-buy]').first.click(); await pg.wait_for_timeout(300)
    r['buy_signed_out_opens_signin'] = await pg.evaluate("document.getElementById('signin').classList.contains('on')")
    await pg.screenshot(path=f'{SHOTS}/{PREFIX}_web_{tag}_signin.png', timeout=90000)
    await pg.keyboard.press('Escape')
    await pg.click('.sTabs button[data-tab="packs"]'); await pg.wait_for_timeout(200)
    await pg.locator('.sTabs ~ .sGrid button[data-pack]').first.click(); await pg.wait_for_timeout(300)
    r['pack_toast'] = await pg.evaluate("document.querySelector('.sToast').textContent")
    await pg.goto(f'http://localhost:{PORT}/game/shop/?paid=1'); await pg.wait_for_function("document.querySelector('.sToast.on')", timeout=30000)
    r['paid_toast'] = await pg.evaluate("document.querySelector('.sToast.on') && document.querySelector('.sToast').textContent")
    r['paid_url_clean'] = await pg.evaluate("location.search === ''")
    out[f'web_{tag}'] = r
    await pg.close()

async def gamecheck(b, w, h, tag, out, errs):
    pg = await b.new_page(viewport={'width': w, 'height': h}, is_mobile=(w < 500), has_touch=(w < 500), ignore_https_errors=True)
    pg.on('pageerror', lambda e: errs.append(f'game{tag}: {e}'))
    await pg.goto(f'http://localhost:{PORT}/game/classic/?q=low')
    await pg.wait_for_function('window.__LSBH && window.__LSBH.L', timeout=90000)
    r = {}
    # title -> 🛒
    await pg.click('#btnShop'); await pg.wait_for_selector('#lsGameShop.show'); await pg.wait_for_function("document.querySelectorAll('#lsGameShop .sCard').length > 0", timeout=30000); await pg.wait_for_timeout(1200)
    r['title_open'] = await pg.evaluate("[__LSBH.G.state, getComputedStyle(document.getElementById('lsGameShop')).zIndex, document.querySelectorAll('#lsGameShop .sCard').length]")
    await pg.screenshot(path=f'{SHOTS}/{PREFIX}_game_{tag}_title.png', timeout=90000)
    await pg.click('#lsGameShop .sTabs button[data-tab="packs"]'); await pg.wait_for_timeout(300)
    await pg.screenshot(path=f'{SHOTS}/{PREFIX}_game_{tag}_packs.png', timeout=90000)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(200)
    r['title_closed'] = await pg.evaluate("[__LSBH.G.state, document.getElementById('lsGameShop').classList.contains('show'), document.getElementById('intro').classList.contains('show')]")
    await pg.keyboard.press('KeyO'); await pg.wait_for_timeout(200)
    r['o_open'] = await pg.evaluate("document.getElementById('lsGameShop').classList.contains('show')")
    await pg.keyboard.press('KeyO'); await pg.wait_for_timeout(200)
    r['o_close'] = await pg.evaluate("document.getElementById('lsGameShop').classList.contains('show')")
    # level 1 -> play -> pause -> 🛒
    await pg.evaluate('__LSBH.startLevel(1)'); await pg.wait_for_timeout(1500)
    if await pg.evaluate("document.getElementById('btnGo').offsetParent !== null"): await pg.click('#btnGo')
    await pg.wait_for_timeout(1200)
    for i in range(60):
        if await pg.evaluate('__LSBH.G.state') != 'cut': break
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(100)
    await pg.wait_for_timeout(500)
    r['play'] = await pg.evaluate('__LSBH.G.state')
    await pg.keyboard.press('KeyO'); await pg.wait_for_timeout(300)
    r['play_o'] = await pg.evaluate("[__LSBH.G.state, document.getElementById('lsGameShop').classList.contains('show')]")
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    r['play_o_esc'] = await pg.evaluate("[__LSBH.G.state, document.getElementById('lsGameShop').classList.contains('show')]")
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400)
    r['paused'] = await pg.evaluate('__LSBH.G.state')
    await pg.click('#btnShopP'); await pg.wait_for_timeout(600)
    r['pause_open'] = await pg.evaluate("[__LSBH.G.state, document.getElementById('lsGameShop').classList.contains('show')]")
    await pg.screenshot(path=f'{SHOTS}/{PREFIX}_game_{tag}_pause.png', timeout=90000)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    r['pause_after'] = await pg.evaluate("[__LSBH.G.state, document.getElementById('pause').classList.contains('show'), document.getElementById('lsGameShop').classList.contains('show')]")
    await pg.click('#btnResume'); await pg.wait_for_timeout(400)
    # merchant -> 🛒 (and it survives redraws)
    await pg.evaluate('__LSBH.RPG.openShop()'); await pg.wait_for_timeout(400)
    await pg.click('#shopCard .tabs button[data-tab="items"]'); await pg.wait_for_timeout(300)
    r['merchant_btn_after_redraw'] = await pg.evaluate("!!document.querySelector('#shopCard #btnShopM')")
    await pg.click('#btnShopM'); await pg.wait_for_timeout(500)
    r['merchant_open'] = await pg.evaluate("[__LSBH.G.state, document.getElementById('lsGameShop').classList.contains('show'), document.getElementById('shopCard').classList.contains('show')]")
    await pg.screenshot(path=f'{SHOTS}/{PREFIX}_game_{tag}_merchant.png', timeout=90000)
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    r['merchant_after'] = await pg.evaluate("[__LSBH.G.state, document.getElementById('lsGameShop').classList.contains('show'), document.getElementById('shopCard').classList.contains('show')]")
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    r['merchant_closed'] = await pg.evaluate("[__LSBH.G.state, document.getElementById('shopCard').classList.contains('show')]")
    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(300)
    await pg.click('#btnMainMenu'); await pg.wait_for_timeout(1200)
    r['menu'] = await pg.evaluate('__LSBH.G.state')
    await pg.screenshot(path=f'{SHOTS}/{PREFIX}_game_{tag}_menu.png', timeout=90000)
    out[f'game_{tag}'] = r
    await pg.close()

async def main():
    os.makedirs(SHOTS, exist_ok=True)
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.0)
    errs, out = [], {}
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=ARGS, **PROXY)
            for w, h, tag in SIZES:
                if ONLY != 'game': await web(b, w, h, tag, out, errs)
                if ONLY != 'web': await gamecheck(b, w, h, tag, out, errs)
            await b.close()
    finally:
        srv.terminate()
    out['pageerrors'] = errs
    print(json.dumps(out, indent=1))
    sys.exit(1 if errs else 0)

asyncio.run(main())
