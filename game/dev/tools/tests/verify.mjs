// ROAD TO HER verification harness (Hark, 2026-12-05). usage: ROOT=<repo root> node verify.mjs <label> [shots|sims|all]
// Phone-shaped viewport 800x360, LOW preset, headless Chromium + SwiftShader (NOT owner hardware: direction only).
import { chromium } from 'playwright'; import http from 'http'; import fs from 'fs'; import path from 'path';
const ROOT = path.resolve(process.env.ROOT); const LABEL = process.argv[2] || 'run'; const MODE = process.argv[3] || 'all';
const PORT = +(process.env.PORT || 8097); const PRESET = process.env.PRESET || 'LOW'; const VW = +(process.env.VW || 800), VH = +(process.env.VH || 360);
const OUT = process.env.OUT || `shots/${LABEL}`; fs.mkdirSync(OUT, { recursive: true });
const types = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }).listen(PORT);
const HASH = '46da4234ee1b89af742b2654137ade8237addc2b1a9a97f373f3a409ceab200c';
const mkSave = (lessonId, extra = {}) => Object.assign({ v: 1, area: 'meadow', lesson: 0, lessonId, lessonV: 3, trainingDone: false, cheated: false, hearts: 5, maxHearts: 5, mana: 0, maxMana: 100, syn: 0, brokenBank: 0, brokenTotal: 0, collected: {}, xp: 0, level: 1, potions: 0, weapons: { mic: 1 }, weapon: 'mic', hoodie: 1, cards: ['strike', 'shockwave', 'potion'], hotbar: ['strike', 'shockwave', 'potion', null, null, null, null, null], flags: { prologue: true }, memories: [], chestsOpened: {}, pos: null, checkpoint: null, realm1: { cleared: false, level: 1, intro: 1, level2Intro: false, level2Cleared: false } }, extra);
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function boot(lessonId, saveOverride = null) {
  const ctx = await b.newContext({ viewport: { width: VW, height: VH } }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('pageerror: ' + e.message)); pg.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 240)); });
  await pg.route(/supabase\.co|vendor\/supabase|jsdelivr|unpkg|googleapis|drive\.google/, r => r.abort());
  if (process.env.XSETTINGS) await pg.addInitScript(x => { window.__vxSettings = x; }, JSON.parse(process.env.XSETTINGS));   // pass 2: e.g. '{"gfxSafe":1}' = start as a device that already lost its context once
  await pg.addInitScript(([hash, preset, save]) => { if (!sessionStorage.getItem('_init')) { sessionStorage.setItem('_init', '1'); localStorage.setItem('rth_access', hash); localStorage.setItem('rth3_settings_v1', JSON.stringify(Object.assign({ quality: preset }, window.__vxSettings || {}))); localStorage.setItem('rth3_save_v1', JSON.stringify(save)); sessionStorage.setItem('rth_autostart', 'continue'); } }, [HASH, PRESET, mkSave(lessonId === 'PROLOGUE' ? 'move' : lessonId, lessonId === 'portal' ? { flags: { prologue: true, bowGiven: 1 } } : lessonId === 'PROLOGUE' ? { flags: {} } : (saveOverride || {}))]);
  await pg.addInitScript(() => { const iv = setInterval(() => { const E = window.BABYLON && window.BABYLON.Effect; if (!E || E.__hooked) return; E.__hooked = 1; clearInterval(iv); const orig = E.prototype._processCompilationErrors; window.__fxErr = []; E.prototype._processCompilationErrors = function (...a) { try { const d = this.defines || ''; window.__fxErr.push({ name: String(this.name && (this.name.vertex || this.name.vertexElement || this.name)).slice(0, 40), lights: (d.match(/#define LIGHT\d+/g) || []).length, flags: (d.match(/#define (MORPHTARGETS|NUM_BONE_INFLUENCERS \d|BONETEXTURE|SHADOW\d+|INSTANCES|THIN_INSTANCES|REFLECTION|CLIPPLANE\d*|USE_LOCAL_REFLECTIONMAP_CUBIC|NUM_MORPH_INFLUENCERS \d+|SS_REFRACTION|DETAIL|BUMP|PREPASS)/g) || []).join(',') }); } catch (e) {} return orig.apply(this, a); }; }, 5); });
  await pg.goto(`http://localhost:${PORT}/game/dev/index.html`, { timeout: 180000 });
  try { await pg.waitForSelector('[data-offline]', { timeout: 60000 }); await pg.click('[data-offline]'); } catch (e) { errs.push('no offline button'); }
  await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.world && window.RTH.player, null, { timeout: 180000 });
  await pg.waitForTimeout(4000);
  // manual 60 Hz stepping from here on (deterministic): stop Babylon's loop, expose a step helper
  await pg.evaluate(async () => {
    const I = (await import('/game/dev/js/input.js')).Input; window.__I = I; const G = window.RTH_G; const g = window.RTH;
    G.engine.stopRenderLoop(); G.lockScale = true;
    window.__step = (n, render = false) => { for (let i = 0; i < n; i++) { I.update(1 / 60); g.update(1 / 60); G.time = (G.time || 0) + 1 / 60; } if (render) G.scene.render(); };
    window.__clearUI = () => { try { document.querySelectorAll('#authGate').forEach(e => e.remove()); } catch (e) {} let k = 0; while (k++ < 40 && (g.cut || (window.__dlg && window.__dlg()))) { if (g.cut) g.cut.skip ? g.cut.skip() : null; window.__step(2); } };
  });
  return { ctx, pg, errs };
}
const stats = pg => pg.evaluate(async () => { const G = window.RTH_G, sc = G.scene; const si = new BABYLON.SceneInstrumentation(sc); const dc = [];
  for (let i = 0; i < 6; i++) { sc.render(); dc.push(si.drawCallsCounter.current); } si.dispose();
  const act = sc.getActiveMeshes(); let verts = 0; for (const m of sc.meshes) { if (m.isEnabled() && (m.isVisible || m.sourceMesh)) { const src = m.sourceMesh || m; verts += src.getTotalVertices ? src.getTotalVertices() : 0; } }
  return { meshes: sc.meshes.length, active: act.length, verts, draw: Math.round(dc.reduce((a, b) => a + b, 0) / dc.length), materials: sc.materials.length, textures: sc.textures.length, ps: window.RTH_perfStats(), preset: G.preset, rw: G.engine.getRenderWidth(), rh: G.engine.getRenderHeight() }; });
const res = { label: LABEL };
if (MODE === 'shots' || MODE === 'all') {
  const { ctx, pg, errs } = await boot('climb');
  await pg.evaluate(() => window.__clearUI());
  // poses: [name, x, z, cameraYaw, pitch, zoom]
  const POSES = [['house', 0, -6, Math.PI, 0.2, 9], ['garden_west', -4, -4, -2.2, 0.18, 8], ['well_hedge', -15, 17, -0.75, 0.2, 7], ['forest_north', 2, 20, 0, 0.12, 6], ['giant_tree', -24, 4, -0.9, 0.05, 9],
    ['waterfall', -36, 40, -Math.PI / 2, 0.08, 6], ['door_tree', -40, 20, Math.PI, 0.1, 6], ['portal', 0, 88, 0, 0.18, 8], ['hills_east', 30, 30, Math.PI / 2, 0.06, 5], ['vine_wall', 19.5, 18.5, 0, 0.18, 6], ['pool', 13, -18, 2.4, 0.35, 7], ['treeline_south', 0, 60, Math.PI, 0.05, 5]];
  res.poses = {};
  for (const [n, x, z, yaw, pitch, zoom] of POSES) {
    const st = await pg.evaluate(([x, z, yaw, pitch, zoom]) => { const g = window.RTH; g.player.teleport(new BABYLON.Vector3(x, 0, z), yaw); g.cam.yaw = yaw; g.cam.pitch = pitch; g.cam.zoom = zoom; g.cam.dist = zoom; g.cam.curDist = zoom; window.__step(45); g.cam.yaw = yaw; g.cam.pitch = pitch; window.__step(1, true); window.RTH_G.scene.render(); return window.RTH_perfStats(); }, [x, z, yaw, pitch, zoom]);
    await pg.screenshot({ path: `${OUT}/${n}.png` }); res.poses[n] = st;
  }
  res.stats = await stats(pg); res.shotErrors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 12);
  await ctx.close();
}
if (MODE === 'sims' || MODE === 'all') {
  res.sims = {};
  const run = async (lessonId, fn) => { const { ctx, pg, errs } = await boot(lessonId); await pg.evaluate(() => window.__clearUI()); let r; try { r = await pg.evaluate(fn); } catch (e) { r = { error: String(e).slice(0, 300) }; } await pg.screenshot({ path: `${OUT}/sim_${lessonId}.png` }); r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 6); r.lessonNow = await pg.evaluate(() => window.RTH.s.lessonId); res.sims[lessonId] = r; await ctx.close(); };
  // climb: stand south of the vine face, camera yaw 0 (forward = +z), hold W
  await run('climb', () => { const g = window.RTH, I = window.__I, V = BABYLON.Vector3; const f = g.world.climbFaces[0]; g.player.teleport(new V((f.x0 + f.x1) / 2, 0, f.z - 2.5), 0); g.cam.yaw = 0;
    const y0 = g.player.pos.y; I.down.add('KeyW'); let maxY = y0, climbed = false; for (let i = 0; i < 600; i++) { g.cam.yaw = 0; window.__step(1); maxY = Math.max(maxY, g.player.pos.y); if (g.player.climbing) climbed = true; if ((g.player.climbCount || 0) > 0) break; } I.down.delete('KeyW'); window.__step(30, true);
    return { top: f.top, startY: +y0.toFixed(2), maxY: +maxY.toFixed(2), climbing: climbed, climbCount: g.player.climbCount || 0, end: [g.player.pos.x, g.player.pos.y, g.player.pos.z].map(v => +v.toFixed(2)) }; });
  // crawl: west of the culvert, yaw +x (pi/2); first without crouch, then with C
  await run('crawl', () => { const g = window.RTH, I = window.__I, V = BABYLON.Vector3; const c = g.world.crawlZones[0]; const z = (c.z0 + c.z1) / 2;
    const go = (crouch) => { g.player.teleport(new V(c.x0 - 1.5, 0, z), Math.PI / 2); g.cam.yaw = Math.PI / 2; I.down.add('KeyD'); I.down.add('KeyW'); I.down.delete('KeyD'); if (crouch) I.down.add('KeyC'); let maxX = -1e9; for (let i = 0; i < 360; i++) { g.cam.yaw = Math.PI / 2; window.__step(1); maxX = Math.max(maxX, g.player.pos.x); } I.down.delete('KeyW'); I.down.delete('KeyC'); window.__step(10); return +maxX.toFixed(2); };
    const a = go(false), b = go(true); window.__step(1, true); return { x0: c.x0, x1: c.x1, noCrouchMaxX: a, crouchMaxX: b, passedWithCrouch: b > c.x1, blockedWithout: a < c.x1 }; });
  // puzzle: place the stones on the plates directly (push physics is not what this branch changes), then pull the lever
  await run('puzzle', () => { const g = window.RTH, W = g.world, V = BABYLON.Vector3; const pz = W.puzzle; if (!pz) return { error: 'no puzzle' };
    pz.stones.forEach((st, i) => { st.m.position.x = pz.plates[i].p.x; st.m.position.z = pz.plates[i].p.z; }); window.__step(10); const ready = pz.ready();
    const L = W.lever || (pz.lever && pz.lever.pos); const lp = (window.__lever = (W.leverPos || null)); g.player.teleport(new V(-13, 0, 13.8), 0); g.cam.yaw = 0; window.__step(20);
    window.__I._inject = window.__I._inject || {}; window.__I._inject.interact = true; window.__step(90, true); return { ready, solved: !!pz.solved, plates: pz.plates.map(p => p.on) }; });
  // swim: drop into the pool, dive 10 s, fetch the pearl, rise, climb out
  await run('swim', () => { const g = window.RTH, W = g.world, I = window.__I, V = BABYLON.Vector3; const sz = W.swimZones[0]; const cx = (sz.x0 + sz.x1) / 2, cz = (sz.z0 + sz.z1) / 2;
    g.player.teleport(new V(cx, 0, cz)); g.player.pos.y = sz.surface - 1; window.__step(120); const floatY = g.player.pos.y;
    I.down.add('KeyC'); window.__step(600); const air10 = g.player.air, floorY = g.player.pos.y; I.down.delete('KeyC');
    const pp = W.moonPearl.getAbsolutePosition(); g.player.pos.x = pp.x; g.player.pos.z = pp.z; I.down.add('KeyC'); window.__step(60); I.down.delete('KeyC'); const pearl = !!g.s.flags.moonPearl;
    I.down.add('Space'); window.__step(120); I.down.delete('Space'); g.cam.yaw = 0; g.player.pos.z = sz.z1 - 0.5; window.__step(60); window.__I._inject.jump = true; window.__step(90, true);
    return { surface: sz.surface, floor: sz.floor, floatY: +floatY.toFixed(2), floorY: +floorY.toFixed(2), air10: +(air10 || 0).toFixed(2), pearl, swimmingAfter: g.player.swimming, endY: +g.player.pos.y.toFixed(2), hearts: g.s.hearts }; });
}

if (MODE === 'rooms') {
  const { ctx, pg, errs } = await boot('secret'); await pg.evaluate(() => window.__clearUI());
  const order = ['cellar', 'hearth', 'library', 'pantry', 'vault', 'wardrobe', 'song', 'attic', 'rooftop'];
  // walking routes in local house coords (through each doorway), ending at the room centre
  const ROUTES = { song: [[-13.7, -3.4], [-13.7, -2.3], [-12.9, -1.25]], cellar: [[9.05, -3.6], [9.05, 1.8], [6.4, 0.4]], hearth: [[-9.3, -3.6], [-11.2, -3.6], [-12.9, -2.7]], library: [[1.2, -10.0], [1.2, -11.4], [2.1, -12.85]], pantry: [[-2.6, -10.0], [-2.6, -11.4], [-2.0, -12.85]],
    vault: [[8.9, -5.6], [8.9, -7.0], [8.96, -8.2]], wardrobe: [[-9.5, -5.0], [-11.2, -5.0], [-12.9, -4.3]], attic: null, rooftop: null };
  res.rooms = {};
  for (const n of order.filter(x => !process.env.ONLY || process.env.ONLY.split(',').includes(x))) {
    const r = await pg.evaluate(([n, route]) => { const g = window.RTH, W = g.world, I = window.__I, V = BABYLON.Vector3; const api = W.rooms; if (!api) return { error: 'no rooms api' };
      const d = api.doors[n], room = api.rooms[n]; const hx = W.house.position.x, hz = W.house.position.z; const lesson0 = g.s.lessonId;
      const place = (x, y, z) => { const p = g.player; p.pos.set(x, y, z); p.vel.setAll(0); p.vy = 0; p.onGround = true; };
      for (let q = 0; q < 4; q++) { I._inject.jump = true; window.__step(20); } // close any open dialog (it eats the next press)
      place(hx + d.at[0], d.y, hz + d.at[2]); window.__step(15); const atY = g.player.pos.y;
      I._inject.interact = true; window.__step(Math.ceil(d.dur * 60) + 40); const opened = !!d.open;
      const [x0, x1, y0, y1, z0, z1] = room.aabb; const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      // walk the route from the trigger (8 s max)
      let inside = false, best = 1e9, wp = 0; const pts = route || [[cx, cz]];
      if (route !== null) { place(hx + d.at[0], d.y, hz + d.at[2]); window.__step(5); I.down.add('KeyW');
        for (let i = 0; i < 480 && wp < pts.length; i++) { const p = g.player.pos; const [tx, tz] = pts[wp]; const dx = hx + tx - p.x, dz = hz + tz - p.z; if (Math.hypot(dx, dz) < 0.45) { wp++; continue; } g.cam.yaw = Math.atan2(dx, dz); window.__step(1);
          const lx = p.x - hx, lz = p.z - hz; if (lx > x0 && lx < x1 && lz > z0 && lz < z1 && p.y > y0 - 0.6 && p.y < y1) inside = true; best = Math.min(best, Math.hypot(hx + cx - p.x, hz + cz - p.z)); }
        I.down.delete('KeyW'); }
      const walkEnd = [g.player.pos.x - hx, g.player.pos.y, g.player.pos.z - hz].map(v => +v.toFixed(2));
      place(hx + cx, y0 + 0.3, hz + cz); window.__step(60); const standY = g.player.pos.y;
      let chest = null; if (room.chest) { const c = room.chest; place(c.pos.x, c.y + 0.05, c.pos.z + 0.6); window.__step(10); I._inject.interact = true; window.__step(30); chest = !!g.s.chestsOpened['room_' + n]; }
      place(hx + cx, y0 + 0.3, hz + cz); window.__step(10); g.cam.zoom = g.cam.dist = g.cam.curDist = 2.6; g.cam.pitch = 0.25; window.__step(30, true);
      const cp = g.cam.cam ? g.cam.cam.position : g.cam._pos; const cl = [cp.x - hx, cp.y, cp.z - hz]; const camIn = cl[0] > x0 - 0.05 && cl[0] < x1 + 0.05 && cl[1] > y0 && cl[1] < y1 + 0.3 && cl[2] > z0 - 0.05 && cl[2] < z1 + 0.05;
      const roomOn = room.root.isEnabled(); const inBox = g.world.root.getScene().meshes.filter(m => m.isEnabled() && m.isVisible && m.getTotalVertices && m.getTotalVertices()).filter(m => { m.computeWorldMatrix(true); const bb = m.getBoundingInfo().boundingBox; const P = new V(hx + cx, y0 + 1.6, hz + cz); return P.x > bb.minimumWorld.x && P.x < bb.maximumWorld.x && P.y > bb.minimumWorld.y && P.y < bb.maximumWorld.y && P.z > bb.minimumWorld.z && P.z < bb.maximumWorld.z; }).map(m => m.name + (m.name === 't' || m.name === 'geometry_0' ? '@' + [m.position.x - hx, m.position.z - hz, m.scaling.x, (m.sourceMesh || m).name, m.parent && m.parent.name].map(v => typeof v === 'number' ? v.toFixed(1) : v).join(',') : '') + (m.hasThinInstances ? '[thin ' + m.thinInstanceCount + ']' : '') + (m.instances && m.instances.length ? '[inst]' : '')).slice(0, 30); const hits = (() => { const t = g.cam.target, dir = cp.subtract(t); const L = dir.length(); const ray = new BABYLON.Ray(t, dir.normalize(), L + 1); return W.camMeshes.filter(m => m.isEnabled()).map(m => [m.name, ray.intersectsMesh(m, false)]).filter(x => x[1].hit).map(x => [x[0], +x[1].distance.toFixed(2)]).slice(0, 6); })();
      return { inBox, roomOn, hits, tgt: [g.cam.target.x - hx, g.cam.target.y, g.cam.target.z - hz].map(v => +v.toFixed(2)), cam: cl.map(v => +v.toFixed(2)), camIn, camDist: +(g.cam.curDist || 0).toFixed(2), opened, flag: !!g.s.flags['door_' + n], trigY: +atY.toFixed(2), aabb: room.aabb, walkInside: route === null ? 'not tested' : inside, waypointsReached: wp + '/' + pts.length, walkEnd, standY: +standY.toFixed(2), floorOk: standY > y0 - 0.5 && standY < y0 + 1.2, chest, frame: !!room.frame, lessonBefore: lesson0, lessonNow: g.s.lessonId }; }, [n, ROUTES[n]]);
    r.newErrors = errs.length - (res._e || 0); res._e = errs.length; if (r.newErrors) r.firstErr = errs[errs.length - r.newErrors].slice(0, 120) + ' | ' + (errs.find(e => /exceeds|Error:/.test(e)) || '').slice(0, 160);
    await pg.screenshot({ path: `${OUT}/room_${n}.png` }); res.rooms[n] = r;
    if (process.env.ONLY) { r.b = await pg.evaluate(() => { const g = window.RTH; g.cam.yaw += Math.PI; window.__step(30, true); const cp = g.cam.cam.position, hx = g.world.house.position.x, hz = g.world.house.position.z; return [cp.x - hx, cp.y, cp.z - hz].map(v => +v.toFixed(2)); }); await pg.screenshot({ path: `${OUT}/room_${n}_b.png` }); }
  }
  res.stats = await stats(pg); res.roomErrors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 12); await ctx.close();
}
if (MODE === 'lightdiag') {
  const { ctx, pg, errs } = await boot('chest'); await pg.evaluate(() => window.__clearUI());
  res.diag = [];
  for (const n of ['none', 'cellar', 'hearth', 'library', 'pantry', 'vault', 'wardrobe', 'song', 'attic', 'rooftop']) {
    const e0 = errs.length;
    const r = await pg.evaluate((n) => { const g = window.RTH, W = g.world, api = W.rooms; const hx = W.house.position.x, hz = W.house.position.z; let pos;
      if (n === 'none') pos = [hx - 6, 0.37, hz - 2]; else { api.open(n, true); const [x0, x1, y0, y1, z0, z1] = api.rooms[n].aabb; pos = [hx + (x0 + x1) / 2, y0 + 0.05, hz + (z0 + z1) / 2]; }
      const p = g.player; p.pos.set(...pos); p.vy = 0; window.__step(30, true); window.RTH_G.scene.render();
      const sk = window.RTH_G.scene.meshes.filter(m => m.skeleton && m.isEnabled() && m.isVisible).map(m => ({ m: m.name, mat: m.material && m.material.name, max: m.material && m.material.maxSimultaneousLights, lights: (m.lightSources || []).map(l => l.name) }));
      const top = sk.sort((a, b) => b.lights.length - a.lights.length).slice(0, 3); const enabledLights = window.RTH_G.scene.lights.filter(l => l.isEnabled()).map(l => l.name);
      return { n, top, enabledLights }; }, n);
    r.newErrors = errs.slice(e0).filter(e => /uniform|compile/i.test(e)).length; res.diag.push(r);
  }
  await ctx.close();
}
if (MODE === 'activediag') {
  const { ctx, pg, errs } = await boot('climb'); await pg.evaluate(() => window.__clearUI());
  res.active = await pg.evaluate(() => { const g = window.RTH; g.player.teleport(new BABYLON.Vector3(0, 0, 60), Math.PI); g.cam.yaw = Math.PI; g.cam.pitch = 0.05; window.__step(45, true); const sc = window.RTH_G.scene; sc.render();
    const act = sc.getActiveMeshes(); const by = {}; for (let i = 0; i < act.length; i++) { const m = act.data[i]; let p = m, root = ''; while (p.parent) { p = p.parent; if (/^(rooms|roomShell|house|property|training)/.test(p.name)) { root = p.name; break; } } const k = (root ? root + '/' : '') + m.name.replace(/[\d_.]+$/, ''); by[k] = (by[k] || 0) + 1; }
    return Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 40); });
  await ctx.close();
}
if (MODE === 'portal' || MODE === 'portalskip') {
  const { ctx, pg, errs } = await boot('portal'); await pg.evaluate(() => window.__clearUI());
  res.start = await pg.evaluate(() => { const g = window.RTH, st = g.story, V = BABYLON.Vector3; g.player.teleport(new V(2, 0, 96)); if (st.girl) st.girl.place(new V(0, 0, 97)); for (let k = 0; k < 600 && !g.cut; k++) window.__step(1); return { cut: !!g.cut, lesson: g.s.lessonId }; });
  res.beats = [];
  for (let i = 0; i < 40; i++) {
    const r = await pg.evaluate((skip) => { const g = window.RTH; const c = g.cut; if (!c) return { done: true }; if (skip) { c.skip(); window.__step(5, true); return { skipped: true }; }
      const i0 = c.i, st = c.cur || {}; const dur = st.dur || Math.max(2.6, ((st.line || ['', ''])[1] || '').length * 0.06); window.__step(Math.round(dur * 0.6 * 60), true); return { i: i0, line: (st.line || []).join(': ') }; }, MODE === 'portalskip');
    if (r.done) break; if (r.line != null) await pg.screenshot({ path: `${OUT}/portal_${String(r.i).padStart(2, '0')}.png` }); res.beats.push(r);
    await pg.evaluate(() => { const g = window.RTH; const c = g.cut; if (!c) return; const i0 = c.i; for (let k = 0; k < 900 && g.cut && g.cut.i === i0; k++) { window.__step(1); if (g.cut && g.cut.cur && g.cut.cur.line && g.cut.t > 3) window.__I._inject.jump = true; } });
  }
  res.after = await pg.evaluate(() => { const g = window.RTH, st = g.story; return { cutActive: !!g.cut, portalBlack: !!g.s.flags.portalBlack, bowDuck: !!g.s.flags.bowDuck, bowKept: !!g.s.flags.bowKept, girlEnabled: st.girl.a.pivot.isEnabled(), duck: st.duck ? (st.duck.isDisposed() ? 'disposed' : 'alive') : 'null', bowEnabled: st.yBow.isEnabled(), smEnabled: st.sm.a.pivot.isEnabled(), fxErr: (window.__fxErr || []).slice(0, 8), bad: (() => { const out = []; const seen = new Set(); for (const m of window.RTH_G.scene.meshes) for (const sm of (m.subMeshes || [])) { const fx = sm.effect; if (fx && fx.getCompilationError && fx.getCompilationError()) { const k = m.name + '|' + (m.material && m.material.name); if (seen.has(k)) continue; seen.add(k); out.push(k + '|L' + (m.lightSources || []).length + '|max' + (m.material && m.material.maxSimultaneousLights) + '|' + (m.material && m.material.getClassName()) + '|skin' + !!m.skeleton + '|morph' + !!m.morphTargetManager); } } return out.slice(0, 12); })(), tripRock: !!g.world.tripRock, portalState: g.world.portalState || null, interact: g.interactables.map(i => i.id).filter(x => /Cello|enterPortal/.test(x)), frozen: g.player.frozen }; });
  res.portalErrors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).filter(e => !/^\[rth diag\]/.test(e)).map(e => e.slice(0, 140)).slice(0, 6); await ctx.close();
}
if (MODE === 'duckdbg') {
  const { ctx, pg, errs } = await boot('portal'); await pg.evaluate(() => window.__clearUI());
  res.dbg = await pg.evaluate(() => { const g = window.RTH, st = g.story, V = BABYLON.Vector3; let done = false; g.player.teleport(new V(2, 0, 94)); st.portalScene().then(() => done = true); const log = []; let last = -1;
    for (let k = 0; k < 4000 && !done; k++) { window.__step(1); const c = g.cut; if (c && c.i !== last) { last = c.i; log.push([c.i, st.duck ? (st.duck.isDisposed() ? 'D' : 'A') : 'N', st.yBow.isEnabled(), st.yBow.parent ? st.yBow.parent.name : '-']); } if (c && c.t > 0.5 && c.cur && c.cur.line && !c.cur.dur) { window.__I._inject.jump = true; } }
    return { log, done, err: window.RTH_diag ? window.RTH_diag.slice(-4).map(d => d.kind + ':' + String(d.msg).slice(0, 100)) : null }; });
  await ctx.close();
}
if (MODE === 'prologue') {
  const { ctx, pg, errs } = await boot('PROLOGUE');
  res.beats = [];
  for (let i = 0; i < 40; i++) {
    const r = await pg.evaluate(() => { const g = window.RTH; const c = g.cut; if (!c) return { done: true }; const i0 = c.i, st = c.cur || {}; const dur = st.dur || Math.max(2.6, ((st.line || ['', ''])[1] || '').length * 0.06); window.__step(Math.round(dur * 0.6 * 60), true); return { i: i0, line: (st.line || []).join(': ') }; });
    if (r.done) break; await pg.screenshot({ path: `${OUT}/pro_${String(r.i).padStart(2, '0')}.png` }); res.beats.push(r);
    await pg.evaluate(() => { const g = window.RTH; const c = g.cut; if (!c) return; const i0 = c.i; for (let k = 0; k < 900 && g.cut && g.cut.i === i0; k++) { window.__step(1); if (g.cut && g.cut.cur && g.cut.cur.line && g.cut.t > 3) window.__I._inject.jump = true; } });
  }
  res.after = await pg.evaluate(() => ({ prologue: !!window.RTH.s.flags.prologue, lesson: window.RTH.s.lessonId }));
  res.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|^\[rth diag\]/i.test(e)).map(e => e.slice(0, 140)).slice(0, 6); await ctx.close();
}
if (MODE === 'hermode') {
  const { ctx, pg, errs } = await boot('climb'); await pg.evaluate(() => window.__clearUI());
  res.before = await pg.evaluate(() => ({ keys: Object.keys(localStorage), msg: window.RTH.enterCode('yellow dress') }));
  await pg.waitForTimeout(2500);
  try { await pg.waitForSelector('[data-offline]', { timeout: 90000 }); await pg.click('[data-offline]'); } catch (e) { res.noOffline = 1; }
  try { await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.player && window.RTH.world, null, { timeout: 180000 }); } catch (e) { res.reloadErr = String(e).slice(0, 200); }
  await pg.waitForTimeout(5000);
  res.after = await pg.evaluate(async () => { const S = (await import('/game/dev/js/save.js')).Store; const g = window.RTH; const a = g.player && g.player.a; const st = g.story;
    return { rosie: !!S.rosie, codes: S.codes.unlocked, playerActor: a && a.name, companion: st && st.girl && st.girl.a && st.girl.a.name, state: g.state, lesson: g.s && g.s.lessonId, trainingDone: g.s && g.s.trainingDone, cheated: g.s && g.s.cheated, skipTraining: !!(g.s && g.s.flags.skipTraining), cards: g.s && g.s.cards, ui: [...document.querySelectorAll('button,[data-act]')].filter(b => b.offsetParent).map(b => (b.dataset.act || '') + ':' + b.textContent.trim().slice(0, 20)).slice(0, 12), keys: Object.keys(localStorage), herSave: !!localStorage.getItem('rth3_save_rosie_v1') }; });
  await pg.screenshot({ path: `${OUT}/hermode.png` });
  res.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|^\[rth diag\]/i.test(e)).map(e => e.slice(0, 140)).slice(0, 6); await ctx.close();
}

