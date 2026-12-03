// LIL SYNN: Broken Hearts — game shell: renderer, player, flow, 369 levels.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { FX, rimify } from './fx.js?v=20261203a';
import { makeQuality, getPref, setPref, nextPref, qualityLabel } from './quality.js?v=20261203a';
import { makeLilSynn, makeGirl, makeShadowMan, makeCat, makeBow, tryGLB, setLensTexture, setCharQuality } from './characters.js?v=20261203a';
import { buildLevel, makeSky, glowTexture, makeBrokenHeart } from './world.js?v=20261203a';
import { houseVisibility } from './house.js?v=20261203a';
import { Boss, BOSSES } from './boss.js?v=20261203a';
import { THEMES, WORLD_THEMES, LEVELS_PER_WORLD, TOTAL_LEVELS, worldOf, levelInWorld, isBossLevel, themeFor, difficulty } from './themes.js?v=20261203a';
import * as SAVE from './progress.js?v=20261203a';
import { makeCutscenes } from './cutscene.js?v=20261203a';
import { makeRPG, rpgDefaults, switchCharacter, WEAPONS } from './rpg.js?v=20261203a';
import { makeExplore } from './explore.js?v=20261203a';
import { makeUI } from './ui.js?v=20261203a';
import { makeFollowCam, nextSens, sensLabel, sphereCast } from './camera.js?v=20261203a';
import { makeMotes } from './particles.js?v=20261203a';
import { setTexQuality, installHeightFog, grassTime } from './textures.js?v=20261203a';

const V3 = THREE.Vector3;
const $ = (id) => document.getElementById(id);
const BASE = '/game/classic/assets/';
const params = new URLSearchParams(location.search);
const noPost = params.has('nopost');
const debugMode = params.has('dbg');

// ---------------- quality ----------------
const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
let isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (isTouch && Math.min(screen.width, screen.height) < 900);
// graphics presets (quality.js): auto / low / medium / high / ultra; ?q= overrides for one visit
const Q = makeQuality(isMobile, params.get('q'));
Q.grass = !params.has('nograss');
isMobile = Q.low;
if (isTouch) document.body.classList.add('touch');

// ---------------- 9:16 stage ----------------
const stage = $('stage');
const SW = () => Math.max(1, stage.clientWidth), SH = () => Math.max(1, stage.clientHeight);
if (localStorage.getItem('lsbh_fill') === '1' && !isTouch) document.body.classList.add('fill');

// ---------------- renderer ----------------
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: params.has('shot') });
renderer.setPixelRatio(Q.pixelRatio); renderer.setSize(SW(), SH());
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; // applied by OutputPass
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = Q.shadows; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$('app').appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = params.has('nofog') ? null : new THREE.FogExp2(0x160826, 0.016);
const camera = new THREE.PerspectiveCamera(70, SW() / SH(), 0.1, isMobile ? 130 : 190);
// ?nopost=1 avoids creating the HalfFloat/MSAA render target or any post-processing passes.
let composer = null, bloom = null, fxaa = null;
const bloomScale = Q.bloomScale;
if (!noPost) {
  const rt = new THREE.WebGLRenderTarget(SW() * Q.pixelRatio, SH() * Q.pixelRatio, { type: THREE.HalfFloatType, samples: Q.msaa });
  composer = new EffectComposer(renderer, rt); composer.setPixelRatio(Q.pixelRatio);
  composer.addPass(new RenderPass(scene, camera));
  // ambient occlusion (ultra): grounds props, walls and characters in contact shadows
  if (Q.ao) { const gtao = new GTAOPass(scene, camera, SW(), SH()); gtao.blendIntensity = 0.85; gtao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1.2, scale: 1, samples: 12 }); composer.addPass(gtao); }
  // NaN / Inf guard: sanitize HDR before bloom so one invalid pixel cannot spread across the frame.
  const SanitizeShader = { uniforms: { tDiffuse: { value: null }, maxV: { value: 64.0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float maxV; varying vec2 vUv;
    float fix1(float v){
    #if __VERSION__ >= 300
      if (isnan(v) || isinf(v)) return 0.0;
    #else
      if (!(v == v) || v > 1e30 || v < -1e30) return 0.0;
    #endif
      return clamp(v, 0.0, maxV); }
    void main(){ vec4 c = texture2D(tDiffuse, vUv); gl_FragColor = vec4(fix1(c.r), fix1(c.g), fix1(c.b), clamp(fix1(c.a), 0.0, 1.0)); }` };
  composer.addPass(new ShaderPass(SanitizeShader));
  bloom = new UnrealBloomPass(new THREE.Vector2(SW() * bloomScale, SH() * bloomScale), Q.bloom, 0.5, 0.72);
  composer.addPass(bloom);
  // colour grade + vignette (linear HDR, before tone mapping)
  const GradeShader = { uniforms: { tDiffuse: { value: null }, vig: { value: 0.32 }, sat: { value: 1.08 }, contrast: { value: 1.05 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float vig, sat, contrast; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, sat); c.rgb = max(vec3(0.0), (c.rgb - 0.18) * contrast + 0.18);
      float t = smoothstep(0.0, 1.0, l); c.rgb *= mix(vec3(0.97, 0.94, 1.05), vec3(1.04, 1.0, 0.96), t);
      vec2 d = vUv - 0.5; c.rgb *= 1.0 - vig * smoothstep(0.25, 0.85, dot(d, d) * 2.2); gl_FragColor = c; }` };
  const grade = new ShaderPass(GradeShader); grade.enabled = Q.grade; composer.addPass(grade);
  composer.addPass(new OutputPass());
  // anti-aliasing after tone mapping: FXAA (low/medium) or SMAA (ultra)
  if (Q.aa === 'fxaa') { fxaa = new ShaderPass(FXAAShader); composer.addPass(fxaa); }
  if (Q.aa === 'smaa') composer.addPass(new SMAAPass(SW() * Q.pixelRatio, SH() * Q.pixelRatio));
}
const setFxaa = () => { if (fxaa) { const pr = renderer.getPixelRatio(); fxaa.material.uniforms.resolution.value.set(1 / (SW() * pr), 1 / (SH() * pr)); } }; setFxaa();

// Diagnostics are local-only: no telemetry is sent. GPU details are read only when ?dbg=1 is requested.
let debugPanel = null, debugGpu = 'unavailable', debugLast = performance.now(), debugFrames = 0;
if (debugMode) {
  renderer.info.autoReset = false;
  debugPanel = document.createElement('pre');
  debugPanel.id = 'lsbhDebug';
  debugPanel.setAttribute('aria-live', 'off');
  debugPanel.style.cssText = 'position:absolute;z-index:99999;left:6px;top:6px;max-width:calc(100% - 12px);max-height:34%;overflow:hidden;margin:0;padding:7px 9px;border:1px solid rgba(41,224,255,.65);border-radius:7px;background:rgba(0,0,0,.82);color:#bffcff;font:11px/1.35 ui-monospace,monospace;white-space:pre-wrap;overflow-wrap:anywhere;pointer-events:none;text-shadow:0 1px 2px #000';
  stage.appendChild(debugPanel);
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    debugGpu = ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : (gl.getParameter(gl.RENDERER) || 'renderer info restricted');
  } catch (e) { debugGpu = 'renderer info unavailable'; }
}
function renderScene(dt) {
  if (composer) composer.render(dt); else renderer.render(scene, camera);
  if (!debugPanel) return;
  debugFrames++;
  const now = performance.now();
  if (now - debugLast >= 500) {
    const fps = debugFrames * 1000 / (now - debugLast);
    const p = camera.position;
    debugPanel.textContent = [
      'LIL SYNN DEBUG',
      'FPS: ' + fps.toFixed(1) + ' | QUALITY: ' + Q.preset.toUpperCase(),
      'DRAWS: ' + renderer.info.render.calls + ' | TRIANGLES: ' + renderer.info.render.triangles,
      'CAMERA: ' + p.x.toFixed(1) + ', ' + p.y.toFixed(1) + ', ' + p.z.toFixed(1),
      'GPU: ' + debugGpu,
      'POST: ' + (composer ? 'ON' : 'BYPASS') + ' | FOG: ' + (params.has('nofog') ? 'OFF' : 'ON') + ' | GRASS: ' + (Q.grass ? 'ON' : 'OFF') + ' | RIM: ' + (params.has('norim') ? 'OFF' : 'ON')
    ].join('\n');
    debugLast = now; debugFrames = 0;
    renderer.info.reset();
  }
}
const hemi = new THREE.HemisphereLight(0x9a7cff, 0x1a0620, 0.75); scene.add(hemi);
const moon = new THREE.DirectionalLight(0xc8b8ff, 1.3); moon.position.set(12, 25, 10); moon.castShadow = Q.shadows;
moon.shadow.mapSize.set(Q.shadowSize, Q.shadowSize); moon.shadow.radius = Q.low ? 2 : 4; moon.shadow.normalBias = 0.02; Object.assign(moon.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 80 }); moon.shadow.bias = -0.0005;
scene.add(moon, moon.target);
const SH_OFF = new THREE.Vector3(10, 22, 8), SH_R = new THREE.Matrix4().lookAt(SH_OFF, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), SH_RI = SH_R.clone().transpose(), _shp = new THREE.Vector3();
function snapShadow(p) { const ts = (moon.shadow.camera.right - moon.shadow.camera.left) / Q.shadowSize;
  _shp.copy(p).applyMatrix4(SH_RI); _shp.x = Math.round(_shp.x / ts) * ts; _shp.y = Math.round(_shp.y / ts) * ts; _shp.applyMatrix4(SH_R);
  moon.target.position.copy(_shp); moon.position.copy(_shp).add(SH_OFF); }
const keyLight = new THREE.PointLight(0xffb0e8, 7, 7, 2); scene.add(keyLight);
const pmrem = new THREE.PMREMGenerator(renderer);

// ---------------- assets ----------------
const TL = new THREE.TextureLoader();
const loadTex = (p) => new Promise(res => TL.load(BASE + p, t => { t.colorSpace = THREE.SRGBColorSpace; res(t); }, undefined, () => res(null)));
const TEX = {};
let STORY = null;
const assetsReady = Promise.all([
  ...[['sky', 'sky/sky_nebula_equirect_2048x1024.webp'], ['lens', 'textures/tex_galaxy_lens_512.webp'], ['asphalt', 'textures/tex_wet_asphalt_neon_1024.webp'], ['rubber', 'textures/tex_rubber_playground_1024.webp'], ['metal', 'textures/tex_painted_neon_metal_1024.webp'], ['brick', 'textures/tex_graffiti_brick_1024.webp'], ['wisp', 'sprites/sprite_static_wisp_512.png'], ['orb', 'sprites/sprite_shadow_orb_512.png']]
    .map(([k, p]) => loadTex(p).then(t => { if (t) TEX[k] = t; })),
  fetch('/game/classic/story.json?v=20261203a').then(r => r.ok ? r.json() : null).then(j => { STORY = j; }).catch(() => {}),
]).then(() => { if (TEX.lens) setLensTexture(TEX.lens); $('loadMsg').textContent = ''; });
const story = () => STORY || { worlds: Array.from({ length: 9 }, (_, i) => ({ name: THEMES[WORLD_THEMES[i]].name, lessons: ['…'], preBoss: '…', postBoss: '…', intro: '' })), reveal: ['TO BE CONTINUED…'], rewards: [], catMissions: { kittens: 'Find {n} lost kittens', notes: 'Collect {n} music notes', crowns: 'Find {n} hidden crowns' }, level1Encounter: { before: '…', after: '…' } };

// ---------------- characters ----------------
// lilRig / girlRig are the two lead characters. `lil` is whoever the PLAYER controls and `girl` is the PARTNER (the one who
// gets hurt, follows in training and waits at level 369). Normal story: lil = LIL SYNN, girl = the Girl. Girl mode swaps them.
setCharQuality(Q); // LOW builds lighter character shells (characters.js)
setTexQuality(Q); if (!params.has('nofog')) installHeightFog(); // ?nofog=1 skips the global fog shader patch
const lilRig = makeLilSynn(); scene.add(lilRig.root);
const cat = makeCat(); scene.add(cat.root);
const girlRig = makeGirl(); scene.add(girlRig.root);
let lil = lilRig, girl = girlRig;
const shadow = makeShadowMan(); scene.add(shadow.root);
if (!params.has('norim') && Q.preset !== 'low') { rimify(lilRig.root, 0xff8ad8, 0.32); rimify(girlRig.root, 0xfff0c8, 0.22); rimify(shadow.root, 0x9a5aff, 0.55); } // ?norim=1 isolates the character rim shader
const MODELS = BASE + 'models/';
void MODELS; void tryGLB; // procedural only (README rule): no GLB probes, so no 404s in the console

// ---------------- audio ----------------
const AU = { muted: localStorage.getItem('lsbh_muted') === '1', el: null, ctx: null, cur: '' };
const TRACKS = { a: '/assets/other/Oblivion_out.mp3', b: '/assets/other/Ties Remain2.mp3', boss: '/assets/other/Before(1).mp3' };
// Track list for next/back: the game's own tracks first, then LIL SYNN songs already hosted on the site.
const PLAYLIST = [
  { name: 'Oblivion', src: '/assets/other/Oblivion_out.mp3' },
  { name: 'Ties Remain', src: '/assets/other/Ties Remain2.mp3' },
  { name: 'Before', src: '/assets/other/Before(1).mp3' },
  { name: 'Already Famous', src: '/legacy/road-to-her-v1/audio/music/already-famous.mp3' },
  { name: 'Back From The Blackout', src: '/legacy/road-to-her-v1/audio/music/back-from-the-blackout.mp3' },
  { name: 'Burn It Down', src: '/legacy/road-to-her-v1/audio/music/burn-it-down.mp3' },
  { name: 'Every Heartbeat', src: '/legacy/road-to-her-v1/audio/music/every-heartbeat.mp3' },
  { name: 'Faith', src: '/legacy/road-to-her-v1/audio/music/faith.mp3' },
  { name: 'Fly', src: '/legacy/road-to-her-v1/audio/music/fly.mp3' },
  { name: 'Heal', src: '/legacy/road-to-her-v1/audio/music/heal.mp3' },
  { name: 'Hello Goodbye', src: '/legacy/road-to-her-v1/audio/music/hello-goodbye.mp3' },
  { name: 'Home', src: '/legacy/road-to-her-v1/audio/music/home.mp3' },
  { name: 'It\'s You', src: '/legacy/road-to-her-v1/audio/music/its-you.mp3' },
  { name: 'Light', src: '/legacy/road-to-her-v1/audio/music/light.mp3' },
  { name: 'Manic Side', src: '/legacy/road-to-her-v1/audio/music/manic-side.mp3' },
  { name: 'My Light', src: '/legacy/road-to-her-v1/audio/music/my-light.mp3' },
  { name: 'Static On My Tongue', src: '/legacy/road-to-her-v1/audio/music/static-on-my-tongue.mp3' },
  { name: 'Through The Flames', src: '/legacy/road-to-her-v1/audio/music/through-the-flames.mp3' }
];
// Rotation: the synced Drive manifest (/game/audio/tracks.json) when present, otherwise PLAYLIST above.
let ROTATION = PLAYLIST.filter(t => t.src !== TRACKS.boss);
fetch('/game/audio/tracks.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(j => {
  const list = (j && j.tracks || []).filter(t => t.file && t.rotation !== false).map(t => ({ name: t.title || t.id, src: '/game/' + t.file.replace(/^\/+/, ''), bpm: t.bpm }));
  if (list.length) ROTATION = list;
}).catch(() => {});
const randTrack = () => { const pool = ROTATION.length > 1 ? ROTATION.filter(t => t.src !== AU.cur) : ROTATION; return pool[Math.floor(Math.random() * pool.length)]; };
function ensureAudio() {
  if (!AU.el) {
    AU.el = new Audio(); AU.el.loop = false; AU.el.preload = 'auto'; AU.el.volume = 0.5;
    // a finished song shuffles to another random one (the boss track loops)
    AU.el.addEventListener('ended', () => { if (AU.cur === TRACKS.boss) { AU.el.currentTime = 0; AU.el.play().catch(() => {}); return; } shuffleTrack(true); });
    AU.el.addEventListener('error', () => { if (AU.cur && AU.cur !== TRACKS.boss && !AU.errT) { AU.errT = 1; setTimeout(() => { AU.errT = 0; shuffleTrack(true); }, 800); } });
  }
}
function playSrc(src) { ensureAudio(); AU.cur = src; AU.el.src = encodeURI(src); AU.el.muted = AU.muted; AU.el.play().catch(() => {}); }
// Shuffle-aware history: every song that starts is pushed; ◀ walks back through it, ▶ walks forward, then shuffles a fresh one.
AU.hist = []; AU.hi = -1;
const trackBySrc = src => ROTATION.concat(PLAYLIST).find(x => x.src === src);
function showTrack(t, toastIt) {
  const name = t ? '♪ ' + t.name : ''; const np = $('nowPlaying'); if (np) np.textContent = name;
  const nb = $('npTitle'); if (nb) { nb.textContent = name || '♪ —'; nb.title = t ? t.name : ''; }
  if (toastIt && t && G.state === 'play') toast(name, 2);
}
function startTrack(t, pushHist) {
  ensureAudio(); AU.el.loop = false; AU.pickedAt = performance.now(); playSrc(t.src);
  if (pushHist) { AU.hist = AU.hist.slice(0, AU.hi + 1); AU.hist.push(t.src); if (AU.hist.length > 60) AU.hist.shift(); AU.hi = AU.hist.length - 1; }
}
function shuffleTrack(quiet) {
  const t = randTrack(); if (!t) return; startTrack(t, true); showTrack(t, !quiet);
}
function skipTrack(dir, auto) {
  AU.manual = true; let t = null;
  if (dir < 0 && AU.hi > 0) { AU.hi--; t = trackBySrc(AU.hist[AU.hi]); if (t) startTrack(t, false); }
  else if (dir > 0 && AU.hi < AU.hist.length - 1) { AU.hi++; t = trackBySrc(AU.hist[AU.hi]); if (t) startTrack(t, false); }
  if (!t) { t = randTrack(); if (!t) return; if (dir < 0) { AU.hist.splice(Math.max(0, AU.hi), 0, t.src); AU.hi = Math.max(0, AU.hi); ensureAudio(); AU.el.loop = false; AU.pickedAt = performance.now(); playSrc(t.src); } else startTrack(t, true); }
  showTrack(t, false); if (!auto && G.state !== 'play') toast('♪ ' + t.name, 2.2);
}
// which: 'boss' plays the boss track; anything else plays a random rotation song (picked fresh at each level start).
function music(which) {
  if (which === 'boss') { if (AU.cur !== TRACKS.boss) { ensureAudio(); AU.el.loop = true; playSrc(TRACKS.boss); showTrack({ name: 'Before (boss)' }); } return; }
  const recent = AU.pickedAt && performance.now() - AU.pickedAt < 2500 && AU.cur && AU.cur !== TRACKS.boss;
  if (AU.manual || recent) { if (AU.el && AU.el.paused && !AU.muted) AU.el.play().catch(() => {}); return; }
  shuffleTrack(true);
}
function resetTrackPick() { AU.manual = false; AU.pickedAt = 0; }
function sfx(type) {
  if (AU.muted) return;
  try {
    if (!AU.ctx) AU.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const ctx = AU.ctx, t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    const P = { jump: ['square', 320, 520, 0.12, 0.05], djump: ['square', 420, 760, 0.14, 0.05], heart: ['triangle', 880, 1760, 0.22, 0.09], dash: ['sawtooth', 200, 80, 0.18, 0.05], hurt: ['sawtooth', 220, 60, 0.3, 0.09], crack: ['square', 900, 200, 0.2, 0.08], stomp: ['square', 160, 640, 0.15, 0.07], boss: ['sawtooth', 90, 40, 0.6, 0.12], hit: ['square', 600, 120, 0.35, 0.1], orb: ['sine', 300, 140, 0.25, 0.04], win: ['triangle', 520, 1040, 0.8, 0.08], meow: ['triangle', 700, 1100, 0.25, 0.07], gate: ['sine', 200, 600, 0.5, 0.08], pack: ['sine', 500, 1000, 0.3, 0.08] }[type];
    if (!P) return;
    o.type = P[0]; o.frequency.setValueAtTime(P[1], t); o.frequency.exponentialRampToValueAtTime(P[2], t + P[3]);
    g.gain.setValueAtTime(P[4], t); g.gain.exponentialRampToValueAtTime(0.0001, t + P[3]);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + P[3] + 0.02);
  } catch (e) {}
}
function setMuted(m) {
  AU.muted = m; localStorage.setItem('lsbh_muted', m ? '1' : '0'); if (AU.el) AU.el.muted = m;
  $('btnMute').textContent = m ? '♪̸' : '♪'; $('btnMute').style.opacity = m ? 0.5 : 1; $('btnMute2').textContent = m ? 'UNMUTE MUSIC' : 'MUTE MUSIC';
}
setMuted(AU.muted);

