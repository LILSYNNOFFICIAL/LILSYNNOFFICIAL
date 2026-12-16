// ROAD TO HER: shared graphics pipeline (2026-12-13, Hark, owner log 153: graphics + mobile overhaul).
// One place every level / biome / the meadow goes through for: the quality TIER, SSAO, image-based light (IBL), per-level
// atmosphere (fog density per biome, sky-light that follows the day/night cycle), ambient motes (pollen / dust / spores),
// wind sway on foliage and the shared PBR rock set. gfx.js still owns the engine, presets, DefaultRenderingPipeline
// (ACES, bloom, FXAA / MSAA, sharpen), shadows and the frame-time governor; this module plugs into it.
//
// TIERS (owner asked for 2K PBR + SSAO; the standing GPU rule caps texture memory at ~293 MB, so both are tier-gated):
//   high = HIGH / ULTRA preset on a desktop that is not Firefox-on-an-integrated-GPU and has had no context loss:
//          2K shared PBR textures, SSAO2, MSAA 4 (gfx.js), 2048 shadow map, full motes.
//   low  = LOW / MEDIUM, every phone, Firefox + integrated GPU (auto), and any device after a WebGL context loss (main.js
//          watchContext sets settings.gfxSafe): 1K textures, FXAA only, no SSAO, fewer motes, smaller / no shadow map.
// Everything here is built once per session (or once per level) and reused: no per-frame allocation, no per-hit objects.
import { G, isMobile, Tex } from './gfx.js';
import { Store } from './save.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
export const isFirefox = /Firefox\//.test(navigator.userAgent);

// ---------------- tier ----------------
// integrated / shared-memory GPUs (the owner's AMD Radeon iGPU in Firefox, Intel UHD / Iris, phone GPUs)
export function isIntegratedGPU(r = G.renderer || '') {
  return /Radeon\(TM\) Graphics|Radeon Graphics|Radeon Vega|Vega \d+ Graphics|AMD Radeon\(TM\) [A-Z]?\d{3}M?\b|Intel|UHD|Iris|Mali|Adreno|PowerVR|Apple GPU/i.test(r) && !/RX\s?\d|Radeon Pro|NVIDIA|GeForce|Arc A\d/i.test(r);
}
// AUTO never goes above LOW on Firefox + an integrated GPU (the 2026-12-07 "lost world" machine), nor after a context loss.
export function autoCap(pick) {
  if (Store.settings.gfxSafe) return 'LOW';
  if (isFirefox && isIntegratedGPU()) return 'LOW';
  return pick;
}
export function tier() { return (G.preset === 'HIGH' || G.preset === 'ULTRA') && !isMobile && !Store.settings.gfxSafe && !(isFirefox && isIntegratedGPU()) ? 'high' : 'low'; }
export const tierScale = () => tier() === 'high' ? 1 : (G.preset === 'MEDIUM' ? 0.6 : 0.4);

