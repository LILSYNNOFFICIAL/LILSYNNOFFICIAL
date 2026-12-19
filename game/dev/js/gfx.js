// Rendering: engine, quality presets, post-processing, sky, procedural textures & materials.
import { Store } from './save.js';
import { autoCap, syncSSAO, ssaoShed, autoProbe, lowPlusWanted } from './graphics-pipeline.js';   // owner log 153: tiers, SSAO, Firefox+iGPU cap
const B = window.BABYLON;
// Props built from MeshBuilder spheres never pass a segment count; Babylon's default (32) is ~2k triangles for a
// 7 cm eye. Default to 12 segments; callers that pass segments keep theirs.
if (B && B.MeshBuilder && !B.MeshBuilder._rthSeg) { const cs = B.MeshBuilder.CreateSphere; B.MeshBuilder.CreateSphere = (n, o = {}, s) => cs(n, Object.assign({ segments: 12 }, o), s); B.MeshBuilder._rthSeg = true; }

export const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));

// Quality presets. scale = base render scale (1 = native CSS pixels x dpr cap). The frame-time governor may lower
// the render scale down to minScale (desktop never below 0.75) and only then trims effects. LOW really is lighter:
// no shadow map (blob shadows), no bloom / glow, MSAA off, fewer grass blades, shorter view distance.
// Budget (game4, Dec 2026): LOW targets an integrated GPU (Intel UHD / Iris) at 1080p: <=150k triangles and <=80 draw
// calls on screen, textures capped at 1024 px, no post-process pipeline at all (disposed, not just disabled), no glow
// layer, no shadow map, no grass, coarse terrain (terr = terrain subdivision factor) and low-poly trees / rocks.
const isFirefox = /Firefox\//.test(navigator.userAgent);
// Firefox only (perf pass 2026-12-04, owner: the lag is Firefox-only): render at most 1 device pixel per CSS pixel on every
// preset (a 125-150 % Windows display scale otherwise renders 1.56-2.25x the pixels). Chrome/Edge keep their per-preset cap.
const FF_DPR = isFirefox ? 1 : 0;
// graphics pass 2 (2026-12-14): LOW far 220 -> 245 m (with the lower fog floor the far plane would otherwise show; small props are distance-culled anyway)
export const PRESETS = {
  LOW: { scale: 1.0, minScale: 0.75, shadows: 0, bloom: false, glow: false, post: false, grass: 2500, flowers: 400, dpr: 1, fx: false, sharpen: false, msaa: 1, particles: 0.25, far: 245, glowRatio: 0, whale: false, texCap: 2048, terr: 0.45, treeSub: 1, rockSub: 1, lite: true },
  MEDIUM: { scale: 1.0, minScale: 0.75, shadows: 1024, bloom: true, glow: true, post: true, grass: 6000, flowers: 900, dpr: FF_DPR || 1.25, fx: false, sharpen: true, msaa: 1, particles: 0.6, far: 340, glowRatio: 0.25, whale: true, texCap: 2048, terr: 0.7, treeSub: 2, rockSub: 2, lite: false },
  HIGH: { scale: 1.0, minScale: 0.75, shadows: 2048, bloom: true, glow: true, post: true, grass: 14000, flowers: 2000, dpr: FF_DPR || 1.5, fx: true, sharpen: true, msaa: isFirefox ? 1 : 4, particles: 1, far: 520, glowRatio: 0.35, whale: true, texCap: 2048, terr: 1, treeSub: 3, rockSub: 3, lite: false, treeShadows: true },
  ULTRA: { scale: 1.0, minScale: 0.8, shadows: 2048, bloom: true, glow: true, post: true, grass: 24000, flowers: 3200, dpr: FF_DPR || 2, fx: true, sharpen: true, msaa: 4, particles: 1.3, far: 800, glowRatio: 0.45, whale: true, texCap: 4096, terr: 1, treeSub: 3, rockSub: 3, lite: false, treeShadows: true },
};
// README 172 (owner: "thinner LOW grass/ground on phones ... leads keep full detail"): on a PHONE at LOW only, the ground layer is thinner:
// grass tufts x0.6, flowers x0.6, leaf carpet x0.55, terrain subdivisions x0.75. LIL SYNN, the Cat and every other model are untouched.
// window.__rthPhone = 1 lets the headless harnesses measure it on a desktop browser.
export const phoneLow = () => G.preset === 'LOW' && (isMobile || !!window.__rthPhone);
export const thinLow = k => phoneLow() ? k : 1;
// terrain subdivisions for a level, scaled by preset (HIGH = the level's full value)
export const terrSubdiv = (full) => Math.max(48, Math.round(full * G.P.terr * thinLow(0.75)));
export function resolvePreset() {
  const q = Store.settings.quality;
  // phones: HIGH / ULTRA are PC-only (owner 2026-12-05 7:07 AM PT: Moto G errors above LOW); clamp to MEDIUM
  if (q !== 'AUTO') return isMobile && (q === 'HIGH' || q === 'ULTRA') ? 'MEDIUM' : q;
  // AUTO: the result of the one-time GPU benchmark (see autoBenchmark), else a safe start
  if (G.softwareGL) return 'LOW';
  // owner log 153 (2026-12-13): AUTO never goes above LOW on Firefox + an integrated GPU or after a context loss (graphics-pipeline.js autoCap)
  if (Store.settings.autoPreset && PRESETS[Store.settings.autoPreset]) return autoCap(Store.settings.autoPreset);
  // first launch: start on LOW (the benchmark upgrades if the GPU is clearly fast enough)
  return 'LOW';
}

export const G = { engine: null, scene: null, pipeline: null, glow: null, shadow: null, sun: null, hemi: null, preset: 'HIGH', P: PRESETS.HIGH, sky: null, probe: null, time: 0, casters: new Set(), blobs: [] };

export function createEngine(canvas) {
  // Firefox (owner 2026-12-04: the lag is Firefox-only; Chrome/Edge on the same AMD iGPU are fine): no stencil buffer
  // (nothing in the game uses one) and an opaque canvas (alpha:false; the sky covers every pixel) so Firefox's
  // compositor does not blend the whole canvas with the page every frame, and no MSAA on the default framebuffer (the 2nd
  // argument; it overrides options.antialias, so Chrome/Edge keep the MSAA they always had). Other browsers: unchanged.
  const engine = new B.Engine(canvas, !isFirefox, { preserveDrawingBuffer: false, stencil: !isFirefox, alpha: isFirefox ? false : undefined, antialias: false, powerPreference: 'high-performance', adaptToDeviceRatio: false, doNotHandleContextLost: false }, false);
  // 'ff' class on <html> and <body> (set here, after the access gate, so the gate card is untouched): Firefox-only CSS
  if (isFirefox) { document.documentElement.classList.add('ff'); if (document.body) document.body.classList.add('ff'); }
  G.engine = engine;
  detectRenderer(engine);
  // texture size cap by preset: Babylon rescales any texture larger than caps.maxTextureSize at upload time
  try { const P0 = PRESETS[resolvePreset()]; const caps = engine.getCaps(); G.hwMaxTex = caps.maxTextureSize; caps.maxTextureSize = Math.min(caps.maxTextureSize, P0.texCap); } catch (e) {}
  // Draco decoder is vendored (no CDN) and decodes in Web Workers, off the main thread
  const draco = { wasmUrl: 'vendor/draco/draco_wasm_wrapper_gltf.js', wasmBinaryUrl: 'vendor/draco/draco_decoder_gltf.wasm', fallbackUrl: 'vendor/draco/draco_decoder_gltf.js' };
  if (B.DracoDecoder && B.DracoDecoder.DefaultConfiguration) Object.assign(B.DracoDecoder.DefaultConfiguration, draco);
  if (B.DracoCompression && B.DracoCompression.Configuration) B.DracoCompression.Configuration.decoder = Object.assign(B.DracoCompression.Configuration.decoder || {}, draco);
  if (B.DracoCompression) B.DracoCompression.DefaultNumWorkers = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 4) - 1));
  return engine;
}

