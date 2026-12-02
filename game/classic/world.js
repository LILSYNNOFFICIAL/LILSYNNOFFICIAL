// Level construction: builder API, hand-made Level 1, and the seeded chunk generator for levels 2-369.
import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { difficulty, isBossLevel, worldOf, levelInWorld } from './themes.js?v=20261201t';
import { STYLES, styleTex, PROC, decorPiece, decorMats, makeAmbient, underDetail, wispGeo, SHARED_GEOS, WISP_GEOS } from './decor.js?v=20261201t';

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
          col = mix(uBot, uTop, pow(clamp(d.y*1.2+0.15,0.0,1.0), 0.7));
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
  const L = { n, theme, root, d, pockets: [], spinners: [], colliders: [], ramps: [], bars: [], hearts: [], heartSlots: [], hiddenSlots: [], wisps: [], movers: [], swings: [], hazards: [], packs: [], catItems: [], switches: [], gates: [], keys: [], doors: [], checkpoints: [], anims: [], arenas: [], exit: null, arena: null, killY: theme.ground === 'void' ? theme.killY : -50, start: new THREE.Vector3(0, 0, 8), keysHeld: 0, minZ: 0, maxZ: 20 };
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
  const api = { rng, d, theme, pal, L, n,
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
  const hazardMat = new THREE.MeshStandardMaterial({ color: HZ.color, emissive: HZ.emissive, emissiveIntensity: HZ.ei, roughness: 0.05, metalness: 0.5, transparent: true, opacity: 0.88 });
  L.anims.push(t => { hazardMat.emissiveIntensity = HZ.ei * (0.8 + Math.sin(t * 2.2) * 0.2); });
  const WS = ST.wisp; const heartGlow = ST.heart.glow;
  const wispCoreMat = new THREE.MeshStandardMaterial({ color: WS.core, emissive: WS.emissive, emissiveIntensity: 2.4, roughness: 0.2, flatShading: true });
  api.heartSlot = (x, y, z, w = 1) => L.heartSlots.push({ p: new THREE.Vector3(x, y, z), w });
  api.hiddenSlot = (x, y, z) => { if (theme.ground === 'void' && y <= 0.01) api.plat(x, 0, z, 2, 2, pal[3]); L.hiddenSlots.push(new THREE.Vector3(x, y, z)); };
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
    if (theme.ground === 'void') { m.scale.x = w + 6; col.min.x = x - (w + 6) / 2; col.max.x = x + (w + 6) / 2; }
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
  api.sideWalls = (z0, z1, W = 11) => { // themed boundaries along a stretch
    if (theme.ground === 'void') return;
    const len = Math.abs(z1 - z0), cz = (z0 + z1) / 2;
    for (const s of [-1, 1]) {
      const m = api.box(s * W, 0, cz, 1, 5, len, wallMat);
      const uv = m.geometry; // shared unit geometry: use texture repeat via clone material per length bucket
      m.material = wallMatFor(len);
    }
  };
  const wallMats = {};
  const wallMatFor = (len) => { const k = Math.max(1, Math.round(len / 5)); if (!wallMats[k]) { const t = wallTex.clone(); t.needsUpdate = true; t.repeat.set(k, 1.25); wallMats[k] = new THREE.MeshStandardMaterial({ map: t, roughness: 0.85, color: wallMat.color }); } return wallMats[k]; };
  api.wallMat = (len) => wallMatFor(len);
  api.decor = (z0, z1) => decorate(api, theme, z0, z1, add, neon, M, Q);
  api.arena = (cz, radius = 19) => buildArena(api, add, neon, cz, radius, floorMat, theme, ST);

  // ---------------- content ----------------
  if (n === 0) training(api);
  else if (n === 1) level1(api);
  else generate(api, n);

  // finalize hearts: choose 20 slots spread along the level (deterministic)
  if (n > 1) {
    const slots = L.heartSlots.slice().sort((a, b) => b.p.z - a.p.z);
    const want = 20;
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
    const gw = 60;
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
    const c = new THREE.Mesh(new THREE.PlaneGeometry(60, zLen), new THREE.MeshStandardMaterial({ color: 0x1a120c, roughness: 1, side: THREE.DoubleSide, map: styleTex('cave', TEX) })); c.rotation.x = Math.PI / 2; c.position.set(0, 15, zMid); add(c);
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
    const z = z0 - (i + rng()) * len / count, s = rng() < 0.5 ? -1 : 1, x = s * (13 + rng() * 6);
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
// Level 1 (hand-made): The Neon Playground prologue, ends in Shadow Man's first test.
function level1(api) {
  const { L, pal } = api; const P = pal;
  L.maxZ = 20;
  api.box(0, 0, 16, 34, 7, 1, api.wallMat(34));
  api.sign('LIL SYNN', '#ff2fa8', 0, 4.6, 15.45, 9, Math.PI); api.sign('BROKEN HEARTS', '#29e0ff', 0, 3.0, 15.45, 7, Math.PI);
  api.sideWalls(16, -104, 24);
  // swings
  const m = api.neon(P[2], 2);
  api.tube([-11, 0, 4], [-10, 4, 4], 0.08, m); api.tube([-9, 0, 4], [-10, 4, 4], 0.08, m); api.tube([-11, 0, -2], [-10, 4, -2], 0.08, m); api.tube([-9, 0, -2], [-10, 4, -2], 0.08, m);
  api.tube([-10, 4, 4.2], [-10, 4, -2.2], 0.1, api.neon(P[0], 3));
  for (const z of [2.4, -0.4]) {
    const piv = new THREE.Group(); piv.position.set(-10, 4, z); L.root.add(piv);
    for (const dz of [-0.35, 0.35]) { const c = new THREE.Mesh(CYL, new THREE.MeshStandardMaterial({ color: 0xaaaacc, metalness: 1, roughness: 0.3 })); c.scale.set(0.02, 3.2, 0.02); c.position.set(0, -1.6, dz); piv.add(c); }
    const seat = new THREE.Mesh(UNIT, api.neon(P[1], 2)); seat.scale.set(0.5, 0.06, 0.85); seat.position.y = -3.2; piv.add(seat); L.swings.push({ piv, ph: z });
  }
  // slide
  api.plat(7, 2.6, 6, 2.2, 2.2, P[3], 2.6);
  for (let y = 0.4; y < 2.6; y += 0.45) api.tube([6, y, 7.25], [8, y, 7.25], 0.035, api.neon(P[3], 1.5));
  api.ramp(7, 4.9, -1.5, 2.6, 0.05, P[0]);
  api.heart(7, 3.4, 6); api.heart(-10, 1.2, 1); api.heart(0, 1.0, -4);
  api.hiddenSlot(-14, 0, 6); api.pack(-12, 0.8, -6);
  // stepping platforms
  api.plat(-2, 1.0, -12, 3, 3, P[1]); api.heart(-2, 1.8, -12);
  api.plat(2.5, 2.0, -16, 2.5, 2.5, P[0]); api.heart(2.5, 2.8, -16);
  api.plat(-1.5, 3.0, -20.5, 2.5, 2.5, P[2]);
  api.plat(3, 4.2, -24.5, 2.2, 2.2, P[1]); api.heart(3, 5.0, -24.5);
  api.box(-6, 0, -26, 4, 2.9, 2); api.trim(-6, 2.9, -26, 4, 2, P[3]); api.heart(-6, 3.7, -26);
  api.hiddenSlot(-6.5, 2.9, -26.6);
  api.wisp(0, 1.0, -9, 2.0); api.wisp(-4, 1.0, -21, 1.5);
  api.checkpoint(4, -29);
  // monkey bars
  api.plat(0, 3.0, -33, 3.5, 3.5, P[0]); api.plat(-3.2, 1.0, -30, 2, 2, P[2]); api.plat(-3.2, 2.0, -32.6, 1.6, 1.6, P[2]);
  api.bar([0, 5.0, -35], [0, 5.0, -46]);
  api.plat(0, 3.0, -48.2, 3.5, 3.5, P[1]);
  api.heart(0, 3.6, -38); api.heart(0, 3.6, -42); api.heart(0, 3.8, -48.2);
  api.wisp(0, 1.0, -40, 0.5, 2.0); api.wisp(-3, 1.0, -43, 1.0, 1.4);
  api.bar([2.2, 4.2, -48.2], [10, 4.2, -48.2]);
  api.plat(11.5, 2.2, -48.2, 2.2, 2.2, P[3]); api.heart(11.5, 3.0, -48.2); api.heart(6, 2.7, -48.2);
  api.hiddenSlot(12.2, 2.2, -49);
  // moving platforms over shadow pool
  api.hazard(-8, 8, -55, -73);
  api.plat(0, 1.2, -54, 3, 2, P[2]);
  api.mover(-3, 1.8, -58.5, 'x', 3.5, 0.9, P[1]); api.mover(3, 2.6, -63, 'x', 3.5, 1.1, P[0]); api.mover(0, 3.2, -67.5, 'y', 1.2, 1.3, P[3]);
  api.plat(0, 2.0, -73, 3, 2.4, P[1]);
  api.heart(-3, 2.6, -58.5); api.heart(3, 3.4, -63); api.heart(0, 5.0, -67.5);
  api.wisp(-5, 1.0, -75, 1.6, 1.2); api.wisp(5, 1.0, -77, 1.6, 1.2);
  api.checkpoint(-6, -77); api.pack(6, 0.8, -79);
  // jungle gym tower
  api.plat(-4, 1.2, -82, 2.5, 2.5, P[0]); api.plat(-1, 2.6, -85, 2.2, 2.2, P[2]); api.plat(-4.5, 4.0, -88, 2.2, 2.2, P[1]); api.plat(-1, 5.4, -91, 2.6, 2.6, P[3]);
  api.heart(-1, 6.3, -91); api.heart(-4.5, 4.8, -88); api.heart(4, 1.0, -86);
  for (const [x, z] of [[-2.3, -89.7], [0.3, -89.7], [-2.3, -92.3], [0.3, -92.3]]) api.tube([x, 0, z], [x, 5.4, z], 0.06, api.neon(P[3], 2));
  api.wisp(2, 1.0, -88, 2.2, 1.0); api.wisp(-2, 1.0, -97, 2.5, 1.1);
  // gate + arena
  const gm = api.neon(P[0], 3.5); const gz = -106;
  api.tube([-5, 0, gz], [-5, 6, gz], 0.15, gm); api.tube([5, 0, gz], [5, 6, gz], 0.15, gm); api.tube([-5, 6, gz], [5, 6, gz], 0.15, gm);
  api.sign('SHADOW ZONE', '#9a4dff', 0, 7.2, gz, 8);
  const A = api.arena(-128, 19);
  api.heart(-10, 1.0, -124); api.heart(10, 1.0, -124);
  L.checkpoints.push({ pos: new THREE.Vector3(0, 0, -112), z: -110, lamp: null, active: false, arena: true });
  L.decorRange = [20, -150];
  api.decor(20, -104);
}

// ======================================================================
// Level 0 (hand-made): Training. The brick house in the meadow where LIL SYNN and the girl live, its garden, then the
// meadow course. main.js drives Shadow Man's prompts (TR.list keeps the same order and z positions).
function training(api) {
  const { L, pal } = api; const P = pal; const O = -10; // the outdoor course sits 10 m further on than the old playground course
  L.maxZ = 20; L.start.set(0, 0, 10);
  const lam = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: o.r ?? 0.8, metalness: 0, emissive: o.e ?? 0x000000, emissiveIntensity: o.ei ?? 1, map: o.map || null, transparent: o.op !== undefined, opacity: o.op ?? 1, side: o.side || THREE.FrontSide });
  const tile = (name, rx, ry) => { const t = PROC[name]().clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const brick = (len, hgt = 2.6) => lam(0xffffff, { map: tile('redbrick', Math.max(1, len / 2.5), hgt / 1.25), r: 0.95 });
  const deco = (x, y, z, w, h, d, mat) => { const m = new THREE.Mesh(UNIT, mat); m.scale.set(w, h, d); m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; L.root.add(m); return m; };
  const sign = (t, c, x, y, z, w = 5, ry = 0) => api.sign(t, c, x, y, z, w, ry);
  // ---------- the house (x -8..8, z 18..-4): living room in front of the back wall, bedroom/kitchen/training corner nearer the door
  const WH = 2.6, T = 0.35, X0 = -8, X1 = 8, ZB = 18, ZF = -4, ZD = 7, gap = 1.8;
  const H = { min: new THREE.Vector3(X0, 0, ZF), max: new THREE.Vector3(X1, 4, ZB), roof: new THREE.Group() }; L.house = H;
  const wall = (x0, x1, z0, z1) => { const w = Math.max(T, Math.abs(x1 - x0)), d = Math.max(T, Math.abs(z1 - z0)); api.box((x0 + x1) / 2, 0, (z0 + z1) / 2, w, WH, d, brick(Math.max(w, d))); };
  wall(X0, X1, ZB, ZB); wall(X0, X0, ZB, ZF); wall(X1, X1, ZB, ZF);
  wall(X0, -gap, ZF, ZF); wall(gap, X1, ZF, ZF);           // front wall, door gap in the middle
  wall(X0, -gap, ZD, ZD); wall(gap, X1, ZD, ZD);           // inside wall between the living room and the back room
  deco(0, WH - 0.3, ZF, gap * 2, 0.3, T, brick(4, 0.3)); deco(0, WH - 0.3, ZD, gap * 2, 0.3, T, brick(4, 0.3)); // lintels
  const wood = lam(0xffffff, { map: tile('woodfloor', 4, 6), r: 0.7 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(X1 - X0, ZB - ZF), wood); fl.rotation.x = -Math.PI / 2; fl.position.set(0, 0.012, (ZB + ZF) / 2); fl.receiveShadow = true; L.root.add(fl);
  // windows (glass panes with white frames) on the side walls
  const glass = lam(0xbfe6ff, { e: 0x6a9ac8, ei: 0.5, op: 0.55, r: 0.1 }), frame = lam(0xffffff, { r: 0.5 });
  for (const sx of [X0, X1]) for (const zz of [13, 1]) { deco(sx + (sx < 0 ? -0.2 : 0.2), 1.0, zz, 0.05, 1.1, 2.2, glass); deco(sx + (sx < 0 ? -0.22 : 0.22), 0.92, zz, 0.08, 0.08, 2.4, frame); deco(sx + (sx < 0 ? -0.22 : 0.22), 2.1, zz, 0.08, 0.08, 2.4, frame); }
  // pitched roof (hidden while LIL SYNN is inside, so the camera can see the rooms)
  const roofM = lam(0x8a3a2a, { r: 0.9 }); const span = (X1 - X0) / 2 + 0.8, pitch = 0.5, rl = span / Math.cos(pitch);
  for (const sd of [-1, 1]) { const r = new THREE.Mesh(UNIT, roofM); r.scale.set(rl, 0.18, ZB - ZF + 1.2); r.position.set(sd * span / 2, WH + Math.tan(pitch) * span / 2, (ZB + ZF) / 2); r.rotation.z = -sd * pitch; r.castShadow = true; H.roof.add(r); }
  const chim = new THREE.Mesh(UNIT, brick(1, 1.6)); chim.scale.set(0.8, 1.6, 0.8); chim.position.set(-4, WH + 1.9, 15); H.roof.add(chim);
  L.root.add(H.roof);
  // living room: fireplace, sofa, rug, coffee table, bookshelf, guitar, lamp, plants, a photo of the two of them
  deco(0, 0, ZB - 0.5, 2.6, 1.6, 0.6, brick(2.6, 1.6)); deco(0, 0.05, ZB - 0.75, 1.2, 0.8, 0.2, lam(0x1a0a05)); const fire = deco(0, 0.1, ZB - 0.8, 0.8, 0.45, 0.1, lam(0xff8a2a, { e: 0xff6a1a, ei: 2.2 }));
  L.anims.push(t => { fire.scale.y = 0.45 * (0.8 + Math.sin(t * 9) * 0.15 + Math.sin(t * 13) * 0.1); });
  const sofa = lam(0xc85a8a, { r: 0.95 }); api.box(-6.6, 0, 12, 1.0, 0.5, 3.2, sofa); deco(-7.3, 0.5, 12, 0.35, 0.55, 3.2, sofa); for (const dz of [-1.45, 1.45]) deco(-6.6, 0.5, 12 + dz, 1.0, 0.25, 0.3, sofa);
  for (const dz of [-0.75, 0.75]) deco(-6.75, 0.5, 12 + dz, 0.5, 0.35, 0.6, lam(0xffd23a));
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), lam(0xf4d0e0, { r: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(-3.6, 0.02, 12); L.root.add(rug);
  api.box(-4.2, 0, 12, 1.2, 0.45, 0.8, lam(0x8a5a3a, { r: 0.6 })); deco(-4.2, 0.45, 12.1, 0.12, 0.12, 0.12, lam(0xff7ab8, { e: 0xff2fa8, ei: 0.4 }));
  api.box(6.9, 0, 15.5, 0.8, 2.2, 2.4, lam(0x7a4a2a)); for (let k = 0; k < 4; k++) for (let b = 0; b < 6; b++) deco(6.55, 0.15 + k * 0.52, 14.5 + b * 0.36, 0.12, 0.38, 0.28, lam([0xff7ab8, 0x8ad8ff, 0xffd23a, 0xb08aff, 0x6aa84a][(k + b) % 5]));
  const gtr = lam(0xd85a2a, { r: 0.4 }); const gb = deco(5.6, 0.05, 11, 0.5, 0.65, 0.18, gtr); gb.rotation.z = 0.15; const gn = deco(5.5, 0.65, 11, 0.08, 0.9, 0.08, lam(0x3a2414)); gn.rotation.z = 0.15;
  const lampPole = new THREE.Mesh(CYL, lam(0x222222)); lampPole.scale.set(0.04, 1.6, 0.04); lampPole.position.set(6.6, 0.8, 9); L.root.add(lampPole);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.4, 16, 1, true), lam(0xfff0c0, { e: 0xffd08a, ei: 1.2, side: THREE.DoubleSide })); shade.position.set(6.6, 1.75, 9); L.root.add(shade);
  const warm = new THREE.PointLight(0xffd8a0, 5, 12, 2); warm.position.set(0, 2.3, 8); L.root.add(warm);
  for (const [px, pz] of [[-7.2, 17.2], [7.2, 8], [-7.2, -3.2]]) { deco(px, 0, pz, 0.5, 0.45, 0.5, lam(0xc87a4a)); const lf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), lam(0x4f9a40, { r: 0.9 })); lf.position.set(px, 0.85, pz); L.root.add(lf); }
  deco(2.2, 1.3, ZB - 0.2, 1.1, 0.8, 0.05, lam(0xffffff)); deco(2.2, 1.38, ZB - 0.23, 0.9, 0.64, 0.05, lam(0xffd23a, { e: 0xff7ab8, ei: 0.25 }));
  sign('HOME', '#ff7ab8', -3, 2.15, ZB - 0.25, 2.4, Math.PI);
  // back room: bed with the yellow blanket, kitchen counter + table, and the training corner (mat, dummy)
  api.box(-6, 0, 3, 3.2, 0.5, 2.2, lam(0x7a4a2a)); deco(-6, 0.5, 3, 3.1, 0.18, 2.1, lam(0xffe36a)); for (const dz of [-0.5, 0.5]) deco(-7.3, 0.68, 3 + dz, 0.45, 0.18, 0.8, lam(0xffffff));
  deco(-7.6, 0, 3, 0.15, 1.2, 2.2, lam(0x7a4a2a));
  api.box(7.1, 0, 2.5, 1.2, 0.95, 5, lam(0xf0f0f0)); deco(7.1, 0.95, 2.5, 1.3, 0.06, 5.1, lam(0x8a6a4a, { r: 0.4 }));
  api.box(4.4, 0, -1.2, 1.4, 0.75, 1.4, lam(0x9a6a4a)); for (const dx of [-1.1, 1.1]) deco(4.4 + dx, 0, -1.2, 0.45, 0.45, 0.45, lam(0xff9ad0));
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.4), lam(0x3a6ae8, { r: 1 })); mat.rotation.x = -Math.PI / 2; mat.position.set(-5.4, 0.025, -1.6); L.root.add(mat);
  const dum = lam(0xc8a070, { r: 0.9 }); const dp = new THREE.Mesh(CYL, dum); dp.scale.set(0.28, 1.5, 0.28); dp.position.set(-6.2, 0.75, -2.2); L.root.add(dp); const dh = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 8), dum); dh.position.set(-6.2, 1.75, -2.2); L.root.add(dh);
  L.colliders.push({ min: new THREE.Vector3(-6.5, 0, -2.5), max: new THREE.Vector3(-5.9, 2, -1.9), mesh: dp });
  sign('TRAINING CORNER', '#3a6ae8', -5.4, 2.0, ZF + 0.25, 3.2);
  // ---------- garden in front of the door: stone path, flower beds, a little fence and mailbox
  const stone = lam(0xc8c0b0, { r: 1 });
  for (let k = 0; k < 6; k++) { const st = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.06, 10), stone); st.position.set((k % 2 ? 0.25 : -0.25), 0.03, ZF - 0.8 - k * 1.05); st.receiveShadow = true; L.root.add(st); }
  const flowers = [0xff7ab8, 0xffe36a, 0xffffff, 0xb08aff].map(c => lam(c, { r: 0.6, e: 0x111111 }));
  for (const sx of [-1, 1]) { deco(sx * 5, 0, ZF - 0.7, 5.5, 0.25, 0.9, lam(0x6a4428)); for (let k = 0; k < 14; k++) { const f = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), flowers[k % 4]); f.position.set(sx * 5 + (k - 7) * 0.38, 0.42, ZF - 0.7 + ((k * 7) % 3 - 1) * 0.22); L.root.add(f); } }
  deco(7.5, 0, ZF - 3, 0.12, 1.1, 0.12, lam(0x7a4a2a)); deco(7.5, 1.1, ZF - 3, 0.35, 0.3, 0.55, lam(0xff7ab8));
  // hedges all round (the playable lane is x -11..11)
  const hedge = lam(0x3f7a32, { r: 1 });
  for (const sx of [-1, 1]) api.box(sx * 11.5, 0, (ZB + 2 - 138) / 2, 1, 3.4, ZB + 2 + 138, hedge);
  api.box(0, 0, ZB + 2, 24, 3.4, 1, hedge);
  // ---------- the outdoor course (same lessons and spacing as before, 10 m further on)
  const z = (v) => v + O;
  const label = (t, c, zz, y = 4.6) => sign(t, c, 0, y, zz, 5);
  api.plat(0, 1.1, z(-1), 3, 3, P[1]); label('JUMP', '#3a8ad8', z(-1), 3.4);
  api.box(0, 0, z(-7), 6, 2.7, 2.5, hedge); label('DOUBLE JUMP', '#ff7ab8', z(-7), 4.6);
  api.box(0, 0, z(-12.5), 22, 3.0, 1.4, brick(22, 3)); label('CLIMB THE GARDEN WALL', '#c8501a', z(-11.7), 1.6);
  api.hazard(-11, 11, z(-16), z(-21)); label('DASH OVER THE STREAM', '#3a8ad8', z(-18.5), 3.2);
  api.heart(-2, 1.0, z(-24)); api.heart(2, 1.0, z(-27)); api.heart(0, 1.0, z(-30));
  api.heart(3, 1.0, -6.5); api.heart(-3, 1.0, -8); // the first pieces she dropped right outside the door
  api.hiddenSlot(-8, 0, z(-27));
  api.hazard(-11, 11, z(-33), z(-47)); label('THE POND', '#3a8ad8', z(-33.5), 3.6);
  api.plat(0, 0.9, z(-34.5), 2.2, 2.2, P[0]); api.plat(2, 1.4, z(-38), 2.2, 2.2, P[2]);
  api.mover(0, 1.8, z(-42), 'x', 2.5, 0.9, P[1]); api.plat(-1, 1.9, z(-45.5), 2.2, 2.2, P[3]);
  api.checkpoint(-4, z(-50)); api.pack(4, 0.8, z(-51));
  api.plat(0, 1.0, z(-53.5), 2.5, 2, P[2]); api.plat(0, 2.2, z(-56), 3, 2.4, P[0]);
  api.bar([0, 4.2, z(-57.5)], [0, 4.2, z(-65.5)], 0xffffff); api.hazard(-11, 11, z(-57.3), z(-66));
  api.plat(0, 2.2, z(-67.2), 3, 2.4, P[1]); label('THE ARBOR', '#6aa84a', z(-56.8), 6.2);
  const id = L.gates.length; api.wisp(0, 1.0, z(-72), 1.5, 0.8, id);
  const g = api.gate(0, z(-76), 22, 'arena', 1, id); g.label = sign('BREAK THE WISP', '#9a4dff', 0, 4.8, z(-75.7), 6);
  label('HOTBAR', '#c89a1a', z(-80));
  label('THE MEADOW', '#c8501a', z(-90));
  sign('MERCHANT', '#c89a1a', -5, 3.6, z(-99.5), 4);
  api.exit(0, z(-120));
  L.minZ = z(-128);
  api.decor(-6, z(-128));
}

