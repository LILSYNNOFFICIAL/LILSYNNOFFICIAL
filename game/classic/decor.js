// Per-world look: materials, ground, hazards, wisps, collectibles, ambient particles and signature set pieces.
// Every world gets its own treatment so no two worlds read alike. All geometry is procedural and mobile-friendly.
import * as THREE from 'three';

const UNIT = new THREE.BoxGeometry(1, 1, 1);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 8);
const CYL16 = new THREE.CylinderGeometry(1, 1, 1, 16);
const SPH = new THREE.SphereGeometry(1, 12, 8);
const CONE = new THREE.ConeGeometry(1, 1, 6);
export const SHARED_GEOS = [UNIT, CYL, CYL16, SPH, CONE];

// ---------------- procedural canvas textures (cached for the session) ----------------
const texCache = {};
function canvasTex(key, w, h, draw, repeat = true) {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return (texCache[key] = t);
}
const R = Math.random;
const noise = (g, w, h, n, base, spread, a = 1, sz = 3) => { for (let i = 0; i < n; i++) { const v = base + R() * spread; g.fillStyle = `rgba(${v},${v},${v},${a})`; g.fillRect(R() * w, R() * h, sz * R() + 1, sz * R() + 1); } };
export const PROC = {
  // training meadow: soft grass, warm red brick, honey wood floor
  grass: () => canvasTex('grass', 256, 256, (g, w, h) => {
    g.fillStyle = '#4f8a3a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const v = R(); g.fillStyle = v < 0.5 ? `rgba(120,${170 + R() * 50},80,.55)` : `rgba(40,${90 + R() * 40},30,.5)`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 3 + R() * 5); }
    for (let i = 0; i < 26; i++) { g.fillStyle = ['#ffe36a', '#ffffff', '#ff9ad0'][i % 3]; g.beginPath(); g.arc(R() * w, R() * h, 1.6, 0, 7); g.fill(); }
  }),
  redbrick: () => canvasTex('redbrick', 256, 128, (g, w, h) => {
    g.fillStyle = '#d8c8b8'; g.fillRect(0, 0, w, h);
    for (let row = 0; row < 8; row++) for (let col = -1; col < 5; col++) { const x = col * 64 + (row % 2) * 32 + 2, y = row * 16 + 2; const v = R() * 30; g.fillStyle = `rgb(${165 + v},${70 + v * 0.6},${55 + v * 0.4})`; g.fillRect(x, y, 60, 12); }
    noise(g, w, h, 900, 60, 80, 0.12);
  }),
  woodfloor: () => canvasTex('woodfloor', 256, 256, (g, w, h) => {
    for (let i = 0; i < 8; i++) { const v = R() * 25; g.fillStyle = `rgb(${190 + v},${140 + v},${90 + v * 0.6})`; g.fillRect(0, i * 32, w, 31); g.fillStyle = 'rgba(90,55,25,.5)'; g.fillRect(0, i * 32 + 31, w, 1); g.fillRect(((i * 97) % 200) + 20, i * 32, 1, 32); }
    for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(120,80,40,.12)'; g.fillRect(R() * w, R() * h, 20 + R() * 40, 1); }
  }),
  graffitiAsphalt: () => canvasTex('graffitiAsphalt', 512, 512, (g, w, h) => {
    g.fillStyle = '#17121a'; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, 20, 40, 0.8);
    g.strokeStyle = 'rgba(0,0,0,.8)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { g.beginPath(); let x = R() * w, y = R() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (R() - 0.5) * 70; y += (R() - 0.5) * 70; g.lineTo(x, y); } g.stroke(); }
    const cols = ['#ff2fa8', '#29e0ff', '#9bff3a', '#ff8a2a'];
    for (let i = 0; i < 7; i++) { g.fillStyle = cols[i % 4]; g.globalAlpha = 0.28; const x = R() * w, y = R() * h; for (let k = 0; k < 40; k++) { g.beginPath(); g.arc(x + (R() - 0.5) * 50, y + (R() - 0.5) * 50, R() * 6, 0, 7); g.fill(); } }
    g.globalAlpha = 0.7; g.fillStyle = '#e8d84a'; for (let y = 0; y < h; y += 64) g.fillRect(w / 2 - 4, y, 8, 34); g.globalAlpha = 1;
  }),
  paving: () => canvasTex('paving', 256, 256, (g, w, h) => {
    g.fillStyle = '#3a2620'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 16; y++) for (let x = -1; x < 9; x++) { const ox = (y % 2) * 16, v = R() * 30; g.fillStyle = `rgb(${150 + v},${92 + v * 0.6},${70 + v * 0.4})`; g.fillRect(x * 32 + ox + 1, y * 16 + 1, 30, 14); }
    noise(g, w, h, 1200, 60, 80, 0.25);
  }),
  cave: () => canvasTex('cave', 256, 256, (g, w, h) => {
    g.fillStyle = '#4a3828'; g.fillRect(0, 0, w, h); noise(g, w, h, 4000, 50, 60, 0.8, 4);
    for (let i = 0; i < 60; i++) { const v = 50 + R() * 40; g.fillStyle = `rgb(${v},${v * 0.85},${v * 0.65})`; g.beginPath(); g.ellipse(R() * w, R() * h, 3 + R() * 9, 2 + R() * 6, R() * 3, 0, 7); g.fill(); }
  }),
  gridFloor: () => canvasTex('gridFloor', 256, 256, (g, w, h) => {
    g.fillStyle = '#0b1222'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#0e1830' : '#0a1428'; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
    g.strokeStyle = '#29e0ff'; g.globalAlpha = 0.45; g.lineWidth = 2; for (let i = 0; i <= 256; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } g.globalAlpha = 1;
  }),
  crate: () => canvasTex('crate', 256, 256, (g, w, h) => {
    g.fillStyle = '#4a3020'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 256; y += 32) { const v = R() * 25; g.fillStyle = `rgb(${92 + v},${60 + v},${36 + v})`; g.fillRect(0, y + 2, w, 28); }
    g.strokeStyle = '#2a180c'; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14); g.beginPath(); g.moveTo(10, 10); g.lineTo(w - 10, h - 10); g.stroke();
    g.font = 'bold 44px Impact, sans-serif'; g.fillStyle = 'rgba(255,47,168,.75)'; g.textAlign = 'center'; g.fillText('SYNN', w / 2, h / 2 + 60);
  }),
  concrete: () => canvasTex('concrete', 256, 256, (g, w, h) => {
    g.fillStyle = '#8a8078'; g.fillRect(0, 0, w, h); noise(g, w, h, 5000, 100, 70, 0.5);
    g.strokeStyle = 'rgba(30,25,25,.55)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke();
  }),
  terracotta: () => canvasTex('terracotta', 256, 256, (g, w, h) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = R() * 30; g.fillStyle = `rgb(${190 + v},${100 + v * 0.5},${60 + v * 0.3})`; g.fillRect(x * 64, y * 64, 64, 64); g.strokeStyle = '#5a2a18'; g.lineWidth = 4; g.strokeRect(x * 64, y * 64, 64, 64); }
    noise(g, w, h, 900, 80, 60, 0.2);
  }),
  stoneBlock: () => canvasTex('stoneBlock', 256, 256, (g, w, h) => {
    g.fillStyle = '#2a2018'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 3; x++) { const v = 55 + R() * 30, ox = (y % 2) * 42; g.fillStyle = `rgb(${v + 12},${v + 2},${v - 10})`; g.fillRect(x * 86 + ox - 40, y * 64 + 3, 82, 58); }
    noise(g, w, h, 2500, 20, 60, 0.35); g.fillStyle = 'rgba(42,255,208,.35)'; g.font = '30px serif'; g.fillText('ᚱ ᛟ ᛉ', 70, 140);
  }),
  cabinet: () => canvasTex('cabinet', 256, 256, (g, w, h) => {
    g.fillStyle = '#1c2436'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 3; y++) { g.fillStyle = '#26324a'; g.fillRect(10, y * 84 + 8, w - 20, 72); g.fillStyle = '#c8d4f0'; g.fillRect(w / 2 - 24, y * 84 + 22, 48, 14); g.fillStyle = '#8a96b0'; g.fillRect(w / 2 - 30, y * 84 + 52, 60, 8); }
  }),
  glassHex: () => canvasTex('glassHex', 256, 256, (g, w, h) => {
    g.fillStyle = '#04101a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#00ffd0'; g.lineWidth = 2.5; g.globalAlpha = 0.8;
    const r = 22; for (let y = 0; y < 9; y++) for (let x = 0; x < 8; x++) { const cx = x * r * 1.73 + (y % 2) * r * 0.87, cy = y * r * 1.5; g.beginPath(); for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + Math.PI / 6; g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } g.closePath(); g.stroke(); }
  }),
  fence: () => canvasTex('fence', 256, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(200,190,230,.85)'; g.lineWidth = 2.5;
    for (let i = -256; i < 512; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.moveTo(i + 256, 0); g.lineTo(i, 256); g.stroke(); }
    g.fillStyle = '#ff2fa8'; g.fillRect(0, 0, w, 8); g.fillStyle = '#29e0ff'; g.fillRect(0, h - 8, w, 8);
  }),
  stucco: () => canvasTex('stucco', 256, 128, (g, w, h) => {
    g.fillStyle = '#c87a5a'; g.fillRect(0, 0, w, h); noise(g, w, h, 3000, 150, 70, 0.25);
    for (let x = 16; x < w; x += 64) { g.fillStyle = '#ffd08a'; g.fillRect(x, 30, 32, 44); g.fillStyle = '#5a2a3a'; g.fillRect(x + 2, 32, 28, 40); g.fillStyle = 'rgba(255,170,90,.8)'; g.fillRect(x + 4, 34, 24, 18); }
    g.fillStyle = '#7a3a2a'; g.fillRect(0, h - 14, w, 14);
  }),
  stoneWall: () => canvasTex('stoneWall', 256, 128, (g, w, h) => {
    g.fillStyle = '#120c08'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) { const v = 34 + R() * 34; g.fillStyle = `rgb(${v + 10},${v},${v - 8})`; g.beginPath(); g.ellipse(R() * w, R() * h, 14 + R() * 18, 8 + R() * 10, 0, 0, 7); g.fill(); }
    noise(g, w, h, 1500, 10, 40, 0.5);
  }),
  metalWall: () => canvasTex('metalWall', 256, 128, (g, w, h) => {
    g.fillStyle = '#0e1220'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < 256; x += 32) { g.fillStyle = '#18203a'; g.fillRect(x + 1, 0, 30, h); for (let y = 6; y < h; y += 10) { g.fillStyle = R() < 0.5 ? '#29e0ff' : '#3a6bff'; g.globalAlpha = R() * 0.7; g.fillRect(x + 6 + R() * 18, y, 3, 3); g.globalAlpha = 1; } }
  }),
  wetBrick: () => canvasTex('wetBrick', 256, 128, (g, w, h) => {
    g.fillStyle = '#0a0c18'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 9; x++) { const ox = (y % 2) * 16, v = 22 + R() * 20; g.fillStyle = `rgb(${v},${v + 4},${v + 18})`; g.fillRect(x * 32 + ox + 1, y * 16 + 1, 30, 14); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(41,224,255,0)'); gr.addColorStop(1, 'rgba(41,224,255,.18)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,47,168,.85)'; g.fillRect(40, 58, 70, 10); g.fillStyle = 'rgba(41,224,255,.85)'; g.fillRect(150, 40, 10, 50);
  }),
  graffitiTag: (i, col) => canvasTex('tag' + i + col, 512, 256, (g, w, h) => {
    g.clearRect(0, 0, w, h); const words = ['SYNN', 'BROKEN', 'LIL S', 'HEARTS', '369', 'NO FLINCH', 'SHADOWS', 'LOUD'];
    g.font = `bold ${90 + (i % 3) * 14}px Impact, "Arial Black", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(w / 2, h / 2); g.rotate((i % 5 - 2) * 0.06);
    g.lineWidth = 16; g.strokeStyle = '#120818'; g.strokeText(words[i % words.length], 0, 0); g.fillStyle = col; g.fillText(words[i % words.length], 0, 0);
    g.fillStyle = col; for (let k = 0; k < 8; k++) g.fillRect(-180 + R() * 360, 30 + R() * 10, 4, 20 + R() * 40); g.restore();
  }, false),
};

// ---------------- style table, one per world theme ----------------
// plat: platform material; floor: void-world floor tiles; ground: solid-world ground; wall: side boundaries
// hazard: what the "gap" is made of; wisp: Shadow Man's minions in this world; heart: collectible glow
// ambient: drifting particles; lights: level light colors; under: detail hung below platforms
export const STYLES = {
  meadow: { // training: the brick house in the meadow (daylight, no neon)
    plat: { tex: 'redbrick', color: 0xffffff, rough: 0.9, metal: 0.0 }, trim: 0.6,
    ground: { tex: 'grass', tint: 0xffffff, rough: 0.95, metal: 0.0, rep: 4 }, wall: null,
    hazard: { color: 0x3a8ad8, emissive: 0x1a5aa8, ei: 0.35, msg: 'Brr, the stream is cold! Cross on the bridge.' },
    wisp: { geo: 'ico', core: 0x1a0030, emissive: 0x7a2bff, halo: 0x9a4dff, face: true }, heart: { glow: 0xff3fa0 },
    ambient: { kind: 'motes', colors: [0xfff2b0, 0xffffff, 0xffc0e0], n: 70, size: 0.18 }, lights: 0.35,
    arena: 0x2a5a2a,
  },
  playground: {
    plat: { tex: 'rubber', color: 0xd890ff, rough: 0.7, metal: 0.0 }, trim: 2.2,
    ground: { tex: 'rubber', tint: 0x7a5a9a, rough: 0.85, metal: 0.0, rep: 6 }, wall: { tex: 'fence', alpha: true, color: 0xffffff },
    hazard: { color: 0x220040, emissive: 0x5a1aa8, ei: 0.7, msg: 'The shadow pool bites! Walk around it.' },
    wisp: { geo: 'ico', core: 0x1a0030, emissive: 0x7a2bff, halo: 0x9a4dff, face: true }, heart: { glow: 0xff3fa0 },
    ambient: { kind: 'fireflies', colors: [0xff2fa8, 0x29e0ff, 0xffd23a], n: 120, size: 0.35 }, lights: 1,
    arena: 0x140a24,
  },
  alley: {
    plat: { tex: 'crate', color: 0xffffff, rough: 0.9, metal: 0.0 }, trim: 1.6,
    ground: { tex: 'graffitiAsphalt', tint: 0xb0a0b0, rough: 0.7, metal: 0.1, rep: 3 }, wall: { tex: 'brick', color: 0xffffff },
    hazard: { color: 0x0a2a08, emissive: 0x6aff2a, ei: 0.9, msg: 'Toxic paint! Walk around it, or take the bridge.' },
    wisp: { geo: 'tetra', core: 0x081a04, emissive: 0x9bff3a, halo: 0x9bff3a, face: false, drip: true }, heart: { glow: 0x9bff3a },
    ambient: { kind: 'dust', colors: [0xff7a59, 0xff2fa8, 0x9bff3a], n: 90, size: 0.25 }, lights: 1,
    arena: 0x1a0c16,
  },
  rooftops: {
    plat: { tex: 'concrete', color: 0x9a9088, rough: 0.95, metal: 0.0 }, trim: 0.9,
    floor: { tex: 'concrete', color: 0x7a706a, rough: 0.95, metal: 0.0 }, wall: null,
    wisp: { geo: 'octa', core: 0x2a1a10, emissive: 0xffa040, halo: 0xffc070, face: false }, heart: { glow: 0xffd27a },
    ambient: { kind: 'motes', colors: [0xffe0a0, 0xffb36b, 0xffffff], n: 70, size: 0.22 }, lights: 0.6, birds: true,
    under: 'pillar', arena: 0x6a5a50,
  },
  sunset: {
    plat: { tex: 'terracotta', color: 0xffffff, rough: 0.8, metal: 0.0 }, trim: 1.8,
    ground: { tex: 'paving', tint: 0x9a7a6a, rough: 0.75, metal: 0.05, rep: 5 }, wall: { tex: 'stucco', color: 0xffffff },
    hazard: { color: 0x2a0a00, emissive: 0xff6a1a, ei: 1.0, msg: 'Hot tar! Walk around it, or take the bridge.' },
    wisp: { geo: 'dodeca', core: 0x2a0800, emissive: 0xff6a2a, halo: 0xff8a2a, face: false }, heart: { glow: 0xffb040 },
    ambient: { kind: 'lanterns', colors: [0xffa040, 0xff6a3a, 0xffd23a], n: 40, size: 0.6 }, lights: 1,
    arena: 0x3a1c18,
  },
  rain: {
    plat: { tex: 'metal', color: 0x7a8ab8, rough: 0.15, metal: 0.8 }, trim: 2.8,
    ground: { tex: 'asphalt', tint: 0x7a8aa8, rough: 0.12, metal: 0.7, rep: 5, reflect: true }, wall: { tex: 'wetBrick', color: 0xffffff },
    hazard: { color: 0x001018, emissive: 0x29e0ff, ei: 1.2, msg: 'Live wire in the puddle! Walk around it.', spark: true },
    wisp: { geo: 'octa', core: 0x000a18, emissive: 0x29e0ff, halo: 0x29e0ff, face: true }, heart: { glow: 0xff2fa8 },
    ambient: null, lights: 1.1, lightning: true, arena: 0x0a1020,
  },
  underground: {
    plat: { tex: 'stoneBlock', color: 0xffffff, rough: 0.95, metal: 0.0 }, trim: 1.2,
    ground: { tex: 'cave', tint: 0xd0b090, rough: 0.9, metal: 0.0, rep: 6 }, wall: { tex: 'stoneWall', color: 0xffffff },
    hazard: { color: 0x2a0800, emissive: 0xff4a0a, ei: 2.0, msg: 'Lava! Cross the fissure on a bridge.' },
    wisp: { geo: 'flame', core: 0x001a14, emissive: 0x2affd0, halo: 0x2affd0, face: false }, heart: { glow: 0xff8a2a },
    ambient: { kind: 'embers', colors: [0xff8a2a, 0xffd23a, 0xff3a1a], n: 90, size: 0.2 }, lights: 1.8, ceiling: true,
    under: 'stalactite', arena: 0x1a120c,
  },
  archive: {
    plat: { tex: 'cabinet', color: 0xffffff, rough: 0.35, metal: 0.7 }, trim: 2.0,
    ground: { tex: 'gridFloor', tint: 0xffffff, rough: 0.2, metal: 0.5, rep: 8, reflect: true }, wall: { tex: 'metalWall', color: 0xffffff },
    hazard: { color: 0x000818, emissive: 0x3a6bff, ei: 1.4, msg: 'Corrupted data! Walk around it.', grid: true },
    wisp: { geo: 'cube', core: 0x000a20, emissive: 0x3a8bff, halo: 0x29e0ff, face: false, glitch: true }, heart: { glow: 0x29e0ff },
    ambient: { kind: 'data', colors: [0x29e0ff, 0x3a6bff, 0xffffff], n: 110, size: 0.16 }, lights: 0.9, arena: 0x0a1020,
  },
  nebula: {
    plat: { tex: null, color: 0x8a5ad0, rough: 0.15, metal: 0.2, emissive: 0x3a1a6a, ei: 0.6, flat: true, opacity: 0.92 }, trim: 2.6,
    floor: { tex: null, color: 0x4a3a6a, emissive: 0x2a0a4a, ei: 0.4, flat: true }, wall: null,
    wisp: { geo: 'star', core: 0x10002a, emissive: 0xd070ff, halo: 0xff70e0, face: false }, heart: { glow: 0xd070ff },
    ambient: { kind: 'stardust', colors: [0xffffff, 0xd0a0ff, 0xff70e0], n: 160, size: 0.18 }, lights: 1,
    under: 'crystal', arena: 0x1a0a30,
  },
  portal: {
    plat: { tex: 'glassHex', color: 0x60fff0, rough: 0.1, metal: 0.6, emissive: 0x00ffd0, ei: 0.55, emap: true }, trim: 3.0,
    floor: { tex: 'glassHex', color: 0x60a0a0, emissive: 0x00ffd0, ei: 0.18, emap: true }, wall: null,
    wisp: { geo: 'ring', core: 0x10001a, emissive: 0xff2fd0, halo: 0x00ffd0, face: false }, heart: { glow: 0x00ffd0 },
    ambient: { kind: 'vortex', colors: [0x00ffd0, 0xff2fd0, 0xffd23a], n: 160, size: 0.22 }, lights: 1,
    under: 'rune', arena: 0x020a14,
  },
};

// textures the game ships (TEX.*) or procedural ones
export function styleTex(name, TEX) {
  if (!name) return null;
  if (TEX[name]) return TEX[name];
  return PROC[name] ? PROC[name]() : null;
}

// ---------------- wisp geometry per world ----------------
const wispGeoCache = {};
export function wispGeo(kind) {
  if (wispGeoCache[kind]) return wispGeoCache[kind];
  let g;
  if (kind === 'tetra') g = new THREE.TetrahedronGeometry(0.42, 0);
  else if (kind === 'octa') g = new THREE.OctahedronGeometry(0.38, 0);
  else if (kind === 'dodeca') g = new THREE.DodecahedronGeometry(0.34, 0);
  else if (kind === 'cube') g = new THREE.BoxGeometry(0.46, 0.46, 0.46);
  else if (kind === 'ring') g = new THREE.TorusGeometry(0.3, 0.1, 8, 20);
  else if (kind === 'star') { g = new THREE.OctahedronGeometry(0.42, 0); g.scale(0.6, 1.3, 0.6); }
  else if (kind === 'flame') { g = new THREE.ConeGeometry(0.26, 0.8, 7); g.translate(0, 0.15, 0); }
  else g = new THREE.IcosahedronGeometry(0.32, 1);
  return (wispGeoCache[kind] = g);
}
export const WISP_GEOS = () => Object.values(wispGeoCache);

// ---------------- ambient particles that follow the camera ----------------
export function makeAmbient(add, cfg, Q, glowTex) {
  if (!cfg) return null;
  const N = Math.round(cfg.n * (Q.low ? 0.55 : 1)); const B = 22, H = 14;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3), seed = [];
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    seed.push({ x: (R() - 0.5) * 2 * B, y: R() * H, z: (R() - 0.5) * 2 * B, p: R() * 6.28, s: 0.5 + R() });
    c.set(cfg.colors[i % cfg.colors.length]); col.set([c.r, c.g, c.b], i * 3);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.PointsMaterial({ size: cfg.size, map: glowTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9, sizeAttenuation: true });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; add(pts);
  const k = cfg.kind;
  return {
    update(t, dt, cam) {
      if (!cam) return;
      for (let i = 0; i < N; i++) {
        const s = seed[i];
        if (k === 'fireflies') { s.x += Math.sin(t * 0.7 * s.s + s.p) * dt * 0.8; s.z += Math.cos(t * 0.6 * s.s + s.p) * dt * 0.8; s.y = 0.5 + (s.y + Math.sin(t * s.s + s.p) * dt * 0.4) % 5; }
        else if (k === 'dust') { s.x += dt * 0.6 * s.s; s.y += Math.sin(t + s.p) * dt * 0.2; }
        else if (k === 'motes') { s.y += dt * 0.35 * s.s; s.x += Math.sin(t * 0.5 + s.p) * dt * 0.3; }
        else if (k === 'lanterns') { s.y += dt * 0.5 * s.s; s.x += Math.sin(t * 0.3 + s.p) * dt * 0.25; }
        else if (k === 'embers') { s.y += dt * 1.6 * s.s; s.x += Math.sin(t * 3 + s.p) * dt * 0.6; }
        else if (k === 'data') { s.y -= dt * 2.2 * s.s; }
        else if (k === 'stardust') { const a = dt * 0.15 * s.s; const x = s.x, z = s.z; s.x = x * Math.cos(a) - z * Math.sin(a); s.z = x * Math.sin(a) + z * Math.cos(a); s.y += Math.sin(t + s.p) * dt * 0.3; }
        else if (k === 'vortex') { const a = dt * 0.6 * s.s; const x = s.x, z = s.z; s.x = x * Math.cos(a) - z * Math.sin(a); s.z = x * Math.sin(a) + z * Math.cos(a); s.y += dt * 0.8 * s.s; }
        if (s.y > H) s.y -= H; if (s.y < 0) s.y += H;
        if (s.x > B) s.x -= 2 * B; if (s.x < -B) s.x += 2 * B;
        // wrap around the camera so the cloud always surrounds the player
        let wx = cam.x + s.x, wz = cam.z + s.z; const dx = ((wx - cam.x) % (2 * B) + 3 * B) % (2 * B) - B, dz = ((wz - cam.z) % (2 * B) + 3 * B) % (2 * B) - B;
        const baseY = k === 'stardust' || k === 'vortex' ? cam.y - H / 2 : (k === 'data' ? 0 : -0.5);
        let py = baseY + s.y;
        // keep a clear bubble around the camera: a point sprite right at the lens would fill the screen
        if (Math.abs(dx) < 5 && Math.abs(dz) < 5 && Math.abs(py - cam.y) < 4) py = cam.y + (py >= cam.y ? 4 : -4);
        pos[i * 3] = cam.x + dx; pos[i * 3 + 1] = py; pos[i * 3 + 2] = cam.z + dz;
      }
      geo.attributes.position.needsUpdate = true;
      if (k === 'fireflies' || k === 'embers') mat.opacity = 0.75 + Math.sin(t * 6) * 0.2;
    },
  };
}

// ---------------- signature set pieces per world ----------------
// called once per decoration slot along the path (outside the play lane, no colliders)
export function decorPiece(api, kind, x, z, s, i, add, neon, M) {
  const { rng, pal, L } = api; const r = (a, b) => a + (b - a) * rng(); const pick = (a) => a[Math.floor(rng() * a.length)];
  const mesh = (geo, mat, px, py, pz, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.scale.set(sx, sy, sz); return add(m); };
  const landmark = i % 5 === 2;
  if (kind === 'meadow') { // trees, flower patches, the odd rock: soft and green
    const v = Math.floor(rng() * 4);
    if (v <= 1) { const trunk = new THREE.MeshStandardMaterial({ color: 0x6a4428, roughness: 1 }); const leaf = new THREE.MeshStandardMaterial({ color: pick([0x3f8a3a, 0x4f9a40, 0x6aa84a]), roughness: 0.9, flatShading: true });
      const hgt = r(2.2, 3.6); mesh(CYL, trunk, x, hgt / 2, z, 0.28, hgt, 0.28);
      for (let k = 0; k < 3; k++) mesh(new THREE.IcosahedronGeometry(1, 0), leaf, x + r(-0.6, 0.6), hgt + r(0, 1.2), z + r(-0.6, 0.6), r(1.3, 2), r(1.1, 1.6), r(1.3, 2)); }
    else if (v === 2) { const cols = [0xff7ab8, 0xffe36a, 0xffffff, 0xb08aff]; for (let k = 0; k < 9; k++) { const fm = new THREE.MeshStandardMaterial({ color: pick(cols), roughness: 0.6, emissive: 0x111111 }); mesh(SPH, fm, x + r(-1.5, 1.5), 0.25, z + r(-1.5, 1.5), 0.16, 0.12, 0.16); } }
    else mesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x8a8a80, roughness: 1, flatShading: true }), x, 0.3, z, r(0.6, 1.3), r(0.4, 0.8), r(0.6, 1.2));
    return;
  }

  if (kind === 'playground') {
    const v = landmark ? 2 : Math.floor(rng() * 5);
    if (v === 0) { // swing frame
      const m = neon(pal[2], 1.6); api.tube([x - 1, 0, z + 2], [x, 3.5, z + 2], 0.07, m); api.tube([x + 1, 0, z + 2], [x, 3.5, z + 2], 0.07, m); api.tube([x - 1, 0, z - 2], [x, 3.5, z - 2], 0.07, m); api.tube([x + 1, 0, z - 2], [x, 3.5, z - 2], 0.07, m); api.tube([x, 3.5, z + 2], [x, 3.5, z - 2], 0.08, neon(pal[0], 2.5));
      const piv = new THREE.Group(); piv.position.set(x, 3.5, z); add(piv); const seat = new THREE.Mesh(UNIT, neon(pal[1], 1.8)); seat.scale.set(0.5, 0.06, 0.8); seat.position.y = -2.8; piv.add(seat);
      for (const dz of [-0.35, 0.35]) { const c = new THREE.Mesh(CYL, M.chrome); c.scale.set(0.02, 2.8, 0.02); c.position.set(0, -1.4, dz); piv.add(c); }
      L.swings.push({ piv, ph: rng() * 6 });
    } else if (v === 1) { // spring rider
      api.tube([x, 0, z], [x, 0.7, z], 0.12, neon(pal[1], 1.2)); const b = mesh(SPH, neon(pal[3], 1.4), x, 1.05, z, 0.45, 0.4, 0.6); const ph = rng() * 6; L.anims.push(t => { b.rotation.z = Math.sin(t * 2 + ph) * 0.25; });
    } else if (v === 2) { // carousel (landmark)
      const g = new THREE.Group(); g.position.set(x + s * 2, 0, z); add(g);
      const disc = new THREE.Mesh(CYL16, neon(pal[0], 0.8)); disc.scale.set(3, 0.25, 3); disc.position.y = 0.15; g.add(disc);
      const top = new THREE.Mesh(CONE, neon(pal[2], 1.4)); top.scale.set(3.3, 1.4, 3.3); top.position.y = 3.6; g.add(top);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const p = new THREE.Mesh(CYL, neon(pal[k % 4], 2)); p.scale.set(0.06, 3.0, 0.06); p.position.set(Math.cos(a) * 2.4, 1.6, Math.sin(a) * 2.4); g.add(p); const h = new THREE.Mesh(SPH, neon(pal[(k + 1) % 4], 1.6)); h.scale.set(0.3, 0.3, 0.5); h.position.set(Math.cos(a) * 2.4, 1.2, Math.sin(a) * 2.4); g.add(h); }
      const ph = rng() * 6; L.anims.push(t => { g.rotation.y = t * 0.6 + ph; });
    } else if (v === 3) { // climbing dome
      const d = new THREE.LineSegments(M.domeGeo, new THREE.LineBasicMaterial({ color: pal[1] })); d.position.set(x, 0, z); d.scale.setScalar(2.2); add(d);
      mesh(SPH, neon(pal[0], 2), x, 2.3, z, 0.25, 0.25, 0.25);
    } else { // ball lamp
      api.tube([x, 0, z], [x, 2.5, z], 0.08, neon(pal[3], 1.5)); mesh(SPH, neon(pal[0], 1.2), x, 2.8, z, 0.5, 0.5, 0.5);
    }
  } else if (kind === 'alley') {
    const h = 7 + rng() * 10; mesh(UNIT, M.building, s * 17, h / 2, z, 6, h, 6);
    // graffiti tag on the building face
    if (rng() < 0.85) { const tag = new THREE.Mesh(M.plane, new THREE.MeshBasicMaterial({ map: PROC.graffitiTag(i, '#' + new THREE.Color(pick(pal)).getHexString()), transparent: true, toneMapped: false, depthWrite: false })); tag.scale.set(5, 2.5, 1); tag.position.set(s * 13.95, 2 + rng() * 2.5, z); tag.rotation.y = -s * Math.PI / 2; add(tag); }
    // fire escape
    if (rng() < 0.5) { const fm = M.iron; for (let k = 1; k <= 3; k++) { const y = k * 3; mesh(UNIT, fm, s * 13.6, y, z, 0.9, 0.06, 4); api.tube([s * 13.15, y, z - 2], [s * 13.15, y + 1, z - 2], 0.03, fm); api.tube([s * 13.15, y, z + 2], [s * 13.15, y + 1, z + 2], 0.03, fm); api.tube([s * 13.15, y + 1, z - 2], [s * 13.15, y + 1, z + 2], 0.03, fm); } api.tube([s * 13.4, 3, z - 1.5], [s * 13.4, 9, z + 1.5], 0.04, fm); }
    if (rng() < 0.45) { mesh(UNIT, M.dumpster, s * 12.6, 0.6, z + 2, 1.2, 1.2, 2.2); mesh(UNIT, M.dumpsterLid, s * 12.6, 1.25, z + 2, 1.3, 0.08, 2.3); }
    if (landmark) { // string lights across the alley, high above the lane
      const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push(new THREE.Vector3(-13 + 26 * t, 7.5 - Math.sin(t * Math.PI) * 1.2, z)); }
      for (let k = 0; k < 10; k++) api.tube(pts[k].toArray(), pts[k + 1].toArray(), 0.015, M.iron);
      for (let k = 1; k < 10; k++) mesh(SPH, neon(pal[k % 4], 3), pts[k].x, pts[k].y - 0.15, z, 0.09, 0.12, 0.09);
    }
  } else if (kind === 'rooftops') {
    const h = 10 + rng() * 25, bx = s * (20 + rng() * 10), cy = -h / 2 + 4 * rng(); mesh(UNIT, M.building, bx, cy, z, 8, h, 8);
    const ty = cy + h / 2; // roof of that building
    const v = landmark ? 0 : Math.floor(rng() * 4);
    if (v === 0) { // water tower on a far roof
      const wx = bx; const base = mesh(CYL16, M.wood, wx, ty + 3.4, z, 1.6, 2.4, 1.6);
      mesh(CONE, M.roof, wx, ty + 5.2, z, 1.8, 1.0, 1.8); for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) api.tube([wx + dx, ty, z + dz], [wx + dx * 0.8, ty + 2.2, z + dz * 0.8], 0.07, M.iron);
      void base;
    } else if (v === 1) { // antenna with blinking light
      api.tube([bx, ty, z], [bx, ty + 9, z], 0.08, M.iron); const l = mesh(SPH, neon(0xff3030, 3), bx, ty + 9.2, z, 0.2, 0.2, 0.2); const ph = rng() * 6; L.anims.push(t => { l.visible = Math.sin(t * 3 + ph) > 0.2; });
    } else if (v === 2) { // billboard
      const bb = api.sign(pick(['LIL SYNN', 'SHADOWS', 'BROKEN HEARTS', 'RISE']), '#' + new THREE.Color(pick([0xff5fa8, 0xffd23a, 0x29e0ff])).getHexString(), bx - s * 3, ty + 4, z, 8, -s * Math.PI / 2);
      void bb; api.tube([bx - s * 3, ty, z - 2], [bx - s * 3, ty + 3, z - 2], 0.08, M.iron); api.tube([bx - s * 3, ty, z + 2], [bx - s * 3, ty + 3, z + 2], 0.08, M.iron);
    } else { // AC units
      for (let k = 0; k < 3; k++) mesh(UNIT, M.ac, bx + (k - 1) * 2, ty + 0.6, z + r(-2, 2), 1.4, 1.2, 1.4);
    }
  } else if (kind === 'city') {
    const h = 14 + rng() * 32; mesh(UNIT, M.tower, s * 19, h / 2, z, 8, h, 8);
    for (let k = 0; k < 6; k++) mesh(UNIT, k % 3 ? M.windowWarm : neon(pal[k % 4], 1.4), s * 14.97, 4 + k * (h / 7), z, 0.05, 0.9, 6);
    const v = Math.floor(rng() * 3);
    if (v === 0) { // palm tree
      const px = s * 12.8; api.tube([px, 0, z + 3], [px + s * 0.5, 6, z + 3.2], 0.18, M.trunk);
      for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; const leaf = mesh(UNIT, M.leaf, px + s * 0.5 + Math.cos(a) * 1.1, 5.9, z + 3.2 + Math.sin(a) * 1.1, 2.4, 0.06, 0.5); leaf.rotation.y = -a; leaf.rotation.z = 0.35; }
    } else if (v === 1) { // street lamp
      api.tube([s * 12.6, 0, z - 3], [s * 12.6, 5, z - 3], 0.07, M.iron); api.tube([s * 12.6, 5, z - 3], [s * 11.6, 5.3, z - 3], 0.05, M.iron); mesh(SPH, neon(0xffc070, 2.8), s * 11.6, 5.15, z - 3, 0.28, 0.2, 0.28);
    } else { mesh(UNIT, M.awning, s * 13.2, 3, z, 1.6, 0.12, 5); }
    if (landmark) api.sign(pick(['SUNSET CITY', 'LIL SYNN LIVE', 'GOLD HOUR']), '#ffb040', s * 14.9, h * 0.6, z, 9, -s * Math.PI / 2);
  } else if (kind === 'rain') {
    const h = 8 + rng() * 14; mesh(UNIT, M.building, s * 17, h / 2, z, 6, h, 6);
    const words = ['SYNN', 'OPEN 24H', 'RAMEN', 'NEON', 'HEARTS', 'BAR'];
    if (rng() < 0.8) { const sg = api.sign(pick(words), '#' + new THREE.Color(pick(pal)).getHexString(), s * 13.9, 3 + rng() * 4, z, 4.5, -s * Math.PI / 2); void sg; }
    if (rng() < 0.6) { mesh(UNIT, neon(pick(pal), 0.9), s * 13.2, 2.8, z + 2.5, 1.6, 0.08, 3); }
    if (rng() < 0.4) { mesh(UNIT, M.vending, s * 12.9, 1.0, z - 2.5, 0.9, 2.0, 1.2); mesh(UNIT, neon(0x29e0ff, 1.6), s * 12.42, 1.3, z - 2.5, 0.02, 1.2, 0.9); }
    // reflective puddles on the ground next to the walls
    if (rng() < 0.6) { const pd = new THREE.Mesh(M.disc, M.puddle); pd.rotation.x = -Math.PI / 2; pd.position.set(s * (6 + rng() * 3), 0.012, z + r(-3, 3)); pd.scale.set(1 + rng() * 1.5, 0.6 + rng(), 1); add(pd); }
  } else if (kind === 'underground') {
    mesh(CYL, M.pillar, s * 12.5, 6, z, 0.8, 12, 0.8);
    const fire = mesh(SPH, neon(0xff8a2a, 3), s * 11.7, 2.6, z, 0.18, 0.26, 0.18); const ph = rng() * 6; L.anims.push(t => { fire.scale.y = 0.22 + Math.sin(t * 13 + ph) * 0.05; });
    api.tube([s * 11.75, 2.0, z], [s * 12.2, 2.4, z], 0.04, M.iron);
    const v = landmark ? 0 : Math.floor(rng() * 4);
    if (v === 0) { // broken statue of a hooded figure
      const sx = s * 15.5; mesh(UNIT, M.stone, sx, 0.6, z, 1.8, 1.2, 1.8); mesh(CYL, M.stone, sx, 2.4, z, 0.55, 2.4, 0.55); const hd = mesh(SPH, M.stone, sx, 4.0, z, 0.55, 0.65, 0.55); hd.rotation.z = 0.3;
      mesh(UNIT, M.stone, sx + 0.9, 0.2, z + 1.2, 0.6, 0.4, 0.5);
    } else if (v === 1) { // glowing crystals
      for (let k = 0; k < 4; k++) { const c = mesh(CONE, M.crystalTeal, s * (14 + r(-1, 1)), 0.6, z + r(-2, 2), 0.3 + rng() * 0.3, 1.2 + rng() * 1.4, 0.3 + rng() * 0.3); c.rotation.z = r(-0.4, 0.4); }
    } else if (v === 2) { // relic urns
      for (let k = 0; k < 3; k++) mesh(SPH, M.urn, s * 13.8, 0.5, z + (k - 1) * 1.1, 0.4, 0.55, 0.4);
    } else { // mine-cart rails along the wall
      for (const dx of [-0.5, 0.5]) mesh(UNIT, M.iron, s * 9.6 + dx, 0.05, z, 0.08, 0.1, 9);
      for (let k = -4; k <= 4; k += 1.2) mesh(UNIT, M.wood, s * 9.6, 0.02, z + k, 1.4, 0.06, 0.25);
    }
    // ceiling stalactites above the cave
    for (let k = 0; k < 2; k++) { const st = mesh(CONE, M.stone, r(-10, 10), 13, z + r(-3, 3), 0.5 + rng() * 0.6, 2 + rng() * 3, 0.5 + rng() * 0.6); st.rotation.x = Math.PI; }
  } else if (kind === 'archive') {
    mesh(UNIT, M.shelf, s * 13, 3.5, z, 1.2, 7, 5);
    for (let k = 0; k < 5; k++) mesh(UNIT, neon(k % 2 ? pal[0] : pal[2], 1.0), s * 12.38, 0.8 + k * 1.3, z, 0.1, 0.25, 4.6);
    const v = landmark ? 0 : Math.floor(rng() * 3);
    if (v === 0) { // giant spinning vinyl record
      const g = new THREE.Group(); g.position.set(s * 16, 5, z); g.rotation.y = Math.PI / 2; add(g);
      const rec = new THREE.Mesh(CYL16, M.vinyl); rec.scale.set(3.2, 0.1, 3.2); rec.rotation.x = Math.PI / 2; g.add(rec);
      const lab = new THREE.Mesh(CYL16, neon(pal[0], 1.4)); lab.scale.set(1.0, 0.12, 1.0); lab.rotation.x = Math.PI / 2; g.add(lab);
      L.anims.push(t => { g.rotation.x = t * 0.8; });
    } else if (v === 1) { // server rack with blinking LEDs
      mesh(UNIT, M.rack, s * 15, 2.5, z + 3, 1.6, 5, 1.6);
      const leds = []; for (let k = 0; k < 8; k++) leds.push(mesh(UNIT, neon(k % 3 ? 0x29e0ff : 0x2aff8a, 3), s * 14.18, 0.6 + k * 0.55, z + 3 + r(-0.5, 0.5), 0.03, 0.08, 0.15));
      const ph = rng() * 6; L.anims.push(t => { leds.forEach((l, k) => { l.visible = Math.sin(t * (3 + k) + ph + k) > -0.3; }); });
    } else { // floating holo file card
      const card = new THREE.Mesh(M.plane, M.holo); card.scale.set(2.4, 1.5, 1); card.position.set(s * 10.5, 4.5 + rng() * 2, z); add(card); const ph = rng() * 6; L.anims.push(t => { card.position.y += Math.sin(t * 1.5 + ph) * 0.004; card.rotation.y = Math.sin(t * 0.7 + ph) * 0.6; });
    }
    if (rng() < 0.5) mesh(UNIT, neon(0x9ab8ff, 1.6), 0, 9, z, 6, 0.08, 0.3); // ceiling light strip
  } else if (kind === 'nebula') {
    const a = new THREE.Mesh(M.rockGeo, M.asteroid); a.scale.setScalar(0.8 + rng() * 2); a.position.set(s * (12 + rng() * 15), -6 + rng() * 14, z); add(a);
    const sp = 0.2 + rng() * 0.5; L.anims.push(t => { a.rotation.x = t * sp; a.rotation.y = t * sp * 0.7; });
    if (landmark) { // ringed planet far away
      const px = s * (40 + rng() * 15), py = 8 + rng() * 10; mesh(SPH, neon(pick(pal), 0.5), px, py, z, 5, 5, 5);
      const ring = new THREE.Mesh(M.planetRing, neon(0xffd0ff, 1.2)); ring.position.set(px, py, z); ring.rotation.x = 1.2; ring.rotation.y = 0.3; add(ring);
    } else if (rng() < 0.5) { // crystal spire rising from below
      const c = mesh(CONE, M.crystalViolet, s * (11 + rng() * 6), -8, z + r(-3, 3), 0.8, 10 + rng() * 6, 0.8); void c;
    }
  } else if (kind === 'portal') {
    const rr = new THREE.Mesh(new THREE.TorusGeometry(3 + rng() * 4, 0.12, 8, 48), neon(pick(pal), 2.2)); rr.position.set(s * (14 + rng() * 10), rng() * 8, z); rr.rotation.y = rng() * 3; add(rr);
    const sp = 0.2 + rng() * 0.4; L.anims.push(t => { rr.rotation.x = t * sp; });
    if (rng() < 0.6) { // floating monolith with glyphs
      const mo = mesh(UNIT, M.monolith, s * (12 + rng() * 4), 3 + rng() * 3, z + r(-4, 4), 1.2, 5, 0.4); const ph = rng() * 6; const y0 = mo.position.y; L.anims.push(t => { mo.position.y = y0 + Math.sin(t * 0.8 + ph) * 0.5; mo.rotation.y = t * 0.2 + ph; });
    }
    if (landmark) { // stacked vortex rings high above
      for (let k = 0; k < 4; k++) { const v = new THREE.Mesh(M.vortexRing, neon(pal[k % 2], 2.5)); v.position.set(0, 16 + k * 1.2, z); v.rotation.x = Math.PI / 2; v.scale.setScalar(1 - k * 0.18); add(v); L.anims.push(t => { v.rotation.z = t * (0.5 + k * 0.3); }); }
    }
  }
}

// shared materials for set pieces (built once per level, cheap)
export function decorMats(theme) {
  const std = (o) => new THREE.MeshStandardMaterial(o);
  return {
    chrome: std({ color: 0xaaaacc, metalness: 1, roughness: 0.3 }),
    iron: std({ color: 0x2a2630, metalness: 0.8, roughness: 0.5 }),
    building: std({ color: theme.decor === 'rain' ? 0x0c1020 : theme.decor === 'rooftops' ? 0x5a4a58 : 0x1a1420, roughness: 0.8, emissive: theme.decor === 'rooftops' ? 0x1a1018 : 0x0a0610, emissiveIntensity: 1 }),
    tower: std({ color: 0x2a1830, roughness: 0.6, metalness: 0.3, emissive: 0x1a0a10, emissiveIntensity: 1 }),
    windowWarm: std({ color: 0xffc070, emissive: 0xffa040, emissiveIntensity: 1.5 }),
    dumpster: std({ color: 0x1a4a2a, roughness: 0.6, metalness: 0.3 }), dumpsterLid: std({ color: 0x0f2a18, roughness: 0.5 }),
    wood: std({ color: 0x6a4a30, roughness: 0.9 }), roof: std({ color: 0x3a2a22, roughness: 0.9 }), ac: std({ color: 0xb0b0b8, roughness: 0.5, metalness: 0.6 }),
    trunk: std({ color: 0x5a3a22, roughness: 0.9 }), leaf: std({ color: 0x1a4a22, emissive: 0x401a00, emissiveIntensity: 0.4, roughness: 0.8, side: THREE.DoubleSide }),
    awning: std({ color: 0xff6a3a, roughness: 0.7, emissive: 0x401000, emissiveIntensity: 0.6 }),
    vending: std({ color: 0x1a2a4a, roughness: 0.3, metalness: 0.5, emissive: 0x0a1a3a, emissiveIntensity: 1 }),
    puddle: std({ color: 0x0a1020, roughness: 0.02, metalness: 1.0, envMapIntensity: 2, transparent: true, opacity: 0.85 }),
    pillar: std({ color: 0x3a3028, roughness: 0.9 }), stone: std({ color: 0x6a5e50, roughness: 0.95, flatShading: true }),
    urn: std({ color: 0x8a5a2a, roughness: 0.5, metalness: 0.4, emissive: 0x2a1000, emissiveIntensity: 0.5 }),
    crystalTeal: std({ color: 0x2affd0, emissive: 0x2affd0, emissiveIntensity: 1.6, roughness: 0.1, flatShading: true }),
    crystalViolet: std({ color: 0x9a4dff, emissive: 0x5a1aa8, emissiveIntensity: 1.2, roughness: 0.1, flatShading: true, transparent: true, opacity: 0.85 }),
    shelf: std({ color: 0x1a2030, metalness: 0.6, roughness: 0.4 }), rack: std({ color: 0x0c0f18, metalness: 0.7, roughness: 0.3 }),
    vinyl: std({ color: 0x050508, roughness: 0.25, metalness: 0.6 }),
    holo: new THREE.MeshBasicMaterial({ color: 0x29e0ff, transparent: true, opacity: 0.25, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    asteroid: std({ color: 0x3a2a5a, roughness: 0.6, emissive: 0x5a1aa8, emissiveIntensity: 0.25, flatShading: true }),
    monolith: std({ color: 0x05030a, roughness: 0.15, metalness: 0.9, emissive: 0x00ffd0, emissiveIntensity: 0.15 }),
    plane: new THREE.PlaneGeometry(1, 1), disc: new THREE.CircleGeometry(1, 20),
    domeGeo: new THREE.WireframeGeometry(new THREE.SphereGeometry(1, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2)),
    rockGeo: new THREE.IcosahedronGeometry(1, 0), planetRing: new THREE.RingGeometry(6.5, 9, 48), vortexRing: new THREE.TorusGeometry(6, 0.18, 8, 48),
  };
}

// detail hung under a platform (never in the way of the player)
export function underDetail(api, kind, x, top, z, w, dd, h, add, M) {
  if (!kind) return;
  const bottom = top - h;
  if (kind === 'stalactite') { const c = new THREE.Mesh(CONE, M.stone); c.scale.set(Math.min(w, dd) * 0.35, 0.9, Math.min(w, dd) * 0.35); c.rotation.x = Math.PI; c.position.set(x, bottom - 0.45, z); add(c); }
  else if (kind === 'crystal') { for (let k = 0; k < 2; k++) { const c = new THREE.Mesh(CONE, M.crystalViolet); c.scale.set(0.25, 0.8 + k * 0.5, 0.25); c.rotation.x = Math.PI; c.position.set(x + (k ? 0.4 : -0.4) * w * 0.4, bottom - 0.5 - k * 0.25, z); add(c); } }
  else if (kind === 'rune') { const r = new THREE.Mesh(M.disc, new THREE.MeshBasicMaterial({ color: 0xff2fd0, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); r.rotation.x = Math.PI / 2; r.position.set(x, bottom - 0.05, z); r.scale.setScalar(Math.min(w, dd) * 0.45); add(r); }
  else if (kind === 'pillar' && top > 0.5) { const p = new THREE.Mesh(UNIT, M.building); p.scale.set(w * 0.6, Math.max(0.5, bottom + 8), dd * 0.6); p.position.set(x, (bottom - 8) / 2, z); add(p); }
}