// ---------------- input ----------------
const keys = new Set();
const inp = { jump: 0, dash: 0, stick: new THREE.Vector2(), run: false, runToggle: false, padRun: false, shiftT: 0 }; // J3: run = hold Shift / RUN toggle (touch) / L3 (gamepad)
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') { if (e.key === 'Enter') submitCode(); if (e.code === 'Escape') closeCodes(); return; }
  if ((e.key === 'Control' || e.code === 'ControlLeft' || e.code === 'ControlRight') && canOpenCodes()) { e.preventDefault(); openCodes(); return; }
  if (e.code === 'Tab' && G.state === 'play') e.preventDefault();
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.repeat) return; keys.add(e.code);
  if (e.code === 'Space') inp.jump = 0.15;
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') inp.shiftT = performance.now(); // J3: hold Shift = run, a quick tap (< 0.2 s) = dash
  if (e.code === 'KeyX' && G.state === 'play') inp.dash = 0.12; // J3: X = dash
  if (e.code === 'KeyQ' && G.state === 'play') RPG.headbutt(); // J4: unarmed melee (headbutt / her shove)
  if (e.code === 'Escape' || e.code === 'KeyP') togglePause();
  if (e.code === 'KeyM') setMuted(!AU.muted);
  if (e.code === 'KeyN' || e.code === 'BracketRight') skipTrack(1);
  if (e.code === 'KeyB' || e.code === 'BracketLeft') skipTrack(-1);
  if (e.code === 'Period') skipTrack(1);
  if (e.code === 'Comma') skipTrack(-1);
  if (e.code === 'KeyF') toggleFullscreen();
  if (e.code === 'KeyC' && G.state === 'play') useCello();
  if (/^Digit[1-8]$/.test(e.code) && G.state === 'play') RPG.useSlot(+e.code.slice(5) - 1);
  if (e.code === 'KeyJ' && G.state === 'play') RPG.useCard('strike');
  if (e.code === 'KeyE' && G.state === 'play') RPG.interact();
  if (e.code === 'Tab' && G.state === 'play') { e.preventDefault(); RPG.cycleLock(); }
  if (e.code === 'KeyI' && (G.state === 'play' || G.state === 'paused')) RPG.openCards();
  if (e.code === 'KeyL' && (G.state === 'play' || G.state === 'paused')) EXP.toggleJournal();
  if (P.goto && /^(Key[WASD]|Arrow)/.test(e.code)) { P.goto = null; goMarker.visible = false; }
});
addEventListener('keyup', e => { keys.delete(e.code);
  if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && inp.shiftT && performance.now() - inp.shiftT < 200 && G.state === 'play') inp.dash = 0.12; // quick Shift tap still dashes
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') inp.shiftT = 0; });
addEventListener('blur', () => { keys.clear(); inp.shiftT = 0; if (G.state === 'play') togglePause(true); });
const cam = { yaw: 0, pitch: 0.32, dist: 6.5, target: new V3(), shake: 0 };
const drag = { id: null, x: 0, y: 0 }, stick = { id: null, ox: 0, oy: 0 };
const cv = renderer.domElement;
// click / tap to move: a short press without movement walks there (double-click or a held press runs). Clicking a mob attacks it.
const goMarker = (() => { const m = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.05, 6, 28), new THREE.MeshBasicMaterial({ color: 0x29e0ff, transparent: true, opacity: 0.85, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return m; })();
const press = { id: null, x: 0, y: 0, t: 0, moved: 0, last: 0 };
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function clickWorld(cx, cy, run) {
  if (G.state !== 'play' || !L) return;
  const rc = stage.getBoundingClientRect(); const sx = cx - rc.left, sy = cy - rc.top;
  // a mob under the pointer? attack it
  const v = new V3(); let best = null, bd = 34;
  for (const m of RPG.mobs) { if (m.dead) continue; v.copy(m.g.position).setY(m.g.position.y + m.cfg.h * 0.5).project(camera); if (v.z > 1) continue;
    const d = Math.hypot((v.x * 0.5 + 0.5) * rc.width - sx, (-v.y * 0.5 + 0.5) * rc.height - sy); if (d < bd) { bd = d; best = m; } }
  if (best) { RPG.setLock(best); const d = best.g.position.clone().sub(P.pos); P.face = Math.atan2(d.x, d.z);
    if (d.setY(0).length() > (best.cfg.reach + 1.2) && SAVEDATA.weapon !== 'starWand') { P.goto = { p: best.g.position.clone(), run: true, mob: best }; } else RPG.useCard('strike'); return; }
  ndc.set(sx / rc.width * 2 - 1, -(sy / rc.height) * 2 + 1); ray.setFromCamera(ndc, camera);
  const hits = ray.intersectObject(L.root, true); let pt = null;
  for (const h of hits) { if (h.object.isSprite || (h.object.material && h.object.material.transparent && h.object.material.opacity < 0.5)) continue; if (h.face && h.face.normal && Math.abs(h.face.normal.y) < 0.4 && h.object.geometry.type === 'BoxGeometry') continue; pt = h.point; break; }
  if (!pt) { const pl = new THREE.Plane(new V3(0, 1, 0), -P.groundY); pt = new V3(); if (!ray.ray.intersectPlane(pl, pt)) return; }
  if (pt.distanceTo(P.pos) > 45) return;
  P.goto = { p: pt.clone(), run, t: 0 }; goMarker.position.copy(pt).add(new V3(0, 0.06, 0)); goMarker.visible = true; goMarker.material.color.set(run ? 0xff2fa8 : 0x29e0ff);
}
cv.addEventListener('pointerdown', e => {
  const rc = stage.getBoundingClientRect();
  if (e.pointerType !== 'mouse' && e.clientX - rc.left < rc.width * 0.5 && e.clientY - rc.top > rc.height * 0.35 && stick.id === null) {
    stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY;
    const b = $('stickBase'); b.style.left = (e.clientX - rc.left - 60) + 'px'; b.style.top = (e.clientY - rc.top - 60) + 'px'; b.style.bottom = 'auto'; b.style.opacity = 1;
  } else if (drag.id === null) { drag.id = e.pointerId; drag.x = e.clientX; drag.y = e.clientY; }
  if (e.pointerId !== stick.id) { press.id = e.pointerId; press.x = e.clientX; press.y = e.clientY; press.t = performance.now(); press.moved = 0; press.held = false; }
  cv.setPointerCapture?.(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) {
    let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const l = Math.hypot(dx, dy), m = 50;
    if (l > m) { dx *= m / l; dy *= m / l; }
    inp.stick.set(dx / m, -dy / m); $('stickKnob').style.transform = `translate(${dx}px, ${dy}px)`;
  } else if (e.pointerId === drag.id) {
    if (e.pointerId === press.id) press.moved = Math.max(press.moved, Math.hypot(e.clientX - press.x, e.clientY - press.y));
    const s = e.pointerType === 'mouse' ? 0.005 : 0.008;
    FC.orbit((e.clientX - drag.x) * s, (e.clientY - drag.y) * s);
    drag.x = e.clientX; drag.y = e.clientY;
  }
});
const endPtr = e => {
  if (e.pointerId === stick.id) { stick.id = null; inp.stick.set(0, 0); $('stickKnob').style.transform = ''; $('stickBase').style.opacity = 0.6; }
  if (e.pointerId === drag.id) drag.id = null;
  if (e.pointerId === press.id) { press.id = null;
    if (e.type === 'pointerup' && press.moved < 7) { const now = performance.now(); const held = now - press.t > 380; const dbl = now - press.last < 320; press.last = now; clickWorld(e.clientX, e.clientY, held || dbl); } }
};
cv.addEventListener('pointerup', endPtr); cv.addEventListener('pointercancel', endPtr);
cv.addEventListener('wheel', e => { FC.zoom(e.deltaY * 0.005); }, { passive: true });
const tbtn = (id, fn) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
tbtn('tJump', () => inp.jump = 0.15); tbtn('tDash', () => inp.dash = 0.12); tbtn('tCello', () => useCello());
// J3 / J4 touch buttons: RUN (toggle) and MELEE (headbutt / her shove). Built here so index.html / game.css stay untouched;
// the menus/UI overhaul may restyle them through .tbtn, #tRun, #tMelee and #tRun.on.
(() => {
  const st = document.createElement('style');
  st.textContent = '#tRun{right:calc(7% + 104px);bottom:calc(12% + 6px + env(safe-area-inset-bottom));width:66px;height:66px;font-size:12px}#tRun.on{background:rgba(255,47,168,.55);box-shadow:0 0 16px var(--pink,#ff2fa8)}#tMelee{right:calc(7% + 112px);bottom:calc(12% + 92px + env(safe-area-inset-bottom));width:62px;height:62px;font-size:24px}';
  document.head.appendChild(st);
  const mk = (id, txt, label) => { const b = document.createElement('button'); b.id = id; b.className = 'tbtn'; b.textContent = txt; b.setAttribute('aria-label', label); $('touch').appendChild(b); return b; };
  const r = mk('tRun', 'RUN', 'Run (toggle)'); mk('tMelee', '🤕', 'Headbutt');
  tbtn('tRun', () => { inp.runToggle = !inp.runToggle; r.classList.toggle('on', inp.runToggle); });
  tbtn('tMelee', () => RPG.headbutt());
})();
function setRunToggle(on) { inp.runToggle = on; const b = $('tRun'); if (b) b.classList.toggle('on', on); }

function toggleFullscreen() {
  const el = document.documentElement; const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  const req = el.requestFullscreen || el.webkitRequestFullscreen;
  if (fsEl) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  if (req) { try { const r = req.call(el, { navigationUI: 'hide' }); if (r && r.catch) r.catch(() => document.body.classList.toggle('fill')); } catch (e) { document.body.classList.toggle('fill'); } }
  else { document.body.classList.toggle('fill'); setTimeout(() => scrollTo(0, 1), 50); } // iOS Safari: fill the viewport
}
$('btnFs').onclick = toggleFullscreen;
$('btnFill').onclick = () => { const on = document.body.classList.toggle('fill'); localStorage.setItem('lsbh_fill', on ? '1' : '0'); };

// ---------------- UI helpers ----------------
let toastT = 0;
function toast(msg, dur = 2) { const t = $('toast'); t.textContent = msg; t.classList.add('on'); toastT = dur; }
const show = (id, on = true) => $(id).classList.toggle('show', on);
const hideCards = () => ['intro', 'codes', 'select', 'levelCard', 'storyCard', 'pause', 'dead', 'complete', 'end', 'charSel'].forEach(id => show(id, false));
(() => { // game-art on cards
  const img = new Image(); img.onload = () => { const h = document.querySelector('#intro h1'); const logo = document.createElement('img'); logo.src = img.src; logo.alt = 'LIL SYNN: Broken Hearts'; logo.style.cssText = 'width:min(560px,86cqw);filter:drop-shadow(0 0 18px rgba(255,47,168,.5))'; h.replaceWith(logo); document.querySelector('#intro .kicker').style.display = 'none'; };
  img.src = BASE + 'ui/title_logo_1024x512.png';
  const bg = (id, f) => { const i = new Image(); i.onload = () => { $(id).style.background = `linear-gradient(rgba(6,2,14,.55), rgba(6,2,14,.85)), url("${i.src}") center/cover`; }; i.src = BASE + 'ui/' + f; };
  bg('intro', 'card_intro_1376x768.webp'); bg('end', 'card_win_1376x768.webp');
  document.querySelector('#hearts .bh').innerHTML = `<img src="${BASE}ui/icon_broken_heart_256.png" alt="" onerror="this.replaceWith('💔')" style="width:28px;height:28px;vertical-align:middle">`;
})();

// ---------------- cracking hearts HUD ----------------
const CRACK_SVG = `<svg class="crack" viewBox="0 0 100 100"><polyline points="52,14 40,34 58,50 42,70 50,90" fill="none" stroke="#fff" stroke-width="7" stroke-linejoin="round" opacity=".95"/><polyline points="58,50 74,58" fill="none" stroke="#fff" stroke-width="5"/></svg>`;
let hudHearts = [];
function buildHealthHUD() {
  const el = $('health'); el.innerHTML = ''; hudHearts = [];
  for (let i = 0; i < P.maxHp / 2; i++) {
    const d = document.createElement('div'); d.className = 'hh';
    const f = `${BASE}ui/hud_heart_full_128.png`, e = `${BASE}ui/hud_heart_empty_128.png`;
    d.innerHTML = `<img class="e" src="${e}" alt=""><img class="f" src="${f}" alt="">${CRACK_SVG}<img class="sl" src="${f}" alt=""><img class="sr" src="${f}" alt="">`;
    el.appendChild(d); hudHearts.push({ d, v: -1 });
  }
  drawHealth(true);
}
function drawHealth(silent) {
  hudHearts.forEach((h, i) => {
    const v = THREE.MathUtils.clamp(P.hp - i * 2, 0, 2);
    if (v === h.v) return;
    const prev = h.v; h.v = v; const c = h.d.classList;
    c.remove('cracked', 'broken', 'mend');
    if (!silent) { void h.d.offsetWidth; }
    if (v === 1) c.add('cracked');
    if (v === 0) { c.add('broken'); if (!silent && prev > 0) { c.remove('shatter'); void h.d.offsetWidth; c.add('shatter'); } }
    if (!silent && prev >= 0 && v > prev) c.add('mend');
  });
}

// ---------------- state ----------------
let SAVEDATA = rpgDefaults(SAVE.load());
if (params.get('dev') === '1') SAVEDATA.unlocked = TOTAL_LEVELS;
const G = { state: 'title', time: 0, levelTime: 0, cine: 0, n: 1, cpIndex: -1, after: null };
const P = { pos: new V3(0, 0, 8), vel: new V3(), r: 0.35, h: 1.8, onGround: false, ground: null, coyote: 0, jumps: 0, face: Math.PI, hp: 10, maxHp: 10, inv: 0, dashT: 0, dashCd: 0, airDash: true, dashDir: new V3(), hang: null, regrab: 0, climb: null, hearts: 0, lastSafe: new V3(0, 0, 8), knock: 0, groundY: 0 };
let L = null, boss = null, sky = null, motes = null;
// follow camera (camera.js): collision, springs, recenter, interiors, boss framing, occluder fade
const FC = makeFollowCam({ camera, cam, P, getL: () => L, getBoss: () => boss, getLock: () => RPG.lock, getState: () => G.state, isLow: () => !!Q.low });
const CUT = makeCutscenes({ stage, camera, sfx, getState: () => G.state, setState: (s) => { G.state = s; } });
const RPG = makeRPG({ scene, stage, camera, P, G, Q, isTouch, getL: () => L, getSave: () => SAVEDATA, persist: () => SAVE.save(SAVEDATA), getBoss: () => boss,
  toast, sfx, burst: (...a) => burst(...a), heal: (a) => heal(a), shake: (s) => { cam.shake = Math.max(cam.shake, s); },
  mobHit: (from, dmg) => { if (P.inv > 0) return; if (RPG.blocks()) { P.inv = 0.6; RPG.dmgNum(P.pos.clone().setY(P.pos.y + 2), 'BLOCK', '#29e0ff'); sfx('gate'); return; } hurt(from, dmg); },
  onBeat: () => { if (!AU.el || AU.el.paused || AU.muted) return false; const t = ROTATION.concat(PLAYLIST).find(x => x.src === AU.cur); const bpm = (t && t.bpm) || 120; const ph = (AU.el.currentTime * bpm / 60) % 1; return ph < 0.14 || ph > 0.86; },
  catFetch: (pos) => cat.root.position.distanceTo(pos) < 0.9,
  onAttack: (ranged) => { if (ranged || G.asGirl) P.castT = 0.4; },
  onHeadbutt: (dir, girl) => { P.butt = { t: 0.46, dur: 0.46, dir: dir.clone(), girl }; P.dashT = 0; P.goto = null; goMarker.visible = false; }, // J4
  canMelee: () => G.state === 'play' && !P.hang && !P.climb && P.knock <= 0 && !(P.butt && P.butt.t > 0),
  onChest: () => {}, // girl mode unlocks ONLY with the YELLOW DRESS code (Jarred, 2026-12-02)
  onArmor: () => { const mx = maxHpNow(); if (mx !== P.maxHp) { P.hp += mx - P.maxHp; P.maxHp = mx; buildHealthHUD(); } } });
// exploration: NPCs + side quests, world memories, obelisks, the journal
const EXP = makeExplore({ scene, stage, P, G, Q, isTouch, getL: () => L, getSave: () => SAVEDATA, persist: () => SAVE.save(SAVEDATA), toast, sfx, burst: (...a) => burst(...a), story: () => STORY, RPG,
  say: (lines, focus, done) => { const f = (focus || P.pos).clone ? (focus || P.pos).clone() : P.pos.clone(); CUT.play(shotsAt(lines, f.lerp(P.pos, 0.5), 1, 4.4, 1.4), done || null, { resume: 'play' }); },
  objective: () => objectiveText(), onTrainingFlag: (k) => { if (G.n === 0) TR.flags[k] = true; } });
function objectiveText() {
  if (!L) return '';
  if (G.n === 0) { const s = TR.list[TR.i]; return s ? ((isTouch && s.touch) || s.desk) : 'Walk to the portal'; }
  if (boss && boss.active) return `Defeat ${$('bossName').textContent}`;
  const g = L.gates.find(x => !x.open && x.z < P.pos.z + 2); const hint = g ? (g.kind === 'key' ? ' · a gold gate ahead needs its key' : g.kind === 'camp' ? ' · a camp bars the way: defeat it' : g.kind === 'arena' ? ' · clear the wisps to open the gate ahead' : ' · solve the puzzle to open the gate ahead') : '';
  return (L.arena ? 'Reach the arena at the end and face ' + ($('bossName').textContent || 'Shadow Man') : 'Find the portal at the end of the area') + hint + ` · hearts ${P.hearts}/${L.hearts.length}`;
}
// the partner's story token: her yellow bow (normal story) or LIL SYNN's pink glasses (girl mode)
function partnerToken(v) { if (girl === girlRig) girlRig.bow.visible = v; else if (lilRig.glasses) lilRig.glasses.visible = v; }
function tokenProp() { if (!G.asGirl) return makeBow(1.3); const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: 0xff2fa8, emissive: 0xff2fa8, emissiveIntensity: 1.2 });
  for (const sx of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.018, 6, 16), m); r.position.x = sx * 0.11; g.add(r); } const b = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.015, 0.015), m); g.add(b); g.scale.setScalar(1.6); return g; }
function setCharacter(asGirl) {
  G.asGirl = !!asGirl; lil = asGirl ? girlRig : lilRig; girl = asGirl ? lilRig : girlRig;
  girlRig.bow.visible = false; if (lilRig.glasses) lilRig.glasses.visible = true; lil.root.visible = true;
}
const maxHpNow = () => (SAVE.maxHearts(SAVEDATA) + RPG.extraHearts()) * 2;
const vadd = (v, x, y, z) => [v.x + x, v.y + y, v.z + z];
// shots helper: lines [{who,text}] with a camera that frames a point from a side, drifting slowly
function shotsAt(lines, focus, side = 1, dist = 5, h = 1.6) {
  return lines.map((l, i) => { const a = side * (0.5 + i * 0.35); return { who: l.who, text: l.text, on: l.on, cam: { pos: vadd(focus, Math.sin(a) * dist, h + 0.4, -Math.cos(a) * dist), pos2: vadd(focus, Math.sin(a + 0.3 * side) * dist * 0.9, h + 0.6, -Math.cos(a + 0.3 * side) * dist * 0.9), look: vadd(focus, 0, 1.2, 0) } }; });
}
const W = { t: 0, phase: 0 };

