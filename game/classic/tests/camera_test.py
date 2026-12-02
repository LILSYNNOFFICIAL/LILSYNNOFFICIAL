# Follow-camera test: walks the player along a level wall (camera pushed toward the wall) and through the meadow house
# (every floor, every direction), and asserts the camera is never inside collision geometry and the player is never
# hidden behind a collider for more than a brief moment. Also checks settings (sensitivity / invert Y) and zero page errors.
import os, asyncio, json, subprocess, time, sys
from playwright.async_api import async_playwright
ROOT = os.environ.get('ROOT', '/workspace/work/repo'); PORT = int(os.environ.get('PORT', 8769))
CHECK = r"""
window.__camCheck = async () => {
  const C = await import('/game/classic/camera.js?v=20261202q');
  const X = __LSBH, P = X.P, L = X.L, cp = X.camera.position;
  const solid = L.colliders.filter(c => !c.disabled && !c.rail && !c.noCam && !c.trigger);
  const inside = !Number.isFinite(cp.x + cp.y + cp.z) || solid.some(c => C.insideBox(cp, c, 0.12));
  const blocked = (hy) => { const t = new X.camera.position.constructor(P.pos.x, P.pos.y + hy, P.pos.z).sub(cp); const len = t.length(); if (len < 0.3) return false; t.normalize();
    return solid.some(c => { if (C.insideBox(new X.camera.position.constructor(P.pos.x, P.pos.y + hy, P.pos.z), c, 0)) return false; const h = C.rayBox(cp, t, len, c, 0); return h > 0.05 && h < len - 0.3; }); };
  return { inside, occluded: blocked(1.0) && blocked(1.55), dist: X.FC.dbg.dist, interior: X.FC.dbg.interior };
};
window.__free = (x, y, z) => { const L = __LSBH.L, r = 0.4; return !L.colliders.some(c => !c.disabled && x > c.min.x - r && x < c.max.x + r && z > c.min.z - r && z < c.max.z + r && y + 1.8 > c.min.y && y + 0.05 < c.max.y); };
window.__floorAt = (x, z, y) => { const L = __LSBH.L; return y < 0.05 || L.colliders.some(c => !c.disabled && x > c.min.x && x < c.max.x && z > c.min.z && z < c.max.z && Math.abs(c.max.y - y) < 0.05); };
"""
async def main():
    srv = subprocess.Popen(['python3', '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
    errs = []; fails = []; stats = {}
    try:
        async with async_playwright() as p:
            b = await p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
            pg = await b.new_page(viewport={'width': 480, 'height': 320})
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(f'http://localhost:{PORT}/game/classic/?q=low&dev=1')
            await pg.wait_for_function('window.__LSBH && window.__LSBH.L', timeout=60000)
            await pg.evaluate(CHECK)

            async def run(name, poses, steps=40, dt=1/60):
                # poses: [x,y,z,yaw]. Headless WebGL renders only a few frames a second, so the camera is stepped directly
                # (FC.update at a fixed dt, like 60 fps) and checked every 4th step while it settles behind the player.
                r = await pg.evaluate("""(async (a)=>{ const [poses, steps, dt]=a; const X=__LSBH; let n=0, ins=0, occ=0, run=0, max=0, bad=[], pulled=0;
                  for (const [x,y,z,yaw] of poses) { X.P.pos.set(x,y,z); X.P.vel.set(0,0,0); X.cam.yaw=yaw; X.cam.manualT=performance.now()/1000;
                    for (let i=0;i<steps;i++) { X.FC.update(dt,0); if (i%4) continue; const c=await __camCheck(); n++; if (X.FC.dbg.hit < X.cam.dist) pulled++;
                      if (c.inside) { ins++; if (bad.length<6) bad.push([x,y,z,yaw,c.dist]); }
                      if (c.occluded && i>8) { occ++; run++; max=Math.max(max,run); } else run=0; } run=0; }
                  return {n, ins, occ, max, bad, pulled}; })""", [poses, steps, dt])
                stats[name] = {'samples': r['n'], 'inside': r['ins'], 'occluded': r['occ'], 'longestOccludedRun': r['max'], 'collisionPulledIn': r['pulled']}
                if r['pulled'] == 0: fails.append(f'{name}: camera never collided (test not exercising walls)')
                for b in r['bad']: fails.append(f'{name}: camera inside geometry at {b}')
                if r['occ'] > max(2, r['n'] * 0.05) or r['max'] > 3: fails.append(f'{name}: player occluded {r["occ"]}/{r["n"]} samples (longest run {r["max"]} x 4 frames)')

            # --- 1. wall walk: level 2, a long corridor wall, camera yaw pointing into the wall ---
            await pg.evaluate('__LSBH.startLevel(2)'); await pg.wait_for_timeout(2500)
            await pg.evaluate("(()=>{const G=__LSBH.G; if (G.state!=='play') { const b=document.getElementById('btnGo'); if (b) b.click(); }})()"); await pg.wait_for_timeout(400)
            await pg.evaluate(CHECK)
            wall = await pg.evaluate("""(()=>{const L=__LSBH.L; const w=L.colliders.filter(c=>!c.rail&&!c.disabled&&c.max.y-c.min.y>=2.5&&c.min.y<0.2&&(c.max.z-c.min.z)>=8&&(c.max.x-c.min.x)<2.5).sort((a,b)=>(b.max.z-b.min.z)-(a.max.z-a.min.z))[0];
              return w?{x0:w.min.x,x1:w.max.x,z0:w.min.z,z1:w.max.z}:null;})()""")
            if not wall: fails.append('no long wall found in level 2')
            else:
                side = -1 if wall['x0'] > 0 else 1  # walk on the corridor side of the wall
                px = (wall['x0'] - 0.5) if side < 0 else (wall['x1'] + 0.5)
                yaw = 1.5708 if side < 0 else -1.5708  # camera offset points into the wall
                poses = []
                for i in range(24):
                    z = wall['z0'] + 0.6 + (wall['z1'] - wall['z0'] - 1.2) * i / 23
                    if await pg.evaluate(f'__free({px},0,{z})'): poses.append((px, 0, z, yaw + (0.6 if i % 3 == 1 else -0.6 if i % 3 == 2 else 0)))
                await run('wall', poses)
                await run('wall-30fps', poses, dt=1/30, steps=20)
                await run('wall-144fps', poses, dt=1/144, steps=96)

            # --- 2. inside the meadow house (training): every floor, several directions ---
            await pg.evaluate("(()=>{const s=__LSBH.SAVE(); s.training=s.training||{}; })()")
            await pg.evaluate('__LSBH.loadLevel ? __LSBH.loadLevel(0) : __LSBH.startLevel(0)'); await pg.wait_for_timeout(2500)
            n = 0
            while await pg.evaluate('__LSBH.G.state') == 'cut' and n < 80: await pg.evaluate('__LSBH.CUT.advance()'); await pg.wait_for_timeout(50); n += 1
            await pg.evaluate("(()=>{const G=__LSBH.G; if (G.state!=='play') { const b=document.getElementById('btnGo'); if (b) b.click(); }})()"); await pg.wait_for_timeout(400)
            await pg.evaluate(CHECK)
            spots = await pg.evaluate("""(()=>{const H=__LSBH.L.house; if(!H) return []; const out=[]; let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
              for (const y of [0, 2.4, 5.4, 8.4]) { let k=0; for (let t=0;t<600&&k<9;t++){ const x=H.min.x+1+rnd()*(H.max.x-H.min.x-2), z=Math.max(H.min.z,0.5)+0.5+rnd()*(H.max.z-Math.max(H.min.z,0.5)-1.5);
                if (__floorAt(x,z,y) && __free(x,y,z)) { out.push([x,y,z]); k++; } } } return out; })()""")
            if len(spots) < 12: fails.append(f'house: only {len(spots)} standing spots found')
            poses = [(x, y, z, yaw) for (x, y, z) in spots for yaw in (0, 1.57, 3.14, -1.57)]
            await run('house', poses)
            stats['houseInteriorK'] = await pg.evaluate('__LSBH.FC.dbg.interior')

            # --- 3. settings: sensitivity cycles, invert Y flips the drag direction, saved outside the game save ---
            r = await pg.evaluate("""(()=>{const X=__LSBH; const p0=X.cam.pitch; X.FC.prefs.invertY=false; X.FC.orbit(0,0.1); const up=X.cam.pitch-p0; X.FC.prefs.invertY=true; X.FC.orbit(0,0.1); const dn=X.cam.pitch-(p0+up); X.FC.prefs.invertY=false; X.FC.savePrefs();
              return {up, dn, sens: !!document.getElementById('btnCamSens'), inv: !!document.getElementById('btnCamInv'), stored: localStorage.getItem('lsbh_cam')};})()""")
            stats['settings'] = r
            if not (r['up'] > 0 and r['dn'] < 0 and r['sens'] and r['inv'] and r['stored']): fails.append(f'settings: {r}')
            await b.close()
    finally: srv.terminate()
    print(json.dumps(stats, indent=1)); print('errors:', errs[:5]); print('\n'.join(fails[:20]))
    ok = not errs and not fails; print('PASS' if ok else 'FAIL'); sys.exit(0 if ok else 1)
asyncio.run(main())
