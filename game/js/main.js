// ROAD TO HER · Phase 1 bootstrap: engine, loading, title screen, area flow.
import { loadIBL, installWind } from './graphics-pipeline.js';   // owner log 153: IBL (.env) + foliage wind
import { G, createEngine, setupScene, setupShadows, setupPost, createSky, createEnvProbe, applyQuality, isMobile, glowMat, pbr, scopeAllLights, autoScopeNewLights, installLightCap, autoBenchmark, resolvePreset, PRESETS, freezeStaticMaterials } from './gfx.js';
import { Input } from './input.js';
import { Store, newGameState } from './save.js';
import { herEyes } from './her.js';
import { ngOpening, secretOpening } from './ngopen.js';
import { installViewPlus } from './viewplus.js';   // README 202: SMART VIEW + colour-blind telegraphs
import { installMenuPlus } from './menuplus.js';   // README 201: full main menu + save slots
import { installHudStack } from './hudstack.js';
import { installHotbar212 } from './hotbar212.js';
import { installBackpack212 } from './backpack212.js';
import { installCharHooks } from './charhooks.js';   // README 215-217: OWNER DIRECTIVE 2026-12-27 (stat layer, Logan, Autumn, stones, buff bar, abilities)
import { installLogan } from './logan.js';
import { installBuffBar } from './buffbar.js';
import { installAbilities } from './abilities.js';
import { installGearScreen } from './gearscreen.js';
import { installHudPlus } from './hudplus.js';   // README 220: quest tracker everywhere + minimize, place tag (D21 D22)   // README 219: Gear screen + top navigation (D1 D2)   // README 212: backpack + sell to the Merchant + Settings > Hotbar   // README 212: touch bottom bar + paged hotbar + actions row   // README 211: touch top stack (song bar at the top, no label on label)
import { Audio } from './audio.js';
import { rollCredits } from './credits.js';
import { UI } from './ui.js';
import { Tactical } from './tactical.js';
import { icon } from './icons.js';
import { Game } from './game.js';
import { preload } from './actors.js';
import { buildMeadow, P as MP } from './meadow.js';
import { buildRealm1, setupRealm1Entities, ShadowBoss, R1 } from './realm1.js';
import { Story, Cutscene } from './story.js';
import { Player, CameraRig } from './player.js';
import { FX } from './entities.js';
import { installLevels } from './levels-flow.js';
import { onLevelUp } from './progression.js';   // class choice at Level 10 (owner 2026-12-09 #7)
import { installNpcQuests } from './npcquests.js';   // NPC quests (owner 2026-12-09 #5)   // Levels 3-369 (2026-12-07)
import { installDayNight } from './daynight.js';   // day/night + weather + twilight flashbacks (owner 2026-12-07 2:14 PM PT)
import { authGate } from './auth-gate.js';   // sign-in gate: shown first unless a session is saved (owner 2026-12-04)
import './online-ui.js';   // premium STORE + account overlays (title, pause, Merchant, O key, HUD); styles in css/online.css (wired 2026-12-04)
import './liveops.js';      // admin panel live ops: heartbeat, mailbox, banned + maintenance screens, message of the day (README Admin panel, 2026-12-17)
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const $ = s => document.querySelector(s);
const boot = (f, msg) => { $('#bootFill').style.width = (f * 100).toFixed(0) + '%'; if (msg) $('#bootMsg').textContent = msg; };

window.addEventListener('error', e => console.error('[rth] error', e.error?.stack || e.message));

// ---------------- graphics diagnostics (owner's Firefox bug, 2026-12-04) ----------------
// In Firefox on his AMD iGPU the training level and the first cutscene showed no characters / no world while Edge was
// fine, and nothing reached us. Any shader compile failure (Babylon Logger errors), lost WebGL context, render error or
// uncaught error now shows a small on-screen panel (a screenshot of it tells us the cause) and is kept in RTH_diag.
const diag = { list: [], el: null };
window.RTH_diag = diag.list;
function diagAdd(kind, msg) {
  msg = String(msg || '').replace(/<[^>]+>/g, '').slice(0, 300); if (!msg || diag.list.some(d => d.msg === msg)) return;
  diag.list.push({ kind, msg, t: Math.round(performance.now()) }); console.error('[rth diag]', kind, msg);
  if (!diag.el) { const d = document.createElement('div'); d.id = 'rthDiag'; d.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:9999;max-width:min(560px,92vw);max-height:40vh;overflow:auto;background:rgba(20,6,30,.92);color:#ffd9ec;font:12px/1.35 monospace;padding:8px 10px;border:1px solid #ff4fa0;border-radius:8px;white-space:pre-wrap;pointer-events:auto';
    const x = document.createElement('button'); x.textContent = '×'; x.setAttribute('aria-label', 'Dismiss'); x.style.cssText = 'float:right;background:none;border:0;color:#fff;font-size:16px;cursor:pointer'; x.onclick = () => { d.remove(); diag.el = null; };
    d.appendChild(x); d.appendChild(document.createElement('div')); document.body.appendChild(d); diag.el = d; }
  const g = window.RTH_G || {};
  diag.el.lastChild.textContent = 'Graphics problem (please screenshot this for support)\n' + (navigator.userAgent.match(/(Firefox|Edg|Chrome)\/[\d.]+/) || [''])[0] + ' · WebGL' + (g.webgl || '?') + ' · ' + (g.preset || '?') + ' · ' + (g.renderer || '?') + '\n' + diag.list.slice(-8).map(d => '• ' + d.kind + ': ' + d.msg).join('\n');
}
window.addEventListener('error', e => diagAdd('error', (e.error && e.error.message) || e.message));
window.addEventListener('unhandledrejection', e => diagAdd('promise', (e.reason && (e.reason.message || e.reason)) || 'rejected'));
if (B && B.Logger) { const prev = B.Logger.OnNewCacheEntry; B.Logger.OnNewCacheEntry = (entry) => { try { prev && prev(entry); } catch (e) {} if (/color:\s*red|error/i.test(entry) && !/WEBGL_debug_renderer_info/i.test(entry)) diagAdd('babylon', entry); }; }
const game = new Game(); window.RTH = game;
// Not-ready watchdog (2026-12-08, Firefox/AMD "empty meadow"): Babylon silently skips a mesh whose material never gets ready,
// and no error is raised, so the diag panel stayed empty. During play, if many visible meshes stay not-ready, report which
// material types are stuck (screenshot = cause) and drop the environment probe if it is the blocker (PBR then draws unlit-ish).
let _nrTicks = 0, _nrRun = 0;
setInterval(() => { try {
  const G = window.RTH_G, s = G && G.scene; if (!s || !window.RTH || window.RTH.state !== 'play' || _nrTicks > 40) return; _nrTicks++;
  const stuck = {}; let n = 0; const ms = s.meshes; for (let i = 0; i < ms.length && i < 3000; i++) { const m = ms[i];
    if (!m.isEnabled() || !m.isVisible || !m.material || !m.subMeshes || !m.subMeshes.length) continue;
    let ok = true; try { ok = m.material.isReady(m, !!(m.hasThinInstances || (m.instances && m.instances.length))); } catch (e) { ok = false; }
    if (!ok) { n++; const k = m.material.getClassName(); stuck[k] = (stuck[k] || 0) + 1; } }
  const env = s.environmentTexture; const envOk = !env || (env.isReadyOrNotBlocking ? env.isReadyOrNotBlocking() : env.isReady());
  _nrRun = n > 15 ? _nrRun + 1 : 0;
  if (_nrRun >= 3) { diagAdd('notready', n + ' meshes not drawn: ' + Object.entries(stuck).map(([k, v]) => k + ' ' + v).join(', ') + (envOk ? '' : ' · env probe not ready → dropped'));
    if (!envOk || stuck.PBRMaterial) { s.environmentTexture = null; if (G.probe) { try { G.probe.dispose(); } catch (e) {} G.probe = null; } } }
} catch (e) {} }, 3000);


