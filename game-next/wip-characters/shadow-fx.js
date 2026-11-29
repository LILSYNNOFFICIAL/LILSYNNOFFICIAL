// shadow-fx.js — runtime "living smoke" look for shadow-man.glb (three.js r150+).
// Usage:
//   import { applyShadowFX } from './shadow-fx.js';
//   const fx = applyShadowFX(gltf.scene, THREE);   // after GLTFLoader
//   // each frame: fx.update(dt);  for the vanish clip: fx.setDissolve(0..1)
// Effects on the body material (M_Shadow): animated noise-tinted violet emission, fresnel rim glow,
// soft wispy alpha at the silhouette, optional dissolve. Hat feather/grin are boosted to read as neon.
// A few drifting smoke wisps (sprites) are attached to the body for the "wispy edges" feel.
export function applyShadowFX(root, THREE, opts = {}) {
  const uniforms = { uTime: { value: 0 }, uDissolve: { value: 0 },
    uRim: { value: new THREE.Color(opts.rim ?? 0x8a3cff) }, uSmoke: { value: new THREE.Color(opts.smoke ?? 0x2a0a4a) } };
  let body = null;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    if (m.name === 'M_Shadow') {
      body = o;
      m.transparent = true; m.depthWrite = true; m.roughness = 0.6;
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms);
        s.vertexShader = s.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
          .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed,1.0)).xyz;');
        s.fragmentShader = s.fragmentShader
          .replace('#include <common>', `#include <common>
uniform float uTime; uniform float uDissolve; uniform vec3 uRim; uniform vec3 uSmoke; varying vec3 vWPos;
float h3(vec3 p){p=fract(p*0.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,r=0.;for(int k=0;k<4;k++){r+=a*n3(p);p*=2.03;a*=.5;}return r;}`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float sm = fbm(vWPos*4.0 + vec3(0.0, -uTime*0.6, uTime*0.2));
vec3 vdir = normalize(cameraPosition - vWPos);
float fr = pow(1.0 - abs(dot(normalize(vNormal), normalize((viewMatrix*vec4(vdir,0.)).xyz))), 2.5);
totalEmissiveRadiance += uSmoke * (0.4 + 0.9*sm) + uRim * fr * (0.6 + 0.6*sm);`)
          .replace('#include <dithering_fragment>', `#include <dithering_fragment>
float edge = 1.0 - pow(1.0 - abs(dot(normalize(vNormal), normalize((viewMatrix*vec4(vdir,0.)).xyz))), 3.0);
float wisp = smoothstep(0.15, 0.6, edge + sm*0.5);
float dis = fbm(vWPos*6.0 + uTime*0.3) + (vWPos.y*0.15);
if (uDissolve > 0.0 && dis < uDissolve*1.4) discard;
gl_FragColor.a *= mix(0.55, 1.0, wisp);`);
      };
      m.needsUpdate = true;
    } else if (m.name === 'M_Grin') { m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 2.5; m.toneMapped = false; }
    else if (m.name === 'M_Feather') { m.emissive = new THREE.Color(0x19c8ff); m.emissiveIntensity = 3; m.toneMapped = false; }
    else if (m.name === 'M_FeatherEye') { m.emissive = new THREE.Color(0x8a2bff); m.emissiveIntensity = 3.5; m.toneMapped = false; }
    else if (m.name === 'M_HatBand') { m.emissive = new THREE.Color(0x6a1fd0); m.emissiveIntensity = 1.2; }
  });
  // drifting smoke wisps
  const wisps = [];
  if (opts.wisps !== false) {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(120,60,200,0.55)'); gr.addColorStop(1, 'rgba(40,0,80,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    for (let i = 0; i < (opts.wispCount ?? 18); i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      s.userData = { y: Math.random() * 1.9, a: Math.random() * 6.28, r: 0.15 + Math.random() * 0.15, sp: 0.15 + Math.random() * 0.25 };
      root.add(s); wisps.push(s);
    }
  }
  return {
    uniforms,
    setDissolve(v) { uniforms.uDissolve.value = v; wisps.forEach((w) => (w.material.opacity = 1 - v)); },
    update(dt) {
      uniforms.uTime.value += dt;
      for (const w of wisps) { const u = w.userData; u.y += dt * u.sp; if (u.y > 2.0) u.y = 0.1; u.a += dt * 0.5;
        w.position.set(Math.cos(u.a) * u.r, u.y, Math.sin(u.a) * u.r * 0.6); const k = 0.25 + 0.25 * Math.sin(u.y * 3); w.scale.set(k, k, k); }
    },
  };
}
