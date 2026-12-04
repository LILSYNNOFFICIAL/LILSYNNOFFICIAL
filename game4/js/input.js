// ROAD TO HER — one shared input layer for keyboard+mouse, Xbox, PlayStation and touch.
// Every device writes into the same action state; gameplay only ever reads `Input`.
import { Store } from './save.js';

export const ACTIONS = [
  'moveF', 'moveB', 'moveL', 'moveR', 'sprint', 'walk', 'jump', 'dodge', 'crouch', 'attack', 'lock', 'interact',
  'skillA', 'skillB', 'mic', 'headbutt', 'potion', 'weapon', 'view', 'recenter', 'inventory', 'journal', 'map', 'store',
  'nextSong', 'pause', 'autorun', 'skill1', 'skill2', 'skill3', 'skill4', 'skill5', 'skill6', 'skill7', 'skill8',
];
export const ACTION_LABEL = {
  moveF: 'Move forward', moveB: 'Move back', moveL: 'Move left', moveR: 'Move right', sprint: 'Sprint', walk: 'Walk (toggle)',
  jump: 'Jump / double jump', dodge: 'Dodge / dash', crouch: 'Crouch', attack: 'Attack (tap combo, hold charged)', lock: 'Lock-on',
  interact: 'Interact / talk', skillA: 'Quick skill A (slot 2)', skillB: 'Quick skill B (slot 4)', mic: 'Raise the microphone',
  headbutt: 'Headbutt', potion: 'Heart Potion', weapon: 'Switch weapon', view: 'View mode', recenter: 'Recenter camera',
  inventory: 'Cards & Gear', journal: 'Journal', map: 'World map', store: 'Store', nextSong: 'Next song', pause: 'Pause', autorun: 'Auto-run',
  skill1: 'Hotbar 1', skill2: 'Hotbar 2', skill3: 'Hotbar 3', skill4: 'Hotbar 4', skill5: 'Hotbar 5', skill6: 'Hotbar 6', skill7: 'Hotbar 7', skill8: 'Hotbar 8',
};
export const DEFAULT_KEYS = {
  moveF: ['KeyW', 'ArrowUp'], moveB: ['KeyS', 'ArrowDown'], moveL: ['KeyA', 'ArrowLeft'], moveR: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'], walk: ['AltLeft'], jump: ['Space'], dodge: ['ControlLeft', 'Mouse3', 'KeyX'], crouch: ['KeyC'],
  attack: ['Mouse0', 'KeyJ'], lock: ['Mouse2', 'Tab'], interact: ['KeyE'], skillA: ['KeyQ'], skillB: ['KeyF'], mic: ['KeyR'],
  headbutt: ['KeyB'], potion: ['KeyH'], weapon: ['KeyT'], view: ['KeyV'], recenter: ['KeyZ'], inventory: ['KeyI'], journal: ['KeyL'],
  map: ['KeyM'], store: ['KeyO'], nextSong: ['KeyN'], pause: ['Escape', 'KeyP'], autorun: ['KeyU'],
  skill1: ['Digit1'], skill2: ['Digit2'], skill3: ['Digit3'], skill4: ['Digit4'], skill5: ['Digit5'], skill6: ['Digit6'], skill7: ['Digit7'], skill8: ['Digit8'],
};
// Standard Gamepad mapping indices. Face: 0 A/✕, 1 B/◯, 2 X/□, 3 Y/△. 4 LB/L1, 5 RB/R1, 6 LT/L2, 7 RT/R2, 8 View/Share,
// 9 Menu/Options, 10 L3, 11 R3, 12-15 D-pad up/down/left/right, 16 Home, 17 Touchpad.
export const DEFAULT_PAD = {
  jump: 0, dodge: 1, attack: 2, interact: 3, wheel: 4, mic: 5, sprint: 10, lock: 11,
  weapon: 12, journal: 13, potion: 14, headbutt: 15, inventory: 8, pause: 9,
};
export const PAD_LABEL = { wheel: 'Skill wheel (hold)', ...ACTION_LABEL };

