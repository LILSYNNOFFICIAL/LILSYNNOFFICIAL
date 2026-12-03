// LIL SYNN: Broken Hearts — procedural PBR helpers (graphics update G, 2026-12-02). All canvas-generated, no image files.
//  · normal/roughness maps that match the existing canvas colour maps (house planks, foundation stone, carpet, brick, plaster, grass)
//  · height fog (thicker near the ground, thinner up high) patched into three's fog chunk
//  · instanced wind grass (one draw call per patch, wind in the vertex shader)
// main.js calls setTexQuality(Q) once at boot. LOW skips all of it (phones stay light); MEDIUM+ gets maps, fog and grass.
import * as THREE from 'three';

let LOW = true, HIGH = false, GRASS_ENABLED = true; // stays LOW (no maps/grass/fog) until main.js calls setTexQuality
export function setTexQuality(q) { const p = q && q.preset; LOW = p === 'low'; HIGH = p === 'high' || p === 'ultra'; GRASS_ENABLED = !q || q.grass !== false; }
export const texLow = () => LOW;

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function noise(size, cells, seed) {
  const r = rng(seed), g = new Float32Array(cells * cells).map(() => r()), out = new Float32Array(size * size), sm = (t) => t * t * (3 - 2 * t);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x / size * cells, fy = y / size * cells, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = sm(fx - x0), ty = sm(fy - y0), x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
    const a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
    out[y * size + x] = (a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty;
  }
  return out;
}
const cache = {};
// height field -> tangent-space normal map (and optional roughness map from the same field)
function maps(key, size, h, strength, rough) {
  if (cache[key]) return cache[key];
  if (LOW) return {};
  const mk = () => { const c = document.createElement('canvas'); c.width = c.height = size; return c; };
  const nc = mk(), ng = nc.getContext('2d'), ni = ng.createImageData(size, size);
  const at = (x, y) => h[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y + 1) - at(x, y - 1)) * strength, nz = 1; const l = Math.hypot(nx, ny, nz);
    const i = (y * size + x) * 4; ni.data[i] = (nx / l * 0.5 + 0.5) * 255; ni.data[i + 1] = (ny / l * 0.5 + 0.5) * 255; ni.data[i + 2] = (nz / l * 0.5 + 0.5) * 255; ni.data[i + 3] = 255;
  }
  ng.putImageData(ni, 0, 0);
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 4; return t; };
  const out = { normalMap: tex(nc) };
  if (rough) { const rc = mk(), rg = rc.getContext('2d'), ri = rg.createImageData(size, size); for (let i = 0; i < size * size; i++) { const v = Math.max(0, Math.min(255, rough(h[i], i) * 255)); ri.data[i * 4] = ri.data[i * 4 + 1] = ri.data[i * 4 + 2] = v; ri.data[i * 4 + 3] = 255; } rg.putImageData(ri, 0, 0); out.roughnessMap = tex(rc); }
  return (cache[key] = out);
}
// matches house.js plankTex: 256 px, a plank every 32 px with a dark seam, grain running along the plank
export function woodMaps() {
  const S = 256, gr = noise(S, 64, 3), lo = noise(S, 8, 4), h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const px = x % 32, seam = px < 2 ? 0 : px < 4 ? 0.6 : 1; const grain = gr[(Math.floor(y / 8) % S) * S + x] * 0.25 + Math.sin(x * 0.9 + lo[y * S + x] * 6) * 0.05; h[y * S + x] = seam * (0.75 + grain) + lo[y * S + x] * 0.1; }
  return maps('wood', S, h, 3.2, (v) => 0.45 + (1 - v) * 0.4);
}
// matches house.js stoneTex: 48x32 px blocks, odd rows offset by 24 px, 2 px mortar
export function stoneMaps() {
  const S = 256, n = noise(S, 32, 7), m = noise(S, 8, 8), h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const row = Math.floor(y / 32), ox = row % 2 ? 24 : 0, bx = (x - ox + 480) % 48, by = y % 32; const edge = Math.min(bx - 2, 46 - bx, by - 2, 30 - by); const mortar = edge < 0 ? 0 : Math.min(1, 0.55 + edge * 0.12); h[y * S + x] = mortar * (0.8 + n[y * S + x] * 0.2 + m[y * S + x] * 0.1); }
  return maps('stone', S, h, 4, (v) => 0.75 + (1 - v) * 0.25);
}
export function carpetMaps() { const S = 128, a = noise(S, 64, 11), b = noise(S, 16, 12), h = a.map((v, i) => v * 0.7 + b[i] * 0.3); return maps('carpet', S, h, 2.5); }
export function plasterMaps() { const S = 128, a = noise(S, 16, 21), b = noise(S, 64, 22), h = a.map((v, i) => v * 0.6 + b[i] * 0.4); return maps('plaster', S, h, 1.6, (v) => 0.75 + v * 0.2); }
export function brickMaps() {
  const S = 256, n = noise(S, 48, 31), h = new Float32Array(S * S);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const row = Math.floor(y / 16), bx = (x + (row % 2 ? 16 : 0)) % 32, by = y % 16; const e = Math.min(bx - 1.5, 30.5 - bx, by - 1.5, 14.5 - by); h[y * S + x] = e < 0 ? 0 : Math.min(1, 0.6 + e * 0.15) * (0.85 + n[y * S + x] * 0.15); }
  return maps('brick', S, h, 3.5, (v) => 0.7 + (1 - v) * 0.3);
}
export function grassMaps() { const S = 128, a = noise(S, 48, 41), b = noise(S, 12, 42), h = a.map((v, i) => Math.pow(v, 2) * 0.7 + b[i] * 0.3); return maps('grass', S, h, 3, (v) => 0.85 + (1 - v) * 0.15); }

