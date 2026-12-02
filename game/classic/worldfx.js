// World/level visuals, part 2 (graphics worker 2, 2026-12-02): per-world colour grade, far skylines and landmarks,
// ground decals, and special boss-arena dressing. Procedural only (no model files), instanced where it repeats,
// and scaled down on LOW. Nothing here has a collider: it is all outside the play lane or flat on the floor,
// so tests/levelcheck.mjs and gameplay are unaffected.
import * as THREE from 'three';

// ---------------- per-world colour grade (used by main.js GradeShader + the LOW CSS vignette) ----------------
// sat/contrast as usual; sh = shadow tint, hi = highlight tint (split toning), vig = vignette strength
export const LOOKS = {
  meadow:     { sat: 1.06, contrast: 1.04, sh: [0.98, 0.97, 1.03], hi: [1.04, 1.01, 0.95], vig: 0.24 },
  playground: { sat: 1.16, contrast: 1.08, sh: [0.95, 0.90, 1.10], hi: [1.05, 0.98, 1.02], vig: 0.34 },
  alley:      { sat: 1.12, contrast: 1.12, sh: [0.90, 0.97, 1.08], hi: [1.08, 0.98, 0.90], vig: 0.38 },
  rooftops:   { sat: 1.06, contrast: 1.03, sh: [0.96, 0.95, 1.07], hi: [1.07, 1.00, 0.90], vig: 0.22 },
  city:       { sat: 1.12, contrast: 1.07, sh: [0.94, 0.90, 1.09], hi: [1.10, 0.98, 0.86], vig: 0.32 },
  rain:       { sat: 0.94, contrast: 1.10, sh: [0.90, 0.98, 1.12], hi: [1.02, 0.98, 1.06], vig: 0.42 },
  underground:{ sat: 1.02, contrast: 1.12, sh: [0.90, 0.99, 1.00], hi: [1.10, 0.98, 0.84], vig: 0.48 },
  archive:    { sat: 0.90, contrast: 1.08, sh: [0.92, 0.96, 1.10], hi: [1.00, 1.02, 1.06], vig: 0.40 },
  nebula:     { sat: 1.18, contrast: 1.05, sh: [0.98, 0.88, 1.12], hi: [1.04, 0.98, 1.06], vig: 0.30 },
  portal:     { sat: 1.15, contrast: 1.08, sh: [0.88, 1.02, 1.06], hi: [1.08, 0.96, 1.06], vig: 0.34 },
};
export function lookFor(theme, boss) {
  const b = LOOKS[theme.decor] || LOOKS.playground;
  return boss ? Object.assign({}, b, { vig: b.vig + 0.08, contrast: b.contrast + 0.04, sat: b.sat + 0.04 }) : b;
}
// LOW preset has no grade pass: a CSS vignette overlay costs nothing on the GPU.
let vigEl = null;
export function setCssVignette(app, on, look) {
  if (!vigEl && app) { vigEl = document.createElement('div'); vigEl.id = 'lsbhVig'; vigEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:0;transition:opacity .6s'; app.appendChild(vigEl); }
  if (!vigEl) return;
  vigEl.style.display = on ? 'block' : 'none';
  if (on && look) { const a = Math.min(0.75, look.vig * 1.5).toFixed(2); vigEl.style.background = `radial-gradient(ellipse at 50% 46%, rgba(0,0,0,0) 52%, rgba(4,0,10,${a}) 100%)`; }
}

// ---------------- small procedural textures ----------------
const texCache = {};
function canvasTex(key, w, h, draw, srgb = true) {
  if (texCache[key]) return texCache[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return (texCache[key] = t);
}
const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647);
// lit windows on a dark facade (emissive map for skyline towers)
function windowTex(warm) {
  return canvasTex('win' + warm, 64, 128, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const r = R(warm ? 7 : 11);
    for (let y = 4; y < h - 4; y += 8) for (let x = 4; x < w - 4; x += 8) {
      const v = r(); if (v < 0.45) continue;
      g.fillStyle = warm ? (v > 0.9 ? '#ffe2a0' : v > 0.7 ? '#ffb060' : '#c86a30') : (v > 0.9 ? '#9ff6ff' : v > 0.7 ? '#ff7ad9' : '#4a6bff');
      g.globalAlpha = 0.45 + v * 0.55; g.fillRect(x, y, 4, 5);
    }
    g.globalAlpha = 1;
  });
}
// vertical gradient for light pillars / beams (white at the bottom, fading up), alpha in the red channel via colour
function beamTex() {
  return canvasTex('beam', 8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
}
// round soft decal (puddle / paint splat / glow crack base)
function blobTex(kind) {
  return canvasTex('blob' + kind, 128, 128, (g, w, h) => {
    const r = R(kind.length * 31 + 5); g.clearRect(0, 0, w, h);
    if (kind === 'splat') {
      g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 30, 0, 7); g.fill();
      for (let i = 0; i < 14; i++) { const a = r() * 6.28, d = 30 + r() * 26, s = 3 + r() * 9; g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, s, 0, 7); g.fill(); g.fillRect(64 + Math.cos(a) * 20 - 2, 64 + Math.sin(a) * 20 - 2, Math.cos(a) * (d - 20), 4); }
    } else if (kind === 'crack') {
      g.strokeStyle = '#fff'; g.lineCap = 'round';
      const branch = (x, y, a, len, wd) => { if (wd < 0.6 || len < 4) return; const nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len; g.lineWidth = wd; g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); branch(nx, ny, a + (r() - 0.5) * 1.2, len * 0.8, wd * 0.75); if (r() < 0.45) branch(nx, ny, a + (r() < 0.5 ? 1 : -1) * (0.6 + r() * 0.6), len * 0.6, wd * 0.6); };
      for (let i = 0; i < 4; i++) branch(64, 64, i * 1.57 + r(), 14, 4);
    } else if (kind === 'glyph') {
      g.strokeStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(64, 64, 42, 0, 7); g.stroke();
      for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28; g.save(); g.translate(64 + Math.cos(a) * 47, 64 + Math.sin(a) * 47); g.rotate(a); g.fillStyle = '#fff'; g.fillRect(-2, -3, 4, 6); g.restore(); }
      g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; g.lineTo(64 + Math.cos(a) * 30, 64 + Math.sin(a) * 30); } g.closePath(); g.stroke();
    } else { // puddle
      const gr = g.createRadialGradient(64, 64, 10, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.75, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); for (let i = 0; i < 24; i++) { const a = i / 24 * 6.28, d = 48 + r() * 14; g.lineTo(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); } g.closePath(); g.fill();
    }
  });
}
// the boss-arena floor sigil: rings, runes and a broken heart in the middle
function sigilTex() {
  return canvasTex('sigil', 512, 512, (g, w, h) => {
    const c = 256; g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.fillStyle = '#fff';
    for (const [r, lw] of [[250, 6], [236, 2], [190, 3], [120, 2]]) { g.lineWidth = lw; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }
    for (let i = 0; i < 36; i++) { const a = i / 36 * 6.28; g.save(); g.translate(c + Math.cos(a) * 213, c + Math.sin(a) * 213); g.rotate(a + 1.57); g.fillRect(-3, -9, 6, i % 3 ? 10 : 18); g.restore(); }
    g.lineWidth = 2.5; for (let k = 0; k < 2; k++) { g.beginPath(); for (let i = 0; i <= 3; i++) { const a = i / 3 * 6.28 + k * Math.PI / 3 - 1.57; g.lineTo(c + Math.cos(a) * 190, c + Math.sin(a) * 190); } g.stroke(); }
    // broken heart
    g.save(); g.translate(c, c + 6); g.scale(2.4, 2.4); g.beginPath(); g.moveTo(0, 18); g.bezierCurveTo(-34, -4, -18, -30, 0, -12); g.bezierCurveTo(18, -30, 34, -4, 0, 18); g.fill();
    g.globalCompositeOperation = 'destination-out'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -12); g.lineTo(-4, -2); g.lineTo(3, 4); g.lineTo(-2, 12); g.lineTo(0, 18); g.stroke(); g.restore();
  }, false);
}