// ---------------- level loading ----------------
function applyTheme(theme) {
  // Diagnostic modes may deliberately remove fog or the composer/bloom pass. Theme application must tolerate both.
  if (scene.fog) { scene.fog.color.set(theme.fog[0]); scene.fog.density = theme.fog[1] * (Q.low ? 1.15 : 1); }
  hemi.color.set(theme.hemi[0]); hemi.groundColor.set(theme.hemi[1]); hemi.intensity = theme.hemi[2];
  if (bloom) { bloom.strength = Math.min(theme.bloom ?? Q.bloom, Q.bloomCap ?? 9); bloom.threshold = theme.bloomThreshold ?? 0.72; }
  moon.color.set(theme.moon[0]); moon.intensity = theme.moon[1]; renderer.toneMappingExposure = theme.exposure;
  if (sky) { scene.remove(sky); sky.geometry.dispose(); sky.material.dispose(); }
  sky = makeSky(theme, TEX.sky); sky.scale.setScalar(isMobile ? 0.3 : 0.45); scene.add(sky);
  const envScene = new THREE.Scene(); const s2 = makeSky(theme, TEX.sky); s2.scale.setScalar(0.1); envScene.add(s2);
  if (scene.environment) scene.environment.dispose();
  scene.environment = pmrem.fromScene(envScene, 0.02).texture; s2.geometry.dispose(); s2.material.dispose();
}
function loadLevel(n, opts = {}) {
  n = n === 0 ? 0 : THREE.MathUtils.clamp(n | 0, 1, TOTAL_LEVELS);
  if (L) L.dispose(); if (boss) { boss.dispose(); boss = null; }
  parts.splice(0).forEach(p => scene.remove(p.s)); pings.splice(0).forEach(p => scene.remove(p.s));
  G.n = n; const theme = n === 0 ? THEMES.meadow : themeFor(n);
  applyTheme(theme);
  if (n > 0) { const v = ((n * 37) % 11) / 10; if (scene.fog) { scene.fog.density *= 0.75 + v * 0.55; scene.fog.color.offsetHSL(((n * 7) % 9 - 4) / 300, 0, ((n * 5) % 7 - 3) / 200); } hemi.intensity *= 0.88 + ((n * 13) % 7) / 25; }
  L = buildLevel({ scene, Q, renderer, n, theme, TEX, story: story() });
  if (motes) motes.dispose(); motes = makeMotes({ scene, Q, theme, renderer }); // ambient realm particles (particles.js)
  // player
  P.maxHp = maxHpNow(); P.hp = P.maxHp; buildHealthHUD(); P.goto = null; goMarker.visible = false;
  P.pos.copy(L.start); P.vel.set(0, 0, 0); P.hang = P.climb = null; P.hearts = 0; P.face = Math.PI; P.inv = 0; P.lastSafe.copy(L.start); P.groundY = 0;
  G.cpIndex = -1; G.levelTime = 0; L.keysHeld = 0; cam.yaw = 0;
  cat.root.position.set(1.5, 0, 9.5);
  $('heartCount').textContent = 0; $('heartTotal').textContent = L.hearts.length;
  $('lvlTag').textContent = n === 0 ? 'LEVEL 0 · TRAINING' : `${worldOf(n) + 1}-${levelInWorld(n)} · ${theme.name.toUpperCase()}`;
  $('train').classList.add('hidden'); if (!G.asGirl && lilRig.glasses) lilRig.glasses.visible = true; girlRig.bow.visible = false;
  if (n === 0) { G.bowGiven = false; G.lilHidden = false; partnerToken(false); girl.root.position.set(3, 0, -7.5); girl.root.rotation.set(0, Math.PI * 0.8, 0); cat.root.position.copy(L.start).add(new V3(1.2, 0, 1)); trainingStart(); } else partnerToken(false);
  $('tCello').classList.toggle('hidden', !SAVEDATA.cheats.cello);
  $('boss').classList.add('hidden'); $('keys').textContent = '';
  updateMissionHUD();
  // girl, Shadow Man and boss
  const finalArena = !!L.arena && n === TOTAL_LEVELS;
  shadow.root.visible = !!L.arena || n === 0; girl.root.visible = finalArena || n === 0; if (L.arena && !finalArena) L.arena.cage.visible = false; shadow.root.scale.setScalar(n === 0 ? 1.15 : 1.35);
  TR.beacon.visible = false; if (n === 0) trainingPlaceShadow(true);
  shadow.shadow && shadow.shadow.emissive.set(0x0a0016);
  if (L.arena) {
    if (finalArena) { girl.root.position.copy(L.arena.cagePos); girl.root.rotation.set(0, 0, 0); }
    const cfg = n === 1 ? BOSSES.prologue : BOSSES[worldOf(n)];
    boss = new Boss(scene, shadow, cfg, L.arena, bossCtx);
    $('bossName').textContent = n === 1 ? 'SHADOW MAN' : (story().worlds[worldOf(n)].bossName || 'SHADOW MAN');
  }
  RPG.setupLevel(L, n, n === 0 ? 0 : difficulty(n)); RPG.drawBar(); addTeasers(n); EXP.setupLevel(L, n);
  if (n === 0 && G.asGirl && story().girlMode && story().girlMode.letter) L.letterText = story().girlMode.letter;
  if (!opts.silent) { if (n !== G.lastMusicN || !AU.cur || AU.cur === TRACKS.boss) { AU.manual = false; } G.lastMusicN = n; music('level'); }
}
// Road To Her teasers: a pink whale drifting in the sky of the late worlds, a purple dragon wing behind the final arena
function addTeasers(n) {
  if (n < 1 || worldOf(n) < 6) return;
  const whale = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color: 0xff5fc8, transparent: true, opacity: 0.32, depthWrite: false, fog: false });
  const body = new THREE.Mesh(new THREE.SphereGeometry(6, 14, 10), m); body.scale.set(2.4, 1, 1); whale.add(body);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(3.5, 7, 4), m); tail.rotation.z = Math.PI / 2; tail.position.x = -17; tail.scale.z = 0.3; whale.add(tail);
  for (const sd of [-1, 1]) { const f = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6, 3), m); f.position.set(2, -4, sd * 4); f.rotation.set(sd * 0.8, 0, 0.5); whale.add(f); }
  whale.position.set(-40, 48, (L.minZ || -150) * 0.6); whale.rotation.y = 0.4; whale.userData.drift = true; L.root.add(whale); L.whale = whale;
  if (n === TOTAL_LEVELS && L.arena) {
    const wm = new THREE.MeshStandardMaterial({ color: 0x2a0a4a, emissive: 0x7a2aff, emissiveIntensity: 0.9, side: THREE.DoubleSide, transparent: true, opacity: 0.75 });
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(14, 9); sh.lineTo(11, 2); sh.lineTo(16, 3); sh.lineTo(12, -2); sh.lineTo(17, -4); sh.lineTo(9, -5); sh.lineTo(0, 0);
    const wing = new THREE.Mesh(new THREE.ShapeGeometry(sh), wm); wing.position.set(L.arena.center.x + 6, 6, L.arena.center.z - L.arena.radius - 8); wing.rotation.y = Math.PI; wing.scale.setScalar(1.2); L.root.add(wing); L.wing = wing;
  }
}
// cat token cosmetic shop: dash trails and heart-pickup sparkle only (no character looks). Spending never lowers the token count
// that reward thresholds use: spent tokens are tracked separately in cosmetics.spent.
const COSMETICS = [
  { id: 'trailMint', label: 'Mint dash trail', cost: 2, kind: 'trail', v: 0x2aff8a }, { id: 'trailSunset', label: 'Sunset dash trail', cost: 3, kind: 'trail', v: 0xff8a2a },
  { id: 'trailIce', label: 'Ice dash trail', cost: 3, kind: 'trail', v: 0xbfe8ff }, { id: 'trailPrism', label: 'Prism dash trail', cost: 5, kind: 'trail', v: 'rainbow' },
  { id: 'popGold', label: 'Gold heart-pickup sparkle', cost: 2, kind: 'pop', v: 0xffd23a }, { id: 'popCyan', label: 'Cyan heart-pickup sparkle', cost: 2, kind: 'pop', v: 0x29e0ff },
];
const cosm = () => { const c = SAVEDATA.cosmetics || (SAVEDATA.cosmetics = {}); c.owned = c.owned || []; c.spent = c.spent || 0; return c; };
const trailNow = () => { const c = cosm(); const it = COSMETICS.find(x => x.id === c.trail); return it && !SAVEDATA.cheats.purpleRain ? it.v : SAVE.trailColor(SAVEDATA); };
const popNow = () => { const c = cosm(); const it = COSMETICS.find(x => x.id === c.pop); return it ? it.v : 0xff2fa8; };
function drawCosmetics() {
  let el = $('cosmeticShop'); if (!el) { el = document.createElement('div'); el.id = 'cosmeticShop'; $('rewardList').after(el);
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const c = cosm(); const it = COSMETICS.find(x => x.id === b.dataset.id); if (!it) return;
      if (!c.owned.includes(it.id)) { if (SAVEDATA.tokens - c.spent < it.cost) { sfx('hurt'); return; } c.spent += it.cost; c.owned.push(it.id); sfx('win'); }
      c[it.kind] = c[it.kind] === it.id ? null : it.id; SAVE.save(SAVEDATA); drawCosmetics(); }); }
  const c = cosm(); const left = SAVEDATA.tokens - c.spent;
  el.innerHTML = `<div class="small" style="margin-top:8px"><b>🐾 Cat token shop</b> · ${left} to spend (effects only)</div>` + COSMETICS.map(it => { const own = c.owned.includes(it.id), on = c[it.kind] === it.id;
    return `<button data-id="${it.id}" style="margin:3px;min-height:34px;font-size:12px" ${!own && left < it.cost ? 'disabled' : ''}>${on ? '✓ ' : ''}${it.label} ${own ? (on ? '(on)' : '(equip)') : `· ${it.cost} 🐾`}</button>`; }).join('');
}
// daily challenge: one level a day (from the date), best time kept locally; the board waits on player accounts
const dayKey = () => new Date().toLocaleDateString('en-CA');
function dailyLevel(k) { let h = 0; for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return 2 + (h % (TOTAL_LEVELS - 2)); }
function updateMissionHUD() {
  if (!L) return; const m = L.mission; const tpl = story().catMissions[m.type] || '{n}';
  $('mission').textContent = m.n ? (m.got >= m.n ? '🐈‍⬛ Cat mission complete ✓' : `🐈‍⬛ ${tpl.replace('{n}', m.n)}: ${m.got}/${m.n}`) : '';
}
function lessonFor(n) {
  const S = story(); if (n === 1) return S.level1Encounter?.before && S.prologue ? S.worlds[0].intro : '';
  const w = S.worlds[worldOf(n)]; const k = levelInWorld(n);
  if (k === 1) return w.intro || w.lessons[0];
  if (isBossLevel(n)) return w.preBoss;
  return w.lessons[(k - 2) % w.lessons.length];
}
function showLevelCard(n) {
  hideCards(); G.state = 'levelcard';
  $('btnSkipTrain').classList.toggle('hidden', !(n === 0 && (SAVEDATA.training === 'done' || SAVEDATA.unlocked > 1)));
  if (n === 0) { $('lcWorld').textContent = 'LEVEL 0 · HOME MEADOW'; $('lcTitle').textContent = 'TRAINING'; $('lcLine').textContent = (story().training && story().training.levelLine) || 'Home. The meadow. Every lesson starts here.'; $('lcMission').textContent = ''; show('levelCard'); return; }
  const S = story(); const w = worldOf(n); const theme = themeFor(n);
  $('lcWorld').textContent = `WORLD ${w + 1} · ${theme.name.toUpperCase()}`;
  $('lcTitle').textContent = isBossLevel(n) ? `LEVEL ${n} · BOSS` : n === 1 ? 'LEVEL 1 · PROLOGUE' : `LEVEL ${n}`;
  $('lcLine').textContent = n === 1 ? (S.worlds[0].intro || '') : lessonFor(n);
  const m = L.mission; $('lcMission').textContent = m.n ? '🐈‍⬛ Side mission: ' + (S.catMissions[m.type] || '').replace('{n}', m.n) : '';
  show('levelCard');
}
function startLevel(n) { G.daily = null; loadLevel(n); showLevelCard(n); if (n >= 1) { SAVEDATA.last = n; SAVE.save(SAVEDATA); } }

// ---------------- flow buttons ----------------
// training is required: a save without finished training (and no level progress, e.g. ROSIE) plays the intro + training first
const needsTraining = () => G.asGirl ? !SAVEDATA.girlTrained : (SAVEDATA.training !== 'done' && SAVEDATA.unlocked <= 1 && !Object.keys(SAVEDATA.levels).length);
// PLAY: pick a character first when the Girl is unlocked, then (first time) intro + training, else continue at the last level
$('btnPlay').onclick = () => { sfx('heart'); music('a'); if (SAVEDATA.girlUnlocked) { openCharSelect(); return; } beginPlay(); };
function beginPlay() {
  assetsReady.then(() => {
    if (needsTraining()) {
      hideCards();
      const seen = G.asGirl ? SAVEDATA.girlIntroSeen : SAVEDATA.introSeen;
      if (!seen) { loadLevel(0, { silent: true }); G.state = 'title'; playIntro(() => { if (G.asGirl) SAVEDATA.girlIntroSeen = true; else SAVEDATA.introSeen = true; SAVE.save(SAVEDATA); showLevelCard(0); }); }
      else startLevel(0);
      return;
    }
    startLevel(Math.min(SAVEDATA.last || 1, SAVEDATA.unlocked));
  });
}
// character select (FF-style party pick): LIL SYNN or The Girl in the Yellow Dress
function openCharSelect() {
  hideCards(); show('charSel'); G.state = 'title';
  document.querySelectorAll('#charSel .hero').forEach(b => b.classList.toggle('on', (b.dataset.c === 'girl') === G.asGirl));
  setTimeout(() => UI.focusFirst(), 30);
}
function chooseCharacter(c) {
  const toGirl = c === 'girl' && SAVEDATA.girlUnlocked;
  switchCharacter(SAVEDATA, toGirl ? 'girl' : 'lil'); SAVE.save(SAVEDATA); setCharacter(toGirl); RPG.drawBar(); show('charSel', false); beginPlay();
}
document.querySelectorAll('#charSel .hero').forEach(b => b.addEventListener('click', () => chooseCharacter(b.dataset.c)));
$('btnCharBack').onclick = () => { show('charSel', false); show('intro'); };
// sign in / account: the cloud-save module installs window.LSAuth; until then, explain that progress is saved on this device
function openAccount() { if (window.LSAuth && typeof window.LSAuth.open === 'function') { try { window.LSAuth.open(); } catch (e) { console.warn(e); } return; } toast('Accounts need a connection. Your progress is saved on this device.', 2.6); }
// cloud saves: auth.js is local; it loads supabase-js from the network only when needed, so offline play is unaffected
import('./auth.js?v=20261203a').then((m) => m.initAuth({ SAVE, getSave: () => SAVEDATA, setSave: (s) => { SAVEDATA = rpgDefaults(s); }, toast })).catch((e) => console.warn('auth', e));
// GRAPHICS setting (title + pause): cycles AUTO/LOW/MEDIUM/HIGH/ULTRA; from the title it reloads now, from pause it applies next load
function drawGraphicsBtn() { const t = 'GRAPHICS: ' + qualityLabel(getPref()) + (getPref() === 'auto' ? ' (' + qualityLabel(Q.preset) + ')' : ''); for (const id of ['btnGfx', 'btnGfxP']) if ($(id)) $(id).textContent = '🎨 ' + t; }
function cycleGraphics(fromPause) { const p = nextPref(getPref()); setPref(p); drawGraphicsBtn();
  if (!fromPause && !params.get('q')) { toast('Graphics: ' + qualityLabel(p) + '. Reloading…', 1.2); setTimeout(() => location.reload(), 700); }
  else toast('Graphics: ' + qualityLabel(p) + '. Applies next time the game loads.', 2.4); }
