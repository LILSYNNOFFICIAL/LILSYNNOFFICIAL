// Rendering: engine, quality presets, post-processing, sky, procedural textures & materials.
import { Store } from './save.js';
const B = window.BABYLON;

export const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));

export const PRESETS = {
  LOW: { scale: 1.6, shadows: 0, bloom: false, glow: false, grass: 2500, flowers: 400, dpr: 1, fx: false, particles: 0.4 },
  MEDIUM: { scale: 1.0, shadows: 1024, bloom: true, glow: true, grass: 9000, flowers: 1200, dpr: 1, fx: false, particles: 0.7 },
  HIGH: { scale: 1.0, shadows: 2048, bloom: true, glow: true, grass: 18000, flowers: 2200, dpr: 1.5, fx: true, particles: 1 },
  ULTRA: { scale: 1.0, shadows: 4096, bloom: true, glow: true, grass: 30000, flowers: 3500, dpr: 2, fx: true, particles: 1.3 },
};
export function resolvePreset() {
  const q = Store.settings.quality;
  if (q !== 'AUTO') return q;
  if (isMobile) return 'LOW';
  return 'HIGH';
}

export const G = { engine: null, scene: null, pipeline: null, glow: null, shadow: null, sun: null, hemi: null, preset: 'HIGH', P: PRESETS.HIGH, sky: null, probe: null, time: 0 };

export function createEngine(canvas) {
  const engine = new B.Engine(canvas, true, { preserveDrawingBuffer: false, stencil: true, antialias: true, powerPreference: 'high-performance', adaptToDeviceRatio: false }, false);
  G.engine = engine;
  // Draco decoder is vendored (no CDN)
  const draco = { wasmUrl: 'vendor/draco/draco_wasm_wrapper_gltf.js', wasmBinaryUrl: 'vendor/draco/draco_decoder_gltf.wasm', fallbackUrl: 'vendor/draco/draco_decoder_gltf.js' };
  if (B.DracoDecoder && B.DracoDecoder.DefaultConfiguration) Object.assign(B.DracoDecoder.DefaultConfiguration, draco);
  if (B.DracoCompression && B.DracoCompression.Configuration) B.DracoCompression.Configuration.decoder = Object.assign(B.DracoCompression.Configuration.decoder || {}, draco);
  return engine;
}

export function applyQuality(scene) {
  G.preset = resolvePreset(); G.P = PRESETS[G.preset];
  const dpr = Math.min(window.devicePixelRatio || 1, G.P.dpr);
  G.baseScale = G.P.scale / dpr; G.engine.setHardwareScalingLevel(G.baseScale); G.dynScale = 1;
  if (G.pipeline) {
    const p = G.pipeline; p.bloomEnabled = G.P.bloom; p.grainEnabled = G.P.fx; p.chromaticAberrationEnabled = G.P.fx; p.sharpenEnabled = G.P.fx;
  }
  if (G.shadow) { G.shadow.getShadowMap().refreshRate = G.P.shadows ? 1 : 0; }
  if (G.glow) G.glow.isEnabled = G.P.glow;
}

// dynamic resolution: keeps 60 (desktop) / 30 (phones) by scaling render resolution
export function dynamicResolution(dt) {
  const target = Store.settings.fpsTarget === '30' ? 30 : Store.settings.fpsTarget === '60' ? 60 : (isMobile ? 30 : 60);
  G._fpsAcc = (G._fpsAcc || 0) + dt; G._frames = (G._frames || 0) + 1;
  if (G._fpsAcc < 1.0) return;
  const fps = G._frames / G._fpsAcc; G._fpsAcc = 0; G._frames = 0; G.fps = fps;
  if (fps < target * 0.88 && G.dynScale < 2.2) G.dynScale *= 1.12;
  else if (fps > target * 0.98 && G.dynScale > 1.0) G.dynScale = Math.max(1, G.dynScale / 1.06);
  G.engine.setHardwareScalingLevel(G.baseScale * G.dynScale);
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
  return scene;
}

