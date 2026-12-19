// Player controller (LIL SYNN) and the third-person camera rig.
import { VFX } from './vfx.js';   // pooled dash / jump / landing VFX (owner log 153)
import { G, updateShadowFrustum } from './gfx.js';
import { Input } from './input.js';
import { Store } from './save.js';
import { Audio } from './audio.js';
import { FX } from './entities.js';
import { lerpAngle } from './actors.js';
import { Status } from './status.js';
import { FLY } from './mounts.js';
import { GLIDE, glideCanopy } from './skybound.js'; import { MGLIDE } from './mountmodels.js';   // Skybound gliding (2026-12-13, owner log 151)   // Dev Dragon flight numbers (owner 2026-12-13, code DEVFLY)
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// air meter: a thin bubble bar above the hotbar (thumb-safe, out of the way); null hides it
let airEl = null;
function airMeter(f) {
  if (f == null) { if (airEl) airEl.style.opacity = '0'; return; }
  if (!airEl) { airEl = document.createElement('div'); airEl.id = 'airMeter'; airEl.innerHTML = '<span>AIR</span><i><b></b></i>';
    airEl.style.cssText = 'position:fixed;left:50%;bottom:86px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;font:600 11px/1 Rajdhani,system-ui;letter-spacing:2px;color:#dff6ff;z-index:30;pointer-events:none;transition:opacity .3s;text-shadow:0 1px 3px #0008';
    const i = airEl.querySelector('i'); i.style.cssText = 'display:block;width:160px;height:8px;border-radius:5px;background:#0b2233aa;border:1px solid #9fe3ff88;overflow:hidden';
    i.firstChild.style.cssText = 'display:block;height:100%;background:linear-gradient(90deg,#5ad1ff,#c8f3ff);transition:width .15s'; document.body.appendChild(airEl); }
  airEl.style.opacity = '1'; airEl.querySelector('b').style.width = Math.round(f * 100) + '%'; airEl.querySelector('b').style.background = f < 0.25 ? '#ff5a7a' : 'linear-gradient(90deg,#5ad1ff,#c8f3ff)';
}