// ---------------- SSAO2 (high tier only) ----------------
// Created BEFORE the DefaultRenderingPipeline on the same camera (gfx.ensurePost calls syncSSAO first and rebuilds the default
// pipeline when SSAO appears), so ambient occlusion is applied to the lit HDR frame before tone mapping / bloom.
// Geometry buffer path (not the pre-pass) so the custom ShaderMaterials (sky, grass) never write garbage into extra targets;
// alpha-blended meshes, the sky, grass / flower fields and particles are kept out of the depth-normal pass.
export function wantSSAO() {
  return tier() === 'high' && G.P && G.P.post && !!B.SSAO2RenderingPipeline && B.SSAO2RenderingPipeline.IsSupported && G.engine && G.engine.webGLVersion >= 2 && !G.ssaoOff;
}
export function syncSSAO(scene, cam) {
  const want = wantSSAO();
  if (!want) { if (G.ssao) { try { G.ssao.dispose(true); } catch (e) {} G.ssao = null; G._ssaoOn = undefined; try { scene.disableGeometryBufferRenderer(); } catch (e) {} } return false; }
  if (G.ssao) return false;
  const ss = new B.SSAO2RenderingPipeline('ssao', scene, { ssaoRatio: 0.5, blurRatio: 0.5 }, [cam], true);
  ss.radius = 1.4; ss.totalStrength = 0.7; ss.base = 0.12; ss.samples = 12; ss.maxZ = 90; ss.minZAspect = 0.4; ss.expensiveBlur = false; ss.bilateralSamples = 8;
  const gb = scene.geometryBufferRenderer; const rt = gb && gb.getGBuffer && gb.getGBuffer();
  if (rt) { rt.renderList = []; rt.renderListPredicate = m => { const mt = m.material; if (!mt || m.infiniteDistance || m.applyFog === false || m.hasThinInstances && /grass|flower|fl_|blade/i.test(m.name)) return false;
    if (mt instanceof B.ShaderMaterial) return false; if (mt.needAlphaBlending && mt.needAlphaBlending()) return false; if (!m.isEnabled() || !m.isVisible) return false;
    // only geometry big enough to occlude (terrain, house, trees, rocks, walls, characters): small props add draw calls, not visible AO
    if (m.skeleton || m.metadata && m.metadata.ground) return true;
    const c = scene.activeCamera, bi0 = m.getBoundingInfo && m.getBoundingInfo(); if (c && bi0 && B.Vector3.DistanceSquared(bi0.boundingSphere.centerWorld, c.globalPosition) > (38 + bi0.boundingSphere.radiusWorld) ** 2) return false;   // AO fades out by ~35 m anyway
    if (m.hasThinInstances || (m.instances && m.instances.length)) return true;
    const bi = m.getBoundingInfo && m.getBoundingInfo(); return !!bi && bi.boundingSphere.radiusWorld > 1.6; }; }
  G.ssao = ss; G._ssaoOn = true;   // created attached: ssaoShed(false) must not attach it a 2nd time (Babylon "reuse a post process not defined as reusable", 2026-12-16)
  return true;   // caller must (re)create the default pipeline after this
}
// governor hook (gfx.dynamicResolution): SSAO is the first effect shed when the frame is over budget and the last restored
export function ssaoShed(off) { if (!G.ssao) return; const on = !off; if (G._ssaoOn === on) return; G._ssaoOn = on; try { if (on) G.scene.postProcessRenderPipelineManager.attachCamerasToRenderPipeline('ssao', G.postCam); else G.scene.postProcessRenderPipelineManager.detachCamerasFromRenderPipeline('ssao', G.postCam); } catch (e) {} }

// ---------------- image-based light ----------------
// One prefiltered .env made from Poly Haven's CC0 "Autumn Meadow" HDRI (256 px cube, RGBD, ~175 KB, ~2 MB on the GPU), loaded at
// boot so a level teardown never frees it (levels-flow.js freeNew keeps what existed before the build). Daylight, natural biomes
// (the meadow, forest, jungle, lake, desert, pyramid outside, water) reflect it; stylised skies (realm palettes, nebula, interiors,
// spirit, mirror, night Fresno) keep the sky reflection probe (gfx.js createEnvProbe) so each realm keeps its own colour.
const ENV_URL = 'assets/env/autumn_meadow_256.env';
const HDRI_BIOMES = new Set(['meadow', 'forest', 'jungle', 'lake', 'desert', 'pyramid', 'water']);
export function loadIBL(scene) {
  if (G.hdrEnv && !G.hdrEnv._rthDead) return G.hdrEnv;
  try {
    const t = B.CubeTexture.CreateFromPrefilteredData(ENV_URL, scene); t.name = 'iblAutumnMeadow'; t.gammaSpace = false; t.rotationY = Math.PI * 0.62;   // sun of the HDRI roughly behind the game's sun
    t.onDisposeObservable.addOnce(() => { t._rthDead = true; if (G.hdrEnv === t) G.hdrEnv = null; });
    G.hdrEnv = t;
  } catch (e) { console.warn('[rth] IBL', e); G.hdrEnv = null; }
  return G.hdrEnv;
}
function setEnv(scene, kind) {
  const want = kind === 'hdri' && G.hdrEnv && !G.hdrEnv._rthDead ? G.hdrEnv : (G.probe ? G.probe.cubeTexture : null);
  if (want && scene.environmentTexture !== want) scene.environmentTexture = want;
  G.envKind = want === G.hdrEnv ? 'hdri' : 'probe';
}