export function setupShadows(scene) {
  G.preset = resolvePreset(); G.P = PRESETS[G.preset];
  if (!G.P.shadows) return null;
  const sg = new B.ShadowGenerator(G.P.shadows, G.sun);
  sg.usePercentageCloserFiltering = true; sg.filteringQuality = G.preset === 'ULTRA' ? B.ShadowGenerator.QUALITY_HIGH : B.ShadowGenerator.QUALITY_MEDIUM;
  sg.bias = 0.0008; sg.normalBias = 0.02; sg.darkness = 0.25;
  G.sun.autoUpdateExtends = false;
  G.shadow = sg; return sg;
}
// keep the shadow frustum tight around the player
export function updateShadowFrustum(center) {
  if (!G.shadow) return; const s = G.sun; const r = 40;
  s.position.copyFrom(center.add(s.direction.scale(-120)));
  s.orthoLeft = -r; s.orthoRight = r; s.orthoTop = r; s.orthoBottom = -r;
}
export function addShadowCaster(m, children = true) {
  if (!G.shadow) return;
  if (m instanceof B.AbstractMesh) { G.shadow.addShadowCaster(m, children); return; }
  if (children && m.getChildMeshes) m.getChildMeshes().forEach(child => G.shadow.addShadowCaster(child, false));
}