async function main() {
  await window.__rthAccess;   // index.html: resolves when the intro video is over (the old access-code gate was removed, README 210)
  document.body.classList.add('rth-in');   // loading bar may show now (over the animated title art, js/intro.js)
  const canvas = $('#c');
  if (!B) { $('#bootMsg').textContent = 'Babylon.js failed to load.'; return; }
  const engine = createEngine(canvas); const scene = setupScene(engine);
  watchContext(canvas);
  Input.init(canvas); UI.init(game); Tactical.init(game);   // HUD v7 hold-Attack menu (owner 2026-12-11)
  boot(0.05, 'Painting the sky…');
  G.preset = resolvePreset(); G.P = PRESETS[G.preset];
  createSky(scene); setupShadows(scene);
  const camRig = new CameraRig(scene, canvas); camRig.game = game; game.cam = camRig;
  setupPost(scene, camRig.cam); createEnvProbe(scene); loadIBL(scene); installWind(scene);   // IBL loads before any level so a teardown never frees it
  Audio.loadList();
  boot(0.12, 'Growing the Enchanted Meadow…');
  await new Promise(r => setTimeout(r, 30));
  game.world = await buildMeadow(); freezeStaticMaterials();
  boot(0.4, 'Waking everyone up…');
  const actors = await preload(['LIL_SYNN', 'GIRL', 'CAT', 'SHADOW_MAN', 'DRAGON', 'WHALE'], (f, n) => boot(0.4 + f * 0.5, `Loading ${n.replace('_', ' ').toLowerCase()}…`));
  game.actors = actors; installLevels(game); installDayNight(game);
  // the whale-shaped cloud: the Pink Whale model, far above, soft and pale (foreshadowing)
  const wh = actors.WHALE; wh.pivot.scaling.setAll(2.2); wh.setPos(-60, 120, 220); wh.setYaw(Math.PI / 2);
  const cloudM = new B.StandardMaterial('whaleCloud', scene); cloudM.disableLighting = true; cloudM.emissiveColor = new B.Color3(1, 0.86, 0.94); cloudM.alpha = 0.35; cloudM.fogEnabled = false;
  // owner log 153 (GPU rule): the whale's own GLB materials are replaced for the whole session by cloudM (here and in the Pink Whale
  // scenes, which reuse this actor), so its 2048 px colour + metal/rough textures (~42 MB) were held on the GPU for nothing: free them.
  const whOld = new Set(wh.meshes.map(m => m.material).filter(Boolean)); wh.meshes.forEach(m => { m.material = cloudM; }); game.whaleCloud = wh;
  for (const m of whOld) { if (m === cloudM || scene.meshes.some(x => x.material === m)) continue; try { m.dispose(false, true); } catch (e) {} }
  actors.DRAGON.setEnabled(false); wh.setEnabled(G.P.whale);
  G.onPreset = () => { if (game.whaleCloud) game.whaleCloud.setEnabled(G.P.whale && game.s?.area !== 'realm1'); };
  // ROSIE mode: the player is Her; the story's companion slot gets LIL SYNN
  const cast = Store.rosie ? Object.assign({}, actors, { LIL_SYNN: actors.GIRL, GIRL: actors.LIL_SYNN }) : actors;
  game.player = new Player(cast.LIL_SYNN, game); game.attachWeapon(); game._chargeGlow(0);
  game.story = new Story(game, cast);
  G.actorMeshes = ['LIL_SYNN', 'GIRL', 'CAT', 'SHADOW_MAN'].flatMap(n => actors[n].meshes);
  scopeAllLights(); autoScopeNewLights(scene); installLightCap(scene); // light cap per shader (phone uniform-block limit, 2026-12-05)
  // compile every shader behind the loading screen (no hitches the first time something comes into view)
  boot(0.95, 'Warming up the shaders…');
  try { await Promise.race([scene.whenReadyAsync(), new Promise(r => setTimeout(r, 20000))]); } catch (e) { console.warn('warm-up', e); }
  boot(1, 'Ready.');
  window.RTH_G = G;
  // render loop
  let last = performance.now();
  engine.runRenderLoop(() => {
    const now = performance.now(); let dt = Math.min(0.05, (now - last) / 1000); last = now;
    const tl = perf.on ? performance.now() : 0; Input.update(dt); game.update(dt); if (perf.on) perf.logic += performance.now() - tl;
    // title over the owner's animated art (js/intro.js): the 3D scene is hidden under it, so skip the fly-over and the
    // render entirely (iGPU / phone do no 3D work on the title), except while the one-time AUTO benchmark measures
    const tbgOn = game.state === 'title' && window.RTH_intro && window.RTH_intro.visible && !G.benchmarking;
    if (game.state === 'title' && !tbgOn) { G.time += 0; titleCam(dt); }
    if (tbgOn) { if (perf.on) perfTick(now); return; }
    if (game.whaleCloud && !game._whaleHub) { const w = game.whaleCloud.pivot; w.position.x += dt * 1.2; if (w.position.x > 160) w.position.x = -160; }
    cullActorAnimations(dt);
    // a bad frame must never kill the loop (one error message per distinct failure)
    try { scene.render(); } catch (e) { const k = String(e && e.message); if (!renderErrs.has(k)) { renderErrs.add(k); console.error('[rth] render error', e); diagAdd('render', k); } }
    if (perf.on) perfTick(now);
  });
  perfInit(scene); softwareNotice();
  if (Store.settings.quality === 'AUTO' && !Store.settings.autoPreset && !G.softwareGL) autoBenchmark((p, ms, fps) => console.info(`[rth] auto quality: ${p} (${fps} fps, ${ms.toFixed(1)} ms render work on LOW)`));
  window.addEventListener('resize', () => engine.resize());
  Input.on('tapAt', p => { if (game.state === 'play') game.tapAt(p.x, p.y); });
  Input.on('worldClick', p => { if (game.state === 'play' && !game.paused) { const r = canvas.getBoundingClientRect(); game.clickAt(p.x - r.left, p.y - r.top, p.dbl); } });
  game.onSettings = (k) => { if (k === 'showFps') perfShow(!!Store.settings.showFps); if (k === 'quality' || k === 'fpsTarget') { if (k === 'quality' && Store.settings.gfxSafe) { delete Store.settings.gfxSafe; Store.saveSettings(); } applyQuality(scene); qualityReloadPrompt(game); } if (k === 'fov') camRig.cam.fov = Store.settings.fov * Math.PI / 180; if (k === 'mouseLook' && Store.settings.mouseLook !== 'lock') Input.releaseLock(); };
  G.bootPreset = G.preset;   // the preset the world, grass, trees and character models were built for
  await authGate();   // the title waits for sign-in (or offline play after a failed connection)
  showTitle();
}