if ($('btnGfx')) $('btnGfx').onclick = () => cycleGraphics(false); if ($('btnGfxP')) $('btnGfxP').onclick = () => cycleGraphics(true); drawGraphicsBtn();
// CAMERA settings (pause): orbit sensitivity + invert Y, kept in localStorage 'lsbh_cam' (outside the save, so old saves never change)
function drawCamBtns() { if ($('btnCamSens')) $('btnCamSens').textContent = '🎥 CAMERA: ' + sensLabel(FC.prefs.sens); if ($('btnCamInv')) $('btnCamInv').textContent = '⇅ INVERT Y: ' + (FC.prefs.invertY ? 'ON' : 'OFF'); }
if ($('btnCamSens')) $('btnCamSens').onclick = () => { FC.prefs.sens = nextSens(FC.prefs.sens); FC.savePrefs(); drawCamBtns(); };
if ($('btnCamInv')) $('btnCamInv').onclick = () => { FC.prefs.invertY = !FC.prefs.invertY; FC.savePrefs(); drawCamBtns(); }; drawCamBtns();
$('btnAccount').onclick = () => openAccount(); $('btnAccountP').onclick = () => openAccount();
$('btnJournalP').onclick = () => EXP.openJournal();
$('btnSkipTrain').onclick = () => { if (G.n !== 0) return; if (G.asGirl) SAVEDATA.girlTrained = 'skipped'; else SAVEDATA.training = 'skipped'; SAVE.save(SAVEDATA); startLevel(Math.min(SAVEDATA.last || 1, SAVEDATA.unlocked)); };
// OPENING CUTSCENE (story.json introScene, beat-tagged). Staged in the big wooden house: the studio argument, the line
// "That's why you're stupid!", she runs out crying and dropping broken hearts, LIL SYNN alone, Shadow Man rises out of the
// studio floor and gives the lesson, then the garden, "Wait!", and the yellow bow. Girl mode uses girlMode.introScene with the
// same beats and the roles swapped (the player is `lil`, the one who runs is `girl`). Natural pacing: wide → over-shoulder →
// close-ups, slow push-ins, silent beats, characters walk, turn and gesture (ACT drives their poses while the scene plays).
const ACT = { hero: { mode: 'idle' }, partner: { mode: 'idle', face: null }, shadow: { mode: 'idle', face: null } };
function actReset() { ACT.hero = { mode: 'idle' }; ACT.partner = { mode: 'idle', face: null }; ACT.shadow = { mode: 'idle', face: null }; }
function turnTo(obj, face, dt) { if (face == null) return; let d = face - obj.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); obj.rotation.y += d * Math.min(1, dt * 5); }
const yawTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
// walk an object (or P.pos) along points at a speed; `who` picks the ACT pose that runs while moving
function walkPath(obj, pts, speed, who, opts = {}) {
  const pv = obj.isVector3 ? obj : obj.position; let i = 0;
  const next = () => { if (i >= pts.length) { if (who) { ACT[who].mode = opts.end || 'idle'; ACT[who].speed = 0; } opts.done && opts.done(); return; }
    const to = pts[i++]; const dur = Math.max(0.15, pv.distanceTo(to) / speed);
    if (who === 'hero') P.face = yawTo(pv, to); else if (who) ACT[who].face = yawTo(pv, to);
    if (who) { ACT[who].mode = 'run'; ACT[who].speed = speed; }
    tweenTo(obj, to, dur, { step: opts.step, done: next }); };
  next();
}
function playIntro(done) {
  const S = story(); const lines = ((G.asGirl && S.girlMode && S.girlMode.introScene) || S.introScene || []).slice(); if (!lines.length) { done(); return; }
  const F = 2.4, Vp = (x, y, z) => new V3(x, y, z);
  const desk = Vp(6, F, 21.6), pIn = Vp(4.2, F, 19.4), hall = Vp(0, F, 18.6), smAt = Vp(8.7, F, 18.6), porch = Vp(0, 0, -4.8), garden = Vp(3, 0, -7.5);
  actReset(); TW.length = 0;
  P.pos.copy(desk); P.face = 0; P.vel.set(0, 0, 0); G.bowGiven = false; G.lilHidden = false; partnerToken(false);
  girl.root.visible = true; girl.root.position.copy(Vp(-0.2, F, 14)); girl.root.rotation.set(0, Math.PI * 0.2, 0);
  shadow.root.visible = false; shadow.root.scale.setScalar(0.85); TR.beacon.visible = false; // indoors he must fit under the 2.75 m ceiling
  const head = (o, y = 1.55) => { const p = (o.isVector3 ? o : o.position).clone(); p.y += y; return p; };
  const A = (v) => [v.x, v.y, v.z];
  const partnerPos = () => girl.root.position.clone();
  const prop = tokenProp(); prop.visible = false; L.root.add(prop);
  let dropT = 0; const dropHearts = (k, dt) => { dropT -= dt; if (dropT <= 0) { dropT = 0.28; hearten(girl.root.position.clone().setY(girl.root.position.y), 1, 0.7); } };
  const stage = {
    establish: () => ({ cut: true, cam: { pos: [21, 10.5, -24], look: [0, 4.5, 12], pos2: [17, 9, -20] }, on: () => { ACT.hero.mode = 'reach'; } }),
    studio: () => ({ cut: true, cam: { pos: [9.8, F + 2.0, 14.2], look: A(head(desk, 1.1)), pos2: [9.0, F + 1.8, 15.6] }, on: () => { ACT.hero.mode = 'reach'; walkPath(girl.root, [Vp(0, F, 17.5), hall], 1.8, 'partner'); } }),
    ask: () => ({ cut: true, cam: { pos: [8.3, F + 1.85, 22.1], look: A(head(pIn, 1.4)), pos2: [8.0, F + 1.8, 21.7] }, on: () => { walkPath(girl.root, [Vp(1.2, F, 18.8), pIn], 1.6, 'partner', { end: 'talk', done: () => { ACT.partner.face = yawTo(pIn, desk); } }); } }),
    refuse: () => ({ cut: true, cam: { pos: [4.2, F + 1.6, 21.0], look: A(head(desk)), pos2: [4.6, F + 1.6, 21.2] }, on: () => { ACT.hero.mode = 'talk'; } }),
    plead: () => ({ cut: true, cam: { pos: [6.3, F + 1.6, 20.9], look: A(head(pIn, 1.45)), pos2: [6.0, F + 1.6, 20.6] }, on: () => { ACT.hero.mode = 'reach'; ACT.partner.mode = 'talk'; ACT.partner.face = yawTo(pIn, desk); } }),
    snap: () => ({ cut: true, cam: { pos: [9.4, F + 1.5, 17.6], look: A(head(desk.clone().lerp(pIn, 0.5), 1.2)), pos2: [9.0, F + 1.5, 18.2] }, on: () => { P.face = yawTo(desk, pIn); ACT.hero.mode = 'angry'; ACT.partner.mode = 'idle'; } }),
    explain: () => ({ cut: true, cam: { pos: [8.1, F + 1.8, 22.3], look: A(head(pIn, 1.4)) }, on: () => { ACT.hero.mode = 'idle'; ACT.partner.mode = 'talk'; } }),
    stupid: () => { const dir = pIn.clone().sub(desk).setY(0).normalize(); const c1 = desk.clone().addScaledVector(dir, 1.6).setY(F + 1.62), c2 = desk.clone().addScaledVector(dir, 1.0).setY(F + 1.6);
      return { cut: true, cam: { pos: A(c1), pos2: A(c2), look: A(head(desk)) }, on: () => { ACT.hero.mode = 'point'; ACT.partner.mode = 'idle'; cam.shake = 0.15; sfx('crack'); } }; },
    silence: () => { const dir = desk.clone().sub(pIn).setY(0).normalize(); const c1 = pIn.clone().addScaledVector(dir, 1.5).setY(F + 1.5), c2 = pIn.clone().addScaledVector(dir, 0.95).setY(F + 1.45);
      return { cut: true, hold: 2.2, cam: { pos: A(c1), pos2: A(c2), look: A(head(pIn, 1.42)) }, on: () => { ACT.hero.mode = 'idle'; ACT.partner.mode = 'sad'; } }; },
    okay: () => ({ cam: { pos: [5.2, F + 1.5, 20.6], look: A(head(pIn, 1.4)) }, on: () => { ACT.partner.mode = 'cry'; burst(head(pIn, 1.45), 0x8ad8ff, 10, 1.2, 0.18, 1.2); sfx('crack'); } }),
    run: () => ({ cut: true, cam: { pos: [0, F + 1.9, 24.5], look: [0, F + 1, 3], pos2: [0, F + 1.8, 22.5] }, on: () => { ACT.hero.mode = 'reach';
      walkPath(girl.root, [Vp(1.2, F, 18.8), Vp(0, F, 17.6), Vp(0, F, 0.6), Vp(0, F, -0.6), Vp(0, 0, -4.4), garden], 5.5, 'partner', { step: dropHearts, end: 'cry' }); } }),
    alone: () => { const f = Vp(Math.sin(P.face), 0, Math.cos(P.face)); return { cut: true, hold: 2.6, cam: { pos: A(desk.clone().addScaledVector(f, 2.8).setY(F + 1.4)), pos2: A(desk.clone().addScaledVector(f, 1.6).setY(F + 1.5)), look: A(head(desk, 1.35)) },
      on: () => { girl.root.position.copy(garden); ACT.partner.face = yawTo(garden, Vp(0, 0, 0)); ACT.partner.mode = 'cry'; TW.length = 0; ACT.hero.mode = 'sad'; } }; },
    regret: () => ({ cam: { pos: [4.6, F + 1.3, 20.2], look: A(head(desk, 1.3)) }, on: () => { ACT.hero.mode = 'sad'; } }),
    smRise: () => ({ cut: true, cam: { pos: [3.0, F + 0.7, 16.6], look: [8.7, F + 2.0, 18.6], pos2: [3.4, F + 0.8, 17.1] }, on: () => {
      shadow.root.visible = true; shadow.root.position.copy(smAt).setY(F - 2.6); ACT.shadow.face = yawTo(smAt, desk); shadow.root.rotation.y = ACT.shadow.face;
      tweenTo(shadow.root, smAt, 2.2); for (let k = 0; k < 4; k++) setTimeout(() => burst(smAt.clone().setY(F + 0.4 + k * 0.5), 0x9a4dff, 14, 3, 0.5, 0.9), k * 350); sfx('boss'); cam.shake = 0.25;
      P.face = yawTo(desk, smAt); ACT.hero.mode = 'look'; } }),
    sm1: () => ({ cut: true, cam: { pos: A(desk.clone().add(Vp(-0.9, 2.0, 2.0))), look: A(head(smAt, 1.9)), pos2: A(desk.clone().add(Vp(-0.6, 2.0, 1.6))) }, on: () => { ACT.hero.mode = 'idle'; ACT.shadow.mode = 'talk'; } }),
    sm2: () => ({ cut: true, cam: { pos: A(smAt.clone().add(Vp(-2.6, 1.9, 1.1))), pos2: A(smAt.clone().add(Vp(-1.8, 1.95, 0.8))), look: A(head(smAt, 2.05)) }, on: () => { ACT.shadow.mode = 'point'; } }),
    sm3: () => ({ cut: true, cam: { pos: [7.3, F + 1.9, 14.0], look: A(head(desk.clone().lerp(smAt, 0.5), 1.4)), pos2: [7.4, F + 1.8, 14.8] }, on: () => { ACT.shadow.mode = 'talk'; ACT.hero.mode = 'sad'; } }),
    outside: () => ({ cut: true, cam: { pos: [8.5, 2.4, -13.5], look: A(head(garden, 1.0)), pos2: [7.4, 2.1, -12.4] }, on: () => { shadow.root.visible = false; girl.root.position.copy(garden); ACT.partner.mode = 'cry'; ACT.partner.face = yawTo(garden, Vp(8, 0, -14)); hearten(garden.clone(), 8, 2.2); } }),
    wait: () => ({ cut: true, cam: { pos: [2.6, 1.7, -10.5], look: [0, 2.6, 0], pos2: [2.2, 1.6, -9.8] }, on: () => { P.pos.set(0, F, 0.8); walkPath(P.pos, [Vp(0, F, -0.6), Vp(0, 0, -4.4), porch], 6, 'hero', { end: 'reach', done: () => { P.face = yawTo(porch, garden); } }); ACT.partner.face = yawTo(garden, porch); } }),
    bow1: () => ({ cut: true, cam: { pos: [-5.8, 1.9, -8.8], look: [-0.9, 1.5, -4.6], pos2: [-5.2, 1.8, -8.2] }, on: () => { TW.length = 0; P.pos.copy(porch); P.face = yawTo(porch, Vp(-1.9, 0, -4.4));
      shadow.root.visible = true; shadow.root.scale.setScalar(1.15); shadow.root.position.set(-1.9, 0, -4.4); ACT.shadow.face = yawTo(shadow.root.position, porch); shadow.root.rotation.y = ACT.shadow.face; burst(Vp(-1.9, 1.5, -4.4), 0x9a4dff, 24, 5); sfx('boss'); ACT.shadow.mode = 'talk'; ACT.hero.mode = 'idle';
      prop.visible = true; prop.position.set(-1.6, 1.6, -4.9); burst(prop.position, 0xffe14a, 16, 2); } }),
    bow2: () => ({ cut: true, cam: { pos: [-3.4, 1.9, -8.4], look: [-1.0, 1.4, -4.6], pos2: [-3.0, 1.8, -7.8] }, on: () => { ACT.shadow.mode = 'reach'; ACT.hero.mode = 'reach'; tweenTo(prop, porch.clone().add(Vp(-0.3, 1.25, -0.3)), 1.1, { done: () => { prop.visible = false; sfx('pack'); } }); } }),
  };
  const shots = lines.map((l, i) => { const base = shotsAt([l], P.pos.clone(), i % 2 ? -1 : 1, 4.4, 1.4)[0]; const st = stage[l.beat] ? stage[l.beat]() : {}; return Object.assign(base, st, { who: l.who, text: l.text }); });
  CUT.play(shots, () => { TW.length = 0; actReset(); prop.visible = false; P.pos.copy(porch); P.face = yawTo(porch, garden); girl.root.position.copy(garden); girl.root.rotation.y = yawTo(garden, porch);
    shadow.root.visible = true; trainingPlaceShadow(true); done(); }, { resume: 'title' });
}
// end of training (story.json training.portalScene): they walk to the portal, LIL SYNN steps through, Shadow Man takes the
// yellow bow, the portal turns black, her heart breaks into broken hearts and Shadow Man gathers them. She is not seen again until level 369.
function playPortalScene(done) {
  const S = story(); const lines = (G.asGirl && S.girlMode && S.girlMode.portalScene) || (S.training && S.training.portalScene); if (!lines || !lines.length || !L.exit) { done(); return; }
  const ex = L.exit.pos.clone(); const stay = G.asGirl ? lil : girl; // the one left behind
  P.pos.copy(ex).add(new V3(-0.8, 0, 2.2)); P.face = Math.PI; stay.root.visible = true; stay.root.position.copy(ex).add(new V3(0.9, 0, 2.6)); stay.root.rotation.y = Math.PI;
  partnerToken(true);
  const smAt = ex.clone().add(new V3(-2.6, 0, 3.2)); shadow.root.visible = false; TR.beacon.visible = false;
  const shots = shotsAt(lines, ex.clone().add(new V3(0, 0, 2.4)), -1, 5.5, 1.5);
  shots[0].cam = { pos: vadd(ex, 4, 2.4, 9), look: vadd(ex, 0, 1.4, 0), pos2: vadd(ex, 3, 2.2, 7) };
  const iStep = lines.findIndex(l => /steps through/i.test(l.text)), iSm = lines.findIndex(l => l.who === 'SHADOW MAN');
  const iTake = lines.findIndex(l => /takes/i.test(l.text)), iBreak = lines.findIndex(l => /breaks/i.test(l.text));
  if (iStep >= 0) shots[iStep].on = () => { tweenTo(P.pos, ex.clone().add(new V3(0, 0, -0.4)), 0.9, { done: () => { G.lilHidden = true; burst(ex.clone().setY(2), 0xff7ab8, 20, 4); } }); };
  if (iSm >= 0) shots[iSm].on = () => { shadow.root.visible = true; shadow.root.position.copy(smAt); shadow.root.rotation.y = Math.atan2(stay.root.position.x - smAt.x, stay.root.position.z - smAt.z); burst(smAt.clone().setY(1.5), 0x5a1aa8, 24, 5); sfx('boss'); };
  if (iTake >= 0) shots[iTake].on = () => {
    partnerToken(false);
    const prop = tokenProp(); prop.position.copy(stay.root.position).setY(1.7); L.root.add(prop); tweenTo(prop, smAt.clone().add(new V3(0.4, 1.5, 0.4)), 0.7);
    const black = new THREE.MeshBasicMaterial({ color: 0x000000 }); L.exit.ring.material = black; L.exit.ring2.material = black;
    L.exit.g.children.forEach(c => { if (c.geometry && c.geometry.type === 'CircleGeometry') { c.material = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.92, side: THREE.DoubleSide }); } });
    burst(ex.clone().setY(2.1), 0x000000, 30, 5, 0.5, 1.2); cam.shake = 0.4; sfx('gate'); };
  if (iBreak >= 0) shots[iBreak].on = () => { const hs = hearten(stay.root.position.clone().setY(0), 24, 3.2); sfx('crack');
    setTimeout(() => { hs.forEach((h, k) => tweenTo(h, smAt.clone().add(new V3(0, 1.4, 0)), 0.6 + k * 0.03, { ease: 'in', done: () => { h.visible = false; } })); stay.root.visible = false; burst(stay.root.position.clone().setY(1.2), 0xff3fa0, 24, 4); }, 1300); };
  CUT.play(shots, () => { TW.length = 0; G.lilHidden = false; stay.root.visible = false; shadow.root.visible = false; done(); }, { resume: 'complete' });
}
// short scene at the first level of each world (once per save)
function maybeWorldScene() {
  const n = G.n; if (n < 1 || levelInWorld(n) !== 1) return; const w = worldOf(n);
  SAVEDATA.scenesSeen = SAVEDATA.scenesSeen || []; if (SAVEDATA.scenesSeen.includes(w)) return;
  const lines = story().worlds[w].scene; if (!lines || !lines.length) return;
  SAVEDATA.scenesSeen.push(w); SAVE.save(SAVEDATA);
  const shots = shotsAt(lines, P.pos.clone(), w % 2 ? -1 : 1, 6, 2.2);
  shots[0].cam = { pos: vadd(P.pos, 0, 7, -14), pos2: vadd(P.pos, 0, 4, -8), look: vadd(P.pos, 0, 1, -2) };
  CUT.play(shots, null, { resume: 'play' });
}
$('btnStorySkip').onclick = () => { G.after = null; show('storyCard', false); SAVEDATA.training = 'skipped'; SAVE.save(SAVEDATA); startLevel(1); };
$('codeTap').onclick = () => { if (canOpenCodes()) openCodes(); };
$('btnCodes').onclick = () => { if (canOpenCodes()) openCodes(); };
$('btnCodesP').onclick = () => { if (canOpenCodes()) openCodes(); };
$('btnCodeOk').onclick = () => submitCode();
$('btnCodeBack').onclick = () => closeCodes();
$('btnSelect').onclick = () => { if (needsTraining()) { toast('Finish training first. Press PLAY.'); return; } openSelect(); };
(() => { const b = document.createElement('button'); b.id = 'btnDaily'; b.textContent = 'DAILY CHALLENGE'; $('btnSelect').after(b);
  b.onclick = () => { if (needsTraining()) { toast('Finish training first. Press PLAY.'); return; } sfx('heart'); assetsReady.then(() => { const k = dayKey(); const n = dailyLevel(k); G.daily = k; loadLevel(n); showLevelCard(n); const best = (SAVEDATA.daily || {})[k]; $('lcWorld').textContent = 'DAILY CHALLENGE · ' + k; $('lcMission').textContent = best ? `Your best today: ${Math.floor(best / 60)}:${String(best % 60).padStart(2, '0')}` : 'Fastest time wins. Your best is saved.'; }); }; })();
$('btnGo').onclick = () => { hideCards(); $('hud').classList.remove('hidden'); if (isTouch) $('touch').classList.remove('hidden'); G.state = 'play'; cam.yaw = 0; if (AU.el && AU.el.paused) AU.el.play().catch(() => {}); maybeWorldScene(); };
$('btnPause').onclick = () => togglePause();
$('btnResume').onclick = () => togglePause(false);
$('btnMute').onclick = () => setMuted(!AU.muted);
$('btnMute2').onclick = () => setMuted(!AU.muted);
$('btnPrevTrack').onclick = () => skipTrack(-1);
$('btnNextTrack').onclick = () => skipTrack(1);
$('btnPrevT').onclick = e => { e.stopPropagation(); skipTrack(-1); };
$('btnNextT').onclick = e => { e.stopPropagation(); skipTrack(1); };
$('npPrev').onclick = e => { e.stopPropagation(); skipTrack(-1); };
$('npNext').onclick = e => { e.stopPropagation(); skipTrack(1); };
['npPrev', 'npNext', 'nowBar'].forEach(id => ['pointerdown', 'touchstart'].forEach(ev => $(id).addEventListener(ev, e => e.stopPropagation(), { passive: true })));
$('btnRestart').onclick = () => { hideCards(); startLevel(G.n); };
$('btnToSelect').onclick = () => openSelect();
$('btnMainMenu').onclick = () => goMainMenu();
(() => { const b = document.createElement('button'); b.id = 'btnJuke'; b.textContent = 'JUKEBOX'; $('btnMainMenu').before(b); b.onclick = () => openJukebox(); })();
// jukebox: one song unlocks per world cleared (its boss beaten)
function jukeList() { const list = ROTATION.length ? ROTATION : PLAYLIST; return Array.from({ length: 9 }, (_, w) => ({ w, t: list[w % list.length], open: !!(SAVEDATA.levels[(w + 1) * LEVELS_PER_WORLD] && SAVEDATA.levels[(w + 1) * LEVELS_PER_WORLD].done) })); }
function openJukebox() {
  let el = $('jukeCard'); if (!el) { el = document.createElement('div'); el.id = 'jukeCard'; el.className = 'rpgCard'; stage.appendChild(el);
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.close) { el.classList.remove('show'); return; } const it = jukeList()[+b.dataset.w]; if (it && it.open) { AU.manual = true; startTrack(it.t, true); showTrack(it.t); drawJuke(); } }); }
  drawJuke(); el.classList.add('show');
}
function drawJuke() { const el = $('jukeCard'); const items = jukeList();
  el.innerHTML = `<div class="in"><h2>🎶 JUKEBOX</h2><div>One song unlocks for every world you clear.</div>${items.map(it => `<div class="row"><span class="ic">${it.open ? '💿' : '🔒'}</span><span class="tx">World ${it.w + 1}: ${it.open ? it.t.name : '???'}<small>${it.open ? (AU.cur === it.t.src ? 'now playing' : 'unlocked') : 'beat the World ' + (it.w + 1) + ' boss'}</small></span>${it.open ? `<button data-w="${it.w}">PLAY</button>` : ''}</div>`).join('')}<div style="margin-top:10px;text-align:right"><button data-close="1">DONE</button></div></div>`; }
(() => { const b = document.createElement('button'); b.id = 'btnCardsP'; b.textContent = 'CARDS & GEAR'; $('btnMainMenu').before(b); b.onclick = () => RPG.openCards(); })();
// Pause → Main Menu: stop audio and gameplay, reset per-run state, rebuild the title backdrop. Reuses the one
// renderer, scene and loop (nothing is re-created, so no duplicate listeners or canvases).
function goMainMenu() {
  if (CUT.active) CUT.finish(true);
  resetTrackPick();
  hideCards(); G.after = null; G.cine = 0; W.t = 0; W.phase = 0;
  keys.clear(); inp.jump = 0; inp.dash = 0; inp.stick.set(0, 0); inp.padRun = false; inp.shiftT = 0; setRunToggle(false); stick.id = null; drag.id = null; $('stickKnob').style.transform = '';
  $('hud').classList.add('hidden'); $('touch').classList.add('hidden'); $('train').classList.add('hidden'); $('boss').classList.add('hidden');
  $('toast').classList.remove('on'); toastT = 0; $('catHint').textContent = '';
  if (AU.el) { AU.el.pause(); try { AU.el.currentTime = 0; } catch (e) {} } AU.cur = '';
  P.dashT = 0; P.hang = P.climb = null; P.knock = 0; cam.shake = 0;
  G.state = 'title'; loadLevel(1, { silent: true }); G.state = 'title';
  show('intro');
}
$('btnRetry').onclick = () => respawn();
$('btnNext').onclick = () => { if (G.daily) { G.daily = null; goMainMenu(); return; } if (G.n === 0) { startLevel(1); return; } if (G.n >= TOTAL_LEVELS) { openSelect(); return; } startLevel(G.n + 1); };
$('btnCpSelect').onclick = () => openSelect();
$('btnAgain').onclick = () => openSelect();
$('btnSelBack').onclick = () => { hideCards(); if (L && (G.state === 'paused')) { show('pause'); return; } show('intro'); G.state = 'title'; };
$('btnStory').onclick = () => { const f = G.after; G.after = null; show('storyCard', false); if (f) f(); };
function storyCard(kicker, title, who, line, btn, after) {
  $('btnStorySkip').classList.add('hidden'); $('scKicker').textContent = kicker; $('scTitle').textContent = title; $('scWho').textContent = who; $('scLine').textContent = line; $('btnStory').textContent = btn || 'CONTINUE';
  G.after = after; show('storyCard');
}
function togglePause(force) {
  if (G.state !== 'play' && G.state !== 'paused') return;
  const p = force !== undefined ? force : G.state === 'play';
  if ($('codes').classList.contains('show')) return; // finish with the codes card first (BACK returns to pause)
  G.state = p ? 'paused' : 'play'; show('pause', p); show('select', false);
  if (p) { const t = ROTATION.concat(PLAYLIST).find(x => x.src === AU.cur); $('nowPlaying').textContent = t ? '♪ ' + t.name : ''; }
  if (p && G.n === 0 && TR.list[TR.i] && TR.list[TR.i].key === 'pause') TR.paused = true;
  if (!p) { $('hud').classList.remove('hidden'); if (isTouch) $('touch').classList.remove('hidden'); }
  if (AU.el) { if (p) AU.el.pause(); else if (!AU.muted) AU.el.play().catch(() => {}); }
}

// ---------------- level select ----------------
let selWorld = 0;
function openSelect() {
  const prevState = G.state; hideCards(); show('select'); if (prevState !== 'paused') G.state = 'select';
  $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
  selWorld = worldOf(Math.min(SAVEDATA.unlocked, TOTAL_LEVELS)); drawSelect();
}
function drawSelect() {
  // world map: nine worlds on a winding road (3 x 3, snaking), each with its colours, progress and boss crown
  const tabs = $('worldTabs'); tabs.innerHTML = '';
  const cell = (w) => { const r = Math.floor(w / 3), c = r % 2 ? 2 - (w % 3) : w % 3; return [c, r]; };
  const pts = Array.from({ length: 9 }, (_, w) => { const [c, r] = cell(w); return `${16.7 + c * 33.3},${16.7 + r * 33.3}`; }).join(' ');
  tabs.insertAdjacentHTML('beforeend', `<svg class="road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" /></svg>`);
  for (let w = 0; w < 9; w++) {
    const th = THEMES[WORLD_THEMES[w]]; const first = w * LEVELS_PER_WORLD + 1; const locked = first > SAVEDATA.unlocked && !(SAVEDATA.cheats.bossMaster);
    let done = 0; for (let k = 1; k <= LEVELS_PER_WORLD; k++) if (SAVEDATA.levels[w * LEVELS_PER_WORLD + k] && SAVEDATA.levels[w * LEVELS_PER_WORLD + k].done) done++;
    const bossDone = !!(SAVEDATA.levels[(w + 1) * LEVELS_PER_WORLD] && SAVEDATA.levels[(w + 1) * LEVELS_PER_WORLD].done);
    const [c, r] = cell(w); const hex = (n) => '#' + n.toString(16).padStart(6, '0');
    const b = document.createElement('button'); b.className = 'node' + (w === selWorld ? ' on' : '') + (locked ? ' locked' : '') + (bossDone ? ' cleared' : '');
    b.style.gridColumn = c + 1; b.style.gridRow = r + 1; b.style.setProperty('--a', hex(th.palette[0])); b.style.setProperty('--b', hex(th.palette[1]));
    b.innerHTML = `<span class="wn">${locked ? '🔒' : bossDone ? '👑' : 'W' + (w + 1)}</span><span class="nm">${th.name}</span><span class="pg">${done}/${LEVELS_PER_WORLD}</span>`;
    b.title = `World ${w + 1}: ${th.name}`; b.setAttribute('aria-label', `World ${w + 1}, ${th.name}, ${done} of ${LEVELS_PER_WORLD} cleared${locked ? ', locked' : ''}`);
    b.onclick = () => { selWorld = w; sfx('orb'); drawSelect(); setTimeout(() => { const f = $('levelGrid').querySelector('button:not([disabled])'); if (f && !isTouch) f.focus(); }, 20); }; tabs.appendChild(b);
  }
  $('worldName').textContent = `WORLD ${selWorld + 1} · ${THEMES[WORLD_THEMES[selWorld]].name.toUpperCase()}`;
  const grid = $('levelGrid'); grid.innerHTML = '';
  for (let k = 1; k <= LEVELS_PER_WORLD; k++) {
    const n = selWorld * LEVELS_PER_WORLD + k; const b = document.createElement('button'); const rec = SAVEDATA.levels[n];
    b.innerHTML = `${n}${rec ? `<span class="m">${rec.stars ? '★'.repeat(rec.stars) : (rec.hearts >= rec.total ? '♥' : '') + (rec.cat ? '🐾' : '')}</span>` : ''}`;
    if (isBossLevel(n)) b.classList.add('boss'); if (rec && rec.done) b.classList.add('done');
    b.disabled = n > SAVEDATA.unlocked && !(SAVEDATA.cheats.bossMaster && isBossLevel(n)); b.title = rec ? `${rec.hearts}/${rec.total} hearts${rec.cat ? ' · cat mission ✓' : ''}` : '';
    b.onclick = () => { hideCards(); startLevel(n); }; grid.appendChild(b);
  }
  const S = story(); $('tokens').textContent = `🐾 Cat tokens: ${SAVEDATA.tokens} · max hearts: ${SAVE.maxHearts(SAVEDATA)}`;
  $('rewardList').innerHTML = (S.rewards || []).map(r => `${SAVEDATA.rewards.includes(r.id) ? '✓' : '○'} ${r.tokens} 🐾 → ${r.label}`).join('<br>'); drawCosmetics();
}

