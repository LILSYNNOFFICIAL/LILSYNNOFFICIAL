// Level construction: builder API, hand-made Level 1, and the seeded chunk generator for levels 2-369.
import * as THREE from 'three';
import { buildHouse, HF } from './house.js?v=20261202s';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { waterize } from './fx.js?v=20261202s';
import { windGrass } from './textures.js?v=20261202s';
import { difficulty, isBossLevel, worldOf, levelInWorld } from './themes.js?v=20261202s';
import { STYLES, styleTex, PROC, decorPiece, decorMats, makeAmbient, underDetail, wispGeo, SHARED_GEOS, WISP_GEOS } from './decor.js?v=20261202s';

// ---------- seeded RNG ----------
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------- shared textures / geos ----------
let _glow = null;
export function glowTexture() {
  if (_glow) return _glow;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.25, 'rgba(255,255,255,0.5)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  _glow = new THREE.CanvasTexture(c); return _glow;
}
export function signTexture(text, color) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d');
  g.font = 'bold 84px "Arial Black", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = color; g.shadowBlur = 24; g.fillStyle = '#fff'; g.fillText(text, 256, 66);
  g.shadowBlur = 8; g.fillStyle = color; g.fillText(text, 256, 66);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function procWallTexture(kind) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d');
  if (kind === 'stone') {
    g.fillStyle = '#1a140e'; g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 40; i++) { const v = 30 + Math.random() * 30; g.fillStyle = `rgb(${v + 10},${v},${v - 8})`; g.fillRect(Math.random() * 256, Math.random() * 128, 20 + Math.random() * 40, 12 + Math.random() * 20); }
  } else if (kind === 'metal') {
    g.fillStyle = '#10141e'; g.fillRect(0, 0, 256, 128);
    for (let x = 0; x < 256; x += 32) { g.fillStyle = '#1a2030'; g.fillRect(x, 0, 30, 128); g.fillStyle = '#29e0ff'; g.globalAlpha = 0.15; g.fillRect(x + 14, 0, 2, 128); g.globalAlpha = 1; }
  } else {
    g.fillStyle = '#1a0d14'; g.fillRect(0, 0, 256, 128);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) { const ox = (y % 2) * 16; const v = 30 + Math.random() * 25; g.fillStyle = `rgb(${v + 20},${v * 0.45},${v * 0.55})`; g.fillRect(x * 32 + ox + 1, y * 16 + 1, 30, 14); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

// sky: procedural nebula/gradient or the game-art panorama with a tint, plus optional sun
export function makeSky(theme, tex) {
  const s = theme.sky;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uTime: { value: 0 }, uTex: { value: tex || null }, uHasTex: { value: s.tex && tex ? 1 : 0 }, uTint: { value: new THREE.Color(s.tint || 0xffffff) },
      uTop: { value: new THREE.Color(s.top || 0x010004) }, uBot: { value: new THREE.Color(s.bot || 0x1a0428) }, uNeb1: { value: new THREE.Color(s.neb1 || 0xd81e9a) }, uNeb2: { value: new THREE.Color(s.neb2 || 0x2640f0) },
      uStars: { value: s.stars ?? 1 }, uSun: { value: new THREE.Vector3(...(s.sun || [0, -1, 0])).normalize() }, uSunOn: { value: s.sun ? 1 : 0 }, uSunCol: { value: new THREE.Color(s.sunCol || 0xffffff) },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      varying vec3 vDir; uniform float uTime, uHasTex, uStars, uSunOn; uniform sampler2D uTex; uniform vec3 uTint, uTop, uBot, uNeb1, uNeb2, uSun, uSunCol;
      float h(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n(vec3 x){ vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float fbm(vec3 p){ float v=0.0,a=0.5; for(int i=0;i<5;i++){ v+=a*n(p); p*=2.03; a*=0.5;} return v; }
      void main(){
        vec3 d = normalize(vDir); vec3 col;
        float up = clamp(d.y*0.5+0.5, 0.0, 1.0);
        if (uHasTex > 0.5) {
          vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(clamp(d.y,-1.0,1.0)) / 3.14159265 + 0.5);
          col = texture2D(uTex, uv).rgb * uTint * 1.1;
        } else {
          float gy = clamp(d.y*1.2+0.15,0.0,1.0); col = mix(uBot, uTop, smoothstep(0.0, 1.0, pow(gy, 0.7)));
          col += mix(uBot, vec3(1.0), 0.3) * exp(-abs(d.y - 0.02) * 10.0) * 0.28; // G: soft horizon glow band
          col = mix(col, uTop * 0.55, smoothstep(0.55, 1.0, d.y) * 0.5); // deeper zenith
          float neb = fbm(d*2.2 + vec3(0.0, 0.0, uTime*0.004)); float neb2 = fbm(d*4.5 + vec3(3.1));
          col += uNeb1 * smoothstep(0.5,0.9,neb) * 0.45 * (0.3+up);
          col += uNeb2 * smoothstep(0.55,0.92,neb2) * 0.4 * up;
          float s = h(floor(d*420.0)); col += vec3(1.0) * step(0.9975, s) * uStars * up;
        }
        if (uSunOn > 0.5) { float k = max(dot(d, uSun), 0.0); col += uSunCol * (pow(k, 400.0) * 3.0 + pow(k, 12.0) * 0.6); }
        gl_FragColor = vec4(col, 1.0);
      }`
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), mat);
  sky.frustumCulled = false; sky.renderOrder = -1;
  return sky;
}

// broken-heart collectible
let _heartGeo = null;
function brokenHeartGeos() {
  if (_heartGeo) return _heartGeo;
  const zig = [[0, -17], [1.6, -13], [-1.4, -9], [1.8, -5], [-1.2, -1], [1.4, 3], [0, 5]];
  const half = (sx) => {
    const s = new THREE.Shape(); const pts = [];
    for (let i = 0; i <= 24; i++) { const t = (i / 24) * Math.PI; pts.push([sx * 16 * Math.pow(Math.sin(t), 3), 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]); }
    s.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => s.lineTo(p[0], p[1])); zig.forEach(p => s.lineTo(p[0], p[1]));
    const g = new THREE.ExtrudeGeometry(s, { depth: 4, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 1, bevelSegments: 2 });
    g.translate(0, 6, -2); g.scale(0.022, 0.022, 0.022); return g;
  };
  _heartGeo = [half(1), half(-1)]; return _heartGeo;
}
const heartMat = new THREE.MeshStandardMaterial({ color: 0xff3fa0, emissive: 0xff1a8c, emissiveIntensity: 2.2, roughness: 0.2, metalness: 0.2 });
export function makeBrokenHeart(mat = heartMat, glowCol = 0xff3fa0) { // glow color is tinted per world
  const [r, l] = brokenHeartGeos(); const g = new THREE.Group();
  const a = new THREE.Mesh(r, mat), b = new THREE.Mesh(l, mat);
  a.position.x = 0.04; b.position.x = -0.04; a.rotation.z = -0.08; b.rotation.z = 0.08; g.add(a, b);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: glowCol, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.setScalar(1.4); g.add(glow); return g;
}
const packMat = new THREE.MeshStandardMaterial({ color: 0x7dffb0, emissive: 0x2aff8a, emissiveIntensity: 2.0, roughness: 0.2 });
function makeHealthPack() { // whole (mended) heart with a plus
  const g = new THREE.Group();
  const s = new THREE.Shape(); for (let i = 0; i <= 48; i++) { const t = (i / 48) * Math.PI * 2; const x = 16 * Math.pow(Math.sin(t), 3), y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); i ? s.lineTo(x, y) : s.moveTo(x, y); }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1, bevelSegments: 2 }); geo.translate(0, 6, -2.5); geo.scale(0.022, 0.022, 0.022);
  g.add(new THREE.Mesh(geo, packMat));
  const w = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const a = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.08, 0.16), w); a.position.set(0, 0.12, 0.02); const b = a.clone(); b.rotation.z = Math.PI / 2; g.add(a, b);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0x2aff8a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(1.6); g.add(glow);
  return g;
}
function makeCatItem(type) {
  const g = new THREE.Group();
  if (type === 'kittens') {
    const fur = new THREE.MeshStandardMaterial({ color: 0x0c0c10, roughness: 1, emissive: 0x220014, emissiveIntensity: 0.5 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), fur); body.scale.set(1, 0.85, 1.3); body.position.y = 0.16; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), fur); head.position.set(0, 0.32, 0.16); g.add(head);
    for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 4), fur); e.position.set(s * 0.06, 0.44, 0.16); g.add(e); const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), new THREE.MeshBasicMaterial({ color: 0x9bff3a })); eye.position.set(s * 0.045, 0.34, 0.27); g.add(eye); }
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.05, 0.3, 6), fur); tail.position.set(0, 0.3, -0.22); tail.rotation.x = -0.6; g.add(tail);
  } else if (type === 'notes') {
    const m = new THREE.MeshStandardMaterial({ color: 0x29e0ff, emissive: 0x29e0ff, emissiveIntensity: 2.5 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), m); head.scale.set(1.3, 0.9, 0.6); head.position.y = 0.2; g.add(head);
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.55, 0.04), m); stem.position.set(0.14, 0.45, 0); g.add(stem);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 0.04), m); flag.position.set(0.22, 0.68, 0); flag.rotation.z = -0.5; g.add(flag);
  } else {
    const m = new THREE.MeshStandardMaterial({ color: 0xf6c445, metalness: 1, roughness: 0.25, emissive: 0x664400, emissiveIntensity: 0.8 });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 16, 1, true), m); band.position.y = 0.2; g.add(band);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const c = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 4), m); c.position.set(Math.cos(a) * 0.2, 0.33, Math.sin(a) * 0.2); g.add(c); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), new THREE.MeshBasicMaterial({ color: 0x40e0ff })); tip.position.set(Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2); g.add(tip); }
  }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: type === 'kittens' ? 0x9bff3a : type === 'notes' ? 0x29e0ff : 0xffd23a, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  glow.scale.setScalar(1.2); glow.position.y = 0.3; g.add(glow);
  return g;
}

const UNIT = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 8);

// ======================================================================
export function buildLevel({ scene, Q, renderer, n, theme, TEX, story }) {
  const root = new THREE.Group(); scene.add(root);
  const rng = mulberry32(n * 7919 + 17);
  const d = difficulty(n);
  const pal = theme.palette;
  const L = { story, n, theme, root, d, pockets: [], spinners: [], colliders: [], ramps: [], bars: [], hearts: [], heartSlots: [], hiddenSlots: [], wisps: [], movers: [], swings: [], hazards: [], acts: [], lookouts: [], memorySpots: [], npcSpots: [], camps: [], chunks: [], packs: [], catItems: [], switches: [], gates: [], keys: [], doors: [], checkpoints: [], anims: [], arenas: [], exit: null, arena: null, killY: theme.ground === 'void' ? theme.killY : -50, start: new THREE.Vector3(0, 0, 8), keysHeld: 0, minZ: 0, maxZ: 20 };
  const add = (o) => { root.add(o); return o; };

  // materials (per level)
  const neonCache = {};
  const neon = (c, i = 2.5) => neonCache[c + '_' + i] || (neonCache[c + '_' + i] = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.3 }));
  // per-world look (decor.js): every world has its own platform, floor, wall, hazard, wisp and ambient treatment
  const ST = STYLES[theme.decor === 'city' ? 'sunset' : theme.decor] || STYLES.playground; L.style = ST;
  for (const k of ['metal', 'rubber', 'asphalt', 'brick']) if (TEX[k]) { TEX[k].wrapS = TEX[k].wrapT = THREE.RepeatWrapping; TEX[k].colorSpace = THREE.SRGBColorSpace; }
  const styleMat = (o) => {
    const tex = styleTex(o.tex, TEX);
    return new THREE.MeshStandardMaterial({ color: o.color ?? 0xffffff, roughness: o.rough ?? 0.5, metalness: o.metal ?? 0.2, map: tex, emissive: o.emissive ?? 0x000000, emissiveIntensity: o.ei ?? 1, emissiveMap: o.emap ? tex : null, flatShading: !!o.flat, transparent: o.opacity !== undefined, opacity: o.opacity ?? 1 });
  };
  const platMat = styleMat(ST.plat);
  const wallTex = ST.wall ? (styleTex(ST.wall.tex, TEX) || procWallTexture(theme.wall || 'brick')) : procWallTexture(theme.wall || 'brick');
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping; wallTex.colorSpace = THREE.SRGBColorSpace;
  const wallAlpha = !!(ST.wall && ST.wall.alpha);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.85, color: ST.wall ? ST.wall.color : 0xb0b0b8, transparent: wallAlpha, alphaTest: wallAlpha ? 0.3 : 0, side: wallAlpha ? THREE.DoubleSide : THREE.FrontSide });
  const floorMat = ST.floor ? styleMat(ST.floor) : new THREE.MeshStandardMaterial({ color: theme.groundTint, roughness: 0.45, metalness: 0.2, map: TEX.rubber || null });
  const M = decorMats(theme); L.decorMats = M;
  const buildingMat = M.building;
  L.cageMat = new THREE.MeshStandardMaterial({ color: 0x05000a, emissive: 0x4a0a90, emissiveIntensity: 1.4, roughness: 0.4 });

  // ---------------- builder API ----------------
  const api = { rng, d, theme, pal, L, n, CW: 12,
    r: (a, b) => a + (b - a) * rng(), ri: (a, b) => Math.floor(a + (b - a + 1) * rng()), pick: (arr) => arr[Math.floor(rng() * arr.length)],
  };
  const boxMesh = (x, y, z, w, h, dd, mat) => { const m = new THREE.Mesh(UNIT, mat); m.scale.set(w, h, dd); m.position.set(x, y + h / 2, z); m.castShadow = true; m.receiveShadow = true; return add(m); };
  api.box = (x, y, z, w, h, dd, mat = platMat, solid = true) => {
    const m = boxMesh(x, y, z, w, h, dd, mat);
    if (solid) L.colliders.push({ min: new THREE.Vector3(x - w / 2, y, z - dd / 2), max: new THREE.Vector3(x + w / 2, y + h, z + dd / 2), mesh: m });
    return m;
  };
  api.trim = (x, top, z, w, dd, c) => {
    if (w * dd > 12) { // big tops (walls, wide blocks): neon edge outline, so bloom doesn't wash out the screen
      const em = neon(c, ST.trim); let last;
      for (const [ex, ez, sw, sd] of [[x, z - dd / 2, w + 0.06, 0.1], [x, z + dd / 2, w + 0.06, 0.1], [x - w / 2, z, 0.1, dd], [x + w / 2, z, 0.1, dd]]) { last = new THREE.Mesh(UNIT, em); last.scale.set(sw, 0.07, sd); last.position.set(ex, top - 0.02, ez); add(last); }
      return last;
    }
    const t = new THREE.Mesh(UNIT, neon(c, ST.trim)); t.scale.set(w + 0.06, 0.06, dd + 0.06); t.position.set(x, top - 0.02, z); return add(t); };
  api.plat = (x, top, z, w, dd, c = pal[0], h = 0.4) => { const m = api.box(x, top - h, z, w, h, dd); api.trim(x, top, z, w, dd, c); if (!Q.low || rng() < 0.5) underDetail(api, ST.under, x, top, z, w, dd, h, add, M); return m; };
  api.tube = (a, b, r, mat) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b); const len = va.distanceTo(vb);
    const m = new THREE.Mesh(CYL, mat); m.scale.set(r, len, r); m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); m.castShadow = true; return add(m);
  };
  api.neon = neon;
  // ground tile: in void worlds it is a real floating floor / rooftop; in solid worlds the big ground plane already exists
  api.floor = (x0, x1, z0, z1) => {
    if (theme.ground !== 'void') return;
    const w = x1 - x0, dd = Math.abs(z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, depth = theme.floorDepth || 0.7;
    api.box(cx, -depth, cz, w, depth, dd, floorMat);
    if (theme.decor === 'rooftops') { const b = new THREE.Mesh(UNIT, buildingMat); b.scale.set(w, 24, dd); b.position.set(cx, -depth - 12, cz); add(b); }
    // neon edge outline only (a full neon slab would turn the whole floor into a bloom white-out)
    const em = neon(pal[1], ST.trim);
    for (const [ex, ez, sw, sd] of [[cx, cz - dd / 2, w, 0.12], [cx, cz + dd / 2, w, 0.12], [cx - w / 2, cz, 0.12, dd], [cx + w / 2, cz, 0.12, dd]]) { const e = new THREE.Mesh(UNIT, em); e.scale.set(sw, 0.08, sd); e.position.set(ex, 0.0, ez); add(e); }
    if (theme.decor === 'rooftops' && Q && !Q.low) { // windows on building sides
      for (let i = 0; i < 6; i++) { const wy = -2 - i * 4; const wm = new THREE.Mesh(UNIT, neon(i % 2 ? 0xffd27a : 0xff9ac0, 1.2)); wm.scale.set(w * 0.8, 0.5, 0.05); wm.position.set(cx, wy, Math.max(z0, z1) + 0.03); add(wm); }
    }
  };
  // a gap: in solid worlds a shadow pool that bites, in void worlds simply nothing (fall = damage)
  api.hazard = (x0, x1, z0, z1) => {
    if (theme.ground === 'void') return;
    const w = x1 - x0, dd = Math.abs(z1 - z0);
    const pool = new THREE.Mesh(new THREE.PlaneGeometry(w, dd), hazardMat);
    pool.rotation.x = -Math.PI / 2; pool.position.set((x0 + x1) / 2, 0.02, (z0 + z1) / 2); add(pool);
    if (HZ.spark || HZ.grid) { // live sparks / corrupted grid lines skating over the surface
      const lm = neon(HZ.emissive, 3); const n = Math.max(2, Math.round(dd / 4));
      for (let i = 0; i < n; i++) { const ln = new THREE.Mesh(UNIT, lm); ln.scale.set(HZ.grid ? w : 0.06, 0.02, HZ.grid ? 0.06 : 0.6); const zz = Math.min(z0, z1) + (i + 0.5) * dd / n; ln.position.set(x0 + rng() * w, 0.05, zz); add(ln); const ph = rng() * 6;
        L.anims.push(t => { if (HZ.grid) { ln.position.z = Math.min(z0, z1) + ((zz - Math.min(z0, z1) + t * 1.5) % dd); } else { ln.position.x = x0 + ((Math.sin(t * 2.3 + ph) * 0.5 + 0.5) * w); ln.visible = Math.sin(t * 17 + ph) > -0.2; } }); }
    }
    L.hazards.push({ minX: x0, maxX: x1, minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1) });
  };
  const HZ = ST.hazard || STYLES.playground.hazard; L.hazardMsg = HZ.msg;
  const hazardMat = new THREE.MeshStandardMaterial({ color: HZ.color, emissive: HZ.emissive, emissiveIntensity: HZ.ei, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.88 }); waterize(hazardMat); // animated ripples + shimmer (fx.js)
  L.anims.push(t => { hazardMat.emissiveIntensity = HZ.ei * (0.8 + Math.sin(t * 2.2) * 0.2); });
  const WS = ST.wisp; const heartGlow = ST.heart.glow;
  const wispCoreMat = new THREE.MeshStandardMaterial({ color: WS.core, emissive: WS.emissive, emissiveIntensity: 2.4, roughness: 0.2, flatShading: true });
  api.heartSlot = (x, y, z, w = 1) => L.heartSlots.push({ p: new THREE.Vector3(x, y, z), w });
  api.hiddenSlot = (x, y, z) => { L.hiddenSlots.push(new THREE.Vector3(x, y, z)); };
  api.hiddenSlotMaybe = (x, z) => { if (Math.abs(x) < api.CW - 2.6) api.hiddenSlot(x, 0, z); };
  api.heart = (x, y, z) => { const h = makeBrokenHeart(heartMat, heartGlow); h.position.set(x, y, z); add(h); L.hearts.push({ obj: h, base: y, taken: false }); };
  api.wisp = (x, y, z, r = 1.5, speed = 1, arena = null) => {
    const g = new THREE.Group();
    const core = new THREE.Mesh(wispGeo(WS.geo), wispCoreMat);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: WS.halo, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.setScalar(2);
    const useFace = WS.face && TEX.wisp;
    const face = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.wisp || null, color: WS.face ? 0xffffff : WS.halo, transparent: true, depthWrite: false, opacity: useFace ? 1 : 0 })); face.scale.setScalar(1.5);
    if (useFace) core.scale.setScalar(0.55);
    g.add(core, spark, halo, face);
    if (WS.drip) { const dr = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 5), wispCoreMat); dr.rotation.x = Math.PI; dr.position.y = -0.42; g.add(dr); }
    if (WS.glitch) { const sh = new THREE.Mesh(UNIT, new THREE.MeshBasicMaterial({ color: WS.halo, wireframe: true })); sh.scale.setScalar(0.7); g.add(sh); L.anims.push(t => { sh.visible = Math.sin(t * 23 + x) > 0.3; sh.position.x = Math.sin(t * 40) * 0.08; }); }
    g.position.set(x, y, z); add(g);
    const w = { obj: g, core, spark, face, home: new THREE.Vector3(x, y, z), r, speed, phase: rng() * 6, alive: true, dying: 0, arena };
    L.wisps.push(w); return w;
  };
  api.pack = (x, y, z) => { const p = makeHealthPack(); p.position.set(x, y, z); add(p); L.packs.push({ obj: p, base: y, taken: false }); };
  api.bar = (a, b, c = pal[1]) => { // monkey bars between a and b (same height)
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); const dir = B.clone().sub(A).normalize(); const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(0.5);
    const bm = neon(c, 1.8), rm = neon(pal[0], 1.3);
    for (const s of [-1, 1]) { const o = side.clone().multiplyScalar(s); api.tube([A.x + o.x, A.y, A.z + o.z], [B.x + o.x, B.y, B.z + o.z], 0.05, bm); api.tube([A.x + o.x, A.y, A.z + o.z], [A.x + o.x, A.y - 5, A.z + o.z], 0.06, bm); api.tube([B.x + o.x, B.y, B.z + o.z], [B.x + o.x, B.y - 5, B.z + o.z], 0.06, bm); }
    const len = A.distanceTo(B); for (let t = 0; t <= len; t += 0.7) { const p = A.clone().addScaledVector(dir, t); api.tube([p.x - side.x, p.y, p.z - side.z], [p.x + side.x, p.y, p.z + side.z], 0.035, rm); }
    L.bars.push({ a: A, b: B });
  };
  api.mover = (x, y, z, ax, amp, spd, c = pal[1], w = 2.4) => {
    const m = api.box(x, y - 0.35, z, w, 0.35, w); const t = api.trim(x, y, z, w, w, c);
    const col = L.colliders[L.colliders.length - 1];
    const mv = { m, t, col, w, base: new THREE.Vector3(x, y, z), ax, amp, spd, delta: new THREE.Vector3(), ph: rng() * 6 }; col.mover = mv; L.movers.push(mv); return mv;
  };
  api.ramp = (x, z0, z1, y0, y1, c = pal[0]) => {
    const len = Math.hypot(z0 - z1, y0 - y1);
    const r = new THREE.Mesh(UNIT, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.35, metalness: 0.3, roughness: 0.3, map: TEX.metal || null }));
    r.scale.set(1.6, 0.12, len); r.position.set(x, (y0 + y1) / 2 - 0.06, (z0 + z1) / 2); r.rotation.x = -Math.atan2(y0 - y1, z0 - z1); r.castShadow = r.receiveShadow = true; add(r);
    for (const sx of [-0.8, 0.8]) api.tube([x + sx, y0 + 0.35, z0], [x + sx, y1 + 0.35, z1], 0.05, neon(pal[1], 3));
    L.ramps.push({ minX: x - 0.8, maxX: x + 0.8, z0, z1, y0, y1 });
  };
  // puzzle pieces
  api.gate = (x, z, w = 8, kind = 'switch', need = 1, id = 0) => {
    const c = kind === 'key' ? 0xffd23a : kind === 'arena' ? 0xff3a5a : pal[2];
    const m = api.box(x, 0, z, w, 4, 0.5, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.2, transparent: true, opacity: 0.55, roughness: 0.2 }));
    const col = L.colliders[L.colliders.length - 1];
    const g = { m, col, kind, need, id, open: false, t: 0, z, label: null };
    // high floor for void worlds so the gate stands on something
    L.gates.push(g); return g;
  };
  api.sw = (x, y, z, gateId) => {
    const base = new THREE.Mesh(CYL, new THREE.MeshStandardMaterial({ color: 0x222233, metalness: 0.6, roughness: 0.3 })); base.scale.set(0.8, 0.12, 0.8); base.position.set(x, y + 0.06, z); add(base);
    const pad = new THREE.Mesh(CYL, neon(pal[2], 2)); pad.scale.set(0.6, 0.1, 0.6); pad.position.set(x, y + 0.16, z); add(pad);
    L.switches.push({ pos: new THREE.Vector3(x, y, z), pad, gateId, on: false });
  };
  api.key = (x, y, z) => {
    const g = new THREE.Group(); const m = neon(0xffd23a, 2.5);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 16), m); ring.position.y = 0.35; g.add(ring);
    const shaft = new THREE.Mesh(UNIT, m); shaft.scale.set(0.06, 0.4, 0.06); shaft.position.y = 0.0; g.add(shaft);
    const tooth = new THREE.Mesh(UNIT, m); tooth.scale.set(0.14, 0.06, 0.06); tooth.position.set(0.07, -0.12, 0); g.add(tooth);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), color: 0xffd23a, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })); glow.scale.setScalar(1.3); glow.position.y = 0.15; g.add(glow);
    g.position.set(x, y + 0.4, z); add(g); L.keys.push({ obj: g, base: y + 0.4, taken: false });
  };
  api.checkpoint = (x, z, y = 0) => {
    const post = new THREE.Mesh(CYL, new THREE.MeshStandardMaterial({ color: 0x222230, metalness: 0.7, roughness: 0.3 })); post.scale.set(0.06, 2.2, 0.06); post.position.set(x, y + 1.1, z); add(post);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 8), new THREE.MeshStandardMaterial({ color: 0x555566, emissive: 0x333344, emissiveIntensity: 1 })); lamp.position.set(x, y + 2.3, z); add(lamp);
    L.checkpoints.push({ pos: new THREE.Vector3(x + 1, y, z), z, lamp, active: false });
  };
  api.exit = (x, z, y = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z); add(g);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.14, 10, 48), neon(pal[0], 3.2)); ring.position.y = 2.1; g.add(ring);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.05, 6, 48), neon(pal[1], 3)); ring2.position.y = 2.1; g.add(ring2);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.45, 32), new THREE.MeshBasicMaterial({ color: pal[2], transparent: true, opacity: 0.35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); disc.position.y = 2.1; g.add(disc);
    L.exit = { pos: new THREE.Vector3(x, y, z), g, ring, ring2 };
    L.anims.push(t => { ring.rotation.z = t; ring2.rotation.z = -t * 1.6; disc.material.opacity = 0.3 + Math.sin(t * 3) * 0.1; });
  };
  api.sign = (text, color, x, y, z, w = 8, ry = 0) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: signTexture(text, color), transparent: true, toneMapped: false, side: THREE.DoubleSide })); s.position.set(x, y, z); s.rotation.y = ry; return add(s); };
  // glowing rail (void worlds): a visible rail at hip height plus a tall invisible collider, so nobody walks (or hops) off the edge
  const railMat = () => neon(pal[1], 1.6);
  api.railVisual = (x, z0, z1) => { const zz0 = Math.max(z0, z1), zz1 = Math.min(z0, z1); api.tube([x, 1.0, zz0], [x, 1.0, zz1], 0.05, railMat()); api.tube([x, 0.5, zz0], [x, 0.5, zz1], 0.03, railMat());
    for (let t = zz0; t >= zz1; t -= 6) api.tube([x, 0, t], [x, 1.05, t], 0.06, railMat()); };
  api.edgeRail = (x0, x1, z, gaps = []) => { let a = x0; const segs = []; for (const [g0, g1] of [...gaps].sort((p, q) => p[0] - q[0])) { if (g0 > a) segs.push([a, g0]); a = Math.max(a, g1); } if (a < x1) segs.push([a, x1]);
    for (const [s0, s1] of segs) { if (s1 - s0 < 0.05) continue; api.tube([s0, 1.0, z], [s1, 1.0, z], 0.05, railMat()); L.colliders.push({ min: new THREE.Vector3(s0, 0, z - 0.1), max: new THREE.Vector3(s1, 3, z + 0.1), rail: true }); } };
  api.sideWalls = (z0, z1, W = api.CW, only = 0) => { // themed boundaries along a stretch (rails on void worlds); only = -1 / 1 for one side
    const len = Math.abs(z1 - z0), cz = (z0 + z1) / 2;
    if (theme.ground === 'void') { for (const s of [-1, 1]) { if (only && s !== only) continue; api.railVisual(s * W, z0, z1); L.colliders.push({ min: new THREE.Vector3(s * W - 0.1, 0, Math.min(z0, z1)), max: new THREE.Vector3(s * W + 0.1, 3, Math.max(z0, z1)), rail: true }); } return; }
    for (const s of [-1, 1]) { if (only && s !== only) continue;
      const m = api.box(s * W, 0, cz, 1, 5, len, wallMat);
      const uv = m.geometry; // shared unit geometry: use texture repeat via clone material per length bucket
      m.material = wallMatFor(len);
    }
  };
  const wallMats = {};
  const wallMatFor = (len) => { const k = Math.max(1, Math.round(len / 5)); if (!wallMats[k]) { const t = wallTex.clone(); t.needsUpdate = true; t.repeat.set(k, 1.25); wallMats[k] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, color: wallMat.color }); } return wallMats[k]; };
  api.wallMat = (len) => wallMatFor(len);
  api.ground = (z0, z1, w = api.CW) => api.floor(-w, w, z0, z1);
  // puzzle pieces for the adventure chunks: pressure plates, levers and rotating statues all count as "switches" for a gate
  api.plate = (x, z, gateId) => api.sw(x, 0, z, gateId);
  api.lever = (x, z, gateId) => {
    const post = new THREE.Mesh(UNIT, new THREE.MeshStandardMaterial({ color: 0x2a2233, metalness: 0.6, roughness: 0.4 })); post.scale.set(0.5, 1.1, 0.5); post.position.set(x, 0.55, z); add(post);
    L.colliders.push({ min: new THREE.Vector3(x - 0.25, 0, z - 0.25), max: new THREE.Vector3(x + 0.25, 1.1, z + 0.25), mesh: post });
    const piv = new THREE.Group(); piv.position.set(x, 1.1, z); add(piv);
    const arm = new THREE.Mesh(CYL, neon(0xffd23a, 1.4)); arm.scale.set(0.05, 0.8, 0.05); arm.position.y = 0.4; piv.add(arm); piv.rotation.x = -0.7;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), neon(pal[0], 2.4)); knob.position.y = 0.8; piv.add(knob);
    const sw = { pos: new THREE.Vector3(x, 0, z), pad: knob, gateId, on: false, lever: true }; L.switches.push(sw);
    L.acts.push({ pos: new THREE.Vector3(x, 0, z), r: 1.9, label: 'PULL THE LEVER', used: false, fn: () => { if (sw.on) return null; sw.on = true; piv.rotation.x = 0.7; knob.material = neon(0x2aff8a, 2.6); const left = L.switches.filter(o => o.gateId === gateId && !o.on).length; return left ? `Clunk. ${left} more to go.` : 'Clunk. Somewhere a gate grinds open.'; } });
    return sw;
  };
  api.statue = (x, z, gateId, rot) => { // a guardian statue on a pedestal: E turns it 90 degrees; it counts once it faces the door (-z)
    const ped = api.box(x, 0, z, 1.4, 0.6, 1.4, ruinMatSimple());
    const g = new THREE.Group(); g.position.set(x, 0.6, z); add(g);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.5, 8), ruinMatSimple()); body.position.y = 0.75; g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), ruinMatSimple()); head.position.y = 1.7; g.add(head);
    const eyes = new THREE.Mesh(UNIT, neon(0xffd23a, 2.4)); eyes.scale.set(0.3, 0.06, 0.06); eyes.position.set(0, 1.74, -0.24); g.add(eyes);
    const arm = new THREE.Mesh(UNIT, ruinMatSimple()); arm.scale.set(0.14, 0.14, 0.7); arm.position.set(0.3, 1.1, -0.35); g.add(arm);
    const sw = { pos: new THREE.Vector3(x, 0, z), pad: eyes, gateId, on: false, statue: true, rot: rot % 4, obj: g };
    const set = () => { g.rotation.y = -sw.rot * Math.PI / 2; sw.on = sw.rot === 0; eyes.material = neon(sw.on ? 0x2aff8a : 0xffd23a, 2.4); }; set(); L.switches.push(sw);
    const a = { pos: new THREE.Vector3(x, 0, z), r: 2.1, label: 'TURN THE STATUE', used: false, repeat: true, fn: () => { sw.rot = (sw.rot + 1) % 4; set(); const left = L.switches.filter(o => o.gateId === gateId && !o.on).length; return sw.on ? (left ? `It faces the door. ${left} still look away.` : 'Every statue faces the door. The gate opens!') : 'The stone grinds round.'; } };
    L.acts.push(a); return sw;
  };
  const _rms = {}; const ruinMatSimple = () => _rms.m || (_rms.m = new THREE.MeshStandardMaterial({ color: new THREE.Color(theme.groundTint).lerp(new THREE.Color(0xb0a89a), 0.6), roughness: 0.9, flatShading: true }));
  api.npcSpot = (x, z, face = 0, role = '') => L.npcSpots.push({ x, z, face, role });
  api.camp = (x, z, r, n) => { const id = 100 + L.camps.length; L.camps.push({ x, z, r, n, id }); return id; };
  api.obelisk = (x, z, c, y = 0) => { // a glowing landmark with a floating ring; touching it (E) reads a line and reveals the level's chests
    const glow = neon(c, 2.2); const h = 4.2 + rng() * 2;
    const ob = new THREE.Mesh(UNIT, glow); ob.scale.set(0.9, h, 0.9); ob.position.set(x, y + h / 2, z); ob.rotation.y = Math.PI / 4; add(ob);
    if (y < 0.5) L.colliders.push({ min: new THREE.Vector3(x - 0.6, 0, z - 0.6), max: new THREE.Vector3(x + 0.6, h, z + 0.6), mesh: ob });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 6, 28), glow); ring.position.set(x, y + h + 1.6, z); ring.userData.spin = 0.6 + rng(); add(ring); L.spinners.push(ring);
    if (y < 0.5) L.acts.push({ pos: new THREE.Vector3(x, 0, z), r: 2.2, label: 'TOUCH THE OBELISK', used: false, obelisk: true, fn: () => (L.onObelisk ? L.onObelisk() : 'The stone hums.') });
  };
  api.decor = (z0, z1) => decorate(api, theme, z0, z1, add, neon, M, Q);
  api.arena = (cz, radius = 19) => buildArena(api, add, neon, cz, radius, floorMat, theme, ST);

  // ---------------- content ----------------
  if (n === 0) training(api);
  else if (n === 1) level1(api);
  else generate(api, n);

  // finalize hearts: choose 20 slots spread along the level (deterministic)
  if (n >= 1) {
    const slots = L.heartSlots.slice().sort((a, b) => b.p.z - a.p.z);
    const want = 20 - L.hearts.length;
    if (slots.length) {
      for (let i = 0; i < want; i++) { const s = slots[Math.min(slots.length - 1, Math.floor((i + rng() * 0.8) * slots.length / want))]; api.heart(s.p.x + (L.hearts.some(h => h.obj.position.distanceTo(s.p) < 0.5) ? (i % 2 ? 0.9 : -0.9) : 0), s.p.y, s.p.z); }
    }
  }
  // cat mission
  const types = ['kittens', 'notes', 'crowns'];
  const mType = n <= 1 ? 'kittens' : types[(n + worldOf(n)) % 3];
  const mN = mType === 'notes' ? 5 : 3;
  L.mission = { type: mType, n: Math.min(mN, L.hiddenSlots.length), got: 0 };
  const hs = L.hiddenSlots.slice();
  for (let i = 0; i < L.mission.n; i++) { const k = Math.floor(rng() * hs.length); const p = hs.splice(k, 1)[0]; const it = makeCatItem(mType); it.position.copy(p); add(it); L.catItems.push({ obj: it, base: p.y, taken: false }); }

  // ground plane (solid worlds) sized to the level
  const zLen = L.maxZ - L.minZ + 60, zMid = (L.maxZ + L.minZ) / 2;
  if (theme.ground !== 'void') {
    const gw = 72;
    const GR = ST.ground || {}; const reflect = Q.reflections && GR.reflect;
    if (reflect) {
      const refl = new Reflector(new THREE.PlaneGeometry(gw, zLen), { textureWidth: 512, textureHeight: 512, color: 0x55556a });
      refl.rotation.x = -Math.PI / 2; refl.position.set(0, -0.005, zMid); add(refl); L.reflector = refl;
    }
    const gm = new THREE.MeshStandardMaterial({ color: GR.tint ?? theme.groundTint, roughness: GR.rough ?? 0.25, metalness: GR.metal ?? 0.6, envMapIntensity: 1.2, transparent: !!reflect, opacity: reflect ? 0.8 : 1 });
    const gtex = styleTex(GR.tex || 'asphalt', TEX);
    if (gtex) { const t = gtex.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; const rp = GR.rep || 5; t.repeat.set(gw / rp, zLen / rp); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; gm.map = t; }
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(gw, zLen), gm); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, zMid); ground.receiveShadow = true; add(ground);
    L.groundMat = gm;
  }
  // a few point lights along the level
  const nl = Q.low ? 2 : 4;
  for (let i = 0; i < nl; i++) { const l = new THREE.PointLight(pal[i % pal.length], 40 * (ST.lights ?? 1), 32, 2); l.position.set(0, 6, L.maxZ - (i + 0.5) * (L.maxZ - L.minZ) / nl); add(l); }
  if (theme.rain) L.rain = makeRain(add, Q);
  L.ambient = makeAmbient(add, ST.ambient, Q, glowTexture());
  if (ST.lightning) { // rain world: distant lightning flashes
    const fl = new THREE.DirectionalLight(0xc8d8ff, 0); fl.position.set(-20, 40, (L.minZ + L.maxZ) / 2); add(fl); let next = 4;
    L.anims.push((t, dt) => { next -= dt || 0; if (next <= 0) { next = 5 + Math.random() * 7; fl.userData.t = 0.35; } if (fl.userData.t > 0) { fl.userData.t -= dt || 0; fl.intensity = (Math.sin(fl.userData.t * 60) > 0 ? 3.5 : 0.4) * (fl.userData.t / 0.35); } else fl.intensity = 0; });
  }
  if (ST.ceiling) { // underground: a rock ceiling closes the cave in
    const c = new THREE.Mesh(new THREE.PlaneGeometry(72, zLen), new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 1, side: THREE.DoubleSide, map: styleTex('cave', TEX) })); c.rotation.x = Math.PI / 2; c.position.set(0, 15, zMid); add(c);
  }

  L.update = (t, dt, camPos) => {
    for (const sp of L.spinners) { sp.rotation.y += dt * sp.userData.spin; sp.rotation.x = Math.sin(t * 0.7) * 0.3; }
    for (const s of L.swings) s.piv.rotation.z = Math.sin(t * 1.6 + s.ph) * 0.45;
    for (const mv of L.movers) {
      const off = Math.sin(t * mv.spd + mv.ph) * mv.amp; const np = mv.base.clone(); np[mv.ax] += off;
      const old = mv.m.position.clone(); mv.m.position.set(np.x, np.y - 0.175, np.z); mv.t.position.set(np.x, np.y - 0.02, np.z);
      mv.delta.copy(mv.m.position).sub(old);
      mv.col.min.set(np.x - mv.w / 2, np.y - 0.35, np.z - mv.w / 2); mv.col.max.set(np.x + mv.w / 2, np.y, np.z + mv.w / 2);
    }
    for (const g of L.gates) if (g.open && g.t < 1) { g.t = Math.min(1, g.t + dt * 1.5); g.m.position.y = 2 - g.t * 4.2; g.m.material.opacity = 0.55 * (1 - g.t); }
    for (const a of L.anims) a(t, dt);
    if (L.rain && camPos) L.rain.update(dt, camPos);
    if (L.ambient && camPos) L.ambient.update(t, dt, camPos);
  };
  L.dispose = () => {
    scene.remove(root);
    const keep = new Set([UNIT, CYL, ...SHARED_GEOS, ...WISP_GEOS(), ...(_heartGeo || [])]);
    root.traverse(o => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); });
    if (L.reflector) L.reflector.dispose?.();
  };
  return L;
}

// ---------------- rain ----------------
function makeRain(add, Q) {
  const N = Q.low ? 600 : 1600; const pos = new Float32Array(N * 6);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const drops = []; for (let i = 0; i < N; i++) drops.push([Math.random() * 40 - 20, Math.random() * 20, Math.random() * 40 - 20]);
  const lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x9ab8ff, transparent: true, opacity: 0.45 })); lines.frustumCulled = false; add(lines);
  return { update(dt, c) {
    for (let i = 0; i < N; i++) { const d = drops[i]; d[1] -= dt * 22; if (d[1] < 0) { d[1] += 20; d[0] = Math.random() * 40 - 20; d[2] = Math.random() * 40 - 20; }
      const x = c.x + d[0], y = d[1], z = c.z + d[2]; pos.set([x, y, z, x + 0.05, y + 0.6, z], i * 6); }
    geo.attributes.position.needsUpdate = true; } };
}

// ---------------- decoration per theme (no colliders, outside the path) ----------------
function decorate(api, theme, z0, z1, add, neon, M, Q) {
  const { rng } = api; const kind = theme.decor; const len = Math.abs(z1 - z0);
  const count = Math.max(1, Math.round(len / (Q.low ? 11 : 6)));
  for (let i = 0; i < count; i++) {
    const z = z0 - (i + rng()) * len / count, s = rng() < 0.5 ? -1 : 1, x = s * (api.CW + 2.5 + rng() * 6);
    decorPiece(api, kind, x, z, s, i, add, neon, M);
  }
}

// ---------------- boss arena ----------------
function buildArena(api, add, neon, cz, R, floorMat, theme, ST) {
  const { L, pal } = api; const C = new THREE.Vector3(0, 0, cz);
  if (theme.ground === 'void') { const f = new THREE.Mesh(new THREE.CylinderGeometry(R + 1, R + 0.5, 1, 48), floorMat); f.position.set(0, -0.5, cz); add(f); L.colliders.push({ min: new THREE.Vector3(-R - 1, -1, cz - R - 1), max: new THREE.Vector3(R + 1, 0, cz + R + 1), mesh: f }); }
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R + 1, 64), new THREE.MeshStandardMaterial({ color: (ST && ST.arena) || 0x0a0614, roughness: 0.2, metalness: 0.6, transparent: true, opacity: 0.85 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.015, cz); floor.receiveShadow = true; add(floor);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.6, 0.12, 8, 96), neon(pal[2], 3)); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.05, cz); add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(6, 0.06, 6, 64), neon(pal[0], 2)); ring2.rotation.x = Math.PI / 2; ring2.position.set(0, 0.04, cz); add(ring2);
  L.anims.push(t => { ring2.rotation.z = t * 0.3; });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; const x = Math.cos(a) * (R + 1.5), z = cz + Math.sin(a) * (R + 1.5); if (z > cz + R - 2) continue; api.tube([x, 0, z], [x, 4 + (i % 3), z], 0.18, neon(pal[i % 3], 3)); }
  const barrier = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.6, R + 0.6, 5, 64, 1, true), new THREE.MeshBasicMaterial({ color: pal[2], transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  barrier.position.set(0, 2.5, cz); add(barrier);
  // girl's cage on a pedestal at the back
  const cage = new THREE.Group(); cage.position.set(0, 1.6, cz - R + 6); add(cage);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; const b = new THREE.Mesh(CYL, L.cageMat); b.scale.set(0.05, 2.6, 0.05); b.position.set(Math.cos(a) * 0.9, 1.3, Math.sin(a) * 0.9); cage.add(b); }
  for (const y of [0, 2.6]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.08, 6, 28), L.cageMat); r.rotation.x = Math.PI / 2; r.position.y = y; cage.add(r); }
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.5, 1.6, 24), new THREE.MeshStandardMaterial({ color: 0x0d0818, metalness: 0.6, roughness: 0.3 })); ped.position.set(0, 0.8, cz - R + 6); add(ped);
  L.colliders.push({ min: new THREE.Vector3(-1.3, 0, cz - R + 4.7), max: new THREE.Vector3(1.3, 1.6, cz - R + 7.3), mesh: ped });
  L.arena = { center: C, radius: R, gateZ: cz + R + 2, barrier, cage, cagePos: cage.position.clone() };
  L.minZ = Math.min(L.minZ, cz - R - 4);
  return L.arena;
}

// ======================================================================
// Level 1 (hand-made): The Neon Playground prologue. An explorable park (no platforming): swings, a carousel and a slide to
// walk around, a fork around the old jungle gym, a footbridge over the shadow stream, a rest stop, then Shadow Man's first test.
function level1(api) {
  const { L, pal } = api; const P = pal; const CW = api.CW;
  L.maxZ = 20; L.chunks = ['park'];
  api.box(0, 0, 16, CW * 2 + 2, 7, 1, api.wallMat(34));
  api.sign('LIL SYNN', '#ff2fa8', 0, 4.6, 15.45, 9, Math.PI); api.sign('BROKEN HEARTS', '#29e0ff', 0, 3.0, 15.45, 7, Math.PI);
  // the park: swings (left), a slide and a carousel (right) to walk around, a sandbox in the middle
  const m = api.neon(P[2], 2); const sx = -8;
  api.tube([sx - 1, 0, 4], [sx, 4, 4], 0.08, m); api.tube([sx + 1, 0, 4], [sx, 4, 4], 0.08, m); api.tube([sx - 1, 0, -2], [sx, 4, -2], 0.08, m); api.tube([sx + 1, 0, -2], [sx, 4, -2], 0.08, m);
  api.tube([sx, 4, 4.2], [sx, 4, -2.2], 0.1, api.neon(P[0], 3));
  for (const z of [2.4, -0.4]) {
    const piv = new THREE.Group(); piv.position.set(sx, 4, z); L.root.add(piv);
    for (const dz of [-0.35, 0.35]) { const c = new THREE.Mesh(CYL, new THREE.MeshStandardMaterial({ color: 0xaaaacc, metalness: 1, roughness: 0.3 })); c.scale.set(0.02, 3.2, 0.02); c.position.set(0, -1.6, dz); piv.add(c); }
    const seat = new THREE.Mesh(UNIT, api.neon(P[1], 2)); seat.scale.set(0.5, 0.06, 0.85); seat.position.y = -3.2; piv.add(seat); L.swings.push({ piv, ph: z });
  }
  api.box(7, 0, 6, 2.2, 2.6, 2.2, undefined); api.trim(7, 2.6, 6, 2.2, 2.2, P[3]); // slide tower (solid, walk around it)
  const slide = new THREE.Mesh(UNIT, api.neon(P[0], 0.6)); slide.scale.set(1.4, 0.12, 5); slide.position.set(7, 1.3, 2.4); slide.rotation.x = -0.5; L.root.add(slide);
  const car = new THREE.Group(); car.position.set(6, 0, -6); L.root.add(car); api.box(6, 0, -6, 1.2, 1.2, 1.2, ruinMat(api)); // carousel hub is solid
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.18, 24), api.neon(P[1], 0.8)); disc.position.y = 0.3; car.add(disc);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const pole = new THREE.Mesh(CYL, api.neon(P[i % 4], 2)); pole.scale.set(0.05, 2.2, 0.05); pole.position.set(Math.cos(a) * 1.9, 1.3, Math.sin(a) * 1.9); car.add(pole); }
  L.anims.push((t) => { car.rotation.y = t * 0.6; });
  const sand = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.1, 20), new THREE.MeshStandardMaterial({ color: 0xc8a870, roughness: 1 })); sand.position.set(-1, 0.05, -4); L.root.add(sand);
  api.heart(7, 1.2, 2); api.heart(sx, 1.2, 1); api.heart(0, 1.0, -4); api.heart(-3, 1.0, -9); api.heart(9, 1.0, -9);
  api.hiddenSlot(-10.5, 0, 6); api.pack(-10, 0.8, -8);
  api.wisp(0, 1.0, -10, 2.0);
  api.sideWalls(16, -12, CW);
  let z = -12;
  z = CHUNKS.fork(api, z); api.sideWalls(-12, z, CW);
  const zr = z; z = CHUNKS.rest(api, z); pocket(api, zr, z, 1);
  const z1 = z; z = CHUNKS.bridge(api, z); api.sideWalls(z1, z, CW);
  const z2 = z; z = CHUNKS.ruins(api, z); api.sideWalls(z2, z, CW);
  // gate + arena (Shadow Man's first test)
  api.ground(z, z - 14); api.sideWalls(z, z - 8, CW); api.checkpoint(-4, z - 3);
  const gm = api.neon(P[0], 3.5); const gz = z - 8;
  api.tube([-5, 0, gz], [-5, 6, gz], 0.15, gm); api.tube([5, 0, gz], [5, 6, gz], 0.15, gm); api.tube([-5, 6, gz], [5, 6, gz], 0.15, gm);
  api.sign('SHADOW ZONE', '#9a4dff', 0, 7.2, gz, 8);
  api.ground(gz, gz - 6, 4.5);
  const R = 19, cz = gz - 6 - R; api.arena(cz, R);
  api.heart(-10, 1.0, cz + 4); api.heart(10, 1.0, cz + 4);
  L.checkpoints.push({ pos: new THREE.Vector3(0, 0, cz + R - 3), z: cz + R, lamp: null, active: false, arena: true });
  L.decorRange = [20, cz - R];
  api.decor(20, gz);
  L.minZ = Math.min(L.minZ, cz - R - 4);
}

// ======================================================================
// Level 0 (hand-made): Training at home. The big wooden house (house.js), its garden, then the meadow course.
// No platforming: every lesson is about exploring, talking, solving and (later) fighting. main.js drives Shadow Man's prompts (TR.list).
function training(api) {
  const { L, pal } = api;
  const lam = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.8, metalness: 0, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, map: o.map || null, transparent: o.op !== undefined, opacity: o.op ?? 1, side: o.side || THREE.FrontSide });
  const deco = (x, y, z, w, h, d, mat) => { const m = new THREE.Mesh(UNIT, mat); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; L.root.add(m); return m; };
  const sign = (t, c, x, y, z, w = 5, ry = 0) => api.sign(t, c, x, y, z, w, ry);
  L.chunks = ['training']; L.flags = {};
  // ---------- the home: the big wooden house (house.js), then the garden in front of the porch
  buildHouse(api); const ZB = HF.Z1, ZF = -4.4;
  const stone = lam(0xc8c0b0, { r: 1 });
  for (let k = 0; k < 5; k++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.06, 10), stone); st.position.set((k % 2 ? 0.25 : -0.25), 0.03, ZF - 0.8 - k * 1.05); st.receiveShadow = true; L.root.add(st); }
  const flowers = [0xff7ab8, 0xffe36a, 0xffffff, 0xb08aff].map(c => lam(c, { r: 0.6, e: 0x111111 }));
  for (const sx of [-1, 1]) { deco(sx * 4.6, 0, ZF - 1.2, 4.4, 0.25, 0.9, lam(0x6a4428)); for (let k = 0; k < 11; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), flowers[k % 4]); f.position.set(sx * 4.6 + (k - 5) * 0.38, 0.42, ZF - 1.2 + ((k * 7) % 3 - 1) * 0.22); L.root.add(f); } }
  // the mailbox holds a letter (first E / tap interaction)
  deco(7.5, 0, ZF - 3, 0.12, 1.1, 0.12, lam(0x7a4a2a)); const box = deco(7.5, 1.1, ZF - 3, 0.35, 0.3, 0.55, lam(0xff7ab8));
  const flag = deco(7.72, 1.25, ZF - 3, 0.04, 0.3, 0.12, lam(0xffd23a));
  L.acts.push({ pos: new THREE.Vector3(7.5, 0, ZF - 3), r: 1.9, label: 'READ THE LETTER', used: false, fn: () => { L.flags.letter = true; flag.rotation.x = 1.2; box.material.emissive && box.material.emissive.set(0x331020); return L.letterText || (L.story && L.story.training && L.story.training.letter) || 'A letter in her handwriting: "Dinner at 7. Wear the shades. I love you, even when you are grumpy."'; } });
  L.maxZ = ZB + 3;
  // hedges all round (the playable lane is x -11..11)
  const hedge = lam(0x3f7a32, { r: 1 });
  for (const sx of [-1, 1]) api.box(sx * 11.5, 0, (ZB + 2 - 138) / 2, 1, 3.4, ZB + 2 + 138, hedge);
  api.box(0, 0, ZB + 2, 24, 3.4, 1, hedge);
  // ---------- the garden: a picket fence with a gate, a bench under an arbor with the garden chest
  const wood = lam(0xf4ead8, { r: 0.6 });
  for (const [x0, x1] of [[-11, -2.6], [2.6, 11]]) { api.box((x0 + x1) / 2, 0, -11, x1 - x0, 0.9, 0.15, wood); for (let x = x0; x <= x1; x += 0.8) deco(x, 0, -11, 0.12, 1.1, 0.12, wood); }
  for (const sx of [-1, 1]) deco(sx * 2.6, 0, -11, 0.25, 1.6, 0.25, wood);
  for (const sx of [-1, 1]) deco(-8 + sx * 1.4, 0, -14, 0.15, 2.6, 0.15, lam(0x6a4428));
  deco(-8, 2.6, -14, 3.2, 0.15, 1.2, lam(0x6a4428)); for (let k = 0; k < 7; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), flowers[k % 4]); f.position.set(-9.5 + k * 0.5, 2.8, -14 + Math.sin(k) * 0.4); L.root.add(f); }
  api.box(-8, 0, -15.3, 2.2, 0.45, 0.6, lam(0x8a5a3a));
  L.houseChests.push(new THREE.Vector3(-8, 0, -13.6));
  // broken hearts she dropped: by the door and across the lawn
  api.heart(3, 1.0, -6.5); api.heart(-3, 1.0, -8);
  api.heart(-2, 1.0, -20); api.heart(2, 1.0, -23); api.heart(0, 1.0, -26); api.heart(-6, 1.0, -41); api.heart(4, 1.0, -58);
  // ---------- the old well behind a hedge spur (follow the quest arrow / mini-map there)
  api.box(-7.75, 0, -32, 7.5, 3.0, 0.9, hedge);
  const well = new THREE.Group(); well.position.set(-8, 0, -38); L.root.add(well);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.9, 16, 1, true), lam(0x9a9088, { r: 1, side: THREE.DoubleSide })); ring.position.y = 0.45; well.add(ring);
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.0, 16), lam(0x3a8ad8, { e: 0x0a3a6a, ei: 0.6 })); water.rotation.x = -Math.PI / 2; water.position.y = 0.3; well.add(water);
  for (const sx of [-1, 1]) { const p = new THREE.Mesh(UNIT, lam(0x6a4428)); p.scale.set(0.15, 2, 0.15); p.position.set(sx * 1.0, 1, 0); well.add(p); }
  const roofW = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.9, 4), lam(0x8a2a1e)); roofW.position.y = 2.4; roofW.rotation.y = Math.PI / 4; well.add(roofW);
  L.colliders.push({ min: new THREE.Vector3(-9.2, 0, -39.2), max: new THREE.Vector3(-6.8, 0.9, -36.8) });
  L.acts.push({ pos: new THREE.Vector3(-8, 0, -36.4), r: 1.8, label: 'LOOK INTO THE WELL', used: false, fn: () => { L.flags.well = true; return 'Coins at the bottom, and two wishes scratched on the stone: "more songs" and "more us".'; } });
  sign('THE OLD WELL', '#3a8ad8', -8, 3.6, -36.2, 4);
  api.hiddenSlot(8, 0, -36);
  // ---------- the Wanderer (an NPC to talk to) and the garden puzzle gate: two stepping stones + a lever
  api.npcSpot(6, -44, Math.PI, 'wanderer');
  const gid = L.gates.length;
  api.plate(-7, -50, gid); api.plate(7, -51, gid); api.lever(-2.5, -53.4, gid);
  const g = api.gate(0, -56, 22, 'switch', 3, gid); g.label = sign('STEP ON BOTH STONES · PULL THE LEVER', '#9a4dff', 0, 4.8, -55.7, 9);
  api.checkpoint(-4, -60); api.pack(4, 0.8, -61);
  // ---------- the stream: walk over the wooden footbridge (no jumping)
  api.hazard(-11, 11, -64, -70);
  api.box(0, 0, -67, 3.6, 0.28, 6.6, lam(0x8a5a3a, { r: 0.85 }));
  for (const sx of [-1, 1]) { api.tube([sx * 1.8, 0.28, -63.8], [sx * 1.8, 1.2, -63.8], 0.05, wood); api.tube([sx * 1.8, 0.28, -70.2], [sx * 1.8, 1.2, -70.2], 0.05, wood); api.tube([sx * 1.8, 1.2, -63.8], [sx * 1.8, 1.2, -70.2], 0.05, wood); L.colliders.push({ min: new THREE.Vector3(sx * 1.8 - 0.08, 0, -70.2), max: new THREE.Vector3(sx * 1.8 + 0.08, 2.6, -63.8) }); }
  sign('THE STREAM', '#3a8ad8', 0, 3.2, -66.5, 4);
  // ---------- the meadow: hotbar, cards, mobs, merchant, gear, and the portal
  sign('HOTBAR', '#c89a1a', 0, 4.6, -80, 5);
  sign('THE MEADOW', '#c8501a', 0, 4.6, -90, 5);
  sign('MERCHANT', '#c89a1a', -5, 3.6, -109.5, 4);
  api.exit(0, -130);
  L.minZ = -138;
  // G: instanced wind grass over the lawn and meadow (MEDIUM+; skips the path, the stream and the paving stones)
  windGrass(L.root, { count: 16000, seed: 5, height: 0.42, base: 0x2e6a26, tip: 0xa8e070, area: (r) => { const x = r() * 21.6 - 10.8, z = -5.2 - r() * 132; if (z < -63.2 && z > -70.8) return null; if (Math.abs(x) < 1.1 && z > -16) return null; return [x, z]; } });
  api.decor(-6, -138);
}

// ======================================================================
// Procedural generator: hand-designed chunk templates assembled with a seeded RNG.
// ADVENTURE, NOT PLATFORMING (Jarred, 2026-12): every chunk is continuous walkable ground (open land, trails, ruins, caves,
// bridges, courtyards, plazas, camps, groves, halls). Nothing has to be jumped. Puzzles are levers, pressure plates and statues;
// hazards are ground zones you walk around (or cross on a bridge). Each chunk takes z (levels run toward -z) and returns the new z.
// Void worlds get solid crystal floors with glowing rails along every edge instead of gaps.
const CHUNKS = {
  meadow(api, z) { // open land: boulders to walk around, tufts, a wisp now and then
    const { r, d, rng, pal } = api; const len = 22; api.ground(z, z - len);
    const stone = ruinMat(api);
    for (let i = 0; i < 5; i++) { const sx = i % 2 ? 1 : -1; const x = sx * r(3, 9.5), zz = z - 3 - i * 4 - r(0, 1.5); const s = r(0.8, 1.6); rock(api, x, zz, s, stone); if (rng() < 0.4) api.hiddenSlotMaybe(x + sx * 1.6, zz); }
    tufts(api, z, z - len, pal[(api.n % 3) + 1]);
    for (let t = 3; t < len; t += 5) api.heartSlot(r(-2, 2), 1, z - t);
    if (d > 0.25 && rng() < 0.6) api.wisp(r(-4, 4), 1.0, z - len / 2, r(1, 2.5), r(0.8, 1.4));
    return z - len;
  },
  trail(api, z) { // a winding stone path between broken pillars and rubble, a ramp up to a lookout ledge with a hidden item
    const { r, d, rng, pal } = api; const len = 24; api.ground(z, z - len);
    const stone = ruinMat(api); let px = 0;
    for (let t = 2; t < len - 1; t += 1.6) { px = Math.max(-4, Math.min(4, px + r(-1.2, 1.2))); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.06, 8), stone); st.position.set(px, 0.03, z - t); st.receiveShadow = true; api.L.root.add(st); if (t % 4.8 < 1.6) api.heartSlot(px, 1, z - t); }
    for (let i = 0; i < 4; i++) { const sx = (i % 2 ? 1 : -1), x = sx * r(5.5, 8.5), zz = z - 3 - i * 5.5 - r(0, 2); const h = r(1.2, 3.4); api.box(x, 0, zz, 0.9, h, 0.9, stone); if (rng() < 0.5) { const top = new THREE.Mesh(UNIT, stone); top.scale.set(0.8, 0.5, 0.8); top.position.set(x + sx * 0.9, 0.25, zz + 0.6); top.rotation.y = r(0, 3); api.L.root.add(top); } }
    for (let i = 0; i < 2; i++) { const x = r(-6, 6), zz = z - 6 - i * 9; api.box(x, 0, zz, r(1.6, 3), r(0.5, 0.9), 0.7, stone); }
    const s = rng() < 0.5 ? -1 : 1, lz = z - len / 2 - 2, lh = 1.4 + d * 0.6;
    api.box(s * 7.5, 0, lz - 2, 3.4, lh, 3.4, stone); api.trim(s * 7.5, lh, lz - 2, 3.4, 3.4, pal[3]);
    api.ramp(s * 7.5, lz + 2.6, lz - 0.3, 0.02, lh, pal[0]);
    api.L.lookouts.push({ x0: s * 7.5 - 1.7, x1: s * 7.5 + 1.7, z0: lz - 3.7, z1: lz - 0.3, top: lh, foot: [s * 7.5, lz + 3.2] });
    api.heartSlot(s * 7.5, lh + 0.9, lz - 2); api.hiddenSlot(s * 7.5, lh, lz - 2.6);
    if (d > 0.3 && rng() < 0.6) api.wisp(r(-4, 4), 1.1, z - len * 0.7, 2, 1.0);
    return z - len;
  },
  ruins(api, z) { // a ruined courtyard: an archway over the path and two walled alcoves (one holds a chest)
    const { r, d, rng } = api; const len = 26; api.ground(z, z - len);
    const stone = ruinMat(api); const cz = z - len / 2;
    for (const sx of [-1.8, 1.8]) api.box(sx, 0, cz, 0.9, 3.6, 0.9, stone);
    const lintel = new THREE.Mesh(UNIT, stone); lintel.scale.set(4.6, 0.6, 1.0); lintel.position.set(0, 3.9, cz); lintel.castShadow = true; api.L.root.add(lintel);
    for (const sd of [-1, 1]) {
      const ax = sd * 8, az = cz + sd * 4; const wh = 2.2 - rng() * 0.6;
      api.box(ax + sd * 2.2, 0, az, 0.6, wh, 5, stone); api.box(ax, 0, az - 2.5, 5, wh * 0.8, 0.6, stone); api.box(ax, 0, az + 2.5, 5, wh * 0.9, 0.6, stone);
      api.heartSlot(ax, 1, az); if (sd < 0 || rng() < 0.4) api.L.pockets.push({ x: ax + sd * 0.8, y: 0, z: az, s: sd });
    }
    for (let i = 0; i < 3; i++) { const x = r(-5, 5), zz = z - 3 - rng() * (len - 6); if (Math.abs(zz - cz) < 2) continue; const rb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.5, 0), stone); rb.position.set(x, 0.3, zz); rb.scale.set(r(0.8, 1.6), r(0.6, 1), r(0.8, 1.6)); api.L.root.add(rb); }
    api.heartSlot(0, 1, cz + 3); api.heartSlot(0, 1, cz - 3); api.hiddenSlot(api.pick([-1, 1]) * 4, 0, cz - 1.5);
    if (d > 0.45) api.pack(r(-3, 3), 0.8, z - len + 4);
    return z - len;
  },
  bridge(api, z) { // a river / lava fissure / data stream crossed on wide walkable bridges with rails (no jumping)
    const { r, d, rng, pal } = api; const CW = api.CW; const span = 8 + d * 5; api.ground(z, z - 3);
    const z0 = z - 3, z1 = z0 - span; const cz = (z0 + z1) / 2;
    api.hazard(-CW, CW, z0, z1);
    const wood = api.theme.ground === 'void' ? api.neon(pal[2], 0.5) : new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.85 });
    const spots = [0]; if (rng() < 0.45 + d * 0.3) spots.push((rng() < 0.5 ? -1 : 1) * r(6.5, 8.5)); // sometimes a second crossing to the side
    for (const bx of spots) { const bw = bx === 0 ? 3.6 : 2.4;
      api.box(bx, 0, cz, bw, 0.28, span + 0.6, wood); // deck top 0.28: a plain step up, no jump
      for (const sx of [-1, 1]) { const x = bx + sx * bw / 2; api.tube([x, 1.15, z0], [x, 1.15, z1], 0.05, wood); for (let t = 0; t <= span; t += 2.2) api.tube([x, 0.28, z0 - t], [x, 1.15, z0 - t], 0.05, wood);
        api.L.colliders.push({ min: new THREE.Vector3(x - 0.08, 0, z1 - 0.3), max: new THREE.Vector3(x + 0.08, 3, z0 + 0.3), rail: true }); }
      for (let t = 1.5; t < span; t += 3) api.heartSlot(bx, 1.1, z0 - t);
    }
    if (api.theme.ground === 'void') for (const zz of [z0, z1]) api.edgeRail(-CW, CW, zz, spots.map(b => [b - (b === 0 ? 1.8 : 1.2), b + (b === 0 ? 1.8 : 1.2)]));
    if (d > 0.35) api.wisp(r(-1, 1), 1.3, cz, 1.2, 1.2);
    api.ground(z1, z1 - 4);
    return z1 - 4;
  },
  cave(api, z) { // a canyon / cave passage: close walls, boulders, a side niche with a chest
    const { r, d, rng } = api; const len = 22; api.ground(z, z - len);
    const stone = ruinMat(api, 0.75); const s = rng() < 0.5 ? -1 : 1; const nz = z - len / 2;
    for (const sd of [-1, 1]) {
      // walls stop 3 m short of each end so the space behind them is never sealed off (cat items and chests can land there)
      if (sd === s) { const a0 = z - 3, a1 = nz + 1.6, b0 = nz - 1.6, b1 = z - len + 3; api.box(sd * 4.8, 0, (a0 + a1) / 2, 1, 4.2, a0 - a1, stone); api.box(sd * 4.8, 0, (b0 + b1) / 2, 1, 4.2, b0 - b1, stone);
        api.box(sd * 8.6, 0, nz, 1, 3.6, 4.2, stone); api.box(sd * 6.7, 0, nz + 2.2, 3.8, 3.6, 0.6, stone); api.box(sd * 6.7, 0, nz - 2.2, 3.8, 3.6, 0.6, stone);
        api.L.pockets.push({ x: sd * 7, y: 0, z: nz, s: sd }); api.heartSlot(sd * 6.6, 1, nz + 1); }
      else api.box(sd * 4.8, 0, z - len / 2, 1, 4.2, len - 6, stone);
    }
    for (let i = 0; i < 3; i++) { const x = r(-2.6, 2.6), zz = z - 4 - i * 6; if (Math.abs(x) > 1.2) api.box(x, 0, zz, 1.1, r(0.6, 1.1), 1.1, stone); api.heartSlot(-x * 0.5, 1, zz - 2.5); }
    api.hiddenSlot(-s * 3.4, 0, z - len + 3);
    if (d > 0.25) api.wisp(0, 1.2, z - len * 0.65, 1.2, 1.1);
    return z - len;
  },
  fork(api, z) { // a hub: a long ridge splits the way into two branches with different things in them, then they meet again
    const { r, d, rng, pal } = api; const len = 36; api.ground(z, z - len);
    const stone = ruinMat(api, 0.85); const za = z - 6, zb = z - 30;
    api.box(0, 0, (za + zb) / 2, 5, 3.4, za - zb, stone); api.trim(0, 3.4, (za + zb) / 2, 5, za - zb, pal[2]);
    api.obelisk(0, (za + zb) / 2, pal[api.n % pal.length], 3.4);
    const kinds = ['camp', 'vault', 'cache']; const a = kinds[Math.floor(rng() * 3)]; let b = kinds[Math.floor(rng() * 3)]; if (b === a) b = kinds[(kinds.indexOf(a) + 1) % 3];
    [[-1, a], [1, b]].forEach(([s, k]) => {
      const bx = s * 7.6, mz = (za + zb) / 2;
      if (k === 'camp') { campProps(api, bx, mz, 3.2); api.camp(bx, mz, 3.4, 2 + Math.round(d * 2)); api.heartSlot(bx, 1, mz + 5); }
      else if (k === 'vault') { // a small walled vault at the far end of the branch: a lever on the ridge opens it, a chest waits inside
        const vz = zb + 1, x0 = s * 7.2, x1 = s * (api.CW - 0.5); const cx = (x0 + x1) / 2, w = Math.abs(x1 - x0);
        api.box(cx, 0, vz - 4, w, 3, 0.5, stone); api.box(x0, 0, vz - 2, 0.5, 3, 4, stone);
        const id = api.L.gates.length; api.lever(s * 2.9, mz, id, 'side'); const gg = api.gate(cx, vz, w, 'switch', 1, id); gg.small = true;
        api.L.pockets.push({ x: cx, y: 0, z: vz - 2, s, vault: true }); api.heartSlot(cx, 1, vz + 2);
      } else { // a quiet cache: a ring of stones with hearts and a hidden thing
        for (let i = 0; i < 6; i++) { const an = i / 6 * Math.PI * 2; rock(api, bx + Math.cos(an) * 3, mz + Math.sin(an) * 3, 0.5, stone, true); }
        api.heartSlot(bx, 1, mz); api.heartSlot(bx, 1, mz - 1.5); api.hiddenSlot(bx + s * 1, 0, mz + 1); api.L.memorySpots.push({ x: bx, z: mz + 1.2 });
      }
      for (let t = 2; t < 22; t += 7) api.heartSlot(bx, 1, za - t);
    });
    api.npcSpot(r(-4, 4), zb - 3, 0);
    return z - len;
  },
  plaza(api, z) { // a little town square: a fountain to walk round, stalls, houses along the edges (one you can walk into)
    const { r, d, rng, pal } = api; const CW = api.CW; const len = 32; api.ground(z, z - len);
    const cz = z - len / 2; const stone = ruinMat(api); const wall = api.wallMat(6);
    const tiles = new THREE.Mesh(new THREE.CircleGeometry(9, 40), new THREE.MeshStandardMaterial({ color: new THREE.Color(api.theme.groundTint).lerp(new THREE.Color(0xd8c8b0), 0.4), roughness: 0.9 })); tiles.rotation.x = -Math.PI / 2; tiles.position.set(0, 0.012, cz); api.L.root.add(tiles);
    // fountain
    const f = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.7, 24), stone); f.position.set(0, 0.35, cz); api.L.root.add(f);
    const w = new THREE.Mesh(new THREE.CircleGeometry(1.9, 24), api.neon(pal[1], 0.9)); w.rotation.x = -Math.PI / 2; w.position.set(0, 0.68, cz); api.L.root.add(w);
    const sp = new THREE.Mesh(CYL, stone); sp.scale.set(0.3, 2.2, 0.3); sp.position.set(0, 1.1, cz); api.L.root.add(sp);
    api.L.colliders.push({ min: new THREE.Vector3(-2.1, 0, cz - 2.1), max: new THREE.Vector3(2.1, 0.7, cz + 2.1), mesh: f });
    api.L.anims.push(t => { w.material.emissiveIntensity = 0.7 + Math.sin(t * 2) * 0.2; });
    // houses: one per side, the doorway faces the square; one of them holds a chest
    const inside = rng() < 0.5 ? -1 : 1;
    for (const s of [-1, 1]) { const hz = cz + s * 6; const x0 = s * 7, x1 = s * (CW - 0.5); const cx = (x0 + x1) / 2, hw = Math.abs(x1 - x0), hd = 6;
      api.box(cx, 0, hz - hd / 2, hw, 3.2, 0.4, wall); api.box(cx, 0, hz + hd / 2, hw, 3.2, 0.4, wall); // back & front
      api.box(x0, 0, hz - 1.6, 0.4, 3.2, hd - 3.2 + 0.4, wall); api.box(x0, 0, hz + 2.6, 0.4, 3.2, 0.8, wall); // doorway gap on the square side
      const roof = new THREE.Mesh(new THREE.ConeGeometry(hw * 0.78, 1.6, 4), new THREE.MeshStandardMaterial({ color: pal[0], roughness: 0.8, emissive: pal[0], emissiveIntensity: 0.15 })); roof.position.set(cx, 4.0, hz); roof.rotation.y = Math.PI / 4; roof.scale.z = hd / hw; api.L.root.add(roof);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), api.neon(0xffd27a, 2.5)); lamp.position.set(x0 - s * 0.3, 2.6, hz + 1.6); api.L.root.add(lamp);
      if (s === inside) { api.L.pockets.push({ x: cx + s * 0.6, y: 0, z: hz - 1, s, inside: true }); api.heartSlot(cx, 1, hz + 1); }
      else api.hiddenSlot(cx, 0, hz);
    }
    // market stalls (solid counters, cloth canopies)
    for (const s of [-1, 1]) { const sx = s * 4.6, sz = cz - s * 8; api.box(sx, 0, sz, 2.4, 0.9, 1, stone);
      const cl = new THREE.Mesh(UNIT, api.neon(pal[(s + 3) % 4], 0.5)); cl.scale.set(2.8, 0.08, 1.6); cl.position.set(sx, 2.3, sz); cl.rotation.x = 0.15; api.L.root.add(cl); api.tube([sx - 1.3, 0, sz], [sx - 1.3, 2.3, sz], 0.05, stone); api.tube([sx + 1.3, 0, sz], [sx + 1.3, 2.3, sz], 0.05, stone); }
    for (let k = 0; k < 6; k++) { const an = k / 6 * Math.PI * 2 + 0.3; api.heartSlot(Math.cos(an) * 4.2, 1, cz + Math.sin(an) * 4.2); }
    api.npcSpot(r(-1.5, 1.5), cz + 3.4, 0);
    if (d > 0.3 && rng() < 0.5) api.wisp(0, 1.4, cz - 6, 3, 0.9);
    return z - len;
  },
  camp(api, z) { // a mob camp in a clearing. Half the time the way on is barred until the camp is beaten
    const { r, d, rng } = api; const len = 26; api.ground(z, z - len - 1); const cz = z - len / 2;
    const cx = r(-3, 3); campProps(api, cx, cz, 4.4); const id = api.camp(cx, cz, 4.6, 3 + Math.round(d * 3));
    api.heartSlot(cx - 5, 1, cz + 6); api.heartSlot(cx + 5, 1, cz + 6); api.heartSlot(cx, 1, cz - 6);
    api.L.pockets.push({ x: cx + 1.6, y: 0, z: cz - 1.2, s: 1, camp: true });
    if (rng() < 0.5) { const g = api.gate(0, z - len, api.CW * 2, 'camp', 1, id); g.campId = id; g.label = api.sign('DEFEAT THE CAMP', '#ff3a5a', 0, 4.8, z - len + 0.3, 6); return z - len - 1; }
    return z - len - 1;
  },
  plates(api, z) { // pressure-plate puzzle: stand on every plate (one hides in a walled nook) to open the gate
    const { r, d, rng } = api; const len = 24; api.ground(z, z - len - 1); const id = api.L.gates.length; const stone = ruinMat(api);
    const n = 2 + (d > 0.5 ? 1 : 0); const side = rng() < 0.5 ? -1 : 1;
    const spots = [[side * 8.5, -6], [-side * 6, -12], [0, -18]];
    for (let i = 0; i < n; i++) { const [x, dz] = spots[i]; api.plate(x, z + dz, id); api.heartSlot(x, 1.3, z + dz); }
    // the nook around the first plate: three low walls, open toward the middle
    const [nx, nz] = spots[0]; api.box(nx + side * 1.9, 0, z + nz, 0.5, 2.2, 4, stone); api.box(nx, 0, z + nz - 2, 4, 2.2, 0.5, stone); api.box(nx, 0, z + nz + 2, 4, 2.2, 0.5, stone);
    const g = api.gate(0, z - len, api.CW * 2, 'switch', n, id); g.label = api.sign(`STAND ON ${n} PLATES`, '#9a4dff', 0, 4.8, z - len + 0.3, 6);
    if (d > 0.4) api.wisp(0, 1.0, z - len / 2, 3, 1.0);
    return z - len - 1;
  },
  levers(api, z) { // two levers, one tucked behind a ruined wall, open the gate
    const { r, d, rng } = api; const len = 24; api.ground(z, z - len - 1); const id = api.L.gates.length; const stone = ruinMat(api);
    const s = rng() < 0.5 ? -1 : 1;
    api.box(s * 6, 0, z - 9, 6, 3, 0.6, stone); api.box(s * 3.2, 0, z - 11, 0.6, 3, 4.6, stone); // a ruined wall hides lever one
    api.lever(s * 7, z - 11.5, id); api.lever(-s * 8, z - 17, id);
    api.heartSlot(s * 7, 1, z - 13); api.heartSlot(-s * 6, 1, z - 15); api.hiddenSlot(s * 9.5, 0, z - 6);
    const g = api.gate(0, z - len, api.CW * 2, 'switch', 2, id); g.label = api.sign('PULL BOTH LEVERS', '#9a4dff', 0, 4.8, z - len + 0.3, 6);
    if (d > 0.45) api.wisp(0, 1.2, z - 6, 2.5, 1.1);
    return z - len - 1;
  },
  statues(api, z) { // rotate the statues so every one faces the door
    const { r, d, rng } = api; const len = 26; api.ground(z, z - len - 1); const id = api.L.gates.length;
    const n = 3; for (let i = 0; i < n; i++) { const x = (i - 1) * 6, zz = z - 10 - (i % 2) * 3; api.statue(x, zz, id, 1 + Math.floor(rng() * 3)); api.heartSlot(x, 1, zz + 2.4); }
    const g = api.gate(0, z - len, api.CW * 2, 'switch', n, id); g.label = api.sign('TURN EVERY STATUE TO FACE THE DOOR', '#ffd23a', 0, 4.8, z - len + 0.3, 8);
    api.hiddenSlot(api.pick([-1, 1]) * 10, 0, z - 4);
    return z - len - 1;
  },
  keydoor(api, z) { // the key sits in a little walled garden off to one side; the gold gate waits at the end
    const { r, d, rng } = api; const len = 26; api.ground(z, z - len - 1); const id = api.L.gates.length; const stone = ruinMat(api);
    const s = rng() < 0.5 ? -1 : 1; const kx = s * 8.5, kz = z - 13;
    api.box(s * 5.6, 0, kz + 1.5, 0.5, 2.6, 4, stone); api.box(kx, 0, kz - 3, 6.5, 2.6, 0.5, stone); api.box(kx, 0, kz + 3.5, 6.5, 2.6, 0.5, stone);
    api.key(kx, 0.2, kz - 1); api.heartSlot(kx, 1, kz + 1); api.hiddenSlot(-s * 9, 0, z - 8);
    const g = api.gate(0, z - len, api.CW * 2, 'key', 1, id); g.label = api.sign('FIND THE KEY', '#ffd23a', 0, 4.8, z - len + 0.3, 6);
    if (d > 0.4) api.wisp(-s * 4, 1.0, z - 16, 2, 1.1);
    return z - len - 1;
  },
  arena(api, z) { // a ring of standing stones where Shadow Man's wisps gather: the gate opens when every wisp is gone
    const { r, d } = api; const len = 22; api.ground(z, z - len - 1); const stone = ruinMat(api);
    const id = api.L.gates.length; const n = 3 + Math.round(d * 4);
    for (let i = 0; i < n; i++) api.wisp(r(-6, 6), r(0.9, 1.4), z - r(4, len - 5), r(0.5, 2.5), r(0.7, 1.6), id);
    for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2; api.box(Math.cos(an) * 8, 0, z - len / 2 + Math.sin(an) * 7, 0.8, 2.4 + (i % 3) * 0.5, 0.8, stone); }
    api.heartSlot(-5, 1, z - len / 2); api.heartSlot(5, 1, z - len / 2);
    if (d > 0.45) api.pack(0, 0.8, z - len / 2);
    const g = api.gate(0, z - len, api.CW * 2, 'arena', n, id); g.label = api.sign('CLEAR THE WISPS', '#ff3a5a', 0, 4.8, z - len + 0.3, 6);
    return z - len - 1;
  },
  grove(api, z) { // a grove: trees on solid worlds, crystal spires on void worlds, a winding way through
    const { r, d, rng, pal } = api; const len = 24; api.ground(z, z - len); const vo = api.theme.ground === 'void';
    const trunk = new THREE.MeshStandardMaterial({ color: vo ? 0x1a1030 : 0x4a3020, roughness: 0.9, emissive: vo ? pal[2] : 0, emissiveIntensity: vo ? 0.4 : 0 });
    const leaf = vo ? api.neon(pal[api.n % 4], 1.2) : new THREE.MeshStandardMaterial({ color: new THREE.Color(pal[1]).lerp(new THREE.Color(0x3a7a3a), 0.65), roughness: 0.85, flatShading: true });
    for (let i = 0; i < 12; i++) { const x = (i % 2 ? 1 : -1) * r(2.2, 10.5), zz = z - 1.5 - i * 1.9 - r(0, 1);
      api.box(x, 0, zz, 0.6, vo ? 2.8 : 2.4, 0.6, trunk);
      const top = new THREE.Mesh(vo ? new THREE.OctahedronGeometry(0.9, 0) : new THREE.IcosahedronGeometry(1.5, 0), leaf); top.position.set(x, vo ? 3.4 : 3.2, zz); top.scale.y = vo ? 1.8 : 1; top.castShadow = true; api.L.root.add(top); }
    for (let t = 3; t < len; t += 6) api.heartSlot(r(-1.5, 1.5), 1, z - t);
    api.hiddenSlot(api.pick([-1, 1]) * r(5, 9), 0, z - len / 2); api.L.memorySpots.push({ x: r(-1, 1), z: z - len / 2 });
    if (d > 0.3) api.wisp(r(-3, 3), 1.1, z - len * 0.6, 2, 1);
    return z - len;
  },
  pools(api, z) { // hazard pools (toxic paint, tar, lava, live puddles…) scattered over open ground: walk around them
    const { r, d, rng } = api; const len = 24; api.ground(z, z - len);
    const n = 3 + Math.round(d); const lane = api.pick([-1, 0, 1]) * 5; // one lane always stays clear
    for (let i = 0; i < n; i++) { const w = r(2.5, 5), dd = r(2.5, 4.5); let x = r(-8, 8); if (Math.abs(x - lane) < w / 2 + 1.6) x = lane + (x < lane ? -1 : 1) * (w / 2 + 1.8); x = Math.max(-api.CW + w / 2 + 0.6, Math.min(api.CW - w / 2 - 0.6, x)); const zz = z - 3 - i * (len - 6) / n;
      api.hazard(x - w / 2, x + w / 2, zz, zz - dd); }
    for (let t = 3; t < len; t += 5) api.heartSlot(lane, 1, z - t);
    return z - len;
  },
  hall(api, z) { // a pillared hall (an interior): close walls with niches, arches overhead, a chest in one niche
    const { r, d, rng, pal } = api; const len = 26; api.ground(z, z - len); const stone = ruinMat(api, 0.9); const HW = 6.5;
    const ns = rng() < 0.5 ? -1 : 1; const nz = z - len / 2;
    for (const s of [-1, 1]) {
      if (s === ns) { api.box(s * HW, 0, (z + nz + 2) / 2, 0.8, 4.6, Math.abs(z - (nz + 2)), stone); api.box(s * HW, 0, (nz - 2 + z - len) / 2, 0.8, 4.6, Math.abs(nz - 2 - (z - len)), stone);
        api.box(s * (HW + 4), 0, nz, 0.8, 4, 4.4, stone); api.box(s * (HW + 2), 0, nz + 2.2, 4, 4, 0.6, stone); api.box(s * (HW + 2), 0, nz - 2.2, 4, 4, 0.6, stone); api.L.pockets.push({ x: s * (HW + 2.2), y: 0, z: nz, s }); }
      else api.box(s * HW, 0, z - len / 2, 0.8, 4.6, len, stone);
      for (let t = 3; t < len; t += 5) { api.box(s * (HW - 1), 0, z - t, 0.7, 4.4, 0.7, stone); }
    }
    for (let t = 5; t < len; t += 5) { const a = new THREE.Mesh(UNIT, stone); a.scale.set(HW * 2, 0.4, 0.6); a.position.set(0, 4.6, z - t); api.L.root.add(a); const l = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), api.neon(pal[t % 4], 2.4)); l.position.set(0, 4.2, z - t); api.L.root.add(l); }
    for (let t = 2; t < len; t += 4) api.heartSlot(r(-2, 2), 1, z - t);
    api.hiddenSlot(-ns * 4.4, 0, z - 4);
    if (d > 0.35) api.wisp(0, 1.1, z - len * 0.7, 1.5, 1.2);
    return z - len;
  },
  approach(api, z) { // the last hub: three lanes split by two ruined walls, all converging on the court before the portal / boss
    const { r, d, rng } = api; const len = 30; api.ground(z, z - len); const stone = ruinMat(api);
    for (const s of [-1, 1]) { api.box(s * 4, 0, z - 14, 1.2, 3.2, 20, stone); api.box(s * 4, 3.2, z - 14, 1.4, 0.3, 20.4, stone, false); }
    const lanes = ['hearts', 'wisps', 'camp'].sort(() => rng() - 0.5);
    [-8, 0, 8].forEach((lx, i) => { const k = lanes[i];
      if (k === 'hearts') { for (let t = 0; t < 4; t++) api.heartSlot(lx, 1, z - 6 - t * 4); api.L.pockets.push({ x: lx, y: 0, z: z - 21, s: Math.sign(lx) || 1 }); }
      else if (k === 'wisps') { if (d > 0.15) api.wisp(lx, 1.1, z - 14, 1.2, 1.1); api.heartSlot(lx, 1, z - 10); api.heartSlot(lx, 1, z - 18); }
      else { const id = api.camp(lx, z - 14, 2.6, 1 + Math.round(d * 2)); campProps(api, lx, z - 14, 2.2, true); api.heartSlot(lx, 1, z - 8); }
    });
    api.npcSpot(r(-6, 6), z - 27, 0);
    return z - len;
  },
  rest(api, z) { const len = 10; api.ground(z, z - len); api.checkpoint(-3.5, z - 4); api.pack(3, 0.8, z - 5); api.heartSlot(0, 1, z - 6); api.hiddenSlot(api.pick([-1, 1]) * 9.5, 0, z - 6); return z - len; },
};
// chunk types that close the way with a gate (a level never gets more than two in a row of the pool)
const GATED = new Set(['plates', 'levers', 'statues', 'keydoor', 'arena']);
export const CHUNK_TYPES = Object.keys(CHUNKS);

// weathered stone for the adventure chunks, tinted toward the world's ground colour
const _ruinMats = {};
function ruinMat(api, k = 1) { const key = api.theme.name + k; if (_ruinMats[key]) return _ruinMats[key]; const c = new THREE.Color(api.theme.groundTint).lerp(new THREE.Color(0x9a9088), 0.6).multiplyScalar(k);
  return (_ruinMats[key] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, metalness: 0.05, flatShading: true })); }
// a boulder you walk around (solid box collider, rough rock look); small ones can be decor only
function rock(api, x, z, s, mat, decorOnly = false) {
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8, 0), mat); m.position.set(x, 0.45 * s, z); m.scale.set(s * 1.2, s * 0.8, s); m.rotation.y = api.r(0, 3); m.castShadow = m.receiveShadow = true; api.L.root.add(m);
  if (!decorOnly) api.L.colliders.push({ min: new THREE.Vector3(x - s * 0.85, 0, z - s * 0.7), max: new THREE.Vector3(x + s * 0.85, s * 1.1, z + s * 0.7), mesh: m });
}
// grass / crystal tufts: cheap scattered cones, no colliders
function tufts(api, z0, z1, c) {
  const vo = api.theme.ground === 'void'; const mat = vo ? api.neon(c, 0.9) : new THREE.MeshStandardMaterial({ color: new THREE.Color(c).lerp(new THREE.Color(0x4a8a3a), 0.6), roughness: 1 });
  if (!vo && windGrass(api.L.root, { count: Math.round(Math.abs(z1 - z0) * 55), seed: Math.round(z0 * 7 + 3), height: 0.5, base: new THREE.Color(c).lerp(new THREE.Color(0x1e4a1a), 0.7).getHex(), tip: new THREE.Color(c).lerp(new THREE.Color(0x8ad860), 0.55).getHex(), area: (r) => [r() * 20 - 10, z0 - r() * Math.abs(z1 - z0)] })) return;
  const n = Math.round(Math.abs(z1 - z0) / 2); for (let i = 0; i < n; i++) { const t = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.5, 4), mat); t.position.set(api.r(-10, 10), 0.25, z0 - api.r(0, Math.abs(z1 - z0))); api.L.root.add(t); }
}
// mob camp set dressing: tents, a campfire, crates (tents are solid)
function campProps(api, x, z, R, small = false) {
  const { pal } = api; const cloth = new THREE.MeshStandardMaterial({ color: 0x2a1030, roughness: 0.9, emissive: pal[0], emissiveIntensity: 0.12 });
  const fire = new THREE.Mesh(new THREE.ConeGeometry(0.4, 0.9, 6), api.neon(0xff8a2a, 2.6)); fire.position.set(x, 0.45, z); api.L.root.add(fire);
  const logs = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.8, 0.15, 8), new THREE.MeshStandardMaterial({ color: 0x3a2214 })); logs.position.set(x, 0.08, z); api.L.root.add(logs);
  api.L.anims.push(t => { fire.scale.y = 0.8 + Math.sin(t * 11 + x) * 0.2; });
  const n = small ? 1 : 3; for (let i = 0; i < n; i++) { const an = i / n * Math.PI * 2 + 0.6; const tx = x + Math.cos(an) * R, tz = z + Math.sin(an) * R;
    const tent = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2, 4), cloth); tent.position.set(tx, 1, tz); tent.rotation.y = an; tent.castShadow = true; api.L.root.add(tent);
    api.L.colliders.push({ min: new THREE.Vector3(tx - 0.9, 0, tz - 0.9), max: new THREE.Vector3(tx + 0.9, 2, tz + 0.9), mesh: tent }); }
}

// exploration pocket off a rest stop: a walled side room. On void worlds it is a crystal terrace joined to the walkway, railed all round.
// A landmark obelisk stands in it; rpg.js puts a treasure chest (and often a guard) in L.pockets.
function pocket(api, z0, z1, s) {
  const { L, pal, rng } = api; const CW = api.CW; const len = Math.abs(z1 - z0), cz = (z0 + z1) / 2; const c = pal[Math.floor(rng() * pal.length)];
  const lx = s * (CW + 8.2);
  if (api.theme.ground === 'void') {
    api.floor(Math.min(s * CW, s * (CW + 10)), Math.max(s * CW, s * (CW + 10)), z0, z1);
    api.sideWalls(z0, z1, CW, -s); // rail on the far side of the walkway only
    api.L.colliders.push({ min: new THREE.Vector3(Math.min(s * (CW + 10), s * (CW + 10.2)), 0, Math.min(z0, z1)), max: new THREE.Vector3(Math.max(s * (CW + 10), s * (CW + 10.2)), 3, Math.max(z0, z1)), rail: true });
    api.edgeRail(Math.min(s * CW, s * (CW + 10)), Math.max(s * CW, s * (CW + 10)), z0, []); api.edgeRail(Math.min(s * CW, s * (CW + 10)), Math.max(s * CW, s * (CW + 10)), z1, []);
    api.railVisual(s * (CW + 10), z0, z1);
  } else {
    api.box(-s * CW, 0, cz, 1, 5, len, api.wallMat(len)); // the other side stays walled
    api.box(s * (CW + 10), 0, cz, 1, 5, len, api.wallMat(len));
    for (const zz of [z0, z1]) api.box(s * (CW + 5), 0, zz, 10, 5, 1, api.wallMat(10));
  }
  L.pockets.push({ x: s * (CW + 4.5), y: 0, z: cz, s }); api.heartSlot(s * (CW + 6), 1, cz + 2);
  api.L.memorySpots.push({ x: s * (CW + 6.5), z: cz - 1.5 });
  api.obelisk(lx, cz, c);
}
function generate(api, n) {
  const { L, rng, d } = api; const boss = isBossLevel(n); const w = worldOf(n); const CW = api.CW; const vo = api.theme.ground === 'void';
  let z = 6; L.maxZ = 18; L.chunks = [];
  api.ground(18, 6); api.box(0, 0, 18, CW * 2 + 2, 5, 1, vo ? undefined : api.wallMat(24)); // back wall
  api.sideWalls(18, 6, CW);
  api.sign(`${w + 1}-${levelInWorld(n)}`, '#29e0ff', 0, 3.4, 17.45, 4, Math.PI);
  // weighted chunk pool: every entry is ground-based exploring (see CHUNKS). Gated puzzle chunks are capped per level.
  const pool = [['meadow', 1.3], ['trail', 1.6], ['ruins', 1.4], ['bridge', 1.0], ['cave', vo ? 0.4 : 1.1], ['fork', 1.2], ['plaza', 0.9], ['camp', 0.7 + d * 0.6],
    ['plates', 0.5], ['levers', 0.5], ['statues', 0.45], ['keydoor', 0.45], ['arena', 0.5 + d * 0.5], ['grove', 1.0], ['pools', vo ? 0 : 0.6], ['hall', vo ? 0.3 : 0.7]];
  let gated = 0;
  const pickChunk = (prev) => { let tot = 0; const p = pool.filter(c => c[0] !== prev && c[1] > 0 && !(GATED.has(c[0]) && gated >= 2)); p.forEach(c => tot += c[1]); let x = rng() * tot; for (const c of p) { x -= c[1]; if (x <= 0) return c[0]; } return p[0][0]; };
  const count = boss ? 4 : 9 + Math.round(d * 4);
  let prev = null; const start = z;
  for (let i = 0; i < count; i++) {
    if (i > 0 && i % 4 === 0) { const zr = z; z = CHUNKS.rest(api, z); L.chunks.push('rest'); pocket(api, zr, z, (i / 4) % 2 ? 1 : -1); }
    // the first chunk is open land; the second is always a branching hub so every level opens up early
    const c = i === 0 ? api.pick(['meadow', 'trail', 'grove']) : i === 1 && !boss ? 'fork' : pickChunk(prev); prev = c; if (GATED.has(c)) gated++;
    L.chunks.push(c);
    const z0 = z; z = CHUNKS[c](api, z); api.sideWalls(z0, z, CW);
  }
  // every level ends in a hub whose lanes converge on the portal / boss arena
  { const z0 = z; z = CHUNKS.approach(api, z); L.chunks.push('approach'); api.sideWalls(z0, z, CW); }
  api.decor(start + 10, z - 10);
  if (boss) {
    api.ground(z, z - 6); api.sideWalls(z, z - 6, CW); api.checkpoint(-3, z - 2);
    const R = 19; const cz = z - 6 - R - 1; api.ground(z - 6, cz + R, 4.5); if (vo) api.sideWalls(z - 6, cz + R, 4.5);
    api.arena(cz, R);
    L.checkpoints.push({ pos: new THREE.Vector3(0, 0, cz + R - 3), z: cz + R, lamp: null, active: false, arena: true });
    api.heartSlot(-10, 1, cz + 4); api.heartSlot(10, 1, cz + 4);
    L.minZ = cz - R - 4;
  } else {
    api.ground(z, z - 12); api.sideWalls(z, z - 12, CW); api.box(0, 0, z - 12.5, CW * 2 + 2, 5, 1, vo ? undefined : api.wallMat(24)); api.exit(0, z - 8);
    L.minZ = z - 14;
  }
  // make sure there are enough hidden slots for the cat mission (always on open ground, never inside walls)
  let k = 0; while (L.hiddenSlots.length < 6 && k < 20) { const zz = start - rng() * (start - z); api.hiddenSlot((rng() < 0.5 ? -1 : 1) * (2 + rng() * 2), 0, zz); k++; }
}
