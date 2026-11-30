// Height + distance fog with sun in-scattering, installed by patching three's fog chunks.
// Every built-in material with fog:true (the default) picks it up, including onBeforeCompile-extended ones.
import * as THREE from 'three';

const v3 = (v) => `vec3(${v.x.toFixed(4)},${v.y.toFixed(4)},${v.z.toFixed(4)})`;

export function installAtmosphere(engine, {
  color = new THREE.Color(0.75, 0.68, 0.72), sunColor = new THREE.Color(1.6, 1.15, 0.7),
  density = 0.0045, base = 0, falloff = 0.035, sunDir = engine.sunDir || new THREE.Vector3(0, 0.3, -1),
} = {}) {
  const c = THREE.ShaderChunk;
  c.fog_pars_vertex = `#ifdef USE_FOG\n varying vec3 vFogWorld;\n#endif`;
  c.fog_vertex = `#ifdef USE_FOG
    #ifdef USE_INSTANCING
      vFogWorld = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
    #else
      vFogWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
    #endif
  #endif`;
  c.fog_pars_fragment = `#ifdef USE_FOG
    uniform vec3 fogColor; varying vec3 vFogWorld;
    #ifdef FOG_EXP2
      uniform float fogDensity;
    #else
      uniform float fogNear; uniform float fogFar;
    #endif
  #endif`;
  const sd = sunDir.clone().normalize();
  c.fog_fragment = `#ifdef USE_FOG
    vec3 fogV = vFogWorld - cameraPosition; float fogD = length(fogV);
    #ifdef FOG_EXP2
      float fogDen = fogDensity;
    #else
      float fogDen = 1.0 / max(fogFar, 1.0);
    #endif
    float fogH = exp(-max(vFogWorld.y - ${base.toFixed(2)}, 0.0) * ${falloff.toFixed(4)});
    float fogFactor = (1.0 - exp(-fogD * fogDen)) * mix(0.45, 1.0, fogH);
    float fogSun = pow(max(dot(fogV / max(fogD, 1e-3), ${v3(sd)}), 0.0), 5.0);
    vec3 fogC = mix(fogColor, ${v3(sunColor)}, fogSun * 0.7);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, fogC, clamp(fogFactor, 0.0, 1.0));
  #endif`;
  engine.scene.fog = new THREE.FogExp2(color, density);
  engine.fogSettings = { color, sunColor, density, sunDir: sd };
}