// Software WebGL (SwiftShader / llvmpipe / Microsoft Basic Render Driver / Firefox software WebRender): hardware
// acceleration is off, so the game forces LOW and shows a one-line notice.
function detectRenderer(engine) {
  let r = '', v = '';
  try { const gl = engine._gl; const ext = gl.getExtension('WEBGL_debug_renderer_info'); r = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER); v = ext ? gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) : gl.getParameter(gl.VENDOR); } catch (e) {}
  G.renderer = String(r || ''); G.glVendor = String(v || ''); G.webgl = engine.webGLVersion; G.isFirefox = isFirefox;
  let soft = /swiftshader|llvmpipe|softpipe|basic render|software|mesa offscreen|microsoft basic/i.test(G.renderer + ' ' + G.glVendor);
  if (!soft) { try { const c = document.createElement('canvas'); const t = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) || c.getContext('webgl', { failIfMajorPerformanceCaveat: true }); if (!t) soft = true; else { const lx = t.getExtension('WEBGL_lose_context'); lx && lx.loseContext(); } } catch (e) {} }
  G.softwareGL = soft;
}
// pass 2: LOW+ (auto probe proved headroom) renders up to 1.25 device pixels per CSS pixel: sharper on high-dpi phones / laptops
function baseScale() { const dpr = Math.min(window.devicePixelRatio || 1, G.P.dpr * (lowPlusWanted() ? 1.25 : 1)); return 1 / (G.P.scale * dpr); }
export function applyQuality(scene) {
  const prev = G.preset;
  G.preset = resolvePreset(); G.P = PRESETS[G.preset];
  G.renderScale = 1; G.fxLevel = 0; G.engine.setHardwareScalingLevel(baseScale());
  ensurePost(scene);
  const p = G.pipeline;
  if (p) {
    p.samples = isMobile ? 1 : G.P.msaa; p.fxaaEnabled = G.P.msaa < 2;
    p.bloomEnabled = G.P.bloom; p.bloomScale = 0.5; p.bloomKernel = G.preset === 'MEDIUM' ? 48 : 64;
    p.grainEnabled = false; p.chromaticAberrationEnabled = G.P.fx; p.sharpenEnabled = G.P.sharpen;
  }
  setupShadows(scene);
  if (G.glow) { G.glow.isEnabled = G.P.glow || lowPlusWanted(); }
  freezeStaticMaterials(scene);
  refreshPropCull();
  // view distance: far-clip + fog hide the cut
  if (scene && scene.activeCamera) scene.activeCamera.maxZ = G.P.far;
  fogFloor(scene);
  // grass / flower density applies live through thinInstanceCount
  for (const m of (G.densityMeshes || [])) if (!m.isDisposed()) m.thinInstanceCount = Math.min(m.metadata.full, Math.round(m.metadata.full * m.metadata.frac()));
  for (const b of G.blobs) if (!b.isDisposed()) b.setEnabled(!G.shadow || b.metadata?.static);
  if (prev !== G.preset && G.onPreset) G.onPreset(G.preset);
}

// fog always swallows the far clip so there is never a hard edge (exp2: ~8% visibility left at the far plane)
// pass 2 (2026-12-14): 1.45 / far (~12 % left at the far plane) instead of 1.6: on LOW (far 220) the floor was thicker than most levels' own fog, the grey wash
export function fogFloor(scene = G.scene) { if (!scene) return; if (G.worldFog == null) G.worldFog = scene.fogDensity; scene.fogDensity = Math.max(G.worldFog, FOG_K / G.P.far); }
export const FOG_K = 1.45;
export function setWorldFog(d) { G.worldFog = d; fogFloor(); }

// Frame-time governor: targets 60 fps (30 if chosen). Lowers render scale first (never below the preset floor),
// then sheds effects (bloom -> glow -> shadow refresh every 2nd frame). Recovers in the reverse order.
export function dynamicResolution(dt) {
  const target = Store.settings.fpsTarget === '30' ? 30 : 60; const budget = 1000 / target;
  const ms = G.engine.getDeltaTime(); if (!(ms > 0) || ms > 250) return;
  G._ft = G._ft == null ? ms : G._ft + (ms - G._ft) * 0.08; G._acc = (G._acc || 0) + dt;
  if (G._acc < 0.5) return; G._acc = 0; G.fps = 1000 / G._ft;
  const minS = isMobile ? 0.6 : G.P.minScale; const p = G.pipeline;
  // Firefox only (perf pass 2026-12-04): every render-scale change resizes the WebGL canvas, which in Firefox reallocates
  // the drawing buffer and re-layers the compositor (a visible hitch). Chrome/Edge absorb it; Firefox on a marginal iGPU
  // could see it every 0.5 s as the governor hunted around the budget. In Firefox the governor therefore acts only after
  // 2 s straight over budget (4 s under), and steps between a few fixed scales (1 / 0.85 / 0.75) instead of creeping.
  if (isFirefox) {
    const over = G._ft > budget * 1.1, under = G._ft < budget * 0.82;
    G._ffOver = over ? (G._ffOver || 0) + 1 : 0; G._ffUnder = under ? (G._ffUnder || 0) + 1 : 0;
    if ((over && G._ffOver < 4) || (under && G._ffUnder < 8)) return;
    G._ffOver = 0; G._ffUnder = 0;
  }
  // graphics pass 2: runtime quality probe (AUTO only; LOW -> LOW+ glow -> MEDIUM on computers, undone when over budget)
  { const r = autoProbe(budget, () => applyQuality(G.scene)); if (r) { console.info('[rth] auto probe ' + r); return; } }
  // owner log 153: SSAO (high tier only) is the first thing shed when over budget and the last thing restored
  if (G.ssao && G._ft > budget * 1.1 && G._ssaoOn !== false) { ssaoShed(true); return; }
  if (G.ssao && G._ssaoOn === false && G._ft < budget * 0.7 && !G.fxLevel && G.renderScale >= 0.999) { ssaoShed(false); return; }
  if (G._ft > budget * 1.1) {
    if (G.renderScale > minS + 1e-3 && !G.lockScale) G.renderScale = isFirefox ? ffStep(G.renderScale, -1, minS) : Math.max(minS, G.renderScale * 0.92);
    else if (G.fxLevel < 3) { G.fxLevel++; if (G.fxLevel === 1 && p) p.bloomEnabled = false; if (G.fxLevel === 2 && G.glow) G.glow.isEnabled = false; if (G.fxLevel === 3 && G.shadow) G.shadow.getShadowMap().refreshRate = 2; }
  } else if (G._ft < budget * 0.82) {
    if (G.fxLevel > 0) { if (G.fxLevel === 3 && G.shadow) G.shadow.getShadowMap().refreshRate = 1; if (G.fxLevel === 2 && G.glow) G.glow.isEnabled = G.P.glow || lowPlusWanted(); if (G.fxLevel === 1 && p) p.bloomEnabled = G.P.bloom; G.fxLevel--; }
    else if (G.renderScale < 1) G.renderScale = isFirefox ? ffStep(G.renderScale, 1, minS) : Math.min(1, G.renderScale / 0.95);
  } else return;
  G.engine.setHardwareScalingLevel(baseScale() / G.renderScale);
  // a cheap sharpen pass keeps a downscaled frame crisp
  if (p) { p.sharpenEnabled = G.P.sharpen || G.renderScale < 0.99; p.sharpen.edgeAmount = G.renderScale < 0.99 ? 0.3 : 0.18; }
}