if (MODE === 'treeshadow') {
  const { ctx, pg, errs } = await boot('climb'); await pg.evaluate(() => window.__clearUI());
  const info = await pg.evaluate(async () => { const G = window.RTH_G; const sg = G.shadow; const rl = sg ? sg.getShadowMap().renderList : [];
    const trees = rl.filter(m => /^tree|^pine|tree_/.test(m.name)); return { preset: G.preset, treeShadows: !!(G.P && G.P.treeShadows), casters: rl.length, treeCasters: trees.length, treeNames: trees.slice(0, 12).map(m => m.name + ':' + (m.instances ? m.instances.length : 0)) }; });
  await pg.evaluate(() => { const p = window.RTH.player; const G = window.RTH_G; const w = window.RTH.world; let best = null, bd = 1e9; for (const m of G.scene.meshes) { if (m.sourceMesh && /tree|pine/.test(m.sourceMesh.name)) { const d = Math.hypot(m.position.x - p.pos.x, m.position.z - p.pos.z); if (d < bd && d > 4) { bd = d; best = m; } } } if (best) { p.pos.x = best.position.x + 3; p.pos.z = best.position.z + 3; if (p.root) p.root.position.set(p.pos.x, p.pos.y, p.pos.z); } window.__step(30, true); });
  await pg.screenshot({ path: OUT + '/treeshadow_on.png' });
  await pg.evaluate(() => { const sg = window.RTH_G.shadow; const rl = sg.getShadowMap().renderList; window.__saved = rl.filter(m => /^tree|^pine|tree_/.test(m.name)); for (const m of window.__saved) sg.removeShadowCaster(m, false); window.__step(2, true); });
  await pg.screenshot({ path: OUT + '/treeshadow_off.png' });
  const rp = await pg.evaluate(async () => { const { Store } = await import('/game/dev/js/save.js'); Store.settings.quality = 'LOW'; window.RTH.onSettings('quality'); const el = document.getElementById('rthReload'); const t1 = el ? el.textContent : null; return { shown: !!el, text: t1, preset: window.RTH_G.preset, boot: window.RTH_G.bootPreset }; });
  await pg.waitForTimeout(300); await pg.screenshot({ path: OUT + '/reload_prompt.png' });
  const rp2 = await pg.evaluate(async () => { const { Store } = await import('/game/dev/js/save.js'); Store.settings.quality = window.RTH_G.bootPreset; window.RTH.onSettings('quality'); return { hiddenAfterRevert: !document.getElementById('rthReload') }; });
  res.treeshadow = { info, reload: rp, revert: rp2, errs }; await ctx.close();
}
if (MODE === 'tearing') {
  const { ctx, pg, errs } = await boot('climb'); await pg.evaluate(() => window.__clearUI());
  const names = await pg.evaluate(() => Object.keys(window.RTH.story.A).filter(k => { const a = window.RTH.story.A[k]; return a && a.skeleton && a.meshes; }));
  res.preset = PRESET; res.tear = {};
  for (const n of names) {
    const r = await pg.evaluate((n) => { const g = window.RTH, A = g.story.A[n], sc = window.RTH_G.scene; sc.animationsEnabled = false; const V = BABYLON.Vector3;
      A.setEnabled(true); A.setAlpha && A.setAlpha(1); A.setPos(g.player.pos.x + 0, g.player.pos.y, g.player.pos.z + 3); A._culled = false;
      const out = { model: (A.meshes[0] && (A.meshes[0].name + ' v' + A.meshes.reduce((a, m) => a + m.getTotalVertices(), 0))), anims: {}, weights: null };
      // weight sanity: per-vertex weight sums and influencer count
      { let bad = 0, tot = 0, maxInf = 0; for (const m of A.meshes) { const w = m.getVerticesData('matricesWeights'), we = m.getVerticesData('matricesWeightsExtra'); if (!w) continue; maxInf = Math.max(maxInf, we ? 8 : 4); for (let i = 0; i < w.length; i += 4) { let s = w[i] + w[i + 1] + w[i + 2] + w[i + 3]; if (we) s += we[i] + we[i + 1] + we[i + 2] + we[i + 3]; tot++; if (Math.abs(s - 1) > 0.02) bad++; } } out.weights = { verts: tot, badSums: bad, influencers: maxInf, numBoneInfl: A.meshes.map(m => m.numBoneInfluencers).filter((v, i, a) => a.indexOf(v) === i) }; }
      const groups = Object.keys(A.groups); const bind = A.meshes.map(m => ({ m, p: m.getVerticesData('position'), idx: m.getIndices() }));
      for (const gn of groups) { const G0 = A.groups[gn]; for (const k of groups) A.groups[k].stop(); G0.start(true, 1); G0.setWeightForAllAnimatables(-1); G0.pause();
        const from = G0.from, to = G0.to; let worst = 0, over2 = 0, over3 = 0, tris = 0, worstY = null; const pairs = {};
        for (let f = 0; f < 8; f++) { const fr = from + (to - from) * f / 8; G0.goToFrame(fr); A.skeleton.prepare(true); sc.render();
          for (const b of bind) { const sp = b.m.getPositionData(true, false); if (!sp) continue; const P = b.p, I = b.idx; let ymin = 1e9, ymax = -1e9; for (let i = 1; i < P.length; i += 3) { ymin = Math.min(ymin, P[i]); ymax = Math.max(ymax, P[i]); }
            for (let t = 0; t < I.length; t += 3) { let rmax = 0; for (const [a, c] of [[I[t], I[t + 1]], [I[t + 1], I[t + 2]], [I[t + 2], I[t]]]) { const l0 = Math.hypot(P[a * 3] - P[c * 3], P[a * 3 + 1] - P[c * 3 + 1], P[a * 3 + 2] - P[c * 3 + 2]); const l1 = Math.hypot(sp[a * 3] - sp[c * 3], sp[a * 3 + 1] - sp[c * 3 + 1], sp[a * 3 + 2] - sp[c * 3 + 2]); if (l0 > (ymax - ymin) * 0.004) rmax = Math.max(rmax, l1 / l0); }
              if (f === 0) tris++; if (rmax > 2) over2++; if (rmax > 3) { over3++; const MI = b.mi || (b.mi = b.m.getVerticesData('matricesIndices')), MW = b.mw || (b.mw = b.m.getVerticesData('matricesWeights')); const dn = v => { let k0 = 0; for (let k = 1; k < 4; k++) if (MW[v*4+k] > MW[v*4+k0]) k0 = k; const bn = A.skeleton.bones[MI[v*4+k0]]; return bn ? bn.name : '?'; }; const pk = [dn(I[t]), dn(I[t+1]), dn(I[t+2])].filter((x, i, a) => a.indexOf(x) === i).sort().join('+'); pairs[pk] = (pairs[pk] || 0) + 1; } if (rmax > worst) { worst = rmax; worstY = +((P[I[t] * 3 + 1] - ymin) / (ymax - ymin || 1)).toFixed(2); } } } }
        out.anims[gn] = { pairs: Object.entries(pairs).sort((a, b) => b[1] - a[1]).slice(0, 6), worstStretch: +worst.toFixed(2), trisOver2x: Math.round(over2 / 8), trisOver3x: Math.round(over3 / 8), worstHeight01: worstY, tris }; }
      for (const k of groups) A.groups[k].setWeightForAllAnimatables(k === 'Run' ? 1 : 0);
      return out; }, n);
    res.tear[n] = r;
    for (const [gn, fr] of [['Run', 0.35], ['Attack', 0.5], ['Walk', 0.6]]) {
      const ok = await pg.evaluate(([n, gn, fr]) => { const g = window.RTH, A = g.story.A[n], sc = window.RTH_G.scene; const gs = Object.keys(A.groups); if (!A.groups[gn]) return false; for (const k of gs) A.groups[k].stop(); const G1 = A.groups[gn]; G1.start(true, 1); G1.setWeightForAllAnimatables(-1); G1.pause(); G1.goToFrame(G1.from + (G1.to - G1.from) * fr); A.skeleton.prepare(true);
        const p = A.pivot.position, h = A.size.h; A.setYaw(0.6); if (!window.__tc) window.__tc = new BABYLON.FreeCamera('tearCam', new BABYLON.Vector3(0,0,0), sc); const tc = window.__tc; tc.minZ = 0.05; tc.fov = 0.6; tc.position.set(p.x + h * 0.7, p.y + h * 0.6, p.z + h * 1.6); tc.setTarget(new BABYLON.Vector3(p.x, p.y + h * 0.5, p.z)); window.__prevCam = window.__prevCam || sc.activeCamera; sc.activeCamera = tc; document.querySelectorAll('#hud,#ui,.hud,[id*=hud],[class*=toast]').forEach(e=>e.style.display='none'); sc.render(); sc.render(); return true; }, [n, gn, fr]);
      if (ok && !process.env.NOSHOT) await pg.screenshot({ path: `${OUT}/tear_${n}_${gn}.png` });
    }
    await pg.evaluate((n) => { const A = window.RTH.story.A[n]; const sc = window.RTH_G.scene; if (window.__prevCam) sc.activeCamera = window.__prevCam; if (n !== 'LIL_SYNN') A.setPos(0, -50, 0); }, n);
  }
  res.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio|^\[rth diag\]/i.test(e)).map(e => e.slice(0, 140)).slice(0, 6); await ctx.close();
}
if (MODE === 'secret') { // owner 2026-12-07 4:19 PM PT: Trailer Park -> hotel flashback -> leave her alone -> Fresno -> sleep -> Pink Whale + spell
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 1001, max: 20, done: {}, intro: { 1001: 1, 1002: 1 }, travel: {}, items: {}, whale: 0 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === 1001, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.t1 = await pg.evaluate(() => { const g = window.RTH, w = g.world; g.cheats.GODMODE = true; window.__step(40, true); return { obj: document.querySelector('#objective, .objective')?.textContent?.slice(0, 120), crawlers: g.enemies.filter(e => e.kind === 'nightcrawler').length, house: !!w.oldHouse, night: window.RTH_dn.phase() }; });
    await pg.evaluate(() => { const g = window.RTH, w = g.world, P = w.layout; const x = P.hub.x, z = P.hub.z - 14; g.player.teleport(new BABYLON.Vector3(x, w.groundAt(x, z), z), 0); g.cam.yaw = 0; g.cam.pitch = 0.25; window.__step(30, true); });
    await pg.screenshot({ path: `${OUT}/S_trailer.png` });
    await pg.evaluate(() => { const g = window.RTH, w = g.world, c = w.oldHouse.center; g.enemies.forEach(e => { e.alive = false; e.root.dispose(); }); g.enemies = []; g.player.teleport(new BABYLON.Vector3(c.x, c.y + 0.12, c.z - 1), 0); window.__step(5); });
    r.hotel = []; for (let k = 0; k < 8; k++) { const ln = await pg.evaluate(() => { const g = window.RTH; if (!g.cut) return null; window.__step(40, true); return document.querySelector('#csText').textContent; }); if (ln == null) break; await pg.waitForTimeout(1200); r.hotel.push(await pg.evaluate(() => { window.__step(1, true); return document.querySelector('#csText').textContent.slice(0, 90); })); if (k === 1 || k === 3) await pg.screenshot({ path: `${OUT}/S_hotel${k}.png` }); await pg.evaluate(() => { const g = window.RTH; if (g.cut) { g.cut.advance(); g.cut.advance(); window.__step(200, true); } }); }
    r.after = await pg.evaluate(() => { const g = window.RTH; window.__step(30, true); return { cut: !!g.cut, girl: g.actors.GIRL && g.actors.GIRL.pivot ? g.actors.GIRL.pivot.isEnabled() : null, obj: document.querySelector('#objective, .objective')?.textContent?.slice(0, 140) }; });
    await pg.screenshot({ path: `${OUT}/S_pacing.png` });
    await pg.evaluate(() => { const g = window.RTH, w = g.world, c = w.oldHouse.center; g.player.teleport(new BABYLON.Vector3(c.x, w.groundAt(c.x, c.z - 14), c.z - 14), 0); window.__step(10); });
    await pg.waitForFunction(() => window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === 1002, null, { timeout: 60000 }); await pg.evaluate(() => window.__clearUI && window.__clearUI());
    r.fresno = await pg.evaluate(() => { const g = window.RTH, w = g.world, P = w.layout; const x = P.exit.x + 3, z = P.exit.z - 22; g.player.teleport(new BABYLON.Vector3(x, w.groundAt(x, z), z), 0); g.cam.yaw = 0; g.cam.pitch = 0.2; window.__step(30, true); return { crawlers: g.enemies.filter(e => e.kind === 'nightcrawler').length, home: !!w.homeDoor }; });
    await pg.screenshot({ path: `${OUT}/S_fresno.png` });
    await pg.evaluate(() => { const g = window.RTH, w = g.world, P = w.layout; const x = 0, z = 40; g.player.teleport(new BABYLON.Vector3(x, w.groundAt(x, z), z), 0); window.__step(30, true); });
    await pg.screenshot({ path: `${OUT}/S_fresno2.png` });
    r.sleep = await pg.evaluate(async () => { const g = window.RTH, w = g.world; g.enemies.forEach(e => { e.alive = false; e.root.dispose(); }); g.enemies = []; const it = g.interactables.find(i => i.id === 'goHome'); if (!it) return 'no interact'; it.action();
      for (let k = 0; k < 120; k++) { await new Promise(r => setTimeout(r, 250)); window.__step(20, true); if (g.cut) g.cut.advance(); document.querySelectorAll('.card, #card').forEach(c => c.click && c.click()); if (g.s.cards.includes('hiddenspell') && document.querySelector('[data-secret], [data-realm]')) break; }
      return { spell: g.s.cards.includes('hiddenspell'), whale: g.s.lvl.whale, done: g.s.lvl.done, hotbar: g.s.hotbar, map: !!document.querySelector('[data-realm]') }; });
    r.spell = await pg.evaluate(async () => { const g = window.RTH; document.querySelectorAll('.modal .close, [data-close]').forEach(b => b.click()); g.paused = false; window.__I.uiOpen = false; await window.RTH.enterLevel(12, false); for (let k = 0; k < 40 && !(g.world.levelSpec && g.world.levelSpec.n === 12); k++) await new Promise(r => setTimeout(r, 250));
      const e = g.enemies.find(e => e.alive); if (!e) return 'no enemy'; const p = e.pos; g.player.teleport(new BABYLON.Vector3(p.x, p.y, p.z - 6), 0); g.player.lockTarget = e; const hp0 = e.hp, max = e.maxHp; g.useCard('hiddenspell'); for (let k = 0; k < 90; k++) window.__step(1); return { hp0, max, hp1: e.hp, alive: e.alive, frac: +((hp0 - e.hp) / max).toFixed(3) }; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.secret = r; console.log('SECRET', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'icecream') { // cheat ICE CREAM -> Fresno 1002 with the real Mapillary street objects (owner 2026-12-08 4:34 AM PT)
  const { ctx, pg, errs } = await boot('move', null); const r = {};
  try {
    r.code = await pg.evaluate(() => window.RTH.enterCode('ICE CREAM'));
    await pg.evaluate(() => { window.RTH_startFresno(); });
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === 1002 && window.RTH.world.fresnoStreet, null, { timeout: 200000 }); await pg.evaluate(() => window.__clearUI && window.__clearUI());
    r.street = await pg.evaluate(() => window.RTH_street);
    const spots = await pg.evaluate(() => { const d = window.RTH.world._fresnoData; const find = n => { const rd = d.roads.find(q => q.n === n); return rd ? [rd.p[0], rd.p[1]] : null; }; const y = d.special.yale605Point; return [['belmont_west', find('West Belmont Avenue')], ['yale', [y[0] + 30, y[1] + 12]], ['shields', [-40, -8]]]; });
    r.shots = {};
    for (const [name, at] of spots) { if (!at) { r.shots[name] = 'no road'; continue; }
      r.shots[name] = await pg.evaluate(([x, z]) => { const g = window.RTH, w = g.world; try { window.RTH_dn && window.RTH_dn.setTime('day'); } catch (e) {} g.enemies.forEach(e => { e.alive = false; try { e.root.dispose(); } catch (er) {} }); g.enemies = [];
        g.player.teleport(new BABYLON.Vector3(x, w.groundAt(x, z), z), 1.57); g.cam.yaw = 1.57; g.cam.pitch = 0.18; g.cam.zoom = 14; g.cam.dist = 14; g.cam.curDist = 14; window.__step(40, true);
        const on = window.RTH_G.scene.meshes.filter(m => m.name.startsWith('fs_') && m.isEnabled()).reduce((a, m) => a + (m.thinInstanceCount || 0), 0); return { pos: [Math.round(g.player.pos.x), Math.round(g.player.pos.z)], drawnStreetObjs: on, street: document.querySelector('#fresnoStreet')?.textContent }; }, at);
      const durl = await pg.evaluate(() => { const G = window.RTH_G; G.scene.render(); return G.engine.getRenderingCanvas().toDataURL('image/jpeg', 0.85); }); fs.writeFileSync(`${OUT}/IC_${name}.jpg`, Buffer.from(durl.split(',')[1], 'base64')); }
    r.collide = await pg.evaluate(() => { const w = window.RTH.world; let hit = 0, n = 0; for (const c of w.colliders || []) n++; return { colliders: n }; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.icecream = r; console.log('ICECREAM', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'fresno') { // the real Fresno street map (owner 2026-12-07 5:18 PM PT): build, stream, shots along the lane, walk home
  const n = 1002; const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, TRAILERPARK: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: 12, done: { 1001: 1 }, intro: { r1: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === 1002, null, { timeout: 150000 }); await pg.evaluate(() => window.__clearUI && window.__clearUI());
    r.info = await pg.evaluate(() => { const w = window.RTH.world; const f = w.fresno; return f ? { chunks: f.chunks, houses: f.houses, lit: f.lit, instances: f.instances, buildings: f.buildings, home: w.home && w.home.slice(0, 2), door: w.homeDoor && [w.homeDoor.x, w.homeDoor.z] } : 'no fresno'; });
    r.perf = await pg.evaluate(() => { const G = window.RTH_G, sc = G.scene; const t0 = performance.now(); sc.render(); const t1 = performance.now(); sc.render(); const t2 = performance.now(); let tris = 0; for (const m of sc.getActiveMeshes().data.slice(0, sc.getActiveMeshes().length)) { const n = (m.getTotalIndices ? m.getTotalIndices() : 0) / 3; tris += n * Math.max(1, m.thinInstanceCount || 0); } return { f1: Math.round(t1 - t0), f2: Math.round(t2 - t1), active: sc.getActiveMeshes().length, meshes: sc.meshes.length, enabled: sc.meshes.filter(m => m.isEnabled()).length, tris: Math.round(tris), preset: G.preset }; }); console.log('PERF', JSON.stringify(r.perf));
    r.probe = await pg.evaluate(async () => { const g = window.RTH, G = window.RTH_G, out = {}; let t = performance.now(); window.__step(1); out.step = Math.round(performance.now() - t);
      t = performance.now(); g.player.teleport(new BABYLON.Vector3(0, 0, -6), 0); window.__step(5); out.step5tp = Math.round(performance.now() - t); t = performance.now(); G.scene.render(); out.render = Math.round(performance.now() - t);
      out.raf = await Promise.race([new Promise(res => { const t0 = performance.now(); let n = 0; const f = () => { if (++n >= 3) res(Math.round(performance.now() - t0)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }), new Promise(res => setTimeout(() => res('timeout'), 15000))]);
      out.loop = !!G.engine && G.engine._activeRenderLoops && G.engine._activeRenderLoops.length; return out; }); console.log('PROBE', JSON.stringify(r.probe));
    const spots = [['01_lane_sign', 0, -40, 0, 0.18, 22, 'day'], ['02_vanness_pines', 4, 700, 0, 0.22, 26, 'day'], ['03_canal', 40, 950, -1.2, 0.3, 30, 'day'], ['04_side_street', 300, 400, 1.57, 0.25, 24, 'day'], ['05_dayton_house', 'D', null, 3.14, 0.22, 8, 'night'], ['06_fresno_high', 'P:Fresno High School', null, 0.8, 0.35, 45, 'day'], ['07_tower_theatre', 'P:Tower Theatre', null, 3.14, 0.3, 30, 'day'], ['08_roeding_park', 'P:Fresno Chaffee Zoo', null, 0.5, 0.5, 70, 'day'], ['09_lane_lights_night', 4, 1200, 0, 0.2, 22, 'night'], ['10_aerial', 0, 600, 0.3, 0.9, 160, 'dusk'], ['11_yale_605', 'Y', null, 0, 0.18, 9, 'night'], ['12_yale_girl', 'YG', null, 0, 0.08, 3.2, 'night']];
    r.shots = {};
    for (const [name, x0, z0, yaw, pitch, zoom, ph] of spots) { const st = await pg.evaluate(async ([name, x0, z0, yaw, pitch, zoom, ph]) => { const g = window.RTH, w = g.world; let x = x0, z = z0; try { window.RTH_dn && window.RTH_dn.setTime(ph); } catch (e) {} const free = (fx, fz) => { const q = new BABYLON.Vector3(fx, 0, fz); w.collide(q, 3, 0); return Math.hypot(q.x - fx, q.z - fz) < 0.01; };
        if (typeof x === 'string' && x.startsWith('P:')) { const pl = (window.RTH_fz || []).find(q => q[2] === x.slice(2)); const px = pl ? pl[0] : 0, pz = pl ? pl[1] : 0; x = px; z = pz - 25; outer: for (let rr = 35; rr < 160; rr += 10) for (let k = 0; k < 16; k++) { const a = -Math.PI / 2 + k / 16 * 6.28; const cx = px + Math.cos(a) * rr, cz = pz + Math.sin(a) * rr; if (free(cx, cz) && free(cx + Math.sin(Math.atan2(px - cx, pz - cz)) * -zoom * 0.6, cz + Math.cos(Math.atan2(px - cx, pz - cz)) * -zoom * 0.6)) { x = cx; z = cz; yaw = Math.atan2(px - cx, pz - cz); break outer; } } } if (x == null) { x = w.homeDoor.x; z = w.homeDoor.z; } if (x === 'D') { const dx0 = w.daytonDoor.x, dz0 = w.daytonDoor.z, hb = w.daytonHouse; const ax = dx0 - hb[0], az = dz0 - hb[1], al = Math.hypot(ax, az) || 1; x = dx0 + ax / al * 10; z = dz0 + az / al * 10; yaw = Math.atan2(-ax, -az); } if (x === 'Y' || x === 'YG') { const Y = w.yale, tg = x; const d = tg === 'Y' ? 9 : 3.4, tt = tg === 'Y' ? 0 : Y.F.ext * 0.35 + Y.F.ext * 0.35; x = Y.doorSpot.x + Y.F.nx * d + Y.F.tx * tt; z = Y.doorSpot.z + Y.F.nz * d + Y.F.tz * tt; yaw = Math.atan2(-Y.F.nx, -Y.F.nz); }
        g.enemies.forEach(e => { e.alive = false; try { e.root.dispose(); } catch (er) {} }); g.enemies = []; g.player.teleport(new BABYLON.Vector3(x, w.groundAt(x, z), z), yaw); g.cam.yaw = yaw; g.cam.pitch = pitch; g.cam.zoom = zoom; g.cam.dist = zoom; g.cam.curDist = zoom; window.__step(50, true); g.cam.yaw = yaw; g.cam.pitch = pitch; window.__step(2, true);
        return { pos: [Math.round(g.player.pos.x), Math.round(g.player.pos.z)], street: document.querySelector('#fresnoStreet')?.textContent, ps: window.RTH_perfStats() }; }, [name, x0, z0, yaw, pitch, zoom, ph]);
      await pg.waitForTimeout(200); const durl = await pg.evaluate(() => { const G = window.RTH_G; G.scene.render(); return G.engine.getRenderingCanvas().toDataURL('image/jpeg', 0.85); }); fs.writeFileSync(`${OUT}/F_${name}.jpg`, Buffer.from(durl.split(',')[1], 'base64')); r.shots[name] = st; } // canvas grab: page.screenshot stalls on this map under software GL (NEEDS INVESTIGATION)
    r.stats = await stats(pg);
    // collision: walk straight into a house wall
    r.collide = await pg.evaluate(() => { const g = window.RTH, w = g.world, h = w.home; const p = new BABYLON.Vector3(h[0], 0, h[1]); w.collide(p, 0.4, 0); return { inside: Math.hypot(p.x - h[0], p.z - h[1]) < 0.5 }; });
    r.home = await pg.evaluate(async () => { const g = window.RTH; const it = g.interactables.find(i => i.id === 'goHome'); return { interact: !!it, at: it && [Math.round(it.pos ? it.pos.x : 0), Math.round(it.pos ? it.pos.z : 0)] }; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.fresno = r; console.log('FRESNO', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'houseflash') { const n = +(process.env.LEVELS || 12);
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { r1: 1, [n]: 1 }, travel: {}, items: {}, whale: 0 } };
  const { ctx, pg, errs } = await boot('move', save); const r = { lines: [] };
  try { await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    await pg.evaluate(() => { const g = window.RTH, dn = window.RTH_dn; g.enemies.forEach(e => { e.alive = false; e.root.dispose(); }); g.enemies = []; dn.setTime('dusk'); window.__step(3); dn.pendingFlash = null; dn.flashback(); window.__step(3); });
    for (let k = 0; k < 10; k++) { const ln = await pg.evaluate(() => { const g = window.RTH; if (!g.cut) return null; window.__step(40, true); return 1; }); if (ln == null) break; await pg.waitForTimeout(1300); r.lines.push(await pg.evaluate(() => { window.__step(1, true); return document.querySelector('#csName').textContent + ': ' + document.querySelector('#csText').textContent.slice(0, 80); })); if (k === 1 || k === 5) await pg.screenshot({ path: `${OUT}/HF_${k}.png` }); await pg.evaluate(() => { const g = window.RTH; if (g.cut) { g.cut.advance(); g.cut.advance(); window.__step(200, true); } }); }
    r.back = await pg.evaluate(() => { const g = window.RTH; window.__step(10); return { cut: !!g.cut, pos: [g.player.pos.x, g.player.pos.z].map(v => +v.toFixed(1)) }; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.hf = r; console.log('HF', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'daynight') { // owner 2026-12-07 2:14 PM PT: day/night, weather, night mobs, twilight flashbacks
  const LEVELS = (process.env.LEVELS || '3,124').split(',').map(Number); res.dn = {};
  for (const n of LEVELS) {
    const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { ['r' + Math.ceil(n / 41)]: 1, [n]: 1 }, travel: {}, items: {}, whale: 0 } };
    const { ctx, pg, errs } = await boot('move', save); const r = {};
    try {
      await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
      for (const ph of ['day', 'dusk', 'night', 'dawn']) {
        r[ph] = await pg.evaluate(async (ph) => { const g = window.RTH, dn = window.RTH_dn, w = g.world; g.cheats.GODMODE = true; dn.setTime(ph); if (ph === 'dusk') dn.t += 115; if (ph === 'dawn') dn.t += 60; const P = w.layout; const x = P.rest.x + 6, z = P.rest.z - 10;
          g.player.teleport(new BABYLON.Vector3(x, w.groundAt(x, z), z), -0.5); dn.pendingFlash = null; window.__step(30); if (ph === 'night') { dn.spawnT = 0; for (let k = 0; k < 4; k++) { dn.spawnT = 0; window.__step(5); } }
          g.cam.yaw = -0.5; g.cam.pitch = 0.2; g.cam.zoom = 10; g.cam.dist = 10; g.cam.curDist = 10; window.__step(20); dn.pendingFlash = null; if (g.cut) g.cut.skip(); window.__step(1, true);
          return { phase: dn.phase(), mix: dn.mix(), sunI: +G_sunI().toFixed(2), nightMobs: dn.nightMobs.length, pill: dn.pill.textContent };
          function G_sunI() { return BABYLON.EngineStore.LastCreatedScene.lights.find(l => l.getClassName() === 'DirectionalLight').intensity; } }, ph);
        await pg.screenshot({ path: `${OUT}/dn_${n}_${ph}.png` });
      }
      r.weather = await pg.evaluate(() => { const dn = window.RTH_dn; dn.setTime('day'); dn.setWeather('storm', true); window.__step(60, true); return { wx: dn.wx, rainRate: dn.rain && dn.rain.emitRate }; });
      await pg.screenshot({ path: `${OUT}/dn_${n}_storm.png` });
      r.flash = { started: await pg.evaluate(async () => { const g = window.RTH, dn = window.RTH_dn; dn.setWeather('clear', true); g.enemies.forEach(e => { e.alive = false; e.root.dispose(); }); g.enemies = []; dn.setTime('dusk'); window.__step(3); dn.pendingFlash = { t: 0 }; window.__step(3); return !!g.cut; }), lines: [] };
      for (let k = 0; k < 14; k++) { const ln = await pg.evaluate(() => { const g = window.RTH; if (!g.cut) return null; window.__step(40, true); if (window.RTH_UI_fin) {} const n = document.querySelector('#csName').textContent, t = document.querySelector('#csText').textContent; return n + ': ' + t; }); if (ln == null) break; await pg.waitForTimeout(1500); const full = await pg.evaluate(() => { window.__step(1, true); return document.querySelector('#csName').textContent + ': ' + document.querySelector('#csText').textContent; }); r.flash.lines.push(full.slice(0, 110)); if (k === 1 || k === 5 || k === 7) await pg.screenshot({ path: `${OUT}/dn_${n}_flash${k}.png` }); await pg.evaluate(() => { const g = window.RTH; if (g.cut) { g.cut.advance(); g.cut.advance(); window.__step(30, true); } }); }
      r.flash.endedCut = await pg.evaluate(() => !window.RTH.cut);
    } catch (e) { r.error = String(e).slice(0, 400); }
    r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 6); res.dn[n] = r; console.log(n, JSON.stringify(r)); await ctx.close();
  }
}
if (MODE === 'levelflow') { // fights + completion (2026-12-07)
  const LEVELS = (process.env.LEVELS || '41,21,369,3').split(',').map(Number); res.flow = {};
  for (const n of LEVELS) {
    const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { ['r' + Math.ceil(n / 41)]: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } };
    const { ctx, pg, errs } = await boot('move', save); let r = {};
    try {
      await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
      r = await pg.evaluate(async () => { const g = window.RTH, w = g.world, L = w.levelSpec, out = { obj: L.obj }; g.cheats.GODMODE = true; const sleep = ms => new Promise(r => setTimeout(r, ms));
        const skipCuts = async () => { for (let k = 0; k < 80; k++) { if (g.cut) g.cut.skip(); window.__step(2); await sleep(30); } };
        if (L.n === 369) { const H = await import('/game/dev/js/hearts.js'); for (const a of H.heartAreas()) for (const id of a.ids) g.s.collected[id] = 1; g.toTitle = () => { window.__toTitle = 1; }; }   // 2026-12-09: the finale needs every placed heart
        if (L.obj === 'boss' || L.obj === 'guardian') { const it = g.interactables.find(i => i.id === 'boss'); it.action(); await sleep(400); await skipCuts();
          const b = g.boss; out.bossName = b && b.name; out.phases = b && b.phases.length; const atk = new Set();
          for (let k = 0; k < 900; k++) { window.__step(1); if (b.seq) b.seq.forEach(a => atk.add(a)); if (k % 60 === 0) await sleep(5); }
          out.attacksSeen = [...b.phases.flat()].filter((v, i, a) => a.indexOf(v) === i); out.stateAfter = b.state;
          // force the win: walk every phase down
          for (let ph = 0; ph < 6 && b.state !== 'done'; ph++) { b.state = 'stagger'; b.stagger = 5; b.hp = 0.5; b.onHit(5, {}); window.__step(200); await sleep(20); if (L.n === 369 && g.s.brokenTotal < 999999) g.s.brokenTotal = 999999; }
          out.bossState = b.state; await sleep(600); await skipCuts(); out.after = { boss: g.boss && g.boss.name, exitOpen: g.world.exit && g.world.exit.open, done: !!g.s.lvl.done[L.n], crown: !!g.s.flags.crownNecklace };
          if (L.n === 369) { for (let k = 0; k < 4 && !g.s.flags.finished; k++) { const b2 = g.boss; if (b2 && b2.state !== 'done') { for (let ph = 0; ph < 6 && b2.state !== 'done'; ph++) { b2.state = 'stagger'; b2.stagger = 5; b2.hp = 0.5; b2.onHit(5, {}); window.__step(200); await sleep(20); } } await sleep(600); await skipCuts(); } out.finished = !!g.s.flags.finished; const cr = document.getElementById('crClose'); if (cr) cr.click(); }
        } else { w.goal.met = true; w.exit.setOpen(true); g.interactables.find(i => i.id === 'exit').action(); await sleep(4500); await skipCuts(); await sleep(1500); out.nowLevel = g.world.levelSpec && g.world.levelSpec.n; out.saveCur = g.s.lvl.cur; }
        return out; });
      await pg.screenshot({ path: `${OUT}/flow_${n}.png` });
    } catch (e) { r.error = String(e).slice(0, 400); }
    r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 6); res.flow[n] = r; console.log(n, JSON.stringify(r)); await ctx.close();
  }
}
if (MODE === 'levels') { // Levels 3-369 (2026-12-07): one boot per sample level; renders, counts, goal checks
  const LEVELS = (process.env.LEVELS || '3,15,21,41,50,84,104,140,170,210,250,290,330,369').split(',').map(Number); res.levels = {};
  for (const n of LEVELS) {
    const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { ['r' + Math.ceil(n / 41)]: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } };
    const { ctx, pg, errs } = await boot('move', save); let r = {};
    try {
      await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
      r = await pg.evaluate(async () => { const g = window.RTH, w = g.world, L = w.levelSpec, P = w.layout; const out = { name: L.name, realm: L.R.name, obj: L.obj, kind: L.kind, enemies: g.enemies.length, exitOpen: w.exit.open };
        const shot = async (x, z, yaw, pitch, zoom) => { g.player.teleport(new BABYLON.Vector3(x, w.groundAt(x, z), z), yaw); g.cam.yaw = yaw; g.cam.pitch = pitch; g.cam.zoom = zoom; g.cam.dist = zoom; g.cam.curDist = zoom; window.__step(40); g.cam.yaw = yaw; g.cam.pitch = pitch; window.__step(1, true); };
        await shot(0, 4, 0, 0.18, 8); out.ps0 = window.RTH_perfStats();
        // walk the spine: ground continuity (no step over 0.6 m between samples on the main path)
        let maxStep = 0, prev = null; for (const poly of [P.paths[0], P.lanes[0], P.paths[3]]) for (let k = 0; k < poly.length - 1; k++) for (let t = 0; t <= 1; t += 0.05) { const x = poly[k][0] + (poly[k + 1][0] - poly[k][0]) * t, z = poly[k][1] + (poly[k + 1][1] - poly[k][1]) * t; const y = w.groundAt(x, z); if (prev != null) maxStep = Math.max(maxStep, Math.abs(y - prev)); prev = y; }
        out.maxPathStep = +maxStep.toFixed(2);
        // defeat every mob: the goal should open for 'camps' / 'wisps'
        if (L.obj === 'camps' || L.obj === 'wisps') { for (const e of g.enemies.slice()) if (e.alive) e.die(g); window.__step(30); out.exitAfterClear = w.exit.open; }
        return out; });
      await pg.screenshot({ path: `${OUT}/L${n}_start.png` });
      await pg.evaluate(() => { const g = window.RTH, w = g.world, P = w.layout; const x = P.rest.x + 6, z = P.rest.z - 10; g.player.teleport(new BABYLON.Vector3(x, w.groundAt(x, z), z), -0.5); g.cam.yaw = -0.5; g.cam.pitch = 0.22; g.cam.zoom = 10; g.cam.dist = 10; g.cam.curDist = 10; window.__step(40); g.cam.yaw = -0.5; window.__step(1, true); });
      await pg.screenshot({ path: `${OUT}/L${n}_rest.png` });
      r.stats = await stats(pg);
    } catch (e) { r.error = String(e).slice(0, 300); }
    r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 6); res.levels[n] = r; console.log(n, JSON.stringify({ name: r.name, obj: r.obj, err: r.error, errors: r.errors, step: r.maxPathStep, draw: r.stats && r.stats.draw })); await ctx.close();
  }
}
if (MODE === 'start') { // the training start view as the owner sees it on boot (2026-12-07 4:30 PM PT bug)
  const { ctx, pg, errs } = await boot(process.env.LESSON || 'move', null); const r = {};
  await pg.evaluate(() => { window.__step(30, true); }); await pg.screenshot({ path: `${OUT}/start_raw.png` });
  r.st = await pg.evaluate(() => { const g = window.RTH, sc = BABYLON.EngineStore.LastCreatedScene; const gr = g.world.ground; const bad = sc.meshes.filter(m => m.isEnabled() && m.isVisible && m.material && !m.material.isReady(m)).map(m => m.name + ':' + m.material.name).slice(0, 20);
    return { area: g.s.area, lesson: g.s.lessonId, pos: [g.player.pos.x, g.player.pos.y, g.player.pos.z].map(v => +v.toFixed(2)), cam: [g.cam.cam.position.x, g.cam.cam.position.y, g.cam.cam.position.z].map(v => +v.toFixed(2)), ground: gr ? { en: gr.isEnabled(), vis: gr.isVisible, mat: gr.material && gr.material.name, ready: gr.material && gr.material.isReady(gr) } : null, notReady: bad, meshes: sc.meshes.length, cut: !!g.cut, preset: window.RTH_G.preset }; });
  await pg.evaluate(() => window.__clearUI()); await pg.evaluate(() => { window.__step(30, true); }); await pg.screenshot({ path: `${OUT}/start_clear.png` });
  r.errors = errs.slice(0, 12); res.start = r; console.log('START', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'ctxloss') { // GPU reset: the scene must come back whole (owner bug 2026-12-07 4:30 PM PT)
  const { ctx, pg, errs } = await boot('move', null); const r = { rounds: [] };
  for (let k = 0; k < +(process.env.CTXROUNDS || 2); k++) {   // CTXROUNDS=1 fits one 2-min shell; round 2 = XSETTINGS='{"gfxSafe":1}' PRESET=LOW CTXROUNDS=1
    await pg.evaluate(() => { const gl = window.RTH_G.engine._gl; const ext = gl.getExtension('WEBGL_lose_context'); window.__ext = ext; ext.loseContext(); setTimeout(() => ext.restoreContext(), 400); });
    await pg.waitForTimeout(800); const cover = await pg.evaluate(() => document.getElementById('ctxCover')?.textContent || null).catch(() => 'navigated');
    await pg.waitForLoadState('load', { timeout: 120000 }).catch(() => {}); await pg.waitForTimeout(3000);
    try { await pg.waitForSelector('[data-offline]', { timeout: 20000 }); await pg.click('[data-offline]'); } catch (e) {}
    await pg.waitForFunction(() => window.RTH && window.RTH.state === 'play' && window.RTH.world && window.RTH.player, null, { timeout: 180000 }).catch(e => r.rounds.push('noplay ' + k));
    await pg.waitForTimeout(6000); r.rounds.push(await pg.evaluate(() => ({ nav: performance.getEntriesByType('navigation').length, t: Math.round(performance.now()), st: window.RTH && window.RTH.state, ctxlog: sessionStorage.getItem('rth_ctx_log'), lost: window.RTH_G && window.RTH_G.engine && window.RTH_G.engine._gl.isContextLost() })).catch(e => 'ev ' + String(e).slice(0, 80))); await pg.screenshot({ path: `${OUT}/ctx_after${k}.png`, timeout: 60000 }).catch(e => r.rounds.push('shot timeout'));
    r.rounds.push(cover); r.rounds.push(await pg.evaluate(() => ({ area: window.RTH.s.area, preset: window.RTH_G.preset, q: JSON.parse(localStorage.getItem('rth3_settings_v1') || '{}').quality, scrollX: (document.scrollingElement || document.documentElement).scrollLeft })).catch(e => String(e).slice(0, 100)));
  }
  r.errors = errs.slice(0, 8); res.ctx = r; console.log('CTX', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'grounds') { // combat ring + agility course (2026-12-06): renders, collision sims, lesson paths, cost
  const { ctx, pg, errs } = await boot('strike');
  await pg.evaluate(() => window.__clearUI());
  const POSES = [['ring_south', 0, 38, 0, 0.22, 9], ['ring_inside', -4, 47, 0.6, 0.18, 7], ['ring_gate', 0, 40.5, 0, 0.1, 5], ['ring_north', 4, 66, Math.PI, 0.28, 10], ['ring_west', -15, 55, Math.PI / 2, 0.2, 7],
    ['agility_start', 27, 10.5, 0.3, 0.22, 7], ['agility_beam', 25.5, 22, 1.3, 0.2, 6], ['agility_stumps', 31, 29.5, 2.4, 0.22, 8], ['agility_deck', 37.6, 18, -2.6, 0.32, 6], ['agility_wide', 26, 9, 0.6, 0.35, 11]];
  res.poses = {};
  for (const [n, x, z, yaw, pitch, zoom] of POSES) {
    const st = await pg.evaluate(([n, x, z, yaw, pitch, zoom]) => { const g = window.RTH; const y = n === 'agility_deck' ? g.world.agility.deck.top : g.world.groundAt(x, z); g.player.teleport(new BABYLON.Vector3(x, y, z), yaw); g.cam.yaw = yaw; g.cam.pitch = pitch; g.cam.zoom = zoom; g.cam.dist = zoom; g.cam.curDist = zoom; window.__step(45); g.cam.yaw = yaw; g.cam.pitch = pitch; window.__step(1, true); window.RTH_G.scene.render(); return window.RTH_perfStats(); }, [n, x, z, yaw, pitch, zoom]);
    await pg.screenshot({ path: `${OUT}/${n}.png` }); res.poses[n] = st;
  }
  res.sims = await pg.evaluate(() => { const g = window.RTH, I = window.__I, V = BABYLON.Vector3, A = g.world.agility; const out = {};
    const walk = (x, z, yaw, frames, jumpEvery = 0, y = null) => { g.player.teleport(new V(x, y ?? g.world.groundAt(x, z), z), yaw); g.cam.yaw = yaw; window.__step(5); I.down.add('KeyW'); let maxY = -1e9, minY = 1e9; const tr = [];
      for (let i = 0; i < frames; i++) { g.cam.yaw = yaw; if (jumpEvery && i % jumpEvery === 0) I._inject.jump = true; window.__step(1); maxY = Math.max(maxY, g.player.pos.y); minY = Math.min(minY, g.player.pos.y); if (i % 10 === 0) tr.push([+g.player.pos.x.toFixed(2), +g.player.pos.y.toFixed(2), +g.player.pos.z.toFixed(2)]); }
      I.down.delete('KeyW'); window.__step(20); const p = g.player.pos; return { end: [p.x, p.y, p.z].map(v => +v.toFixed(2)), maxY: +maxY.toFixed(2), minY: +minY.toFixed(2), tr }; };
    // hurdles: blocked without jumping, cleared with jumps
    const h0 = walk(28, 13.0, 0, 90); out.hurdleNoJump = { endZ: h0.end[2], blocked: h0.end[2] < A.hurdles[0].z };
    const h1 = walk(28, 13.0, 0, 200, 22); out.hurdleJump = { endZ: h1.end[2], cleared: h1.end[2] > A.hurdles[2].z + 0.3 };
    // balance beam: step on from the south end and walk its length
    const bm = walk(28, A.beam.z0 - 0.8, 0, 140); out.beam = { top: +A.beam.top.toFixed(2), maxY: bm.maxY, end: bm.end, walkedLength: bm.end[2] > A.beam.z1 - 0.3, onBeamMid: +(A.beam.topAt((A.beam.z0 + A.beam.z1) / 2)).toFixed(2), midY: (bm.tr.find(t => t[2] > (A.beam.z0 + A.beam.z1) / 2) || [])[1] };
    // stumps: from each top, face the next one and jump toward it
    out.stumps = []; const chain = A.stumps.concat([{ x: A.deck.x, z: A.deck.z, top: A.deck.top }]);
    for (let k = 0; k < chain.length - 1; k++) { const a = chain[k], b = chain[k + 1]; const yaw = Math.atan2(b.x - a.x, b.z - a.z); g.player.teleport(new V(a.x, a.top, a.z), yaw); g.cam.yaw = yaw; window.__step(10);
      I.down.add('KeyW'); let landed = false; const d0 = Math.hypot(b.x - a.x, b.z - a.z);
      for (let i = 0; i < 90; i++) { g.cam.yaw = yaw; if (i === 3) I._inject.jump = true; window.__step(1); const p = g.player.pos; if (g.player.onGround && Math.abs(p.y - b.top) < 0.05 && i > 6) { landed = true; break; } }
      I.down.delete('KeyW'); window.__step(10); out.stumps.push({ from: k, gap: +d0.toFixed(2), rise: +(b.top - a.top).toFixed(2), landed, y: +g.player.pos.y.toFixed(2) }); }
    // ring: rope collider on the east side, west gate to the wand chest, south gate in
    const re = walk(0, 52, Math.PI / 2, 150); out.ropeEast = { endX: re.end[0], blocked: re.end[0] < 11.9 };
    const wg = walk(-5, 55.5, -Math.PI / 2, 160); out.westGate = { endX: wg.end[0], reachedChestSide: wg.end[0] < -12.6 };
    const sg = walk(0, 40, 0, 120); out.southGate = { endZ: sg.end[2], inside: sg.end[2] > 46 };
    const ng = walk(3, 58, 0, 150); out.northGate = { endZ: ng.end[2], out: ng.end[2] > 66 };
    out.groundRing = +g.world.groundAt(0, 54).toFixed(3);
    return out; });
  res.stats = await stats(pg);
  res.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); await ctx.close();
}
fs.writeFileSync(`${OUT}/result.json`, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res));
if (MODE === 'yale') { // 605 E Yale Ave + Blue Elephant shield (owner 2026-12-07 5:33 PM PT, README row 81)
  const n = 1002; const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, TRAILERPARK: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: 12, done: { 1001: 1 }, intro: { r1: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === 1002, null, { timeout: 150000 }); await pg.evaluate(() => window.__clearUI && window.__clearUI());
    r.built = await pg.evaluate(() => { const w = window.RTH.world, Y = w.yale; return Y ? { door: [Y.doorSpot.x, Y.doorSpot.z].map(Math.round), interact: !!window.RTH.interactables.find(i => i.id === 'yaleDoor'), girl: !!(Y.kid) } : 'no yale'; });
    await pg.waitForTimeout(1500);
    r.before = await pg.evaluate(() => { const w = window.RTH.world, Y = w.yale; return { lights: !!Y.lightsOn, kid: !!Y.kid, lift: w.nightLift }; });
    // knock: walk up, run the scene, skip through it
    r.knock = await pg.evaluate(async () => { const g = window.RTH, Y = g.world.yale; g.player.teleport(Y.doorSpot.clone(), 0); window.__step(10); const it = g.interactables.find(i => i.id === 'yaleDoor'); const pr = (it.fn || it.cb || it.action || it.on)(); let k = 0; while (k++ < 400 && g.cut) { window.__step(30); } await new Promise(res => setTimeout(res, 300)); document.querySelectorAll('#card').forEach(e => e.classList.add('hidden')); return { flag: !!g.s.flags.blueElephant, shield: g.s.gear && g.s.gear.shield, items: g.s.gear && g.s.gear.items, cutDone: !g.cut }; });
    r.after = await pg.evaluate(() => { const w = window.RTH.world, Y = w.yale; return { lights: !!Y.lightsOn, lift: w.nightLift, stand: Y.stand }; });
    await pg.waitForTimeout(6500); await pg.evaluate(() => window.__clearUI && window.__clearUI());
    // 637 E Dayton: Dad's turn (lights on after Yale), the scene, +72 coffee, lights out, darker (owner story 2026-12-07 10 PM PT)
    r.dayton = await pg.evaluate(async () => { const g = window.RTH, D = g.world.dayton; if (!D) return 'no dayton'; const o = { lightsBefore: D.lightsOn, dadBefore: D.dad.pivot.isEnabled(), gate: !!g.interactables.find(i => i.id === 'daytonGate') };
      g.player.teleport(D.doorSpot.clone(), 0); window.__step(5, true); const it = g.interactables.find(i => i.id === 'daytonExtra'); (it.fn || it.cb || it.action || it.on)(); let k = 0; while (k++ < 400 && g.cut) window.__step(30); await new Promise(res => setTimeout(res, 300));
      o.coffee = !!g.s.flags.dadCoffee; o.lightsAfter = D.lightsOn; o.dadAfter = D.dad.pivot.isEnabled(); o.lift = g.world.nightLift; return o; });
    await pg.waitForTimeout(5500); await pg.evaluate(() => window.__clearUI && window.__clearUI());
    await pg.evaluate(() => { const g = window.RTH, D = g.world.dayton; g.s.flags.dadCoffee = 0; D.sync(); const F = D.F; const sp = D.doorSpot; g.player.teleport(new BABYLON.Vector3(sp.x + F.nx * 10, 0, sp.z + F.nz * 10), Math.atan2(-F.nx, -F.nz)); window.__step(40, true); });
    await pg.screenshot({ path: OUT + '/D_01_dayton.jpg', quality: 70, type: 'jpeg' });
    await pg.evaluate(() => { const g = window.RTH; g.s.flags.dadCoffee = 1; g.world.dayton.sync(); });
    r.stats = await pg.evaluate(() => { const g = window.RTH, B = BABYLON; const out = { speedMul: g.speedMul() };
      const e = new (g.enemies[0] ? g.enemies[0].constructor : null)('nightcrawler', g.player.pos.add(new B.Vector3(1.2, 0, 0)), {}); g.enemies.push(e); const hp0 = e.hp; g.damage(e, 5); out.hitDmg = Math.round(hp0 - e.hp); out.killedBy1Hit = !e.alive;
      const e2 = new e.constructor('brute', g.player.pos.add(new B.Vector3(1.5, 0, 0)), { hpMul: 100 }); g.enemies.push(e2); const h2 = e2.hp, hearts0 = g.s.hearts; g.player.inv = 0; g.enemyHitsPlayer(e2, 1); out.reflect = Math.round(h2 - e2.hp); out.heartLoss = +(hearts0 - g.s.hearts).toFixed(2); e2.alive = false; e2.root.dispose(); return out; });
    // flight: jump then hold jump
    r.fly = await pg.evaluate(() => { const g = window.RTH, I = window.__I; g.player.inv = 5; const y0 = g.player.pos.y; I._inject = I._inject || {}; I._inject.jump = true; window.__step(3); I.down.add('Space'); window.__step(240); const y1 = g.player.pos.y; I.down.delete('Space'); window.__step(60); const y2 = g.player.pos.y; return { y0: +y0.toFixed(1), held4s: +y1.toFixed(1), after1sRelease: +y2.toFixed(1), flying: g.player.flying }; });
    r.sky = await pg.evaluate(() => { const g = window.RTH, I = window.__I; I.down.add('Space'); window.__step(400); I.down.delete('Space'); window.__step(60 * 15); const sky = g.enemies.filter(e => e.sky && e.alive); return { alt: Math.round(g.player.pos.y), sky: sky.length, kinds: sky.map(e => e.kind), ys: sky.map(e => Math.round(e.pos.y)) }; });
    r.takeOff = await pg.evaluate(() => { const g = window.RTH; g.s.gear.shield = null; return { speedMul: g.speedMul() }; });
  } catch (e) { r.error = String(e).slice(0, 500); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.yale = r; console.log('YALE', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'swimcam') { // owner 2026-12-09: camera must follow him down in the pool instead of staying at grass height
  const { ctx, pg, errs } = await boot('climb'); const r = {};
  await pg.evaluate(() => window.__clearUI());
  try {
    r.samples = await pg.evaluate(() => { const g = window.RTH, I = window.__I, w = g.world, pi = w.poolInfo; const out = { surface: pi.surface, floor: pi.floor, t: [] };
      // walk in from the patio side (camera starts behind him on the grass)
      g.player.teleport(new BABYLON.Vector3(pi.x, 0, pi.z - 6), 0); g.cam.yaw = 0; g.cam.pitch = 0.3; window.__step(30);
      g.player.pos.set(pi.x, pi.surface - 1.0, pi.z - 2); g.player.vy = 0; window.__step(20);
      const rec = tag => out.t.push({ tag, py: +g.player.pos.y.toFixed(2), cy: +g.cam.cam.position.y.toFixed(2), swim: !!g.player.swimming, under: !!g.player.underwater, uw: document.body.classList.contains('uwcam') });
      rec('surface'); I.down.add('KeyC'); for (let i = 0; i < 150; i++) { window.__step(1); if (i % 30 === 29) rec('dive' + i); } I.down.delete('KeyC'); window.__step(10, true); rec('bottom');
      return out; });
    await pg.screenshot({ path: `${OUT}/swim_bottom.png` });
    r.rise = await pg.evaluate(() => { const g = window.RTH, I = window.__I; I.down.add('Space'); window.__step(60); I.down.delete('Space'); window.__step(60, true); return { py: +g.player.pos.y.toFixed(2), cy: +g.cam.cam.position.y.toFixed(2), uw: document.body.classList.contains('uwcam') }; });
    await pg.screenshot({ path: `${OUT}/swim_surface.png` });
  } catch (e) { r.error = String(e).slice(0, 300); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.swim = r; console.log('SWIM', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'poolexit') { // owner 2026-12-10 8:07 AM PT: after the pool (and the Underground exit A) everything stayed "water" on the normal map
  const { ctx, pg, errs } = await boot('climb', { flags: { prologue: true, caveFound: 1 } }); const r = {};
  await pg.evaluate(() => window.__clearUI());
  const probe = (tag) => pg.evaluate((tag) => { const g = window.RTH, sc = window.RTH_G.scene, wm = sc.getMaterialByName('poolWater'), c = sc.fogColor;
    return { tag, fog: [+c.r.toFixed(3), +c.g.toFixed(3), +c.b.toFixed(3)], fd: +sc.fogDensity.toFixed(4), uw: document.body.classList.contains('uwcam'), under: !!g.player.underwater, swim: !!g.player.swimming,
      cave: !!(g.world.cave && g.world.cave.active), py: +g.player.pos.y.toFixed(2), cy: +g.cam.cam.position.y.toFixed(2), wa: wm ? wm.albedoColor.toHexString() : null, we: wm ? wm.environmentIntensity : null }; }, tag);
  const shot = async n => { try { await pg.screenshot({ path: `${OUT}/${n}.png`, timeout: 90000 }); } catch (e) { r.shotFail = (r.shotFail || []).concat(n); } };
  const lawn = () => pg.evaluate(() => { const g = window.RTH, pi = g.world.poolInfo; g.player.teleport(new BABYLON.Vector3(pi.x, 0, pi.z - 9), 0); g.player.vel.setAll(0); g.cam.yaw = 0; g.cam.pitch = 0.3; window.__step(40, true); window.__step(2, true); });
  const T = []; try {
    await lawn(); const base = await probe('base'); T.push(base);
    // 1) dive, surface, climb out
    await pg.evaluate(() => { const g = window.RTH, I = window.__I, pi = g.world.poolInfo; g.player.pos.set(pi.x, pi.surface - 1.0, pi.z - 2); g.player.vy = 0; window.__step(20, true);
      I.down.add('KeyC'); for (let i = 0; i < 150; i++) window.__step(1, i % 10 === 0); I.down.delete('KeyC'); window.__step(4, true); window.__step(2, true); });
    T.push(await probe('dive')); await shot('pool_under');
    await pg.evaluate(() => { const I = window.__I; I.down.add('Space'); for (let i = 0; i < 90; i++) window.__step(1, i % 10 === 0); I.down.delete('Space'); window.__step(30, true); window.__step(2, true); });
    T.push(await probe('surfaced'));
    await lawn(); T.push(await probe('climbedOut')); await shot('pool_out1');
    // 2) dive to the hidden passage, Underground, exit A (swim back up), climb out
    await pg.evaluate(() => { const g = window.RTH, pi = g.world.poolInfo; g.player.pos.set(pi.hole.x, pi.floor + 0.2, pi.hole.z + 0.4); g.player.vy = 0; for (let i = 0; i < 40; i++) window.__step(1, i % 10 === 0); window.__step(2, true); });
    T.push(await probe('atHole'));
    await pg.evaluate(async () => { const C = await import('/game/dev/js/cave.js'); const p = C.enterCave(window.RTH, 'A'); const t0 = Date.now(); while (!window.RTH.world.cave.active && Date.now() - t0 < 4000) await new Promise(r => setTimeout(r, 50)); await p; window.__step(30, true); window.__step(2, true); });
    T.push(await probe('inCave')); await shot('pool_cave');
    // walk off under the meadow (away from the pool's footprint), as a player does on the way to the Sanctum
    await pg.evaluate(() => { const g = window.RTH, cv = g.world.cave, n = cv.nodes.F || cv.nodes.H; const p = new BABYLON.Vector3(n.x + 3, 0, n.z + 3); p.y = cv.floorAt(p.x, p.z); g.player.teleport(p, 0); g.player.vel.setAll(0); for (let i = 0; i < 40; i++) window.__step(1, i % 5 === 0); window.__step(2, true);
      const a = cv.exits.find(e => e.id === 'A'); const q = new BABYLON.Vector3(a.x, 0, a.z); q.y = cv.floorAt(q.x, q.z); g.player.teleport(q, 0); g.player.vel.setAll(0); for (let i = 0; i < 40; i++) window.__step(1, i % 5 === 0); window.__step(2, true); });
    T.push(await probe('caveAtExitA'));
    await pg.evaluate(async () => { const C = await import('/game/dev/js/cave.js'); const g = window.RTH, ex = g.world.cave.exits.find(e => e.id === 'A'); await C.exitCave(g, ex); for (let i = 0; i < 20; i++) window.__step(1, i % 5 === 0); window.__step(2, true); });
    T.push(await probe('exitA'));
    await pg.evaluate(() => { const I = window.__I; I.down.add('Space'); for (let i = 0; i < 120; i++) window.__step(1, i % 10 === 0); I.down.delete('Space'); window.__step(30, true); window.__step(2, true); });
    T.push(await probe('exitA_surfaced'));
    await lawn(); T.push(await probe('climbedOut2')); await shot('pool_out2');
    // 3) dive again: the underwater look must still come on
    await pg.evaluate(() => { const g = window.RTH, I = window.__I, pi = g.world.poolInfo; g.player.pos.set(pi.x, pi.surface - 1.0, pi.z - 2); g.player.vy = 0; window.__step(20, true);
      I.down.add('KeyC'); for (let i = 0; i < 150; i++) window.__step(1, i % 10 === 0); I.down.delete('KeyC'); window.__step(4, true); window.__step(2, true); });
    T.push(await probe('dive2'));
    await lawn(); T.push(await probe('climbedOut3'));
    const same = (a, b) => a.fog.every((v, i) => Math.abs(v - b.fog[i]) < 0.01) && Math.abs(a.fd - b.fd) < 0.0005 && !a.uw && a.wa === b.wa && Math.abs(a.we - b.we) < 1e-6;
    const outs = T.filter(x => /^climbedOut/.test(x.tag));
    r.pass = { outNormal: outs.every(o => same(o, base)), diveShowsWater: T.filter(x => /^dive/.test(x.tag)).every(d => d.uw && d.fd > 0.05), caveFog: T.filter(x => /^(inCave|caveAtExitA)$/.test(x.tag)).every(x => x.fd > 0.03 && x.fd < 0.05 && !x.uw) };
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.t = T; r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8);
  for (const x of T) console.log('POOLEXIT', JSON.stringify(x)); console.log('POOLEXIT RESULT', JSON.stringify({ pass: r.pass, error: r.error, errors: r.errors })); res.poolexit = r; await ctx.close();
}
if (MODE === 'dialog') { // owner 2026-12-09 #9: NEXT / BACK / SKIP in the dialogue box and cutscenes (touch, mouse, keyboard, controller)
  const { ctx, pg, errs } = await boot('climb'); const r = {};
  await pg.evaluate(() => window.__clearUI());
  try {
    r.dlg = await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; const out = {}; const txt = () => document.getElementById('dText').textContent; const fin = () => { UI.advanceDialog && UI.typing && (clearInterval(UI.typing), UI.typing = null, document.getElementById('dText').textContent = UI._full); };
      let done = 0; UI.say('SHADOW MAN', 'Line one.', () => UI.say('SHADOW MAN', 'Line two.', () => UI.say('SHADOW MAN', 'Line three.', () => { done = 1; })));
      fin(); document.getElementById('dFwd').click(); fin(); document.getElementById('dFwd').click(); fin(); out.atThree = txt();
      document.getElementById('dBack').click(); out.back1 = txt(); document.getElementById('dBack').click(); out.back2 = txt(); out.backDisabled = document.getElementById('dBack').disabled;
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight', bubbles: true })); out.fwdKey = txt(); document.getElementById('dFwd').click(); out.live = txt(); out.doneBefore = done;
      document.getElementById('dFwd').click(); out.done = done; out.closed = document.getElementById('dialog').classList.contains('hidden');
      // skip: a 4-line chain finishes in one press, every callback runs
      let n = 0; UI.say('A', '1', () => { n++; UI.say('A', '2', () => { n++; UI.say('A', '3', () => { n++; UI.say('A', '4', () => { n++; }); }); }); });
      document.getElementById('dSkip').click(); await new Promise(r => setTimeout(r, 120)); out.skipCallbacks = n; out.skipClosed = document.getElementById('dialog').classList.contains('hidden');
      UI.say('SHADOW MAN', 'Back and next work with touch, mouse, keys and a controller.', () => {}); UI.say('SHADOW MAN', 'This is the second line. Tap NEXT or BACK.', () => {});
      return out; });
    await pg.evaluate(() => window.__step(2, true)); await pg.screenshot({ path: `${OUT}/dialog_desktop.png` });
    r.cut = await pg.evaluate(async () => { const { Cutscene } = await import('/game/dev/js/story.js'); const UI = (await import('/game/dev/js/ui.js')).UI; UI.closeDialog(); const g = window.RTH;
      const c = new Cutscene(g, [{ line: ['SHADOW MAN', 'Cut line one.'], waitAdv: true }, { line: ['THE GIRL', 'Cut line two.'], waitAdv: true }, { line: ['SHADOW MAN', 'Cut line three.'], waitAdv: true }]); const p = c.run(); window.__p = p;
      const tx = () => document.getElementById('csText').textContent; const out = {};
      for (let k = 0; k < 2; k++) { UI.csFinish(); UI.csNext(); window.__step(30); } UI.csFinish(); out.at3 = tx(); UI.csBack(); out.back = tx(); const i0 = c.i; window.__step(200); out.heldWhileReview = c.i === i0; UI.csNext(); out.fwd = tx(); return out; });
    await pg.evaluate(() => window.__step(2, true)); await pg.screenshot({ path: `${OUT}/dialog_cutscene.png` });
    await pg.evaluate(() => { window.RTH.cut && window.RTH.cut.skip(); window.__step(5); });
    // phone: touch device, the same box
    await pg.evaluate(async () => { const I = window.__I; I.setDevice && I.setDevice('touch'); document.body.classList.add('dev-touch'); const UI = (await import('/game/dev/js/ui.js')).UI; UI.say('SHADOW MAN', 'One more time on the phone layout.', () => {}); UI.say('SHADOW MAN', 'NEXT, BACK and SKIP fit beside your thumbs.', () => {}); window.__step(3, true); });
    await pg.waitForTimeout(400); await pg.screenshot({ path: `${OUT}/dialog_phone.png` });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.dialog = r; console.log('DIALOG', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'phonehud') { // owner 2026-12-09 #1: touch buttons small enough to fit, attacks on the bottom tray (800x360 Moto G landscape)
  const { ctx, pg, errs } = await boot(process.env.LESSON || 'climb', process.env.SAVE ? JSON.parse(process.env.SAVE) : null); const r = {};
  await pg.evaluate(() => window.__clearUI());
  r.rects = await pg.evaluate(async () => { const I = window.__I; I.setDevice('touch'); const UI = (await import('/game/dev/js/ui.js')).UI; UI.applyTouchLayout(); UI.applyTouchVisibility(); window.__step(12, true);
    const rc = e => { const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
    const out = {}; document.querySelectorAll('#touch .tctl').forEach(e => { if (!e.classList.contains('off')) out[e.dataset.id] = rc(e); }); out.hotbar = rc(document.getElementById('hotbar')); out.iconRow = rc(document.getElementById('iconRow')); out.vw = innerWidth; out.vh = innerHeight;
    const hb = out.hotbar; out.overlapHotbar = Object.entries(out).filter(([k, v]) => Array.isArray(v) && k !== 'hotbar' && k !== 'iconRow' && v[0] < hb[0] + hb[2] && v[0] + v[2] > hb[0] && v[1] < hb[1] + hb[3] && v[1] + v[3] > hb[1]).map(([k]) => k);
    out.offscreen = Object.entries(out).filter(([k, v]) => Array.isArray(v) && (v[0] < 0 || v[1] < 0 || v[0] + v[2] > innerWidth || v[1] + v[3] > innerHeight)).map(([k]) => k); return out; });
  await pg.screenshot({ path: `${OUT}/phone_hud.png` });
  if (process.env.FORGE) { await pg.evaluate(() => { const s = window.RTH.s; s.brokenBank = 120; s.inv = { forge_minor: 2, unlock_drumblast: 1 }; window.RTH.openForge('cards'); document.querySelector('[data-t="card:shockwave"]').click(); window.__step(1, true); }); await pg.waitForTimeout(700); await pg.screenshot({ path: `${OUT}/phone_forge.png` });
    await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; UI.closeModal(); window.RTH.paused = false; UI.say('SHADOW MAN', 'Phone check: the dialogue box sits above the tray.', () => {}); window.__step(2, true); }); await pg.waitForTimeout(300); await pg.screenshot({ path: `${OUT}/phone_dialog.png` }); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.phone = r; console.log('PHONE', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'systems') { // owner 2026-12-09 #2-#8: save v2 migration, Forge, Block, loot, progression/+2 rule, class choice, cards, NPC quests, Merchant
  const phone = !!process.env.PHONE; const { ctx, pg, errs } = await boot('climb'); const r = {};
  await pg.evaluate(() => window.__clearUI());
  try {
    r.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, I = window.__I, V = BABYLON.Vector3; const out = {};
      const F = await import('/game/dev/js/forge.js'), P = await import('/game/dev/js/progression.js'), C = await import('/game/dev/js/cards.js'), Lo = await import('/game/dev/js/loot.js');
      out.save = { v: s.v, block: s.block, cardLv: typeof s.cardLv, inv: typeof s.inv, npcq: !!s.npcq };
      // forge: success, fail, forge cards
      s.brokenBank = 300; const T = () => ({ type: 'card', id: 'shockwave', name: 'Shockwave', lv: C.cardLv(s, 'shockwave'), max: 10 });
      const ok = F.forgeAttempt(g, T(), [], () => 0); out.forgeOk = { ok: ok.ok, lv: C.cardLv(s, 'shockwave'), bank: s.brokenBank };
      const bad = F.forgeAttempt(g, T(), [], () => 0.999); out.forgeFail = { ok: bad.ok, chance: bad.chance, lv: C.cardLv(s, 'shockwave'), bank: s.brokenBank };
      C.addItem(s, 'forge_minor', 1); C.addItem(s, 'forge_perfect', 1); out.chanceWithCards = F.forgeChance(2, ['forge_minor', 'forge_perfect']);
      const withC = F.forgeAttempt(g, T(), ['forge_minor', 'forge_perfect'], () => 0.95); out.forgeCards = { ok: withC.ok, chance: withC.chance, lv: C.cardLv(s, 'shockwave'), invLeft: JSON.stringify(s.inv) };
      out.chances = [1, 2, 5, 10].map(l => F.forgeChance(l).total);
      const bt = { type: 'block', id: 'block', name: 'Block', lv: 1, max: 10 }; F.forgeAttempt(g, bt, [], () => 0); out.blockLv = s.block.lv; out.block1 = F.blockStats(1); out.block2 = F.blockStats(2);
      // block: hold R, take a melee and a magic hit (random fixed so no dodge)
      s.block.lv = 1; s.hearts = 5; const rnd = Math.random; Math.random = () => 0.5; I.down.add('KeyR'); window.__step(3);
      out.blocking = g.blocking; out.speedMul = +g.speedMul().toFixed(2); g.player.inv = 0; g.hurt(1, g.player.pos.add(new V(1, 0, 0)), 'melee'); out.afterMelee = +s.hearts.toFixed(3); g.player.inv = 0; g.hurt(1, g.player.pos.add(new V(1, 0, 0)), 'magic'); out.afterMagic = +s.hearts.toFixed(3);
      Math.random = () => 0.01; g.player.inv = 0; g.hurt(1, g.player.pos, 'melee'); out.afterDodge = +s.hearts.toFixed(3); Math.random = rnd;
      window.__step(2, true); out.bubble = !!BABYLON.EngineStore.LastCreatedScene.getMeshByName('blockBubble')?.isEnabled();
      I.down.delete('KeyR'); window.__step(3); out.unblocked = !g.blocking; s.hearts = 5;
      // loot: a mob that drops everything (random 0)
      const { Enemy } = await import('/game/dev/js/entities.js'); const e = new Enemy('gloomling', g.player.pos.add(new V(2, 0, 0))); g.enemies.push(e);
      const xp0 = s.xp + s.level * 1000; Math.random = () => 0; e.die(g); Math.random = rnd; out.dropKinds = g.pickups.items.map(i => i.kind).sort().join(',');
      for (let k = 0; k < 120; k++) { for (const it of g.pickups.items) { it.base.copyFrom(g.player.pos.add(new V(0, 0.6, 0))); it.vel = null; } window.__step(1); }
      out.afterLoot = { mpotions: s.mpotions, inv: JSON.stringify(s.inv), aviators: s.gear.lv.aviators, crystalbow: s.weapons.crystalbow, left: g.pickups.items.length };
      // progression
      out.xp = [1, 2, 3, 10].map(l => P.xpNeeded(l)); out.rec = [1, 2, 3, 10, 41, 42, 123, 369].map(n => [n, P.recLevel(n), P.gateLevel(n)]);
      s.level = 1; out.gateTrain = P.gateCheck(g, 1); s.level = 3; out.gateTrainOk = P.gateCheck(g, 1); out.gate50 = P.gateCheck(g, 50);
      // new cards: Drum Blast (area), Note Storm (mana), Lightning mana
      C.giveCard(s, 'drumblast'); g.cool.drumblast = 0; g.useCard('drumblast'); out.drumCd = +(g.cool.drumblast || 0).toFixed(2);
      C.giveCard(s, 'harmony'); g.useCard('harmony'); out.shieldT = +(g.shieldT || 0).toFixed(2); g.player.inv = 0; const h0 = s.hearts; g.hurt(1, g.player.pos, 'magic'); out.shieldBlocked = s.hearts === h0; g.shieldT = 0;
      s.cardLv.drumblast = 4; out.drumCdLv4 = +C.cardCd(s, 'drumblast').toFixed(2); out.drumMulLv4 = C.cardMul(s, 'drumblast');
      // Merchant forge cards
      s.syn = 200; const inv0 = (s.inv.forge_major || 0); g.merchantAction('fcard:forge_major'); out.merchant = { syn: s.syn, major: (s.inv.forge_major || 0) - inv0 }; g.merchantAction('item:mpotion'); out.mpotionBuy = s.mpotions;
      // NPC quest: the Wanderer's chain
      s.flags.wanderer = 1; s.flags.rangeDone = 1; const UI = (await import('/game/dev/js/ui.js')).UI;
      g.story.npcq.talk(); UI.advanceDialog(true); UI.advanceDialog(true); out.npcAct = JSON.stringify(s.npcq.act.train || null); out.drops = (g.questDrops || []).map(q => q.mob + ':' + q.item);
      C.addItem(s, 'q_wisp', 3); const fm0 = s.inv.forge_minor || 0; g.story.npcq.talk(); UI.advanceDialog(true); UI.advanceDialog(true); out.npcStep = s.npcq.step.train; out.npcReward = (s.inv.forge_minor || 0) - fm0; UI.closeDialog();
      out.journal = g.questLines().slice(-2).map(q => q.t);
      // class choice: reach level 10
      s.level = 9; s.xp = 0; s.flags.classAsked = 0; g.addXP(P.xpNeeded(9) + 1); out.level = s.level;
      return out; });
    await pg.waitForTimeout(2600); await pg.evaluate(() => window.__step(2, true));
    r.classModal = await pg.evaluate(() => document.getElementById('panel').textContent.includes('Choose your class'));
    await pg.screenshot({ path: `${OUT}/sys_class.png` });
    r.cls = await pg.evaluate(() => { document.querySelector('[data-cls=ranger]').click(); document.getElementById('clsGo').click(); const s = window.RTH.s; return { cls: s.cls, volley: s.cards.includes('volley'), starbow: !!s.weapons.starbow, weapon: s.weapon }; });
    await pg.evaluate(() => { window.RTH.openForge('cards'); }); await pg.evaluate(() => { document.querySelector('[data-t="card:shockwave"]').click(); window.__step(1, true); }); await pg.screenshot({ path: `${OUT}/sys_forge.png` });
    await pg.evaluate(() => { document.querySelector('[data-fc="+forge_major"]')?.click(); window.__step(1, true); }); await pg.screenshot({ path: `${OUT}/sys_forge_card.png` });
    r.forgeClick = await pg.evaluate(() => { const b = document.getElementById('fgGo'); b && b.click(); return document.getElementById('fgMsg').textContent; });
    await pg.evaluate(() => { document.querySelector('[data-tab=pouch]').click(); window.__step(1, true); }); await pg.screenshot({ path: `${OUT}/sys_pouch.png` });
    await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; UI.closeModal(); window.RTH.paused = false; UI.openMerchant('items'); window.__step(1, true); }); await pg.screenshot({ path: `${OUT}/sys_merchant.png` });
    await pg.evaluate(async () => { const UI = (await import('/game/dev/js/ui.js')).UI; UI.closeModal(); window.RTH.paused = false; window.__I.down.add('KeyR'); window.__step(4, true); });
    await pg.screenshot({ path: `${OUT}/sys_block_hud.png` });
    r.hudForgeBtn = await pg.evaluate(() => { window.__I.down.delete('KeyR'); window.__step(2); const b = document.getElementById('btnForge'); const rc = b.getBoundingClientRect(); return [Math.round(rc.left), Math.round(rc.top), b.offsetParent !== null]; });
  } catch (e) { r.error = String(e).slice(0, 500); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.systems = r; console.log('SYSTEMS', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'grind') { // owner 2026-12-09 #5 #7: NPC giver on a level, hunt quest, camp respawn, +2 gate on the next level
  const n = +(process.env.LEVEL || 6);
  const save = { area: 'level', trainingDone: true, level: 1, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { ['r' + Math.ceil(n / 41)]: 1, [n]: 1 }, travel: {}, items: {}, whale: 0 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, w = g.world, V = BABYLON.Vector3; const UI = (await import('/game/dev/js/ui.js')).UI; const out = {};
      const giver = g.interactables.find(i => i.id === 'npcq'); out.giver = !!giver; out.respawnTracked = (w.respawns || []).length;
      if (giver) { g.player.teleport(giver.pos.add(new V(1, 0, 0)), 0); window.__step(5); giver.action(); UI.advanceDialog(true); UI.advanceDialog(true); out.act = JSON.stringify(s.npcq.act['r' + w.levelSpec.realm] || null); }
      const a = s.npcq.act['r' + w.levelSpec.realm]; const xp0 = s.xp + s.level * 1000;
      for (const e of g.enemies.slice()) if (e.alive && (!a || e.kind === a.mob)) e.die(g);
      window.__step(5); out.have = a ? a.have : null; out.xpGain = (s.xp + s.level * 1000) - xp0; out.level = s.level;
      // respawn: walk far away, wait 46 s of game time
      const R = w.respawns || []; const dead = R.filter(x => !x.e.alive).length; g.player.teleport(w.layout.exit.clone ? w.layout.exit.clone() : w.layout.exit, 0);
      window.__step(60 * 47); out.respawned = R.filter(x => x.e.alive && x.e.respawned).length; out.deadBefore = dead;
      // gate: player level 1 finishing this level -> next level blocked
      s.level = 1; g.world.goal.met = true; w.exit.setOpen(true); w.quests.forEach(q => { q.done = () => true; }); out.gateNext = JSON.stringify(g.levelGate(w.levelSpec.n + 1));
      return out; });
    r.exitTry = await pg.evaluate(async () => { const g = window.RTH; const it = g.interactables.find(i => i.id === 'exit'); g.player.teleport(g.world.layout.exit, 0); it.action(); await new Promise(r => setTimeout(r, 9000)); return { stillHere: g.world.levelSpec.n, exitBack: !!g.interactables.find(i => i.id === 'exit'), retry: !!g.interactables.find(i => i.id === 'lvRetry'), dlg: document.getElementById('dText').textContent.slice(0, 160) }; });
    await pg.evaluate(() => window.__step(2, true)); await pg.screenshot({ path: `${OUT}/grind_gate.png` });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.grind = r; console.log('GRIND', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'meadowvisit') { // 2026-12-09 finale softlock: Level 0 revisit from the Pink Whale (GPU rule: one meadow, freed on leave) + the heart requirement
  const n = +(process.env.LEVEL || 369);
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { ['r' + Math.ceil(n / 41)]: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI()); await pg.evaluate(r => { window.__ROUNDS = r; }, !!process.env.ROUNDS);
    r.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const H = await import('/game/dev/js/hearts.js'); const out = {}; const process = { env: { ROUNDS: window.__ROUNDS } };
      const count = () => ({ meshes: BABYLON.EngineStore.LastCreatedScene.meshes.length, meadowGrounds: BABYLON.EngineStore.LastCreatedScene.meshes.filter(m => m.name === 'meadow_ground').length, world: g.world.name, mats: BABYLON.EngineStore.LastCreatedScene.materials.length });
      window.__step(10, true); out.before = count(); out.psLevel = window.RTH_perfStats(); out.need = H.heartStatus(s).need; out.areas = H.heartAreas().length;
      // the map offers the meadow
      g.openWorldMap(); out.mapButton = !!document.querySelector('[data-meadow]'); document.querySelector('[data-meadow]').click();
      for (let k = 0; k < 200 && !(g.world && g.world.name === 'meadow' && g.world.visitRet); k++) await sleep(100); await sleep(3000);
      for (let k = 0; k < 40 && (g.cut || document.querySelector('#card:not(.hidden)')); k++) { if (g.cut) g.cut.skip(); window.__step(2); await sleep(80); }
      out.inMeadow = count(); out.cave = !!(g.world.cave); out.visit = !!g.world.visitRet; out.lesson = g.story.lesson ? g.story.lesson.id : null;
      const ids = g.pickups.items.filter(it => it.kind === 'broken' && it.id).map(it => it.id); out.meadowPickupIds = ids.length; out.idsMatch = ids.every(id => H.MEADOW_HEART_IDS.includes(id)) && ids.length === H.MEADOW_HEART_IDS.length;
      out.interacts = ['whale', 'meadowPortal', 'merchant'].map(k => !!g.interactables.find(i => i.id === k));
      // pick up one heart, save: the save keeps the level area + the level spot
      const it = g.pickups.items.find(x => x.kind === 'broken'); g.onPickup(it); out.collected = !!s.collected[it.id];
      g.player.teleport(new BABYLON.Vector3(3, 0, 3)); g.save(); const sv = JSON.parse(localStorage.getItem('rth3_save_v1')); out.saved = { area: sv.area, cur: sv.lvl.cur, pos: sv.pos && [Math.round(sv.pos.x), Math.round(sv.pos.z)], col: !!sv.collected[it.id] };
      window.__step(30, true); out.ps = window.RTH_perfStats();
      // the guard: everything but the meadow hearts -> message names the meadow; all -> no block
      for (const a of H.heartAreas()) if (a.key !== 'meadow') for (const id of a.ids) s.collected[id] = 1;
      const st = H.heartStatus(s); out.missingText = H.missingText(st); s.brokenTotal = 999999; out.oldCountWouldPass = s.brokenTotal >= st.need;
      for (const id of H.MEADOW_HEART_IDS) s.collected[id] = 1; out.allHave = H.heartStatus(s).have === H.heartStatus(s).need;
      // leave: map -> the level again
      g.openWorldMap(); const b = document.querySelector(`[data-go="${g.s.lvl.cur}"]`); b.click();
      for (let k = 0; k < 200 && !(g.world && g.world.levelSpec); k++) await sleep(100); await sleep(2500);
      for (let k = 0; k < 40 && g.cut; k++) { g.cut.skip(); window.__step(2); await sleep(80); }
      window.__step(10, true); out.after = count(); out.psAfter = window.RTH_perfStats(); out.visitGone = !g.world.visitRet;
      if (process.env.ROUNDS) { const texSet = () => new Map(BABYLON.EngineStore.LastCreatedScene.textures.filter(t => !t.isRenderTarget && t.getSize).map(t => [t.uniqueId, t.name + ':' + t.getSize().width])); const t1 = texSet();
        for (let k = 0; k < 2; k++) { await g.enterMeadow(); await sleep(1500); for (let j = 0; j < 30 && g.cut; j++) { g.cut.skip(); window.__step(2); await sleep(50); } await g.enterLevel(g.s.lvl.cur, false); await sleep(1500); for (let j = 0; j < 30 && g.cut; j++) { g.cut.skip(); window.__step(2); await sleep(50); } window.__step(10, true); out['round' + (k + 2)] = Object.assign(count(), { texMB: +window.RTH_perfStats().texMB.toFixed(1) }); }
        const t2 = texSet(); out.newTex = [...t2].filter(([k]) => !t1.has(k)).map(([, v]) => v).slice(0, 30); out.goneTex = [...t1].filter(([k]) => !t2.has(k)).length; }
      return out; });
    await pg.evaluate(() => window.__step(2, true)); await pg.screenshot({ path: `${OUT}/back_in_level.png` });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.meadowvisit = r; console.log('MEADOWVISIT', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'grovenight') { // 2026-12-09: Level 2 grove must not stall at night (night mobs are not the grove's creatures)
  const save = { area: 'realm1', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: false } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.name === 'realm1' && window.RTH.interactables.find(i => i.id === 'grove'), null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const g = window.RTH, dn = g.dayNight, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = {}; const grove = () => g.interactables.find(i => i.id === 'grove');
      out.lvl2Mobs = g.enemies.length; out.enabledWithMobs = grove().enabled();
      for (const e of g.enemies.slice()) if (e.alive) e.die(g); window.__step(30);
      window.RTH_dn.setTime('night'); window.__step(5); dn.spawnT = 0; dn.updateNight(1, 'night'); dn.spawnT = 0; dn.updateNight(1, 'night'); window.__step(2);
      out.nightMobs = g.enemies.filter(e => e.alive && e.night).length; out.otherMobs = g.enemies.filter(e => e.alive && !e.night).length;
      out.enabledAtNight = grove().enabled(); g.player.teleport(grove().pos.clone()); grove().action(); await sleep(400); for (let k = 0; k < 40 && (g.cut); k++) { g.cut.skip(); window.__step(2); await sleep(50); }
      out.cleared = !!g.s.realm1.level2Cleared; return out; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.grovenight = r; console.log('GROVENIGHT', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'netevents') { // 2026-12-09: one module per online event (no double "Which progress?" dialog / toast)
  const { ctx, pg, errs } = await boot('move', null); const r = {};
  try {
    await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const { Net } = await import('/game/dev/js/online.js'); const sleep = ms => new Promise(r => setTimeout(r, ms)); const out = {};
      const sm = { level: 3, area: 'x', at: 0, hearts: 1 }; const ch = () => ({ choose: { cloud: sm, local: sm, pick: async () => {} } });
      const dialogs = () => ({ gate: document.querySelectorAll('.ag-choose').length, ui: document.querySelectorAll('#rxAcct [data-pick]').length > 0 && getComputedStyle(document.getElementById('rxAcct')).display !== 'none' ? 1 : 0 });
      const toasts = t => [...document.querySelectorAll('.rx-toast, #toast, .toast')].filter(e => e.textContent.includes(t)).length;
      Net.gateUp = true; Net.emit(ch()); await sleep(300); out.gateUp = dialogs(); Net.emit({ toast: 'TOAST-A' }); await sleep(200); out.toastA = toasts('TOAST-A');
      document.querySelectorAll('.ag-choose').forEach(e => e.remove());
      Net.gateUp = false; Net.emit(ch()); await sleep(300); out.gateDown = dialogs(); Net.emit({ toast: 'TOAST-B' }); await sleep(200); out.toastB = toasts('TOAST-B');
      return out; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.netevents = r; console.log('NETEVENTS', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'levelchain') { // 2026-12-09 GPU rule: walk Level 3 -> 4 -> 5 -> 4 (Pink Whale) and watch textures / materials / meshes
  const n = +(process.env.LEVEL || 3);
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n + 3, done: {}, intro: { r1: 1, 3: 1, 4: 1, 5: 1, 6: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = [];
      const snap = () => { window.__step(10, true); const sc = BABYLON.EngineStore.LastCreatedScene, ps = window.RTH_perfStats(); return { lvl: g.world.levelSpec && g.world.levelSpec.n, meshes: sc.meshes.length, mats: sc.materials.length, tex: sc.textures.length, texMB: +ps.texMB.toFixed(1), tris: ps.tris }; };
      out.push(snap()); for (const n of [4, 5, 4, 3]) { await g.enterLevel(n, true); await sleep(1200); for (let j = 0; j < 40 && g.cut; j++) { g.cut.skip(); window.__step(2); await sleep(50); } out.push(snap()); }
      return out; });
    await pg.evaluate(() => window.__step(2, true)); await pg.screenshot({ path: `${OUT}/chain_end.png` });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.levelchain = r; console.log('LEVELCHAIN', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'extras') { // 2026-12-16 (owner log 158 part 5): code SYNTIENT (the studio room) + code ENCORE (final performance replay from the whale map)
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true, finished: 1 }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 20, max: 369, done: {}, intro: { 20: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)), out = {}; out.p0 = [g.player.pos.x, g.player.pos.z].map(v => +v.toFixed(1)); out.msg = g.enterCode('SYNTIENT'); await sleep(1500);
      out.open = !!g._syntient; out.y = +g.player.pos.y.toFixed(2); out.notes = g.interactables.filter(i => /^stNote/.test(i.id)).length; out.leave = !!g.interactables.find(i => i.id === 'stLeave'); window.__step(60, true); const sc = window.RTH_G.scene, f = sc.getMeshByName('stFloor'), cam = sc.activeCamera; cam.computeWorldMatrix(true); out.dbg = { en: f && f.isEnabled(), vis: f && f.isVisible, pos: f && f.getAbsolutePosition().asArray().map(v => +v.toFixed(1)), cam: cam.globalPosition.asArray().map(v => +v.toFixed(1)), active: sc.getActiveMeshes().data.filter(m => m && /^st/.test(m.name)).length, inF: f && f.isInFrustum(sc.frustumPlanes || [])}; return out; });
    await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { window.RTH_G.scene.render(); requestAnimationFrame(() => r()); }))); await pg.screenshot({ path: `${OUT}/syntient_room.png` });
    r.b = await pg.evaluate(async () => { const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)), out = {}; g.interactables.find(i => i.id === 'stNote0').action(); await sleep(300); out.say = (document.body.innerText.match(/late father[^.]*/) || [''])[0]; for (let k = 0; k < 6; k++) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape' })); await sleep(80); }
      g.interactables.find(i => i.id === 'stLeave').action(); await sleep(300); out.closed = !g._syntient; out.back = [g.player.pos.x, g.player.pos.z].map(v => +v.toFixed(1)); out.roomGone = !window.RTH_G.scene.getMeshByName('stDesk');
      out.encMsg = g.enterCode('ENCORE'); const LF = await import('/game/dev/js/levels-flow.js'); LF.openWorldMap(); await sleep(400); const b = document.querySelector('[data-encore]'); out.encBtn = !!b; if (b) b.click(); return out; });
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec && window.RTH.world.levelSpec.n === 1003, null, { timeout: 120000 });
    r.c = await pg.evaluate(async () => { const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)), out = {}; for (let k = 0; k < 120 && !(g.cut && g.cut.cur && g.cut.cur.dur === 9999); k++) { if (g.cut && g.cut.cur && g.cut.cur.line && g.cut.t > 0.5) g.cut.advance(); window.__step(10); await sleep(60); }
      out.encoreShow = !!(g.cut && g.cut.cur && g.cut.cur.dur === 9999); const { UI } = await import('/game/dev/js/ui.js'); out.dbg = { state: g.state, paused: g.paused, mo: UI.modalOpen && UI.modalOpen(), encDbg: g._encDbg, perf: g._perfStage, cut: !!g.cut, enc: g._encore, perform: !!g.interactables.find(i => i.id === 'perform'), stage: !!g._stage, modal: !!document.querySelector('.modal.open, #modal.open'), lvl: g.world.levelSpec.n, txt: document.body.innerText.slice(0, 200) }; const { Audio } = await import('/game/dev/js/audio.js'); out.track = Audio.current && Audio.current.id === Audio.list.endingTrackId; return out; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.extras = r; console.log('EXTRAS', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'wardrobe') { // 2026-12-16 (README 160): outfit codes -> Wardrobe looks on LIL SYNN (sheen + small pieces, model untouched), ACOUSTIC mode
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 20, max: 369, done: {}, intro: { 20: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = { looks: {} };
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const g = window.RTH, out = {}; const a = g.player.a; out.verts0 = a.meshes.reduce((n, m) => n + m.getTotalVertices(), 0);
      for (const c of ['GALAXY', 'CROWN', 'STAGELIGHTS', 'SHADOWHUNTER', 'LILLEGEND', 'JARRED']) g.enterCode(c);
      out.unlocked = (g.s.unlocks && g.s.unlocks.costume || []).slice(); const mt = a.meshes.find(m => m.material && m.material.sheen).material; out.sheen0 = mt.sheen.isEnabled; return out; });
    for (const id of ['galaxy', 'royalgold', 'stagelights', 'shadowhunter', 'lillegend', 'studio', 'fresno']) {
      r.looks[id] = await pg.evaluate(async id => { const g = window.RTH; const { Rewards } = await import('/game/dev/js/rewards.js'); const rw = Rewards.st(); rw.costume = id; Rewards.syncLook();
        const cam = window.RTH_G.scene.activeCamera; const p = g.player.pos; const yaw = Math.atan2(cam.position.x - p.x, cam.position.z - p.z); g.player.a.setYaw(yaw); window.__step(20, true);
        const a = g.player.a; const mt = a.meshes.find(m => m.material && m.material.sheen).material; return { worn: !!(Rewards.look && Rewards.look.id === id), sheen: mt.sheen.isEnabled, kids: Rewards.look ? Rewards.look.root.getChildMeshes().length + Rewards.look.hn.getChildMeshes().length : 0, verts: a.meshes.reduce((n, m) => n + m.getTotalVertices(), 0) }; }, id);
      await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { window.RTH_G.scene.render(); requestAnimationFrame(() => r()); }))); await pg.screenshot({ path: `${OUT}/look_${id}.png` });
    }
    r.b = await pg.evaluate(async () => { const g = window.RTH; const { Rewards } = await import('/game/dev/js/rewards.js'); Rewards.st().costume = null; Rewards.syncLook(); const out = {};
      const mt = g.player.a.meshes.find(m => m.material && m.material.sheen).material; out.sheenAfter = mt.sheen.isEnabled; out.lookGone = !Rewards.look;
      const { Audio } = await import('/game/dev/js/audio.js'); out.ac0 = !!Audio.acoustic; out.acMsg = g.enterCode('ACOUSTIC'); out.ac1 = !!Audio.acoustic; out.pool = Audio.list ? Audio.pool().map(t => t.title) : null; g.enterCode('ACOUSTIC'); out.ac2 = !!Audio.acoustic; return out; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.wardrobe = r; console.log('WARDROBE', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'chase') { // 2026-12-16 (owner log 158): Shadow City guardian (Level 144): the chase (Neon Ride vs the shade car), then the rooftop duel
  const n = +(process.env.LEVEL || 144);
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: n, max: n, done: {}, intro: { r4: 1, [n]: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)), out = {}; g.cheats.GODMODE = true; out.level = g.world.levelSpec.n; out.obj = g.world.levelSpec.obj;
      const it = g.interactables.find(i => i.id === 'boss'); out.hasBoss = !!it; it.action(); for (let k = 0; k < 200 && !g._chase; k++) { if (g.cut) g.cut.skip(); window.__step(5); await sleep(20); }
      out.chase = !!g._chase; const { Rewards } = await import('/game/dev/js/rewards.js'); out.driving = Rewards.mounted() && Rewards.mountId; window.__step(60); out.carMoved = +g._chase.car.root.position.length().toFixed(1);
      // lose once: run out the clock far behind
      g._chase.finish('lost'); await sleep(300); out.restarted = !!g._chase;
      window.__step(30); const c = g._chase.car.root.position; g.player.teleport(new BABYLON.Vector3(c.x, 0, c.z - 5), 0); window.__step(2, true); return out; });
    await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { window.RTH_G.scene.render(); requestAnimationFrame(() => r()); }))); await pg.screenshot({ path: `${OUT}/chase_drive.png` });
    r.b = await pg.evaluate(async () => { const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)), out = {}; let k = 0;
      for (; k < 600 && g._chase; k++) { const c = g._chase.car.root.position; g.player.pos.set(c.x, g.world.groundAt(c.x, c.z - 4), c.z - 4); window.__step(3); if (k % 20 === 0) await sleep(5); }
      out.caughtSteps = k; out.caught = !g._chase; for (let q = 0; q < 300 && !g.boss; q++) { if (g.cut) g.cut.skip(); window.__step(5); await sleep(15); }
      out.boss = !!g.boss; const roof = window.RTH_G.scene.getMeshByName('roofBlock'); out.roof = !!roof; out.playerY = +g.player.pos.y.toFixed(2); out.groundBelow = +g.world.height(g.player.pos.x, g.player.pos.z).toFixed(2); out.guardY = g._guardian && +g._guardian.pivot.position.y.toFixed(2); window.__step(20, true); return out; });
    await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { window.RTH_G.scene.render(); requestAnimationFrame(() => r()); }))); await pg.screenshot({ path: `${OUT}/chase_roof.png` });
    r.c = await pg.evaluate(async () => { const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)), out = {}; const b = g.boss;
      for (let k = 0; k < 8 && b.state !== 'done'; k++) { b.state = 'stagger'; b.stagger = 5; b.hp = 0.5; b.onHit(5, {}); window.__step(100); await sleep(20); }
      for (let q = 0; q < 120 && g.cut; q++) { g.cut.skip(); window.__step(5); await sleep(15); } await sleep(300);
      out.done = !!g.s.lvl.done[g.world.levelSpec.n]; out.roofGone = !window.RTH_G.scene.getMeshByName('roofBlock'); out.playerY = +g.player.pos.y.toFixed(2); out.ground = +g.world.height(g.player.pos.x, g.player.pos.z).toFixed(2); out.exitOpen = !!g.world.exit.open; return out; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.chase = r; console.log('CHASE', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'headliner') { // 2026-12-16 (owner log 158): 1003 The Hidden Concert Stage (code HEADLINER): stage + crowd, Perform -> set list -> show -> done
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 1003, max: 40, done: {}, intro: { 1003: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const g = window.RTH, sc = window.RTH_G.scene, out = {}; out.code = g.enterCode('HEADLINER'); out.level = g.world.levelSpec.n; out.name = g.world.levelSpec.name; out.stage = !!sc.getMeshByName('stageDeck'); out.crowd = !!sc.getMeshByName('crowdStick'); out.goal = g.world.goal.text; out.perform = !!g.interactables.find(i => i.id === 'perform'); out.enemies = g.enemies.filter(e => e.alive).length;
      const st = g._stage.root.position; g.player.teleport(new BABYLON.Vector3(st.x, 0, st.z - 9), 0); window.__step(30); return out; });
    await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { window.RTH_G.scene.render(); requestAnimationFrame(() => r()); }))); await pg.screenshot({ path: `${OUT}/headliner_venue.png` });
    r.b = await pg.evaluate(async () => { const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)), out = {}; g.interactables.find(i => i.id === 'perform').action(); await sleep(400);
      const btns = document.querySelectorAll('[data-hsong]'); out.setList = btns.length; if (btns[0]) btns[0].click(); await sleep(300);
      let k = 0; for (; k < 400 && !(g.cut && g.cut.cur && g.cut.cur.dur === 9999 && g.cut.t > 3); k++) { if (g.cut && g.cut.cur && g.cut.cur.line && g.cut.t > 0.5) g.cut.advance(); window.__step(10); await sleep(15); }
      out.inSong = !!(g.cut && g.cut.cur && g.cut.cur.dur === 9999); window.__step(2, true); return out; });
    await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { window.RTH_G.scene.render(); requestAnimationFrame(() => r()); }))); await pg.screenshot({ path: `${OUT}/headliner_show.png` });
    r.c = await pg.evaluate(async () => { const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)), out = {}; let k = 0;
      for (; k < 3000 && g.cut; k++) { window.__step(6); if (k % 50 === 0) await sleep(5); } out.cutOver = !g.cut; await sleep(200); out.done = !!(g.s.lvl.done && g.s.lvl.done[1003]); out.toast = (document.querySelector('#toasts') || {}).textContent; out.performAgain = !!g.interactables.find(i => i.id === 'perform'); out.playerOnDeck = +(g.player.pos.y - g._stage.top).toFixed(2); return out; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.headliner = r; console.log('HEADLINER', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'concert') { // 2026-12-16 (owner log 158): the finale concert stage + the heart song (README row 38). Plays the finale with the cutscenes
  // ADVANCED (not skipped) from the Dragon's defeat: the stage is built, LIL SYNN stands on its deck, the song step holds (music is
  // blocked here, so the 24 s fallback ends it), then the credits. Screenshots: concert_stage.png (lights up), concert_wide.png.
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 369, max: 369, done: {}, intro: { r9: 1, 369: 1 }, travel: {}, items: {}, whale: 1 } };
    const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.hs = await pg.evaluate(async () => { const g = window.RTH; const HS = await import('/game/dev/js/heartsong.js'); const H = await import('/game/dev/js/hearts.js'); const out = {};
      const s0 = { collected: {} }; out.bars0 = HS.heartSongBars(s0).bars; const ids = H.heartAreas().flatMap(a => a.ids); out.need = ids.length;
      const half = { collected: {} }; ids.slice(0, Math.floor(ids.length / 2)).forEach(id => half.collected[id] = 1); out.barsHalf = HS.heartSongBars(half).bars;
      const all = { collected: {} }; ids.forEach(id => all.collected[id] = 1); out.barsAll = HS.heartSongBars(all).bars; out.BARS = HS.BARS;
      g.pause(); await new Promise(r => setTimeout(r, 200)); document.getElementById('pHSong').click(); await new Promise(r => setTimeout(r, 300));
      out.modal = (document.querySelector('.hsong-count') || {}).textContent; out.strip = document.querySelectorAll('.hsong-bars i').length; return out; });
    await pg.screenshot({ path: `${OUT}/heartsong_modal.png` });
    await pg.evaluate(() => { document.getElementById('hsBack').click(); window.RTH.resume(); });
    r.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const H = await import('/game/dev/js/hearts.js'); const out = { order: [] }; g.cheats.GODMODE = true;
      g.toTitle = () => { window.__toTitle = (window.__toTitle || 0) + 1; };
      const skipCuts = async () => { for (let k = 0; k < 80; k++) { if (g.cut) g.cut.skip(); window.__step(2); await sleep(25); } };
      for (const a of H.heartAreas()) for (const id of a.ids) s.collected[id] = 1;
      const it = () => g.interactables.find(i => i.id === 'boss'); it().action(); await sleep(400); await skipCuts();
      let b = g.boss; for (let k = 0; k < 10 && b.state !== 'done'; k++) { b.state = 'stagger'; b.stagger = 5; b.hp = 0.5; b.onHit(5, {}); window.__step(100); await sleep(20); }
      await sleep(500); await skipCuts(); await sleep(800); await skipCuts();
      b = g.boss; out.order.push(b && b.name);
      for (let k = 0; k < 8 && b.state !== 'done'; k++) { b.state = 'stagger'; b.stagger = 5; b.hp = 0.5; b.onHit(5, {}); window.__step(100); await sleep(20); }
      // from here ADVANCE (tap) through the cutscenes until the stage is up and the lights have risen
      const sc = window.RTH_G.scene; let t = 0;
      for (; t < 400 && !(sc.getMeshByName('stageDeck') && g.cut && g.cut.cur && g.cut.cur.dur === 9999 && g.cut.t > 3); t++) { if (g.cut && g.cut.cur && g.cut.cur.line && g.cut.t > 0.5) g.cut.advance(); window.__step(10); await sleep(15); }
      out.stage = !!sc.getMeshByName('stageDeck'); out.inSong = !!(g.cut && g.cut.cur && g.cut.cur.dur === 9999);
      const w = g.world, p = g.player.pos; out.playerY = +p.y.toFixed(2); out.groundY = +w.groundAt(p.x, p.z, p.y + 1).toFixed(2); out.terrainY = +w.height(p.x, p.z).toFixed(2); const st = g._stage; out.stageTop = st && +st.top.toFixed(2); out.stageXZ = st && [+st.root.position.x.toFixed(1), +st.root.position.z.toFixed(1)]; out.pXZ = [+p.x.toFixed(1), +p.z.toFixed(1)]; out.actorXZ = [+g.player.a.pivot.position.x.toFixed(1), +g.player.a.pivot.position.y.toFixed(2), +g.player.a.pivot.position.z.toFixed(1)]; out.ov = w.groundOverrides.length; window.__step(2, true); sc.activeCamera.computeWorldMatrix(true); const cp = sc.activeCamera.globalPosition; out.cam = [cp.x, cp.y, cp.z].map(v => +v.toFixed(1)); out.near = sc.meshes.filter(m => m.isEnabled() && m.isVisible && m.getBoundingInfo && m.getBoundingInfo().boundingSphere && BABYLON.Vector3.Distance(m.getBoundingInfo().boundingSphere.centerWorld, cp) < m.getBoundingInfo().boundingSphere.radiusWorld + 1.5).map(m => m.name).slice(0, 12); out.girl = g.actors.GIRL.pivot.isEnabled(); out.girlXZ = [+g.actors.GIRL.pivot.position.x.toFixed(1), +g.actors.GIRL.pivot.position.z.toFixed(1)];
      window.__step(20, true); return out; });
    await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { window.RTH_G.scene.render(); requestAnimationFrame(() => r()); }))); await pg.screenshot({ path: `${OUT}/concert_stage.png` });
    await pg.evaluate(() => { const g = window.RTH, B = BABYLON, st = g._stage, c = window.RTH_G.scene.activeCamera, p = st.root.position; c.position.set(p.x + 25, p.y + 22, p.z - 30); c.setTarget(new B.Vector3(p.x, p.y + 1, p.z)); window.RTH_G.scene.render(); });
    await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { const g = window.RTH, B = BABYLON, st = g._stage, c = window.RTH_G.scene.activeCamera, p = st.root.position; c.position.set(p.x + 25, p.y + 22, p.z - 30); c.setTarget(new B.Vector3(p.x, p.y + 1, p.z)); window.RTH_G.scene.render(); requestAnimationFrame(() => r()); }))); await pg.screenshot({ path: `${OUT}/concert_wide.png` });
    await pg.evaluate(() => { const st = window.RTH._stage; st.root.setEnabled(false); window.__step(1, true); }); await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { window.RTH_G.scene.render(); requestAnimationFrame(() => r()); }))); await pg.screenshot({ path: `${OUT}/concert_nostage.png` });
    await pg.evaluate(() => { const sc = window.RTH_G.scene; sc.meshes.filter(m => m.name === 't').forEach(m => m.setEnabled(false)); window.__step(1, true); }); await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { window.RTH_G.scene.render(); requestAnimationFrame(() => r()); }))); await pg.screenshot({ path: `${OUT}/concert_not.png` });
    await pg.evaluate(() => { const sc = window.RTH_G.scene; sc.meshes.filter(m => m.name === 't').forEach(m => m.setEnabled(true)); window.RTH._stage.root.setEnabled(true); window.__step(1, true); });
    r.b = await pg.evaluate(async () => { const g = window.RTH, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = {}; let k = 0;
      for (; k < 3000 && g.cut && g.cut.cur && g.cut.cur.dur !== 0.01 && g.cut.cur.dur === 9999; k++) { window.__step(6); if (k % 50 === 0) await sleep(5); }
      out.songStepTicks = k; out.songEnded = !(g.cut && g.cut.cur && g.cut.cur.dur === 9999);
      for (let q = 0; q < 200 && !document.getElementById('credits'); q++) { if (g.cut && g.cut.cur && g.cut.cur.line && g.cut.t > 0.5) g.cut.advance(); window.__step(10); await sleep(15); if (q === 3) window.RTH_G.scene.render(); }
      out.credits = !!document.getElementById('credits'); out.finished = !!g.s.flags.finished; const cr = document.getElementById('crClose'); out.creditsButton = cr && cr.textContent; return out; });
    await pg.evaluate(() => new Promise(r => requestAnimationFrame(() => { window.RTH_G.scene.render(); requestAnimationFrame(() => r()); }))); await pg.screenshot({ path: `${OUT}/concert_end.png` });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.concert = r; console.log('CONCERT', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'finale') { // 2026-12-09 owner canon: The Mirror (himself) FIRST, then the Purple Dragon, reunion, concert, credits (fromEnding), title
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 369, max: 369, done: {}, intro: { r9: 1, 369: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, sleep = ms => new Promise(r => setTimeout(r, ms)); const H = await import('/game/dev/js/hearts.js'); const out = { order: [] }; g.cheats.GODMODE = true;
      let toTitle = 0; g.toTitle = () => { toTitle++; };
      const skipCuts = async () => { for (let k = 0; k < 80; k++) { if (g.cut) g.cut.skip(); window.__step(2); await sleep(25); } };
      const it = () => g.interactables.find(i => i.id === 'boss'); out.label1 = it() && it().label; it().action(); await sleep(400); await skipCuts();
      let b = g.boss; out.order.push(b.name);
      // walk to the last phase with hearts missing: the last blow is refused and the message names where
      for (let ph = 0; ph < b.phases.length - 1; ph++) { b.state = 'stagger'; b.stagger = 5; b.hp = 0.5; b.onHit(5, {}); window.__step(100); await sleep(10); }
      b.state = 'stagger'; b.stagger = 5; const blocked = b.onHit(5, {}); out.lastPhaseBlocked = blocked === 'block'; out.guardText = document.querySelector('#toasts') ? document.querySelector('#toasts').textContent.slice(-220) : '';
      for (const a of H.heartAreas()) for (const id of a.ids) s.collected[id] = 1;
      for (let k = 0; k < 4 && b.state !== 'done'; k++) { b.state = 'stagger'; b.stagger = 5; b.hp = 0.5; b.onHit(5, {}); window.__step(100); await sleep(20); }
      await sleep(500); await skipCuts(); await sleep(800); await skipCuts();
      b = g.boss; out.order.push(b && b.name); out.mirrorDone = !!s.flags.mirrorDone; window.__step(5); out.dragonBar = document.getElementById('bossName').textContent;
      b.state = 'stagger'; b.stagger = 5; b.onHit(100, {}); window.__step(3); out.dragonBarHit = document.getElementById('bossName').textContent;
      for (let k = 0; k < 6 && b.state !== 'done'; k++) { b.state = 'stagger'; b.stagger = 5; b.hp = 0.5; b.onHit(5, {}); window.__step(100); await sleep(20); }
      for (let k = 0; k < 30 && !document.getElementById('credits'); k++) { await skipCuts(); await sleep(200); }
      out.crown = !!s.flags.crownNecklace; out.finished = !!s.flags.finished; const cr = document.getElementById('crClose'); out.creditsButton = cr && cr.textContent;
      if (cr) cr.click(); await sleep(400); out.toTitle = toTitle; out.saved = JSON.parse(localStorage.getItem('rth3_save_v1')).flags.finished;
      return out; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.finale = r; console.log('FINALE', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'synhole') { // 2026-12-09 SECURITY: cheat SYN never syncs, cap back-off, merchant spend refused -> item revoked, pay(undefined), ?shoptest=1 gone, no 4242 note
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 3, max: 3, done: {}, intro: { r1: 1, 3: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s; const O = await import('/game/dev/js/online.js'); const Net = O.Net; const out = {};
      // a fake server: balance 100, earn cap 50 per day, spend refused while srv.refuse
      const srv = { bal: 100, earned: 0, cap: 50, refuse: false, calls: { rth_earn: 0, rth_spend: 0 } };
      Net.sb = { rpc: async (name, a) => { srv.calls[name] = (srv.calls[name] || 0) + 1;
        if (name === 'rth_earn') { const grant = Math.max(0, Math.min(a.p_amount, srv.cap - srv.earned)); srv.earned += grant; srv.bal += grant; return { data: { ok: true, syn: srv.bal, granted: grant, capped: grant < a.p_amount }, error: null }; }
        if (name === 'rth_spend') { if (srv.refuse || srv.bal < a.p_amount) return { data: { ok: false, error: 'not_enough_syn' }, error: null }; srv.bal -= a.p_amount; return { data: { ok: true, syn: srv.bal }, error: null }; }
        return { data: { ok: false, error: 'offline' }, error: null }; } };
      Net.user = { id: 'test-user' }; Net.syn = 100; Net.base = null; Net.bound = null; s.syn = 0; s.cheatSyn = 0;
      const tick = async n => { for (let k = 0; k < n; k++) await O._walletTick(); };
      await tick(1); out.bound = { syn: s.syn, base: Net.base };
      // (a) ROSIE: 999,999 SYN on the device, none of it synced
      g.enterCode('ROSIE'); out.afterRosie = { syn: s.syn, cheatSyn: s.cheatSyn }; await tick(40); out.rosieEarnCalls = srv.calls.rth_earn; out.rosieServer = srv.bal;
      // earned SYN: 80 earned -> server grants 50 (cap) -> back-off: further earnings are not sent
      s.syn += 80; await tick(3); out.earn1 = { calls: srv.calls.rth_earn, bal: srv.bal }; s.syn += 10; await tick(20); out.earnAfterCap = { calls: srv.calls.rth_earn, bal: srv.bal };
      // (b) a merchant buy the server refuses is taken back (no cheat SYN in play here)
      s.cheatSyn = 0; s.syn = Net.base; const hood0 = s.hoodie; srv.refuse = true;
      g.merchantAction('hood:1'); out.boughtLocally = s.hoodie === hood0 + 1; await tick(2); out.refused = { hoodie: s.hoodie, back: s.hoodie === hood0, syn: s.syn, base: Net.base, spends: (g._spends || []).length };
      srv.refuse = false; await new Promise(r => setTimeout(r, 1700)); g.merchantAction('hood:1'); await tick(2); out.accepted = { hoodie: s.hoodie, syn: s.syn, server: srv.bal };
      // (b2) cheat SYN pays first, nothing goes to the server
      s.cheatSyn = 50; s.syn += 50; const sp0 = srv.calls.rth_spend; g.merchantAction('item:potion'); await tick(2); out.cheatPays = { spendCalls: srv.calls.rth_spend - sp0, cheatSyn: s.cheatSyn };
      // (f) pay(undefined)
      const syn0 = s.syn; g.merchantAction('fcard:nope'); out.payUndefined = { syn: s.syn, same: s.syn === syn0, nan: Number.isNaN(s.syn) };
      // (c) ?shoptest=1 no longer switches the web shop to test mode
      history.replaceState(null, '', location.pathname + '?shoptest=1'); const SC = await import('/game/shop/shop-core.js?x=1'); out.shopTestMode = SC.TEST_MODE; out.lsFlag = localStorage.getItem('lsshop_test');
      // (e) no 4242 note in the in-game store unless CFG.testMode
      out.cfgTestMode = O.CFG.testMode; Net.user = null; Net.sb = null;
      return out; });
    // open the store to look for the test card note
    r.b = await pg.evaluate(async () => { try { window.RTHOnline && window.RTHOnline.openStore && window.RTHOnline.openStore('packs'); } catch (e) {} await new Promise(r => setTimeout(r, 800)); return { note4242: document.body.innerHTML.includes('4242'), testTag: !!document.querySelector('.rx-testtag') }; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.synhole = r; console.log('SYNHOLE', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'storegear') { // 2026-12-09 #6: equipped store items + boosts change gameplay (catalogue stats via gear.js)
  const save = { area: 'level', trainingDone: true, boosts: { bh_boost_revive_token: 1 }, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 3, max: 3, done: {}, intro: { r1: 1, 3: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s; const { Net } = await import('/game/dev/js/online.js'); const Gm = await import('/game/dev/js/gear.js'); const out = {};
      window.__step(5); out.pendingRevive = s.revives || 0; out.boostsLeft = Object.keys(s.boosts || {}).length;
      const base = { speed: g.speedMul(), block: g.blockChance(), cd: Gm.Gear.cdMul(g), dmg: Gm.Gear.dmgMul(g, {}), hearts: s.maxHearts, xp: Gm.Gear.xpMul(g), pick: g.pickupR() };
      Net.items = new Map([['bh_cloth_galaxy_hoodie', { qty: 1, equipped: true }], ['bh_cloth_neon_boots', { qty: 1, equipped: true }], ['bh_acc_star_earring', { qty: 1, equipped: true }], ['g5_ring_05', { qty: 1, equipped: true }], ['bh_outfit_synthwave', { qty: 1, equipped: true }], ['bh_wpn_heartsteal_blade', { qty: 1, equipped: true }], ['bh_shades_neon_visor', { qty: 1, equipped: true }], ['g5_jeans_01', { qty: 1, equipped: false }]]);
      Gm.resetStoreStatsCache(); g._ghT = 0; window.__step(3);
      const now = { speed: g.speedMul(), block: g.blockChance(), cd: Gm.Gear.cdMul(g), dmg: Gm.Gear.dmgMul(g, {}), hearts: s.maxHearts, xp: Gm.Gear.xpMul(g), pick: g.pickupR(), strikeBase: Gm.Gear.strikeBase(g, 0) };
      out.base = base; out.equipped = now; out.summary = Gm.storeSummary(g);
      // a strike that lands heals a little (Heartsteal Blade) and hits harder than the Notes
      s.hearts = 2; const e0 = g.enemies.find(x => x.alive); if (e0) { Gm.Gear.onStrikeHit(g, e0, 10); out.lifesteal = +(s.hearts - 2).toFixed(2); } const e = g.enemies.find(x => x.alive); if (e) { e.state = 'idle'; e.update = () => {}; g.player.teleport(e.pos.add(new BABYLON.Vector3(0, 0, -1.2)), 0); const hp0 = e.hp; g.cool.strike = 0; g.strike(); for (let k = 0; k < 20; k++) window.__step(1); await new Promise(r => setTimeout(r, 200)); window.__step(2); out.strike = { hit: e.hp < hp0 || !e.alive, dmg: +(hp0 - e.hp).toFixed(1), heartsAfter: +s.hearts.toFixed(2) }; }
      // unequip: hearts come back off
      Net.items = new Map(); Gm.resetStoreStatsCache(); g._ghT = 0; window.__step(3); out.heartsAfterUnequip = s.maxHearts;
      // boosts: revive token from an old save was applied; fade -> get up in place
      const p0 = g.player.pos.clone(); await g.faded(); out.revive = { left: s.revives, hearts: s.hearts, moved: +BABYLON.Vector3.Distance(p0, g.player.pos).toFixed(2) };
      // skeleton key at an exit with the goal done but extra quests left
      Gm.useBoost(g, 'bh_boost_skeleton_key'); out.keys = s.keys; g.world.goal.met = true; const ex = g.interactables.find(i => i.id === 'exit'); const qLeft = (g.world.quests || []).filter(q => !q.done()).length; out.questsLeft = qLeft;
      ex.action(); await new Promise(r => setTimeout(r, 4500)); out.keyUsed = { keys: s.keys, nowLevel: g.world.levelSpec && g.world.levelSpec.n, done3: !!s.lvl.done[3] };
      return out; });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.storegear = r; console.log('STOREGEAR', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'durability') { // 2026-12-09 #7: gear + weapons wear, broken = no stats (not deleted), repair at the Forge or Merchant (SYN or hearts)
  const save = { area: 'level', trainingDone: true, weapons: { notes: 1, blade: 3 }, weapon: 'blade', hoodie: 4, syn: 50, brokenBank: 80, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 3, max: 3, done: {}, intro: { r1: 1, 3: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const g = window.RTH, s = g.s, V = BABYLON.Vector3, sleep = ms => new Promise(r => setTimeout(r, ms)); const D = await import('/game/dev/js/durability.js'); const out = {};
      g.enemies.forEach(e => { e.alive = false; e.root.dispose(); }); g.enemies = []; g.cheats.GODMODE = false;
      out.oldSave = { dura: s.dura || null, blade: D.dura(s, 'w.blade'), hoodie: D.dura(s, 'g.hoodie'), rows: g.repairRows().length };
      const hits = []; const tgt = { pos: g.player.pos.add(new V(0, 0, 1.1)), h: 1, r: 0.6, onHit: d => { hits.push(d); return 'ok'; } }; g.targets.push(tgt);
      const swing = async () => { g.player.a.setYaw(0); g.player.yaw = 0; tgt.pos = g.player.pos.add(new V(0, 0, 1.1)); g.cool.strike = 0; g.combo = { n: 0, t: 0 }; g.strike(); window.__step(1); await sleep(220); window.__step(2); return hits[hits.length - 1]; };
      const d1 = await swing(); out.wear1 = D.dura(s, 'w.blade');
      s.dura = Object.assign(s.dura || {}, { 'w.blade': 0.2 }); const d2 = await swing(); out.brokenNow = g.gearBroken('w.blade'); const d3 = await swing();
      out.strike = { full: d1 && Math.round(d1), lastBeforeBreak: d2 && Math.round(d2), broken: d3 && Math.round(d3), stillOwned: !!s.weapons.blade, equipped: s.weapon };
      // gear wears when a hit gets through; broken hoodie gives no block chance
      const b0 = g.blockChance(); g.player.inv = 0; const mr = Math.random; Math.random = () => 0.99; try { g.hurt(0.5, g.player.pos.add(new V(1, 0, 0)), 'melee'); } finally { Math.random = mr; } /* no random dodge/block: the hit gets through */ out.hoodieAfterHit = D.dura(s, 'g.hoodie'); s.dura['g.hoodie'] = 0; out.block = { before: +b0.toFixed(3), broken: g.blockChance() };
      // repairs: Merchant with hearts, Merchant with SYN, Forge panel
      const bank0 = s.brokenBank, syn0 = s.syn; g.merchantAction('repairh:w.blade'); out.repairHearts = { blade: D.dura(s, 'w.blade'), heartsPaid: bank0 - s.brokenBank };
      g.merchantAction('repair:g.hoodie'); out.repairSyn = { hoodie: D.dura(s, 'g.hoodie'), synPaid: syn0 - s.syn, blockBack: +g.blockChance().toFixed(3) };
      const d4 = await swing(); out.afterRepair = Math.round(d4);
      s.dura['g.hoodie'] = 30; UI_open: { g.openForge('repair'); await sleep(200); const P = document.getElementById('panel'); out.forgeTab = { rows: P.querySelectorAll('[data-rep]').length, text: P.textContent.includes('30%') }; P.querySelector('[data-rep="g.hoodie|hearts"]').click(); await sleep(100); out.forgeRepaired = D.dura(s, 'g.hoodie'); window.RTH.resume(); }
      const UIm = (await import('/game/dev/js/ui.js')).UI; UIm.openMerchant('repair'); await sleep(150); out.merchantTab = document.getElementById('panel').textContent.includes('Repair'); UIm.closeModal(); g.paused = false;
      g.save(); out.savedDura = JSON.parse(localStorage.getItem('rth3_save_v1')).dura;
      return out; });
    await pg.evaluate(() => { const g = window.RTH; g.s.dura['w.blade'] = 0; g.openForge('repair'); const sw0 = document.getElementById('swNotice'); if (sw0) sw0.remove(); }); await pg.waitForTimeout(300); await pg.screenshot({ path: `${OUT}/forge_repair_tabs_phone.png` });
    await pg.evaluate(() => { const l = document.querySelector('#panel .forge .list'); if (l) l.scrollIntoView({ block: 'end' }); const sw = document.getElementById('swNotice'); if (sw) sw.remove(); }); await pg.waitForTimeout(300); await pg.screenshot({ path: `${OUT}/forge_repair_phone.png` });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.durability = r; console.log('DURABILITY', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'deskhud') { // 2026-12-09: narrow desktop window, mouse mode: the music pill must not cover the hearts (5th heart at 800 px)
  const { ctx, pg, errs } = await boot('climb', process.env.SAVE ? JSON.parse(process.env.SAVE) : null); const r = {};
  if (process.env.SAVE) await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 });
  await pg.evaluate(() => window.__clearUI());
  r.rects = await pg.evaluate(async () => { const I = window.__I; I.setDevice('kbm'); const UI = (await import('/game/dev/js/ui.js')).UI; UI.applyTouchVisibility && UI.applyTouchVisibility(); window.RTH.s.maxHearts = Math.max(5, window.RTH.s.maxHearts); window.RTH.s.hearts = window.RTH.s.maxHearts; UI.updateHud(); UI._rowW && UI._rowW(); window.__step(6, true); await new Promise(r => setTimeout(r, 200));
    const rc = e => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; };
    const hs = [...document.querySelectorAll('.hearts .h')]; const out = { vw: innerWidth, vh: innerHeight, device: I.device, touchBody: document.body.classList.contains('dev-touch'), hearts: hs.map(rc), music: rc(document.querySelector('.hud-tc')), icons: rc(document.getElementById('iconRow')), stats: rc(document.querySelector('.hud-tl .stats')) };
    const ov = (a, b) => a && b && a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];
    out.musicOverHearts = out.hearts.map((h, i) => ov(h, out.music) ? i + 1 : 0).filter(Boolean); out.musicOverStats = ov(out.stats, out.music); out.musicOverIcons = ov(out.icons, out.music); out.tod = rc(document.getElementById('todPill')); out.musicOverTod = ov(out.tod, out.music); out.todOverIcons = ov(out.tod, out.icons); return out; });
  await pg.screenshot({ path: `${OUT}/desk_hud_${process.env.VW || 800}.png` });
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.deskhud = r; console.log('DESKHUD', JSON.stringify(r)); await ctx.close();
}
if (MODE === 'cleanup') { // 2026-12-09: FX.ring shares one material per colour, projectiles die with their world, enterRealm1 uses the shared teardown, Keeper lantern made once
  const save = { area: 'level', trainingDone: true, flags: { prologue: true, bowGiven: 1, portalBlack: 1, portalPurple: 1, trainSong: true }, realm1: { cleared: true, level: 2, intro: 1, level2Intro: true, level2Cleared: true }, lvl: { cur: 3, max: 5, done: {}, intro: { r1: 1, 3: 1, 4: 1 }, travel: {}, items: {}, whale: 1 } };
  const { ctx, pg, errs } = await boot('move', save); const r = {};
  try {
    await pg.waitForFunction(() => window.RTH.world && window.RTH.world.levelSpec, null, { timeout: 120000 }); await pg.evaluate(() => window.__clearUI());
    r.a = await pg.evaluate(async () => { const g = window.RTH, sc = window.RTH_G.scene, V = BABYLON.Vector3, sleep = ms => new Promise(r => setTimeout(r, ms)); const out = {};
      const { FX } = await import('/game/dev/js/entities.js'); const skip = async () => { await sleep(1200); for (let j = 0; j < 60 && g.cut; j++) { g.cut.skip && g.cut.skip(); window.__step(2); await sleep(50); } };
      FX.ring(g.player.pos, 2, '#ff4fd8'); window.__step(40); const m0 = sc.materials.length; for (let i = 0; i < 25; i++) { FX.ring(g.player.pos, 2, '#ff4fd8'); FX.ring(g.player.pos, 2, '#6ab8ff'); } window.__step(60);
      out.ring = { matsAdded50: sc.materials.length - m0, ringMats: sc.materials.filter(m => /^ringM/.test(m.name)).length };
      const proj = BABYLON.MeshBuilder.CreateSphere('testProj', { diameter: 0.3 }, sc); g.projectiles.push({ m: proj, dir: new V(0, 0, 1), speed: 0, life: 99, dmg: 1 }); let resetCalled = false; g.bossFight = { reset() { resetCalled = true; } };
      await g.enterLevel(1, true); await skip();
      const lights = () => sc.lights.filter(l => l.name === 'keeperL').length;
      out.toRealm1 = { area: g.s.area, projectiles: g.projectiles.length, projDisposed: proj.isDisposed(), bossReset: resetCalled, bossFight: g.bossFight ? 'kept' : null, comps: (g.companions || []).length, keeperOn: !!(g.actors.KEEPER && g.actors.KEEPER.pivot.isEnabled()), keeperL: lights(), shardOn: !!(g.actors.SHARDWRIGHT && g.actors.SHARDWRIGHT.pivot && g.actors.SHARDWRIGHT.pivot.isEnabled()) };
      FX.ring(g.player.pos, 2, '#ff4fd8'); window.__step(40); out.ringAfterTeardown = { ok: sc.materials.filter(m => /^ringMff4fd8|^ringM#ff4fd8/.test(m.name) && !m._rthDead).length };
      await g.enterLevel(2, true); await skip(); out.toLevel2 = { keeperL: lights(), comps: (g.companions || []).length, projectiles: g.projectiles.length };
      await g.enterLevel(3, true); await skip(); out.backTo3 = { lvl: g.world.levelSpec && g.world.levelSpec.n, keeperOn: !!(g.actors.KEEPER && g.actors.KEEPER.pivot.isEnabled()), keeperL: lights() };
      await g.enterLevel(1, true); await skip(); out.toRealm1Again = { keeperL: lights() };
      return out; });
    await pg.evaluate(() => window.__step(2, true)); await pg.screenshot({ path: `${OUT}/cleanup_end.png` });
  } catch (e) { r.error = String(e).slice(0, 400); }
  r.errors = errs.filter(e => !/supabase|ERR_FAILED|net::|Failed to load resource|drive-audio/i.test(e)).slice(0, 8); res.cleanup = r; console.log('CLEANUP', JSON.stringify(r)); await ctx.close();
}
await b.close(); srv.close();
