// ROAD TO HER: LIGHTING PASS "Afterlight-lite" (Hark 2026-12-12, owner yes 2:15 AM PT, WORKLIST "lighting pass").
// Fakes the soft global-illumination look of the Afterlight demo WITHOUT real-time GI, so it runs on a Moto G 2025 and an
// AMD iGPU in Firefox. Everything here happens ONCE when a level is built; nothing runs per frame, no new textures.
//  1. bakeTerrainLight: sky-visibility (horizon) occlusion + soft ridge lift baked into the terrain's vertex colours
//     (hollows go a little darker and violet like coloured bounce shadow; crests catch a little warm light).
//  2. wallLight: vertical contact-shadow / bounce gradient for interior walls and ceilings (Synn Manor), into vertex colours.
//  3. applyLook (after a level sets its sky / sun / hemi / grade): the hemispheric "ground" colour takes the terrain's
//     real average colour (the bounce), a little more sky fill and a little less sun (softer shadows), fog pulled toward
//     the sky's horizon (aerial perspective), highlights warmed, shadows lifted. These are scene uniforms / curve
//     values written once per level build: LOW costs nothing per frame (the grade is already compiled into its shaders).
//  4. bloomLook: MEDIUM+ only: a lower bloom threshold for a soft glow around bright light (same passes, same targets).
// Rules kept: no per-frame writes to imageProcessingConfiguration.exposure (daynight.js setExposure owns those),
// materials are never dirtied per frame (contrast is written once per build, only when it changes).
import { G } from './gfx.js';
const B = window.BABYLON;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// shadow tint used by every bake: violet-blue sky bounce in occluded spots (matches the grade's cool shadow hue)
const OCC = [0.7, 0.66, 0.82];
// terrain grid from MeshBuilder.CreateGround: (subdiv+1)^2 vertices, row-major; pos = local positions, cols = RGBA array
export function bakeTerrainLight(pos, cols, subdiv, size, strength = 1) {
  const n = subdiv + 1; const step = size / subdiv; if (n * n * 3 !== pos.length) return 0;
  const H = (i, j) => pos[(clamp(j, 0, subdiv) * n + clamp(i, 0, subdiv)) * 3 + 1];
  // sample rings at ~3 m and ~9 m (at least 1 / 2 cells), 8 directions each
  const r1 = Math.max(1, Math.round(3 / step)), r2 = Math.max(r1 + 1, Math.round(9 / step));
  const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  let changed = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const v = j * n + i; const h0 = pos[v * 3 + 1]; let occ = 0, ridge = 0;
    for (const [dx, dz] of D) { const L = Math.hypot(dx, dz);
      const a = (H(i + dx * r1, j + dz * r1) - h0) / (r1 * step * L), b = (H(i + dx * r2, j + dz * r2) - h0) / (r2 * step * L);
      const t = Math.max(a, b); occ += clamp(t, 0, 1.2); ridge += clamp(-Math.min(a, b), 0, 0.6); }
    occ /= 8; ridge /= 8;
    const ao = 1 - smooth(0.02, 0.55, occ) * 0.38 * strength;            // up to -38% in a deep hollow / under a cliff
    const lift = 1 + smooth(0.03, 0.35, ridge) * 0.07 * strength;         // crests catch a little warm light
    const k = v * 4; const w = 1 - ao;
    cols[k] = clamp(cols[k] * (ao + w * OCC[0]) * lift * 1.01, 0, 1);
    cols[k + 1] = clamp(cols[k + 1] * (ao + w * OCC[1]) * lift, 0, 1);
    cols[k + 2] = clamp(cols[k + 2] * (ao + w * OCC[2]) * (1 + (lift - 1) * 0.4), 0, 1);
    if (w > 0.01 || lift > 1.005) changed++;
  }
  return changed;
}

// Interior walls: multiplier for a vertex at height h above its storey floor (storey height sh), face normal y = ny.
// Floor-level wall verts: darker and warm (contact shadow + floor bounce); top of a wall: near full; ceilings: dimmer, cool.
export function wallLight(h, sh, ny) {
  if (ny < -0.5) return [0.8, 0.78, 0.86];                                // ceiling underside
  if (ny > 0.5) return [1, 1, 1];                                         // floors keep their own colour
  const t = clamp(h / Math.max(0.5, sh), 0, 1);
  const k = 0.8 + 0.2 * smooth(0, 0.55, t) - 0.06 * smooth(0.8, 1, t);   // dark foot, bright middle, slightly dim at the ceiling line
  return [k * (1.02 - 0.02 * t), k * (0.98 + 0.02 * t), k * (0.92 + 0.08 * t)];
}

