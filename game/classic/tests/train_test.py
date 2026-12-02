# Walks every training lesson via __LSBH helpers (teleports + real interactions) to Training Complete.
import asyncio, json, sys, subprocess, time, os
from playwright.async_api import async_playwright
GIRL = os.environ.get('GIRL') == '1'
async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', os.environ.get('PORT', '8767')], cwd=os.environ.get('ROOT', '/workspace/work/repo'), stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    errs = []; log = []
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
            pg = await b.new_page(viewport={'width': 270, 'height': 480})
            pg.set_default_timeout(int(os.environ.get('PW_TIMEOUT', 180000))); pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto('http://localhost:'+os.environ.get('PORT','8767')+'/game/classic/?q=low')
            await pg.wait_for_function('window.__LSBH && window.__LSBH.L', timeout=60000)
            if GIRL:
                await pg.evaluate("(()=>{const s=__LSBH.SAVE(); s.girlUnlocked=true; })()")
                await pg.click('#btnPlay'); await pg.wait_for_timeout(500)
                await pg.click('#charSel .hero[data-c=girl]')
            else:
                await pg.click('#btnPlay')
            await pg.wait_for_timeout(1500)
            n = 0
            while await pg.evaluate('__LSBH.G.state') in ('cut', 'title', 'select') and n < 300: await pg.evaluate('__LSBH.CUT.active && __LSBH.CUT.advance()'); await pg.wait_for_timeout(100); n += 1
            log.append(('intro shots advanced', n, await pg.evaluate('__LSBH.G.state')))
            await pg.wait_for_function("__LSBH.G.state==='levelcard'", timeout=60000); await pg.evaluate("document.querySelector('#btnGo').click()"); await pg.wait_for_timeout(300)
            H = "const X=__LSBH, P=X.P, L=X.L, V=(x,y,z)=>{P.pos.set(x,y,z); P.vel.set(0,0,0);};"
            async def ev(js): return await pg.evaluate("(()=>{" + H + js + "})()")
            async def wait_lesson(i, timeout=40):
                t0 = time.time()
                while time.time() - t0 < timeout:
                    st = await pg.evaluate('[__LSBH.TR.i, __LSBH.G.state]')
                    if st[1] == 'cut': await pg.evaluate('__LSBH.CUT.advance()')
                    if st[0] > i: return True
                    await pg.wait_for_timeout(150)
                return False
            steps = {
              'move': "V(2.2,0,-6.6);",
              'bow': "",
              'look': "X.cam.yaw += 1.2;",
              'examine': "V(7.2,0,-6.2); X.RPG.update(0.016, X.G.time); X.RPG.interact();",
              'explore': "V(-8.5,2.4,14.2); X.RPG.update(0.016, X.G.time); X.RPG.interact();",
              'chest': "V(-8,0,-12.6); X.RPG.update(0.016, X.G.time); X.RPG.interact();",
              'map': "V(-8,0,-35.5);",
              'hearts': "for (const h of L.hearts) if(!h.taken){ h.taken=true; h.obj.visible=false; P.hearts++; }",
              'cat': "const it=L.catItems[0]; V(it.obj.position.x, 0, it.obj.position.z);",
              'npc': "V(6,0,-42.6); X.RPG.update(0.016, X.G.time); X.RPG.interact();",
              'journal': "X.EXP.openJournal(); setTimeout(()=>X.EXP.closeJournal(), 300);",
              'puzzle': "V(-7,0,-50);",
              'checkpoint': "V(-4,0,-61);",
              'pause': "",
              'hotbar': "const iv=setInterval(()=>X.RPG.useSlot(0), 400); setTimeout(()=>clearInterval(iv), 8000);",
              'slot': "X.RPG.openCards();",
              'aoe': "const i=X.SAVE().hotbar.findIndex(c=>c==='shockwave'||c==='starBurst'); X.RPG.useSlot(i);",
              'mobs': "V(0,0,-100); setTimeout(()=>{for(const m of X.RPG.mobs) X.RPG.damageMob(m, 9999, P.pos);}, 600);",
              'trade': "V(-5,0,-110); X.RPG.update(0.016, X.G.time); X.RPG.openShop();",
              'buy': "",
              'equip': "",
              'portal': "V(0,0,-129);",
            }
            keys = await pg.evaluate('__LSBH.TR.list.map(s=>s.key)')
            for i, k in enumerate(keys):
                await pg.wait_for_timeout(200)
                if k == 'puzzle':
                    await ev(steps[k]); await pg.wait_for_timeout(1200); await ev("V(7,0,-51);"); await pg.wait_for_timeout(1200); await ev("V(-2.5,0,-52.2); X.RPG.update(0.016, X.G.time); X.RPG.interact();")
                elif k == 'pause':
                    await pg.keyboard.press('Escape'); await pg.wait_for_timeout(500); await pg.keyboard.press('Escape')
                elif k == 'slot':
                    await ev(steps[k]); await pg.wait_for_timeout(300)
                    card = 'starBurst' if GIRL else 'shockwave'
                    await pg.click(f'#cardsPanel [data-card={card}]'); await pg.click('#cardsPanel [data-slot="4"]'); await pg.click('#cardsPanel [data-a=close]')
                elif k == 'buy':
                    await pg.click('#shopCard [data-tab=items]'); await pg.click('#shopCard [data-a=potion]')
                elif k == 'equip':
                    await pg.click('#shopCard [data-tab=weapons]'); w = 'moonStaff' if GIRL else 'melodyBlade'
                    await pg.click(f'#shopCard [data-a="eq:{w}"]'); await pg.click('#shopCard [data-a=close]')
                elif k == 'trade':
                    await ev(steps[k]); await pg.wait_for_timeout(300); await pg.click('#shopCard [data-a=tall]')
                else:
                    await ev(steps[k])
                if k == 'portal':
                    await pg.wait_for_timeout(2500)
                    n = 0
                    while await pg.evaluate('__LSBH.G.state') == 'cut' and n < 40: await pg.evaluate('__LSBH.CUT.advance()'); await pg.wait_for_timeout(80); n += 1
                    await pg.wait_for_timeout(1500)
                    log.append(('portal', await pg.evaluate("[__LSBH.G.state, __LSBH.SAVE().training, __LSBH.SAVE().girlTrained, document.querySelector('#complete').classList.contains('show')]")))
                    break
                ok = await wait_lesson(i)
                log.append((k, ok))
                if not ok:
                    log.append(('stuck', await pg.evaluate('[__LSBH.TR.i, __LSBH.G.state, __LSBH.P.pos.toArray()]'))); break
            await pg.screenshot(path='/workspace/work/tests/train_end.png')
            await b.close()
    finally: srv.terminate()
    for l in log: print(l)
    print('errors', sorted(set(errs))[:10]); sys.exit(1 if errs else 0)
asyncio.run(main())