// ---------------- particles ----------------
const parts = []; const pMatCache = {};
function burst(pos, color, n = 14, spd = 4, size = 0.35, life = 0.8) {
  if (Q.low) n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const c = color === 'rainbow' ? [0xff2fa8, 0x29e0ff, 0xffd23a, 0x9a4dff][i % 4] : color === 'purplerain' ? [0xff2fa8, 0x9a4dff, 0xff7ad9][i % 3] : color;
    const m = pMatCache[c] || (pMatCache[c] = new THREE.SpriteMaterial({ map: glowTexture(), color: c, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    const s = new THREE.Sprite(m.clone()); s.position.copy(pos); s.scale.setScalar(size); scene.add(s);
    const v = new V3(Math.random() - 0.5, Math.random() * 0.8 + 0.2, Math.random() - 0.5).normalize().multiplyScalar(spd * (0.4 + Math.random() * 0.8));
    parts.push({ s, v, life, max: life, size });
  }
}
function updateParts(dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; p.life -= dt;
    if (p.life <= 0) { scene.remove(p.s); p.s.material.dispose(); parts.splice(i, 1); continue; }
    p.v.y -= 4 * dt; p.s.position.addScaledVector(p.v, dt); const k = p.life / p.max; p.s.material.opacity = k; p.s.scale.setScalar(p.size * (0.5 + k));
  }
}

// ---------------- physics ----------------
const GRAV = -26, RUN = 7.2, JUMP = 9.6, DJUMP = 8.6, DASH = 19, HAND = 2.0;
// J2 (2026-12-02): a real walk is the default; RUN (7.2 m/s, the old single speed) is held / toggled (J3).
// Ground acceleration eases in (ACC) and out a little faster (DEC); air control stays loose. Sticks keep their magnitude.
const WALK = 3.8, ACC = 7.5, DEC = 10, AIR = 4;
const MOVE = { run: false, speed: 0 };
function wantsRun() { return !!(inp.shiftT || keys.has('ShiftLeft') || keys.has('ShiftRight') || inp.runToggle || inp.padRun || (P.goto && P.goto.run)); }
function overlaps(c, pos) {
  return !c.disabled && pos.x - P.r < c.max.x && pos.x + P.r > c.min.x && pos.z - P.r < c.max.z && pos.z + P.r > c.min.z && pos.y < c.max.y - 0.001 && pos.y + P.h > c.min.y;
}
function moveDir() {
  let ix = 0, iz = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) iz += 1; if (keys.has('KeyS') || keys.has('ArrowDown')) iz -= 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) ix -= 1; if (keys.has('KeyD') || keys.has('ArrowRight')) ix += 1;
  ix += inp.stick.x; iz += inp.stick.y;
  if (P.goto && (ix || iz)) { P.goto = null; goMarker.visible = false; }
  if (P.goto && !P.hang && !P.climb) {
    if (P.goto.mob) { if (P.goto.mob.dead) { P.goto = null; return new V3(); } P.goto.p.copy(P.goto.mob.g.position); }
    const to = P.goto.p.clone().sub(P.pos).setY(0); const l = to.length(); P.goto.t = (P.goto.t || 0) + 1 / 60;
    const reach = P.goto.mob ? P.goto.mob.cfg.reach + 0.9 : 0.3;
    if (l < reach || P.goto.t > 14) { if (P.goto.mob) RPG.useCard('strike'); P.goto = null; goMarker.visible = false; return new V3(); }
    return to.normalize();
  }
  const fwd = new V3(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw)), right = new V3(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
  const d = fwd.multiplyScalar(iz).add(right.multiplyScalar(ix)); if (d.length() > 1) d.normalize(); return d;
}
function tryLedge(c, d, nx, nz) {
  if (P.onGround || P.climb || c.mover || c.gate) return false;
  const top = c.max.y, diff = top - P.pos.y; if (diff < 0.45 || diff > 1.95) return false;
  if (d.x * nx + d.z * nz < 0.4) return false;
  const to = new V3(THREE.MathUtils.clamp(P.pos.x + nx * 0.6, c.min.x + P.r, c.max.x - P.r), top, THREE.MathUtils.clamp(P.pos.z + nz * 0.6, c.min.z + P.r, c.max.z - P.r));
  if (L.colliders.some(o => o !== c && overlaps(o, to))) return false;
  P.climb = { from: P.pos.clone(), to, t: 0 }; P.vel.set(0, 0, 0); return true;
}
function physics(dt, d) {
  if (P.ground && P.ground.mover) P.pos.add(P.ground.mover.delta);
  const steps = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / steps; const wasGround = P.onGround;
  const solidGround = L.theme.ground !== 'void';
  P.onGround = false; P.ground = null;
  for (let s = 0; s < steps; s++) {
    if (P.dashT <= 0) P.vel.y += GRAV * h; P.vel.y = Math.max(P.vel.y, -30);
    P.pos.x += P.vel.x * h;
    for (const c of L.colliders) if (overlaps(c, P.pos)) {
      if (c.max.y - P.pos.y < 0.32 && (wasGround || P.onGround)) { P.pos.y = c.max.y; continue; }
      const n = P.vel.x > 0 ? 1 : -1; if (tryLedge(c, d, n, 0)) return;
      P.pos.x = n > 0 ? c.min.x - P.r - 1e-3 : c.max.x + P.r + 1e-3; P.vel.x = 0;
    }
    P.pos.z += P.vel.z * h;
    for (const c of L.colliders) if (overlaps(c, P.pos)) {
      if (c.max.y - P.pos.y < 0.32 && (wasGround || P.onGround)) { P.pos.y = c.max.y; continue; }
      const n = P.vel.z > 0 ? 1 : -1; if (tryLedge(c, d, 0, n)) return;
      P.pos.z = n > 0 ? c.min.z - P.r - 1e-3 : c.max.z + P.r + 1e-3; P.vel.z = 0;
    }
    P.pos.y += P.vel.y * h;
    for (const c of L.colliders) if (overlaps(c, P.pos)) {
      if (P.vel.y <= 0 || P.pos.y > c.max.y - 0.45) { P.pos.y = c.max.y; P.vel.y = Math.min(0, P.vel.y); P.onGround = true; P.ground = c; }
      else { P.pos.y = c.min.y - P.h - 1e-3; P.vel.y = Math.min(0, P.vel.y); }
    }
    for (const r of L.ramps) {
      if (P.pos.x < r.minX || P.pos.x > r.maxX) continue; const k = (P.pos.z - r.z0) / (r.z1 - r.z0); if (k < 0 || k > 1) continue;
      const sy = r.y0 + (r.y1 - r.y0) * k;
      if (P.pos.y <= sy + 0.06 && P.pos.y > sy - 0.7 && P.vel.y <= 0.5) { P.pos.y = sy; P.vel.y = 0; P.onGround = true; P.ground = { ramp: r }; P.vel.z -= 14 * h; }
    }
    if (solidGround && P.pos.y <= 0) { P.pos.y = 0; P.vel.y = 0; P.onGround = true; }
  }
}
function nearestOnSeg(a, b, p) { const ab = b.clone().sub(a); const t = THREE.MathUtils.clamp(p.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1); return { t, pt: a.clone().addScaledVector(ab, t) }; }

function hurt(from, amt = 1) {
  if (P.inv > 0 || G.state !== 'play') return;
  if (SAVEDATA.cheats.godMode) return;
  if (RPG.shielded()) { P.inv = 0.5; RPG.dmgNum(P.pos.clone().setY(P.pos.y + 2), 'SHIELD', '#ffd23a'); return; }
  P.hp = Math.max(SAVEDATA.cheats.infiniteHearts ? 1 : 0, P.hp - amt); P.inv = 1.3; drawHealth(); sfx(P.hp % 2 ? 'crack' : 'hurt'); cam.shake = 0.4;
  const away = P.pos.clone().sub(from).setY(0); if (away.lengthSq() < 1e-4) away.set(0, 0, 1); away.normalize();
  P.vel.set(away.x * 9, 6.5, away.z * 9); P.knock = 0.3; P.hang = null; P.climb = null; P.dashT = 0;
  burst(P.pos.clone().setY(P.pos.y + 1), 0xff2fa8, 10, 3);
  if (P.hp <= 0) { G.state = 'dead'; setTimeout(() => show('dead'), 700); }
}
function heal(amt) { const before = P.hp; P.hp = Math.min(P.maxHp, P.hp + amt); if (P.hp > before) drawHealth(); return P.hp > before; }
function respawnPoint() { return G.cpIndex >= 0 ? L.checkpoints[G.cpIndex].pos : L.start; }
function respawn() {
  show('dead', false); P.pos.copy(respawnPoint()); P.vel.set(0, 0, 0); P.hp = P.maxHp; P.inv = 2; drawHealth(true); buildHealthHUD();
  P.hang = P.climb = null; if (boss && boss.active) boss.resetAfterDeath(); G.state = 'play';
}
function fellOff() { // void worlds: lose a heart-half and return to safe ground
  const s = P.lastSafe.clone(); P.inv = 0; hurt(P.pos.clone().add(new V3(0, 0, 1)), 1); if (P.hp > 0) { P.pos.copy(s).add(new V3(0, 0.1, 0)); P.vel.set(0, 0, 0); P.knock = 0; toast('Careful of the drop!', 1.2); }
}

// ---------------- player update ----------------
function updatePlayer(dt) {
  P.inv = Math.max(0, P.inv - dt); P.dashCd -= dt; P.regrab -= dt; P.knock -= dt; inp.jump -= dt; inp.dash -= dt;
  const d = moveDir(); let mode = 'run';
  if (P.climb) {
    P.climb.t += dt / 0.32; const k = Math.min(P.climb.t, 1); const ky = Math.min(1, k * 1.6), kx = Math.max(0, (k - 0.35) / 0.65);
    P.pos.set(THREE.MathUtils.lerp(P.climb.from.x, P.climb.to.x, kx), THREE.MathUtils.lerp(P.climb.from.y, P.climb.to.y, ky), THREE.MathUtils.lerp(P.climb.from.z, P.climb.to.z, kx));
    if (k >= 1) { P.climb = null; P.onGround = true; P.jumps = 0; P.airDash = true; }
    animateLil(dt, 'climb', 0); return;
  }
  if (P.hang) {
    const { bar } = P.hang; const ab = bar.b.clone().sub(bar.a); const len = ab.length(); ab.normalize();
    P.hang.t = THREE.MathUtils.clamp(P.hang.t + d.dot(ab) * 3.4 * dt / len, -0.02, 1.02);
    const pt = bar.a.clone().addScaledVector(ab, P.hang.t * len); P.pos.set(pt.x, pt.y - HAND, pt.z); P.vel.set(0, 0, 0);
    if (d.lengthSq() > 0.01) P.face = Math.atan2(d.x, d.z);
    const off = P.hang.t < 0 || P.hang.t > 1;
    if (inp.jump > 0 || off || inp.dash > 0) {
      const jumped = inp.jump > 0; inp.jump = 0; const ht = P.hang.t; P.hang = null; P.regrab = 0.4; P.jumps = 1;
      if (jumped) { P.vel.set(d.x * RUN, JUMP * 0.85, d.z * RUN); sfx('jump'); }
      if (off && !jumped) { const sg = ht > 1 ? 3 : -3; P.vel.set(ab.x * sg, 2, ab.z * sg); }
    }
    animateLil(dt, 'hang', d.length() * 5); return;
  }
  MOVE.run = wantsRun();
  const ctrl = P.knock > 0 ? 0 : (P.onGround ? (d.lengthSq() > 0.01 ? ACC : DEC) : AIR);
  if (P.butt && P.butt.t > 0) { P.butt.t -= dt; const el = P.butt.dur - P.butt.t; // J4: wind-up (lean back), short lunge, recover
    if (el > 0.13 && el < 0.25) { P.vel.x = P.butt.dir.x * 5.5; P.vel.z = P.butt.dir.z * 5.5; } else { P.vel.x *= Math.exp(-14 * dt); P.vel.z *= Math.exp(-14 * dt); } mode = P.butt.girl ? 'shove' : 'headbutt'; }
  else if (P.dashT > 0) {
    P.dashT -= dt; P.vel.x = P.dashDir.x * DASH; P.vel.z = P.dashDir.z * DASH; P.vel.y = 0; mode = 'dash';
    if (Math.random() < 0.7) burst(P.pos.clone().setY(P.pos.y + 0.9), trailNow(), 1, 0.5, 0.5, 0.35);
  } else { const k = 1 - Math.exp(-ctrl * dt), rs = (MOVE.run ? RUN : WALK) * RPG.speedMul(); P.vel.x += (d.x * rs - P.vel.x) * k; P.vel.z += (d.z * rs - P.vel.z) * k; }
  if (P.onGround) { P.coyote = 0.1; P.jumps = 0; P.airDash = true; } else P.coyote -= dt;
  if (inp.jump > 0 && P.knock <= 0) {
    if (P.coyote > 0) { P.vel.y = JUMP; P.jumps = 1; P.coyote = 0; inp.jump = 0; sfx('jump'); P.dashT = 0; }
    else if (P.jumps < 2) { P.vel.y = DJUMP; P.jumps = 2; inp.jump = 0; sfx('djump'); burst(P.pos.clone(), 0x29e0ff, 8, 2.5, 0.3, 0.4); P.dashT = 0; }
  }
  if (inp.dash > 0 && P.dashCd <= 0 && (P.onGround || P.airDash)) {
    inp.dash = 0; P.dashT = 0.2; P.dashCd = 0.55; if (!P.onGround) P.airDash = false;
    P.dashDir.copy(d.lengthSq() > 0.01 ? d.clone().normalize() : new V3(Math.sin(P.face), 0, Math.cos(P.face))); sfx('dash'); cam.shake = Math.max(cam.shake, 0.08);
  }
  physics(dt, d);
  if (P.climb) { animateLil(dt, 'climb', 0); return; }
  if (!P.onGround && P.regrab <= 0) {
    const hand = P.pos.clone(); hand.y += HAND;
    for (const bar of L.bars) { const { t, pt } = nearestOnSeg(bar.a, bar.b, hand); if (Math.hypot(pt.x - hand.x, pt.z - hand.z) < 0.75 && Math.abs(pt.y - hand.y) < 0.55 && t > 0.01 && t < 0.99) { P.hang = { bar, t }; P.dashT = 0; sfx('stomp'); break; } }
  }
  // hazards (shadow pools) & falling
  if (P.onGround && !P.ground) {
    const inPool = L.hazards.some(z => P.pos.x > z.minX && P.pos.x < z.maxX && P.pos.z > z.minZ && P.pos.z < z.maxZ);
    if (inPool) { const s = P.lastSafe.clone(); P.inv = 0; hurt(P.pos.clone().add(new V3(0, 0, 1))); P.pos.copy(s); P.vel.set(0, 0, 0); P.knock = 0; if (P.hp > 0) toast(L.hazardMsg || 'The shadow pool bites! Walk around it, or take the bridge.', 1.6); }
    else P.lastSafe.copy(P.pos);
  } else if (P.onGround && !(P.ground.mover || P.ground.ramp)) P.lastSafe.copy(P.pos);
  if (P.pos.y < L.killY) fellOff();
  if (boss && boss.active && !boss.dead) { const A = L.arena; const off = P.pos.clone().sub(A.center).setY(0); const l = off.length(); if (l > A.radius) { off.multiplyScalar(A.radius / l); P.pos.x = A.center.x + off.x; P.pos.z = A.center.z + off.z; } }
  sanePlayer();
  const hs = Math.hypot(P.vel.x, P.vel.z);
  MOVE.speed = hs;
  if (hs > 0.3 && P.dashT <= 0 && !(P.butt && P.butt.t > 0)) P.face = Math.atan2(P.vel.x, P.vel.z);
  if (P.dashT > 0) P.face = Math.atan2(P.dashDir.x, P.dashDir.z);
  if (!P.onGround && mode !== 'dash' && mode !== 'headbutt' && mode !== 'shove') mode = 'air'; if (P.knock > 0) mode = 'hurt';
  animateLil(dt, mode, P.onGround ? hs : 0);
}
// red-screen guard (2026-12-02): never let NaN / Infinity into the player's velocity, position or facing (it would reach the
// hero's matrices, then the half-float frame, and the bloom spreads it over the whole screen). Bad values reset to the last safe spot.
const fin = (v) => Number.isFinite(v);
function sanePlayer() {
  const VMAX = 60;
  for (const k of ['x', 'y', 'z']) { if (!fin(P.vel[k])) P.vel[k] = 0; else if (Math.abs(P.vel[k]) > VMAX) P.vel[k] = Math.sign(P.vel[k]) * VMAX; }
  if (!fin(P.pos.x) || !fin(P.pos.y) || !fin(P.pos.z)) { if (P.lastSafe && fin(P.lastSafe.x + P.lastSafe.y + P.lastSafe.z)) P.pos.copy(P.lastSafe); else P.pos.set(0, 1, 0); P.vel.set(0, 0, 0); }
  if (!fin(P.face)) P.face = fin(lil.root.rotation.y) ? lil.root.rotation.y : 0;
  if (P.butt && (!P.butt.dir || !fin(P.butt.dir.x + P.butt.dir.z))) P.butt = null;
}
function animateLil(dt, mode, speed) {
  if (!fin(speed)) speed = 0; if (!fin(P.face)) P.face = 0; if (!fin(lil.root.rotation.y)) lil.root.rotation.y = 0;
  if (P.castT > 0) { P.castT -= dt; if (mode === 'run' && speed < 0.5) mode = 'cast'; else if (mode === 'run') mode = 'cast'; }
  lil.root.position.copy(P.pos);
  const cur = lil.root.rotation.y; let diff = P.face - cur; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  const turn = diff * (1 - Math.exp(-(G.state === 'play' ? 10 : 14) * dt)), maxT = (G.state === 'play' && P.dashT <= 0 && !(P.butt && P.butt.t > 0) ? 11 : 40) * dt; // J2: eased turn, capped rate (no instant snaps)
  lil.root.rotation.y = cur + THREE.MathUtils.clamp(turn, -maxT, maxT);
  lil.animate(G.time, dt, { mode, speed, cast: Math.min(1, (P.castT || 0) * 4), butt: P.butt && P.butt.t > 0 ? 1 - P.butt.t / P.butt.dur : 0 });
  lil.root.visible = G.lilHidden ? false : P.inv > 0 && G.state === 'play' ? Math.floor(G.time * 16) % 2 === 0 : true;
}