export class Player {
  constructor(actor, game) {
    this.a = actor; this.game = game; this.pos = actor.pivot.position; this.vel = V3(0, 0, 0); this.vy = 0;
    this.onGround = true; this.coyote = 0; this.jumpBuf = 0; this.jumps = 0; this.airDash = true;
    this.dashT = 0; this.dashCd = 0; this.dashDir = V3(0, 0, 1); this.inv = 0; this.radius = 0.35; this.speedN = 0; this.frozen = false; this.lastGroundY = 0;
    this.isPlayer = true; this.trail = null; this.landV = 0; this.dashCount = 0; this.jumpCount = 0; this.distRun = 0; this.lockTarget = null;
  }
  get yaw() { return this.a.yaw; }
  // goal: { pos: Vector3 | () => Vector3, stop: metres, run: bool, onArrive: fn }
  setClickGoal(goal) { this.clickGoal = Object.assign({ stop: 0.3 }, goal); }
  cancelClick(why = 'other') { if (!this.clickGoal) return; this._clickEnd = why; this.clickGoal = null; this.game.onClickMoveEnd && this.game.onClickMoveEnd(false); }
  // ---- status effects: the shared status core (js/status.js, owner 2026-12-12 2:49 AM PT, README owner log 114). Same contract as the
  // 2026-12-11 hook: applyStatus(id, { duration, immunity, onStart, onEnd, tick }) -> true / false; hasStatus, clearStatus, tickStatus.
  // 'frozen' (Freeze Frame; the goo shows "Goo'd") and every cantAct effect set player.frozen (only cleared if the status set it).
  applyStatus(id, o = {}) { return Status.apply(this, id, o); }
  hasStatus(id) { return Status.has(this, id); }
  clearStatus(id) { return Status.clear(this, id); }
  tickStatus(dt) { return Status.tick(this, dt); }
  cleanse(n, kind) { return Status.cleanse(this, n, kind); }
  dispel(n) { return Status.dispel(this, n); }
  teleport(p, yaw) { this.pos.copyFrom(p); this.pos.y = this.game.world.groundAt(p.x, p.z, p.y + 5); this.vel.setAll(0); this.vy = 0; if (yaw != null) this.a.setYaw(yaw); }
  update(dt, cam) {
    const w = this.game.world; const I = Input; const S = Store.settings;
    this.inv = Math.max(0, this.inv - dt); this.dashCd = Math.max(0, this.dashCd - dt); this.tickStatus(dt);
    let move = V3(0, 0, 0), mag = 0;
    if (!this.frozen && I.enabled) {
      const fy = cam.yaw; const f = V3(Math.sin(fy), 0, Math.cos(fy)), r = V3(Math.cos(fy), 0, -Math.sin(fy));
      move = f.scale(I.move.y).add(r.scale(I.move.x)); mag = I.move.mag;
      if (cam.mode === 'fp') { move = f.scale(I.move.y).add(r.scale(I.move.x)); }
      if (this.statMods && this.statMods.confuse) move = f.scale(I.move.y).add(r.scale(-I.move.x));   // Off-Beat: left and right swapped
    }
    // click-to-move (desktop): steer straight at the goal; WASD / stick / any freeze cancels it
    const cg = this.clickGoal; let clickRun = false;
    if (cg) {
      if (mag > 0.05 || this.frozen || !I.enabled) this.cancelClick(mag > 0.05 ? 'input' : this.frozen ? 'frozen' + (this.game.cut ? ':cut' : '') : 'disabled');
      else {
        const tp = typeof cg.pos === 'function' ? cg.pos() : cg.pos; const dx = tp.x - this.pos.x, dz = tp.z - this.pos.z; const d = Math.hypot(dx, dz);
        if (d <= cg.stop) { this._clickEnd = 'arrived'; this.clickGoal = null; this.game.onClickMoveEnd && this.game.onClickMoveEnd(true); cg.onArrive && cg.onArrive(); }
        else {
          // stuck detection + simple obstacle sliding: if we stop closing in, swing the heading sideways for a moment
          cg.t = (cg.t || 0) + dt; if (d < (cg.best ?? 1e9) - 0.15) { cg.best = d; cg.t = 0; }
          if (cg.t > 0.35 && !cg.slide) { cg.slide = 0.6; cg.side = cg.side ? -cg.side : 1; cg.slides = (cg.slides || 0) + 1; }
          if (cg.slides > 4 || cg.t > 2.5) { this.cancelClick('stuck'); }
          else {
            let hx = dx / d, hz = dz / d;
            if (cg.slide > 0) { cg.slide -= dt; const a = cg.side * 1.05; const c = Math.cos(a), sn = Math.sin(a); const nx = hx * c - hz * sn; hz = hx * sn + hz * c; hx = nx; if (cg.slide <= 0) cg.slide = 0; }
            move = V3(hx, 0, hz); mag = Math.max(0.35, Math.min(1, d / 0.9)); clickRun = !!cg.run;
          }
        }
      }
    }
    // speeds: walk / run / sprint
    const sprint = (I.isSprinting() && mag > 0.2) || clickRun; const walking = !clickRun && I.isWalking();
    let speed = sprint ? 7.6 : walking ? 2.1 : 5.0; if (I.device !== 'kbm' && !sprint && !walking) speed = 2.1 + (mag - 0.55) / 0.45 * 2.9;
    if (I.device === 'kbm' && walking) speed = 2.1;
    speed *= this.game.speedMul();
    if (w.water && w.water(this.pos.x, this.pos.z) && this.pos.y < 0.3) speed *= 0.6;
    // ---- deep water (lesson 12, owner brief 2026-12-05): float at the surface, hold dodge/crouch to dive, jump to rise / climb out ----
    const sz = w.swimAt && !(w.cave && w.cave.under(this.pos.y)) ? w.swimAt(this.pos.x, this.pos.z) : null;
    this.swimming = !!(sz && this.pos.y < sz.surface - 0.85);
    if (this.swimming) speed *= 0.55;
    if (this.game.attacking > 0 && this.onGround) speed *= 0.35;
    const want = mag > 0.05 ? move.normalize().scale(speed * Math.min(1, mag * 1.4)) : V3(0, 0, 0);
    // dash
    if (I.pressed.dodge && !this.frozen && !this.swimming && this.dashCd <= 0 && (this.onGround || this.airDash)) {
      this.dashT = 0.24; this.dashCd = 0.5 * (this.game.dashCdMul ? this.game.dashCdMul() : 1); this.inv = Math.max(this.inv, 0.32); if (!this.onGround) this.airDash = false;
      this.dashDir = mag > 0.1 ? move.normalize() : V3(Math.sin(this.a.yaw), 0, Math.cos(this.a.yaw)); this.dashCount++;
      Audio.sfx('dash'); this.game.onDash && this.game.onDash(); VFX.dash(this, this.game.dashColor ? this.game.dashColor() : '#ff4fd8');   // pooled ribbon trail (owner log 153; was a new ParticleSystem per dash)
    }
    if (this.dashT > 0) { this.dashT -= dt; this.vel.copyFrom(this.dashDir.scale(13.5)); }
    else { const k = this.onGround ? 12 : 3.5; this.vel.x += (want.x - this.vel.x) * Math.min(1, k * dt); this.vel.z += (want.z - this.vel.z) * Math.min(1, k * dt); }
    if (this.swimming) return this._swim(dt, sz, want, cam, I);
    // ---- crawl (lesson 11): hold crouch to fit through low passages; on touch / pad the crouch happens by itself at the mouth ----
    const cz = (w.crawlZones || []).find(c => this.pos.x > c.x0 - 0.6 && this.pos.x < c.x1 + 0.6 && this.pos.z > c.z0 && this.pos.z < c.z1);
    const crouchHeld = !this.frozen && I.held.crouch;
    this.crouching = this.onGround && (crouchHeld || (cz && I.device !== 'kbm') || (cz && this.crouching && this.pos.x > cz.x0 && this.pos.x < cz.x1));
    w.crouching = this.crouching; if (this.crouching) { want.x *= 0.4; want.z *= 0.4; }
    if (cz && !this.crouching && !this._crawlTold) { this._crawlTold = 1; this.game.onCrawlBlocked && this.game.onCrawlBlocked(); }
    // ---- climb (lesson 10): push into a vine face to climb it; at the top step onto the ledge ----
    const cf = (w.climbFaces || []).find(f => this.pos.x > f.x0 && this.pos.x < f.x1 && Math.abs(this.pos.z - (f.z - f.dir * this.radius)) < 0.5 && this.pos.y < f.top - 0.05);
    const pushing = cf && mag > 0.3 && (cf.dir > 0 ? move.z : -move.z) > 0.45 * mag;
    if (pushing && !this.frozen) {
      this.climbing = true; this.vel.x = 0; this.vel.z = 0; this.vy = 0; this.onGround = false; this.pos.y += 2.3 * dt; this.a.yawTarget = cf.dir > 0 ? 0 : Math.PI;
      if (this.pos.y >= cf.top - 0.15) { this.pos.y = cf.top; this.pos.z = cf.z + cf.dir * 0.7; this.onGround = true; this.climbing = false; this.climbCount = (this.climbCount || 0) + 1; this.game.onClimbTop && this.game.onClimbTop(); }
      this.a.update(dt, 0.35, { turnRate: 13, pitch: -0.15, yOff: 0 }); G.playerPos = this.pos; updateShadowFrustum(this.pos); return;
    }
    this.climbing = false;
    // jump (coyote + buffer), double jump
    this.jumpBuf = I.pressed.jump && !this.frozen ? 0.13 : Math.max(0, this.jumpBuf - dt);
    if (this.jumpBuf > 0) {
      if (this.onGround || this.coyote > 0) { this.vy = 6.6 * (this.jumpMul || 1); this.onGround = false; this.coyote = 0; this.jumps = 1; this.jumpBuf = 0; Audio.sfx('jump'); this.jumpCount++; this.a.land(0.6); VFX.jump(this.pos); }
      else if (this.jumps < 2) { this.vy = 6.0 * (this.jumpMul || 1); this.jumps = 2; this.jumpBuf = 0; Audio.sfx('jump'); FX.burst(this.pos.add(V3(0, 0.2, 0)), '#ff9ae6', 14, { up: -0.2, g: 0 }); this.jumpCount++; }
    }
    // Blue Elephant flight (owner 2026-12-07): hold Jump in the air to rise, let go to float down, Crouch to drop
    const flyOK = this.game.elephant && this.game.elephant() && !this.frozen && !this.onGround;
    this.flying = false; if (flyOK) { const gyF = w.groundAt(this.pos.x, this.pos.z); if (I.held.jump && this.jumps >= 1) { this.vy = this.pos.y - gyF > 140 ? Math.min(this.vy, 0.5) : Math.max(this.vy, 5.8); this.flying = true; } else if (I.held.crouch) this.vy = Math.min(this.vy, -9); else this.vy = Math.max(this.vy, -3.2); }
    // Dev Dragon flight (owner 2026-12-13 3:01 AM PT, code DEVFLY; js/mounts.js FLY): Jump takes off and climbs, Crouch (C, touch ▼) descends,
    // let go to hover; ceiling FLY.ceiling m over the ground; lands when it touches solid ground going down (never over deep water)
    const dragon = this.game.mountFly && this.game.mountFly() && !this.frozen;
    if (!dragon) this.dragonAir = false;
    else {
      if (!this.dragonAir && I.pressed.jump) { this.dragonAir = true; this.onGround = false; this.vy = FLY.takeoff; }
      if (this.dragonAir) { const gyA = w.groundAt(this.pos.x, this.pos.z, this.pos.y); const tv = I.held.jump ? FLY.climb : I.held.crouch ? -FLY.descend : 0;
        this.vy += (tv - this.vy) * Math.min(1, FLY.hoverDamp * dt); if (this.pos.y - gyA >= FLY.ceiling && this.vy > 0) { this.vy = 0; this.pos.y = gyA + FLY.ceiling; }
        this.jumps = 2; this.coyote = 0; this.jumpBuf = 0; }
    }
    // Skybound glide (js/skybound.js, owner log 151): hold Jump in the air on a Skybound level -> slow sink, faster travel; an air current lifts
    const glideOK = !!w.glide && !flyOK && !dragon && !this.frozen && !this.onGround && !this.climbing && I.held.jump && (this.vy < 0.5 || this.gliding);
    this.gliding = glideOK;
    if (glideOK) { const cur = w.glide.at(this.pos.x, this.pos.z, this.pos.y);
      if (cur && this.pos.y < cur.top) this.vy += (GLIDE.lift - this.vy) * Math.min(1, 3 * dt) + 19 * dt;   /* + gravity back: the current wins */
      else this.vy = Math.max(this.vy, -GLIDE.sink + 19 * dt);
      const wm = Math.hypot(want.x, want.z); if (wm > 0.1) { const k = GLIDE.speed / wm; this.vel.x += (want.x * k - this.vel.x) * Math.min(1, 2.5 * dt); this.vel.z += (want.z * k - this.vel.z) * Math.min(1, 2.5 * dt); }
      this.glideTime = (this.glideTime || 0) + dt; }
    // store dragons (README 161, owner: ground dragons with a short glide, not flight): hold Jump while falling -> sink MGLIDE.sink m/s for up to MGLIDE.time s per jump
    const mg = !glideOK && !dragon && !flyOK && this.game.mountGlide && this.game.mountGlide() && !this.frozen && !this.onGround;
    if (!mg || this.onGround) { if (this.onGround) this.mGlideT = 0; this.mGliding = false; }
    if (mg && I.held.jump && this.vy < 0 && (this.mGlideT || 0) < MGLIDE.time) { this.vy = Math.max(this.vy, -MGLIDE.sink + 19 * dt); this.mGlideT = (this.mGlideT || 0) + dt; this.mGliding = true; } else if (mg) this.mGliding = false;
    if (w.glide || this._canopy) { const c = glideCanopy(this); if (!c.parent) { c.parent = this.a.pivot; c.position.set(0, 2.45, 0); } if (c.isEnabled() !== this.gliding) c.setEnabled(this.gliding); }
    // integrate
    const nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt;
    const np = V3(nx, this.pos.y, nz);
    const high = this.dragonAir && this.pos.y - w.groundAt(this.pos.x, this.pos.z, this.pos.y) > 4;   // over the treetops: only the level edge holds him
    if (high) { const bd = w.bounds; if (bd) { const d = Math.hypot(np.x - bd.x, np.z - bd.z); if (d > bd.r) { np.x = bd.x + (np.x - bd.x) / d * bd.r; np.z = bd.z + (np.z - bd.z) / d * bd.r; } } }
    else w.collide(np, this.radius, this.pos.y);
    // step limit: refuse walking up walls taller than a step unless airborne above them
    const g = w.groundAt(np.x, np.z, this.pos.y);
    if (this.onGround && g > this.pos.y + 0.55) { np.x = this.pos.x; np.z = this.pos.z; }
    this.pos.x = np.x; this.pos.z = np.z;
    if (!this.dragonAir) this.vy -= 19 * dt; if (this.dashT > 0 && !this.onGround) this.vy = Math.max(this.vy, -1);
    this.pos.y += this.vy * dt;
    const gy = w.groundAt(this.pos.x, this.pos.z, this.pos.y);
    if (this.dragonAir && this.pos.y <= gy + 0.02) {   // dragon touching down: land on solid ground, hover over deep water
      const szL = w.swimAt && !(w.cave && w.cave.under(this.pos.y)) ? w.swimAt(this.pos.x, this.pos.z) : null;
      if (szL && szL.surface > gy + 0.9) { this.pos.y = Math.max(gy, szL.surface + 0.6); this.vy = Math.max(0, this.vy); }
      else if (this.vy <= 0.01 && !I.held.jump) { this.dragonAir = false; this.pos.y = gy; this.vy = 0; this.onGround = true; this.jumps = 0; this.landCount = (this.landCount || 0) + 1; }
      else this.pos.y = gy + 0.02;
    } else if (this.dragonAir) { this.onGround = false; }
    else if (this.pos.y <= gy + 0.02) {
      if (!this.onGround) { const impact = -this.vy; if (impact > 4) { this.a.land(impact / 6); Audio.sfx('land'); this.game.cam.shake(Math.min(0.15, impact * 0.012)); } if (impact > 3) VFX.land(V3(this.pos.x, gy, this.pos.z), impact); }
      // snap down slopes while grounded, but allow stepping down
      this.pos.y = gy; this.vy = 0; this.onGround = true; this.jumps = 0; this.airDash = true; this.coyote = 0.12; this.lastGroundY = gy;
    } else {
      if (this.onGround && this.pos.y - gy < 0.35 && this.vy <= 0) { this.pos.y = gy; this.vy = 0; }
      else { if (this.onGround) this.coyote = 0.12; this.onGround = false; this.coyote = Math.max(0, this.coyote - dt); }
    }
    // facing
    const hs = Math.hypot(this.vel.x, this.vel.z);
    const lt = this.lockTarget && this.lockTarget.alive !== false ? this.lockTarget : null;
    if (cam.mode === 'fp') this.a.yawTarget = cam.yaw;
    else if (lt && !sprint && this.dashT <= 0) { const d = lt.pos.subtract(this.pos); this.a.yawTarget = Math.atan2(d.x, d.z); }
    else if (hs > 0.3) this.a.yawTarget = Math.atan2(this.vel.x, this.vel.z);
    if (this.game.faceYaw != null) { this.a.yawTarget = this.game.faceYaw; }
    this.speedN = this.onGround ? clamp(hs / 6.0, 0, 1) : 0.3;
    const ride = this.game.rideY || 0;   /* on the Pink Wolf / Dev Dragon (mounts.js): stand still on the saddle, the mount does the running */
    this.a.update(dt, ride ? 0.02 : this.dashT > 0 ? 1 : this.speedN, { turnRate: this.dashT > 0 ? 20 : 13, pitch: ride ? 0 : this.dashT > 0 ? 0.25 : 0, yOff: ride, air: (this.onGround || ride) ? null : this.vy });
    this.distRun += hs * dt;
    if (this.air != null && this.air < (this.airMax || 14)) { this.air = Math.min(this.airMax || 14, this.air + dt * 6); airMeter(this.air / (this.airMax || 14)); } else if (this.air != null) { airMeter(null); this.air = null; }
    this.underwater = false;
    G.playerPos = this.pos; updateShadowFrustum(this.pos);
    if (this.game.micUp) this.a.body.rotation.x = -0.12;
    this._crouchK = (this._crouchK ?? 1) + ((this.crouching ? 0.55 : 1) - (this._crouchK ?? 1)) * Math.min(1, 12 * dt); if (this._crouchK < 0.999) { this.a.body.scaling.y *= this._crouchK; this.a.body.scaling.x *= 1 + (1 - this._crouchK) * 0.3; }
  }
  // swimming: no gravity; buoyancy holds the head just above the surface; dive with dodge / crouch held, rise with jump.
  // Air drains while the head is under; at zero it costs half a heart every 2 s (code UNDERWATER = unlimited air).
  _swim(dt, sz, want, cam, I) {
    const w = this.game.world; const k = 4; this.vel.x += (want.x - this.vel.x) * Math.min(1, k * dt); this.vel.z += (want.z - this.vel.z) * Math.min(1, k * dt);
    const down = !this.frozen && (I.held.dodge || I.held.crouch), up = !this.frozen && I.held.jump; const rest = sz.surface - 1.25;
    let tv = down ? -2.6 : up ? 2.8 : (rest - this.pos.y) * 2.2; tv = clamp(tv, -2.8, 2.8); this.vy += (tv - this.vy) * Math.min(1, 5 * dt);
    // climbing out: jump pressed at the surface next to the edge
    const nearEdge = Math.min(this.pos.x - sz.x0, sz.x1 - this.pos.x, this.pos.z - sz.z0, sz.z1 - this.pos.z) < 0.9;
    if (I.pressed.jump && !this.frozen && this.pos.y > rest - 0.3 && nearEdge) { this.vy = 7.4; this.pos.y = sz.surface - 0.8; this.swimming = false; this.onGround = false; this.jumps = 1; Audio.sfx('jump'); FX.burst(this.pos.add(V3(0, 1, 0)), '#bfeaff', 14, { up: 1, g: 4 }); }
    let nx = this.pos.x + this.vel.x * dt, nz = this.pos.z + this.vel.z * dt; const m = 0.35;
    if (this.swimming) { nx = clamp(nx, sz.x0 + m, sz.x1 - m); nz = clamp(nz, sz.z0 + m, sz.z1 - m); }
    if (sz.cur && this.swimming) { nx = clamp(nx + sz.cur[0] * dt, sz.x0 + m, sz.x1 - m); nz = clamp(nz + sz.cur[1] * dt, sz.z0 + m, sz.z1 - m); }   /* Sunken World lake current (js/sunken.js) */
    if (sz.open) { const np = V3(nx, this.pos.y, nz); w.collide(np, this.radius, this.pos.y); nx = np.x; nz = np.z; }   /* open water: rocks, docks, level edge still hold */
    const fl = sz.open ? w.groundAt(nx, nz, this.pos.y) : sz.floorAt ? sz.floorAt(nx, nz) : sz.floor;   // open water / shaped lake bed (Sunken World) / the flat pool floor
    this.pos.x = nx; this.pos.z = nz; this.pos.y = clamp(this.pos.y + this.vy * dt, fl, sz.surface + 1);
    this.onGround = this.pos.y <= fl + 0.02; this.jumps = 0; this.airDash = true;
    // air
    const S = this.game.s; const unlimited = this.game.cheats && this.game.cheats.UNDERWATER || (Store.codes && Store.codes.unlocked.includes('UNDERWATER')) || (this.game.elephant && this.game.elephant()); // Blue Elephant: float, never drown
    const under = this.pos.y + 1.5 < sz.surface; this.airMax = 14; if (this.air == null) this.air = this.airMax;
    if (under && !unlimited) { this.air = Math.max(0, this.air - dt); if (this.air <= 0) { this._drown = (this._drown || 0) - dt; if (this._drown <= 0) { this._drown = 2; this.game.hurt(0.5); } } }
    else this.air = Math.min(this.airMax, this.air + dt * 6);
    this.underwater = under; airMeter(this.swimming || this.air < this.airMax ? this.air / this.airMax : null);
    const hs = Math.hypot(this.vel.x, this.vel.z); if (hs > 0.3) this.a.yawTarget = Math.atan2(this.vel.x, this.vel.z);
    this.speedN = clamp(hs / 4, 0, 1) * 0.5;
    this.a.update(dt, this.speedN, { turnRate: 8, pitch: down ? 0.5 : up ? -0.2 : 0.15, yOff: 0 });
    G.playerPos = this.pos; updateShadowFrustum(this.pos);
  }
  _dashTrail() {
    const col = this.game.dashColor ? this.game.dashColor() : '#ff4fd8';
    const ps = new B.ParticleSystem('trail', 60, G.scene); ps.particleTexture = FX._dot || (FX._dot = new B.Texture(null, G.scene));
    ps.particleTexture = G.scene.getTextureByName('tDot') || ps.particleTexture;
    ps.emitter = this.a.pivot; ps.minEmitBox = V3(-0.2, 0.3, -0.2); ps.maxEmitBox = V3(0.2, 1.6, 0.2);
    const c = B.Color4.FromHexString(col + 'ff'); ps.color1 = c; ps.color2 = new B.Color4(1, 1, 1, 0.8); ps.colorDead = new B.Color4(c.r, c.g, c.b, 0);
    ps.minSize = 0.12; ps.maxSize = 0.3; ps.minLifeTime = 0.2; ps.maxLifeTime = 0.45; ps.emitRate = 260; ps.blendMode = B.ParticleSystem.BLENDMODE_ADD;
    ps.direction1 = V3(-0.2, 0, -0.2); ps.direction2 = V3(0.2, 0.2, 0.2); ps.minEmitPower = 0; ps.maxEmitPower = 0.3; ps.targetStopDuration = 0.25; ps.disposeOnStop = true; ps.start();
  }
}

