// Third-person follow camera: orbit around target, smoothed, kept above the ground.
import * as THREE from 'three';

export class FollowCamera {
  constructor(camera, collision) {
    this.camera = camera; this.collision = collision;
    this.yaw = 0; this.pitch = 0.22; this.distance = 5.2; this.height = 1.55;
    this.target = new THREE.Vector3(); this._pos = new THREE.Vector3(); this._look = new THREE.Vector3();
    this.sensitivity = 0.0032; this.lock = false; this.initialized = false;
  }
  applyLook(look) {
    this.yaw -= look.dx * this.sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch + look.dy * this.sensitivity, -0.35, 1.1);
  }
  update(dt, focus) {
    if (this.lock) return;
    const k = this.initialized ? 1 - Math.exp(-dt * 10) : 1;
    this.target.lerp(focus, k);
    const cp = Math.cos(this.pitch);
    const dir = new THREE.Vector3(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
    const pivot = this.target.clone(); pivot.y += this.height;
    const want = pivot.clone().addScaledVector(dir, this.distance);
    const g = this.collision.groundAt(want.x, want.z) + 0.45;
    if (want.y < g) want.y = g;
    this._pos.lerp(want, this.initialized ? 1 - Math.exp(-dt * 14) : 1);
    this.camera.position.copy(this._pos);
    this._look.copy(pivot); this._look.y -= 0.15;
    this.camera.lookAt(this._look);
    this.initialized = true;
  }
  // camera-relative forward/right on the ground plane
  basis() {
    const f = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const r = new THREE.Vector3(-f.z, 0, f.x);
    return { f, r };
  }
}