// ---------------- far skylines + landmarks (per world) ----------------
const BOX = new THREE.BoxGeometry(1, 1, 1); BOX.translate(0, 0.5, 0);
const CONE = new THREE.ConeGeometry(1, 1, 7); CONE.translate(0, 0.5, 0);
const OCTA = new THREE.OctahedronGeometry(1, 0);
const KEEP = [BOX, CONE, OCTA];
function inst(geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, n); m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; return m; }
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();
function setI(im, i, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0) { _e.set(rx, ry, rz); _q.setFromEuler(_e); _m.compose(_p.set(x, y, z), _q, _s.set(sx, sy, sz)); im.setMatrixAt(i, _m); }

// slots along both sides of the level, beyond the ground plane (|x| >= 44)
function sideSlots(L, step, r, near = 46, far = 80) {
  const out = []; const z0 = L.maxZ + 30, z1 = L.minZ - 40;
  for (let z = z0; z > z1; z -= step * (0.7 + r() * 0.6)) for (const s of [-1, 1]) out.push({ x: s * (near + r() * (far - near)), z, s });
  return out;
}

export function dressWorld({ L, theme, Q, add, n }) {
  const kind = theme.decor; const pal = theme.palette; const r = R(n * 977 + 3); const low = !!Q.low;
  const anims = []; const step = low ? 13 : 8;
  const fogC = new THREE.Color(theme.fog[0]);
  // a dark silhouette material that still reads against the fog/sky
  const sil = (k = 0.55) => new THREE.MeshStandardMaterial({ color: fogC.clone().multiplyScalar(k), roughness: 0.9, metalness: 0.1 });
  const glow = (c, i = 2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.4 });

  if (kind === 'city' || kind === 'rain' || kind === 'alley' || kind === 'rooftops') {
    // skyline towers with lit windows; rain = cool neon, the rest warm
    const warm = kind !== 'rain';
    const mat = new THREE.MeshStandardMaterial({ color: fogC.clone().multiplyScalar(0.5), roughness: 0.6, metalness: 0.3, emissive: 0xffffff, emissiveIntensity: kind === 'rooftops' ? 0.5 : 1.1, emissiveMap: windowTex(warm) });
    const slots = sideSlots(L, step * 0.7, r, 44, 95); const im = inst(BOX, mat, slots.length);
    const yb = kind === 'rooftops' ? -32 : 0;
    slots.forEach((s, i) => { const w = 6 + r() * 9, h = (kind === 'alley' ? 18 : 22) + r() * (kind === 'rooftops' ? 30 : 46) * (Math.abs(s.x) / 70); setI(im, i, s.x, yb, s.z, w, h - yb * 0.6, 6 + r() * 8, (r() - 0.5) * 0.3); });
    add(im);
    // neon roof strips / antenna beacons on some towers
    if (!low) { const beacons = slots.filter(() => r() < 0.35); const bm = inst(BOX, glow(kind === 'rain' ? pal[0] : pal[1], 3), beacons.length);
      beacons.forEach((s, i) => setI(bm, i, s.x, yb + 40 + r() * 20, s.z, 0.35, 0.35, 0.35)); add(bm);
      anims.push(t => { bm.material.emissiveIntensity = 2 + Math.sin(t * 3) * 1.5; }); }
    if (kind === 'rain' && !low) { // tall vertical neon signs on the street-side towers
      const signs = slots.filter((s) => Math.abs(s.x) < 60 && r() < 0.5); const sm = inst(BOX, glow(pal[1], 2.6), signs.length);
      signs.forEach((s, i) => setI(sm, i, s.x - s.s * 4, 4 + r() * 6, s.z, 0.25, 6 + r() * 6, 1.2)); add(sm);
    }
  } else if (kind === 'playground') {
    // a far-off fairground: ferris wheels, circus tents and string lights
    const wheels = []; const nW = low ? 2 : 4;
    for (let i = 0; i < nW; i++) {
      const g = new THREE.Group(); const s = i % 2 ? 1 : -1; g.position.set(s * (52 + r() * 14), 0, L.maxZ - (i + 0.5) * (L.maxZ - L.minZ + 40) / nW);
      const rad = 10 + r() * 5; const rim = glow(pal[i % pal.length], 2.4);
      const wheel = new THREE.Group(); wheel.position.y = rad + 3; g.add(wheel);
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(rad, 0.25, 6, 48), rim));
      wheel.add(new THREE.Mesh(new THREE.TorusGeometry(rad * 0.62, 0.15, 6, 40), glow(pal[(i + 1) % pal.length], 1.6)));
      const spokeM = sil(0.8); for (let k = 0; k < 8; k++) { const sp = new THREE.Mesh(BOX, spokeM); sp.scale.set(0.15, rad, 0.15); sp.position.y = 0; sp.rotation.z = k / 8 * Math.PI * 2; wheel.add(sp); }
      const cabM = glow(pal[(i + 2) % pal.length], 1.2); const cabs = [];
      for (let k = 0; k < 12; k++) { const c = new THREE.Mesh(BOX, cabM); c.scale.set(1, 1.1, 1); g.add(c); cabs.push(c); }
      for (const sx of [-1, 1]) { const leg = new THREE.Mesh(BOX, spokeM); leg.scale.set(0.35, rad + 4, 0.35); leg.position.set(sx * rad * 0.45, 0, 0); leg.rotation.z = sx * 0.42; g.add(leg); }
      g.rotation.y = s * Math.PI / 2; add(g);
      const spd = 0.08 + r() * 0.06;
      anims.push(t => { wheel.rotation.z = t * spd; cabs.forEach((c, k) => { const a = k / 12 * Math.PI * 2 + t * spd; c.position.set(Math.cos(a) * rad, rad + 3 + Math.sin(a) * rad - 0.6, 0); }); });
      wheels.push(g);
    }
    const slots = sideSlots(L, step * 1.6, r, 46, 70); const tm = inst(CONE, sil(0.9), slots.length); const tm2 = inst(BOX, sil(0.7), slots.length);
    slots.forEach((s, i) => { const w = 4 + r() * 4, h = 5 + r() * 5; setI(tm, i, s.x, 3.2, s.z, w, h, w); setI(tm2, i, s.x, 0, s.z, w * 0.95, 3.2, w * 0.95, r()); });
    add(tm); add(tm2);
    if (!low) { // string-light bulbs zig-zagging between the tents
      const bulbs = []; for (const s of slots) for (let k = 0; k < 5; k++) bulbs.push([s.x - s.s * (k * 1.6), 6 + Math.sin(k * 1.2) * 1.2, s.z + k * 1.4]);
      const bm = inst(OCTA, glow(0xffd23a, 3), bulbs.length); bulbs.forEach((b, i) => setI(bm, i, b[0], b[1], b[2], 0.18, 0.18, 0.18)); add(bm);
    }
  } else if (kind === 'underground') {
    // stalactites from the rock ceiling, stalagmites at the edges, glowing crystal clusters
    const slots = sideSlots(L, step * 0.6, r, 26, 40); const nS = slots.length;
    const st = inst(CONE, sil(0.75), nS); const sg = inst(CONE, sil(0.6), nS);
    slots.forEach((s, i) => { const w = 0.6 + r() * 1.6, h = 2 + r() * 5; setI(st, i, s.x * (0.7 + r() * 0.5), 15, s.z + r() * 4, w, h, w, r() * 3, Math.PI); setI(sg, i, s.x, 0, s.z, w * 1.3, h * 1.3, w * 1.3, r() * 3); });
    add(st); add(sg);
    const cryst = []; for (const s of slots) if (r() < (low ? 0.25 : 0.55)) for (let k = 0; k < 3; k++) cryst.push([s.x + (r() - 0.5) * 3, s.z + (r() - 0.5) * 3, 0.3 + r() * 0.6, (r() - 0.5) * 0.8, k]);
    const cA = inst(OCTA, glow(pal[1], 2.2), cryst.length);
    cryst.forEach((c, i) => setI(cA, i, c[0], c[2] * 1.6, c[1], c[2] * 0.6, c[2] * 2.4, c[2] * 0.6, c[3], c[3] * 0.5, c[3])); add(cA);
    anims.push(t => { cA.material.emissiveIntensity = 1.7 + Math.sin(t * 1.3) * 0.6; });
  } else if (kind === 'archive') {
    // endless shelving towers with glowing tape rows, and slow floating cassettes
    const slots = sideSlots(L, step * 0.8, r, 30, 70); const sh = inst(BOX, sil(0.7), slots.length);
    slots.forEach((s, i) => setI(sh, i, s.x, 0, s.z, 3 + r() * 3, 26 + r() * 30, 5 + r() * 4)); add(sh);
    const bands = []; for (const s of slots) { const k = 4 + Math.floor(r() * 6); for (let j = 0; j < k; j++) bands.push([s.x - s.s * 2.6, 2 + j * 3.6 + r(), s.z]); }
    const bm = inst(BOX, glow(pal[0], 1.6), bands.length); bands.forEach((b, i) => setI(bm, i, b[0], b[1], b[2], 0.12, 0.18, 3.6)); add(bm);
    if (!low) { const N = 26; const tapes = inst(BOX, glow(pal[2], 0.6), N); const seeds = Array.from({ length: N }, () => [(r() - 0.5) * 60, 6 + r() * 14, L.maxZ - r() * (L.maxZ - L.minZ), r() * 6]);
      add(tapes); anims.push(t => { seeds.forEach((s, i) => { const x = s[0] + Math.sign(s[0] || 1) * 14; setI(tapes, i, x, s[1] + Math.sin(t * 0.5 + s[3]) * 1.2, s[2], 1.6, 1, 0.25, t * 0.2 + s[3], 0.3, Math.sin(t * 0.3 + s[3]) * 0.3); }); tapes.instanceMatrix.needsUpdate = true; }); }
  } else if (kind === 'nebula' || kind === 'portal') {
    // floating crystal islands drifting below and beside the walkways
    const N = low ? 24 : 60; const isl = inst(OCTA, sil(kind === 'portal' ? 0.9 : 1.1), N); const tips = inst(OCTA, glow(pal[0], 2.2), N);
    const seeds = Array.from({ length: N }, () => { const s = r() < 0.5 ? -1 : 1; return [s * (32 + r() * 44), -22 + r() * 28, L.maxZ + 20 - r() * (L.maxZ - L.minZ + 60), 1.5 + r() * 4, r() * 6]; });
    add(isl); add(tips);
    anims.push(t => { seeds.forEach((s, i) => { const y = s[1] + Math.sin(t * 0.25 + s[4]) * 1.5; setI(isl, i, s[0], y, s[2], s[3], s[3] * 1.8, s[3], t * 0.05 + s[4]); setI(tips, i, s[0], y + s[3] * 1.9, s[2], s[3] * 0.25, s[3] * 0.6, s[3] * 0.25, t * 0.3 + s[4]); });
      isl.instanceMatrix.needsUpdate = true; tips.instanceMatrix.needsUpdate = true; });
    // a big ringed planet / a giant rotating gate ring in the sky
    const g = new THREE.Group(); g.position.set(-70, 46, L.minZ - 40); add(g);
    if (kind === 'nebula') {
      const pm = new THREE.MeshStandardMaterial({ color: 0x3a1a6a, emissive: pal[0], emissiveIntensity: 0.35, roughness: 0.7, fog: false });
      g.add(new THREE.Mesh(new THREE.SphereGeometry(22, 32, 20), pm));
      const ring = new THREE.Mesh(new THREE.RingGeometry(28, 40, 64), new THREE.MeshBasicMaterial({ color: pal[2], transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      ring.rotation.x = 1.25; ring.rotation.y = 0.3; g.add(ring);
    } else {
      g.position.set(0, 40, L.minZ - 70);
      const rings = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.TorusGeometry(26 - k * 6, 0.5 - k * 0.1, 8, 96), new THREE.MeshStandardMaterial({ color: pal[k], emissive: pal[k], emissiveIntensity: 2.2, fog: false })); g.add(m); return m; });
      anims.push(t => { rings[0].rotation.x = t * 0.1; rings[1].rotation.y = t * 0.14; rings[2].rotation.x = -t * 0.18; rings[2].rotation.y = t * 0.07; });
    }
  }

  // ---------------- ground decals (solid worlds only, flat, no collider) ----------------
  if (theme.ground !== 'void') {
    const spec = {
      rain: { tex: 'puddle', mat: () => new THREE.MeshStandardMaterial({ color: 0x0a0c18, roughness: 0.04, metalness: 0.9, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, alphaMap: blobTex('puddle'), envMapIntensity: 2 }), n: 46, s: [1.5, 4] },
      alley: { tex: 'splat', mat: () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, alphaMap: blobTex('splat') }), n: 40, s: [1, 2.6], colors: pal },
      playground: { tex: 'splat', mat: () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, alphaMap: blobTex('splat') }), n: 26, s: [1, 2], colors: pal },
      underground: { tex: 'crack', mat: () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, alphaMap: blobTex('crack'), blending: THREE.AdditiveBlending, toneMapped: false }), n: 34, s: [1.5, 3.5], colors: [0xff7a2a, 0xff3a1a] },
      archive: { tex: 'glyph', mat: () => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, alphaMap: blobTex('glyph'), blending: THREE.AdditiveBlending }), n: 22, s: [1.5, 3], colors: [pal[0], pal[2]] },
      city: { tex: 'crack', mat: () => new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, alphaMap: blobTex('crack') }), n: 26, s: [1.5, 3] },
    }[kind];
    if (spec) {
      const N = Math.round(spec.n * (low ? 0.5 : 1)) * Math.max(1, Math.round((L.maxZ - L.minZ) / 120));
      const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
      const im = inst(geo, spec.mat(), N); im.renderOrder = 1; im.userData.ownGeo = true;
      for (let i = 0; i < N; i++) { const sc = spec.s[0] + r() * (spec.s[1] - spec.s[0]); setI(im, i, (r() - 0.5) * 60, 0.012, L.maxZ - r() * (L.maxZ - L.minZ), sc, 1, sc, r() * 6.28);
        if (spec.colors) im.setColorAt(i, _c.set(spec.colors[i % spec.colors.length])); }
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      add(im);
      if (kind === 'underground') anims.push(t => { im.material.opacity = 0.65 + Math.sin(t * 1.7) * 0.25; });
    }
  }
  return { update(t, dt) { for (const a of anims) a(t, dt); }, keep: KEEP };
}

