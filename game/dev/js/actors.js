// Character models: load, normalise to canon size, animation blending, procedural secondary motion.
import { G, addShadowCaster, blobShadow, isMobile } from './gfx.js';
import { tuneCharacterMaterials, installRimLight } from './materials.js';
const B = window.BABYLON;

export const MODEL_SPECS = {
  LIL_SYNN: { h: 1.80, rigged: true, stride: { Walk: 1.34, Run: 3.6 } }, GIRL: { h: 1.68, rigged: true }, SHADOW_MAN: { h: 2.15, rigged: true },
  CAT: { h: 0.62, leap: true, trot: 0.016 },   /* README 175: the CAT rig has no jump clip: a procedural leap arc + a light trot bob (Hark design) */ THE_KEEPER: { h: 2.2 }, THE_SHARDWRIGHT: { h: 2.4 }, DRAGON: { h: 6.0, byWidth: false }, WHALE: { h: 10 },
};

const lerpAngle = (a, b, t) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; };
export { lerpAngle };

export class Actor {
  constructor(name, res, spec) {
    this.name = name; this.spec = spec;
    const scene = G.scene;
    this.pivot = new B.TransformNode(name + '_pivot', scene);       // world position + yaw
    this.body = new B.TransformNode(name + '_body', scene);         // procedural lean/bob/squash
    this.body.parent = this.pivot;
    this.root = res.meshes[0]; this.root.parent = this.body;
    this.meshes = res.meshes.filter(m => m.getTotalVertices && m.getTotalVertices() > 0);
    this.skeleton = res.skeletons[0] || null;
    // Firefox only (perf pass 2026-12-04): bone matrices go to the shader as a uniform array instead of a float texture.
    // The texture path re-uploads a float texture with texImage2D every frame per character, which is a slow path in
    // Firefox's WebGL; Chrome/Edge keep the default. Only when the bone count fits the GPU's vertex uniform budget.
    if (G.isFirefox) for (const sk of res.skeletons || []) { const caps = G.engine.getCaps(); if ((sk.bones.length + 1) * 4 + 128 < (caps.maxVertexUniformVectors || 0)) sk.useTextureToStoreBoneMatrices = false; }
    // normalise size: feet at y=0, centred
    this.root.computeWorldMatrix(true);
    const { min, max } = this.root.getHierarchyBoundingVectors(true);
    const h = max.y - min.y; const s = spec.h / h; this.scale = s;
    this.root.scaling.scaleInPlace(s);
    this.root.position.set(-(min.x + max.x) / 2 * s, -min.y * s, -(min.z + max.z) / 2 * s);
    this.size = { w: (max.x - min.x) * s, d: (max.z - min.z) * s, h: spec.h };
    this.meshes.forEach(m => { m.isPickable = false; m.receiveShadows = true; m.alwaysSelectAsActiveMesh = false;
      if (m.material) { const mt = m.material; if (mt.environmentIntensity != null) mt.environmentIntensity = 0.7; mt.backFaceCulling = true; } });
    // 2026-12-05 material pass (js/materials.js): per-character roughness/specular/env + rim light, no more clay look
    tuneCharacterMaterials(name, this.meshes); installRimLight(scene, () => scene.activeCamera, this.meshes);
    addShadowCaster(this.root, true, true);
    // LOD: people-sized actors are culled beyond 90 m (fog has swallowed them by then)
    if (spec.h < 3) this.meshes.forEach(m => { if (m.addLODLevel) m.addLODLevel(90, null); });
    if (spec.h < 3) blobShadow(this.pivot, Math.max(0.3, Math.min(0.6, Math.max(this.size.w, this.size.d) * 0.42)));
    // animation groups
    this.groups = {}; (res.animationGroups || []).forEach(g => { this.groups[g.name.split('_')[0]] = g; g.stop(); });
    this.w = { Idle: 1, Walk: 0, Run: 0, Attack: 0 };
    for (const k of ['Idle', 'Walk', 'Run', 'Attack']) { const g = this.groups[k]; if (g) { g.start(true, 1); g.setWeightForAllAnimatables(this.w[k]); } }
    this._culled = false; this._syncGroups();
    this.yaw = 0; this.yawTarget = 0; this.lean = 0; this.bob = 0; this.squash = 0; this.attackT = 0; this.t = Math.random() * 10;
    this.visible = 1; this.speedN = 0;
  }
  get position() { return this.pivot.position; }
  setPos(x, y, z) { this.pivot.position.set(x, y, z); }
  setYaw(y) { this.yaw = this.yawTarget = y; this.pivot.rotation.y = y; }
  faceTowards(p, rate = 10, dt = 0.016) { const d = p.subtract(this.pivot.position); if (d.x * d.x + d.z * d.z < 1e-4) return; this.yawTarget = Math.atan2(d.x, d.z); this._turn(rate, dt); }
  _turn(rate, dt) { const prev = this.yaw; this.yaw = lerpAngle(this.yaw, this.yawTarget, Math.min(1, rate * dt)); this.pivot.rotation.y = this.yaw; this._turnRate = (this.yaw - prev) / Math.max(dt, 1e-3); }
  attack(speed = 1.6) { const g = this.groups.Attack; this.attackT = 0.55 / speed; if (g) { if (!g.isPlaying && !this._culled) g.play(true); g.goToFrame(0); g.speedRatio = speed; } }
  // CPU: only animation groups that contribute to the pose are evaluated. Every rigged actor plays Idle/Walk/Run/Attack
  // blended by weight; a weight-0 group used to be evaluated every frame anyway (4 groups x 51 channels per actor).
  // A group pauses when its weight is ~0 or the actor is off screen (see cullActorAnimations in main.js).
  _syncGroups() {
    for (const k in this.groups) { const g = this.groups[k]; const a = g.animatables[0]; const w = a ? a.weight : (this.w[k] || 0);
      const want = !this._culled && w > 0.002; if (want && !g.isPlaying) g.play(true); else if (!want && g.isPlaying) g.pause(); }
  }
  land(power = 1) { this.squash = Math.min(0.25, 0.08 * power); }
  setAlpha(a) { if (Math.abs(a - this.visible) < 0.01) return; this.visible = a; this.meshes.forEach(m => { m.visibility = a; }); }
  setEnabled(v) { this.pivot.setEnabled(v); }
  bone(name) { if (!this.skeleton) return null; const b = this.skeleton.bones.find(x => x.name === name); return b ? (b.getTransformNode() || b) : null; }
  // speedN: 0 idle, ~0.4 walk, 1 run
  update(dt, speedN, opts = {}) {
    this.t += dt; this.speedN += (speedN - this.speedN) * Math.min(1, dt * 10);
    const s = this.speedN;
    if (opts.yawRate !== false) this._turn(opts.turnRate || 12, dt);
    // animation weights
    let wi = Math.max(0, 1 - s / 0.35), ww = s < 0.35 ? s / 0.35 : Math.max(0, 1 - (s - 0.35) / 0.4), wr = Math.max(0, (s - 0.35) / 0.4);
    wr = Math.min(1, wr);
    let wa = 0; if (this.attackT > 0) { this.attackT -= dt; wa = Math.min(1, this.attackT * 8, 1); }
    const k = 1 - wa; const tot = (wi + ww + wr) || 1;
    const set = (n, v) => { const g = this.groups[n]; if (g) g.setWeightForAllAnimatables(v); };
    set('Idle', wi / tot * k); set('Walk', ww / tot * k); set('Run', wr / tot * k); set('Attack', wa);
    this._syncGroups();
    // (2026-12-04, owner: "the run animation looks a little funny") phase-matched locomotion for actors with a measured
    // stride (MODEL_SPECS.stride, metres per clip cycle): Walk and Run share ONE phase and play at the actor's real ground
    // speed, so legs never drift apart while blending and feet do not slide. Others keep the old speed ratios.
    const pp = this.pivot.position; if (!this._lastP) this._lastP = pp.clone();
    const mv = Math.hypot(pp.x - this._lastP.x, pp.z - this._lastP.z); this._lastP.copyFrom(pp);
    const vNow = (mv > 2 || dt <= 0) ? 0 : mv / dt; this.gSpeed = (this.gSpeed || 0) + (vNow - (this.gSpeed || 0)) * Math.min(1, dt * 12);
    const st = this.spec && this.spec.stride, gw = this.groups.Walk, gr = this.groups.Run;
    if (st && gw && gr) {
      const wsum = ww + wr; const kr = wsum > 0 ? wr / wsum : 0;
      const stride = st.Walk + (st.Run - st.Walk) * kr;
      let v = this.gSpeed; if (v < 0.25 && wsum > 0.05) v = Math.max(v, s * 6);   // moving in place (pushing a wall): keep legs going
      const cps = Math.min(3.2, v / stride);                                          // cycles per second
      this.phase = ((this.phase || 0) + cps * dt) % 1;
      for (const g of [gw, gr]) { const len = g.to - g.from; if (!g.isPlaying || len <= 0) continue;
        g.speedRatio = 0.0001; g.goToFrame(g.from + this.phase * len); }
    } else {
      if (gw) gw.speedRatio = 0.7 + s * 0.9;
      if (gr) gr.speedRatio = 0.75 + s * 0.45;
    }
    // procedural motion (also gives unrigged models life)
    const lean = Math.max(-0.25, Math.min(0.25, -(this._turnRate || 0) * 0.04 * s));
    this.lean += (lean - this.lean) * Math.min(1, dt * 6);
    this.squash *= Math.pow(0.002, dt);
    const idleBreath = Math.sin(this.t * 2.0) * 0.008;
    let bob = 0, pitch = s * 0.06;
    if (!this.spec.rigged) { bob = Math.abs(Math.sin(this.t * (6 + s * 8))) * 0.05 * s; pitch += Math.sin(this.t * (6 + s * 8) * 2) * 0.03 * s; }
    else if (this.spec.trot && opts.air == null) { const ph = this.spec.stride ? (this.phase || 0) * Math.PI * 4 : this.t * (5 + s * 7); bob = Math.abs(Math.sin(ph)) * this.spec.trot * Math.min(1, s * 2); pitch += Math.sin(ph) * 0.025 * s; }
    if (this.spec.leap && opts.air != null) { const a = Math.max(-0.4, Math.min(0.4, -opts.air * 0.05)); this._leap = (this._leap || 0) + (a - (this._leap || 0)) * Math.min(1, dt * 10);
      pitch += this._leap; this.squash = Math.min(this.squash, -0.06); }   // nose up on the rise, down on the fall, body stretched
    else if (this._leap) { this._leap = 0; this.squash = Math.max(this.squash, 0.1); }   // landing: a small squash
    this.body.rotation.z = this.lean; this.body.rotation.x = pitch + (opts.pitch || 0);
    this.body.position.y = bob + (opts.yOff || 0);
    this.body.scaling.set(1 + this.squash * 0.6, 1 - this.squash + idleBreath, 1 + this.squash * 0.6);
  }
  dispose() { Object.values(this.groups).forEach(g => g.dispose()); this.pivot.dispose(); }
}

