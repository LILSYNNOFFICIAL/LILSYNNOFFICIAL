import { Color as THREE_Color, Material } from 'three';
const DEFAULT_OBC = Material.prototype.onBeforeCompile;
// Shared shader effects. FX.time is advanced by main.js every frame.
// waterize(mat): animated ripple normals (world-space, three layered waves) + a gentle emissive shimmer on any
// MeshStandardMaterial liquid (streams, pools, lava, tar, data streams). Cheap: a few sin/cos per pixel, no textures.
export const FX = { time: { value: 0 } };
export function waterize(mat, strength = 0.14) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uFxTime = FX.time; sh.uniforms.uFxStr = { value: strength };
    sh.vertexShader = 'varying vec3 vFxW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFxW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = 'uniform float uFxTime; uniform float uFxStr; varying vec3 vFxW;\n' + sh.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  { float t = uFxTime; vec2 p = vFxW.xz;
    vec2 g = vec2(sin(p.x * 1.7 + t * 1.3) + 0.6 * sin(p.x * 0.7 - p.y * 1.1 + t * 0.9) + 0.3 * sin((p.x + p.y) * 2.9 - t * 2.1),
                  cos(p.y * 1.5 - t * 1.1) + 0.6 * cos(p.y * 0.8 + p.x * 1.3 + t * 0.7) + 0.3 * cos((p.y - p.x) * 3.1 + t * 1.7));
    normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x * uFxStr, 1.0, -g.y * uFxStr)), 0.0)).xyz); }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance *= 0.82 + 0.36 * (0.5 + 0.5 * sin(vFxW.x * 0.9 + vFxW.z * 0.6 + uFxTime * 1.4) * cos(vFxW.z * 1.3 - uFxTime));`);
  };
  mat.customProgramCacheKey = () => 'lsbh-water';
  return mat;
}
// rimify(root, color, strength): subtle fresnel rim (view-space, added to emissive) on every opaque MeshStandardMaterial
// under root that has no shader hook yet. Characters only, MEDIUM+ (main.js). Colour/shape of the looks are unchanged;
// it only lifts silhouettes off dark backgrounds. One shared uniform pair per call; materials are tagged so it runs once.
export function rimify(root, color = 0xffffff, strength = 0.3) {
  const uCol = { value: new THREE_Color(color) }, uStr = { value: strength };
  root.traverse((o) => {
    const mats = o.isMesh ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of mats) {
      if (!m || !m.isMeshStandardMaterial || m.transparent || m.onBeforeCompile !== DEFAULT_OBC || m.userData.rim) continue;
      m.userData.rim = true;
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uRimCol = uCol; sh.uniforms.uRimStr = uStr;
        sh.fragmentShader = 'uniform vec3 uRimCol; uniform float uRimStr;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  { float rimF = 1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); totalEmissiveRadiance += uRimCol * (rimF * rimF * rimF * uRimStr); }`);
      };
      m.customProgramCacheKey = () => 'lsbh-rim'; m.needsUpdate = true;
    }
  });
  return { color: uCol, strength: uStr };
}
