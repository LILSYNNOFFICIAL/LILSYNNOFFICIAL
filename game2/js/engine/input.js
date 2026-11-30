// Keyboard + mouse (drag or pointer lock) + touch stick. Produces a normalized intent each frame.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.look = { dx: 0, dy: 0 };
    this.move = { x: 0, y: 0 };    // x: strafe right, y: forward
    this.jumpPressed = false; this.run = false;
    this.touchMove = { x: 0, y: 0 };
    this.listeners = {};
    addEventListener('keydown', (e) => {
      if (e.repeat) { return; }
      this.keys.add(e.code);
      if (e.code === 'Space') { this.jumpPressed = true; e.preventDefault(); }
      (this.listeners[e.code] || []).forEach((f) => f(e));
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    let dragging = false;
    canvas.addEventListener('mousedown', () => { dragging = true; if (canvas.requestPointerLock && !matchMedia('(pointer:coarse)').matches) canvas.requestPointerLock(); });
    addEventListener('mouseup', () => { dragging = false; });
    addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === canvas || dragging) { this.look.dx += e.movementX; this.look.dy += e.movementY; }
    });
    this._setupTouch(canvas);
  }
  on(code, fn) { (this.listeners[code] ||= []).push(fn); }
  _setupTouch(canvas) {
    const touchUI = document.getElementById('touch');
    const stick = document.getElementById('stick'); const knob = stick && stick.querySelector('i');
    const jump = document.getElementById('jumpbtn');
    let stickId = null, lookId = null, sx = 0, sy = 0, lx = 0, ly = 0;
    addEventListener('touchstart', (e) => {
      touchUI && touchUI.classList.remove('hidden');
      for (const t of e.changedTouches) {
        if (t.target === jump) { this.jumpPressed = true; continue; }
        if (t.clientX < innerWidth * 0.45 && stickId === null) { stickId = t.identifier; sx = t.clientX; sy = t.clientY; }
        else if (lookId === null) { lookId = t.identifier; lx = t.clientX; ly = t.clientY; }
      }
    }, { passive: true });
    addEventListener('touchmove', (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === stickId) {
          let dx = (t.clientX - sx) / 50, dy = (t.clientY - sy) / 50; const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
          this.touchMove.x = dx; this.touchMove.y = -dy;
          if (knob) knob.style.transform = `translate(${dx * 40}px,${dy * 40}px)`;
        } else if (t.identifier === lookId) { this.look.dx += (t.clientX - lx) * 1.6; this.look.dy += (t.clientY - ly) * 1.6; lx = t.clientX; ly = t.clientY; }
      }
    }, { passive: true });
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === stickId) { stickId = null; this.touchMove.x = this.touchMove.y = 0; if (knob) knob.style.transform = ''; }
        if (t.identifier === lookId) lookId = null;
      }
    };
    addEventListener('touchend', end); addEventListener('touchcancel', end);
  }
  poll() {
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let y = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
    x += this.touchMove.x; y += this.touchMove.y;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    this.move.x = x; this.move.y = y;
    this.run = k.has('ShiftLeft') || k.has('ShiftRight') || Math.hypot(this.touchMove.x, this.touchMove.y) > 0.92;
    const out = { move: this.move, run: this.run, jump: this.jumpPressed, look: { ...this.look } };
    this.jumpPressed = false; this.look.dx = 0; this.look.dy = 0;
    return out;
  }
}