// ---------------- performance readout (F3 / Settings → Graphics) ----------------
// fps + frame ms (smoothed), GPU ms when the browser exposes timer queries, draw calls (all passes), triangles on screen
// (instances and thin instances counted), active meshes, texture memory, preset + render scale, GPU renderer string.
const perf = { on: false, el: null, si: null, ei: null, t: 0, n: 0, acc: 0, last: 0, logic: 0, anim: 0, rend: 0 };
function perfInit(scene) {
  perf.scene = scene; perfShow(!!Store.settings.showFps);
  window.addEventListener('keydown', e => { if (e.code === 'F3') { e.preventDefault(); Store.settings.showFps = !perf.on; Store.saveSettings(); perfShow(Store.settings.showFps); }
    // F4 (overlay open): render-scale test 100% -> 75% -> 50% -> auto. If fps rises a lot at 50%, the GPU is fill-rate bound
    // (pixels); if it barely moves, the cost is CPU / draw calls. Diagnosis only, not saved.
    if (e.code === 'F4' && perf.on) { e.preventDefault(); const seq = [1, 0.75, 0.5, null]; const i = (seq.indexOf(G.testScale === undefined ? null : G.testScale) + 1) % seq.length; G.testScale = seq[i];
      if (G.testScale == null) { G.lockScale = false; G.renderScale = 1; } else { G.lockScale = true; G.renderScale = G.testScale; }
      G.engine.setHardwareScalingLevel(1 / (G.P.scale * Math.min(window.devicePixelRatio || 1, G.P.dpr)) / G.renderScale); } });
}
function perfShow(v) {
  perf.on = v;
  if (!perf.el) { perf.el = document.createElement('div'); perf.el.id = 'perfHud'; document.body.appendChild(perf.el); }
  perf.el.style.display = v ? 'block' : 'none';
  if (v && !perf.si) { perf.si = new B.SceneInstrumentation(perf.scene); perf.si.captureAnimationsTime = true; perf.si.captureRenderTime = true; try { perf.ei = new B.EngineInstrumentation(perf.scene.getEngine()); perf.ei.captureGPUFrameTime = true; } catch (e) { perf.ei = null; } }
  if (!v && perf.si) { perf.si.dispose(); perf.si = null; if (perf.ei) { perf.ei.dispose(); perf.ei = null; } }
  perf.last = performance.now(); perf.n = 0; perf.acc = 0; perf.dc = 0; perf.logic = 0; perf.anim = 0; perf.rend = 0;
}
export function perfStats(scene = perf.scene) {
  const act = scene.getActiveMeshes(); let tris = 0;
  for (let i = 0; i < act.length; i++) { const m = act.data[i]; const src = m.sourceMesh || m; const ix = src.getTotalIndices ? src.getTotalIndices() : 0; tris += ix / 3 * (m.hasThinInstances ? m.thinInstanceCount : 1); }
  let tex = 0; for (const t of scene.textures) { if (t.isRenderTarget || !t.getSize) continue; const s = t.getSize(); if (s && s.width) tex += s.width * s.height * 4 * (t.noMipmap ? 1 : 1.33) * (t.isCube ? 6 : 1); }
  // texUniqueMB (owner log 153): the same file opened twice (Texture.clone, a second new Texture of one URL) shares one GPU copy
  // through Babylon's URL cache; texMB counts each wrapper (the number HANDOFF has always recorded), texUniqueMB counts GPU copies once.
  const seen = new Set(); let texU = 0; for (const t of scene.textures) { if (t.isRenderTarget || !t.getSize) continue; const it = t.getInternalTexture && t.getInternalTexture(); if (it) { if (seen.has(it)) continue; seen.add(it); } const s = t.getSize(); if (s && s.width) texU += s.width * s.height * 4 * (t.noMipmap ? 1 : 1.33) * (t.isCube ? 6 : 1); }
  return { tris: Math.round(tris), meshes: act.length, texMB: tex / 1048576, texUniqueMB: texU / 1048576 };
}
function perfTick(now) {
  const dt = now - perf.last; perf.last = now; perf.n++; perf.acc += dt; perf.dc += perf.si ? perf.si.drawCallsCounter.current : 0; if (perf.si) { perf.anim += perf.si.animationsTimeCounter.current; perf.rend += perf.si.renderTimeCounter.current; }
  if (perf.acc < 500) return;
  const fps = 1000 * perf.n / perf.acc, ms = perf.acc / perf.n, dc = Math.round(perf.dc / perf.n); const cpu = `CPU logic ${(perf.logic / perf.n).toFixed(1)} · anim ${(perf.anim / perf.n).toFixed(1)} · draw ${(perf.rend / perf.n).toFixed(1)} ms · ${perf.scene.animatables.length} anims`; perf.n = 0; perf.acc = 0; perf.dc = 0; perf.logic = 0; perf.anim = 0; perf.rend = 0;
  const st = perfStats(); const gpu = perf.ei && perf.ei.gpuFrameTimeCounter && perf.ei.gpuFrameTimeCounter.lastSecAverage > 0 ? ` · GPU ${(perf.ei.gpuFrameTimeCounter.lastSecAverage * 1e-6).toFixed(1)} ms` : '';
  const txt = `${fps.toFixed(0)} fps · ${ms.toFixed(1)} ms${gpu}\n${cpu}\n${dc} draws · ${(st.tris / 1000).toFixed(0)}k tris · ${st.meshes} meshes\ntex ${st.texMB.toFixed(0)} MB · ${G.preset} ${Math.round((G.renderScale || 1) * 100)}%${G.testScale != null ? ' (F4 test)' : ''}${G.fxLevel ? ' fx-' + G.fxLevel : ''} · ${G.engine.getRenderWidth()}×${G.engine.getRenderHeight()}\n${(G.renderer || '').slice(0, 64)}`;
  if (perf.el._t !== txt) { perf.el.textContent = txt; perf.el._t = txt; }
}
window.RTH_perfStats = () => perfStats();
// Lost WebGL context (GPU driver reset / out of GPU memory; Firefox reports it more readily than Edge on shared-memory
// iGPUs). Babylon restores buffers, but procedural textures and level state do not survive, which shows up as missing
// characters / a garbled scene. On loss: save, then reload once and continue the save (guarded against reload loops).
function watchContext(canvas) {
  // 2026-12-07 (owner bug report 4:30 PM PT: training drawn with no ground, no walls, no characters, HUD shifted): after a
  // second context loss the old loop guard left the broken scene on screen. Now: cover the canvas at once, save, and reload
  // every time (at most 3 reloads in 10 min); from the second loss on, step the graphics down one preset first so the GPU
  // stops running out of memory. If the reload budget is spent, the cover stays up with a clear message instead of a garbled scene.
  const cover = msg => { let c = document.getElementById('ctxCover'); if (!c) { c = document.createElement('div'); c.id = 'ctxCover'; c.style.cssText = 'position:fixed;inset:0;z-index:9999;background:#140a1e;color:#fff;display:flex;align-items:center;justify-content:center;text-align:center;font:600 16px/1.5 system-ui,sans-serif;padding:24px'; document.body.appendChild(c); } c.textContent = msg; };
  const log = () => { try { return JSON.parse(sessionStorage.getItem('rth_ctx_log') || '[]').filter(t => Date.now() - t < 600000); } catch (e) { return []; } };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); diagAdd('context', 'WebGL context lost (GPU reset or out of GPU memory)'); try { if (game.s && game.state === 'play') game.save(); } catch (er) {}
    const L = log(); cover(L.length >= 3 ? 'Your graphics card reset several times. Close other tabs, then reload. Settings → Graphics → LOW helps on laptops and phones.' : 'Graphics reset. Reloading your game…'); }, false);
  canvas.addEventListener('webglcontextrestored', () => {
    const L = log(); if (L.length >= 3) { diagAdd('context', 'restored again; reload budget spent'); return; }
    // owner log 153 (2026-12-13): from the FIRST loss on, the device goes to the safe tier (settings.gfxSafe: no SSAO, 1K textures,
    // AUTO capped at LOW, graphics-pipeline.js) and the preset steps down one; picking a quality by hand in Settings clears gfxSafe.
    try { Store.settings.gfxSafe = 1; Store.saveSettings(); } catch (e) {}
    const order = ['ULTRA', 'HIGH', 'MEDIUM', 'LOW']; try { if (L.length >= 0) { const cur = (G.preset || Store.settings.quality || 'MEDIUM').toUpperCase(); const i = order.indexOf(cur); const next = order[Math.min(3, (i < 0 ? 1 : i) + 1)]; Store.settings.quality = next; Store.settings.gfxChosen = 1; Store.saveSettings(); diagAdd('context', 'graphics stepped down to ' + next); } } catch (e) {}
    diagAdd('context', 'restored; reloading the game to rebuild the scene…');
    try { L.push(Date.now()); sessionStorage.setItem('rth_ctx_log', JSON.stringify(L)); if (game.state === 'play') sessionStorage.setItem('rth_autostart', 'continue'); } catch (e) {}
    setTimeout(() => location.reload(), 600);
  }, false);
  // the HUD must never scroll sideways (the 4:30 PM PT screenshot had it pushed off the left edge)
  const unscroll = () => { const se = document.scrollingElement || document.documentElement; if (se.scrollLeft || se.scrollTop) { se.scrollLeft = 0; se.scrollTop = 0; } if (document.body.scrollLeft || document.body.scrollTop) { document.body.scrollLeft = 0; document.body.scrollTop = 0; } };
  window.addEventListener('scroll', unscroll, { passive: true }); document.body.addEventListener('scroll', unscroll, { passive: true }); setInterval(unscroll, 1000);
}
// one-line notice when the browser is rendering WebGL in software (hardware acceleration off / GPU blocklisted)
function softwareNotice() {
  if (!G.softwareGL) return; const d = document.createElement('div'); d.id = 'swNotice';
  d.textContent = 'Hardware acceleration is off in this browser (software WebGL). Turn it on in browser settings for smooth play · running on LOW'; d.title = G.renderer || '';
  const x = document.createElement('button'); x.textContent = '×'; x.setAttribute('aria-label', 'Dismiss'); x.onclick = () => d.remove(); d.appendChild(x); document.body.appendChild(d);
  console.warn('[rth] software WebGL renderer:', G.renderer);
}