// ---------------- world interactions ----------------
let pingT = 1.5, pingAlt = 0; const pings = [];
function updateWorld(dt) {
  const center = P.pos.clone(); center.y += 0.9; const t = G.time;
  for (const h of L.hearts) {
    if (h.taken) continue; h.obj.rotation.y += dt * 2; h.obj.position.y = h.base + Math.sin(t * 2.5 + h.base) * 0.15;
    if (h.obj.position.distanceTo(center) < 1.15) collectHeart(h);
  }
  for (const p of L.packs) {
    if (p.taken) continue; p.obj.rotation.y += dt * 1.5; p.obj.position.y = p.base + Math.sin(t * 3) * 0.12;
    if (p.obj.position.distanceTo(center) < 1.15) { if (P.hp >= P.maxHp) continue; p.taken = true; p.obj.visible = false; heal(2); sfx('pack'); burst(p.obj.position, 0x2aff8a, 18, 4); toast('Heart mended +1', 1.2); }
  }
  for (const it of L.catItems) {
    if (it.taken) continue; it.obj.rotation.y += dt * 1.2; it.obj.position.y = it.base + 0.1 + Math.sin(t * 2 + it.base) * 0.08;
    const p = it.obj.position.clone(); p.y += 0.3;
    if (p.distanceTo(center) < 1.2) {
      it.taken = true; it.obj.visible = false; L.mission.got++; sfx('meow'); burst(p, 0x9bff3a, 14, 3); updateMissionHUD();
      toast(L.mission.got >= L.mission.n ? 'Cat mission complete! 🐾' : `The cat is pleased (${L.mission.got}/${L.mission.n})`, 1.8);
    }
  }
  for (const k of L.keys) {
    if (k.taken) continue; k.obj.rotation.y += dt * 2; k.obj.position.y = k.base + Math.sin(t * 3) * 0.1;
    if (k.obj.position.distanceTo(center) < 1.2) { k.taken = true; k.obj.visible = false; L.keysHeld++; sfx('heart'); toast('Key found. Find the gold gate.', 1.6); $('keys').textContent = `🔑 × ${L.keysHeld}`; }
  }
  for (const s of L.switches) {
    if (s.on || s.lever || s.statue) continue; // levers and statues are worked with E (L.acts)
    if (P.onGround && Math.hypot(P.pos.x - s.pos.x, P.pos.z - s.pos.z) < 0.9 && Math.abs(P.pos.y - s.pos.y) < 0.4) {
      s.on = true; s.pad.material = s.pad.material.clone(); s.pad.material.color.set(0x2aff8a); s.pad.material.emissive.set(0x2aff8a); s.pad.position.y -= 0.06; sfx('gate');
      const left = L.switches.filter(o => o.gateId === s.gateId && !o.on).length; toast(left ? `Switch on. ${left} to go.` : 'All switches on. The gate opens!', 1.5);
    }
  }
  for (const g of L.gates) {
    if (g.open) continue;
    let open = false;
    if (g.kind === 'switch') open = L.switches.filter(s => s.gateId === g.id).every(s => s.on);
    else if (g.kind === 'arena') open = L.wisps.filter(w => w.arena === g.id).every(w => !w.alive);
    else if (g.kind === 'camp') open = RPG.campCleared(g.campId);
    else if (g.kind === 'key') open = L.keysHeld > 0 && Math.abs(P.pos.z - g.z) < 3.5;
    if (open) { g.open = true; g.col.disabled = true; if (g.kind === 'key') { L.keysHeld--; $('keys').textContent = L.keysHeld ? `🔑 × ${L.keysHeld}` : ''; } if (g.label) g.label.visible = false; sfx('gate'); toast('Gate open!', 1.0); }
    else if (g.kind === 'key' && Math.abs(P.pos.z - g.z) < 3 && !g.told) { g.told = true; toast('Locked. There is a key somewhere up high.', 1.8); }
  }
  for (let i = 0; i < L.checkpoints.length; i++) {
    const c = L.checkpoints[i]; if (c.active || P.pos.z > c.z) continue;
    c.active = true; if (i > G.cpIndex) G.cpIndex = i;
    if (c.lamp) { c.lamp.material = c.lamp.material.clone(); c.lamp.material.emissive.set(0x2aff8a); c.lamp.material.emissiveIntensity = 3; sfx('pack'); toast('Checkpoint', 1); }
  }
  for (const w of L.wisps) {
    if (!w.alive) { if (w.dying > 0) { w.dying -= dt; w.obj.scale.setScalar(Math.max(0.01, w.dying * 2)); if (w.dying <= 0) w.obj.visible = false; } continue; }
    const a = t * w.speed + w.phase;
    w.obj.position.set(w.home.x + Math.cos(a) * w.r, w.home.y + Math.sin(t * 3 + w.phase) * 0.25, w.home.z + Math.sin(a) * w.r);
    w.core.rotation.x += dt * 2; w.core.rotation.y += dt * 3; w.spark.visible = Math.random() > 0.15;
    const dist = w.obj.position.distanceTo(center);
    const catDash = (SAVEDATA.rewards.includes('catDash') || SAVEDATA.cheats.lilSynn) && P.dashT > 0 && dist < 2.4;
    if ((dist < 0.95 || catDash) && G.state === 'play') {
      if (P.dashT > 0 || (P.vel.y < -0.5 && P.pos.y > w.obj.position.y - 0.35)) {
        w.alive = false; w.dying = 0.4; burst(w.obj.position, 0x9a4dff, 18, 5); sfx('stomp'); if (P.dashT <= 0) { P.vel.y = 10; P.jumps = 1; }
      } else hurt(w.obj.position, L.d > 0.7 ? 2 : 1);
    }
  }
  if (L.exit && G.state === 'play' && (G.n !== 0 || trainingReady()) && Math.hypot(P.pos.x - L.exit.pos.x, P.pos.z - L.exit.pos.z) < 1.8 && P.pos.y - L.exit.pos.y < 3) levelComplete();
  updateCat(dt);
}
// one broken heart collected (by LIL SYNN / the Girl, or by the cat helper): same credit, sound and counter either way
function collectHeart(h) {
  if (h.taken) return; h.taken = true; h.obj.visible = false; P.hearts++; SAVEDATA.bank++; RPG.drawInfo(); $('heartCount').textContent = P.hearts; sfx('heart'); burst(h.obj.position, popNow(), 16, 4);
  if (P.hearts % 5 === 0 && heal(1)) toast(`${P.hearts} hearts gathered: a crack mends`, 1.8);
  else if (P.hearts === L.hearts.length) toast('Every broken heart found! 💖', 2.2);
}
// cat helper (Jarred, 2026-12-02): after training, the cat picks up loose broken hearts close to LIL SYNN. Fair, not a vacuum:
// only hearts within 3.5 m of the player (|dy| < 2, nothing solid in between), one at a time with a 0.4 s gap, never strays past 6 m.
const CATPICK = { h: null, gap: 0, R: 3.5, LEASH: 6, DY: 2 };
const catHelperOn = () => G.state === 'play' && G.n !== 0 && L && !CUT.active;
function catSees(p) { // a clear line from LIL SYNN's chest to the heart (walls / closed gates block it)
  const o = P.pos.clone(); o.y += 0.9; const d = p.clone().sub(o); const len = d.length(); if (len < 0.3) return true; d.divideScalar(len);
  return sphereCast(L.colliders, o, d, len, 0.05) >= len - 0.25;
}
function catPickTarget(dt) {
  CATPICK.gap -= dt; if (!catHelperOn()) { CATPICK.h = null; return null; }
  const inReach = (h) => !h.taken && Math.hypot(h.obj.position.x - P.pos.x, h.obj.position.z - P.pos.z) <= CATPICK.R && Math.abs(h.obj.position.y - (P.pos.y + 0.9)) < CATPICK.DY;
  const h0 = CATPICK.h;
  if (h0 && (h0.taken || Math.hypot(h0.obj.position.x - P.pos.x, h0.obj.position.z - P.pos.z) > CATPICK.LEASH || cat.root.position.distanceTo(P.pos) > CATPICK.LEASH)) CATPICK.h = null;
  if (!CATPICK.h && CATPICK.gap <= 0) { let best = null, bd = Infinity; for (const h of L.hearts) { if (!inReach(h)) continue; const dd = h.obj.position.distanceTo(cat.root.position); if (dd < bd && catSees(h.obj.position)) { bd = dd; best = h; } } CATPICK.h = best; }
  return CATPICK.h;
}
function updateGirlFollow(dt) { // training only: she walks beside LIL SYNN, opposite side from the cat
  const back = new V3(Math.sin(P.face), 0, Math.cos(P.face)).multiplyScalar(-1.9), side = new V3(Math.cos(P.face), 0, -Math.sin(P.face)).multiplyScalar(-1.1);
  const goal = P.pos.clone().add(back).add(side); goal.y = P.groundY;
  const gp = girl.root.position; const to = goal.clone().sub(gp).setY(0); const dist = to.length();
  if (dist > 16) gp.copy(goal); else if (dist > 0.45) gp.addScaledVector(to.normalize(), Math.min(THREE.MathUtils.clamp(dist * 2.6, 0, 9) * dt, dist));
  gp.y += (goal.y - gp.y) * Math.min(1, dt * 6);
  const yaw = dist > 0.5 ? Math.atan2(to.x, to.z) : P.face; let df = yaw - girl.root.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); girl.root.rotation.y += df * Math.min(1, dt * 6);
  girl.animate(G.time, dt, { mode: dist > 0.5 ? 'run' : 'idle', speed: dist > 0.5 ? Math.min(dist * 2.6, 9) : 0 });
}
function updateCat(dt) {
  const back = new V3(Math.sin(P.face), 0, Math.cos(P.face)).multiplyScalar(-1.5), side = new V3(Math.cos(P.face), 0, -Math.sin(P.face)).multiplyScalar(0.9);
  const goal = P.pos.clone().add(back).add(side); if (P.onGround && !P.hang) P.groundY = P.pos.y; goal.y = P.groundY;
  const fetch = G.state === 'play' && RPG.nearestDrop(P.pos, 9); if (fetch) { goal.copy(fetch.obj.position); goal.y = P.groundY; } // the cat fetches dropped hearts
  const pick = !fetch && catPickTarget(dt); if (pick) { goal.copy(pick.obj.position); goal.y = P.groundY; } // cat helper: loose hearts near LIL SYNN
  const cp = cat.root.position;
  if (pick && Math.hypot(pick.obj.position.x - cp.x, pick.obj.position.z - cp.z) < 0.7) { collectHeart(pick); CATPICK.h = null; CATPICK.gap = 0.4; } const to = goal.clone().sub(cp); const dist = to.length();
  if (dist > 18) cp.copy(goal); else { const spd = THREE.MathUtils.clamp(dist * 3, 0, 10); if (dist > 0.4) cp.addScaledVector(to.normalize(), Math.min(spd * dt, dist)); }
  cp.y += (goal.y - cp.y) * Math.min(1, dt * 6);
  const nearest = (list) => { let n = null, nd = Infinity; for (const h of list) if (!h.taken) { const dd = h.obj.position.distanceTo(cp); if (dd < nd) { nd = dd; n = h; } } return n; };
  const nh = nearest(L.hearts), ni = nearest(L.catItems);
  const target = ((SAVEDATA.cheats.lostKittens || pingAlt % 2) && ni) ? ni : (nh || ni);
  const moving = dist > 0.5;
  const tgtYaw = moving ? Math.atan2(to.x, to.z) : (target ? Math.atan2(target.obj.position.x - cp.x, target.obj.position.z - cp.z) : P.face);
  let df = tgtYaw - cat.root.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); cat.root.rotation.y += df * Math.min(1, dt * 6);
  let look = 0; if (target && moving) { const hy = Math.atan2(target.obj.position.x - cp.x, target.obj.position.z - cp.z) - cat.root.rotation.y; look = THREE.MathUtils.clamp(Math.atan2(Math.sin(hy), Math.cos(hy)), -0.8, 0.8); }
  cat.animate(G.time, dt, { speed: moving ? Math.min(dist * 3, 10) : 0, look });
  pingT -= dt;
  if (target && pingT <= 0 && !(boss && boss.active)) {
    pingT = 3.2; pingAlt++;
    const isItem = L.catItems.includes(target);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: isItem ? 0x9bff3a : 0x29e0ff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.copy(cp).add(new V3(0, 0.8, 0)); s.scale.setScalar(0.6); scene.add(s); pings.push({ s, from: s.position.clone(), to: target.obj.position.clone(), t: 0 });
    const dir = target.obj.position.clone().sub(P.pos); const ang = Math.atan2(dir.x, dir.z) - Math.atan2(-Math.sin(cam.yaw), -Math.cos(cam.yaw));
    const arrows = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗']; const idx = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
    $('catHint').textContent = `🐈‍⬛ ${isItem ? 'the cat smells something hidden' : 'the cat senses a heart'} ${arrows[idx]} ${Math.round(dir.length())}m`;
  }
  if (!target || (boss && boss.active)) $('catHint').textContent = '';
  const foe = G.state === 'play' && RPG.nearestFoe(P.pos, 11);
  if (foe && foe.state !== 'chase' && !foe.warned) { foe.warned = true; const dir = foe.g.position.clone().sub(P.pos); const ang = Math.atan2(dir.x, dir.z) - Math.atan2(-Math.sin(cam.yaw), -Math.cos(cam.yaw)); const arrows = ['↑', '↖', '←', '↙', '↓', '↘', '→', '↗']; const idx = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8;
    $('catHint').textContent = `🐈‍⬛ the cat hisses: a ${foe.type === 'bat' ? 'wisp-bat' : foe.type === 'brute' ? 'brute' : 'shadow blob'} ${arrows[idx]} ${Math.round(dir.length())}m`; pingT = Math.max(pingT, 2.5); sfx('meow'); }
  for (let i = pings.length - 1; i >= 0; i--) {
    const p = pings[i]; p.t += dt / 1.1; const k = Math.min(p.t, 1); const travel = Math.min(1, 5 / Math.max(p.from.distanceTo(p.to), 0.1));
    p.s.position.lerpVectors(p.from, p.to, k * travel); p.s.position.y += Math.sin(k * Math.PI) * 0.6; p.s.material.opacity = 1 - k; p.s.scale.setScalar(0.6 + k * 0.6);
    if (p.t >= 1) { scene.remove(p.s); p.s.material.dispose(); pings.splice(i, 1); }
  }
}

// ---------------- boss hooks ----------------
const bossCtx = {
  get P() { return P; }, TEX,
  toast, sfx, burst, hurt: (from, amt) => hurt(from, amt), shake: (s) => { cam.shake = Math.max(cam.shake, s); },
  canHurt: () => G.state === 'play',
  onBossHit: () => updateBossBar(),
  onDefeated: () => { updateBossBar(); G.state = 'win'; W.t = 0; W.phase = 0; },
};
function updateBossBar() { if (!boss) return; $('bossFill').style.width = (boss.hp * 100) + '%'; $('bossPhase').textContent = `PHASE ${Math.min(boss.phase + 1, boss.cfg.phases.length)} / ${boss.cfg.phases.length}`; }
function startBoss() {
  boss.start(); G.cpIndex = Math.max(G.cpIndex, L.checkpoints.findIndex(c => c.arena));
  $('boss').classList.remove('hidden'); updateBossBar(); music('boss'); sfx('boss'); cam.shake = 0.5;
  const S = story(); const line = G.n === 1 ? S.level1Encounter.before : S.worlds[worldOf(G.n)].preBoss;
  const name = G.n === 1 ? 'SHADOW MAN' : (S.worlds[worldOf(G.n)].bossName || 'SHADOW MAN');
  const bp = boss.pos.clone(); const dir = P.pos.clone().sub(bp).setY(0).normalize(); const side = new V3(dir.z, 0, -dir.x);
  const camA = bp.clone().addScaledVector(dir, 7).addScaledVector(side, 2.5), camB = P.pos.clone().addScaledVector(dir, 3.5).addScaledVector(side, -1.5);
  const lines = [{ who: name, text: line }];
  if (G.n === TOTAL_LEVELS) lines.push({ who: 'THE GIRL', text: 'LIL SYNN... you came. You really came.' });
  lines.push({ who: 'LIL SYNN', text: G.n === TOTAL_LEVELS ? "I'm here for her. And this time I'm ready." : 'Where is she?' }, { who: 'SHADOW MAN', text: S.bossTaunt || 'Show me what you learned.' });
  const shots = lines.map((l, i) => ({ ...l, cam: l.who === 'LIL SYNN' ? { pos: [camB.x, P.pos.y + 2, camB.z], look: vadd(P.pos, 0, 1.4, 0) } : l.who === 'THE GIRL' && L.arena ? { pos: vadd(L.arena.cagePos, 0, 1.5, 5), look: vadd(L.arena.cagePos, 0, 1, 0) } : { pos: [camA.x, bp.y + 2.6 + i * 0.3, camA.z], look: [bp.x, bp.y + 2.4, bp.z] } }));
  G.state = 'play'; CUT.play(shots, null, { resume: 'play' });
}

// ---------------- endings ----------------
function levelComplete(extraLine) {
  if (G.state !== 'play' && G.state !== 'win') return;
  G.state = 'complete'; sfx('win');
  if (G.n === 0) {
    SAVEDATA.training = 'done'; if (G.asGirl) SAVEDATA.girlTrained = 'done'; SAVE.save(SAVEDATA);
    $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
    $('cpKicker').textContent = 'TRAINING COMPLETE'; $('cpTitle').textContent = 'LEVEL 0';
    $('stats').innerHTML = `💔 ${P.hearts}/${L.hearts.length} broken hearts<br><br><i>“Kindness is a road. Walk it, and you'll find her at the end.”</i>`; $('cpRewards').textContent = '';
    $('btnNext').textContent = 'BEGIN LEVEL 1'; playPortalScene(() => setTimeout(() => show('complete'), 300)); return;
  }
  if (G.daily) { const tm = Math.round(G.levelTime); SAVEDATA.daily = SAVEDATA.daily || {}; const prevBest = SAVEDATA.daily[G.daily]; if (!prevBest || tm < prevBest) SAVEDATA.daily[G.daily] = tm; const ks = Object.keys(SAVEDATA.daily).sort(); while (ks.length > 30) delete SAVEDATA.daily[ks.shift()]; SAVE.save(SAVEDATA);
    $('hud').classList.add('hidden'); $('touch').classList.add('hidden'); const f = (x) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
    $('cpKicker').textContent = 'DAILY CHALLENGE'; $('cpTitle').textContent = G.daily; $('stats').innerHTML = `⏱ ${f(tm)}<br>Best today: ${f(SAVEDATA.daily[G.daily])}${!prevBest || tm < prevBest ? '<br><b>New best!</b>' : ''}<br><small>Online board coming with player accounts.</small>`; $('cpRewards').textContent = '';
    $('btnNext').textContent = 'MAIN MENU'; setTimeout(() => show('complete'), 400); return; }
  const n = G.n; const res = { hearts: P.hearts, total: L.hearts.length, cat: L.mission.n > 0 && L.mission.got >= L.mission.n, time: Math.round(G.levelTime) };
  const out = SAVE.recordLevel(SAVEDATA, n, res, story().rewards);
  const par = 45 + L.hearts.length * 5; const stars = (res.hearts >= res.total ? 1 : 0) + (res.cat || L.mission.n === 0 ? 1 : 0) + (res.time <= par ? 1 : 0);
  const rec = SAVEDATA.levels[n]; rec.stars = Math.max(rec.stars || 0, stars); SAVE.save(SAVEDATA);
  extraLine = (extraLine ? extraLine + ' ' : '');
  if (isBossLevel(n)) { const bc = RPG.bossCard(worldOf(n)); if (bc && RPG.unlockCard(bc)) extraLine = (extraLine ? extraLine + ' ' : '') + 'Boss loot: a new card.'; }
  $('hud').classList.add('hidden'); $('touch').classList.add('hidden');
  $('cpKicker').textContent = isBossLevel(n) ? 'BOSS DEFEATED' : 'LEVEL COMPLETE';
  $('cpTitle').textContent = `${worldOf(n) + 1}-${levelInWorld(n)} · ${themeFor(n).name}`;
  $('stats').innerHTML = `💔 ${res.hearts}/${res.total} broken hearts<br>🐾 cat mission ${res.cat ? '✓' : '✗'}<br>⏱ ${Math.floor(res.time / 60)}:${String(res.time % 60).padStart(2, '0')}` + (extraLine ? `<br><br><i>“${extraLine}”</i>` : '');
  $('stats').innerHTML = `<div style="font-size:1.6em;letter-spacing:.2em;color:#ffd23a">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div><small>★ all hearts · ★ cat mission · ★ under ${Math.floor(par / 60)}:${String(par % 60).padStart(2, '0')}</small><br>` + $('stats').innerHTML;
  $('cpRewards').textContent = (out.gotCatNow ? `+1 cat token (${SAVEDATA.tokens}). ` : '') + (out.fresh.length ? 'Unlocked: ' + out.fresh.join(', ') : '');
  $('btnNext').textContent = n >= TOTAL_LEVELS ? 'LEVEL SELECT' : (isBossLevel(n + 1) ? 'NEXT: BOSS' : 'NEXT LEVEL');
  setTimeout(() => show('complete'), 400);
}
function updateWin(dt) {
  W.t += dt; const S = story(); const final = boss && boss.cfg.final; const A = L.arena;
  if (W.phase === 0) { // Shadow Man kneels / dissolves
    const k = Math.min(1, W.t / 2.2);
    shadow.animate(G.time, dt, { mode: 'stunned', speed: 0 });
    if (final) { shadow.shadow.emissive.lerp(new THREE.Color(0xffffff), dt * 0.8); }
    else { shadow.root.scale.setScalar(Math.max(0.01, 1.35 * (1 - k))); shadow.root.rotation.y += dt * (4 + W.t * 6); }
    if (Math.random() < 0.6) burst(boss.pos.clone().setY(1 + Math.random() * 3), Math.random() < 0.5 ? boss.cfg.aura : 0xffffff, 2, 3, 0.5, 0.8);
    if (W.t > 2.2) {
      W.cut = false; W.phase = 1; W.t = 0; $('boss').classList.add('hidden'); boss.stars.forEach(s => s.visible = false);
      if (!final) {
        shadow.root.visible = false;
        const line = G.n === 1 ? S.level1Encounter.after : S.worlds[worldOf(G.n)].postBoss;
        // he takes the girl away again: the cage fades out in a burst
        burst(boss.pos.clone().setY(3), boss.cfg.aura, 30, 6, 0.5, 1.2); A.cage.visible = false; girl.root.visible = false;
        storyCard(G.n === 1 ? 'PROLOGUE' : `WORLD ${worldOf(G.n) + 1} CLEARED`, 'SHADOW MAN', 'SHADOW MAN', line, 'CONTINUE', () => levelComplete());
        W.phase = 9;
      } else { sfx('win'); burst(A.cage.position.clone().setY(3), 0xffd23a, 30, 6, 0.5, 1.2); }
    }
  } else if (W.phase === 1) { // final: cage breaks, girl floats down
    A.cage.children.forEach((c, i) => { c.position.y -= dt * (2 + i % 3); c.rotation.z += dt * (i % 2 ? 1 : -1); });
    const gp = girl.root.position; gp.y = THREE.MathUtils.lerp(A.cagePos.y, 0, Math.min(1, W.t / 1.5)); gp.z = THREE.MathUtils.lerp(A.cagePos.z, A.cagePos.z + 2.2, Math.min(1, W.t / 1.5));
    girl.animate(G.time, dt, { mode: 'idle', speed: 0 });
    if (W.t > 1.6) { A.cage.visible = false; W.phase = 2; W.t = 0; }
  } else if (W.phase === 2) {
    const gp = girl.root.position; const to = P.pos.clone().sub(gp).setY(0); const d = to.length(); girl.root.rotation.y = Math.atan2(to.x, to.z);
    if (d > 1.3 && W.t < 6) { gp.addScaledVector(to.normalize(), Math.min(dt * 4, d - 1.3)); girl.animate(G.time, dt, { mode: 'run', speed: 4 }); } else { W.phase = 3; W.t = 0; W.ri = 0; }
  } else if (W.phase === 3) { // reveal cards
    girl.animate(G.time, dt, { mode: 'cheer', speed: 0 });
    if (Math.random() < 0.3) burst(girl.root.position.clone().lerp(P.pos, 0.5).setY(2.2), [0xff2fa8, 0xffd23a, 0x29e0ff][Math.floor(Math.random() * 3)], 2, 2.5, 0.4, 1);
    if (!G.after && !$('storyCard').classList.contains('show')) {
      if (!W.cut) { W.cut = true;
        const rv = (S.reveal || []).filter(x => !/TO BE CONTINUED/i.test(x)).map((x, k) => ({ who: /^The Girl/i.test(x) ? 'THE GIRL' : x.startsWith('"') ? 'SHADOW MAN' : 'NARRATOR', text: x }));
        const mid = girl.root.position.clone().lerp(P.pos, 0.5);
        const shots = shotsAt((S.finale || []).concat(rv), mid, 1, 5.5, 1.4);
        const ish = shots.findIndex(x => x.who === 'SHADOW MAN'); if (ish >= 0) shots[ish].cam = { pos: vadd(shadow.root.position, 0, 2.4, 6), look: vadd(shadow.root.position, 0, 2, 0) };
        CUT.play(shots, () => {
          W.phase = 4; const legit = markClassicCleared(); levelComplete(); setTimeout(() => { show('complete', false); $('endSecret').classList.toggle('hidden', !legit); $('endStats').textContent = `Cat tokens: ${SAVEDATA.tokens} · Levels cleared: ${Object.keys(SAVEDATA.levels).length}/369`; show('end'); }, 1200);
        }, { resume: 'win' });
      }
    }
  }
  if (W.phase >= 2 && W.phase < 9) { lil.root.rotation.y = Math.atan2(girl.root.position.x - P.pos.x, girl.root.position.z - P.pos.z); lil.root.position.copy(P.pos); lil.root.visible = true; lil.animate(G.time, dt, { mode: W.phase >= 3 ? 'cheer' : 'idle', speed: 0 }); }
  else animateLil(dt, 'idle', 0);
  if (final && W.phase >= 1) shadow.animate(G.time, dt, { mode: 'idle', speed: 0 });
  cat.animate(G.time, dt, { speed: 0, look: 0 });
}

