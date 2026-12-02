// LIL SYNN: Broken Hearts — action-RPG follow camera (Tomb Raider / FF style).
// Collision against the level's AABB colliders (spherecast = ray vs boxes grown by the camera radius), fast-in / slow-out,
// critically damped springs (frame-rate independent), look-ahead, auto-recenter, interior tightening, boss framing,
// occluder fade. Cutscenes keep their own camera (main.js only calls update() in gameplay states).
import * as THREE from 'three';
const V3 = THREE.Vector3;
const PREF_KEY = 'lsbh_cam';
export const CAM_RADIUS = 0.28;           // > near-plane half diagonal (0.1 m near, fov ≤ 70): the near plane never enters a wall
export const PIVOT_Y = 1.55;              // orbit pivot (head / shoulders); the camera looks slightly above it
const AIM_Y = 1.8, MIN_DIST = 0.6, SENS = [0.6, 1, 1.5, 2.2];

export function camPrefs() { try { return Object.assign({ sens: 1, invertY: false }, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch (e) { return { sens: 1, invertY: false }; } }
export function saveCamPrefs(p) { try { localStorage.setItem(PREF_KEY, JSON.stringify({ sens: p.sens, invertY: !!p.invertY })); } catch (e) { /* private mode */ } }
export function nextSens(s) { const i = SENS.findIndex(x => Math.abs(x - s) < 1e-3); return SENS[(i + 1) % SENS.length]; }
export function sensLabel(s) { return s <= 0.6 ? 'SLOW' : s <= 1 ? 'NORMAL' : s <= 1.5 ? 'FAST' : 'VERY FAST'; }

// critically damped spring (Game Programming Gems 4, "SmoothDamp"): exact for any dt, no overshoot
function sd(cur, to, st, key, smooth, dt) {
  smooth = Math.max(1e-4, smooth); const o = 2 / smooth, x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const v = st[key] || 0, ch = cur - to, tmp = (v + o * ch) * dt; st[key] = (v - o * tmp) * e; return to + (ch + tmp) * e;
}
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// colliders the camera may stop against: solid level geometry only (rails are invisible edge guards, opened gates are gone)
const camSolid = (c) => !c.disabled && !c.rail && !c.noCam && !c.trigger;
// ray (o + d·t, |d| = 1) against a box grown by r. Returns the entry t in [0, maxT] or Infinity. 0 = origin inside.
export function rayBox(o, d, maxT, c, r) {
  let t0 = 0, t1 = maxT;
  for (const a of ['x', 'y', 'z']) {
    const mn = c.min[a] - r, mx = c.max[a] + r;
    if (Math.abs(d[a]) < 1e-9) { if (o[a] < mn || o[a] > mx) return Infinity; continue; }
    let ta = (mn - o[a]) / d[a], tb = (mx - o[a]) / d[a]; if (ta > tb) { const s = ta; ta = tb; tb = s; }
    if (ta > t0) t0 = ta; if (tb < t1) t1 = tb; if (t0 > t1) return Infinity;
  }
  return t0;
}
export const insideBox = (p, c, r = 0) => p.x > c.min.x - r && p.x < c.max.x + r && p.y > c.min.y - r && p.y < c.max.y + r && p.z > c.min.z - r && p.z < c.max.z + r;

// ramps (stairs): the steps' volume = under the slope plus one step (0.3 m) and the camera radius
function rampAt(r, p, m) { if (p.x < r.minX - m || p.x > r.maxX + m) return null; const k = (p.z - r.z0) / (r.z1 - r.z0); if (k < -m / Math.abs(r.z1 - r.z0) || k > 1 + m / Math.abs(r.z1 - r.z0)) return null; return r.y0 + (r.y1 - r.y0) * THREE.MathUtils.clamp(k, 0, 1); }
export function inRamp(ramps, p) { for (const r of ramps) { const sy = rampAt(r, p, CAM_RADIUS); if (sy !== null && p.y < sy + 0.3 + CAM_RADIUS && p.y > Math.min(r.y0, r.y1) - 0.05 - CAM_RADIUS) return true; } return false; }
function rampTop(ramps, p) { let y = -Infinity; for (const r of ramps) { const sy = rampAt(r, p, CAM_RADIUS); if (sy !== null && p.y > Math.min(r.y0, r.y1) - 0.05 - CAM_RADIUS) y = Math.max(y, sy + 0.3); } return Number.isFinite(y) ? y : p.y; }
// sphere cast: how far a sphere of radius r can travel from o along d before touching a solid collider
export function sphereCast(colliders, o, d, maxT, r) {
  let best = maxT; const ex = d.x * maxT, ey = d.y * maxT, ez = d.z * maxT;
  const bx0 = Math.min(o.x, o.x + ex) - r, bx1 = Math.max(o.x, o.x + ex) + r, by0 = Math.min(o.y, o.y + ey) - r, by1 = Math.max(o.y, o.y + ey) + r, bz0 = Math.min(o.z, o.z + ez) - r, bz1 = Math.max(o.z, o.z + ez) + r;
  for (const c of colliders) {
    if (!camSolid(c) || c.max.x < bx0 || c.min.x > bx1 || c.max.y < by0 || c.min.y > by1 || c.max.z < bz0 || c.min.z > bz1) continue;
    // the pivot hugging a box (closer than r): shrink the sphere for that box so it still blocks instead of being skipped
    let rr = r; if (insideBox(o, c, rr)) { rr = 0.02; if (insideBox(o, c, 0)) continue; }
    const t = rayBox(o, d, best, c, rr); if (t < best) best = t;
  }
  return best;
}

export function makeFollowCam({ camera, cam, P, getL, getBoss, getLock, getState, isLow }) {
  const st = {}; // spring velocities
  const S = { yaw: 0, pitch: 0.32, dist: 6.5, px: 0, py: 0, pz: 0, lax: 0, laz: 0, inK: 0, ready: false, lastState: '' };
  const prefs = camPrefs();
  const dbg = { hit: Infinity, dist: 0, interior: 0, boss: false, occ: 0 };
  const dir = new V3(), org = new V3(), aim = new V3(), head = new V3(), tmp = new V3(), UP = new V3(0, 1, 0);
  cam.manualT = -99; // seconds (performance clock) of the last manual orbit / zoom

  function snap() {
    S.yaw = cam.yaw; S.pitch = cam.pitch; S.dist = cam.dist; S.px = P.pos.x; S.py = P.pos.y; S.pz = P.pos.z; S.lax = S.laz = 0; S.inK = 0;
    for (const k in st) st[k] = 0; S.ready = true;
  }
  // manual orbit from pointer / stick, with the sensitivity + invert-Y settings
  function orbit(dx, dy) { cam.yaw -= dx * prefs.sens; cam.pitch = THREE.MathUtils.clamp(cam.pitch + dy * prefs.sens * (prefs.invertY ? -1 : 1), -0.2, 1.2); cam.manualT = performance.now() / 1000; }
  function zoom(dd) { cam.dist = THREE.MathUtils.clamp(cam.dist + dd, 2.5, 11); cam.manualT = performance.now() / 1000; }

  // ---- occluder fade: meshes between camera and player that collision could not avoid go see-through ----
  const faded = new Map(); const rc = new THREE.Raycaster(); rc.camera = camera; let occT = 0, occHits = new Set(); // rc.camera: sprites need it to raycast
  function fadeable(o) {
    if (!o.isMesh || o.isInstancedMesh || o.userData.noFade || !shown(o)) return false;
    const m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || (m.transparent && !faded.has(o)) || m.blending === THREE.AdditiveBlending) return false;
    if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    const s = o.matrixWorld.getMaxScaleOnAxis() * o.geometry.boundingSphere.radius; return s < 9; // never fade ground / merged floors
  }
  // fade candidates, gathered once per level: plain meshes with sane geometry (skips NaN / empty buffers)
  let candL = null, cand = [];
  function candidates(L) {
    if (candL === L) return cand; candL = L; cand = [];
    L.root.traverse(o => { if (!o.isMesh || o.isInstancedMesh || !o.geometry || !o.geometry.attributes.position) return; const a = o.geometry.attributes.position.array;
      if (!a.length) return; for (let i = 0; i < a.length; i++) if (a[i] !== a[i]) return; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); if (o.geometry.boundingSphere.radius !== o.geometry.boundingSphere.radius) return; cand.push(o); });
    return cand;
  }
  const shown = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  function updateOcclusion(dt, L) {
    occT -= dt;
    if (occT <= 0 && L && L.root) {
      occT = isLow() ? 0.2 : 0.1; occHits = new Set();
      for (const hy of [0.9, PIVOT_Y]) {
        head.set(P.pos.x, P.pos.y + hy, P.pos.z); tmp.copy(head).sub(camera.position); const len = tmp.length(); if (len < 0.5) continue;
        rc.set(camera.position, tmp.normalize()); rc.near = 0.05; rc.far = len - 0.45;
        for (const h of rc.intersectObjects(candidates(L), false)) if (fadeable(h.object)) occHits.add(h.object);
      }
      dbg.occ = occHits.size;
    }
    for (const o of occHits) if (!faded.has(o)) {
      const orig = o.material; const cl = Array.isArray(orig) ? orig.map(m => m.clone()) : orig.clone();
      for (const m of [].concat(cl)) { m.transparent = true; m.depthWrite = false; m.userData.baseOpacity = m.opacity; }
      o.material = cl; faded.set(o, { orig, cl, a: 1 });
    }
    for (const [o, f] of faded) {
      const want = occHits.has(o) && o.parent ? 0.22 : 1; f.a += (want - f.a) * (1 - Math.exp(-10 * dt));
      for (const m of [].concat(f.cl)) m.opacity = m.userData.baseOpacity * f.a;
      if (want === 1 && f.a > 0.97) { o.material = f.orig; for (const m of [].concat(f.cl)) m.dispose(); faded.delete(o); }
    }
  }
  function clearFades() { for (const [o, f] of faded) { o.material = f.orig; for (const m of [].concat(f.cl)) m.dispose(); } faded.clear(); occHits = new Set(); }

  function update(dt, shake) {
    const L = getL(); if (!L) return; dt = Math.min(dt, 0.1);
    const state = getState(); if (!S.ready || state !== S.lastState && S.lastState !== 'paused' && state === 'play') snap(); S.lastState = state;
    if (S.L !== L) { clearFades(); S.L = L; snap(); }
    // a teleport (respawn, checkpoint, level start): snap instead of swinging across the map
    if (Math.hypot(P.pos.x - S.px, P.pos.z - S.pz) > 8 || Math.abs(P.pos.y - S.py) > 6) snap();
    const now = performance.now() / 1000, idle = now - cam.manualT, play = state === 'play';
    const B = getBoss(), bossOn = !!(B && B.active && !B.dead && play), lock = play && getLock();
    const sp = Math.hypot(P.vel.x, P.vel.z);

    // auto-recenter behind the movement after a short idle (weighted by how "forward" the move is; never while backing up)
    if (play && !bossOn && !lock && sp > 1.5 && idle > 1.1) {
      const behind = Math.atan2(-P.vel.x, -P.vel.z), fwdDot = (-Math.sin(cam.yaw) * P.vel.x - Math.cos(cam.yaw) * P.vel.z) / sp;
      const w = THREE.MathUtils.smoothstep(fwdDot, -0.2, 0.7); cam.yaw += wrap(behind - cam.yaw) * (1 - Math.exp(-1.8 * w * dt));
    }
    // lock-on: swing behind the player facing the target (mob or boss) unless the player is orbiting by hand
    let tx = null, tz = null, ty = 0;
    if (bossOn) { tx = B.pos.x; tz = B.pos.z; ty = B.pos.y; } else if (lock && lock.g && !lock.dead) { tx = lock.g.position.x; tz = lock.g.position.z; ty = lock.g.position.y; }
    if (tx !== null && idle > 1.5) { const want = Math.atan2(P.pos.x - tx, P.pos.z - tz); cam.yaw += wrap(want - cam.yaw) * (1 - Math.exp(-(bossOn ? 3 : 2) * dt)); }
    cam.yaw = wrap(cam.yaw);

    // springs: pivot (xz fast, y slower so jumps / steps don't bob), yaw / pitch (light smoothing of input), look-ahead
    S.px = sd(S.px, P.pos.x, st, 'px', 0.07, dt); S.pz = sd(S.pz, P.pos.z, st, 'pz', 0.07, dt); S.py = sd(S.py, P.pos.y, st, 'py', 0.14, dt);
    S.yaw = wrap(cam.yaw - sd(wrap(cam.yaw - S.yaw), 0, st, 'yaw', 0.06, dt)); // shortest-way angle spring
    const k = play && !lock && !bossOn && sp > 0.5;
    S.lax = sd(S.lax, k ? P.vel.x * 0.18 : 0, st, 'lax', 0.35, dt); S.laz = sd(S.laz, k ? P.vel.z * 0.18 : 0, st, 'laz', 0.35, dt);
    const la = Math.hypot(S.lax, S.laz); if (la > 1.1) { S.lax *= 1.1 / la; S.laz *= 1.1 / la; }

    // ray origin: the smoothed pivot, unless it lags into a box (corners) — then the real head
    org.set(S.px, S.py + PIVOT_Y, S.pz); if (L.colliders.some(c => camSolid(c) && insideBox(org, c, 0.02))) org.set(P.pos.x, P.pos.y + PIVOT_Y, P.pos.z);

    // interiors / narrow corridors: ceiling ray + side rays → tighter distance and a steadier, higher pitch under the ceiling
    const ceil = sphereCast(L.colliders, org, UP, 5, 0.05);
    const right = tmp.set(Math.cos(S.yaw), 0, -Math.sin(S.yaw)); const sideL = sphereCast(L.colliders, org, right.clone().negate(), 3.5, 0.05), sideR = sphereCast(L.colliders, org, right, 3.5, 0.05);
    const interior = ceil < 4.5 ? 1 : (sideL < 3.2 && sideR < 3.2 ? 0.6 : 0);
    S.inK = sd(S.inK, interior, st, 'inK', 0.35, dt);
    let wantDist = cam.dist, pitch = cam.pitch, ax = 0, az = 0, ay = 0;
    wantDist = THREE.MathUtils.lerp(wantDist, Math.min(wantDist, 3.6), S.inK);
    pitch = THREE.MathUtils.lerp(pitch, Math.max(pitch, 0.38), S.inK * 0.8);
    if (bossOn) { // frame both: pull back with the gap, aim between them (closer to the player), look down a little more
      const sep = Math.hypot(tx - P.pos.x, tz - P.pos.z); wantDist = THREE.MathUtils.clamp(5 + sep * 0.45, Math.max(cam.dist, 6.5), 13);
      pitch = Math.max(pitch, 0.34); const f = Math.min(0.4, 6 / Math.max(sep, 0.1)) ; ax = (tx - P.pos.x) * f * 0.8; az = (tz - P.pos.z) * f * 0.8; ay = Math.max(0, (ty + 2 - P.pos.y) * 0.3);
    } else if (lock && tx !== null) { ax = (tx - P.pos.x) * 0.25; az = (tz - P.pos.z) * 0.25; }
    S.ax = sd(S.ax || 0, ax, st, 'ax', 0.3, dt); S.az = sd(S.az || 0, az, st, 'az', 0.3, dt); S.ay = sd(S.ay || 0, ay, st, 'ay', 0.3, dt);
    // keep the camera under a low ceiling by flattening pitch instead of shoving it into the player's face
    if (ceil < 5) { const room = ceil - CAM_RADIUS - 0.08; if (room > 0.2 && wantDist * Math.sin(pitch) > room) pitch = Math.asin(Math.min(1, room / wantDist)); }
    S.pitch = sd(S.pitch, pitch, st, 'pitch', 0.08, dt);

    dir.set(Math.sin(S.yaw) * Math.cos(S.pitch), Math.sin(S.pitch), Math.cos(S.yaw) * Math.cos(S.pitch)).normalize();
    // solid ground counts as a floor plane (camera stays 0.3 m above it)
    let hit = sphereCast(L.colliders, org, dir, wantDist + 0.5, CAM_RADIUS);
    if (L.theme.ground !== 'void' && dir.y < -1e-3) hit = Math.min(hit, (org.y - 0.3) / -dir.y);
    const safe = Math.max(0.05, hit - 0.05);
    // fast in (instant clamp), slow out (spring)
    S.dist = sd(S.dist, wantDist, st, 'dist', S.dist < wantDist ? 0.45 : 0.12, dt);
    if (S.dist > safe) { S.dist = safe; st.dist = 0; }
    const d = Math.max(Math.min(S.dist, safe), Math.min(MIN_DIST, safe));
    camera.position.copy(org).addScaledVector(dir, d);
    // stairs / ramps are visual-only boxes (no colliders): never park the camera inside a flight of steps (a near wall of carpet = solid red screen)
    if (L.ramps && L.ramps.length && !globalThis.__noRampFix && inRamp(L.ramps, camera.position)) { // __noRampFix: test-only switch (before/after screenshots)
      let t = d; while (t > 0.15 && inRamp(L.ramps, camera.position.copy(org).addScaledVector(dir, t))) t -= 0.1;
      if (t < 1.6 || inRamp(L.ramps, camera.position)) { // pulling in would put us in his back: rise above the steps instead (if that spot is free)
        tmp.copy(org).addScaledVector(dir, d); tmp.y = rampTop(L.ramps, tmp) + CAM_RADIUS + 0.05;
        if (!L.colliders.some(c => camSolid(c) && insideBox(tmp, c, CAM_RADIUS))) { camera.position.copy(tmp); t = d; }
      }
      if (inRamp(L.ramps, camera.position)) camera.position.y = rampTop(L.ramps, camera.position) + CAM_RADIUS + 0.05; // last resort: on top of the steps
      S.dist = Math.min(S.dist, Math.max(t, 0.15)); st.dist = 0; dbg.rampFix = (dbg.rampFix || 0) + 1;
    }
    if (!Number.isFinite(camera.position.x + camera.position.y + camera.position.z)) { snap(); camera.position.copy(org).addScaledVector(dir.set(0, 0.3, 1).normalize(), 0.3); } // never hand NaN to the scene
    aim.set(S.px + S.lax + S.ax, S.py + AIM_Y + S.ay, S.pz + S.laz + S.az);
    if (shake > 0) { const s = shake * 0.35; aim.x += (Math.random() - 0.5) * s; aim.y += (Math.random() - 0.5) * s; aim.z += (Math.random() - 0.5) * s; } // shake the aim, not the position (never into a wall)
    camera.lookAt(aim); cam.target.copy(aim);
    dbg.hit = hit; dbg.dist = d; dbg.interior = S.inK; dbg.boss = bossOn;
    try { updateOcclusion(dt, L); } catch (e) { occHits = new Set(); } // cosmetic: never let it break a frame
  }
  return { update, snap, orbit, zoom, prefs, dbg, clearFades, savePrefs: () => saveCamPrefs(prefs) };
}