// Firefox render-scale ladder (see dynamicResolution): next step down (dir -1, never below the preset floor) or up (dir 1)
const FF_STEPS = [1, 0.85, 0.75, 0.6];
function ffStep(cur, dir, minS) {
  if (dir < 0) { const n = FF_STEPS.find(v => v < cur - 1e-3); return Math.max(minS, n == null ? minS : n); }
  const up = FF_STEPS.slice().reverse().find(v => v > cur + 1e-3); return Math.min(1, up == null ? 1 : up);
}

// One-time GPU benchmark for AUTO (first launch). The game always starts on LOW; during the title fly-over it times
// 90 frames two ways: the real frame interval (vsync-bound fps) and the cost of scene.render() + gl.finish() (actual
// CPU + GPU work, independent of vsync). Below 50 fps -> stays LOW. Only a GPU with lots of headroom is upgraded.
export function autoBenchmark(onDone) {
  const S = Store.settings; if (S.quality !== 'AUTO' || S.autoPreset) return;
  const eng = G.engine, gl = eng._gl, sc = G.scene; let n = 0, sumDt = 0, sumWork = 0, skip = 40, t0 = 0;
  G.benchmarking = true; G.lockScale = true; eng.setHardwareScalingLevel(baseScale());
  const ob = sc.onBeforeRenderObservable.add(() => { t0 = performance.now(); });
  const oa = sc.onAfterRenderObservable.add(() => {
    if (skip-- > 0) return; try { gl.finish(); } catch (e) {} const work = performance.now() - t0; const dt = eng.getDeltaTime();
    if (dt > 0 && dt < 500) { sumDt += dt; sumWork += work; n++; }
    if (n < 90) return;
    sc.onBeforeRenderObservable.remove(ob); sc.onAfterRenderObservable.remove(oa); G.benchmarking = false; G.lockScale = false;
    const fps = 1000 / (sumDt / n), wavg = sumWork / n; // measured on LOW at native resolution
    let pick = 'LOW';
    if (!G.softwareGL && fps >= 50) pick = isMobile ? (wavg < 5 ? "MEDIUM" : "LOW") : (wavg < 3.5 ? "HIGH" : wavg < 6.5 ? "MEDIUM" : "LOW");
    S.autoPreset = pick; S.autoBenchMs = +wavg.toFixed(1); S.autoBenchFps = Math.round(fps); Store.saveSettings();
    applyQuality(sc); onDone && onDone(pick, wavg, fps);
  });
}
export function setupScene(engine) {
  const scene = new B.Scene(engine);
  G.scene = scene;
  scene.clearColor = new B.Color4(0.55, 0.62, 0.8, 1);
  scene.ambientColor = new B.Color3(0.2, 0.2, 0.25);
  scene.fogMode = B.Scene.FOGMODE_EXP2; scene.fogDensity = 0.006; scene.fogColor = new B.Color3(0.86, 0.78, 0.84);
  scene.collisionsEnabled = false; scene.skipPointerMovePicking = true;
  scene.autoClear = false; scene.autoClearDepthAndStencil = true;
  const hemi = new B.HemisphericLight('hemi', new B.Vector3(0.2, 1, 0.1), scene);
  hemi.intensity = 0.55; hemi.diffuse = new B.Color3(1.0, 0.93, 0.96); hemi.groundColor = new B.Color3(0.32, 0.36, 0.22); hemi.specular = new B.Color3(0, 0, 0);
  const sun = new B.DirectionalLight('sun', new B.Vector3(-0.45, -0.75, 0.5), scene);
  sun.position = new B.Vector3(60, 90, -60); sun.intensity = 2.4; sun.diffuse = new B.Color3(1.0, 0.88, 0.74);
  sun.shadowMinZ = 1; sun.shadowMaxZ = 260;
  G.hemi = hemi; G.sun = sun;
  setupPropCull(scene);
  return scene;
}

// Small-prop distance culling (perf pass 2026-12-04): on LOW and MEDIUM a small static or moving prop (bounding radius
// under 1.2 m: pots, lanterns, chest trim, NPC parts, enemy bodies, kitten...) is not drawn once it is so far away that it
// would cover only ~1-2 pixels (distance > radius x cullK, never closer than 30 m). Uses Babylon's LOD with an empty
// level, so it costs nothing per frame beyond a distance check. HIGH / ULTRA keep everything. Never touches characters
// (skinned), instance templates, thin-instance fields (grass, flowers), the sky, the objective arrow or the lock ring.
const CULL_K = { LOW: 350, MEDIUM: 550 };
const CULL_SKIP = new Set(['arrow', 'arrowTip', 'lockRing', 'blobTpl']);
function cullable(m) {
  if (!(m instanceof B.Mesh) || m.isDisposed() || m.skeleton || m.hasThinInstances || m.alwaysSelectAsActiveMesh || m.infiniteDistance || m.applyFog === false) return false;
  if (CULL_SKIP.has(m.name) || (m.metadata && (m.metadata.instancedTemplate || m.metadata.noCull || m.metadata.ground)) || (m.instances && m.instances.length)) return false;
  if (!m.getTotalVertices() || !m.isEnabled(false) || (G.actorMeshes && G.actorMeshes.includes(m))) return false;   // disabled = an instance template (hearts, bows)
  for (let p = m.parent; p; p = p.parent) if (p.name === '__root__') return false;   // loaded glTF models (characters, Cat, whale cloud, Keeper)
  if (m.getLODLevels && m.getLODLevels().some(l => l.mesh !== null)) return false;
  return true;
}
function cullOne(m) {
  if (!cullable(m)) return;
  m.computeWorldMatrix(true); const r = m.getBoundingInfo().boundingSphere.radiusWorld;
  if (!(r > 0) || r >= 1.2) return;
  (G.cullMeshes = G.cullMeshes || new Set()).add(m); m.onDisposeObservable.addOnce(() => G.cullMeshes.delete(m));
  m._rthCullR = r; applyCull(m);
}
function applyCull(m) {
  m.removeLODLevel(null); const k = CULL_K[G.preset];
  if (k) m.addLODLevel(Math.max(30, m._rthCullR * k), null);
}
export function setupPropCull(scene) {
  scene.onNewMeshAddedObservable.add(m => { setTimeout(() => cullOne(m), 0); });
}
export function refreshPropCull() { if (G.cullMeshes) for (const m of G.cullMeshes) if (!m.isDisposed()) applyCull(m); }