// ---------------- per-level atmosphere ----------------
// Called by meadow.js / realm1.js / realms.js right after each level's sky + grade (and lighting.js applyLook):
//   biome: 'meadow' | a biomes.js key | 'realm', inside: interior, night: level starts at night.
// Fog stays EXP2 (gfx.setupScene); the biome multiplier comes from biomes.js BIOME_FOG through the caller.
export function levelAtmosphere(scene, o = {}) {
  const b = o.biome || 'realm';
  const hd = !o.inside && !o.night && HDRI_BIOMES.has(b);
  setEnv(scene, hd ? 'hdri' : 'probe');
  G.envBase = hd ? (b === 'meadow' ? 0.45 : 0.5) : 0.65;   // the HDRI is a bright midday sky: kept low in the dawn meadow so its violet mood survives   // the probe path keeps its old 0.65
  scene.environmentIntensity = G.envBase; G._envQ = G.envBase;
  G.sunDay = Math.max(0.5, G.sun ? G.sun.intensity : 2.4);
  motes(scene, o.motes || MOTES[b] || (o.inside ? MOTES.underground : MOTES.realm));
  installDayFollow(scene);
  tierLook(scene, o);
}

// ---------------- per-tier look (graphics pass 2, 2026-12-14, owner: "I don't want to set it low and have bad graphics") ----------------
// LOW has no bloom / glow / SSAO, so the same grade that reads rich on HIGH read hazy and grey on the Moto G and the Firefox + AMD
// iGPU PC. Everything here is a value written ONCE per level build (image-processing uniforms + the fog colour): zero per-frame cost,
// no new textures, no new passes. Runs after the level's own grade() / applyLook(), so it starts from the level's values each build.
//  - fog colour: denser colour instead of a pale wash (saturation x1.25, value x0.93 outdoors; neon kits darker so the lights pop)
//  - contrast / saturation: LOW +0.08 / +14 (no bloom to lift highlights), MEDIUM +0.04 / +8, HIGH +0.02 / +4
//  - LOW / MEDIUM outdoors: the level's fog density x0.85 (without SSAO / bloom depth cues the same fog read as haze)
//  - vignette slightly stronger on LOW (frames the player on a small phone screen)
const NEON_KITS = new Set(['city', 'shadow', 'cosmic']);
export function tierLook(scene, o = {}) {
  const ip = scene.imageProcessingConfiguration, cc = ip.colorCurves; if (!ip) return;
  const lowT = tier() === 'low', med = G.preset === 'MEDIUM';
  const dC = lowT ? (med ? 0.04 : 0.08) : 0.02, dS = lowT ? (med ? 8 : 14) : 4;
  // the level's grade() just wrote contrast / saturation; tierLook is idempotent against a second call for the same build
  if (ip._rthLookOut == null || Math.abs(ip.contrast - ip._rthLookOut) > 1e-4) ip._rthLookBase = ip.contrast;
  ip.contrast = ip._rthLookBase + dC; ip._rthLookOut = ip.contrast;
  if (cc) { if (cc._rthOut == null || cc.globalSaturation !== cc._rthOut) cc._rthBase = cc.globalSaturation; cc.globalSaturation = cc._rthBase + dS; cc._rthOut = cc.globalSaturation; }
  ip.vignetteWeight = lowT && !med ? 2.6 : 2.2;
  if (!o.inside) { const f = scene.fogColor; const l = (f.r + f.g + f.b) / 3; const sat = 1.25, val = NEON_KITS.has(o.kit) ? 0.82 : 0.93;
    const c = k => Math.max(0, Math.min(1, (l + (k - l) * sat) * val)); scene.fogColor = new B.Color3(c(f.r), c(f.g), c(f.b)); }
  if (lowT && !o.inside && G.worldFog != null && G._fogTrimFor !== scene.fogColor) { G._fogTrimFor = scene.fogColor; G.worldFog *= 0.85; scene.fogDensity = Math.max(G.worldFog, 1.45 / G.P.far); }
  G.lookKit = o.kit || o.biome || null;
}