// once per ground mesh, after the level has aimed its sun: wrap-lit warm / cool wash into the vertex colours
function bakeSunSide(m) {
  if (!m || (m.metadata && m.metadata.sunBaked) || !G.sun) return; const c = m.getVerticesData(B.VertexBuffer.ColorKind), nr = m.getVerticesData(B.VertexBuffer.NormalKind); if (!c || !nr) return;
  const d = G.sun.direction; const L = Math.hypot(d.x, d.y, d.z) || 1; const sx = -d.x / L, sy = -d.y / L, sz = -d.z / L; const out = new Float32Array(c.length);
  for (let v = 0, k = 0; k < c.length; v += 3, k += 4) { const nd = nr[v] * sx + nr[v + 1] * sy + nr[v + 2] * sz; const flat = sy; // flat ground = 0
    const t = clamp((nd - flat) * 3.5, -1, 1); // >0 faces the sun more than flat ground, <0 faces away
    const w = t > 0 ? [1 + 0.1 * t, 1 + 0.05 * t, 1 - 0.02 * t] : [1 + 0.1 * t, 1 + 0.08 * t, 1 + 0.02 * t];
    out[k] = clamp(c[k] * w[0], 0, 1); out[k + 1] = clamp(c[k + 1] * w[1], 0, 1); out[k + 2] = clamp(c[k + 2] * w[2], 0, 1); out[k + 3] = c[k + 3]; }
  m.setVerticesData(B.VertexBuffer.ColorKind, out); m.metadata = Object.assign(m.metadata || {}, { sunBaked: true });
}
// average of a ground mesh's vertex colours (every few vertices; cheap)
function groundAvg(m) {
  const c = m && m.getVerticesData && m.getVerticesData(B.VertexBuffer.ColorKind); if (!c || !c.length) return null;
  let r = 0, g = 0, b = 0, k = 0; const stride = 4 * Math.max(1, Math.floor(c.length / 4 / 600));
  for (let i = 0; i < c.length; i += stride) { r += c[i]; g += c[i + 1]; b += c[i + 2]; k++; }
  return k ? [r / k, g / k, b / k] : null;
}

// After a level has set its sky, sun, hemi, fog and grade. o.horizon = the sky's horizon colour (array), o.indoor = true for interiors.
export function applyLook(world, o = {}) {
  const s = G.scene; if (!s || !G.hemi || !G.sun) return; const P = G.P || {};
  // bounce: the light coming up off the ground is the ground's own colour, warmed a touch
  const avg = groundAvg(world && world.ground);
  if (avg) { const gc = G.hemi.groundColor; const warm = [avg[0] * 1.15, avg[1] * 1.02, avg[2] * 0.9];
    G.hemi.groundColor = new B.Color3(gc.r * 0.45 + warm[0] * 0.55, gc.g * 0.45 + warm[1] * 0.55, gc.b * 0.45 + warm[2] * 0.55); }
  // soft light: a bit more sky fill, a bit less direct sun (shadow edges and dark sides read softer, like bounce light)
  if (!o.indoor) { G.hemi.intensity *= 1.08; G.sun.intensity *= 0.96; }
  // baked sun bounce on the ground: slopes facing this level's sun pick up a warm wash, slopes facing away go a touch cool
  bakeSunSide(world && world.ground);
  // aerial perspective: far things lean toward the horizon colour (light touch: a strong blend washed the realms out)
  if (o.horizon) { const f = s.fogColor, h = o.horizon; s.fogColor = new B.Color3(f.r * 0.85 + h[0] * 0.15, f.g * 0.85 + h[1] * 0.15, f.b * 0.85 + h[2] * 0.15); }
  // grade: richer coloured shadows (bounce colour), the level's own hues kept; a curve value, no material dirtying.
  // (A shadow-exposure lift was tried and greyed the darks: washed out in headless shots, so it is not used.)
  const cc = s.imageProcessingConfiguration.colorCurves; if (cc) cc.shadowsSaturation = Math.max(cc.shadowsSaturation, 45);
  bloomLook();
  G.look = { at: Date.now(), avg, preset: G.preset };
}

// MEDIUM and up: a soft bloom around bright light (sun-lit highlights, glow materials, windows). LOW: untouched (no pipeline).
export function bloomLook() {
  const p = G.pipeline; if (!p || !G.P || !G.P.bloom) return;
  const hi = G.preset === 'HIGH' || G.preset === 'ULTRA';
  p.bloomThreshold = hi ? 0.66 : 0.72; p.bloomWeight = hi ? 0.42 : 0.34; p.bloomScale = 0.5;
}