const XB = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', 'D↑', 'D↓', 'D←', 'D→', 'Xbox', ''];
const PS = ['✕', '◯', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', 'D↑', 'D↓', 'D←', 'D→', 'PS', 'Pad'];
const XB_CLS = ['xa', 'xb', 'xx', 'xy'], PS_CLS = ['pc', 'pci', 'psq', 'pt'];

function keyName(code) {
  if (!code) return '—';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return ({ Mouse0: 'LMB', Mouse1: 'MMB', Mouse2: 'RMB', Mouse3: 'M4', Mouse4: 'M5', Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'R-Shift',
    ControlLeft: 'Ctrl', ControlRight: 'R-Ctrl', AltLeft: 'Alt', Escape: 'Esc', Tab: 'Tab', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←',
    ArrowRight: '→', Enter: 'Enter', Backquote: '`' })[code] || code;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export const Input = {
  device: 'kbm', padType: 'xbox', canvas: null,
  keys: Object.assign({}, DEFAULT_KEYS), pad: Object.assign({}, DEFAULT_PAD),
  down: new Set(),          // raw codes down (keyboard + mouse)
  held: {},                 // action -> bool this frame
  pressed: {},              // action -> true on the frame it went down
  released: {},
  move: { x: 0, y: 0, mag: 0 }, look: { x: 0, y: 0 }, zoom: 0,
  sprintToggle: false, autorun: false, walkToggle: false,
  attackHeldT: 0, charging: 0, chargeReleased: 0,
  pointerLocked: false, listeners: {}, enabled: true, uiOpen: false,
  _mouse: { dx: 0, dy: 0, sx: 0, sy: 0 }, _flick: { acc: 0, t: 0 },
  _padPrev: [], _padIdx: -1, _r3T: 0, _wheel: { open: false, sel: -1 },
  _touch: { joyId: null, jx: 0, jy: 0, ox: 0, oy: 0, lookIds: new Map(), vel: { x: 0, y: 0 }, pinch: null, buttons: new Map() },
  _virt: {},               // touch button held states
  _rebind: null,

  on(ev, fn) { (this.listeners[ev] = this.listeners[ev] || []).push(fn); },
  emit(ev, a) { (this.listeners[ev] || []).forEach(f => f(a)); },

  init(canvas) {
    this.canvas = canvas;
    const b = Store.loadBinds();
    if (b) { if (b.keys) Object.assign(this.keys, b.keys); if (b.pad) Object.assign(this.pad, b.pad); }
    window.addEventListener('keydown', e => this._key(e, true), { passive: false });
    window.addEventListener('keyup', e => this._key(e, false));
    window.addEventListener('blur', () => { this.down.clear(); this._virt = {}; });
    canvas.addEventListener('mousedown', e => this._mouseBtn(e, true));
    window.addEventListener('mouseup', e => this._mouseBtn(e, false));
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('mousemove', e => {
      if (this.device === 'touch' && e.movementX === 0 && e.movementY === 0) return;
      if (this.pointerLocked || this.down.has('Mouse0') || this.down.has('Mouse2')) {
        this._mouse.dx += e.movementX; this._mouse.dy += e.movementY;
      }
      if (Math.abs(e.movementX) + Math.abs(e.movementY) > 2 && this.device !== 'kbm' && !this._fromTouch) this.setDevice('kbm');
    });
    canvas.addEventListener('wheel', e => { this.zoom += Math.sign(e.deltaY); e.preventDefault(); }, { passive: false });
    document.addEventListener('pointerlockchange', () => { this.pointerLocked = document.pointerLockElement === canvas; });
    window.addEventListener('gamepadconnected', e => { this.emit('toast', `${this._isPS(e.gamepad) ? 'PlayStation' : 'Xbox'} controller connected`); this.setDevice(this._isPS(e.gamepad) ? 'ps' : 'xbox'); });
    window.addEventListener('gamepaddisconnected', () => { this.emit('toast', 'Controller disconnected'); if (this.device !== 'touch') this.setDevice('kbm'); this.emit('padLost'); });
    window.addEventListener('touchstart', () => { this._fromTouch = true; this.setDevice('touch'); }, { passive: true, capture: true });
    this._initTouch();
  },

  saveBinds() { Store.saveBinds({ keys: this.keys, pad: this.pad }); },
  resetBinds() { this.keys = Object.assign({}, DEFAULT_KEYS); this.pad = Object.assign({}, DEFAULT_PAD); this.saveBinds(); },
  startRebind(kind, action, cb) { this._rebind = { kind, action, cb }; },

  setDevice(d) {
    if (d === this.device) return;
    this.device = d;
    document.body.classList.remove('dev-kbm', 'dev-xbox', 'dev-ps', 'dev-touch');
    document.body.classList.add('dev-' + d);
    this.emit('device', d);
  },
  _isPS(gp) { const id = gp.id || ''; if (/xbox|045e|xinput/i.test(id)) return false; return /054c|dualsense|dualshock|playstation|ps4|ps5|^wireless controller/i.test(id); },

  requestLock() { if (this.device === 'kbm' && !this.uiOpen && this.canvas.requestPointerLock) { try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } },
  releaseLock() { if (document.pointerLockElement) document.exitPointerLock(); },

  _key(e, isDown) {
    if (this._rebind && isDown) {
      e.preventDefault();
      if (this._rebind.kind === 'key') { const r = this._rebind; this._rebind = null; if (e.code !== 'Escape') { this.keys[r.action] = [e.code]; this.saveBinds(); } r.cb && r.cb(); }
      return;
    }
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT')) return;
    if (isDown) { this._fromTouch = false; this.setDevice('kbm'); }
    if (['Tab', 'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'AltLeft', 'ControlLeft'].includes(e.code) && !this.uiOpen) e.preventDefault();
    if (isDown) { if (!e.repeat) this.down.add(e.code); } else this.down.delete(e.code);
    if (isDown && !e.repeat) this.emit('rawkey', e);
  },
  _mouseBtn(e, isDown) {
    const code = 'Mouse' + e.button;
    if (this._rebind && isDown && this._rebind.kind === 'key') { const r = this._rebind; this._rebind = null; this.keys[r.action] = [code]; this.saveBinds(); r.cb && r.cb(); return; }
    if (isDown) { this._fromTouch = false; this.setDevice('kbm'); if (!this.pointerLocked && !this.uiOpen && e.button === 0) this.requestLock(); }
    if (isDown) this.down.add(code); else this.down.delete(code);
  },

  _kbHeld(action) { const k = this.keys[action]; return !!(k && k.some(c => this.down.has(c))); },

  // --- per-frame update; call once per frame before gameplay ---
  update(dt) {
    const S = Store.settings;
    const prevHeld = this.held; this.held = {}; this.pressed = {}; this.released = {};
    let mx = 0, my = 0, lx = 0, ly = 0;
    if (this._rebind && this._rebind.kind === 'pad') this._pollRebind();

    // keyboard / mouse
    if (this._kbHeld('moveF')) my += 1; if (this._kbHeld('moveB')) my -= 1;
    if (this._kbHeld('moveR')) mx += 1; if (this._kbHeld('moveL')) mx -= 1;
    for (const a of ACTIONS) if (!a.startsWith('move') && this._kbHeld(a)) this.held[a] = true;
    // smoothed mouse look
    const m = this._mouse, sm = 0.5;
    m.sx = m.sx * (1 - sm) + m.dx * sm; m.sy = m.sy * (1 - sm) + m.dy * sm;
    const mouseSens = 0.0026 * S.sensMouse;
    lx += m.sx * mouseSens; ly += m.sy * mouseSens;
    // mouse flick to switch lock target
    this._flick.t += dt; this._flick.acc += m.dx;
    if (this._flick.t > 0.15) { this._flick.t = 0; this._flick.acc = 0; }
    if (Math.abs(this._flick.acc) > 140 && this.lockActive) { this.pressed[this._flick.acc > 0 ? 'lockNext' : 'lockPrev'] = true; this._flick.acc = 0; this._flickSwitched = 0.25; }
    m.dx = 0; m.dy = 0;
    if (this.down.has('Mouse0') && !this.pointerLocked && this.device === 'kbm') { /* drag look handled above */ }

    // gamepad
    const pr = this._pollPad(dt, S);
    if (pr) { mx += pr.mx; my += pr.my; lx += pr.lx; ly += pr.ly; Object.assign(this.held, pr.held); Object.assign(this.pressed, pr.pressed); }

    // touch
    const t = this._touch;
    if (t.joyId !== null) { mx += t.jx; my += t.jy; }
    const ts = 0.0055 * S.sensTouch;
    lx += t.vel.x * ts; ly += t.vel.y * ts;
    if (!t.lookIds.size) { t.vel.x *= S.touchInertia; t.vel.y *= S.touchInertia; if (Math.abs(t.vel.x) < .05) t.vel.x = 0; if (Math.abs(t.vel.y) < .05) t.vel.y = 0; }
    else { t.vel.x = 0; t.vel.y = 0; }
    lx += t.lookAcc ? t.lookAcc.x * ts : 0; ly += t.lookAcc ? t.lookAcc.y * ts : 0; t.lookAcc = { x: 0, y: 0 };
    for (const k in this._virt) if (this._virt[k]) this.held[k] = true;

    // invert
    if (S.invertX) lx = -lx; if (S.invertY) ly = -ly;

    // movement magnitude
    let mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
    if (this.autorun) { if (mag < 0.1) { my = 1; mag = 1; } }
    this.move.x = mx; this.move.y = my; this.move.mag = mag;
    this.look.x = lx; this.look.y = ly;

    // edges
    for (const a in this.held) if (!prevHeld[a]) this.pressed[a] = true;
    for (const a in prevHeld) if (!this.held[a]) this.released[a] = true;
    // toggles
    if (this.pressed.autorun) { this.autorun = !this.autorun; this.emit('toast', this.autorun ? 'Auto-run on' : 'Auto-run off'); }
    if (this.pressed.walk) this.walkToggle = !this.walkToggle;
    if (S.sprintMode === 'toggle' && this.device === 'kbm' && this.pressed.sprint) this.sprintToggle = !this.sprintToggle;
    if (mag < 0.1 && this.device !== 'kbm') this.sprintToggle = false;
    if (this.autorun && (this.pressed.moveB || (this.device === 'kbm' && this._kbHeld('moveB')))) this.autorun = false;

    // attack: tap fires immediately, hold charges, release after charge = charged attack
    this.chargeReleased = 0;
    if (this.held.attack) {
      this.attackHeldT += dt;
      this.charging = this.attackHeldT > 0.3 ? clamp((this.attackHeldT - 0.3) / 0.7, 0, 1) : 0;
    } else if (this.attackHeldT > 0) {
      if (this.charging >= 0.45) this.chargeReleased = this.charging;
      this.attackHeldT = 0; this.charging = 0;
    }
    if (this._flickSwitched > 0) this._flickSwitched -= dt;
    if (!this.enabled) { this.move.x = this.move.y = this.move.mag = 0; }
  },

  isSprinting() {
    if (this.device === 'touch') return this._touch.sprint;
    if (this.device === 'kbm') return Store.settings.sprintMode === 'toggle' ? this.sprintToggle : !!this.held.sprint;
    return this.sprintToggle;
  },
  isWalking() { return this.device === 'kbm' ? this.walkToggle : this.move.mag < 0.55; },

  // --- gamepad ---
  _activePad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let best = null;
    for (const p of pads) { if (!p || !p.connected) continue; if (!best || p.timestamp > best.timestamp) best = p; }
    return best;
  },
  _stick(x, y, S) {
    const mag = Math.hypot(x, y); const dz = S.padDeadzone;
    if (mag < dz) return { x: 0, y: 0, mag: 0 };
    const n = Math.min(1, (mag - dz) / (1 - dz)); const c = Math.pow(n, S.padCurve);
    return { x: x / mag * c, y: y / mag * c, mag: c, raw: n };
  },
  _pollPad(dt, S) {
    const gp = this._activePad(); if (!gp) return null;
    this.gp = gp; this.padType = this._isPS(gp) ? 'ps' : 'xbox';
    const btn = i => !!(gp.buttons[i] && (gp.buttons[i].pressed || gp.buttons[i].value > 0.5));
    const prev = this._padPrev; const now = gp.buttons.map((b, i) => btn(i)); this._padPrev = now;
    const edge = i => now[i] && !prev[i];
    const ls = this._stick(gp.axes[0] || 0, gp.axes[1] || 0, S), rs = this._stick(gp.axes[2] || 0, gp.axes[3] || 0, S);
    const active = ls.mag > 0 || rs.mag > 0 || now.some(Boolean);
    if (active && (this.device === 'kbm' || this.device === 'touch' || this.device !== this.padType)) { if (now.some(Boolean) || ls.mag > .3 || rs.mag > .3) this.setDevice(this.padType); }
    const out = { mx: ls.x, my: -ls.y, lx: 0, ly: 0, held: {}, pressed: {} };
    const sens = 2.6 * S.sensPad * dt;
    const P = this.pad;
    const rt = btn(7), lt = btn(6);
    // trigger + face = hotbar
    if (rt || lt) {
      const map = [[2, 0], [3, 1], [1, 2], [0, 3]]; // X,Y,B,A -> slot offsets
      for (const [b, o] of map) if (edge(b)) out.pressed['skill' + ((rt ? 1 : 5) + o)] = true;
    } else {
      for (const a in P) { if (a === 'wheel' || a === 'lock' || a === 'sprint') continue; if (now[P[a]]) out.held[a] = true; }
    }
    // L3 sprint toggle
    if (edge(P.sprint)) this.sprintToggle = !this.sprintToggle;
    // R3: tap = lock-on (or recenter), hold = cycle view
    if (now[P.lock]) { this._r3T += dt; if (this._r3T > 0.5 && !this._r3Held) { this._r3Held = true; out.pressed.view = true; } }
    else { if (this._r3T > 0 && !this._r3Held) out.pressed.lock = true; this._r3T = 0; this._r3Held = false; }
    // skill wheel (hold LB/L1): right stick selects, release casts
    const w = this._wheel;
    if (now[P.wheel]) {
      if (!w.open) { w.open = true; w.sel = -1; this.emit('wheel', { open: true }); }
      if (rs.mag > 0.5) { const ang = Math.atan2(rs.x, -rs.y); w.sel = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8; this.emit('wheel', { open: true, sel: w.sel }); }
    } else if (w.open) {
      w.open = false; this.emit('wheel', { open: false });
      if (w.sel >= 0) out.pressed['skill' + (w.sel + 1)] = true;
    } else {
      out.lx = rs.x * sens; out.ly = rs.y * sens;
      // right-stick flick while locked = switch target
      if (this.lockActive) {
        if (Math.abs(rs.x) > 0.8 && !this._flickLatch) { out.pressed[rs.x > 0 ? 'lockNext' : 'lockPrev'] = true; this._flickLatch = true; }
        if (Math.abs(rs.x) < 0.3) this._flickLatch = false;
        out.lx *= 0.15;
      }
    }
    if (edge(17)) out.pressed.inventory = true;
    // menu navigation edges (used by UI)
    this.padNav = { up: edge(12) || (ls.y < -0.6 && !(this._navLatch)), down: edge(13) || (ls.y > 0.6 && !this._navLatch), left: edge(14), right: edge(15), ok: edge(0), back: edge(1), start: edge(9) };
    if (Math.abs(ls.y) > 0.6) this._navLatch = true; else this._navLatch = false;
    if (w.open) { out.lx = 0; out.ly = 0; }
    return out;
  },
  _pollRebind() {
    const gp = this._activePad(); if (!gp) return;
    gp.buttons.forEach((b, i) => {
      if (this._rebind && b.pressed && !(this._padPrev[i])) { const r = this._rebind; this._rebind = null; if (i !== 9) { this.pad[r.action] = i; this.saveBinds(); } r.cb && r.cb(); }
    });
  },
  rumble(strong = 0.6, weak = 0.4, ms = 120) {
    const S = Store.settings; if (!S.vibration) return;
    if (this.device === 'touch' && navigator.vibrate) { try { navigator.vibrate(Math.min(60, ms * 0.4)); } catch (e) {} return; }
    const gp = this.gp; const va = gp && gp.vibrationActuator;
    if (va && va.playEffect) { try { va.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); } catch (e) {} }
  },

  // --- touch ---
  _initTouch() {
    const L = document.getElementById('tzLeft'), R = document.getElementById('tzRight');
    const joy = document.getElementById('joy'), knob = document.getElementById('joyKnob');
    const t = this._touch; const RAD = 60;
    const startJoy = (e) => {
      if (document.body.classList.contains('editing')) return;
      for (const tc of e.changedTouches) {
        if (t.joyId !== null) break;
        t.joyId = tc.identifier; t.ox = tc.clientX; t.oy = tc.clientY; t.jx = t.jy = 0; t.sprint = false;
        joy.style.left = t.ox + 'px'; joy.style.top = t.oy + 'px'; joy.classList.remove('hidden'); knob.style.transform = '';
      }
      e.preventDefault();
    };
    const moveJoy = (e) => {
      for (const tc of e.changedTouches) if (tc.identifier === t.joyId) {
        let dx = tc.clientX - t.ox, dy = tc.clientY - t.oy; const d = Math.hypot(dx, dy);
        const k = Math.min(1, d / RAD);
        if (d > RAD * 1.6) { t.ox += dx / d * (d - RAD * 1.6); t.oy += dy / d * (d - RAD * 1.6); joy.style.left = t.ox + 'px'; joy.style.top = t.oy + 'px'; dx = tc.clientX - t.ox; dy = tc.clientY - t.oy; }
        const dd = Math.max(1, Math.hypot(dx, dy));
        const dz = 0.12, n = k < dz ? 0 : (k - dz) / (1 - dz);
        t.jx = dx / dd * n; t.jy = -dy / dd * n;
        t.sprint = d > RAD * 1.15; joy.classList.toggle('sprint', t.sprint);
        knob.style.transform = `translate(${dx / dd * Math.min(d, RAD)}px,${dy / dd * Math.min(d, RAD)}px)`;
      }
      e.preventDefault();
    };
    const endJoy = (e) => { for (const tc of e.changedTouches) if (tc.identifier === t.joyId) { t.joyId = null; t.jx = t.jy = 0; t.sprint = false; joy.classList.add('hidden'); } };
    L.addEventListener('touchstart', startJoy, { passive: false }); L.addEventListener('touchmove', moveJoy, { passive: false });
    L.addEventListener('touchend', endJoy); L.addEventListener('touchcancel', endJoy);
    // right: swipe-look with inertia, pinch zoom, tap = target pick
    R.addEventListener('touchstart', e => {
      if (document.body.classList.contains('editing')) return;
      for (const tc of e.changedTouches) t.lookIds.set(tc.identifier, { x: tc.clientX, y: tc.clientY, sx: tc.clientX, sy: tc.clientY, t0: performance.now() });
      if (t.lookIds.size === 2) { const [a, b] = [...t.lookIds.values()]; t.pinch = Math.hypot(a.x - b.x, a.y - b.y); }
      e.preventDefault();
    }, { passive: false });
    R.addEventListener('touchmove', e => {
      for (const tc of e.changedTouches) {
        const p = t.lookIds.get(tc.identifier); if (!p) continue;
        const dx = tc.clientX - p.x, dy = tc.clientY - p.y; p.x = tc.clientX; p.y = tc.clientY;
        if (t.lookIds.size === 1) { t.lookAcc = t.lookAcc || { x: 0, y: 0 }; t.lookAcc.x += dx; t.lookAcc.y += dy; t.vel.x = dx * 0.9 + t.vel.x * 0.1; t.vel.y = dy * 0.9 + t.vel.y * 0.1; t._lastVel = { x: dx, y: dy }; }
      }
      if (t.lookIds.size === 2 && t.pinch) { const [a, b] = [...t.lookIds.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); this.zoom += (t.pinch - d) * 0.02; t.pinch = d; }
      e.preventDefault();
    }, { passive: false });
    const endLook = e => {
      for (const tc of e.changedTouches) {
        const p = t.lookIds.get(tc.identifier); if (!p) continue;
        if (performance.now() - p.t0 < 250 && Math.hypot(tc.clientX - p.sx, tc.clientY - p.sy) < 12) this.emit('tapAt', { x: tc.clientX, y: tc.clientY });
        else if (t._lastVel && t.lookIds.size === 1) { t.vel.x = t._lastVel.x; t.vel.y = t._lastVel.y; }
        t.lookIds.delete(tc.identifier);
      }
      if (t.lookIds.size < 2) t.pinch = null;
    };
    R.addEventListener('touchend', endLook); R.addEventListener('touchcancel', endLook);
    // buttons
    document.querySelectorAll('#touch .tctl').forEach(el => {
      const id = el.dataset.id;
      const map = { attack: 'attack', jump: 'jump', dodge: 'dodge', interact: 'interact', mic: 'mic', headbutt: 'headbutt', potion: 'potion', view: 'view', weapon: 'weapon', skill1: 'skillT1', skill2: 'skillT2', skill3: 'skillT3', skill4: 'skillT4' };
      el.addEventListener('touchstart', e => {
        if (document.body.classList.contains('editing')) return;
        e.preventDefault(); e.stopPropagation(); el.classList.add('pressed');
        const tc = e.changedTouches[0]; t.buttons.set(id, { x: tc.clientX, sw: 0 });
        if (id === 'lock') { this._virtPress('lock'); }
        else if (id === 'autorun') { this.autorun = !this.autorun; el.classList.toggle('on', this.autorun); }
        else if (map[id]) this._virt[this._touchAction(map[id])] = true;
        this.rumble(0.2, 0.2, 20);
      }, { passive: false });
      el.addEventListener('touchmove', e => {
        e.preventDefault(); const b = t.buttons.get(id); if (!b) return;
        if (id === 'lock') { const dx = e.changedTouches[0].clientX - b.x; if (Math.abs(dx) > 40) { this._virtPress(dx > 0 ? 'lockNext' : 'lockPrev'); b.x = e.changedTouches[0].clientX; } }
      }, { passive: false });
      const up = e => { el.classList.remove('pressed'); t.buttons.delete(id); if (map[id]) this._virt[this._touchAction(map[id])] = false; };
      el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
    });
  },
  _touchAction(a) {
    // touch skill buttons map to the hotbar slots shown on them (2,3,4,5 by default; set by UI)
    if (a.startsWith('skillT')) return 'skill' + (this.touchSkillSlots ? this.touchSkillSlots[+a.slice(6) - 1] : (+a.slice(6) + 1));
    return a;
  },
  _virtPress(a) { this._virt[a] = true; setTimeout(() => { this._virt[a] = false; }, 60); },
  setContext(label) {
    const el = document.querySelector('#touch .tctl[data-id=interact]'); if (!el) return;
    if (label) { el.classList.remove('hidden'); document.getElementById('tCtxLabel').textContent = label.toUpperCase(); }
    else el.classList.add('hidden');
  },

  // --- glyphs for prompts ---
  glyph(action) {
    const d = this.device;
    if (d === 'touch') {
      const t = { attack: '⚔', jump: 'JUMP', dodge: 'DASH', interact: 'USE', lock: 'LOCK', mic: 'MIC', headbutt: '🤕', potion: '🧪', view: '👁', weapon: '⇄', move: 'stick', look: 'swipe right side', pause: 'II', journal: '📖', inventory: 'II › Cards', sprint: 'push stick to edge' }[action] || action;
      return `<span class="glyph">${t}</span>`;
    }
    if (d === 'kbm') {
      if (action === 'move') return `<span class="glyph">W</span><span class="glyph">A</span><span class="glyph">S</span><span class="glyph">D</span>`;
      if (action === 'look') return `<span class="glyph">Mouse</span>`;
      const k = (this.keys[action] || [])[0]; return `<span class="glyph">${keyName(k)}</span>`;
    }
    const ps = d === 'ps'; const names = ps ? PS : XB; const cls = ps ? PS_CLS : XB_CLS;
    if (action === 'move') return `<span class="glyph">${ps ? 'L' : 'LS'}</span>`;
    if (action === 'look') return `<span class="glyph">${ps ? 'R' : 'RS'}</span>`;
    if (action === 'sprint') return `<span class="glyph">${ps ? 'L3' : 'LS'}</span>`;
    if (action.startsWith('skill') && /\d/.test(action)) { const n = +action.slice(5); const trig = n <= 4 ? (ps ? 'R2' : 'RT') : (ps ? 'L2' : 'LT'); const face = [2, 3, 1, 0][(n - 1) % 4]; return `<span class="glyph">${trig}</span>+<span class="glyph round ${ps ? 'ps ' : ''}${cls[face]}">${names[face]}</span>`; }
    if (action === 'skillA') return this.glyph('skill2'); if (action === 'skillB') return this.glyph('skill4');
    const i = this.pad[action]; if (i === undefined) return `<span class="glyph">${ps ? 'Options' : 'Menu'}</span>`;
    const c = i < 4 ? `round ${ps ? 'ps ' : ''}${cls[i]}` : '';
    return `<span class="glyph ${c}">${names[i]}</span>`;
  },
  keyName, padName(i) { return (this.padType === 'ps' ? PS : XB)[i] || ('B' + i); },
};