// ======================================================================
// Procedural generator: hand-designed chunk templates assembled with a seeded RNG.
// Each chunk gets the current z (path runs toward -z) and returns the new z.
const CHUNKS = {
  run(api, z) { // warm-up straight with low blocks
    const { r, d } = api; const len = 16;
    api.floor(-6, 6, z, z - len);
    for (let i = 0; i < 3; i++) { const x = r(-4, 4), zz = z - 3 - i * 4.5, h = r(0.6, 1.4); api.plat(x, h, zz, r(1.6, 2.6), r(1.6, 2.6), api.pick(api.pal)); api.heartSlot(x, h + 0.9, zz); }
    if (d > 0.25) api.wisp(r(-3, 3), 1.0, z - len / 2, r(1, 2.5), r(0.8, 1.4));
    api.heartSlot(0, 1, z - len + 2);
    return z - len;
  },
  steps(api, z) { // stepping stones over a gap
    const { r, d } = api; const gap = 1.4 + d * 2.0; const n = 4 + Math.round(d * 3);
    api.floor(-5, 5, z, z - 3); let zz = z - 3; let y = 1, x = 0;
    const startZ = zz;
    for (let i = 0; i < n; i++) {
      const w = Math.max(1.3, 2.6 - d * 1.1); zz -= gap + w / 2; x = Math.max(-5, Math.min(5, x + r(-2.5, 2.5))); y = Math.max(0.6, Math.min(4.5, y + r(-0.6, 1.0)));
      api.plat(x, y, zz, w, w, api.pick(api.pal)); api.heartSlot(x, y + 0.9, zz); zz -= w / 2;
    }
    zz -= gap * 0.8; api.hazard(-10, 10, startZ, zz);
    api.floor(-5, 5, zz, zz - 3); api.heartSlot(0, 1, zz - 1.5);
    if (api.rng() < 0.5) api.hiddenSlot(api.pick([-1, 1]) * 9, 0, startZ - 2);
    return zz - 3;
  },
  zigzag(api, z) {
    const { r, d } = api; const n = 5 + Math.round(d * 3); api.floor(-5, 5, z, z - 3); let zz = z - 3; const s0 = zz;
    for (let i = 0; i < n; i++) { const x = (i % 2 ? 1 : -1) * (2.5 + d * 1.5), y = 1 + (i % 3) * 0.7 + d; zz -= 2.6 + d * 1.0; api.plat(x, y, zz, 2, 2, api.pal[i % 4]); api.heartSlot(x, y + 0.9, zz); }
    zz -= 3; api.hazard(-10, 10, s0, zz); api.floor(-5, 5, zz, zz - 3);
    if (d > 0.4) api.wisp(0, 2.2, (s0 + zz) / 2, 1.5, 1.2);
    return zz - 3;
  },
  tower(api, z) { // climb up and over, hidden item on top
    const { r, d } = api; const len = 22; api.floor(-7, 7, z, z - len);
    const levels = 4 + Math.round(d * 3); let y = 0; const cz = z - len / 2; const R = 3.2;
    for (let i = 0; i < levels; i++) { y += 1.15 + d * 0.35; const a = i * 1.7; const x = Math.cos(a) * R, zz = cz + Math.sin(a) * R; api.plat(x, y, zz, 2, 2, api.pal[i % 4]); api.heartSlot(x, y + 0.9, zz); }
    const top = y + 1.1; api.plat(0, top, cz, 2.4, 2.4, api.pal[3]);
    api.hiddenSlot(0, top, cz); api.heartSlot(0, top + 0.9, cz - 0.6);
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) api.tube([dx * 1.1, 0, cz + dz * 1.1], [dx * 1.1, top - 0.4, cz + dz * 1.1], 0.05, api.neon(api.pal[3], 1.6));
    if (d > 0.3) api.wisp(r(-4, 4), 1, cz, 2.5, 1.0);
    return z - len;
  },
  ledges(api, z) { // tall walls: double-jump or grab the ledge
    const { r, d } = api; const n = 2 + Math.round(d * 2); let zz = z; api.floor(-7, 7, z, z - n * 7 - 2);
    for (let i = 0; i < n; i++) { zz -= 6; const h = 2.4 + d * 1.6 + r(0, 0.5); api.box(0, 0, zz, 14, h, 1.6); api.trim(0, h, zz, 14, 1.6, api.pal[i % 4]); api.heartSlot(r(-5, 5), h + 0.9, zz); }
    api.hiddenSlot(r(-6, 6), 0, zz - 1.6);
    return zz - 3;
  },
  bars(api, z) { // monkey bars across a pit
    const { r, d } = api; const len = 7 + d * 7; const y = 2.4 + d; const x = r(-3, 3);
    api.floor(-5, 5, z, z - 3); api.plat(x, y - 2.0, z - 4, 3, 3, api.pal[0]);
    const z0 = z - 5.6, z1 = z0 - len; api.bar([x, y + 0.2, z0], [x, y + 0.2, z1]);
    for (let t = 0; t < len; t += 3.5) api.heartSlot(x, y - 1.2, z0 - t - 1);
    api.plat(x, y - 2.0, z1 - 1.6, 3, 3, api.pal[1]);
    api.hazard(-10, 10, z - 3, z1 - 3.2); if (d > 0.35) api.wisp(x, 0.9, (z0 + z1) / 2, 1.0, 1.6);
    api.floor(-5, 5, z1 - 3.2, z1 - 6);
    return z1 - 6;
  },
  movers(api, z) {
    const { r, d } = api; const n = 3 + Math.round(d * 2); api.floor(-5, 5, z, z - 3); let zz = z - 3; const s0 = zz;
    for (let i = 0; i < n; i++) { zz -= 4.4; const ax = api.rng() < 0.65 ? 'x' : 'y'; const y = 1.4 + i * 0.4 + d; api.mover(ax === 'x' ? 0 : r(-2, 2), y, zz, ax, ax === 'x' ? 2.5 + d * 2 : 1.0, 0.8 + d * 0.9, api.pal[i % 4], Math.max(1.8, 2.6 - d * 0.6)); api.heartSlot(0, y + 1.2, zz); }
    zz -= 4; api.hazard(-10, 10, s0, zz); api.floor(-5, 5, zz, zz - 3);
    return zz - 3;
  },
  arena(api, z) { // mob arena: gate opens when every wisp is gone
    const { r, d } = api; const len = 22; api.floor(-9, 9, z, z - len);
    const id = api.L.gates.length; const n = 3 + Math.round(d * 5);
    for (let i = 0; i < n; i++) api.wisp(r(-6, 6), r(0.9, 1.6), z - r(4, len - 5), r(0.5, 2.5), r(0.7, 1.6), id);
    api.plat(-6, 1.2, z - len / 2, 2, 2, api.pal[2]); api.plat(6, 1.2, z - len / 2, 2, 2, api.pal[2]);
    api.heartSlot(-6, 2.1, z - len / 2); api.heartSlot(6, 2.1, z - len / 2);
    if (d > 0.45) api.pack(0, 0.8, z - len / 2);
    const g = api.gate(0, z - len, 18, 'arena', n, id); g.label = api.sign('CLEAR THE WISPS', '#ff3a5a', 0, 4.8, z - len + 0.3, 6);
    return z - len - 1;
  },
  switches(api, z) { // press every switch to open the gate
    const { r, d } = api; const len = 22; api.floor(-9, 9, z, z - len); const id = api.L.gates.length; const n = 2 + (d > 0.55 ? 1 : 0);
    const spots = [[-6, -6], [6, -12], [-5, -17], [5, -5]];
    for (let i = 0; i < n; i++) { const [x, dz] = spots[i]; const h = 1.2 + i * 1.1 + d * 1.5; api.plat(x, h, z + dz, 2.4, 2.4, api.pal[2]); api.sw(x, h, z + dz, id); api.heartSlot(x, h + 1.2, z + dz); api.plat(x * 0.55, h * 0.5, z + dz + 1.5, 1.6, 1.6, api.pal[1]); }
    const g = api.gate(0, z - len, 18, 'switch', n, id); g.label = api.sign(`PRESS ${n} SWITCHES`, '#9a4dff', 0, 4.8, z - len + 0.3, 6);
    if (d > 0.4) api.wisp(0, 1.0, z - len / 2, 3, 1.0);
    return z - len - 1;
  },
  keydoor(api, z) { // key sits up high or behind bars
    const { r, d } = api; const len = 24; api.floor(-9, 9, z, z - len); const id = api.L.gates.length;
    const side = api.rng() < 0.5 ? -1 : 1; let y = 0;
    for (let i = 0; i < 3; i++) { y += 1.3 + d * 0.4; api.plat(side * (3 + i * 1.6), y, z - 6 - i * 3, 2, 2, api.pal[i % 4]); api.heartSlot(side * (3 + i * 1.6), y + 0.9, z - 6 - i * 3); }
    api.plat(side * 7.5, y + 0.6, z - 16, 2.4, 2.4, 0xffd23a); api.key(side * 7.5, y + 0.6, z - 16);
    api.hiddenSlot(-side * 7.5, 0, z - 10);
    const g = api.gate(0, z - len, 18, 'key', 1, id); g.label = api.sign('FIND THE KEY', '#ffd23a', 0, 4.8, z - len + 0.3, 6);
    return z - len - 1;
  },
  slide(api, z) {
    const { r } = api; const len = 18; api.floor(-6, 6, z, z - len);
    const x = r(-3, 3); const h = 3 + api.d * 1.5;
    for (let i = 0; i < 3; i++) api.plat(x - 2.2, 1 + i * (h / 3), z - 2 - i * 1.4, 1.5, 1.4, api.pal[i % 4]);
    api.plat(x, h, z - 5, 2.2, 2.2, api.pal[3]); api.ramp(x, z - 6.1, z - 6.1 - h * 2.3, h, 0.05, api.pal[0]);
    api.heartSlot(x, h + 0.9, z - 5); api.heartSlot(x, h * 0.5 + 0.9, z - 6.1 - h * 1.15);
    return z - len;
  },
  // ---- adventure chunks (ground-based exploring: Tomb Raider meets Final Fantasy). Mostly walking, a ramp or a low ledge
  // now and then, ruins to walk around, side alcoves with chests (L.pockets), and open floor for mobs.
  trail(api, z) { // open land: a winding stone path between broken pillars and rubble, a ramp up to a lookout ledge
    const { r, d, rng, pal } = api; const len = 24; api.floor(-10, 10, z, z - len);
    const stone = ruinMat(api); let px = 0;
    for (let t = 2; t < len - 1; t += 1.6) { px = Math.max(-4, Math.min(4, px + r(-1.2, 1.2))); const st = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.06, 8), stone); st.position.set(px, 0.03, z - t); st.receiveShadow = true; api.L.root.add(st); if (t % 4.8 < 1.6) api.heartSlot(px, 1, z - t); }
    for (let i = 0; i < 4; i++) { const sx = (i % 2 ? 1 : -1), x = sx * r(5.5, 8.5), zz = z - 3 - i * 5.5 - r(0, 2); const h = r(1.2, 3.4); api.box(x, 0, zz, 0.9, h, 0.9, stone); if (rng() < 0.5) { const top = new THREE.Mesh(UNIT, stone); top.scale.set(0.8, 0.5, 0.8); top.position.set(x + sx * 0.9, 0.25, zz + 0.6); top.rotation.y = r(0, 3); api.L.root.add(top); } }
    for (let i = 0; i < 2; i++) { const x = r(-6, 6), zz = z - 6 - i * 9; api.box(x, 0, zz, r(1.6, 3), r(0.5, 0.9), 0.7, stone); }
    const s = rng() < 0.5 ? -1 : 1, lz = z - len / 2 - 2, lh = 1.4 + d * 0.6;
    api.box(s * 7.5, 0, lz - 2, 3.4, lh, 3.4, stone); api.trim(s * 7.5, lh, lz - 2, 3.4, 3.4, pal[3]);
    api.ramp(s * 7.5, lz + 2.6, lz - 0.3, 0.02, lh, pal[0]);
    api.heartSlot(s * 7.5, lh + 0.9, lz - 2); api.hiddenSlot(s * 7.5, lh, lz - 2.6);
    if (d > 0.3 && rng() < 0.6) api.wisp(r(-4, 4), 1.1, z - len * 0.7, 2, 1.0);
    return z - len;
  },
  ruins(api, z) { // a ruined courtyard: an archway over the path and two walled alcoves (one holds a chest)
    const { r, d, rng, pal } = api; const len = 26; api.floor(-11, 11, z, z - len);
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
  bridge(api, z) { // a river (or a gap) crossed on a wide walkable bridge with rails
    const { r, d, pal } = api; const span = 9 + d * 5; api.floor(-8, 8, z, z - 3);
    const z0 = z - 3, z1 = z0 - span; const bw = 3.2, top = 0.4, cz = (z0 + z1) / 2;
    api.hazard(-10, 10, z0, z1);
    const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a3a, roughness: 0.85, map: null });
    api.box(0, top - 0.3, cz, bw, 0.3, span + 0.4, wood);
    api.ramp(0, z0 + 1.6, z0 + 0.1, 0.01, top, pal[0]); api.ramp(0, z1 - 1.6, z1 - 0.1, 0.01, top, pal[0]);
    for (const sx of [-1, 1]) { api.tube([sx * bw / 2, top + 0.9, z0], [sx * bw / 2, top + 0.9, z1], 0.05, wood); for (let t = 0; t <= span; t += 2.2) api.tube([sx * bw / 2, top, z0 - t], [sx * bw / 2, top + 0.9, z0 - t], 0.05, wood); }
    for (let t = 1.5; t < span; t += 3) api.heartSlot(0, top + 1, z0 - t);
    if (d > 0.35) api.wisp(r(-1, 1), top + 1.2, cz, 1.2, 1.2);
    api.floor(-8, 8, z1, z1 - 4);
    return z1 - 4;
  },
  cave(api, z) { // a canyon / cave passage: close walls, boulders, a side niche with a chest
    const { r, d, rng } = api; const len = 22; api.floor(-10, 10, z, z - len);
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
  rest(api, z) { const len = 10; api.floor(-6, 6, z, z - len); api.checkpoint(-3.5, z - 4); api.pack(3, 0.8, z - 5); api.heartSlot(0, 1, z - 6); api.hiddenSlot(api.pick([-1, 1]) * 9.5, 0, z - 6); return z - len; },
};