// ---------------- camera ----------------
const tmpOff = new V3();
function updateCamera(dt) {
  if (G.state === 'cut' && CUT.update(dt)) { if (sky) sky.position.copy(camera.position); keyLight.position.copy(camera.position); return; }
  if ((G.state === 'win' || G.state === 'cine') && boss) { // staged boss / ending shots (unchanged)
    let tgt, dist = cam.dist, yaw = cam.yaw, pitch = cam.pitch;
    if (G.state === 'win') {
      if (W.phase === 0 || W.phase === 9) { tgt = boss.pos.clone().add(new V3(0, 2, 0)); dist = 9; }
      else { tgt = girl.root.position.clone().lerp(P.pos, 0.5).add(new V3(0, 1.2, 0)); dist = 6.5; cam.yaw += dt * 0.25; pitch = 0.22; }
    } else { tgt = boss.pos.clone().add(new V3(0, 2.6, 0)); dist = 8; pitch = 0.15; yaw = Math.atan2(P.pos.x - boss.pos.x, P.pos.z - boss.pos.z); }
    cam.target.lerp(tgt, 1 - Math.exp(-10 * dt));
    tmpOff.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist);
    const want = cam.target.clone().add(tmpOff); if (L && L.theme.ground !== 'void' && want.y < 0.3) want.y = 0.3;
    camera.position.lerp(want, 1 - Math.exp(-3 * dt)); camera.lookAt(cam.target);
  } else FC.update(dt, cam.shake);
  if (cam.shake > 0) cam.shake = Math.max(0, cam.shake - dt);
  if (sky) sky.position.copy(camera.position);
  snapShadow(P.pos); // shadow camera follows the player, snapped to shadow-map texels in light space (no shimmer)
  keyLight.position.copy(camera.position).lerp(P.pos, 0.55).add(new V3(0, 1.2, 0));
}

// ---------------- adaptive quality ----------------
const perf = { frames: 0, t: 0, level: 0 };
function adapt(dt) {
  perf.frames++; perf.t += dt; if (perf.t < 2.5) return;
  const fps = perf.frames / perf.t; perf.frames = 0; perf.t = 0;
  if (fps > 48 || G.state !== 'play' || params.has('shot')) return;
  perf.level++;
  if (perf.level === 1 && L.reflector) { L.reflector.visible = false; Q.reflections = false; if (L.groundMat) { L.groundMat.transparent = false; L.groundMat.opacity = 1; L.groundMat.needsUpdate = true; } return; }
  if (perf.level <= 3 && renderer.getPixelRatio() > 0.75) { const pr = Math.max(0.75, renderer.getPixelRatio() - 0.25); renderer.setPixelRatio(pr); if (composer) composer.setPixelRatio(pr); onResize(); return; }
  if (moon.castShadow) { moon.castShadow = false; return; }
  if (bloom) bloom.strength = Math.min(bloom.strength, 0.5); Q.bloomCap = 0.5;
}
function onResize() {
  const w = SW(), h = SH(); camera.aspect = w / h; camera.fov = w / h < 0.8 ? 70 : 58; camera.updateProjectionMatrix();
  renderer.setSize(w, h); if (composer) composer.setSize(w, h); if (bloom) bloom.resolution.set(w * bloomScale, h * bloomScale); setFxaa();
}
addEventListener('resize', onResize);
if (window.ResizeObserver) new ResizeObserver(() => onResize()).observe(stage);

// ---------------- mini-map + quest arrow ----------------
const MM = (() => { const c = document.createElement('canvas'); c.id = 'miniMap'; c.width = c.height = 96;
  c.style.cssText = 'position:absolute;right:8px;top:calc(13% + 40px);width:min(96px,22cqw);height:min(96px,22cqw);border-radius:50%;border:2px solid rgba(41,224,255,.6);background:rgba(6,2,14,.55);pointer-events:none';
  $('hud').appendChild(c);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.5, 4), new THREE.MeshBasicMaterial({ color: 0xffd23a, transparent: true, opacity: 0.85, depthWrite: false })); arrow.rotation.x = Math.PI / 2; const ag = new THREE.Group(); ag.add(arrow); ag.visible = false; scene.add(ag);
  return { c, g: c.getContext('2d'), t: 0, ag }; })();
function questTarget() {
  if (!L) return null; if (G.n === 0 && TR.beacon.visible) return TR.beacon.position;
  if (boss && boss.active) return null; if (L.exit) return L.exit.pos; if (L.arena) return L.arena.center; return null;
}
function updateMiniMap(dt) {
  const tg = questTarget(); const ag = MM.ag;
  if (tg && G.state === 'play') { const d = tg.clone().sub(P.pos).setY(0); const l = d.length(); ag.visible = l > 4; if (ag.visible) { d.normalize(); ag.position.copy(P.pos).addScaledVector(d, 1.3).setY(P.pos.y + 0.15); ag.rotation.y = Math.atan2(d.x, d.z); } } else ag.visible = false;
  MM.t -= dt; if (MM.t > 0) return; MM.t = 0.2; const g = MM.g, R = 48, sc = R / 32;
  g.clearRect(0, 0, 96, 96); g.save(); g.beginPath(); g.arc(48, 48, 47, 0, Math.PI * 2); g.clip();
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw);
  const to = (p) => { const dx = p.x - P.pos.x, dz = p.z - P.pos.z; return [48 + (dx * cy - dz * sy) * sc, 48 + (dx * sy + dz * cy) * sc]; };
  const dot = (p, col, r = 2.2, sq) => { const [x, y] = to(p); if ((x - 48) ** 2 + (y - 48) ** 2 > 46 * 46) { if (!sq) return; const a = Math.atan2(y - 48, x - 48); g.fillStyle = col; g.beginPath(); g.arc(48 + Math.cos(a) * 42, 48 + Math.sin(a) * 42, 3.2, 0, 7); g.fill(); return; } g.fillStyle = col; if (sq) g.fillRect(x - r, y - r, r * 2, r * 2); else { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } };
  g.fillStyle = 'rgba(154,77,255,.18)'; for (const c of L.colliders) { if (c.disabled || c.max.y < 0.3) continue; const [x0, y0] = to({ x: c.min.x, z: c.min.z }), [x1, y1] = to({ x: c.max.x, z: c.max.z }); if (Math.abs(x0 - 48) > 70 || Math.abs(y0 - 48) > 70) continue; g.beginPath(); const [x2, y2] = to({ x: c.max.x, z: c.min.z }), [x3, y3] = to({ x: c.min.x, z: c.max.z }); g.moveTo(x0, y0); g.lineTo(x2, y2); g.lineTo(x1, y1); g.lineTo(x3, y3); g.fill(); }
  for (const h of L.hearts) if (!h.taken) dot(h.obj.position, '#ff2fa8', 1.8);
  for (const m of RPG.mobs) if (!m.dead) dot(m.g.position, '#ff3a3a', 2.4);
  for (const c of RPG.chests) if (!c.open) dot(c.g.position, '#ffd23a', 2.6, false);
  if (RPG.merchant) dot(RPG.merchant.g.position, '#ffd23a', 3, true);
  if (tg) dot(tg, '#29e0ff', 3.4, true);
  g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(48, 42); g.lineTo(52, 52); g.lineTo(44, 52); g.fill();
}

// ---------------- gamepad (A jump, B dash, L3 run, D-pad right headbutt, X/Y/LB/RB/LT/RT = hotbar 1-6, Back = cards, Start = pause, right stick = camera) ----------------
const GP = { prev: [], active: false };
function pollPad(dt) {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; const p = pads && [...pads].find(x => x && x.connected); if (!p) { if (GP.active) { GP.active = false; if (stick.id === null) inp.stick.set(0, 0); } return; }
  const dz = (v) => Math.abs(v) < 0.18 ? 0 : v; const b = p.buttons.map(x => x.pressed); const edge = (i) => b[i] && !GP.prev[i]; GP.prev = b;
  const lx = dz(p.axes[0] || 0), ly = dz(p.axes[1] || 0), rx = dz(p.axes[2] || 0), ry = dz(p.axes[3] || 0);
  if (lx || ly || GP.active) { GP.active = !!(lx || ly); if (stick.id === null) inp.stick.set(lx, -ly); }
  if (rx || ry) FC.orbit(rx * dt * 2.6, ry * dt * 1.8);
  if (edge(11)) { cam.dist = cam.dist > 8 ? 4.5 : cam.dist > 5.5 ? 9 : 6.5; cam.manualT = performance.now() / 1000; } // R3 cycles zoom
  if (edge(9)) togglePause(); if (edge(8)) RPG.openCards();
  if (G.state === 'cut' && (edge(0) || edge(2))) { CUT.advance(); return; }
  if (G.state !== 'play' && G.state !== 'cut') { UI.pad(b, edge); return; }
  if (G.state !== 'play') return;
  if (edge(0)) inp.jump = 0.15; if (edge(1)) inp.dash = 0.12;
  if (edge(10)) inp.padRun = !inp.padRun; if (!lx && !ly) inp.padRun = false; // J3: L3 click = run until the stick is released
  [2, 3, 4, 5, 6, 7].forEach((bi, slot) => { if (edge(bi)) RPG.useSlot(slot); });
  if (edge(12)) RPG.cycleLock(); if (edge(13)) EXP.toggleJournal(); if (edge(14)) RPG.interact(); if (edge(15)) { if (!RPG.interact()) RPG.headbutt(); } // J4: D-pad right = interact when a prompt is up, else headbutt
}

// ---------------- main loop ----------------
const clock = new THREE.Clock();
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), 1 / 20); FX.time.value += dt;
  if (G.state !== 'paused') G.time += dt;
  grassTime(G.time);
  if (goMarker.visible) { goMarker.rotation.z += dt * 3; goMarker.scale.setScalar(1 + Math.sin(G.time * 8) * 0.12); }
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.remove('on'); }
  if (!L) { renderScene(dt); return; }
  pollPad(dt);
  if (G.state === 'play') {
    G.levelTime += dt; updatePlayer(dt); if (G.n === 0) updateTraining(dt);
    if (boss && !boss.active && L.arena && P.pos.z < L.arena.gateZ - 3) startBoss();
  } else if (G.state === 'levelcard' || G.state === 'title' || G.state === 'select') {
    lil.root.position.copy(P.pos); lil.root.rotation.y = Math.PI; lil.animate(G.time, dt, { mode: 'idle', speed: 0 }); cam.yaw = Math.sin(G.time * 0.15) * 0.6;
  } else if (G.state === 'cut') {
    animateLil(dt, ACT.hero.mode, ACT.hero.speed || 0); if (shadow.root.visible && !(boss && boss.active)) { shadow.animate(G.time, dt, { mode: ACT.shadow.mode, speed: 0 }); turnTo(shadow.root, ACT.shadow.face, dt); }
    if (girl.root.visible) { girl.animate(G.time, dt, { mode: G.n === TOTAL_LEVELS && W.phase >= 3 ? 'cheer' : ACT.partner.mode, speed: ACT.partner.speed || 0 }); turnTo(girl.root, ACT.partner.face, dt); }
    updateTweens(dt);
  } else if (G.state === 'shop' && G.n === 0) { updateTraining(dt); // lessons in the merchant / cards / journal panels advance while the panel is open
  } else if (G.state === 'cine') { G.cine -= dt; animateLil(dt, 'idle', 0); if (G.cine <= 0) G.state = 'play'; }
  else if (G.state === 'dead') animateLil(dt, 'hurt', 0);
  if (G.state !== 'paused') {
    L.update(G.time, dt, camera.position); if (sky) sky.material.uniforms.uTime.value = G.time;
    if (G.state === 'win') updateWin(dt);
    else {
      if (G.state !== 'complete') updateWorld(dt);
      if (boss && !(G.state === 'cut' && !boss.active)) boss.update(dt, G.time);
      if (L.arena && girl.root.visible && G.n === TOTAL_LEVELS) { girl.animate(G.time, dt, { mode: 'idle', speed: 0 }); girl.root.rotation.y = Math.sin(G.time * 0.5) * 0.4; girl.root.position.y = L.arena.cagePos.y + Math.sin(G.time * 1.3) * 0.03; }
    }
    if (L.arena) { const b = L.arena.barrier.material; b.opacity = boss && boss.active && !boss.dead ? Math.min(0.22, b.opacity + dt * 0.2) : Math.max(0, b.opacity - dt * 0.2); }
    if (L.whale) { L.whale.position.x = -40 + Math.sin(G.time * 0.05) * 30; L.whale.position.y = 48 + Math.sin(G.time * 0.3) * 2; } if (L.wing) L.wing.rotation.z = Math.sin(G.time * 0.6) * 0.06;
    if (motes) motes.update(P.pos); RPG.update(dt, G.time); EXP.update(dt, G.time); updateMiniMap(dt); updateParts(dt); updateCamera(dt); adapt(dt);
  }
  if (L && L.house) houseVisibility(L.house, G.state === 'cut' ? camera.position : P.pos);
  renderScene(dt);
}
applyCatCheats();
setCharacter(SAVEDATA.character === 'girl' && SAVEDATA.girlUnlocked);
const UI = makeUI({ stage, sfx, onBack: () => { if (G.state === 'paused' && $('pause').classList.contains('show')) togglePause(false); } });