export class CameraRig {
  constructor(scene, canvas) {
    const cam = new B.UniversalCamera('cam', V3(0, 3, -6), scene); cam.inputs.clear(); cam.minZ = 0.08; cam.maxZ = 2500;
    cam.fov = (Store.settings.fov || 70) * Math.PI / 180;
    this.cam = cam; scene.activeCamera = cam;
    this.yaw = 0; this.pitch = 0.32; this.dist = 4.6; this.zoom = 4.6; this.curDist = 4.6; this.mode = 'normal'; this.idleLook = 0; this.shakeT = 0; this.shakeA = 0;
    this.target = V3(0, 1.5, 0); this.cut = false; this.override = null; this._pos = V3(0, 3, -6);
  }
  shake(a) { if (!Store.settings.shake || Store.settings.reduceMotion) return; this.shakeA = Math.max(this.shakeA, a); this.shakeT = 0.3; }
  cycleView() { this.mode = this.mode === 'normal' ? 'fp' : this.mode === 'fp' ? 'over' : 'normal'; return this.mode; }
  recenter(yaw) { this.yaw = yaw; this.pitch = 0.3; }
  // README 174: a cutscene camera never sits behind a camera blocker (porch roof, room walls) from its look point
  _clipOverride(o, world) { const cm = world && world.camMeshes; if (!o.clip || !cm || !cm.length || !o.look) return o.pos;   // only story cutscenes (story.js applyCam sets clip); the title orbit is free
    const dv = o.pos.subtract(o.look), len = dv.length(); if (len < 0.4) return o.pos; const dir = dv.scale(1 / len); const ray = new B.Ray(o.look, dir, len); let best = 1e9;
    for (let i = 0; i < cm.length; i++) { const m = cm[i]; if (!m.isEnabled() || m.isDisposed()) continue; const pi = ray.intersectsMesh(m, false); if (pi.hit && pi.distance < best) best = pi.distance; }
    return best < len ? o.look.add(dir.scale(Math.max(0.3, best - 0.25))) : o.pos; }
  update(dt, player, world, lockT) {
    const I = Input, S = Store.settings, cam = this.cam;
    cam.fov += ((S.fov || 70) * Math.PI / 180 * (player.speedN > 0.95 && player.onGround ? 1.06 : 1) - cam.fov) * Math.min(1, dt * 4);
    if (this.override) { const o = this.override; const op = this._clipOverride(o, world); cam.position.copyFrom(op); cam.setTarget(o.look); this._pos.copyFrom(op); if (this._uwShown) { this._uwShown = false; this.underCam = false; document.body.classList.remove('uwcam'); } return; }
    // look input
    const lx = I.look.x, ly = I.look.y; const looking = Math.abs(lx) + Math.abs(ly) > 0.0005;
    this.yaw += lx; this.pitch = clamp(this.pitch + ly, this.mode === 'fp' ? -1.2 : -0.45, this.mode === 'fp' ? 1.2 : 1.25);
    if (I.zoom) { this.zoom = clamp(this.zoom + I.zoom * 0.45, 2.2, 10); I.zoom = 0; }
    this.idleLook = looking ? 0 : this.idleLook + dt;
    if (I.pressed.recenter) this.recenter(player.yaw);
    // auto-recenter behind the player when moving (only after a real change of direction)
    const moving = Math.hypot(player.vel.x, player.vel.z) > 1.0;
    if (this.mode === 'normal' && !lockT && S.autoTurn !== 'off' && moving && !player.clickGoal && this.idleLook > 0.6 && I.move.y > -0.3) {
      const diff = Math.atan2(Math.sin(player.yaw - this.yaw), Math.cos(player.yaw - this.yaw));
      const str = S.autoTurn === 'strong' ? 2.4 : 1.1; const k = Math.abs(diff) > 0.35 ? str : str * 0.25;
      this.yaw = lerpAngle(this.yaw, player.yaw, Math.min(1, k * dt * Math.min(1, Math.abs(diff) * 1.2)));
      this.pitch += (0.3 - this.pitch) * Math.min(1, dt * 0.8);
    }
    if (lockT && this.mode === 'normal') { const d = lockT.pos.subtract(player.pos); const ty = Math.atan2(d.x, d.z); this.yaw = lerpAngle(this.yaw, ty, Math.min(1, dt * 5)); this.pitch += (0.38 - this.pitch) * Math.min(1, dt * 3); }
    const sp = Math.hypot(player.vel.x, player.vel.z);
    let want = this.zoom + (sp > 5.5 ? 0.9 : 0) - (sp < 0.2 ? 0.3 : 0); if (this.game && this.game.talking) want = Math.min(want, 3.6);
    if (this.game && this.game.bossFight) want = Math.max(want, 6.5);
    if (player.swimming) { want = Math.min(want, 3.2); if (player.underwater && !looking) this.pitch += (0.16 - this.pitch) * Math.min(1, dt * 1.5); }
    this.dist += (want - this.dist) * Math.min(1, dt * 2.5);
    const head = player.pos.add(V3(0, player.headH || 1.55, 0));
    let pos, look;
    if (this.mode === 'fp') {
      pos = player.pos.add(V3(Math.sin(this.yaw) * 0.12, 1.66, Math.cos(this.yaw) * 0.12));
      look = pos.add(V3(Math.sin(this.yaw) * Math.cos(this.pitch), -Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch)));
      player.a.setAlpha(0); this.curDist = 0;
    } else {
      const pitch = this.mode === 'over' ? 1.05 : this.pitch; const dist = this.mode === 'over' ? 15 : this.dist;
      const right = V3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)); const sh = this.mode === 'over' ? 0 : 0.42;
      this.target.copyFrom(head.add(right.scale(sh)));
      const back = V3(-Math.sin(this.yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(this.yaw) * Math.cos(pitch));
      // collision: ray from target to desired camera position
      let d = dist; const ray = new B.Ray(this.target, back, dist + 0.3);
      // only the world's camera blockers are tested (not every scene mesh, and not the 80k-triangle terrain: the
      // height clamp below handles the ground), which keeps this per-frame ray cheap
      let best = 1e9; const cm = world.camMeshes || [];
      for (let i = 0; i < cm.length; i++) { const m = cm[i]; if (!m.isEnabled() || m.isDisposed()) continue; const pi = ray.intersectsMesh(m, false); if (pi.hit && pi.distance < best) best = pi.distance; }   // README 174: fastCheck=false, a merged room wall reported its FAR face first (camera went through the Studio Vault wall)
      if (best < 1e9) d = Math.max(Math.min(0.5, best * 0.6), best - 0.3);   // a wall nearer than 0.8 m: stay in front of it, not 0.5 m behind it
      // ease out (slow) but snap in (fast) so the camera never clips walls
      this.curDist = d < this.curDist ? d : this.curDist + (d - this.curDist) * Math.min(1, dt * 3);
      pos = this.target.add(back.scale(this.curDist));
      if (world.cave && world.cave.under(player.pos.y)) pos = world.cave.camClamp(this.target, pos); // stay inside the Underground
      // swim camera (owner 2026-12-09: "when I first get in the water the camera defaults back toward the grass level"):
      // while he is in deep water the camera stays INSIDE the pool box and follows his submerged height, instead of being
      // held up by the grass height outside the pool. It also never sits in the water surface (no half-in/half-out frame).
      const inCave = !!(world.cave && world.cave.under(player.pos.y)); // down in the Underground the pool box above is not his water (2026-12-10)
      const sz = !inCave && (player.swimming || player.underwater || (player.pos.y < 0 && world.swimAt)) && world.swimAt ? world.swimAt(player.pos.x, player.pos.z) : null;
      if (sz && player.pos.y < sz.surface) {
        const m = 0.32; pos.x = clamp(pos.x, sz.x0 + m, sz.x1 - m); pos.z = clamp(pos.z, sz.z0 + m, sz.z1 - m);
        const headUnder = this.target.y < sz.surface - 0.15, gap = 0.32;
        if (headUnder) pos.y = clamp(pos.y, (sz.open ? world.groundAt(pos.x, pos.z, pos.y) : sz.floorAt ? sz.floorAt(pos.x, pos.z) : sz.floor) + 0.35, sz.surface - gap);   // diving: camera dives with him
        else if (pos.y < sz.surface + gap) pos.y = sz.surface + gap;              // floating: camera stays just above the surface
        // ease the vertical follow so entering / leaving the water never snaps; first frame starts from the last position
        if (!this._swimCam) { this._swimCam = true; this._swimY = this._pos.y; }
        this._swimY += (pos.y - this._swimY) * Math.min(1, dt * 7); pos.y = this._swimY;
        if (headUnder && this._swimY > sz.surface - gap) pos.y = this._swimY = sz.surface - gap;   // never hover in the surface band:
        if (!headUnder && this._swimY < sz.surface + gap) pos.y = this._swimY = sz.surface + gap; // hop across it in one frame
        this.underCam = pos.y < sz.surface;
        // when the walls push the camera in, fade his body like the wall rule does
        this.curDist = Math.min(this.curDist, B.Vector3.Distance(pos, this.target));
      } else {
        if (this._swimCam && !sz) { this._swimCam = false; }
        this.underCam = false;
        const gy = world.groundAt(pos.x, pos.z, pos.y) + 0.35; if (pos.y < gy) pos.y = gy;
      }
      if (this._uwShown !== this.underCam) { this._uwShown = this.underCam; document.body.classList.toggle('uwcam', !!this.underCam); }
      look = this.target.add(V3(0, -0.15, 0));
      if (lockT && this.mode === 'normal') look = B.Vector3.Lerp(look, lockT.pos.add(V3(0, 1.0, 0)), 0.25);
      player.a.setAlpha(this.curDist < 1.1 ? clamp((this.curDist - 0.5) / 0.6, 0.15, 1) : 1);
    }
    if (this.shakeT > 0) { this.shakeT -= dt; const a = this.shakeA * (this.shakeT / 0.3); pos = pos.add(V3((Math.random() - .5) * a, (Math.random() - .5) * a, (Math.random() - .5) * a)); if (this.shakeT <= 0) this.shakeA = 0; }
    cam.position.copyFrom(pos); cam.setTarget(look); this._pos.copyFrom(pos);
  }
  forward() { return V3(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
}