// One shadow-casting light (the sun). The shadow map only holds characters / NPCs / enemies (512-2048 by preset);
// static scenery gets baked contact shadows instead (blob decals, see bakeBlobShadows). LOW: no shadow map, blob shadows for characters.
export function setupShadows(scene) {
  const size = G.P.shadows;
  if (G.shadow && (!size || G.shadow.getShadowMap().getSize().width !== size)) { G.shadow.dispose(); G.shadow = null; }
  if (!size || G.shadow) return G.shadow;
  const sg = new B.ShadowGenerator(size, G.sun);
  sg.usePercentageCloserFiltering = true; sg.filteringQuality = G.preset === 'HIGH' || G.preset === 'ULTRA' ? B.ShadowGenerator.QUALITY_MEDIUM : B.ShadowGenerator.QUALITY_LOW;
  sg.bias = 0.0008; sg.normalBias = 0.02; sg.darkness = 0.25;
  G.sun.autoUpdateExtends = false; G.sun.autoCalcShadowZBounds = false;
  G.shadow = sg; for (const m of G.casters) if (!m.isDisposed()) sg.addShadowCaster(m, false);
  return sg;
}
// keep the shadow frustum tight around the player
export function updateShadowFrustum(center) {
  if (!G.shadow) return; const s = G.sun; const r = 28;
  s.position.copyFrom(center.add(s.direction.scale(-120)));
  s.orthoLeft = -r; s.orthoRight = r; s.orthoTop = r; s.orthoBottom = -r;
}
// Shadow casters. Only meshes flagged as characters (actors, NPCs, enemies, held props) go into the real-time shadow
// map; static scenery is skipped (it gets a baked blob instead). A TransformNode root is expanded to its child meshes
// (pushing the node itself made the shadow RTT throw every frame on MEDIUM/HIGH and froze the render loop).
export function addShadowCaster(m, children = true, character = false) {
  if (!m || !character) return;
  const list = m instanceof B.AbstractMesh ? (children ? [m, ...m.getChildMeshes(false)] : [m]) : (m.getChildMeshes ? m.getChildMeshes(false) : []);
  for (const c of list) { if (!(c instanceof B.AbstractMesh) || !c.getTotalVertices || !c.getTotalVertices()) continue; G.casters.add(c); if (G.shadow) G.shadow.addShadowCaster(c, false);
    c.onDisposeObservable.addOnce(() => G.casters.delete(c)); }
}
export const addCharacterCaster = (m) => addShadowCaster(m, true, true);
// 2026-12-05 (owner yes, 11:23 PM PT): trees cast real shadows on HIGH/ULTRA. The instanced template goes in the
// shadow map once and every placed instance draws into it; LOW/MEDIUM keep the baked blob under each tree.
export function addSceneryCaster(tpl) {
  if (!tpl || !G.P || !G.P.treeShadows) return;
  G.casters.add(tpl); if (G.shadow) G.shadow.addShadowCaster(tpl, false); tpl.onDisposeObservable.addOnce(() => G.casters.delete(tpl));
}
// soft round contact shadow under a character (LOW) or baked under static scenery (all presets); one draw call each
export function blobShadow(parent, radius = 0.45, isStatic = false) {
  const s = G.scene; if (G._blobMat && G._blobMat._rthDead) G._blobMat = null; if (!G._blobMat) { const m = new B.StandardMaterial('blobM', s); m.diffuseColor = B.Color3.Black(); m.specularColor = B.Color3.Black(); m.emissiveColor = B.Color3.Black();
    m.opacityTexture = Tex.dot(s); m.alpha = 0.55; m.disableLighting = true; m.backFaceCulling = false; m.disableDepthWrite = true; m.zOffset = -2; G._blobMat = m; }
  // every blob is a hardware instance of one hidden 2x2 quad: all character / enemy / NPC blobs = 1 draw call
  // (perf pass 2026-12-04; was one draw call each). The template lives outside any level, so teardown never disposes it.
  if (!G._blobTpl || G._blobTpl.isDisposed()) { const t = B.MeshBuilder.CreateGround('blobTpl', { width: 2, height: 2 }, s); t.isVisible = false; t.isPickable = false; t.metadata = { instancedTemplate: true }; G._blobTpl = t; }
  if (G._blobTpl.material !== G._blobMat) G._blobTpl.material = G._blobMat;
  const d = G._blobTpl.createInstance('blob'); d.scaling.set(radius, 1, radius); d.isPickable = false; d.parent = parent; d.position.y = 0.03;
  d.metadata = { static: isStatic }; d.setEnabled(isStatic || !G.shadow); G.blobs.push(d); return d;
}
// Post-processing exists only on MEDIUM and up. On LOW the pipeline and glow layer are disposed (their render
// targets and passes cost an integrated GPU several ms at 1080p); tone mapping / contrast / vignette / colour curves
// then run inside the materials through the scene's image-processing configuration, so the grade survives.
export function setupPost(scene, camera) {
  G.postCam = camera;
  const ip = scene.imageProcessingConfiguration; ip.toneMappingEnabled = true; ip.toneMappingType = B.ImageProcessingConfiguration.TONEMAPPING_ACES;
  ip.exposure = 1.05; ip.contrast = 1.12; ip.vignetteEnabled = true; ip.vignetteWeight = 2.2; ip.vignetteColor = new B.Color4(0.12, 0.0, 0.16, 0);
  ip.colorCurvesEnabled = true; const cc = new B.ColorCurves(); cc.globalSaturation = 8; cc.highlightsHue = 35; cc.highlightsDensity = 12; cc.highlightsSaturation = 20;
  cc.shadowsHue = 280; cc.shadowsDensity = 35; cc.shadowsSaturation = 40; ip.colorCurves = cc;
  // only genuinely bright magic glows (bible 2.2): glow renders just the meshes registered through glowMat/spriteMat
  scene.onNewMeshAddedObservable.add(m => { setTimeout(() => { const mt = m.material; if (G.glow && mt && mt.metadata && (mt.metadata.glow || G.glow._rthLow && mt.metadata.glowLow) && !m.isDisposed()) G.glow.addIncludedOnlyMesh(m); }, 0); });
  applyQuality(scene);
  return G.pipeline;
}
function ensurePost(scene) {
  if (!scene || !G.postCam) return;
  if (!G.P.post) {
    syncSSAO(scene, G.postCam);   // disposes SSAO + the geometry buffer when the tier drops
    if (G.pipeline) { G.pipeline.dispose(); G.pipeline = null; }
    // graphics pass 2: "LOW+" (auto probe proved headroom): a tiny glow layer for the glow-flagged meshes only (neon, magic, lamps)
    if (lowPlusWanted()) { if (G.glow && !G.glow._rthLow) { G.glow.dispose(); G.glow = null; } if (!G.glow) makeGlow(scene, true); }
    else if (G.glow) { G.glow.dispose(); G.glow = null; }
    // Firefox LOW (2026-12-08, owner: garden draws on HIGH, not on LOW, Firefox + AMD iGPU): HIGH renders into an offscreen
    // target and applies tone mapping/curves/vignette as a post pass; LOW drew straight to the canvas with all of that
    // compiled into every material. On his GPU only the HIGH path draws. So Firefox LOW now takes the HIGH path's
    // structure with one cheap full-screen pass (no bloom/FXAA/sharpen/glow): same look as LOW, same shaders as HIGH.
    if (isFirefox) {
      if (!G.ffIP) { G.ffIP = new B.ImageProcessingPostProcess('ffIP', 1.0, G.postCam, B.Texture.BILINEAR_SAMPLINGMODE, G.engine, false, B.Constants.TEXTURETYPE_UNSIGNED_BYTE, scene.imageProcessingConfiguration); }
      scene.imageProcessingConfiguration.applyByPostProcess = true; scene.imageProcessingConfiguration.isEnabled = true;
      return;
    }
    scene.imageProcessingConfiguration.applyByPostProcess = false; scene.imageProcessingConfiguration.isEnabled = true;
    return;
  }
  if (G.ffIP) { G.ffIP.dispose(G.postCam); G.ffIP = null; }
  // owner log 153: SSAO2 on the high tier only, created BEFORE the default pipeline on the camera (AO on the HDR frame, then tone map /
  // bloom). When it appears on a live pipeline, the default pipeline is rebuilt after it; disposing it again needs no rebuild.
  if (syncSSAO(scene, G.postCam) && G.pipeline) { G.pipeline.dispose(); G.pipeline = null; }
  if (!G.pipeline) {
    const p = new B.DefaultRenderingPipeline('post', true, scene, [G.postCam]);
    p.samples = 1; p.fxaaEnabled = true; p.imageProcessingEnabled = true;
    p.bloomEnabled = true; p.bloomThreshold = G.preset === 'MEDIUM' ? 0.78 : 0.74; p.bloomWeight = G.preset === 'MEDIUM' ? 0.28 : 0.32; /* owner log 153: warm subtle bloom = high threshold, low weight (lighting pass 2026-12-12 had 0.72-0.66 / 0.34-0.42) */ p.bloomKernel = 64; p.bloomScale = 0.5;
    p.grainEnabled = false; p.chromaticAberrationEnabled = true; p.chromaticAberration.aberrationAmount = 6; p.chromaticAberration.radialIntensity = 0.6;
    p.sharpenEnabled = true; p.sharpen.edgeAmount = 0.18; p.depthOfFieldEnabled = false; p.depthOfFieldBlurLevel = B.DepthOfFieldEffectBlurLevel.Low;
    G.pipeline = p;
  }
  if (G.glow && G.glow._rthLow) { G.glow.dispose(); G.glow = null; }
  if (!G.glow && G.P.glow) makeGlow(scene, false);
}
function makeGlow(scene, low) {
  const glow = new B.GlowLayer('glow', scene, low ? { mainTextureSamples: 1, blurKernelSize: 16, mainTextureRatio: isMobile ? 0.12 : 0.15, mainTextureType: B.Constants.TEXTURETYPE_UNSIGNED_BYTE }
    : { mainTextureSamples: 1, blurKernelSize: 32, mainTextureRatio: isMobile ? 0.2 : 0.3 });
  glow.intensity = low ? 0.9 : 0.8; glow._rthLow = low; G.glow = glow;
  for (const m of scene.meshes) { const mt = m.material; if (mt && mt.metadata && (mt.metadata.glow || low && mt.metadata.glowLow)) glow.addIncludedOnlyMesh(m); }
  return glow;
}
// Static scenery materials are frozen (no per-frame uniform / define re-evaluation). Re-frozen after every preset change
// and level build, because adding/removing the shadow map changes their defines.
// Only big static scenery materials that no point light touches (terrain, tree bark / leaves) are frozen.
const FREEZE_MAT = /(_groundMat|^barkMat|^leafMat)/;
export function freezeStaticMaterials(scene = G.scene) {
  if (!scene) return; clearTimeout(G._frzT);
  for (const m of scene.materials) if (m.isFrozen) m.unfreeze();
  G._frzT = setTimeout(() => { for (const m of scene.materials) if (FREEZE_MAT.test(m.name)) m.freeze(); }, 1500);
}
export function grade(opts) {
  const ip = G.scene.imageProcessingConfiguration; const cc = ip.colorCurves; if (!cc) return;
  if (opts.exposure != null) ip.exposure = opts.exposure; if (opts.contrast != null) ip.contrast = opts.contrast;
  if (opts.sat != null) cc.globalSaturation = opts.sat; if (opts.hHue != null) cc.highlightsHue = opts.hHue; if (opts.sHue != null) cc.shadowsHue = opts.sHue;
  if (opts.vignette) ip.vignetteColor = opts.vignette;
}