export function setupPost(scene, camera) {
  const p = new B.DefaultRenderingPipeline('post', true, scene, [camera]);
  p.samples = (isMobile || G.preset === 'LOW') ? 1 : 4; p.fxaaEnabled = true;
  p.imageProcessingEnabled = true;
  const ip = p.imageProcessing; ip.toneMappingEnabled = true; ip.toneMappingType = B.ImageProcessingConfiguration.TONEMAPPING_ACES;
  ip.exposure = 1.05; ip.contrast = 1.12; ip.vignetteEnabled = true; ip.vignetteWeight = 2.2; ip.vignetteColor = new B.Color4(0.12, 0.0, 0.16, 0);
  ip.colorCurvesEnabled = true; const cc = new B.ColorCurves(); cc.globalSaturation = 8; cc.highlightsHue = 35; cc.highlightsDensity = 12; cc.highlightsSaturation = 20;
  cc.shadowsHue = 280; cc.shadowsDensity = 35; cc.shadowsSaturation = 40; ip.colorCurves = cc;
  p.bloomEnabled = true; p.bloomThreshold = 0.82; p.bloomWeight = 0.35; p.bloomKernel = 64; p.bloomScale = 0.5;
  p.grainEnabled = true; p.grain.intensity = 6; p.grain.animated = true;
  p.chromaticAberrationEnabled = true; p.chromaticAberration.aberrationAmount = 6; p.chromaticAberration.radialIntensity = 0.6;
  p.sharpenEnabled = true; p.sharpen.edgeAmount = 0.18;
  p.depthOfFieldEnabled = false; p.depthOfFieldBlurLevel = B.DepthOfFieldEffectBlurLevel.Low;
  G.pipeline = p;
  const glow = new B.GlowLayer('glow', scene, { mainTextureSamples: 1, blurKernelSize: 48, mainTextureRatio: 0.4 }); glow.intensity = 0.75; G.glow = glow;
  // only genuinely bright magic glows (bible 2.2): glow renders just the meshes registered through glowMat/spriteMat
  scene.onNewMeshAddedObservable.add(m => { setTimeout(() => { const mt = m.material; if (mt && mt.metadata && mt.metadata.glow) glow.addIncludedOnlyMesh(m); }, 0); });
  applyQuality(scene);
  return p;
}
export function grade(opts) {
  const p = G.pipeline; if (!p) return; const ip = p.imageProcessing; const cc = ip.colorCurves;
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
  const probe = new B.ReflectionProbe('envProbe', 128, scene, true, true);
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
  if (texCache[name]) return texCache[name];
  const t = new B.DynamicTexture(name, { width: size, height: size }, scene, true);
  const ctx = t.getContext(); draw(ctx, size); t.update(opts.invertY !== false); t.hasAlpha = !!opts.alpha;
  t.wrapU = t.wrapV = B.Texture.WRAP_ADDRESSMODE; t.anisotropicFilteringLevel = 8;
  texCache[name] = t; return t;
}
function pixelTex(name, size, fn, scene, alpha = false) {
  return canvasTex(name, size, (ctx, s) => {
    const img = ctx.createImageData(s, s); const d = img.data;
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const c = fn(x / s, y / s); const i = (y * s + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = c[3] == null ? 255 : c[3]; }
    ctx.putImageData(img, 0, 0);
  }, scene, { alpha });
}
// tileable noise: sample on a torus
function tnoise(u, v, f, s, oct = 4) { const a = u * Math.PI * 2, b = v * Math.PI * 2; return fbm2(Math.cos(a) * f / 6.28 + Math.sin(b) * 0.37 * f / 6.28 + 50, Math.sin(a) * f / 6.28 + Math.cos(b) * f / 6.28 + 50, s, oct); }
export const Tex = {
  ground(scene) { return pixelTex('tGround', 256, (u, v) => { const n = tnoise(u, v, 40, 1), m = tnoise(u, v, 12, 2); const g = 0.75 + n * 0.5; return [90 * g * (0.8 + m * .3), 140 * g, 60 * g * (0.9 + m * .2)]; }, scene); },
  dirt(scene) { return pixelTex('tDirt', 256, (u, v) => { const n = tnoise(u, v, 30, 3) * 0.6 + tnoise(u, v, 90, 4, 2) * 0.4; const g = 0.7 + n * 0.6; return [150 * g, 118 * g, 82 * g]; }, scene); },
  planks(scene) { return pixelTex('tPlanks', 256, (u, v) => { const row = Math.floor(v * 6); const off = hash(row, 0, 7); const grain = tnoise((u + off) % 1, v, 8, 5 + row, 3); const seam = (v * 6 % 1) < 0.04 || ((u + off * 3) % 0.5) < 0.008 ? 0.45 : 1; const t = (0.72 + grain * 0.5) * seam * (0.85 + hash(row, 1, 3) * 0.3); return [150 * t, 112 * t, 84 * t]; }, scene); },
  bark(scene) { return pixelTex('tBark', 256, (u, v) => { const n = tnoise(u, v * 0.25, 30, 8); const r = Math.abs(Math.sin(u * 40 + n * 6)); const t = 0.45 + 0.55 * (n * 0.6 + r * 0.4); return [96 * t, 70 * t, 52 * t]; }, scene); },
  stone(scene) { return pixelTex('tStone', 256, (u, v) => { const n = tnoise(u, v, 18, 9), m = tnoise(u, v, 60, 10, 2); const t = 0.55 + n * 0.5 + m * 0.15; return [138 * t, 132 * t, 142 * t]; }, scene); },
  moss(scene) { return pixelTex('tMoss', 256, (u, v) => { const n = tnoise(u, v, 26, 11), m = tnoise(u, v, 80, 12, 2); const t = 0.6 + n * 0.5 + m * .2; return [60 * t, 110 * t, 70 * t]; }, scene); },
  leaves(scene) { return pixelTex('tLeaves', 256, (u, v) => { const n = tnoise(u, v, 34, 13), m = tnoise(u, v, 120, 14, 2); const t = 0.55 + n * 0.6 + m * 0.25; return [70 * t, 135 * t, 62 * t]; }, scene); },
  normalNoise(scene, name = 'tNrm', f = 30) { return pixelTex(name, 256, (u, v) => { const e = 1 / 256; const h0 = tnoise(u, v, f, 21), hx = tnoise((u + e) % 1, v, f, 21), hy = tnoise(u, (v + e) % 1, f, 21); const dx = (h0 - hx) * 6, dy = (h0 - hy) * 6; const l = Math.hypot(dx, dy, 1); return [(dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255]; }, scene); },
  dot(scene) { return canvasTex('tDot', 64, (c, s) => { const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }, scene, { alpha: true }); },
  sparkle(scene) { return canvasTex('tSpark', 64, (c, s) => { c.clearRect(0, 0, s, s); c.fillStyle = '#fff'; c.beginPath(); const m = s / 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 6 : 30; c.lineTo(m + Math.cos(a) * r, m + Math.sin(a) * r); } c.fill(); const g = c.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }, scene, { alpha: true }); },
  note(scene) { return canvasTex('tNote', 64, (c, s) => { c.clearRect(0, 0, s, s); c.fillStyle = '#fff'; c.font = 'bold 54px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = '#fff'; c.shadowBlur = 8; c.fillText('♪', s / 2, s / 2 + 2); }, scene, { alpha: true }); },
  heartSprite(scene) { return canvasTex('tHeart', 64, (c, s) => { c.clearRect(0, 0, s, s); c.fillStyle = '#fff'; c.font = '52px serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♥', s / 2, s / 2 + 3); }, scene, { alpha: true }); },
  grassBlade(scene) { return canvasTex('tBlade', 64, (c, s) => { c.clearRect(0, 0, s, s); for (let i = 0; i < 5; i++) { const x = 6 + i * 12 + Math.random() * 4; const g = c.createLinearGradient(0, s, 0, 0); g.addColorStop(0, 'rgba(40,80,30,1)'); g.addColorStop(1, 'rgba(170,220,110,1)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - 3, s); c.quadraticCurveTo(x + (Math.random() - .5) * 8, s * 0.5, x + (Math.random() - .5) * 10, 2 + Math.random() * 10); c.lineTo(x + 3, s); c.fill(); } }, scene, { alpha: true }); },
  flower(scene, name, col) { return canvasTex(name, 64, (c, s) => { c.clearRect(0, 0, s, s); c.strokeStyle = '#3f7a2e'; c.lineWidth = 3; c.beginPath(); c.moveTo(s / 2, s); c.lineTo(s / 2, s * 0.35); c.stroke(); c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; c.beginPath(); c.ellipse(s / 2 + Math.cos(a) * 8, s * 0.3 + Math.sin(a) * 8, 7, 5, a, 0, Math.PI * 2); c.fill(); } c.fillStyle = '#ffe27a'; c.beginPath(); c.arc(s / 2, s * 0.3, 4, 0, Math.PI * 2); c.fill(); }, scene, { alpha: true }); },
  ray(scene) { return canvasTex('tRay', 128, (c, s) => { const g = c.createLinearGradient(0, 0, s, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); const g2 = c.createLinearGradient(0, 0, 0, s); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.3, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,1)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = g2; c.fillRect(0, 0, s, s); }, scene, { alpha: true }); },
  ring(scene) { return canvasTex('tRing', 128, (c, s) => { c.clearRect(0, 0, s, s); const g = c.createRadialGradient(s / 2, s / 2, s * 0.3, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.75, 'rgba(255,255,255,.9)'); g.addColorStop(0.85, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }, scene, { alpha: true }); },
  disc(scene) { return canvasTex('tDisc', 128, (c, s) => { c.clearRect(0, 0, s, s); const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(0.85, 'rgba(255,255,255,.55)'); g.addColorStop(0.93, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, s, s); }, scene, { alpha: true }); },
};

// ---------------- Materials ----------------
const matCache = {};
export function pbr(name, o = {}) {
  const key = name; if (matCache[key] && !o.unique) return matCache[key];
  const s = G.scene; const m = new B.PBRMaterial(name, s);
  m.albedoColor = o.color ? B.Color3.FromHexString(o.color) : new B.Color3(1, 1, 1);
  if (o.tex) { m.albedoTexture = o.tex; if (o.uv) { m.albedoTexture.uScale = o.uv; m.albedoTexture.vScale = o.uv; } }
  if (o.bump) { m.bumpTexture = o.bump; m.bumpTexture.level = o.bumpLevel || 0.6; if (o.uv) { m.bumpTexture.uScale = o.uv; m.bumpTexture.vScale = o.uv; } }
  m.metallic = o.metal ?? 0; m.roughness = o.rough ?? 0.85;
  if (o.emissive) { m.emissiveColor = B.Color3.FromHexString(o.emissive); m.emissiveIntensity = o.ei ?? 1; }
  if (o.alpha != null) { m.alpha = o.alpha; m.transparencyMode = B.PBRMaterial.PBRMATERIAL_ALPHABLEND; }
  if (o.unlit) m.unlit = true;
  if (o.sss) { m.subSurface.isTranslucencyEnabled = true; m.subSurface.translucencyIntensity = o.sss; m.subSurface.tintColor = m.albedoColor; }
  if (o.sheen) { m.sheen.isEnabled = true; m.sheen.intensity = o.sheen; }
  if (o.clear) { m.clearCoat.isEnabled = true; m.clearCoat.intensity = o.clear; }
  m.environmentIntensity = o.env ?? 1;
  if (o.backface === false) m.backFaceCulling = false;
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
export function scopeAllLights() { for (const l of G.scene.lights) if (l instanceof B.PointLight && !l.metadata?.global) scopeLight(l); }
export function autoScopeNewLights(scene) { scene.onNewLightAddedObservable.add(l => { setTimeout(() => { if (!l.isDisposed()) scopeLight(l); }, 0); }); }
