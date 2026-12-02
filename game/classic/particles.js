// Ambient motes per realm (2026-12-02): fireflies (meadow), embers (fire / dark realms), petals (sunrise rooftops),
// drifting dust/sparks elsewhere. One THREE.Points, one draw call. All motion is in the vertex shader: each mote has a
// fixed seed position + phase; the shader drifts it with time and wraps it inside a box that follows the player, so the
// CPU only updates two uniforms per frame. Additive blending, small procedural canvas sprite, depthWrite off.
// Count by quality preset: low = off, medium 110, high 240, ultra 420. Purely visual: no gameplay, no collision.
import * as THREE from 'three';
import { FX } from './fx.js?v=20261202o';

const COUNT = { low: 0, medium: 110, high: 240, ultra: 420 };
// kind: 0 firefly (blink + wander), 1 ember (rise + flicker), 2 petal (fall + sway), 3 dust (slow float)
const BY_THEME = {
  'Home Meadow': { kind: 0, color: 0xd8ff7a, size: 0.16 },
  'Sunset City': { kind: 1, color: 0xff8a3a, size: 0.12 },
  'Underground Relics': { kind: 1, color: 0xffa040, size: 0.11 },
  'Graffiti Alley': { kind: 1, color: 0xff5a8a, size: 0.10 },
  'Sunrise Rooftops': { kind: 2, color: 0xffb8d0, size: 0.17 },
  'Neon Playground': { kind: 3, color: 0xc8a8ff, size: 0.10 },
  'Rainy Neon Street': { kind: 3, color: 0x9ac8ff, size: 0.08 },
  'Archive Vault': { kind: 3, color: 0x8ae0ff, size: 0.09 },
  'Nebula Path': { kind: 3, color: 0xffc8ff, size: 0.11 },
  'Cosmic Portal': { kind: 3, color: 0x8affe0, size: 0.11 },
};
const BOX = new THREE.Vector3(34, 9, 34); // wrap volume centred on the player (x, y-above-ground, z)

let sprite = null;
function spriteTex() {
  if (sprite) return sprite;
  const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
  const gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 32, 32);
  sprite = new THREE.CanvasTexture(c); sprite.colorSpace = THREE.SRGBColorSpace; return sprite;
}

const VS = `
uniform float uTime; uniform vec3 uCenter; uniform vec3 uBox; uniform float uSize; uniform float uKind; uniform float uScale;
attribute vec4 aSeed; varying float vAlpha;
void main() {
  vec3 p = position; float ph = aSeed.x * 6.2831; float t = uTime * (0.6 + aSeed.y * 0.6);
  if (uKind < 0.5) { p += vec3(sin(t * 0.7 + ph) * 1.2, sin(t * 1.1 + ph * 1.3) * 0.5, cos(t * 0.6 + ph) * 1.2); }
  else if (uKind < 1.5) { p += vec3(sin(t * 1.3 + ph) * 0.4, t * 0.9, cos(t * 1.1 + ph) * 0.4); }
  else if (uKind < 2.5) { p += vec3(sin(t * 0.9 + ph) * 1.0 + t * 0.35, -t * 0.55, cos(t * 0.7 + ph) * 0.6); }
  else { p += vec3(sin(t * 0.3 + ph) * 0.8 + t * 0.12, sin(t * 0.4 + ph) * 0.4, cos(t * 0.35 + ph) * 0.8); }
  // wrap into the box that follows the player (y is measured from the player's ground height)
  vec3 rel = p - uCenter + uBox * vec3(0.5, 0.0, 0.5);
  rel = mod(rel, uBox); vec3 w = rel - uBox * vec3(0.5, 0.0, 0.5) + uCenter;
  // fade near the box edges so wrapping never pops
  vec3 e = min(rel, uBox - rel) / (uBox * vec3(0.18, 0.25, 0.18));
  float edge = clamp(min(min(e.x, e.y), e.z), 0.0, 1.0);
  float tw = uKind < 0.5 ? smoothstep(0.2, 1.0, sin(uTime * (1.3 + aSeed.z) + ph * 3.0) * 0.5 + 0.5)
           : uKind < 1.5 ? 0.6 + 0.4 * sin(uTime * 9.0 + ph * 5.0) : 0.75 + 0.25 * sin(uTime * 1.7 + ph);
  vAlpha = edge * tw;
  vec4 mv = modelViewMatrix * vec4(w, 1.0);
  gl_PointSize = uSize * (0.6 + aSeed.w * 0.8) * uScale / max(0.5, -mv.z);
  gl_Position = projectionMatrix * mv;
}`;
const FS = `
uniform sampler2D uMap; uniform vec3 uColor; varying float vAlpha;
void main() { vec4 s = texture2D(uMap, gl_PointCoord); gl_FragColor = vec4(uColor * s.rgb, s.a * vAlpha); if (gl_FragColor.a < 0.01) discard; }`;

// makeMotes({ scene, Q, theme, renderer }) → { update(center), dispose() } or a no-op when off for this preset.
export function makeMotes({ scene, Q, theme, renderer }) {
  const n = COUNT[Q.preset] ?? 0; const cfg = theme && BY_THEME[theme.name];
  if (!n || !cfg) return { points: null, update() {}, dispose() {} };
  const pos = new Float32Array(n * 3), seed = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = Math.random() * BOX.x; pos[i * 3 + 1] = Math.random() * BOX.y; pos[i * 3 + 2] = Math.random() * BOX.z;
    for (let k = 0; k < 4; k++) seed[i * 4 + k] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  const h = renderer ? renderer.domElement.height : 800;
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: FX.time, uCenter: { value: new THREE.Vector3() }, uBox: { value: BOX.clone() }, uSize: { value: cfg.size },
      uKind: { value: cfg.kind }, uScale: { value: h * 0.9 }, uMap: { value: spriteTex() }, uColor: { value: new THREE.Color(cfg.color) } },
    vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false; points.renderOrder = 5; points.name = 'lsbh-motes';
  scene.add(points);
  return {
    points,
    update(center) { if (center) mat.uniforms.uCenter.value.set(center.x, center.y - 1, center.z); if (renderer) mat.uniforms.uScale.value = renderer.domElement.height * 0.9; },
    dispose() { scene.remove(points); geo.dispose(); mat.dispose(); },
  };
}