// ---------------- Sky ----------------
B.Effect.ShadersStore.rthSkyVertexShader = `
precision highp float; attribute vec3 position; uniform mat4 world; uniform mat4 viewProjection; varying vec3 vDir;
void main(){ vec4 w = world*vec4(position,1.0); vDir = normalize(position); gl_Position = viewProjection*w; gl_Position.z = gl_Position.w*0.9999; }`;
B.Effect.ShadersStore.rthSkyFragmentShader = `
precision highp float; varying vec3 vDir; uniform vec3 zenith; uniform vec3 horizon; uniform vec3 ground; uniform vec3 sunDir; uniform vec3 sunCol;
uniform float time; uniform float stars; uniform vec3 cloudCol; uniform float clouds; uniform float bright;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n(p);p*=2.03;a*=.5;}return s;}
void main(){ vec3 d=normalize(vDir); float y=d.y;
 vec3 col = y>0. ? mix(horizon, zenith, pow(clamp(y,0.,1.),0.55)) : mix(horizon, ground, pow(clamp(-y*3.,0.,1.),0.6));
 float sd = max(dot(d, normalize(-sunDir)),0.);
 col += sunCol*pow(sd,600.)*6. + sunCol*pow(sd,12.)*0.35 + sunCol*pow(sd,3.)*0.12;
 if(y>0.){ vec2 uv=d.xz/(y+0.12)*1.3; float c=fbm(uv*1.2+vec2(time*0.006,time*0.002)); c=smoothstep(0.52,0.9,c)*clouds;
   col=mix(col, cloudCol*(0.85+0.3*pow(sd,4.)), c*smoothstep(0.0,0.25,y));
   vec2 sp=d.xz/(y+0.05)*60.; float st=step(0.995,h(floor(sp)))*smoothstep(0.1,0.5,y); col+=vec3(1.,.9,1.)*st*stars*(0.6+0.4*sin(time*3.+h(floor(sp))*40.)); }
 gl_FragColor=vec4(col*bright,1.); }`;

export function createSky(scene) {
  const sky = B.MeshBuilder.CreateSphere('sky', { diameter: 1800, segments: 24, sideOrientation: B.Mesh.BACKSIDE }, scene);
  const mat = new B.ShaderMaterial('skyMat', scene, { vertex: 'rthSky', fragment: 'rthSky' },
    { attributes: ['position'], uniforms: ['world', 'viewProjection', 'zenith', 'horizon', 'ground', 'sunDir', 'sunCol', 'time', 'stars', 'cloudCol', 'clouds', 'bright'] });
  mat.backFaceCulling = false; mat.disableDepthWrite = true; mat.fogEnabled = false;
  sky.material = mat; sky.infiniteDistance = true; sky.isPickable = false; sky.applyFog = false; sky.renderingGroupId = 0;
  G.sky = { mesh: sky, mat, u: {} };
  setSky({ zenith: [0.28, 0.45, 0.85], horizon: [1.0, 0.78, 0.72], ground: [0.35, 0.33, 0.3], sunCol: [1.0, 0.85, 0.65], stars: 0, cloudCol: [1, 0.93, 0.96], clouds: 0.9, bright: 1 });
  scene.onBeforeRenderObservable.add(() => { mat.setFloat('time', G.time); mat.setVector3('sunDir', G.sun.direction); });
  return sky;
}
export function setSky(o) {
  const m = G.sky.mat; const V = a => new B.Vector3(a[0], a[1], a[2]);
  for (const k of ['zenith', 'horizon', 'ground', 'sunCol', 'cloudCol']) if (o[k]) m.setVector3(k, V(o[k]));
  for (const k of ['stars', 'clouds', 'bright']) if (o[k] != null) m.setFloat(k, o[k]);
}
// reflection probe so PBR materials pick up the sky colours (no external .env file)
export function createEnvProbe(scene) {
  // 2026-12-08: 8-bit probe (was a mipmapped FLOAT cube). A float cube render target that a GPU/browser pair cannot render or
  // mip (suspected: Firefox + AMD iGPU) never becomes ready, and Babylon then skips EVERY PBR mesh (characters, house, garden)
  // while the custom-shader sky + ground still draw = the owner's "empty meadow". The sky is LDR, so 8 bits lose nothing.
  const probe = new B.ReflectionProbe('envProbe', 128, scene, true, false);
  probe.renderList.push(G.sky.mesh); probe.refreshRate = B.RenderTargetTexture.REFRESHRATE_RENDER_ONCE;
  scene.environmentTexture = probe.cubeTexture; scene.environmentIntensity = 0.65;
  G.probe = probe; return probe;
}
export function refreshEnv() { if (G.probe) G.probe.cubeTexture.resetRefreshCounter(); }

