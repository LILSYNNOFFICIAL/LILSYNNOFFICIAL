// ROAD TO HER: pooled combat VFX (2026-12-13, Hark, owner log 153). Nothing here is created per hit:
//   - a round-robin pool of 12 burst ParticleSystems (64 particles each) that FX.burst (entities.js) and every effect below reuse;
//   - one TrailMesh ribbon behind LIL SYNN for DASH (reset + started on each dash, stopped and hidden when it has faded);
//   - one TrailMesh "slash" ribbon swept in an arc in front of him for melee ATTACK / headbutt;
//   - JUMP launch puff + LANDING dust ring, BLOCK shield flash (the forge.js bubble pulses + a cyan ring burst).
// Built lazily on first use for the current scene, rebuilt if a teardown ever disposed them. Counts scale with the tier (low = fewer).
import { G, Tex } from './gfx.js';
import { tierScale } from './graphics-pipeline.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const POOL = 12, CAP = 64;
const col4 = (hex, a = 1) => { const c = B.Color4.FromHexString(hex.length === 7 ? hex + 'ff' : hex); if (a !== 1) c.a *= a; return c; };

export const VFX = {
  _pool: [], _i: 0, _upd: null, _fades: [],
  _tick() { if (this._upd && this._updScene === G.scene) return; const sc = G.scene; this._updScene = sc;
    this._upd = sc.onBeforeRenderObservable.add(() => { const dt = Math.min(0.05, sc.getEngine().getDeltaTime() / 1000);
      for (let i = this._fades.length - 1; i >= 0; i--) { const f = this._fades[i]; f.t += dt; const k = Math.min(1, f.t / f.dur); f.upd(k); if (k >= 1) { f.end && f.end(); this._fades.splice(i, 1); } } }); },
  _ps() {
    const s = G.scene; let ps = this._pool[this._i];
    if (!ps || ps._rthDead || ps.getScene() !== s) {
      ps = new B.ParticleSystem('vfxBurst' + this._i, CAP, s); ps.emitter = V3(0, 0, 0); ps.minEmitBox = V3(0, 0, 0); ps.maxEmitBox = V3(0, 0, 0);
      ps.blendMode = B.ParticleSystem.BLENDMODE_ADD; ps.disposeOnStop = false; ps.emitRate = 0; ps.updateSpeed = 1 / 60;
      ps.onDisposeObservable.addOnce(() => { ps._rthDead = true; }); this._pool[this._i] = ps;
    }
    this._i = (this._i + 1) % POOL; return ps;
  },
  // drop-in for the old one-shot FX.burst (same options): pos, colour, count, { tex, min, max, life, up, p0, p1, g, box, dir }
  burst(pos, color = '#ff4fd8', n = 30, o = {}) {
    if (!G.scene || !pos) return; const ps = this._ps(); ps.stop(); ps.reset();
    ps.particleTexture = o.tex || Tex.sparkle(G.scene); ps.emitter.copyFrom(pos);
    const bx = o.box || 0; ps.minEmitBox.set(-bx, 0, -bx); ps.maxEmitBox.set(bx, o.boxY || 0, bx);
    const c = col4(color); ps.color1 = c; ps.color2 = o.c2 ? col4(o.c2) : new B.Color4(1, 1, 1, 1); ps.colorDead = new B.Color4(c.r, c.g, c.b, 0);
    ps.minSize = o.min || 0.08; ps.maxSize = o.max || 0.28; ps.minLifeTime = o.lifeMin || 0.3; ps.maxLifeTime = o.life || 0.9;
    const up = o.up ?? 1; if (o.dir) { ps.direction1 = o.dir[0]; ps.direction2 = o.dir[1]; } else { ps.direction1 = V3(-1, up, -1); ps.direction2 = V3(1, up * 2, 1); }
    ps.minEmitPower = o.p0 || 1.5; ps.maxEmitPower = o.p1 || 4; ps.gravity = V3(0, o.g ?? -4, 0);
    ps.blendMode = o.alpha ? B.ParticleSystem.BLENDMODE_STANDARD : B.ParticleSystem.BLENDMODE_ADD;
    ps.manualEmitCount = Math.max(1, Math.min(CAP, Math.round(n * (o.noScale ? 1 : Math.max(0.5, tierScale()))))); ps.start();
  },
  // ---- DASH: ribbon trail + a short streak of sparks ----
  _trail(player) {
    const s = G.scene, piv = player.a.pivot; let t = this._dash;
    if (t && !t.mesh.isDisposed() && t.piv === piv) return t;
    const gen = new B.TransformNode('vfxDashGen', s); gen.parent = piv; gen.position.set(0, 0.95, 0);
    const mesh = new B.TrailMesh('vfxDashTrail', gen, s, { diameter: 0.42, length: 22, segments: 22, sections: 4, autoStart: false });
    const m = new B.StandardMaterial('vfxDashTrailM', s); m.disableLighting = true; m.emissiveColor = new B.Color3(1, 0.3, 0.85); m.diffuseColor = B.Color3.Black(); m.specularColor = B.Color3.Black();
    m.alpha = 0.55; m.alphaMode = B.Engine.ALPHA_ADD; m.backFaceCulling = false; m.disableDepthWrite = true; m.metadata = { glow: true };
    mesh.material = m; mesh.isPickable = false; mesh.setEnabled(false); mesh.metadata = { noCull: true };
    t = this._dash = { mesh, gen, m, piv, fade: null }; return t;
  },
  dash(player, color = '#ff4fd8') {
    if (!G.scene || !player || !player.a) return; this._tick(); const t = this._trail(player);
    const c = B.Color3.FromHexString(color.slice(0, 7)); t.m.emissiveColor.copyFrom(c); t.m.alpha = 0.6;
    if (t.fade) { const i = this._fades.indexOf(t.fade); if (i >= 0) this._fades.splice(i, 1); t.fade = null; }
    t.mesh.reset(); t.mesh._rthGrow = true; t.mesh.setEnabled(true); t.mesh.start();
    // pass 2: 0.36 s (was 0.62 s = the ribbon lingered ~37 frames after the 0.2 s dash); the ribbon stops growing at 55 % and fades out
    const f = t.fade = { t: 0, dur: 0.36, upd: k => { if (k > 0.55 && t.mesh._rthGrow !== false) { t.mesh.stop(); t.mesh._rthGrow = false; } t.m.alpha = 0.6 * (k < 0.3 ? 1 : Math.pow(1 - (k - 0.3) / 0.7, 1.6)); }, end: () => { t.mesh.stop(); t.mesh.setEnabled(false); t.fade = null; } }; this._fades.push(f);
    const p = player.pos; this.burst(V3(p.x, p.y + 0.9, p.z), color, 18, { min: 0.05, max: 0.16, life: 0.45, up: 0.2, p0: 0.4, p1: 1.4, g: 0, box: 0.25, boxY: 0.8 });
  },
  // ---- ATTACK: melee slash arc (TrailMesh swept around him) / ranged cast sparkle / headbutt impact ----
  _slashT(player) {
    const s = G.scene, piv = player.a.pivot; let t = this._slash;
    if (t && !t.mesh.isDisposed() && t.piv === piv) return t;
    const arm = new B.TransformNode('vfxSlashArm', s); arm.parent = piv; arm.position.set(0, 1.05, 0);
    const gen = new B.TransformNode('vfxSlashGen', s); gen.parent = arm; gen.position.set(0, 0, 1.15);
    const mesh = new B.TrailMesh('vfxSlash', gen, s, { diameter: 0.16, length: 12, segments: 12, sections: 4, autoStart: false });
    const m = new B.StandardMaterial('vfxSlashM', s); m.disableLighting = true; m.emissiveColor = new B.Color3(1, 0.85, 0.95); m.diffuseColor = B.Color3.Black(); m.specularColor = B.Color3.Black();
    m.alpha = 0.8; m.alphaMode = B.Engine.ALPHA_ADD; m.backFaceCulling = false; m.disableDepthWrite = true; m.metadata = { glow: true };
    mesh.material = m; mesh.isPickable = false; mesh.setEnabled(false); mesh.metadata = { noCull: true };
    t = this._slash = { mesh, arm, gen, m, piv, fade: null, side: 1 }; return t;
  },
  attack(player, kind = 'melee', color = '#ff9ae6') {
    if (!G.scene || !player || !player.a) return; this._tick(); const p = player.pos, yaw = player.yaw || 0; const fx = Math.sin(yaw), fz = Math.cos(yaw);
    if (kind === 'ranged') { this.burst(V3(p.x + fx * 0.6, p.y + 1.3, p.z + fz * 0.6), color, 12, { min: 0.05, max: 0.14, life: 0.35, up: 0.4, p0: 0.6, p1: 2, g: 0 }); return; }
    if (kind === 'headbutt') { this.burst(V3(p.x + fx * 0.9, p.y + 1.5, p.z + fz * 0.9), '#ffd36a', 22, { min: 0.06, max: 0.2, life: 0.4, p0: 2, p1: 4.5, g: -2 }); return; }
    const t = this._slashT(player); t.side = -t.side; const a0 = -1.25 * t.side, a1 = 1.25 * t.side;
    t.m.emissiveColor.copyFrom(B.Color3.FromHexString(color.slice(0, 7))); t.m.alpha = 0.85;
    if (t.fade) { const i = this._fades.indexOf(t.fade); if (i >= 0) this._fades.splice(i, 1); t.fade.end(); }
    t.arm.rotation.set(0.25 * t.side, a0, 0); t.arm.computeWorldMatrix(true); t.gen.computeWorldMatrix(true); t.mesh.reset(); t.mesh.setEnabled(true); t.mesh.start();
    const f = t.fade = { t: 0, dur: 0.34, upd: k => { const sw = Math.min(1, k / 0.45); t.arm.rotation.y = a0 + (a1 - a0) * (1 - Math.pow(1 - sw, 3)); t.m.alpha = 0.85 * (k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55); },
      end: () => { t.mesh.stop(); t.mesh.setEnabled(false); if (t.fade === f) t.fade = null; } }; this._fades.push(f);
    this.burst(V3(p.x + fx * 1.1, p.y + 1.1, p.z + fz * 1.1), color, 10, { min: 0.04, max: 0.12, life: 0.3, up: 0.3, p0: 1, p1: 2.5, g: 0 });
  },
  // ---- JUMP launch puff / LANDING dust ----
  jump(pos) { if (!G.scene) return; this.burst(V3(pos.x, pos.y + 0.08, pos.z), '#fff1dc', 12, { tex: Tex.dot(G.scene), min: 0.12, max: 0.32, life: 0.5, dir: [V3(-1, 0.1, -1), V3(1, 0.4, 1)], p0: 0.8, p1: 1.8, g: 0.6, alpha: false }); },
  land(pos, impact = 5) { if (!G.scene) return; const n = Math.round(10 + Math.min(18, impact * 2));
    this.burst(V3(pos.x, pos.y + 0.06, pos.z), '#e8d6c0', n, { tex: Tex.dot(G.scene), c2: '#fff6e8', min: 0.16, max: 0.42, life: 0.7, dir: [V3(-1, 0.05, -1), V3(1, 0.3, 1)], p0: 1.2, p1: 2.6 + impact * 0.15, g: 0.4, box: 0.2 }); },
  // ---- BLOCK: shield flash (pulses the existing block bubble, forge.js) + cyan ring burst ----
  shield(player, bubble) {
    if (!G.scene || !player) return; this._tick(); const p = player.pos;
    this.burst(V3(p.x, p.y + 1.0, p.z), '#7fe8ff', 20, { min: 0.05, max: 0.16, life: 0.4, dir: [V3(-1, -0.2, -1), V3(1, 0.6, 1)], p0: 2.5, p1: 4, g: 0, box: 0.1 });
    const m = bubble && !bubble.isDisposed() && bubble.material; if (!m) return; const a0 = 0.18;
    if (this._shieldF) { const i = this._fades.indexOf(this._shieldF); if (i >= 0) this._fades.splice(i, 1); }
    const f = this._shieldF = { t: 0, dur: 0.3, upd: k => { m.alpha = a0 + 0.42 * (1 - k); bubble.scaling.setAll(1 + 0.12 * (1 - k)); }, end: () => { m.alpha = a0; bubble.scaling.setAll(1); this._shieldF = null; } }; this._fades.push(f);
  },
};
