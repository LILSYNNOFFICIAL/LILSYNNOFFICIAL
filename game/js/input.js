// ROAD TO HER — one shared input layer for keyboard+mouse, Xbox, PlayStation and touch.
// Every device writes into the same action state; gameplay only ever reads `Input`.
import { Store } from './save.js';
import { icon, verbIcon } from './icons.js';

export const ACTIONS = [
  'moveF', 'moveB', 'moveL', 'moveR', 'sprint', 'walk', 'jump', 'dodge', 'crouch', 'attack', 'attack2', 'lock', 'interact',
  'skillA', 'skillB', 'mic', 'headbutt', 'potion', 'weapon', 'view', 'recenter', 'inventory', 'journal', 'map', 'store',
  'nextSong', 'pause', 'autorun', 'block', 'forge', 'skill1', 'skill2', 'skill3', 'skill4', 'skill5', 'skill6', 'skill7', 'skill8',
];
export const ACTION_LABEL = {
  moveF: 'Move forward', moveB: 'Move back', moveL: 'Move left', moveR: 'Move right', sprint: 'Sprint', walk: 'Walk (toggle)',
  jump: 'Jump / double jump', dodge: 'Dodge / dash', crouch: 'Crouch', attack: 'Attack (tap combo, hold charged)', attack2: 'Attack 2: Lightning Bolt', lock: 'Lock-on',
  interact: 'Interact / talk', skillA: 'Quick skill A (slot 2)', skillB: 'Quick skill B (slot 4)', mic: 'Raise the microphone',
  headbutt: 'Headbutt', potion: 'Heart Potion', weapon: 'Switch weapon', view: 'View mode', recenter: 'Recenter camera',
  inventory: 'Cards & Gear', journal: 'Journal', map: 'World map', store: 'Store', nextSong: 'Next song', pause: 'Pause', autorun: 'Auto-run', block: 'Block (hold)', forge: 'The Forge (workbench)',
  skill1: 'Hotbar 1', skill2: 'Hotbar 2', skill3: 'Hotbar 3', skill4: 'Hotbar 4', skill5: 'Hotbar 5', skill6: 'Hotbar 6', skill7: 'Hotbar 7', skill8: 'Hotbar 8',
};
export const DEFAULT_KEYS = {
  moveF: ['KeyW', 'ArrowUp'], moveB: ['KeyS', 'ArrowDown'], moveL: ['KeyA', 'ArrowLeft'], moveR: ['KeyD', 'ArrowRight'],
  sprint: ['ShiftLeft', 'ShiftRight'], walk: ['AltLeft'], jump: ['Space'], dodge: ['ControlLeft', 'Mouse3', 'KeyX'], crouch: ['KeyC'],
  attack: ['Mouse0', 'KeyJ'], attack2: ['KeyG'], lock: ['Mouse2', 'Tab'], interact: ['KeyE'], skillA: ['KeyQ'], skillB: ['KeyF'], mic: [], block: ['KeyR'], forge: ['KeyK'],
  headbutt: ['KeyB'], potion: ['KeyH'], weapon: ['KeyT'], view: ['KeyV'], recenter: ['KeyZ'], inventory: ['KeyI'], journal: ['KeyL'],
  map: ['KeyM'], store: ['KeyO'], nextSong: ['KeyN'], pause: ['Escape', 'KeyP'], autorun: ['KeyU'],
  skill1: ['Digit1'], skill2: ['Digit2'], skill3: ['Digit3'], skill4: ['Digit4'], skill5: ['Digit5'], skill6: ['Digit6'], skill7: ['Digit7'], skill8: ['Digit8'],
};
// Standard Gamepad mapping indices. Face: 0 A/✕, 1 B/◯, 2 X/□, 3 Y/△. 4 LB/L1, 5 RB/R1, 6 LT/L2, 7 RT/R2, 8 View/Share,
// 9 Menu/Options, 10 L3, 11 R3, 12-15 D-pad up/down/left/right, 16 Home, 17 Touchpad.
export const DEFAULT_PAD = {
  jump: 0, dodge: 1, attack: 2, interact: 3, wheel: 4, block: 5, sprint: 10, lock: 11,   // RB / R1 = BLOCK (owner 2026-12-09; the mic is gone)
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
  _touch: { joyId: null, jx: 0, jy: 0, ox: 0, oy: 0, lookIds: new Map(), acc: { x: 0, y: 0 }, out: { x: 0, y: 0 }, fling: { x: 0, y: 0 }, pinch: null, buttons: new Map(), sprint: false, latch: false, lastTap: { t: 0, x: 0, y: 0 } },
  _virt: {},               // touch button held states
  _inject: {}, _press: null, _lastClick: null,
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
    // Desktop mouse. Default ('drag'): the cursor stays free. A left press that moves < 6 px and lets go within 300 ms is a
    // CLICK (click-to-move / interact / attack, emitted as 'worldClick'); anything longer or further is a camera DRAG.
    // Right-drag also orbits; a right click (no drag) toggles lock-on. Settings → Camera can switch to pointer lock.
    // Only presses that start on the canvas count, so clicks on HUD elements never reach the world.
    // Pointer events, not mouse events: Babylon calls preventDefault() on pointerdown (scene.preventDefaultOnPointerDown),
    // which suppresses the legacy mousedown/mouseup, so canvas mouse buttons never arrived before this change.
    canvas.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') this._mouseBtn(e, true); });
    window.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') this._mouseBtn(e, false); });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    window.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      if (this.device === 'touch' && e.movementX === 0 && e.movementY === 0) return;
      const pr = this._press;
      if (this.pointerLocked) { this._mouse.dx += e.movementX; this._mouse.dy += e.movementY; }
      else if (pr) {
        if (!pr.drag && (Math.hypot(e.clientX - pr.x, e.clientY - pr.y) >= 6)) { pr.drag = true; document.body.classList.add('cam-drag'); }
        if (pr.drag) { this._mouse.dx += e.movementX; this._mouse.dy += e.movementY; }
      } else if (this.down.has('Mouse0') || this.down.has('Mouse2')) { this._mouse.dx += e.movementX; this._mouse.dy += e.movementY; }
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

  requestLock() { if (Store.settings.mouseLook === 'lock' && this.device === 'kbm' && !this.uiOpen && this.canvas.requestPointerLock) { try { const p = this.canvas.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } },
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
    const lockMode = Store.settings.mouseLook === 'lock';
    if (isDown) { this._fromTouch = false; this.setDevice('kbm'); if (lockMode && !this.pointerLocked && !this.uiOpen && e.button === 0) this.requestLock(); }
    // free-cursor mode: LMB / RMB on the world are click-or-drag, never raw 'attack' / 'lock' holds
    if (!lockMode && !this.pointerLocked && (e.button === 0 || e.button === 2)) {
      if (isDown) { this._press = { btn: e.button, x: e.clientX, y: e.clientY, t: e.timeStamp || performance.now(), drag: false }; return; }
      const pr = this._press; if (!pr || pr.btn !== e.button) return;
      this._press = null; document.body.classList.remove('cam-drag');
      // event timestamps, not handler time: a slow frame between press and release must not turn a click into a hold
      const now = e.timeStamp || performance.now();
      if (!pr.drag && now - pr.t <= 300 && !this.uiOpen) {
        if (e.button === 0) { const lc = this._lastClick; const dbl = !!(lc && now - lc.t < 380 && Math.hypot(lc.x - pr.x, lc.y - pr.y) < 24);
          this._lastClick = { t: now, x: pr.x, y: pr.y }; this.emit('worldClick', { x: pr.x, y: pr.y, dbl }); }
        else this._inject.lock = true;
      }
      return;
    }
    if (isDown) this.down.add(code); else this.down.delete(code);
  },
  inject(action) { this._inject[action] = true; },
  freeCursor() { return this.device === 'kbm' && Store.settings.mouseLook !== 'lock'; },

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
    // mouse look: raw deltas with a very light, frame-rate independent blend (no perceptible lag)
    const m = this._mouse, sm = 1 - Math.exp(-dt * 90);
    m.sx += (m.dx - m.sx) * sm; m.sy += (m.dy - m.sy) * sm;
    if (!m.dx && !m.dy && Math.abs(m.sx) + Math.abs(m.sy) < 0.5) { m.sx = 0; m.sy = 0; }
    const mouseSens = 0.0024 * S.sensMouse;
    lx += m.sx * mouseSens; ly += m.sy * mouseSens;
    // mouse flick to switch lock target
    this._flick.t += dt; this._flick.acc += m.dx;
    if (this._flick.t > 0.15) { this._flick.t = 0; this._flick.acc = 0; }
    if (Math.abs(this._flick.acc) > 140 && this.lockActive) { this.pressed[this._flick.acc > 0 ? 'lockNext' : 'lockPrev'] = true; this._flick.acc = 0; this._flickSwitched = 0.25; }
    m.dx = 0; m.dy = 0;

    // gamepad
    const pr = this._pollPad(dt, S);
    if (pr) { mx += pr.mx; my += pr.my; lx += pr.lx; ly += pr.ly; Object.assign(this.held, pr.held); Object.assign(this.pressed, pr.pressed); }

    // touch: joystick + swipe-look. Look is sized to the screen's short side so a swipe feels the same on every phone.
    const t = this._touch;
    if (t.joyId !== null) { mx += t.jx; my += t.jy; }
    const tl = this._touchLook(dt, S); lx += tl.x; ly += tl.y;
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
    for (const a in this._inject) { this.pressed[a] = true; delete this._inject[a]; }
    // toggles
    if (this.pressed.autorun) { this.autorun = !this.autorun; this.emit('toast', this.autorun ? 'Auto-run on' : 'Auto-run off'); this.emit('autorun', this.autorun); }
    if (this.pressed.walk) this.walkToggle = !this.walkToggle;
    if (S.sprintMode === 'toggle' && this.device === 'kbm' && this.pressed.sprint) this.sprintToggle = !this.sprintToggle;
    if (mag < 0.1 && this.device !== 'kbm') this.sprintToggle = false;
    if (this.autorun && (this.pressed.moveB || (this.device === 'kbm' && this._kbHeld('moveB')) || (t.joyId !== null && t.jy < -0.4))) { this.autorun = false; this.emit('autorun', false); }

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
    if (this._chargeEl && Math.abs(this.charging - this._chargeShown) > 0.01) { this._chargeShown = this.charging; this._chargeEl.style.setProperty('--c', (this.charging * 100).toFixed(1)); this._attackEl.classList.toggle('charging', this.charging > 0); this._attackEl.classList.toggle('full', this.charging >= 1); }
    if (!this.enabled) { this.move.x = this.move.y = this.move.mag = 0; }
  },

  isSprinting() {
    if (this.device === 'touch') return (this._touch.sprint || this._touch.latch) && this.move.mag > 0.2;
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
  rumble(strong = 0.6, weak = 0.4, ms = 120, kind = 'hit') {
    const S = Store.settings; if (!S.vibration) return;
    if (this.device === 'touch') { if (ms >= 90 || kind === 'dodge') this._buzz(kind === 'dodge' ? 12 : Math.min(38, Math.round(ms * 0.22))); return; }
    const gp = this.gp; const va = gp && gp.vibrationActuator;
    if (va && va.playEffect) { try { va.playEffect('dual-rumble', { duration: ms, strongMagnitude: strong, weakMagnitude: weak }).catch(() => {}); } catch (e) {} }
  },

  _buzz(ms) { if (!navigator.vibrate) return; const now = performance.now(); if (now - (this._buzzT || 0) < 70) return; this._buzzT = now; try { navigator.vibrate(ms); } catch (e) {} },
  // --- touch ---
  // Touch layer. Left 40%: floating joystick. Right 60%: swipe-look, pinch-zoom, tap an enemy to lock on.
  // Buttons swallow their own touches (stopPropagation), so a finger on a button can never also turn the camera.
  _initTouch() {
    const L = document.getElementById('tzLeft'), R = document.getElementById('tzRight');
    const joy = document.getElementById('joy'), knob = document.getElementById('joyKnob');
    this._joyEl = joy; this._knobEl = knob;
    this._attackEl = document.querySelector('#touch .tctl[data-id=attack]'); this._chargeEl = this._attackEl; this._chargeShown = 0;
    const t = this._touch; const editing = () => document.body.classList.contains('editing');
    const place = (x, y) => { joy.style.transform = `translate3d(${x}px,${y}px,0)`; };
    const knobAt = (x, y) => { knob.style.transform = `translate3d(${x}px,${y}px,0)`; };
    this._joyRest = () => { const r = this.joyRest || { x: 150, y: innerHeight - 140 }; t.ox = r.x; t.oy = r.y; joy.classList.add('idle'); joy.classList.remove('sprint', 'latched'); place(r.x, r.y); knobAt(0, 0); };
    const startJoy = (e) => {
      if (editing()) return; e.preventDefault();
      for (const tc of e.changedTouches) {
        if (t.joyId !== null) break;
        const RAD = this.joyRadius || 56, now = performance.now(), lt = t.lastTap;
        // double-tap the stick zone (two quick touches close together) = sprint until you let go
        t.latch = now - lt.t < 300 && Math.hypot(tc.clientX - lt.x, tc.clientY - lt.y) < RAD * 1.2;
        lt.t = now; lt.x = tc.clientX; lt.y = tc.clientY;
        t.joyId = tc.identifier; t.jx = t.jy = 0; t.sprint = false;
        // keep the whole base on screen
        t.ox = Math.max(RAD + 8, Math.min(innerWidth * 0.4 - 8, tc.clientX)); t.oy = Math.max(RAD + 8, Math.min(innerHeight - RAD - (this.joyFloor || 8), tc.clientY));   // base stays above the bottom band (2026-12-10)
        joy.classList.remove('idle'); joy.classList.toggle('latched', t.latch); place(t.ox, t.oy); moveJoyTo(tc.clientX, tc.clientY);
      }
    };
    const moveJoyTo = (cx, cy) => {
      const RAD = this.joyRadius || 56;
      let dx = cx - t.ox, dy = cy - t.oy; let d = Math.hypot(dx, dy);
      // base follows the thumb once it is dragged well past the rim
      const FOLLOW = RAD * 1.35;
      if (d > FOLLOW) { const k = (d - FOLLOW) / d; t.ox += dx * k; t.oy += dy * k; place(t.ox, t.oy); dx = cx - t.ox; dy = cy - t.oy; d = FOLLOW; }
      const k = Math.min(1, d / RAD), dz = 0.12;
      const n = k <= dz ? 0 : (k - dz) / (1 - dz);
      const c = n * n * (3 - 2 * n) * 0.45 + n * 0.55;   // smooth ease: gentle creep near the centre, full speed at the rim
      const ux = d > 0.001 ? dx / d : 0, uy = d > 0.001 ? dy / d : 0;
      t.jx = ux * c; t.jy = -uy * c;
      const sprint = d > RAD * 1.06; if (sprint !== t.sprint) { t.sprint = sprint; joy.classList.toggle('sprint', sprint); }
      const kd = Math.min(d, RAD); knobAt(ux * kd, uy * kd);
    };
    const moveJoy = (e) => { e.preventDefault(); for (const tc of e.changedTouches) if (tc.identifier === t.joyId) moveJoyTo(tc.clientX, tc.clientY); };
    const endJoy = (e) => { for (const tc of e.changedTouches) if (tc.identifier === t.joyId) { t.joyId = null; t.jx = t.jy = 0; t.sprint = false; t.latch = false; this._joyRest(); } };
    L.addEventListener('touchstart', startJoy, { passive: false }); L.addEventListener('touchmove', moveJoy, { passive: false });
    L.addEventListener('touchend', endJoy); L.addEventListener('touchcancel', endJoy);
    // right side: swipe-look (raw deltas are summed here and consumed once per frame in _touchLook)
    R.addEventListener('touchstart', e => {
      if (editing()) return; e.preventDefault();
      for (const tc of e.changedTouches) t.lookIds.set(tc.identifier, { x: tc.clientX, y: tc.clientY, sx: tc.clientX, sy: tc.clientY, t0: performance.now() });
      t.fling.x = t.fling.y = 0;
      if (t.lookIds.size === 2) { const [a, b] = [...t.lookIds.values()]; t.pinch = Math.hypot(a.x - b.x, a.y - b.y); }
    }, { passive: false });
    R.addEventListener('touchmove', e => {
      e.preventDefault();
      for (const tc of e.changedTouches) {
        const p = t.lookIds.get(tc.identifier); if (!p) continue;
        const dx = tc.clientX - p.x, dy = tc.clientY - p.y; p.x = tc.clientX; p.y = tc.clientY;
        if (t.lookIds.size === 1) { t.acc.x += dx; t.acc.y += dy; }
      }
      if (t.lookIds.size === 2 && t.pinch) { const [a, b] = [...t.lookIds.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); this.zoom += (t.pinch - d) * 0.02; t.pinch = d; }
    }, { passive: false });
    const endLook = e => {
      for (const tc of e.changedTouches) {
        const p = t.lookIds.get(tc.identifier); if (!p) continue;
        if (performance.now() - p.t0 < 250 && Math.hypot(tc.clientX - p.sx, tc.clientY - p.sy) < 12) this.emit('tapAt', { x: tc.clientX, y: tc.clientY });
        else if (t.lookIds.size === 1) { const cap = 1600; t.fling.x = clamp(t.out.vx || 0, -cap, cap) * 0.6; t.fling.y = clamp(t.out.vy || 0, -cap, cap) * 0.3; }
        t.lookIds.delete(tc.identifier);
      }
      if (t.lookIds.size < 2) t.pinch = null;
    };
    R.addEventListener('touchend', endLook); R.addEventListener('touchcancel', endLook);
    // buttons
    const map = { block: 'block', attack: 'attack', bolt: 'attack2', jump: 'jump', dodge: 'dodge', interact: 'interact', mic: 'mic', headbutt: 'headbutt', skill1: 'skillT1', skill2: 'skillT2', skill3: 'skillT3', skill4: 'skillT4', aoe: 'aoe' };   // aoe: README 212 AOE button (touch)
    document.querySelectorAll('#touch .tctl').forEach(el => {
      const id = el.dataset.id;
      el.addEventListener('touchstart', e => {
        if (editing()) return;
        e.preventDefault(); e.stopPropagation(); el.classList.add('pressed');
        const tc = e.changedTouches[0]; t.buttons.set(id, { x: tc.clientX });
        if (id === 'lock') this._virtPress('lock');
        // HUD v7 (owner 2026-12-11): ATTACK tap = instant basic attack; holding it opens the slowed-time attack menu (tactical.js), so no hold-charge on touch
        else if (id === 'attack') { this._virtPress('attack'); this.onAttackDown && this.onAttackDown(tc); }
        else if (map[id]) this._virt[this._touchAction(map[id])] = true;
        if (id === 'dodge') this._buzz(12);
      }, { passive: false });
      el.addEventListener('touchmove', e => {
        if (editing()) return; e.preventDefault(); e.stopPropagation(); const b = t.buttons.get(id); if (!b) return;
        if (id === 'attack') { const tc = [...e.changedTouches].find(x => x.identifier !== undefined) || e.changedTouches[0]; this.onAttackMove && this.onAttackMove(tc); return; }
        if (id === 'lock') { const dx = e.changedTouches[0].clientX - b.x; if (Math.abs(dx) > 34) { this._virtPress(dx > 0 ? 'lockNext' : 'lockPrev'); b.x = e.changedTouches[0].clientX; } }
      }, { passive: false });
      const up = e => { if (editing()) return; e.stopPropagation(); el.classList.remove('pressed'); t.buttons.delete(id); if (id === 'attack') { this.onAttackUp && this.onAttackUp(e.changedTouches[0], e.type === 'touchcancel'); return; } if (map[id]) this._virt[this._touchAction(map[id])] = false; };
      el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
    });
    this._joyRest();
  },
  // per-frame camera from touch: summed raw swipe, light exponential smoothing (~25 ms), short eased fling on release
  _touchLook(dt, S) {
    const t = this._touch; const u = Math.max(240, Math.min(innerWidth, innerHeight));
    const k = 2.35 / u * S.sensTouch;            // radians per CSS px: a swipe across the short side turns ~135°
    const o = t.out;
    o.px = (o.px || 0) + t.acc.x; o.py = (o.py || 0) + t.acc.y; t.acc.x = t.acc.y = 0;
    if (t.lookIds.size || Math.abs(o.px) + Math.abs(o.py) > 0.05) {
      // light smoothing without losing distance: release ~55% of the pending swipe per 60 Hz frame
      const a = 1 - Math.exp(-dt * 48); const x = o.px * a, y = o.py * a; o.px -= x; o.py -= y;
      const iv = dt > 0 ? 1 / dt : 60; o.vx = (o.vx || 0) * 0.6 + x * iv * 0.4; o.vy = (o.vy || 0) * 0.6 + y * iv * 0.4;
      if (t.lookIds.size) return { x: x * k, y: y * k * 0.85 };
      const f = t.fling; return { x: (x + f.x * dt) * k, y: (y + f.y * dt) * k * 0.85 };
    }
    o.px = o.py = 0; o.vx = o.vy = 0;
    const f = t.fling; if (!f.x && !f.y) return { x: 0, y: 0 };
    const decay = Math.pow(clamp(S.touchInertia, 0, 0.95) * 0.94, dt * 60);
    f.x *= decay; f.y *= decay; if (Math.abs(f.x) < 30 && Math.abs(f.y) < 30) { f.x = f.y = 0; }
    return { x: f.x * dt * k, y: f.y * dt * k * 0.85 };
  },
  _touchAction(a) {
    // touch skill buttons map to the hotbar slots shown on them (2,3,4 by default; set by UI)
    if (a.startsWith('skillT')) return 'skill' + (this.touchSkillSlots ? this.touchSkillSlots[+a.slice(6) - 1] : (+a.slice(6) + 1));
    return a;
  },
  _virtPress(a) { this._virt[a] = true; setTimeout(() => { this._virt[a] = false; }, 60); },
  // contextual buttons fade in/out; writes only when the state changes (no per-frame DOM work)
  _vis: {},
  setTouchVisible(id, on) {
    if (this._vis[id] === on) return; this._vis[id] = on;
    const el = document.querySelector(`#touch .tctl[data-id=${id}]`); if (!el) return;
    el.classList.toggle('off', !on);
    if (!on && el.classList.contains('pressed')) { el.classList.remove('pressed'); this._touch.buttons.delete(id); const a = { interact: 'interact', mic: 'mic', headbutt: 'headbutt' }[id]; if (a) this._virt[a] = false; }
  },
  setContext(label, ic) {
    if (label) { const l = document.getElementById('tCtxLabel'); const L = label.toUpperCase(); if (l.textContent !== L) l.textContent = L; const u = document.querySelector('#tCtxIcon use'); if (u) u.setAttribute('href', '#i-' + (ic || verbIcon(label))); }
    this.setTouchVisible('interact', !!label);
  },

  // --- glyphs for prompts ---
  glyph(action) {
    const d = this.device;
    if (d === 'touch') {
      const T = { block: ['shield', 'BLOCK'], forge: ['anvil', 'FORGE'], attack2: ['bolt', 'BOLT'], crouch: ['crawl', 'AUTO AT LOW GAPS'], attack: ['note', 'ATTACK'], jump: ['jump', 'JUMP'], dodge: ['dash', 'DASH'], interact: ['hand', 'USE'], lock: ['target', 'LOCK'], mic: ['mic', 'MIC'], headbutt: ['impact', 'HEADBUTT'],
        potion: ['potion', 'POTION'], view: ['eye', 'VIEW'], weapon: ['swap', 'SWITCH'], pause: ['pause', ''], journal: ['book', 'JOURNAL'], inventory: ['cards', 'CARDS'], map: ['map', 'MAP'],
        store: ['bag', 'STORE'], autorun: ['autorun', 'AUTO'], move: ['move', 'LEFT THUMB'], look: ['eye', 'SWIPE RIGHT SIDE'], sprint: ['autorun', 'STICK TO THE EDGE'] }[action];
      if (!T) return `<span class="glyph">${action}</span>`;
      return `<span class="glyph tg">${icon(T[0])}${T[1] ? `<b>${T[1]}</b>` : ''}</span>`;
    }
    if (d === 'kbm') {
      if (action === 'move') return `<span class="glyph">W</span><span class="glyph">A</span><span class="glyph">S</span><span class="glyph">D</span>`;
      if (action === 'look') return this.freeCursor() ? `<span class="glyph">Drag</span>` : `<span class="glyph">Mouse</span>`;
      if (action === 'attack' && this.freeCursor()) return `<span class="glyph">Click enemy</span><span class="glyph">J</span>`;
      const k = (this.keys[action] || [])[0]; return `<span class="glyph">${keyName(k)}</span>`;
    }
    const ps = d === 'ps'; const names = ps ? PS : XB; const cls = ps ? PS_CLS : XB_CLS;
    if (action === 'move') return `<span class="glyph">${ps ? 'L' : 'LS'}</span>`;
    if (action === 'look') return `<span class="glyph">${ps ? 'R' : 'RS'}</span>`;
    if (action === 'sprint') return `<span class="glyph">${ps ? 'L3' : 'LS'}</span>`;
    if (action.startsWith('skill') && /\d/.test(action)) { const n = +action.slice(5); const trig = n <= 4 ? (ps ? 'R2' : 'RT') : (ps ? 'L2' : 'LT'); const face = [2, 3, 1, 0][(n - 1) % 4]; return `<span class="glyph">${trig}</span>+<span class="glyph round ${ps ? 'ps ' : ''}${cls[face]}">${names[face]}</span>`; }
    if (action === 'attack2') return this.glyph('skill' + (this.attack2Slot || 2));
    if (action === 'skillA') return this.glyph('skill2'); if (action === 'skillB') return this.glyph('skill4');
    const i = this.pad[action]; if (i === undefined) return `<span class="glyph">${ps ? 'Options' : 'Menu'}</span>`;
    const c = i < 4 ? `round ${ps ? 'ps ' : ''}${cls[i]}` : '';
    return `<span class="glyph ${c}">${names[i]}</span>`;
  },
  keyName, padName(i) { return (this.padType === 'ps' ? PS : XB)[i] || ('B' + i); },
};