const cache = {};
const LOW_MODELS = new Set(['LIL_SYNN', 'GIRL', 'SHADOW_MAN', 'CAT', 'THE_KEEPER']);
const HI_MODELS = new Set(['LIL_SYNN', 'GIRL', 'SHADOW_MAN']);
export async function loadActor(name) {
  const spec = MODEL_SPECS[name];
  // Owner 2026-12-04: the leads must look like his originals on every device and preset. The assets/models/low
  // copies (14k tris) destroyed the UVs (Girl rendered solid gold, Shadow Man a black blob) and are no longer loaded.
  // assets/models/runtime (60k, Draco, webp) matches the originals side by side; performance is won elsewhere.
  // Owner 2026-12-05 6:28 AM PT: "use the original glbs, rig them". The leads' originals (~1M tris, 4K) are rigged with
  // the runtime skeleton + clips (tools/character-pipeline/rig_originals.mjs) and shipped as two PC tiers:
  // assets/models/ultra (~250k tris) on ULTRA, assets/models/high (~120k) on HIGH. MEDIUM/LOW/phones keep runtime (60k).
  void LOW_MODELS;
  // phones never load these (memory): owner 2026-12-05 7:07 AM PT, game errors above LOW on Moto G
  const tier = isMobile ? null : G.preset === 'ULTRA' ? 'ultra' : G.preset === 'HIGH' ? 'high' : null;
  let res = null;
  if (tier && HI_MODELS.has(name)) { try { res = await B.SceneLoader.ImportMeshAsync('', 'assets/models/' + tier + '/', name + '.glb', G.scene); } catch (e) { console.warn('hi model failed, using runtime', name, e); } }
  // 2026-12-15 (triangle budget ~150k): on the LOW tier the non-lead NPC / boss models load assets/models/lowq copies, simplified with
  // meshoptimizer (gltf-transform simplify, UV seams locked, so textures map as before): Keeper 60k -> 39k, Whale 50k -> 22k,
  // Shardwright 80k -> 48k, Dragon 80k -> 37k. LIL SYNN, the Girl, Shadow Man and the Cat always load their full models (owner rule).
  const dir = LOWQ.has(name) && lowTier() ? 'assets/models/lowq/' : 'assets/models/runtime/';
  if (!res) res = NPC_1K.has(name) && lowTier() ? await importCapped(name, 1024, dir) : await B.SceneLoader.ImportMeshAsync('', dir, name + '.glb', G.scene);
  return new Actor(name, res, spec);
}
// Graphics pass 2 (2026-12-14, texture budget ~293 MB): on the LOW tier the NPC / boss models that are not the leads (the Keeper at
// every realm gate, the Shardwright, the Purple Dragon preloaded at boot) upload their 2048 px textures at 1024 px (32 MB saved per
// model; Shadow City L124 went 316 -> ~284 MB). LIL SYNN, the Girl, Shadow Man and the Cat are never touched (owner rule 2026-12-13).
// Babylon reads caps.maxTextureSize when an image is uploaded, so the cap is lowered only while this model's textures load; loads are
// queued (one capped model at a time) and preload() starts them after the leads, so no lead texture uploads inside the window.
const NPC_1K = new Set(['THE_KEEPER', 'THE_SHARDWRIGHT', 'DRAGON']);
const LOWQ = new Set(['THE_KEEPER', 'THE_SHARDWRIGHT', 'DRAGON', 'WHALE']);
const lowTier = () => !(G.preset === 'HIGH' || G.preset === 'ULTRA') || isMobile;
let capQ = Promise.resolve();
function importCapped(name, px, dir = 'assets/models/runtime/') {
  const run = async () => { const caps = G.engine.getCaps(); const prev = caps.maxTextureSize; caps.maxTextureSize = Math.min(prev, px);
    try { const res = await B.SceneLoader.ImportMeshAsync('', dir, name + '.glb', G.scene);
      const tex = new Set(); for (const m of res.meshes) { const mt = m.material; if (mt && mt.getActiveTextures) mt.getActiveTextures().forEach(t => tex.add(t)); }
      await new Promise(r => { const t = setTimeout(r, 15000); B.Texture.WhenAllReady([...tex], () => { clearTimeout(t); r(); }); });
      return res; } finally { caps.maxTextureSize = prev; } };
  const p = capQ.then(run, run); capQ = p.catch(() => {}); return p;
}
export async function preload(names, onProgress) {
  let done = 0; const out = {};
  const one = async n => { out[n] = await loadActor(n); done++; onProgress && onProgress(done / names.length, n); };
  await Promise.all(names.filter(n => !NPC_1K.has(n)).map(one));   // leads first (full size), then the capped NPC / boss models (see importCapped)
  await Promise.all(names.filter(n => NPC_1K.has(n)).map(one));
  return out;
}