// add normal/roughness maps to existing materials without changing their colour maps (the look stays; it just gets relief)
export function addRelief(mat, m, scale = 1, repeat) {
  if (LOW || !mat || !m) return mat;
  const src = mat.map;
  for (const k of ['normalMap', 'roughnessMap']) { if (!m[k]) continue; const t = m[k].clone(); t.needsUpdate = true; if (repeat) t.repeat.set(repeat, repeat); else if (src) { t.repeat.copy(src.repeat); t.offset.copy(src.offset); } mat[k] = t; }
  if (mat.normalMap) mat.normalScale = new THREE.Vector2(scale, scale);
  if (mat.roughnessMap) mat.roughness = Math.min(1, (mat.roughness ?? 0.8) + 0.1);
  mat.needsUpdate = true; return mat;
}

// ---------- height fog ----------
// FogExp2 with a height term: full density at/below y=0, fading to ~45% by y≈12, so valleys and ground read misty while
// tall landmarks and the sky silhouette stay crisp. Patched once into the fog chunks (all built-in materials, sprites, points).
let fogDone = false;
export function installHeightFog() {
  if (fogDone || LOW) return; fogDone = true;
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex = C.fog_pars_vertex.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying float vFogY;');
  C.fog_vertex = C.fog_vertex.replace('vFogDepth = - mvPosition.z;', 'vFogDepth = - mvPosition.z;\n\tvFogY = ( transpose( mat3( viewMatrix ) ) * ( mvPosition.xyz - viewMatrix[ 3 ].xyz ) ).y;');
  C.fog_pars_fragment = C.fog_pars_fragment.replace('varying float vFogDepth;', 'varying float vFogDepth;\n\tvarying float vFogY;');
  C.fog_fragment = C.fog_fragment.replace('float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );',
    'float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );\n\t\tfogFactor *= mix( 0.45, 1.0, exp( - max( vFogY, 0.0 ) * 0.11 ) );');
}

// ---------- instanced wind grass ----------
const wind = { value: 0 };
export function grassTime(t) { wind.value = t; }
let bladeGeo = null;
function blade() { // a tapered, slightly bent blade: 5 vertices, normal tilted up so it shades like a lawn
  if (bladeGeo) return bladeGeo;
  const g = new THREE.BufferGeometry(), w = 0.05, H = 1;
  g.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, -w * 0.6, H * 0.5, 0.02, w * 0.6, H * 0.5, 0.02, 0, H, 0.08], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0.6, 0.8, 0, 0.6, 0.8, 0, 0.7, 0.7, 0, 0.7, 0.7, 0, 0.85, 0.5], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 0.5, 1, 0.5, 0.5, 1], 2));
  g.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  return (bladeGeo = g);
}
// windGrass(parent, { count, area: () => [x, z] | null, base, tip, height }) -> InstancedMesh (null on LOW)
export function windGrass(parent, o = {}) {
  if (LOW || !GRASS_ENABLED) return null;
  const n = Math.round((o.count || 2000) * (HIGH ? 1 : 0.55)), r = rng(o.seed || 7);
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide, vertexColors: false });
  const base = new THREE.Color(o.base ?? 0x2f6a2a), tip = new THREE.Color(o.tip ?? 0x9ad86a);
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = wind; sh.uniforms.uBase = { value: base }; sh.uniforms.uTip = { value: tip };
    sh.vertexShader = 'uniform float uWind;\nvarying float vH;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vH = position.y;
      #ifdef USE_INSTANCING
        vec2 wp = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      #else
        vec2 wp = vec2(0.0);
      #endif
      float gust = sin(uWind * 1.7 + wp.x * 0.35 + wp.y * 0.21) * 0.6 + sin(uWind * 3.1 + wp.x * 0.9 - wp.y * 0.7) * 0.25;
      transformed.x += gust * 0.22 * position.y * position.y; transformed.z += gust * 0.08 * position.y * position.y;`);
    sh.fragmentShader = 'uniform vec3 uBase, uTip;\nvarying float vH;\n' + sh.fragmentShader.replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( mix( uBase, uTip, smoothstep( 0.0, 1.0, vH ) ), opacity );');
  };
  mat.customProgramCacheKey = () => 'lsbh-grass';
  const im = new THREE.InstancedMesh(blade(), mat, n); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = !!HIGH;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  let k = 0, tries = 0;
  while (k < n && tries++ < n * 4) {
    const at = o.area ? o.area(r) : [r() * 20 - 10, -r() * 20]; if (!at) continue;
    const hgt = (o.height || 0.45) * (0.6 + r() * 0.8);
    p.set(at[0], o.y || 0, at[1]); e.set((r() - 0.5) * 0.3, r() * Math.PI * 2, (r() - 0.5) * 0.3); q.setFromEuler(e); s.set(0.8 + r() * 0.6, hgt, 1);
    m4.compose(p, q, s); im.setMatrixAt(k++, m4);
  }
  im.count = k; im.userData.noCam = true; im.raycast = () => {};
  parent.add(im); return im;
}