// ---------------- Procedural textures ----------------
function hash(x, y, s) { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); }
function vnoise(x, y, s) { const xi = Math.floor(x), yi = Math.floor(y); let xf = x - xi, yf = y - yi; xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s); return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; }
export function fbm2(x, y, s = 0, oct = 4) { let v = 0, a = 0.5; for (let i = 0; i < oct; i++) { v += a * vnoise(x, y, s + i * 13); x *= 2.02; y *= 2.02; a *= 0.5; } return v; }

const texCache = {};
function canvasTex(name, size, draw, scene, opts = {}) {
  if (texCache[name] && !texCache[name]._rthDead) return texCache[name];
  const t = new B.DynamicTexture(name, { width: size, height: size }, scene, true);
  const ctx = t.getContext(); draw(ctx, size); t.update(opts.invertY !== false); t.hasAlpha = !!opts.alpha;
  t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 8;
  t.onDisposeObservable.addOnce(() => { t._rthDead = true; if (texCache[name] === t) delete texCache[name]; }); // a level teardown disposes shared textures: rebuild on next use
  texCache[name] = t; return t;
}
function pixelTex(name, size, fn, scene, alpha = false) {
  return canvasTex(name, size, (ctx, s) => {
    const img = ctx.createImageData(s, s); const d = img.data;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const c = fn(x / s, y / s); const i = (y * s + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3] == null ? 255 : c[3]; }
    ctx.putImageData(img, 0, 0);
  }, scene, { alpha });
}
// real CC0 photo textures (assets/textures, ambientCG) for the surfaces the owner asked to look textured (2026-12-04)
function fileTex(name, file, scene) {
  const c = texCache[name]; if (c && !c._rthDead) return c;
  const t = new B.Texture('assets/textures/' + file, scene, false, true, B.Texture.TRILINEAR_SAMPLINGMODE);
  t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 8;
  t.onDisposeObservable.addOnce(() => { t._rthDead = true; if (texCache[name] === t) delete texCache[name]; });
  texCache[name] = t; return t;
}
// tileable noise: sample on a torus
function tnoise(u, v, f, s, oct = 4) { const a = u * Math.PI * 2, b = v * Math.PI * 2; return fbm2(Math.cos(a) * f / 6.28 + Math.sin(b) * 0.37 * f / 6.28 + 50, Math.sin(a) * f / 6.28 + Math.cos(b) * f / 6.28 + 50, s, oct); }
export const Tex = {
  ground(scene) { return pixelTex('tGround', 256, (u, v) => { const n = tnoise(u, v, 40, 1), m = tnoise(u, v, 12, 2); const g = 0.75 + n * 0.5; return [90 * g * (0.8 + m * .3), 140 * g, 60 * g * (0.9 + m * .2)]; }, scene); },
  dirt(scene) { return fileTex('tf_dirt', 'dirt.webp', scene); },
  planks(scene) { return fileTex('tf_planks', 'planks.webp', scene); },
  bark(scene) { return fileTex('tf_bark', 'bark.webp', scene); },
  stone(scene) { return fileTex('tf_stone', 'stone.webp', scene); },
  moss(scene) { return pixelTex('tMoss', 256, (u, v) => { const n = tnoise(u, v, 26, 11), m = tnoise(u, v, 80, 12, 2); const t = 0.6 + n * 0.5 + m * .2; return [60 * t, 110 * t, 70 * t]; }, scene); },
  // neutral grey-warm leaf grain: the material colour sets the hue (autumn canopies; green tLeaves × orange read brown)
  leavesN(scene) { return pixelTex('tLeavesN', 256, (u, v) => { const n = tnoise(u, v, 34, 13), m = tnoise(u, v, 120, 14, 2); const t = 0.6 + n * 0.55 + m * 0.25; return [215 * t, 205 * t, 195 * t]; }, scene); },
  leaves(scene) { return pixelTex('tLeaves', 256, (u, v) => { const n = tnoise(u, v, 34, 13), m = tnoise(u, v, 120, 14, 2); const t = 0.55 + n * 0.6 + m * 0.25; return [70 * t, 135 * t, 62 * t]; }, scene); },
  normalNoise(scene, name = 'tNrm', f = 30) { return pixelTex(name, 256, (u, v) => { const e = 1 / 256; const h0 = tnoise(u, v, f, 21), hx = tnoise((u + e) % 1, v, f, 21), hy = tnoise(u, (v + e) % 1, f, 21); const dx = (h0 - hx) * 6, dy = (h0 - hy) * 6; const l = Math.hypot(dx, dy, 1); return [(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255]; }, scene); },
  dot(scene) { return canvasTex('tDot', 64, (c, s) => { const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }, scene, { alpha: true }); },
  sparkle(scene) { return canvasTex('tSpark', 64, (c, s) => { c.clearRect(0, 0, s, s); c.fillStyle = '#fff'; c.beginPath(); const m = s / 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 6 : 30; c.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); } c.fill(); const g = c.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }, scene, { alpha: true }); },
  note(scene) { return canvasTex('tNote', 64, (c, s) => { c.clearRect(0, 0, s, s); c.fillStyle = '#fff'; c.font = 'bold 54px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#fff'; c.shadowBlur = 8; c.fillText('♪', s / 2, s / 2 + 2); }, scene, { alpha: true }); },
  heartSprite(scene) { return canvasTex('tHeart', 64, (c, s) => { c.clearRect(0, 0, s, s); c.fillStyle = '#fff'; c.font = '52px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♥', s / 2, s / 2 + 3); }, scene, { alpha: true }); },
  grassBlade(scene) { return canvasTex('tBlade', 64, (c, s) => { c.clearRect(0, 0, s, s); for (let i = 0; i < 5; i++) { const x = 6 + i * 12 + Math.random() * 4; const g = c.createLinearGradient(0, s, 0, 0); g.addColorStop(0, 'rgba(40,80,30,1)'); g.addColorStop(1, 'rgba(170,220,110,1)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 3, s); c.quadraticCurveTo(x + (Math.random() - .5) * 8, s * 0.5, x + (Math.random() - .5) * 10, 2 + Math.random() * 10); c.lineTo(x + 3, s); c.fill(); } }, scene, { alpha: true }); },
  // up to 4 flowers in one 128 px texture (2x2 cells of 64 px, same drawing as flower()): the meadow flower field is one mesh
  flowerAtlas(scene, name, cols) { const t = canvasTex(name, 128, (c, S) => { c.clearRect(0, 0, S, S); cols.slice(0, 4).forEach((col, ci) => { const s = 64; c.save(); c.translate((ci % 2) * s, Math.floor(ci / 2) * s); c.beginPath(); c.rect(0, 0, s, s); c.clip();
    c.strokeStyle = '#3f7a2e'; c.lineWidth = 3; c.beginPath(); c.moveTo(s / 2, s); c.lineTo(s / 2, s * 0.35); c.stroke(); c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; c.beginPath(); c.ellipse(s / 2 + Math.cos(a) * 8, s * 0.3 + Math.sin(a) * 8, 7, 5, a, 0, Math.PI * 2); c.fill(); } c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(s / 2, s * 0.3, 4, 0, Math.PI * 2); c.fill(); c.restore(); }); }, scene, { alpha: true });
    t.wrapU = t.wrapV = B.Texture.CLAMP_ADDRESSMODE; return t; },
  flower(scene, name, col) { return canvasTex(name, 64, (c, s) => { c.clearRect(0, 0, s, s); c.strokeStyle = '#3f7a2e'; c.lineWidth = 3; c.beginPath(); c.moveTo(s / 2, s); c.lineTo(s / 2, s * 0.35); c.stroke(); c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; c.beginPath(); c.ellipse(s / 2 + Math.cos(a) * 8, s * 0.3 + Math.sin(a) * 8, 7, 5, a, 0, Math.PI * 2); c.fill(); } c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(s / 2, s * 0.3, 4, 0, Math.PI * 2); c.fill(); }, scene, { alpha: true }); },
  ray(scene) { return canvasTex('tRay', 128, (c, s) => { const g = c.createLinearGradient(0, 0, s, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); const g2 = c.createLinearGradient(0, 0, 0, s); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.3, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g2; c.fillRect(0, 0, s, s); }, scene, { alpha: true }); },
  ring(scene) { return canvasTex('tRing', 128, (c, s) => { c.clearRect(0, 0, s, s); const g = c.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,.9)'); g.addColorStop(0.85, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }, scene, { alpha: true }); },
  // ---- map art pass 2026-12-05 (Hark): leafy canopy textures. Neutral grey-warm so the material colour sets the hue. ----
  // leafClump: an opaque, tileable bed of overlapping leaves with dark gaps between them (canopy blob surface: reads as foliage, not a smooth ball)
  leafClump(scene) { return canvasTex('tLeafClump', 512, (c, S) => { let sd = 91; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    c.fillStyle = 'rgb(58,52,50)'; c.fillRect(0, 0, S, S);
    const leaf = (x, y, L, a, v) => { for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { const X = x + ox, Y = y + oy; if (X < -L || X > S + L || Y < -L || Y > S + L) continue;
      c.save(); c.translate(X, Y); c.rotate(a); const g = c.createLinearGradient(-L, 0, L, 0); g.addColorStop(0, `rgb(${v * 0.78 | 0},${v * 0.74 | 0},${v * 0.7 | 0})`); g.addColorStop(1, `rgb(${Math.min(255, v * 1.08) | 0},${Math.min(255, v * 1.04) | 0},${v | 0})`);
      c.fillStyle = g; c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -L * 0.55, L, 0); c.quadraticCurveTo(0, L * 0.55, -L, 0); c.fill();
      c.strokeStyle = `rgba(40,30,25,0.35)`; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-L * 0.9, 0); c.lineTo(L * 0.85, 0); c.stroke(); c.restore(); } };
    for (let i = 0; i < 1400; i++) { const t = i / 1400; leaf(r() * S, r() * S, 9 + r() * 10, r() * 6.28, 110 + t * 110 + r() * 35); } }, scene); },
  // leafCard: alpha-cutout cluster of leaves on transparent (fringe cards around canopies break the blob silhouette)
  leafCard(scene) { return canvasTex('tLeafCard', 256, (c, S) => { let sd = 7; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; c.clearRect(0, 0, S, S);
    for (let i = 0; i < 150; i++) { const a = r() * 6.28, d = Math.pow(r(), 0.7) * S * 0.42; const x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d * 0.85; const L = 8 + r() * 9, v = 120 + (1 - d / (S * 0.42)) * 70 + r() * 50;
      c.save(); c.translate(x, y); c.rotate(r() * 6.28); c.fillStyle = `rgb(${Math.min(255, v) | 0},${Math.min(255, v * 0.96) | 0},${Math.min(255, v * 0.92) | 0})`; c.beginPath(); c.moveTo(-L, 0); c.quadraticCurveTo(0, -L * 0.6, L, 0); c.quadraticCurveTo(0, L * 0.6, -L, 0); c.fill(); c.restore(); } }, scene, { alpha: true }); },
  // groundBreak: PBR detail map (R albedo detail around 0.5, G/A flat normal, B roughness) at a different scale than the grass photo, so its repeat stops reading
  groundBreak(scene) { return pixelTex('tGroundBreak', 256, (u, v) => { const n = tnoise(u, v, 9, 61, 4), m = tnoise(u, v, 31, 62, 3); const a = 128 + (n - 0.5) * 150 + (m - 0.5) * 70; return [Math.max(30, Math.min(225, a)), 128, 128, 128]; }, scene); },
  // waterfall sheet: vertical white-blue streaks, alpha fading at the lip and the base
  fallStreaks(scene) { return canvasTex('tFallStreaks', 256, (c, S) => { c.clearRect(0, 0, S, S); let sd = 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    c.fillStyle = 'rgba(150,200,230,0.55)'; c.fillRect(0, 0, S, S);
    for (let i = 0; i < 220; i++) { const x = r() * S, w = 1 + r() * 4, y = r() * S, h = S * (0.2 + r() * 0.6), a = 0.25 + r() * 0.6; const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, `rgba(240,250,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(x, y, w, h); if (y + h > S) c.fillRect(x, y - S, w, h); } }, scene, { alpha: true }); },
  disc(scene) { return canvasTex('tDisc', 128, (c, s) => { c.clearRect(0, 0, s, s); const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.85, 'rgba(255,255,255,.55)'); g.addColorStop(0.93, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }, scene, { alpha: true }); },
};

// ---------------- Materials ----------------
const matCache = {};
export function pbr(name, o = {}) {
  const key = name; if (matCache[key] && !o.unique && !matCache[key]._rthDead) return matCache[key];
  const s = G.scene; const m = new B.PBRMaterial(name, s);
  m.albedoColor = o.color ? B.Color3.FromHexString(o.color) : new B.Color3(1, 1, 1);
  if (o.tex) { m.albedoTexture = o.tex; if (o.uv) { m.albedoTexture.uScale = o.uv; m.albedoTexture.vScale = o.uv; } }
  const lite = G.P && G.P.lite; // LOW: no normal maps, sub-surface, sheen or clear-coat (per-pixel cost on integrated GPUs)
  if (o.bump && (!lite || o.keepBump)) { m.bumpTexture = o.bump; m.bumpTexture.level = o.bumpLevel || 0.6; if (o.uv) { m.bumpTexture.uScale = o.uv; m.bumpTexture.vScale = o.uv; } }
  m.metallic = o.metal ?? 0; m.roughness = o.rough ?? 0.85;
  if (o.emissive) { m.emissiveColor = B.Color3.FromHexString(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  if (o.alpha != null) { m.alpha = o.alpha; m.transparencyMode = B.PBRMaterial.PBRMATERIAL_ALPHABLEND; }
  if (o.unlit) m.unlit = true;
  if (o.sss && !lite) { m.subSurface.isTranslucencyEnabled = true; m.subSurface.translucencyIntensity = o.sss; m.subSurface.tintColor = m.albedoColor; }
  if (o.sheen && !lite) { m.sheen.isEnabled = true; m.sheen.intensity = o.sheen; }
  if (o.clear && !lite) { m.clearCoat.isEnabled = true; m.clearCoat.intensity = o.clear; }
  m.environmentIntensity = o.env ?? 1; m.maxSimultaneousLights = 4;
  if (o.backface === false) m.backFaceCulling = false;
  m.onDisposeObservable.addOnce(() => { m._rthDead = true; if (matCache[key] === m) delete matCache[key]; });
  matCache[key] = m; return m;
}
export function glowMat(name, hex, intensity = 1.5, alpha = 1) {
  const m = new B.StandardMaterial(name, G.scene);
  m.disableLighting = true; m.emissiveColor = B.Color3.FromHexString(hex).scale(intensity); m.diffuseColor = B.Color3.Black(); m.specularColor = B.Color3.Black();
  if (alpha < 1) m.alpha = alpha; m.fogEnabled = true; m.metadata = { glow: true }; return m;
}
export function spriteMat(name, tex, hex, intensity = 1.5, additive = true) {
  const m = new B.StandardMaterial(name, G.scene);
  m.disableLighting = true; m.emissiveColor = B.Color3.FromHexString(hex).scale(intensity); m.diffuseTexture = tex; m.opacityTexture = tex; m.diffuseColor = B.Color3.Black();
  m.specularColor = B.Color3.Black(); m.backFaceCulling = false; if (additive) m.alphaMode = B.Engine.ALPHA_ADD; m.disableDepthWrite = true; return m;
}

// ---------------- Grass (instanced, wind in shader) ----------------
B.Effect.ShadersStore.rthGrassVertexShader = `
precision highp float; attribute vec3 position; attribute vec2 uv;
#include<instancesDeclaration>
uniform mat4 viewProjection; uniform float time; uniform vec3 playerPos; varying vec2 vUV; varying float vFog; varying float vH; varying vec3 vW; uniform vec3 camPos;
void main(){
#include<instancesVertex>
 vec4 w = finalWorld*vec4(position,1.0); float hgt = uv.y; vH=hgt;
 float ph = w.x*0.35+w.z*0.27; float sway = sin(time*1.7+ph)*0.12+sin(time*3.1+ph*1.7)*0.05;
 vec3 d = w.xyz-playerPos; float pd = length(d.xz); vec2 push = pd<1.2 ? normalize(d.xz+0.0001)*(1.2-pd)*0.6 : vec2(0.);
 w.x += (sway+push.x)*hgt*hgt; w.z += (sway*0.6+push.y)*hgt*hgt; w.y -= length(push)*hgt*0.3;
 vW=w.xyz; vUV=uv; gl_Position=viewProjection*w; vFog = length(camPos-w.xyz); }`;
B.Effect.ShadersStore.rthGrassFragmentShader = `
precision highp float; varying vec2 vUV; varying float vFog; varying float vH; varying vec3 vW; uniform sampler2D tex; uniform vec3 fogColor; uniform float fogDensity; uniform vec3 tint; uniform vec3 sunCol;
void main(){ vec4 c=texture2D(tex,vUV); if(c.a<0.45) discard; vec3 col=c.rgb*tint*(0.55+0.65*vH); col += sunCol*0.12*vH;
 float f=exp(-pow(vFog*fogDensity,2.)); col=mix(fogColor,col,clamp(f,0.,1.)); gl_FragColor=vec4(col,1.); }`;
export function grassMaterial(scene) {
  const m = new B.ShaderMaterial('grassMat', scene, { vertex: 'rthGrass', fragment: 'rthGrass' },
    { attributes: ['position', 'uv'], uniforms: ['world', 'viewProjection', 'time', 'playerPos', 'camPos', 'fogColor', 'fogDensity', 'tint', 'sunCol'], samplers: ['tex'] });
  m.setTexture('tex', Tex.grassBlade(scene)); m.backFaceCulling = false; m.setVector3('tint', new B.Vector3(1, 1, 1)); m.setVector3('sunCol', new B.Vector3(1, .85, .6));
  return m;
}

// Point lights only light the meshes inside their range (Babylon otherwise lights every mesh with them,
// which costs a lot of per-pixel work). Characters are always included so they pick up local light.
export function scopeLight(l, actorMeshes = G.actorMeshes || []) {
  if (!(l instanceof B.PointLight)) return; const sc = G.scene; l.computeWorldMatrix(true); const p = l.getAbsolutePosition(); const r = (l.range || 10) + 4;
  const list = [];
  for (const m of sc.meshes) { if (m instanceof B.InstancedMesh || (m.instances && m.instances.length) || m.hasThinInstances) continue; if (!m.getTotalVertices || !m.getTotalVertices()) continue; m.computeWorldMatrix(true); const bs = m.getBoundingInfo().boundingSphere; if (bs.radiusWorld > r * 2.5) continue; if (B.Vector3.Distance(bs.centerWorld, p) - bs.radiusWorld < r) list.push(m); }
  for (const m of actorMeshes) if (!list.includes(m)) list.push(m);
  l.includedOnlyMeshes = list;
}
// Light cap (2026-12-05, Hark). Babylon's glTF loader raises EVERY scene material's maxSimultaneousLights to the scene's light
// count after each GLB load (measured: character PrincipledMaterials at 28, compiling with 10-13 lights). Each light is one
// uniform block, and phones allow ~12-16 per shader (SwiftShader 14): "VERTEX shader uniform block count exceeds
// GL_MAX_VERTEX_UNIFORM_BUFFERS", Babylon then retries with fewer lights (black frames, the "Graphics problem" box).
// Cap: characters 6 (rim, hemi, sun + 3 local), everything else 4. The rim light is moved to the front of scene.lights so a
// character always keeps it (Babylon fills a mesh's light slots in scene.lights order).
export const LIGHT_CAP = { actor: 6, world: 4 };
export function capMaterialLights(scene = G.scene) {
  if (!scene) return; const actorMats = new Set(); for (const m of (G.actorMeshes || [])) if (m && m.material) { actorMats.add(m.material); if (m.material.subMaterials) m.material.subMaterials.forEach(x => x && actorMats.add(x)); }
  const pri = ['charRim', 'hemi', 'sun']; const L = scene.lights; const front = pri.map(n => L.find(l => l.name === n)).filter(Boolean);
  if (front.length && L.slice(0, front.length).some((l, i) => l !== front[i])) { for (const l of front) L.splice(L.indexOf(l), 1); L.unshift(...front); }
  for (const mat of scene.materials) { if (mat.maxSimultaneousLights === undefined) continue; const cap = actorMats.has(mat) ? LIGHT_CAP.actor : LIGHT_CAP.world; if (mat.maxSimultaneousLights > cap) mat.maxSimultaneousLights = cap; }
}
export function installLightCap(scene) {
  B.SceneLoader.OnPluginActivatedObservable.add(pl => { if (pl.name !== 'gltf' || !pl.onLoaderStateChangedObservable) return; pl.onLoaderStateChangedObservable.add(st => { if (st >= 1) capMaterialLights(scene); }); });
  capMaterialLights(scene);
}
export function scopeAllLights() { for (const l of G.scene.lights) if (l instanceof B.PointLight && !l.metadata?.global) scopeLight(l); }
export function autoScopeNewLights(scene) { scene.onNewLightAddedObservable.add(l => { setTimeout(() => { if (!l.isDisposed()) scopeLight(l); }, 0); }); }