// Off-screen characters: pause their animation groups (no bone evaluation for actors nobody can see), 4x per second.
const renderErrs = new Set(); let cullT = 0;
function cullActorAnimations(dt) {
  if ((cullT -= dt) > 0 || !game.actors) return; cullT = 0.25; const sc = G.scene; const planes = sc.frustumPlanes; if (!planes) return;
  for (const k in game.actors) { const a = game.actors[k]; if (!a || !a.groups || !a.meshes.length) continue;
    const on = a.pivot.isEnabled() && a.meshes.some(m => m.isEnabled() && m.isInFrustum(planes));
    if (on === a._animOn) continue; a._animOn = on; a._culled = !on; if (a._syncGroups) a._syncGroups(); }
}

// ---------------- title screen ----------------
let titleT = 0;
function titleCam(dt) { titleT += dt * 0.05; const c = game.cam; c.override = { pos: V3(Math.sin(titleT) * 30, 9, 40 + Math.cos(titleT) * 30), look: V3(0, 2, 60) }; c.update(dt, game.player, game.world); G.time += dt; game.world.update(dt, G.time); }
// owner 2026-12-05 7:32 AM PT: once, after the access code and before the menu, the player picks graphics.
// Phones: Low / Medium (High and Ultra are PC-only). Recommended is pre-selected. Changeable later in Settings.
function graphicsPicker() {
  if (game.state !== 'title' || Store.settings.gfxChosen) return;
  const opts = isMobile ? [['LOW', 'Low', 'Smooth on every phone'], ['MEDIUM', 'Medium', 'Bloom, glow and shadows']] : [['LOW', 'Low', 'Older or very small laptops'], ['MEDIUM', 'Medium', 'Most laptops'], ['HIGH', 'High', 'Sharper characters and light'], ['ULTRA', 'Ultra', 'Full-detail characters, 4K textures']];
  const rec = isMobile ? 'LOW' : (G.softwareGL ? 'LOW' : (Store.settings.autoPreset && Store.settings.autoPreset !== 'LOW' ? Store.settings.autoPreset : 'HIGH'));
  let pick = rec;
  const html = () => `${UI.head('Graphics', 'eye', 'Pick what looks best and runs smooth. You can change it anytime in Settings.')}
    <div class="gfxpick">${opts.map(([k, n, d]) => `<button class="mitem gfxopt ${k === pick ? 'sel' : ''}" data-q="${k}"><b>${n}${k === rec ? ' <small>RECOMMENDED</small>' : ''}</b><span>${d}</span></button>`).join('')}</div>
    <footer class="pf"><button class="btn sm primary" id="gfxGo">${icon('check')}Continue</button></footer>`;
  const draw = () => { UI.openModal(html(), null, 'narrow'); $('#panel').querySelectorAll('.gfxopt').forEach(b => b.onclick = () => { pick = b.dataset.q; Audio.sfx('ui'); draw(); });
    $('#gfxGo').onclick = () => { Store.settings.quality = pick; Store.settings.gfxChosen = 1; Store.saveSettings(); game.onSettings && game.onSettings('quality'); Audio.sfx('uiOk'); UI.closeModal(); }; };
  draw();
}
function showTitle() {
  game.state = 'title'; Input.uiOpen = true; UI.showScreen('boot', false); UI.showScreen('title', true); UI.showHud(false);
  if (window.RTH_intro && !window.RTH_intro.visible && window.RTH_intro.show) window.RTH_intro.show();   // animated art behind the menu
  const saved = Store.loadGame(); const cont = $('#btnContinue'); cont.disabled = !saved; cont.textContent = saved ? 'Continue' : 'Continue (no save yet)';
  const hint = () => { $('#titleHint').innerHTML = Input.device === 'kbm' ? (Input.freeCursor() ? 'WASD or click to move · Drag to look · Click an enemy or J to strike' : `${Input.glyph('move')} move · Mouse look · ${Input.glyph('attack')} strike`) + ` · ${Input.glyph('interact')} interact · Ctrl opens codes` : Input.device === 'touch' ? 'Left thumb moves · right side looks · buttons on the right' : `${Input.glyph('move')} move · ${Input.glyph('look')} look · ${Input.glyph('attack')} strike · ${Input.glyph('jump')} jump`; };
  hint(); Input.on('device', () => { if (game.state === 'title') hint(); });
  if (!Store.settings.gfxChosen) setTimeout(graphicsPicker, 400);
  try { installViewPlus(game, game.cam, G.scene); } catch (e) { console.warn('viewplus', e); }
  try { installMenuPlus(game, startGame); } catch (e) { console.warn('menuplus', e); }
  try { installHudStack(game); } catch (e) { console.warn('hudstack', e); }
  try { installHotbar212(game); } catch (e) { console.warn('hotbar212', e); }
  try { installBackpack212(game); } catch (e) { console.warn('backpack212', e); }
  try { installCharHooks(game); installLogan(game); installBuffBar(game); installAbilities(game); installGearScreen(game); installHudPlus(game); } catch (e) { console.warn('directive 2026-12-27', e); }
  $('#titleMenu').onclick = e => { const b = e.target.closest('button'); if (!b) return; Audio.unlock(); Audio.sfx('uiOk'); const a = b.dataset.act;
    if (a === 'continue') startGame(false); if (a === 'new') confirmNew(); if (a === 'settings') UI.openSettings(() => UI.closeModal());
    if (a === 'codes') UI.openCodes(v => codeEntry(v), () => UI.closeModal()); if (a === 'credits') credits();
    if (a === 'leaveRosie') Store.setRosie(false, false); };
  // ROSIE slot: offer the way back to the normal save; autostart after a code switch
  const lr = $('#btnLeaveRosie'); if (lr) lr.hidden = !Store.rosie;
  let auto = null; try { auto = sessionStorage.getItem('rth_autostart'); sessionStorage.removeItem('rth_autostart'); } catch (e) {}
  if (auto === 'new') setTimeout(() => startGame(true), 300);
  if (auto === 'continue' && Store.loadGame()) setTimeout(() => startGame(false), 300);
  Input.on('rawkey', e => { if (game.state === 'title' && (e.code === 'ControlLeft' || e.code === 'ControlRight') && !UI.modalOpen()) UI.openCodes(v => codeEntry(v), () => UI.closeModal()); });
  // long-press on the title opens codes on touch
  let lp; $('.logo').addEventListener('touchstart', () => { lp = setTimeout(() => UI.openCodes(v => codeEntry(v), () => UI.closeModal()), 700); }, { passive: true }); $('.logo').addEventListener('touchend', () => clearTimeout(lp));
  // title music (After The Cello) starts on the first tap / key, as browsers require a gesture
  const titleMusic = () => { Audio.unlock(); if (game.state === 'title') Audio.playTitle(); }; document.addEventListener('pointerdown', titleMusic, { once: true }); document.addEventListener('keydown', titleMusic, { once: true });
}
function confirmNew() {
  if (!Store.loadGame()) return startGame(true);
  UI.openModal(`<h2>NEW GAME</h2><p>Start again from breakfast? Your current save will be replaced.</p><div class="row"><button class="btn" id="nNo">Keep my save</button><button class="btn primary" id="nYes">Start new game</button></div>`, () => UI.closeModal());
  $('#nNo').onclick = () => UI.closeModal(); $('#nYes').onclick = () => { UI.closeModal(); startGame(true); };
}
function credits() { UI.closeModal(); Input.uiOpen = true; rollCredits().then(() => { Input.uiOpen = game.state === 'title'; }); }