// ---------------- boss arenas: they should look like an event ----------------
// pillars of light around the rim, a slowly turning sigil on the floor, a floating crown halo over the centre,
// a downward spotlight (MEDIUM+), and for the final arena a giant portal ring behind the cage.
export function dressArena({ L, arena, theme, Q, add, n, final }) {
  const pal = theme.palette; const C = arena.center; const Rr = arena.radius; const low = !!Q.low; const anims = [];
  // floor sigil
  const sg = new THREE.Mesh(new THREE.PlaneGeometry(Rr * 1.9, Rr * 1.9), new THREE.MeshBasicMaterial({ color: pal[0], alphaMap: sigilTex(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -3 }));
  sg.rotation.x = -Math.PI / 2; sg.position.set(C.x, 0.03, C.z); sg.renderOrder = 2; add(sg);
  const sg2 = new THREE.Mesh(new THREE.PlaneGeometry(Rr * 0.9, Rr * 0.9), new THREE.MeshBasicMaterial({ color: pal[1], alphaMap: sigilTex(), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -4 }));
  sg2.rotation.x = -Math.PI / 2; sg2.position.set(C.x, 0.035, C.z); sg2.renderOrder = 3; add(sg2);
  anims.push(t => { sg.rotation.z = t * 0.05; sg2.rotation.z = -t * 0.12; sg.material.opacity = 0.45 + Math.sin(t * 1.6) * 0.12; });
  // light pillars around the rim (skip the entrance side)
  const nP = low ? 6 : 10; const beamGeo = new THREE.CylinderGeometry(0.9, 1.2, 34, 12, 1, true); beamGeo.translate(0, 17, 0);
  const beams = [];
  for (let i = 0; i < nP; i++) { const a = (i / nP) * Math.PI * 2 + 0.3; const x = C.x + Math.cos(a) * (Rr + 3.5), z = C.z + Math.sin(a) * (Rr + 3.5); if (z > C.z + Rr - 3) continue;
    const m = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: pal[i % 3], map: beamTex(), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }));
    m.position.set(x, 0, z); add(m); beams.push(m);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.6, 0.6, 12), new THREE.MeshStandardMaterial({ color: 0x0a0612, metalness: 0.7, roughness: 0.3, emissive: pal[i % 3], emissiveIntensity: 0.6 })); base.position.set(x, 0.3, z); add(base); }
  anims.push(t => beams.forEach((b, i) => { b.material.opacity = 0.32 + 0.2 * Math.sin(t * 1.8 + i * 0.9); b.rotation.y = t * 0.2; }));
  // floating crown halo over the centre
  const halo = new THREE.Group(); halo.position.set(C.x, 13, C.z); add(halo);
  const hm = new THREE.MeshStandardMaterial({ color: 0xffd23a, emissive: 0xffb020, emissiveIntensity: 2.2, metalness: 0.9, roughness: 0.25 });
  const hr = new THREE.Mesh(new THREE.TorusGeometry(4.5, 0.18, 8, 64), hm); hr.rotation.x = Math.PI / 2; halo.add(hr);
  const spikes = inst(CONE, hm, 12); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; setI(spikes, i, Math.cos(a) * 4.5, 0, Math.sin(a) * 4.5, 0.32, i % 2 ? 1.1 : 1.8, 0.32); } halo.add(spikes);
  anims.push(t => { halo.rotation.y = t * 0.25; halo.position.y = 13 + Math.sin(t * 0.8) * 0.6; });
  if (!low) { const sp = new THREE.SpotLight(pal[2], 260, 40, 0.55, 0.6, 1.6); sp.position.set(C.x, 22, C.z); sp.target.position.copy(C); add(sp); add(sp.target); anims.push(t => { sp.intensity = 220 + Math.sin(t * 2.2) * 60; }); }
  if (final) { // the last door: a huge portal ring behind the cage
    const pr = new THREE.Group(); pr.position.set(C.x, 11, C.z - Rr - 8); add(pr);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(9.5, 64), new THREE.MeshBasicMaterial({ color: 0xff2fd0, transparent: true, opacity: 0.25, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    pr.add(disc); const rings = [0, 1, 2].map(k => { const m = new THREE.Mesh(new THREE.TorusGeometry(10 - k * 1.2, 0.35 - k * 0.08, 8, 96), new THREE.MeshStandardMaterial({ color: pal[k], emissive: pal[k], emissiveIntensity: 3 })); pr.add(m); return m; });
    anims.push(t => { rings.forEach((m, k) => { m.rotation.z = t * (0.3 + k * 0.25) * (k % 2 ? -1 : 1); }); disc.material.opacity = 0.2 + Math.sin(t * 2.4) * 0.08; });
  }
  return { update(t, dt) { for (const a of anims) a(t, dt); } };
}
export const WORLDFX_KEEP = KEEP;