// ---------------- runtime quality probe (graphics pass 2) ----------------
// AUTO only. The one-time boot benchmark keeps phones and borderline PCs on LOW; this watches real play instead. After ~20 s of
// steady frames well inside the budget at full render scale, step 1 ("LOW+") adds a tiny glow layer for neon / magic glows only
// (render target at 12-15 % of the screen, unsigned-byte, ~0.5 MB); after another ~25 s steady, step 2 moves AUTO up to MEDIUM
// (computers only, never Firefox + an integrated GPU, never after a context loss: autoCap). Either step is undone the moment the
// frame goes over budget for ~5 s, and step 2 is then never tried again on this device (settings.autoProbeFail).
// Context-loss safety: step 1 is session-only; main.js watchContext sets gfxSafe + a hand-picked quality, which turns the probe off.
export function lowPlusWanted() { return !!G.lowPlus && G.preset === 'LOW'; }
export function autoProbe(budget, apply) {
  const S = Store.settings; if (S.quality !== 'AUTO' || S.gfxSafe || G.softwareGL || G.benchmarking || document.hidden) return;
  const P = G._probe || (G._probe = { good: 0, bad: 0, since: 0 }); P.since += 0.5;
  const full = G.renderScale >= 0.999 && !G.fxLevel; const good = full && G._ft < budget * 0.6, bad = G._ft > budget * 1.12;
  P.good = good ? P.good + 0.5 : 0; P.bad = bad ? P.bad + 0.5 : Math.max(0, P.bad - 0.25);
  if (P.bad >= 5) {   // undo the last step
    if (G.preset === 'MEDIUM' && S.autoProbeUp) { S.autoPreset = 'LOW'; S.autoProbeFail = 1; delete S.autoProbeUp; Store.saveSettings(); P.bad = 0; P.good = 0; apply(); return 'down:LOW'; }
    if (G.lowPlus) { G.lowPlus = false; G.lowPlusFail = true; P.bad = 0; P.good = 0; apply(); return 'down:LOW-'; }
    return;
  }
  if (G.preset !== 'LOW' || P.since < 8) return;
  if (!G.lowPlus && !G.lowPlusFail && P.good >= 20) { G.lowPlus = true; P.good = 0; apply(); return 'up:LOW+'; }
  if (G.lowPlus && P.good >= 25 && !isMobile && !S.autoProbeFail && autoCap('MEDIUM') === 'MEDIUM') { S.autoPreset = 'MEDIUM'; S.autoProbeUp = 1; Store.saveSettings(); P.good = 0; apply(); return 'up:MEDIUM'; }
}
// sky light follows the day/night cycle (daynight.js writes the sun every frame): environment intensity = base x sun ratio,
// written only when it moves by 0.02 (no per-frame material dirtying; same rule as daynight.js setExposure)
function installDayFollow(scene) {
  if (G._dayFollow) return;
  G._dayFollow = scene.onBeforeRenderObservable.add(() => {
    if (!G.sun || G.envBase == null) return; const k = Math.max(0.28, Math.min(1.1, G.sun.intensity / (G.sunDay || 2.4)));
    const v = Math.round(G.envBase * k * 50) / 50; if (v !== G._envQ) { G._envQ = v; scene.environmentIntensity = v; }
  });
}