// cheat code ICE CREAM (owner 2026-12-08 4:34 AM PT): straight into the real Fresno map (Level 1002) from the title screen
function codeEntry(v) { const r = game.enterCode(v); if (String(v || '').toUpperCase().replace(/\s+/g, '') === 'ICECREAM' && game.state === 'title') setTimeout(startFresno, 900); return r; }
async function startFresno() {
  Audio.unlock(); Audio.leaveTitle(); UI.showScreen('title', false); UI.closeModal(); game.cam.override = null;
  if (window.RTH_intro && window.RTH_intro.hide) window.RTH_intro.hide();
  game.s = Store.loadGame() || newGameState(); game.applyCodesToState(); game.attachWeapon(); game.state = 'play'; Input.uiOpen = false; UI.updateHud(); UI.updateMusic(); Audio.start(true);
  await game.enterLevel(1002, false); if (Input.device === 'kbm') Input.requestLock();
}
window.RTH_startFresno = startFresno; // test hook
async function startGame(fresh) {
  Audio.unlock(); Audio.leaveTitle(); UI.showScreen('title', false); UI.closeModal(); game.cam.override = null;
  if (window.RTH_intro && window.RTH_intro.hide) window.RTH_intro.hide();   // the 3D game takes over: stop the title art, free its GPU memory
  game.s = fresh ? newGameState() : (Store.loadGame() || newGameState()); if (fresh) Store.clearGame();
  if (fresh && Store.rosie) game.s.flags.prologue = true; // ROSIE drops straight into training
  game.applyCodesToState(); game.attachWeapon(); game.state = 'play'; Input.uiOpen = false; UI.updateHud(); UI.updateMusic(); onLevelUp(game);
  const s = game.s; Audio.onTrainHeard = () => { if (game.s) { game.s.flags.trainSong = true; try { game.save(); } catch (e) {} } };
  // owner 2026-12-12 5:39 AM PT: "i did it again is only supposed to play once in training from there on its random songs that are played".
  // Only in real training (meadow, not skipped, not finished) and only if this save has not started it yet (trainSong is now set the
  // moment it starts, so a reload or a level change mid-song never replays it). Not in the random pool (Audio.reserved).
  if (!s.trainingDone && !s.flags.trainSong && !s.flags.skipTraining && (!s.area || s.area === 'meadow') && Audio.list && Audio.list.trainingTrackId) Audio.fixedId = Audio.list.trainingTrackId; // training owns its song
  else if (Audio.list && Audio.fixedId && Audio.fixedId === Audio.list.trainingTrackId) Audio.fixedId = null;
  Audio.start(true);
  if (s.area === 'realm1') { await enterRealm1(true); return; }
  if (s.area === 'level' && s.lvl) { await game.enterLevel(s.lvl.cur, true); return; }
  game.story.setupMeadow(); setTimeout(scopeAllLights, 50);
  UI.showHud(true);
  if (!s.flags.prologue) { UI.fade(true); await new Promise(r => setTimeout(r, 400)); if (ngOpening(game)) await secretOpening(game); else await game.story.prologue(); }   // README 192: New Game+ Secret Opening
  else placeInMeadow();
  if (Input.device === 'kbm') Input.requestLock();
  const st = game.story;
  if (s.flags.bowGiven) { st.tieBow(); st.girl.mode = 'follow'; st.cat.mode = 'follow'; st.tears.emitRate = 0; } else { st.girl.place(MP.girlGarden, Math.PI); st.cat.mode = 'follow'; if (Store.rosie && s.flags.prologue) herEyes(st.A.GIRL, true); }
  if (!s.flags.portalBlack) { st.sm.a.setEnabled(true); if (!s.flags.prologue || s.lesson === 0) st.sm.place(V3(3, 0.43, -17.5)); else st.sm.place(game.player.pos.add(V3(2.5, 0, 2.5))); st.startTraining(s.lesson || 0); }
  else { st.sm.a.setEnabled(false); st.smoke.stop(); st.girl.a.setEnabled(false); game.world.setPortal(s.flags.portalPurple ? 'purple' : 'black');
    if (s.flags.portalPurple) { UI.objective('Step through the purple portal with the Cat.', 'THE PORTAL'); game.addInteract('enterPortal', MP.portal, 'Step through the portal', () => { if (game.story.levelReady()) game.enterRealm1(); }, { verb: 'Enter', r: 4.5 }); game.world.portalParticles.emitRate = 120; }
    else { UI.objective('The portal is black. Play the Pink Cello at the stones.', 'THE PORTAL'); game.addInteract('playCello', MP.portal, 'Play the Pink Cello', () => st.playCello(), { verb: 'Play', r: 7 }); }
    game.setMarker(MP.portal); }
  if (Store.rosie && !s.trainingDone) UI.toast('YELLOW DRESS: you are Her. Back to my game is on the title screen.');
  UI.applyTouchVisibility(); game.refreshContext();
}
function placeInMeadow() {
  const s = game.s; const p = s.pos ? V3(s.pos.x, s.pos.y, s.pos.z) : (s.checkpoint ? V3(s.checkpoint.x, 0, s.checkpoint.z) : MP.start);
  game.player.teleport(p, s.pos ? s.pos.yaw : 0); game.cam.recenter(game.player.yaw); UI.fade(false);
}