// weathered stone for the adventure chunks, tinted toward the world's ground colour
const _ruinMats = {};
function ruinMat(api, k = 1) { const key = api.theme.name + k; if (_ruinMats[key]) return _ruinMats[key]; const c = new THREE.Color(api.theme.groundTint).lerp(new THREE.Color(0x9a9088), 0.6).multiplyScalar(k);
  return (_ruinMats[key] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, metalness: 0.05, flatShading: true })); }

// exploration pocket off a rest stop: a walled side room (solid worlds) or a floating side island (void worlds)
// with a landmark; rpg.js puts treasure chests and mobs in L.pockets.
function pocket(api, z0, z1, s) {
  const { L, pal, rng } = api; const len = Math.abs(z1 - z0), cz = (z0 + z1) / 2; const c = pal[Math.floor(rng() * pal.length)];
  const glow = api.neon(c, 2.2); let lx;
  if (api.theme.ground === 'void') {
    api.plat(s * 4.5, 0, cz, 3, 1.6, c); api.plat(s * 9.5, 0, cz, 5, 6, pal[(pal.indexOf(c) + 1) % pal.length]); lx = s * 11.2; L.pockets.push({ x: s * 9, y: 0, z: cz - 1, s });
  } else {
    api.box(-s * 11, 0, cz, 1, 5, len, api.wallMat(len)); // the other side stays walled
    api.box(s * 21, 0, cz, 1, 5, len, api.wallMat(len));
    for (const zz of [z0, z1]) api.box(s * 16, 0, zz, 10, 5, 1, api.wallMat(10));
    lx = s * 19.2; L.pockets.push({ x: s * 15.5, y: 0, z: cz, s });
    api.heartSlot(s * 17, 1, cz + 2);
  }
  // landmark: a glowing obelisk with a floating ring
  const ob = api.box(lx, 0, cz, 0.9, 4.2 + rng() * 2, 0.9, glow, false); ob.rotation.y = Math.PI / 4;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 6, 28), glow); ring.position.set(lx, 6.2, cz); ring.userData.spin = 0.6 + rng(); L.root.add(ring); L.spinners.push(ring);
}
function generate(api, n) {
  const { L, rng, d } = api; const boss = isBossLevel(n); const w = worldOf(n);
  let z = 6; L.maxZ = 18;
  api.floor(-7, 7, 18, 6); api.box(0, 0, 18, 24, 5, 1, api.theme.ground === 'void' ? undefined : api.wallMat(24)); // back wall
  api.sign(`${w + 1}-${levelInWorld(n)}`, '#29e0ff', 0, 3.4, 17.45, 4, Math.PI);
  // weighted chunk pool by difficulty / world
  // adventure first: mostly ground-based exploring (trail, ruins, bridge, cave, mob arenas); platform chains are rare spice
  const pool = [['trail', 2.4], ['ruins', 1.8], ['bridge', 1.2], ['cave', api.theme.ground === 'void' ? 0.5 : 1.4], ['arena', 0.9 + d * 0.8], ['run', 0.6], ['switches', 0.25 + d * 0.4], ['keydoor', 0.25 + d * 0.4], ['slide', 0.35],
    ['ledges', 0.2 + d * 0.2], ['steps', 0.18], ['zigzag', 0.12], ['tower', 0.15], ['bars', 0.15], ['movers', 0.1 + d * 0.1]];
  const pickChunk = (prev) => { let tot = 0; const p = pool.filter(c => c[0] !== prev); p.forEach(c => tot += c[1]); let x = rng() * tot; for (const c of p) { x -= c[1]; if (x <= 0) return c[0]; } return p[0][0]; };
  const count = boss ? 4 : 11 + Math.round(d * 5); // adventure chunks are longer, so a few fewer of them
  let prev = null; const start = z;
  for (let i = 0; i < count; i++) {
    if (i > 0 && i % 4 === 0) { const zr = z; z = CHUNKS.rest(api, z); pocket(api, zr, z, (i / 4) % 2 ? 1 : -1); }
    const c = i === 0 ? 'run' : pickChunk(prev); prev = c;
    const z0 = z; z = CHUNKS[c](api, z); api.sideWalls(z0, z, 11);
  }
  api.decor(start + 10, z - 10);
  if (boss) {
    api.floor(-6, 6, z, z - 6); api.checkpoint(-3, z - 2);
    const R = 19; const cz = z - 6 - R - 1; api.floor(-4, 4, z - 6, cz + R);
    api.arena(cz, R);
    L.checkpoints.push({ pos: new THREE.Vector3(0, 0, cz + R - 3), z: cz + R, lamp: null, active: false, arena: true });
    api.heartSlot(-10, 1, cz + 4); api.heartSlot(10, 1, cz + 4);
    L.minZ = cz - R - 4;
  } else {
    api.floor(-6, 6, z, z - 12); api.exit(0, z - 8);
    L.minZ = z - 14;
  }
  // make sure there are enough hidden slots for the cat mission
  let k = 0; while (L.hiddenSlots.length < 6 && k < 20) { const zz = start - rng() * (start - z); api.hiddenSlot((rng() < 0.5 ? -1 : 1) * (8 + rng() * 1.5), 0, zz); k++; }
}