// ---------------- training (Level 0) ----------------
addEventListener('lsbh-speakers', () => skipTrack(1));
const TR = { started: new Set(), i: 0, t: 0, yaw0: 0, dist0: 0, paused: false, early: false, smAt: new V3(), flags: {}, list: [
  { key: 'move', line: 'First, go to her. Slowly.', desk: 'WASD / arrow keys (or click the ground) to walk to her in the garden', touch: 'Left thumb: drag to move (or tap the ground). Walk to her in the garden', at: [3, 0, -7.5], sm: [-3.5, -6], done: () => girl.root.position.distanceTo(P.pos) < 2.4 },
  { key: 'bow', line: 'Give her the yellow bow. Gently.', desk: 'Give her the yellow bow', sm: [-4, -7], onStart: () => giveBow(), done: () => G.bowGiven && !CUT.active },
  { key: 'look', line: "Look around. I'm never where you expect.", desk: 'Drag with the mouse to turn the camera · wheel to zoom', touch: 'Drag on the right side of the screen to look', sm: [-6, -8], done: () => Math.abs(cam.yaw - TR.yaw0) > 0.7 || Math.abs(cam.dist - TR.dist0) > 1.2 },
  { key: 'examine', line: 'Look closer at the little things.', desk: 'Walk to the mailbox and press E (or click the yellow prompt) to read the letter', touch: 'Walk to the mailbox and tap the yellow prompt to read the letter', at: [7.5, 0, -7.4], sm: [5, -10], done: () => !!(L.flags && L.flags.letter) },
  { key: 'explore', line: 'This house keeps secrets. Find one.', desk: 'Go back inside and open a hidden door: light the fireplace (E), pull the red book, or try the kitchen lever', touch: 'Go back inside and open a hidden door: tap the prompt at the fireplace, the red book or the kitchen lever', at: [-8.5, 2.4, 14.4], sm: [-5.5, 11.5, 2.4], done: () => (L.doors || []).some(d => d.open) },
  { key: 'chest', line: 'Not every treasure is gold. Open one anyway.', desk: 'Open a treasure chest (E). There is one behind every secret door, and one under the garden arbor', touch: 'Open a treasure chest (tap the prompt). One waits under the garden arbor', at: () => trainingNearestChest(), sm: [-6, -12], done: () => !!RPG.used.chest },
  { key: 'map', line: "When you're lost, follow the light, not the noise.", desk: 'Follow the gold arrow at your feet (and the cyan square on the mini-map) to the old well', at: [-8, 0, -38], sm: [-4, -30], done: () => Math.hypot(P.pos.x + 8, P.pos.z + 38) < 3.2 },
  { key: 'hearts', line: 'Pick up the pieces. Somebody dropped them.', desk: 'Collect 3 broken hearts (every 5 in a level mends a crack)', at: [0, 1, -23], sm: [6, -24], done: () => P.hearts >= 3 },
  { key: 'cat', line: 'The cat hunts what you miss. Follow where it looks.', desk: "Follow the cat's hint (top left) to the hidden kitten: a cat token", sm: [5, -33], done: () => L.mission.got >= 1 },
  { key: 'npc', line: 'Strangers are only people you have not listened to yet.', desk: 'Talk to the Wanderer (E / click the prompt)', touch: 'Talk to the Wanderer (tap the prompt)', at: [6, 0, -44], sm: [2, -41], done: () => !!TR.flags.npc },
  { key: 'journal', line: 'Write it down. Patience remembers.', desk: 'Open your journal: press L (or the 📖 button), read it, then close it', touch: 'Tap 📖 to open your journal, read it, then close it', sm: [-5, -45], done: () => !!TR.flags.journal && !EXP.journalOpen() },
  { key: 'puzzle', line: 'Some doors only open when you slow down and look.', desk: 'Stand on both stepping stones and pull the lever (E) to open the gate', touch: 'Stand on both stepping stones and pull the lever to open the gate', at: [0, 0, -52], sm: [9, -47], done: () => L.gates.length && L.gates[0].open },
  { key: 'checkpoint', line: 'Even falling has a place to start again.', desk: 'Pass the checkpoint lamp. The heart shrine beside it mends every crack', at: [-4, 0, -60], sm: [-8, -58], min: 1.2, done: () => G.cpIndex >= 0 },
  { key: 'pause', line: 'Even I let you breathe. Once.', desk: 'Press Esc or P (or the II button) to pause, then resume', touch: 'Tap the II button (top right) to pause, then resume', sm: [6, -74], done: () => TR.paused },
  { key: 'hotbar', line: 'Your songs are weapons now. The bar at the bottom holds your cards.', desk: 'Press 1 (or click slot 1 ⚔️) to Strike. Strike twice', touch: 'Tap slot 1 (⚔️) on the hotbar to Strike. Strike twice', at: [0, 0, -82], sm: [5, -84], done: () => (RPG.used.strike || 0) >= 2 },
  { key: 'slot', line: "A card does nothing in your pocket. Put it where your hand can reach it.", desk: 'Open Cards (I, or the 🂠 button), drag Shockwave 💥 onto slot 4 (or click it, then click the slot), then DONE', touch: 'Tap 🂠, tap Shockwave 💥, tap a slot, then DONE', sm: [-5, -85], done: () => RPG.used.slot && !RPG.isOpen() },
  { key: 'aoe', line: 'When they surround you, make the whole room hear you.', desk: 'Use Shockwave 💥 from the hotbar (its number key)', touch: 'Tap the Shockwave 💥 slot', sm: [5, -88], done: () => (RPG.used.shockwave || 0) + (RPG.used.starBurst || 0) >= 1 },
  { key: 'mobs', line: 'These ones are mine. Make them yours.', desk: 'Defeat the shadow blobs: Strike, Shockwave, or click one to attack it. They drop broken hearts', touch: 'Defeat the shadow blobs: tap slot 1, Shockwave, or tap a blob. They drop broken hearts', at: [0, 0, -104], sm: [-6, -102],
    onStart: () => { const pal = L.theme.palette; RPG.spawnAt('blob', new V3(-2, 0, -105), pal, 0); RPG.spawnAt('blob', new V3(2.5, 0, -107), pal, 0); TR.mobsUp = true; }, done: () => TR.mobsUp && RPG.mobs.every(m => m.dead) },
  { key: 'trade', line: "Hearts get heavy. The merchant turns them into SYN coin.", desk: 'Go to the merchant 🏮, press E (or click the prompt). TRADE: 10 💔 = 1 SYN', touch: 'Walk to the merchant 🏮, tap the yellow prompt. TRADE: 10 💔 = 1 SYN', at: [-5, 0, -111], sm: [-8, -108],
    onStart: () => { if (SAVEDATA.bank < 20) { SAVEDATA.bank = 20; SAVE.save(SAVEDATA); RPG.drawInfo(); toast('Shadow Man drops a pouch of broken hearts in your bag (20 💔)', 2.2); } }, done: () => RPG.used.trade },
  { key: 'buy', line: 'Coin is only worth what it becomes.', desk: 'Spend SYN: buy a Heart Potion (ITEMS) or upgrade your weapon (WEAPONS) or armor (ARMOR)', sm: [-8, -108], done: () => RPG.used.buy },
  { key: 'equip', line: "A gift. A Melody Blade. Don't get used to gifts.", desk: 'In the WEAPONS tab, EQUIP the gift weapon, then LEAVE', sm: [-8, -108],
    onStart: () => { const gift = G.asGirl ? 'moonStaff' : 'melodyBlade'; if (!SAVEDATA.weapons[gift]) { SAVEDATA.weapons[gift] = 1; SAVE.save(SAVEDATA); } }, done: () => (RPG.used.equip || SAVEDATA.weapon !== RPG.starterWeapon()) && !RPG.isOpen() },
  { key: 'portal', line: 'Go on. The real worlds are waiting. So is she. So am I.', desk: 'Walk to the portal together', at: [0, 0, -130], sm: [-4, -133], done: () => false },
] };
function trainingNearestChest() { let best = null, bd = 1e9; for (const c of RPG.chests) { if (c.open) continue; const d = c.g.position.distanceTo(P.pos); if (d < bd) { bd = d; best = c.g.position; } } return best ? [best.x, best.y, best.z] : [-8, 0, -13.6]; }
// objective beacon: a soft column of light over the current lesson's target
TR.beacon = (() => {
  const g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 9, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0x9a4dff, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  beam.position.y = 4.5; g.add(beam);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.05, 6, 32), new THREE.MeshBasicMaterial({ color: 0xff2fa8 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.08; g.add(ring);
  g.userData.ring = ring; g.visible = false; scene.add(g); return g;
})();
function trainingPlaceShadow(instant) {
  const s = TR.list[TR.i]; if (!s || !s.sm) return;
  const to = new V3(s.sm[0], s.sm[2] || 0, s.sm[1]);
  if (!instant) { burst(shadow.root.position.clone().setY(1.5), 0x5a1aa8, 14, 3, 0.5, 0.8); burst(to.clone().setY(1.5), 0x9a4dff, 14, 3, 0.5, 0.8); }
  TR.smAt.copy(to); shadow.root.position.copy(to);
}
function trainingShow() {
  const s = TR.list[TR.i]; if (s.onStart && !TR.started.has(s.key)) { TR.started.add(s.key); try { s.onStart(); } catch (e) { console.warn(e); } } $('trainLine').textContent = trainLine(s); $('trainHint').textContent = (isTouch && s.touch) || s.desk;
  const el = $('train'); el.classList.remove('hidden', 'pop'); void el.offsetWidth; el.classList.add('pop');
  const at = typeof s.at === 'function' ? s.at() : s.at; if (at) { TR.beacon.position.set(at[0], at[1], at[2]); TR.beacon.visible = true; } else TR.beacon.visible = false;
}
function trainingStart() { TR.started = new Set(); TR.mobsUp = false; TR.i = 0; TR.t = 0; TR.paused = false; TR.early = false; TR.flags = {}; TR.yaw0 = 0; TR.dist0 = cam.dist; trainingShow(); trainingPlaceShadow(true); }
const trainingReady = () => TR.i >= TR.list.length - 1;
// story-driven training text: story.json → training.lessons[key] (girlMode overrides when playing as her)
function trainLine(s) { const S = story(); const gm = G.asGirl && S.girlMode && S.girlMode.lessonOverrides; return (gm && gm[s.key]) || (S.training && S.training.lessons && S.training.lessons[s.key]) || s.line; }
// small tween helper for cutscene movement (girl running out, the bow passing hands, hearts flying to Shadow Man)
const TW = [];
function tweenTo(obj, to, dur, opts = {}) { const pv = obj.isVector3 ? obj : obj.position; TW.push({ obj, pv, from: pv.clone(), to: to.clone(), t: 0, dur, ...opts }); }
function updateTweens(dt) {
  for (let i = TW.length - 1; i >= 0; i--) { const w = TW[i]; w.t += dt; const k = Math.min(1, w.t / w.dur); w.pv.lerpVectors(w.from, w.to, w.ease === 'in' ? k * k : k);
    if (w.face) { const d = w.to.clone().sub(w.from); w.obj.rotation.y = Math.atan2(d.x, d.z); }
    if (w.anim) w.anim(dt); if (w.step) w.step(k, dt); if (k >= 1) { TW.splice(i, 1); w.done && w.done(); } }
}
function hearten(at, n, spread = 2.5) { // a shower of broken hearts that falls to the ground around a point
  const out = []; for (let i = 0; i < n; i++) { const h = makeBrokenHeart(); h.scale.setScalar(0.6); h.position.copy(at).add(new V3((Math.random() - 0.5) * 0.6, 1.2, (Math.random() - 0.5) * 0.6)); L.root.add(h); out.push(h);
    tweenTo(h, at.clone().add(new V3((Math.random() - 0.5) * spread * 2, 0.35, (Math.random() - 0.5) * spread * 2)), 0.5 + Math.random() * 0.5); } return out;
}
// giving her the yellow bow (training lesson 2): a short scene, then she calmly follows LIL SYNN
function giveBow() {
  const S = story(); const lines = (G.asGirl && S.girlMode ? S.girlMode.bowGive : S.training && S.training.bowGive) || [{ who: 'NARRATOR', text: 'He ties the yellow bow in her hair.' }];
  const gp = girl.root.position.clone(); const mid = gp.clone().lerp(P.pos, 0.5);
  const to = gp.clone().sub(P.pos); P.face = Math.atan2(to.x, to.z); girl.root.rotation.y = P.face + Math.PI;
  const shots = shotsAt(lines, mid, 1, 4.2, 1.3);
  shots.forEach((sh, k) => { sh.cam = { pos: vadd(mid, 2.6 - k * 1.2, 2.0, -4.2), look: vadd(mid, 0, 1.1, 0), pos2: vadd(mid, 2.2 - k * 1.2, 1.8, -3.6) }; }); // from the meadow side, never inside the wall
  const iTie = Math.max(0, lines.findIndex(l => /bow|glasses/i.test(l.text) && l.who === 'NARRATOR'));
  shots[iTie].on = () => { partnerToken(true); burst(gp.clone().setY(1.7), 0xffe14a, 22, 3, 0.35, 0.9); sfx('pack'); };
  CUT.play(shots, () => { partnerToken(true); G.bowGiven = true; toast(G.asGirl ? 'He follows you now' : 'She follows you now 🎀', 2); }, { resume: 'play' });
}
function updateTraining(dt) {
  TR.t += dt; const s = TR.list[TR.i];
  const cur = TR.list[TR.i]; if (cur && typeof cur.at === 'function' && TR.beacon.visible && Math.floor(TR.t * 2) !== Math.floor((TR.t - dt) * 2)) { const a = cur.at(); TR.beacon.position.set(a[0], a[1], a[2]); }
  if (G.bowGiven) updateGirlFollow(dt); else { const to = P.pos.clone().sub(girl.root.position); girl.root.rotation.y = Math.atan2(to.x, to.z) + Math.PI * 0.6; girl.animate(G.time, dt, { mode: to.length() < 4 ? 'sad' : 'cry', speed: 0 }); girl.body.position.y = Math.sin(G.time * 7) * 0.012; }
  // the house: rug-switch steps and memories (photos/notes of the couple, saved in memories[])
  if (L.steps) for (const st of L.steps) if (!st.used && Math.hypot(P.pos.x - st.pos.x, P.pos.z - st.pos.z) < st.r && Math.abs(P.pos.y - st.pos.y) < 0.6) { st.used = true; const m = st.fn(); if (m) { toast(m, 2.6); sfx('gate'); } }
  if (L.memories && G.state === 'play') for (const m of L.memories) if (!m.got && m.obj.position.distanceTo(P.pos.clone().setY(P.pos.y + 1.2)) < 1.4) {
    m.got = true; m.obj.visible = false; const mem = SAVEDATA.memories || (SAVEDATA.memories = []); if (!mem.includes(m.id)) mem.push(m.id); (SAVEDATA.memoryText || (SAVEDATA.memoryText = {}))[m.id] = { title: m.title, text: m.text }; SAVE.save(SAVEDATA); sfx('pack');
    burst(m.obj.position.clone(), 0xff7ab8, 18, 2.5); CUT.play([{ who: 'MEMORY · ' + m.title, text: m.text }, { who: 'NARRATOR', text: `Memories found: ${mem.length}. Read them any time in your journal (L).` }], null, { resume: 'play' }); }
  if (!trainingReady() && TR.t > (s.min || 0.6) && s.done()) { TR.i++; TR.t = 0; TR.yaw0 = cam.yaw; TR.dist0 = cam.dist; sfx('gate'); trainingShow(); trainingPlaceShadow(false); }
  if (!trainingReady() && L.exit && Math.hypot(P.pos.x - L.exit.pos.x, P.pos.z - L.exit.pos.z) < 1.8 && !TR.early) { TR.early = true; toast('Not yet. Finish the lesson.', 1.6); }
  // Shadow Man watches from the side of each station
  const to = P.pos.clone().sub(shadow.root.position); shadow.root.rotation.y = Math.atan2(to.x, to.z);
  shadow.root.position.y = TR.smAt.y + Math.sin(G.time * 1.2) * 0.08;
  shadow.animate(G.time, dt, { mode: 'idle', speed: 0 });
  if (TR.beacon.visible) { TR.beacon.userData.ring.scale.setScalar(1 + Math.sin(G.time * 4) * 0.15); TR.beacon.rotation.y += dt; }
}

// ---------------- secret codes (main menu + pause menu) ----------------
const FULL_GAME = 'This one unlocks in the full game: Road To Her.';
const canOpenCodes = () => (G.state === 'title' && $('intro').classList.contains('show')) || (G.state === 'paused' && $('pause').classList.contains('show'));
let codesFrom = 'intro';
function openCodes() { codesFrom = G.state === 'paused' ? 'pause' : 'intro'; hideCards(); show('codes'); $('codeMsg').textContent = 'Codes are not case-sensitive.'; $('codeMsg').className = 'story dim'; $('codeIn').value = ''; setTimeout(() => $('codeIn').focus(), 30); }
function closeCodes() {
  $('codeIn').blur(); show('codes', false);
  if (G.state === 'paused' && codesFrom === 'pause') { applyCodesMidRun(); show('pause'); return; }
  if (G.state === 'title') show('intro');
}
// Codes entered from the pause menu take effect in the current run without restarting the level.
function applyCodesMidRun() {
  if (!L) return;
  $('tCello').classList.toggle('hidden', !SAVEDATA.cheats.cello);
  const mx = maxHpNow();
  if (mx !== P.maxHp) { const gain = Math.max(0, mx - P.maxHp); P.maxHp = mx; P.hp = Math.min(mx, P.hp + gain); buildHealthHUD(); }
  applyCatCheats();
}
const C = () => SAVEDATA.cheats;
const setFlag = (k) => { const had = !!C()[k]; C()[k] = true; SAVE.save(SAVEDATA); return had; };
const toggleFlag = (k) => { C()[k] = !C()[k]; SAVE.save(SAVEDATA); return C()[k]; };
const once = (k, msg) => setFlag(k) ? 'Already active. ' + msg : msg;
const CODES = {
  ROSIE: () => {
    const S = story(); C().rosie = true; SAVEDATA.unlocked = TOTAL_LEVELS;
    let top = 0; for (const r of S.rewards || []) { if (!SAVEDATA.rewards.includes(r.id)) SAVEDATA.rewards.push(r.id); top = Math.max(top, r.tokens); }
    SAVEDATA.tokens = Math.max(SAVEDATA.tokens, top); SAVE.save(SAVEDATA);
    return 'ROSIE accepted. All 369 levels and every reward are unlocked. (The fully powered Level 369 sword waits in Road To Her.)';
  },
  LILSYNN: () => once('lilSynn', 'LIL SYNN accepted. Your dash carries a blade’s edge: it breaks wisps from further away. (The Level 5 magic sword itself is in Road To Her.)'),
  YELLOWDRESS: () => { const had = setFlag('yellowDress'); SAVEDATA.girlUnlocked = true; SAVE.save(SAVEDATA); return (had ? 'Already active. ' : '') + 'YELLOW DRESS accepted. Play as Her: press PLAY and choose The Girl in the Yellow Dress. Same nine worlds, roles reversed, and she fights with magic.'; },
  SHADOWMAN: () => once('shadowMan', 'SHADOW MAN accepted. Your maximum hearts are doubled for the whole game.'),
  CELLO: () => { const m = once('cello', 'CELLO accepted. The Pink Cello is yours: press C (or ♫ on touch) to release a pink shockwave that shatters every wisp within 9 m. 10-minute cooldown.'); return m; },
  PINK: () => once('pinkQuest', "PINK accepted. The cat's ears prick up: the Lost Microphone quest is now active. It continues in Road To Her."),
  JARRED: () => once('jarred', 'JARRED accepted. The exclusive LIL SYNN costumes are saved to your name. ' + FULL_GAME),
  GODMODE: () => toggleFlag('godMode') ? 'GOD MODE on. Nothing can hurt you. Enter it again to turn it off.' : 'GOD MODE off.',
  INFINITEHEARTS: () => toggleFlag('infiniteHearts') ? 'INFINITE HEARTS on. Your last heart never breaks. Enter it again to turn it off.' : 'INFINITE HEARTS off.',
  BOSSMASTER: () => once('bossMaster', 'BOSS MASTER accepted. Every boss level is open in Level Select for replay.'),
  LOSTKITTENS: () => once('lostKittens', "LOST KITTENS accepted. The cat now points you to every hidden cat-mission item first."),
  PURPLERAIN: () => once('purpleRain', 'PURPLE RAIN accepted. Your dash now trails pink and purple magic.'),
  CATDAD: () => { const m = once('catDad', 'CAT DAD accepted. The cat wears a tiny gold crown.'); applyCatCheats(); return m; },
  MEOW: () => { G.meow = true; applyCatCheats(); return 'MEOW accepted. The cat is enormous, until you reload the page.'; },
};
for (const k of ['PINKMAGIC', 'SONICBOOM', 'CROWN', 'BLACKCAT', 'GALAXY', 'WINGS', 'UNDERWATER', 'FASTLANE', 'MUSICBOX', 'PINKSTORM', '369', 'GOLDENTICKET', 'STAGELIGHTS', 'ACOUSTIC', 'SHADOWHUNTER', 'HEADLINER', 'ENCORE', 'SYNTIENT', 'LILLEGEND']) CODES[k] = null;
function submitCode() {
  const raw = $('codeIn').value || ''; const norm = raw.toUpperCase().replace(/\s+/g, ' ').trim(); const key = norm.replace(/ /g, '');
  const msg = $('codeMsg'); if (!key) return;
  if (!(key in CODES)) { msg.textContent = `“${norm}” isn't a code. Check the spelling and try again. Your progress is untouched.`; msg.className = 'story err'; sfx('hurt'); return; }
  let out; try { out = CODES[key] ? CODES[key]() : `${norm} accepted. ${FULL_GAME}`; } catch (e) { out = 'Something went wrong. Your progress is untouched.'; }
  msg.textContent = out; msg.className = 'story ok'; sfx('win'); $('codeIn').value = '';
}
let celloFx = null;
function useCello() {
  if (!SAVEDATA.cheats.cello || G.state !== 'play' || !L) return;
  const left = 600000 - (Date.now() - (SAVEDATA.cheats.celloAt || 0));
  if (left > 0) { toast(`Pink Cello recharging: ${Math.ceil(left / 60000)} min`, 1.6); return; }
  SAVEDATA.cheats.celloAt = Date.now(); SAVE.save(SAVEDATA);
  const c = P.pos.clone().setY(P.pos.y + 1); let hit = 0;
  for (const w of L.wisps) if (w.alive && w.obj.position.distanceTo(c) < 9) { w.alive = false; w.dying = 0.4; burst(w.obj.position, 0xff7ad9, 14, 5); hit++; }
  burst(c, 'purplerain', 40, 9, 0.5, 1.0); sfx('boss'); cam.shake = 0.5;
  toast(hit ? `Pink Cello: ${hit} wisp${hit > 1 ? 's' : ''} shattered` : 'Pink Cello', 1.4);
}
function applyCatCheats() {
  cat.root.scale.setScalar(G.meow ? 2.1 : 1.15);
  if (SAVEDATA.cheats.catDad && cat.head && !cat.crown) {
    const gold = new THREE.MeshStandardMaterial({ color: 0xf6c445, metalness: 1, roughness: 0.25, emissive: 0x664400, emissiveIntensity: 0.8 });
    const cr = new THREE.Group(); cr.position.set(0, 0.215, 0.0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.065, 0.04, 14, 1, true), gold); band.material.side = THREE.DoubleSide; cr.add(band);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const sp = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.05, 4), gold); sp.position.set(Math.cos(a) * 0.066, 0.04, Math.sin(a) * 0.066); cr.add(sp); }
    cat.head.add(cr); cat.crown = cr;
  }
}
// true clear of the final boss, written for Road To Her (same origin) to read
function markClassicCleared() {
  const c = SAVEDATA.cheats; const cheated = c.rosie || c.bossMaster || c.godMode || c.infiniteHearts || c.shadowMan || c.cello || c.lilSynn || params.get('dev') === '1' || params.has('level');
  if (G.n !== TOTAL_LEVELS || cheated) return false;
  try { localStorage.setItem('lilsynn.classicCleared', JSON.stringify({ cleared: true, at: new Date().toISOString(), tokens: SAVEDATA.tokens })); } catch (e) {}
  return true;
}

// title backdrop: build level 1 behind the title card
assetsReady.then(() => {
  loadLevel(1); G.state = 'title';
  const dl = parseInt(params.get('level') || '0', 10);
  if (dl >= 1 && dl <= SAVEDATA.unlocked) { startLevel(dl); }
});
frame();

// test / screenshot hooks (harmless in production)
window.__LSBH = { FC, RPG, EXP, TR, clickWorld, CUT, camera, shadow, get girl() { return girl; }, get hero() { return lil; }, setCharacter, chooseCharacter: (c) => chooseCharacter(c), trainingGoto: (i) => { TR.i = i; TR.t = 0; trainingShow(); trainingPlaceShadow(false); }, G, P, get B() { return boss; }, get L() { return L; }, get motes() { return motes; }, catDbg: () => ({ cat: cat.root.position.toArray().map(v => +v.toFixed(2)), p: P.pos.toArray().map(v => +v.toFixed(2)), pick: !!CATPICK.h }), Q, SAVE: () => SAVEDATA, startLevel, loadLevel, levelComplete, cam };