// after the ending (levels-flow.js reunion -> credits): save and go back to the title screen, the same way Pause -> Main menu does
game.toTitle = () => { try { game.save(); } catch (e) {} location.reload(); };

// ---------------- Realm 1 ----------------
game.enterRealm1 = (fromSave = false) => enterRealm1(fromSave);
async function enterRealm1(fromSave) {
  const g = game, s = g.s; g.removeInteract('enterPortal');
  if (!s.realm1) s.realm1 = { cleared: false };
  if (!Number.isInteger(s.realm1.level)) {
    s.realm1.level = s.realm1.cleared ? 2 : 1;
    if (s.realm1.level === 2) { s.pos = null; s.checkpoint = null; }
  }
  if (s.realm1.level2Intro == null) s.realm1.level2Intro = false;
  if (s.realm1.level2Cleared == null) s.realm1.level2Cleared = false;
  const level = s.realm1.level;
  if (!fromSave) {
    const c = MP.portal; const pp = g.player.pos;
    await new Cutscene(g, [
      { cam: { pos: [c.x + 3, c.y + 2, c.z - 9], look: [c.x, c.y + 1.2, c.z], pos2: [c.x + 1, c.y + 1.6, c.z - 6] }, dur: 2.6, line: ['', 'He steps through with the Cat. Behind them, the broken hearts scatter through every level of every realm.'],
        act: () => { g.player.teleport(V3(c.x, c.y, c.z - 2), 0); g.story.cat.place(V3(c.x - 0.8, c.y, c.z - 2.4), 0); }, tick: (dt, t) => { if (Math.random() < dt * 30) FX.burst(V3(c.x, c.y + 1.2, c.z), '#ff2d7a', 3, { p0: 6, p1: 14, g: -1, up: 0.6 }); } },
    ]).run();
  }
  UI.fade(true); await new Promise(r => setTimeout(r, 650));
  // tear down whatever world is loaded (the meadow, or a level when the Pink Whale flies back to Levels 1-2): 2026-12-09 this is
  // levels-flow.js teardown() (bossFight, boss bar, companions, Keeper/Shardwright/Dragon/Whale actors, projectiles, the GPU
  // rule's texture/material release), no longer a second, shorter copy here
  g.teardownWorld();
  s.area = 'realm1'; s.trainingDone = true; Audio.clearFixed(); if (!fromSave) s.checkpoint = null;
  const track = g.trackWorld(); g.world = await buildRealm1(g); g.world.trackNew = track; setupRealm1Entities(g, g.story); setTimeout(scopeAllLights, 50); freezeStaticMaterials();
  const keeper = g.actors.KEEPER || (g.actors.KEEPER = await (await import('./actors.js')).loadActor('THE_KEEPER'));
  keeper.setEnabled(true); keeper.setPos(R1.keeper.x, g.world.groundAt(R1.keeper.x, R1.keeper.z), R1.keeper.z); keeper.setYaw(Math.PI * 0.8);
  // the Keeper's lantern light: made once and kept on the Keeper (2026-12-09: a new PointLight was added on every Realm 1 entry)
  if (!keeper._lanternLight || keeper._lanternLight.isDisposed()) { const kl = new B.PointLight('keeperL', V3(0.5, 1.3, 0.5), G.scene); kl.parent = keeper.pivot; kl.diffuse = new B.Color3(1, 0.8, 0.35); kl.intensity = 1.2; kl.range = 6; keeper._lanternLight = kl; }
  g.world.particles('keeperMotes', { emitter: keeper.pivot.position.add(V3(0.6, 1.2, 0.4)), box: [0.3, 0.3, 0.3], cap: 60, rate: 12, c1: '#ffd36aff', c2: '#fff0b0ff', minSize: 0.03, maxSize: 0.08, life: [1, 2.5], gravity: V3(0, -0.3, 0), d1: V3(-0.1, -0.1, -0.1), d2: V3(0.1, 0.1, 0.1) });
  const start = level === 1 ? R1.start : R1.level2Start;
  const sp = s.checkpoint && fromSave ? V3(s.checkpoint.x, 0, s.checkpoint.z) : (fromSave && s.pos ? V3(s.pos.x, s.pos.y, s.pos.z) : start);
  g.player.teleport(sp, fromSave && s.pos ? s.pos.yaw : 0); g.cam.recenter(g.player.yaw);
  const cat = g.story.cat; cat.place(sp.add(V3(1.2, 0, -1))); cat.mode = 'follow';
  // Shadow Man waits in the arena
  const smA = g.actors.SHADOW_MAN; const smPos = level === 1 ? R1.arena.add(V3(0, 0, 4)) : R1.level2Start.add(V3(4, 0, 3));
  smA.setEnabled(true); smA.setPos(smPos.x, g.world.groundAt(smPos.x, smPos.z), smPos.z); smA.setYaw(Math.PI); g.story.sm.mode = 'idle'; g.story.smoke.start();
  g.companions = [cat, g.story.sm];
  UI.showHud(true); UI.fade(false); g.save();
  if (level === 1 && !s.realm1.intro) {
    await UI.card('<small>Realm 1 · Level 1</small><h2>WHISPERING WOODS</h2><p>"Patience starts with your own feet. One step, then the next."</p>', 3200);
    const h = g.world.groundAt(0, 6);
    await new Cutscene(g, [
      { cam: { pos: [3, h + 2.2, -4], look: [0, h + 0.6, 12], pos2: [2, h + 1.8, -1] }, dur: 3, line: ['', 'Broken hearts glow on the forest path like breadcrumbs.'] },
      { cam: { pos: [1.6, h + 1.7, 2.4], look: [g.player.pos.x, h + 1.5, g.player.pos.z] }, line: ['LIL SYNN', 'These are hers. Every one is something I said.'], dof: 2.6 },
      { cam: { pos: [R1.keeper.x + 3, h + 2, R1.keeper.z - 3], look: [R1.keeper.x, h + 1.6, R1.keeper.z] }, dur: 3.2, line: ['', 'At the edge of the woods, a tall figure in a cloak stands at the threshold. His golden lantern glows. He says nothing.'], dof: 4 },
    ]).run();
    s.realm1.intro = 1; g.save();
  } else if (level === 2 && !s.realm1.level2Intro) {
    await UI.card('<small>Whispering Woods · Level 2 / 41</small><h2>THE QUIET GROVE</h2><p>The creatures are frightened. Find the grove beyond the clearing.</p>', 2600);
    await new Cutscene(g, [
      { cam: { pos: [R1.level2Start.x + 3, 3, R1.level2Start.z - 2], look: [R1.level2Start.x, 1.4, R1.grove.z], pos2: [R1.level2Start.x + 1.5, 2.4, R1.level2Start.z] }, dur: 2.6, line: ['SHADOW MAN', 'Fear makes people sharp. Notice when it happens to you.'] },
      { cam: { pos: [R1.level2Start.x - 1.5, 1.8, R1.level2Start.z - 4], look: [R1.grove.x, 1, R1.grove.z] }, line: ['LIL SYNN', 'Then I will listen before I answer.'] },
    ]).run();
    s.realm1.level2Intro = true; g.save();
  }
  realm1Objective();
  installNpcQuests(g, { key: 'r1', w: g.world, pos: R1.merchant.add(V3(-3.2, 0, 2.6)), mobs: ['moss', 'fox'], levelN: level });   // Rosa's quests start here (2026-12-09)
  g.addInteract('keeper', R1.keeper, 'Look at the cloaked figure', () => UI.say('???', '(One golden eye watches you from behind the mask. The lantern holds no light at all. Something inside it moves, like a memory.)'), { verb: 'Look', r: 3 });
  g.story.r1BossReset = () => { realm1Objective(); };
  if (Input.device === 'kbm') Input.requestLock();
  UI.applyTouchVisibility();
}
function realm1Objective() {
  const g = game, s = g.s;
  if (!s.realm1.cleared) {
    UI.objective('Follow the broken hearts through the woods. Find Shadow Man in the clearing.', 'WHISPERING WOODS · LEVEL 1'); g.setMarker(R1.arena);
    g.removeInteract('boss');
    g.addInteract('boss', R1.arena.add(V3(0, 0, 4)), 'Face Shadow Man', () => startBoss(), { verb: 'Face', r: 6 });
    return;
  }
  g.removeInteract('boss');
  if (!s.realm1.level2Cleared) {
    UI.objective('Calm the frightened creatures, then restore the grove beyond the clearing.', 'WHISPERING WOODS · LEVEL 2'); g.setMarker(R1.grove);
    return;
  }
  UI.objective('The Quiet Grove is restored. Follow the trail on to Level 3.', 'WHISPERING WOODS · LEVEL 2 COMPLETE'); g.setMarker(R1.grove);
  g.removeInteract('next'); g.addInteract('next', R1.grove, 'Follow the trail to Level 3', () => { g.removeInteract('next'); g.enterLevel(3); }, { verb: 'Go', r: 5 });
}
game.realm1Objective = realm1Objective;
async function startBoss() {
  const g = game, s = g.s; g.removeInteract('boss'); const smA = g.actors.SHADOW_MAN; const A = R1.arena; const y = g.world.groundAt(A.x, A.z);
  g.player.teleport(V3(A.x, y, A.z - 6), 0); smA.setPos(A.x, y, A.z + 4); smA.setYaw(Math.PI);
  await new Cutscene(g, [
    { cam: { pos: [A.x - 4, y + 2.2, A.z - 9], look: [A.x, y + 1.6, A.z + 2], pos2: [A.x - 2, y + 2, A.z - 7] }, dur: 2.4, line: ['', 'SHADOW MAN · FIRST TEST'], act: () => g.world.barrier.setEnabled(true) },
    { cam: { pos: [A.x + 1.4, y + 2, A.z + 0.5], look: [A.x, y + 2, A.z + 4] }, line: ['SHADOW MAN', 'You made it through the portal. Most people turn back the moment it goes dark.'], dof: 3.4 },
    { cam: { pos: [A.x - 1, y + 1.8, A.z - 3], look: [A.x, y + 1.5, A.z - 6] }, line: ['LIL SYNN', 'Where is she?'] },
    { cam: { pos: [A.x + 1.4, y + 2, A.z + 0.5], look: [A.x, y + 2, A.z + 4] }, line: ['SHADOW MAN', "Show me what you learned. Not how hard you hit: how you treat what's in front of you."] },
  ]).run();
  UI.toast('His LYRICS book blocks everything until he staggers. Dodge, wait, then strike.', 4200);
  const boss = g.boss || (g.boss = new ShadowBoss(g, smA)); boss.onDefeated = () => bossWon(); boss.begin(); g.story.sm.mode = 'boss';
  g.story.sm.custom = () => 0;
}
async function bossWon() {
  const g = game, s = g.s; const smA = g.actors.SHADOW_MAN; const p = smA.pivot.position;
  await new Cutscene(g, [
    { cam: { pos: [p.x + 2.4, p.y + 1.8, p.z - 2.4], look: [p.x, p.y + 1.4, p.z] }, dur: 2.2, line: ['', 'He kneels. The smoke settles.'], act: () => { smA.body.position.y = -0.4; } },
    { cam: { pos: [p.x + 1.6, p.y + 1.6, p.z - 1.8], look: [p.x, p.y + 1.2, p.z] }, line: ['SHADOW MAN', 'Not bad. But strength isn\'t the lesson. Kindness is. 368 more steps, LIL SYNN.'], dof: 2.4 },
    { cam: { pos: [p.x - 3, p.y + 2.5, p.z - 4], look: [p.x, p.y + 1, p.z] }, dur: 2, line: ['', 'He dissolves into the dark between the trees.'], tick: (dt, t) => smA.pivot.scaling.setAll(Math.max(0.05, 1 - t / 2)), end: () => { smA.setEnabled(false); smA.pivot.scaling.setAll(1); smA.body.position.y = 0; g.story.smoke.stop(); } },
  ]).run();
  s.realm1.cleared = true; s.realm1.level = 2; s.syn += 5; g.addXP(25);
  const start = R1.level2Start; g.player.teleport(V3(start.x, g.world.groundAt(start.x, start.z), start.z), 0); s.checkpoint = null; g.save(); UI.updateHud();
  await UI.card(`<small>Level complete</small><h2>WHISPERING WOODS · 1 / 41</h2><p>Broken hearts collected: ${s.brokenTotal}. "Every heart you pick up is one thing you can make right."</p><small>Phase 2 continues the road</small>`, 4200);
  await g.enterRealm1(true);
}

