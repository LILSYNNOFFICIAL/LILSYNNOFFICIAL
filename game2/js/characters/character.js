// Character loading by the shared contract (see ENGINE_API.md):
// glTF 2.0 binary, Y-up, meters, faces +Z, origin at the feet, PBR embedded, lowercase clip names.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

const ALIASES = { idle: ['idle'], walk: ['walk'], run: ['run', 'jog'], sprint: ['sprint', 'run'], jump: ['jump', 'jump_start'], fall: ['fall', 'jump_loop', 'jump'], land: ['land', 'jump_land'] };

export class Character extends THREE.Group {
  constructor(name) {
    super(); this.name = name; this.mixer = null; this.actions = {}; this.current = null; this.isStandIn = false; this.height = 1.8;
  }
  static async load(engine, name, { standIn = null } = {}) {
    const c = new Character(name);
    try {
      const res = await fetch(engine.url(`characters/${name}.glb`), { method: 'HEAD' });
      if (!res.ok) throw new Error('missing');
      const gltf = await engine.gltf(`characters/${name}.glb`);
      const model = SkeletonUtils.clone(gltf.scene);
      model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; if (o.isSkinnedMesh) o.frustumCulled = false; } });
      c.add(model);
      const box = new THREE.Box3().setFromObject(model); c.height = box.max.y - box.min.y;
      c.mixer = new THREE.AnimationMixer(model);
      for (const clip of gltf.animations) c.actions[clip.name.toLowerCase()] = c.mixer.clipAction(clip);
    } catch (e) {
      if (!standIn) throw e;
      c.add(standIn()); c.isStandIn = true;
    }
    return c;
  }
  action(state) {
    for (const n of ALIASES[state] || [state]) if (this.actions[n]) return this.actions[n];
    return null;
  }
  play(state, fade = 0.2, { once = false } = {}) {
    if (this.state === state) return;
    this.state = state;
    const a = this.action(state); if (!a) return;
    a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat); a.clampWhenFinished = once;
    a.enabled = true; a.setEffectiveWeight(1);
    if (this.current && this.current !== a) a.crossFadeFrom(this.current, fade, true);
    a.play(); this.current = a;
  }
  update(dt) { if (this.mixer) this.mixer.update(dt); }
}

// Temporary stand-in until the character GLBs land: a quiet hooded silhouette (no face), pink shades glint.
export function hoodedStandIn() {
  const g = new THREE.Group();
  const cloth = new THREE.MeshStandardMaterial({ color: 0x0d0c10, roughness: 0.92, sheen: 1 });
  const denim = new THREE.MeshStandardMaterial({ color: 0x1b2440, roughness: 0.85 });
  const boot = new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: 0.45 });
  const prof = [[0, 0], [0.2, 0.02], [0.2, 0.1], [0.12, 0.12], [0.13, 0.5], [0.15, 0.85], [0.21, 0.95], [0.24, 1.15], [0.25, 1.38], [0.21, 1.46], [0.09, 1.5], [0.12, 1.56], [0.13, 1.72], [0.08, 1.8], [0, 1.82]];
  const legs = new THREE.Mesh(new THREE.LatheGeometry(prof.slice(0, 7).map(([r, y]) => new THREE.Vector2(r, y)), 24), denim);
  const torso = new THREE.Mesh(new THREE.LatheGeometry(prof.slice(5).map(([r, y]) => new THREE.Vector2(r, y)), 32), cloth);
  torso.scale.set(1, 1, 0.78); legs.scale.set(1, 1, 0.7);
  const feet = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.16, 4, 8), boot); feet.rotation.x = Math.PI / 2; feet.position.set(0, 0.06, 0.05); feet.scale.set(2.6, 1, 1);
  const shades = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.12, 4, 12), new THREE.MeshStandardMaterial({ color: 0xff4fbf, emissive: 0xff2fa8, emissiveIntensity: 2.5, roughness: 0.1, metalness: 0.6 }));
  shades.rotation.z = Math.PI / 2; shades.position.set(0, 1.66, 0.11);
  [legs, torso, feet, shades].forEach((m) => { m.castShadow = true; g.add(m); });
  return g;
}