// ---------------- ambient motes ----------------
// One ParticleSystem for the whole session, re-coloured per level. Emits only in a box around the player (near camera), so the
// count stays tiny: high 260, MEDIUM 150, LOW 100 x the preset's particle factor.
const MOTES = {
  meadow: { c1: '#ffe7a8aa', c2: '#ffffff88', size: [0.025, 0.06], rate: 1, up: 0.15 },          // warm pollen in the low sun
  forest: { c1: '#d8ffb0aa', c2: '#fff6c0aa', size: [0.03, 0.07], rate: 0.9, up: 0.1 },
  jungle: { c1: '#ffe36acc', c2: '#9aff7aaa', size: [0.04, 0.09], rate: 1, up: 0.12 },
  lake: { c1: '#ffffffaa', c2: '#d8f0ffaa', size: [0.03, 0.06], rate: 0.6, up: 0.1 },
  desert: { c1: '#ffd9a0aa', c2: '#fff0d088', size: [0.03, 0.06], rate: 0.8, up: 0.05, drift: 1.2 },  // blown dust
  pyramid: { c1: '#ffd9a0aa', c2: '#fff0d088', size: [0.03, 0.06], rate: 0.7, up: 0.05, drift: 1 },
  water: { c1: '#ffffffaa', c2: '#d8f0ffaa', size: [0.03, 0.06], rate: 0.5, up: 0.1 },
  spirit: { c1: '#9ff4ffcc', c2: '#ffffffaa', size: [0.04, 0.1], rate: 1, up: 0.25 },
  mirror: { c1: '#ffffffcc', c2: '#c8d0ffaa', size: [0.03, 0.07], rate: 0.7, up: 0.15 },
  nebula: { c1: '#c07affcc', c2: '#7ad8ffaa', size: [0.04, 0.1], rate: 1, up: 0.2 },
  underground: { c1: '#6af0ffaa', c2: '#b8a0ff88', size: [0.03, 0.07], rate: 0.6, up: 0.08 },   // spores
  sewer: { c1: '#9aff7a88', c2: '#d0ffb066', size: [0.03, 0.06], rate: 0.4, up: 0.05 },
  realm: { c1: '#ffb8eecc', c2: '#ffe9a0aa', size: [0.035, 0.08], rate: 0.9, up: 0.18 },          // pink + gold magic dust (shared realm motif)
};
export function motes(scene, o) {
  const cap = Math.round((tier() === 'high' ? 170 : G.preset === 'MEDIUM' ? 120 : 80) * Math.max(0.25, Math.min(1, G.P.particles || 1)));
  let ps = G.motes;
  if (!ps || ps._rthDead || ps.getCapacity() !== cap) {
    if (ps && !ps._rthDead) ps.dispose(false);
    ps = new B.ParticleSystem('ambientMotes', cap, scene); ps.particleTexture = Tex.dot(scene);
    ps.emitter = V3(0, 0, 0); ps.minEmitBox = V3(-14, 0.2, -14); ps.maxEmitBox = V3(14, 4.5, 14);
    ps.minLifeTime = 3.5; ps.maxLifeTime = 7; ps.blendMode = B.ParticleSystem.BLENDMODE_ADD; ps.minEmitPower = 0.05; ps.maxEmitPower = 0.25;
    // spawn in the box around the player but never within 3.5 m of the camera (a mote right at the lens reads as a big blurry blob)
    ps.startPositionFunction = (wm, pos) => { const ex = wm.m[12], ey = wm.m[13], ez = wm.m[14]; const c = scene.activeCamera && scene.activeCamera.globalPosition; let x = ex, y = ey, z = ez;
      for (let k = 0; k < 5; k++) { x = ex + (Math.random() * 2 - 1) * 14; y = ey + 0.2 + Math.random() * 4.3; z = ez + (Math.random() * 2 - 1) * 14; if (!c || (x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2 > 12.25) break; }
      pos.copyFromFloats(x, y, z); };
    ps.onDisposeObservable.addOnce(() => { ps._rthDead = true; if (G.motes === ps) G.motes = null; });
    G.motes = ps;
    scene.onBeforeRenderObservable.add(() => { const p = G.playerPos; if (p && ps.emitter && ps.emitter.copyFrom) ps.emitter.copyFrom(p); });
  }
  const c1 = B.Color4.FromHexString(o.c1), c2 = B.Color4.FromHexString(o.c2); const dim = G.P && G.P.bloom ? 0.55 : 0.8; c1.a *= dim; c2.a *= dim; c1.r *= dim; c1.g *= dim; c1.b *= dim; c2.r *= dim; c2.g *= dim; c2.b *= dim;   // additive: dimmer = subtler
  ps.color1 = c1; ps.color2 = c2; ps.colorDead = new B.Color4(c1.r, c1.g, c1.b, 0);
  // fade in and out over the life (no popping); colour gradients replace color1 / color2, so they are rebuilt per level
  for (const g of [0, 0.15, 0.85, 1]) ps.removeColorGradient(g);
  ps.addColorGradient(0, new B.Color4(c1.r, c1.g, c1.b, 0)); ps.addColorGradient(0.15, c1, c2); ps.addColorGradient(0.85, c2, c1); ps.addColorGradient(1, new B.Color4(c2.r, c2.g, c2.b, 0));
  const sk = G.P && G.P.bloom ? 0.7 : 1; ps.minSize = o.size[0] * sk; ps.maxSize = o.size[1] * sk;   // bloom makes them read bigger
  ps.emitRate = cap / 5.5 * (o.rate || 1);
  const d = o.drift || 0.25; ps.direction1 = V3(-d, (o.up || 0.1) * 0.3, -d); ps.direction2 = V3(d, o.up || 0.1, d); ps.gravity = V3(d * 0.15, 0, 0);
  if (!ps.isStarted()) ps.start();
  return ps;
}
export function motesEnabled(on) { const ps = G.motes; if (!ps || ps._rthDead) return; if (on && !ps.isStarted()) ps.start(); else if (!on && ps.isStarted()) ps.stop(); }

// ---------------- wind sway on foliage ----------------
// A MaterialPluginBase that bends the vertex in world space after the instance / thin-instance transform (works for one mesh with
// many thin instances, hardware instances and plain meshes, PBR and Standard), weighted by the vertex's height in the mesh's own
// space (squared: trunk base still, crown sways), plus a small fast flutter. One shared time uniform; no per-mesh work.
const WIND_MATS = /^(leafMat|leafCardMat|pineMat|hedgeAutumn|palmFrond|bigLeafM|reedM|fernEnv)/;
const WIND_OPTS = { leafMat: [0.16, 0.035, 1 / 14], leafCardMat: [0.16, 0.05, 1 / 14], pineMat: [0.12, 0.02, 1 / 15], hedgeAutumn: [0.03, 0.02, 1 / 1.8], palmFrond: [0.25, 0.06, 1 / 12], bigLeafM: [0.06, 0.04, 1 / 1.5], reedM: [0.08, 0.03, 1 / 1.4], fernEnv: [0.06, 0.03, 1 / 1.1] };
class WindPlugin extends B.MaterialPluginBase {
  constructor(material, p) { super(material, 'RthWind', 210, { RTHWIND: false }); this._p = p; this._enable(true); }
  prepareDefines(defines) { defines.RTHWIND = true; }
  getClassName() { return 'RthWindPlugin'; }
  getUniforms() { return { ubo: [{ name: 'rthWind', size: 4, type: 'vec4' }], vertex: 'uniform vec4 rthWind;' }; }
  bindForSubMesh(ubo) { const p = this._p; ubo.updateFloat4('rthWind', p[0], p[1], p[2], performance.now() * 0.001 % 3600); }
  getCustomCode(type) {
    if (type !== 'vertex') return null;
    return { CUSTOM_VERTEX_UPDATE_WORLDPOS: `
#ifdef RTHWIND
{ float wh = clamp(positionUpdated.y * rthWind.z, 0.0, 1.0); wh *= wh; float wt = rthWind.w; float wp = worldPos.x * 0.19 + worldPos.z * 0.23;
  vec2 ws = vec2(sin(wt * 1.15 + wp), cos(wt * 0.93 + wp * 1.31)) * rthWind.x + vec2(sin(wt * 4.1 + wp * 3.7), sin(wt * 3.6 + wp * 2.9)) * rthWind.y;
  worldPos.xz += ws * wh; }
#endif
` };
  }
}
export function installWind(scene) {
  if (G._windObs) return;
  const tryAttach = m => { if (!m || m._rthWind || !WIND_MATS.test(m.name || '')) return; if (!(m instanceof B.PBRMaterial || m instanceof B.StandardMaterial)) return;
    const key = Object.keys(WIND_OPTS).find(k => m.name.startsWith(k)); try { m._rthWind = new WindPlugin(m, WIND_OPTS[key]); } catch (e) { console.warn('[rth] wind', e); } };
  G._windObs = scene.onNewMaterialAddedObservable.add(m => tryAttach(m));
  scene.materials.forEach(tryAttach);
}

// ---------------- shared PBR rock set (Poly Haven "Rock Face 03", CC0) ----------------
// One texture pair for every rock / cliff / hearth stone in every level: high tier 2048 px albedo + normal, low tier 1024 px
// (LOW drops normal maps in gfx.pbr, so only the 1024 albedo). Cached across levels; the URL cache shares the GPU copy.
const texCache = {};
function fileTex(url, scene) { const c = texCache[url]; if (c && !c._rthDead) return c; const t = new B.Texture(url, scene, false, true, B.Texture.TRILINEAR_SAMPLINGMODE);
  t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = tier() === 'high' ? 8 : 4; t.onDisposeObservable.addOnce(() => { t._rthDead = true; if (texCache[url] === t) delete texCache[url]; }); texCache[url] = t; return t; }
export function rockPBR(scene = G.scene) {
  const r = tier() === 'high' ? '2k' : '1k';
  // high tier: 2048 albedo + 1024 normal (the normal's detail is lost under 1 m rocks at 2048; saves 16 MB of the ~293 MB budget); ULTRA: both 2048
  const rn = G.preset === 'ULTRA' && r === '2k' ? '2k' : '1k';
  return { albedo: fileTex(`assets/textures/pbr/rock_face_03_diff_${r}.webp`, scene), normal: fileTex(`assets/textures/pbr/rock_face_03_nor_${rn}.webp`, scene) };
}

// ---------------- environment props (CC0 models, thin instances, per level) ----------------
// Ferns (Poly Haven "Fern 02", CC0): one GLB per tier (1024 px textures high, 512 px low), loaded when a level that uses them is
// built and disposed with the level (World root). Every placement is a thin instance of one of the 4 fern meshes, split into
// 32 m chunks so each chunk is frustum / distance culled on its own (thin instances are drawn all-or-nothing per mesh).
export async function scatterFerns(w, spots, parent) {
  if (!spots || !spots.length || !B.SceneLoader) return null; const s = G.scene;
  const file = G.preset === 'ULTRA' && tier() === 'high' ? 'fern_02_1024.glb' : 'fern_02_512.glb';   // 512 px textures on every tier but ULTRA (texture budget)
  let res; try { res = await B.SceneLoader.ImportMeshAsync('', 'assets/models/env/meadow/', file, s); } catch (e) { console.warn('[rth] ferns', e); return null; }
  const src = res.meshes.filter(m => m.getTotalVertices && m.getTotalVertices() > 0);
  if (!src.length) { res.meshes.forEach(m => m.dispose(false, false)); return null; }
  const root = new B.TransformNode('envFerns', s); root.parent = parent || w.root;
  const mat = src[0].material; if (mat) { mat.name = 'fernEnv'; if (!mat._rthWind) { try { mat._rthWind = new WindPlugin(mat, WIND_OPTS.fernEnv); } catch (e) {} }
    mat.backFaceCulling = false; if (mat.environmentIntensity != null) mat.environmentIntensity = 0.8; mat.maxSimultaneousLights = 4; }
  const CH = 32, chunks = new Map();
  for (const p of spots) { const key = Math.floor(p[0] / CH) + ',' + Math.floor(p[2] / CH); const k = Math.abs(Math.round(p[0] * 7 + p[2] * 3)) % src.length; const id = key + '|' + k; (chunks.get(id) || chunks.set(id, []).get(id)).push(p); }
  const made = [];
  for (const [id, list] of chunks) { const k = +id.split('|')[1]; const m = src[k].clone('fern_' + id, null, true); m.parent = root; m.position.setAll(0); m.isPickable = false; m.receiveShadows = true; m.setEnabled(true);
    const buf = new Float32Array(list.length * 16); list.forEach((p, i) => B.Matrix.Compose(V3(p[3], p[3], p[3]), B.Quaternion.RotationYawPitchRoll(p[4], 0, 0), V3(p[0], p[1], p[2])).copyToArray(buf, i * 16));
    m.thinInstanceSetBuffer('matrix', buf, 16, true); m.thinInstanceRefreshBoundingInfo(false); m.addLODLevel(tier() === 'high' ? 48 : 36, null); made.push(m); }
  res.meshes.forEach(m => { if (!m.isDisposed()) m.dispose(false, false); });   // the loaded originals (root + 4 source meshes); clones keep geometry + material
  return { root, meshes: made, count: spots.length };
}