main().catch(e => { console.error(e); $('#bootMsg').textContent = 'Something went wrong while loading: ' + e.message; });

// 2026-12-05 (owner yes): a quality change applies lighting/post at once, but character model tiers, grass, flowers and
// tree detail are built at load. When the preset differs from the one the world was built with, offer a reload (game saved first).
function qualityReloadPrompt(game) {
  let el = document.getElementById('rthReload');
  if (G.preset === G.bootPreset) { if (el) el.remove(); return; }
  if (!el) { el = document.createElement('div'); el.id = 'rthReload';
    el.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:99999;background:rgba(20,8,28,.94);color:#fff;border:1px solid #c58cff;border-radius:12px;padding:10px 12px;font:600 13px system-ui,sans-serif;display:flex;gap:10px;align-items:center;max-width:92vw;box-shadow:0 6px 24px rgba(0,0,0,.5)';
    document.body.appendChild(el); }
  el.innerHTML = '<span>Reload to finish switching to ' + G.preset + ' (characters, grass, trees). Your game is saved first.</span>'
    + '<button data-r="go" style="background:#c58cff;color:#1a0b24;border:0;border-radius:8px;padding:6px 10px;font-weight:700">Reload</button>'
    + '<button data-r="later" style="background:transparent;color:#ddd;border:1px solid #777;border-radius:8px;padding:6px 10px">Later</button>';
  el.querySelector('[data-r=go]').onclick = () => { try { game.save && game.save(); } catch (e) {} location.reload(); };
  el.querySelector('[data-r=later]').onclick = () => el.remove();
}
