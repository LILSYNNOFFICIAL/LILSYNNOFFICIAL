// Post-processing chain (pmndrs postprocessing + N8AO):
// scene (MSAA, half float) -> N8AO -> bloom (threshold > 1, only genuinely bright magic) -> AgX tone map -> grade -> SMAA (when no MSAA)
import * as THREE from 'three';
import {
  EffectComposer, RenderPass, EffectPass, BloomEffect, ToneMappingEffect, ToneMappingMode,
  SMAAEffect, VignetteEffect, HueSaturationEffect, BrightnessContrastEffect, Effect, BlendFunction,
} from 'postprocessing';
import { N8AOPostPass } from 'n8ao';

// Warm-shadow / lifted-black split-tone grade, storybook but not crushed.
class GradeEffect extends Effect {
  constructor({ shadows = new THREE.Color(0.30, 0.22, 0.42), highlights = new THREE.Color(1.0, 0.86, 0.66), amount = 0.16 } = {}) {
    super('GradeEffect', /* glsl */`
      uniform vec3 uShadows; uniform vec3 uHighlights; uniform float uAmount;
      void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
        vec3 c = inputColor.rgb;
        float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
        vec3 tint = mix(uShadows, uHighlights, smoothstep(0.05, 0.75, l));
        c = mix(c, c * tint * 1.6, uAmount);
        c = max(c, vec3(0.012, 0.008, 0.02)); // lifted, slightly violet blacks
        outputColor = vec4(c, inputColor.a);
      }`, {
      uniforms: new Map([['uShadows', new THREE.Uniform(shadows)], ['uHighlights', new THREE.Uniform(highlights)], ['uAmount', new THREE.Uniform(amount)]]),
    });
  }
}

export class Post {
  constructor(renderer, scene, camera) {
    this.renderer = renderer; this.scene = scene; this.camera = camera;
    this.composer = null;
  }
  build(tier, look = {}) {
    if (this.composer) this.composer.dispose();
    const { renderer, scene, camera } = this;
    const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: tier.msaa });
    composer.addPass(new RenderPass(scene, camera));
    if (tier.ao) {
      const ao = new N8AOPostPass(scene, camera, 1, 1);
      ao.configuration.aoRadius = 1.6;
      ao.configuration.distanceFalloff = 0.6;
      ao.configuration.intensity = 2.2;
      ao.configuration.color = new THREE.Color(0.08, 0.05, 0.1);
      ao.configuration.halfRes = tier.name !== 'ultra';
      ao.configuration.depthAwareUpsampling = true;
      ao.setQualityMode(tier.name === 'ultra' ? 'High' : 'Medium');
      composer.addPass(ao);
      this.ao = ao;
    }
    const effects = [];
    if (tier.bloom) effects.push(new BloomEffect({ mipmapBlur: true, luminanceThreshold: look.bloomThreshold ?? 1.0, luminanceSmoothing: 0.3, intensity: look.bloomIntensity ?? 0.55, radius: 0.7 }));
    effects.push(new ToneMappingEffect({ mode: ToneMappingMode.AGX }));
    effects.push(new GradeEffect(look.grade));
    effects.push(new HueSaturationEffect({ saturation: look.saturation ?? 0.12 }));
    effects.push(new BrightnessContrastEffect({ contrast: look.contrast ?? 0.06 }));
    effects.push(new VignetteEffect({ offset: 0.32, darkness: 0.45 }));
    composer.addPass(new EffectPass(camera, ...effects));
    if (tier.smaa) composer.addPass(new EffectPass(camera, new SMAAEffect()));
    this.composer = composer;
    this.setSize(innerWidth, innerHeight);
  }
  setSize(w, h) { this.composer && this.composer.setSize(w, h); }
  render(dt) { this.composer.render(dt); }
}
