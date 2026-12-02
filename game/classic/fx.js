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
