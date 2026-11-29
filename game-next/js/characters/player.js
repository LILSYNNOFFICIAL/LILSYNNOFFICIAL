// Player controller: camera-relative movement, run, jump, gravity, ground + circle collision.
import * as THREE from 'three';

export class Player {
  constructor(engine, character, followCam) {
    this.engine = engine; this.char = character; this.cam = followCam;
    this.pos = new THREE.Vector3(); this.vel = new THREE.Vector3(); this.heading = 0;
    this.onGround = true; this.radius = 0.35; this.walkSpeed = 2.4; this.runSpeed = 5.6;
  }
  spawn(x, z, heading = 0) {
    this.pos.set(x, this.engine.collision.groundAt(x, z), z); this.heading = heading;
    this.cam.yaw = heading + Math.PI; this.sync();
  }
  update(dt, intent) {
    const { f, r } = this.cam.basis();
    const wish = new THREE.Vector3().addScaledVector(f, intent.move.y).addScaledVector(r, intent.move.x);
    const mag = Math.min(1, wish.length());
    const speed = (intent.run ? this.runSpeed : this.walkSpeed) * mag;
    if (mag > 0.05) {
      wish.normalize();
      const target = Math.atan2(wish.x, wish.z);
      let d = target - this.heading; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.heading += d * (1 - Math.exp(-dt * 12));
    }
    const accel = this.onGround ? 12 : 3;
    this.vel.x += (wish.x * speed - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (wish.z * speed - this.vel.z) * Math.min(1, accel * dt);
    if (intent.jump && this.onGround) { this.vel.y = 5.2; this.onGround = false; this.char.play('jump', 0.1, { once: true }); }
    this.vel.y -= 14 * dt;
    this.pos.addScaledVector(this.vel, dt);
    const c = this.engine.collision.resolve(this.pos.x, this.pos.z, this.radius, this.pos.y);
    this.pos.x = c.x; this.pos.z = c.z;
    const g = this.engine.collision.groundAt(this.pos.x, this.pos.z);
    if (this.pos.y <= g) { if (!this.onGround) this.char.play('land', 0.08, { once: true }); this.pos.y = g; this.vel.y = 0; this.onGround = true; }
    else if (this.pos.y > g + 0.25) this.onGround = false;
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (this.onGround) {
      const busy = (this.char.state === 'land') && this.char.current && this.char.current.isRunning();
      if (!busy) this.char.play(hs > 4 ? 'run' : hs > 0.3 ? 'walk' : 'idle', 0.25);
    } else if (this.vel.y < -1) this.char.play('fall', 0.25);
    if (this.char.isStandIn) { // gentle life on the stand-in
      this.char.children[0].position.y = Math.abs(Math.sin(this.engine.time * (hs > 4 ? 11 : 7))) * Math.min(hs, 1) * 0.05;
    }
    this.sync();
  }
  sync() {
    this.char.position.copy(this.pos);
    this.char.rotation.y = this.heading;
  }
}
