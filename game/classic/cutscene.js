// In-engine cutscenes: letterbox bars, camera moves, speaker name + typed text, tap / Space / Enter to advance, SKIP.
// A scene is a list of shots: { who, text, cam: { pos:[x,y,z], look:[x,y,z], pos2?:[x,y,z] (drift to), look2? }, on?(), hold? }.
import * as THREE from 'three';

const css = `
#cut{position:absolute;inset:0;z-index:30;display:none;pointer-events:auto;cursor:pointer;-webkit-user-select:none;user-select:none}
#cut.on{display:block}
body.incut #hud,body.incut #touch,body.incut #toast,body.incut #train{visibility:hidden}
#cut .bar{position:absolute;left:0;right:0;height:0;background:#000;transition:height .45s ease}
#cut.on .bar{height:12%}
#cut .top{top:0}#cut .bot{bottom:0}
#cut .box{position:absolute;left:5%;right:5%;bottom:14%;padding:10px 14px 12px;background:linear-gradient(rgba(10,2,22,.82),rgba(4,0,12,.92));border:1px solid rgba(255,47,168,.55);border-radius:12px;box-shadow:0 0 24px rgba(154,77,255,.35);color:#fff;font:600 clamp(9px,4.4cqw,19px)/1.35 system-ui,sans-serif;min-height:3.2em}
#cut .who{font:800 clamp(8px,3.2cqw,14px) system-ui,sans-serif;letter-spacing:.14em;color:#ff7ad9;margin-bottom:4px;text-transform:uppercase}
#cut .who.n{color:#ffd23a}#cut .who.g{color:#ffe36a}#cut .who.l{color:#29e0ff}
#cut .nx{position:absolute;right:12px;bottom:6px;font-size:12px;opacity:.7;animation:cutb 1s infinite}
@keyframes cutb{50%{opacity:.15}}
#cutSkip{position:absolute;top:calc(12% + 6px);right:8px;z-index:31;padding:6px 12px;border-radius:999px;border:1px solid rgba(255,255,255,.5);background:rgba(0,0,0,.55);color:#fff;font:700 clamp(9px,3.4cqw,13px) system-ui,sans-serif;letter-spacing:.1em;cursor:pointer;min-height:30px}
`;
const V = (a) => new THREE.Vector3(a[0], a[1], a[2]);

export function makeCutscenes({ stage, camera, getState, setState, sfx }) {
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const el = document.createElement('div'); el.id = 'cut';
  el.innerHTML = '<div class="bar top"></div><div class="bar bot"></div><div class="box"><div class="who"></div><div class="tx"></div><div class="nx">▶</div></div><button id="cutSkip">SKIP ▶▶</button>';
  stage.appendChild(el);
  const whoEl = el.querySelector('.who'), txEl = el.querySelector('.tx'), boxEl = el.querySelector('.box'), nxEl = el.querySelector('.nx');
  const C = { active: false, shots: [], i: 0, t: 0, chars: 0, done: null, prev: 'play', camFrom: new THREE.Vector3(), lookFrom: new THREE.Vector3(), look: new THREE.Vector3() };

  function begin(shot) {
    C.t = 0; C.chars = 0; C.camFrom.copy(camera.position);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); C.lookFrom.copy(camera.position).addScaledVector(fwd, 8);
    if (shot.on) try { shot.on(); } catch (e) { console.warn(e); }
    const who = shot.who || ''; whoEl.textContent = who; whoEl.className = 'who' + (/LIL/.test(who) ? ' l' : /GIRL/.test(who) ? ' g' : /NARRAT/.test(who) || !who ? ' n' : '');
    boxEl.style.display = shot.text ? '' : 'none'; txEl.textContent = ''; nxEl.style.visibility = 'hidden';
    if (shot.text) sfx && sfx('orb');
  }
  function play(shots, done, opts = {}) {
    if (!shots || !shots.length) { done && done(); return; }
    C.active = true; C.shots = shots; C.i = 0; C.done = done; C.prev = opts.resume || getState(); setState('cut');
    el.classList.add('on'); document.body.classList.add('incut'); begin(shots[0]);
  }
  function finish(cancel) {
    if (!C.active) return; C.active = false; el.classList.remove('on'); document.body.classList.remove('incut');
    const f = C.done; C.done = null; if (getState() === 'cut') setState(C.prev); if (f && cancel !== true) f();
  }
  function advance() {
    if (!C.active) return; const s = C.shots[C.i];
    if (s.text && C.chars < s.text.length) { C.chars = s.text.length; txEl.textContent = s.text; nxEl.style.visibility = 'visible'; return; }
    C.i++; if (C.i >= C.shots.length) finish(); else begin(C.shots[C.i]);
  }
  el.addEventListener('pointerdown', (e) => { if (e.target.id === 'cutSkip') return; e.preventDefault(); e.stopPropagation(); advance(); });
  el.querySelector('#cutSkip').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); finish(false); });
  el.querySelector('#cutSkip').addEventListener('click', (e) => { e.stopPropagation(); finish(false); });
  addEventListener('keydown', (e) => {
    if (!C.active) return;
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyJ') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) advance(); }
    else if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); finish(false); }
  }, true);

  // called every frame while active: types text, drives the camera. Returns true if it owns the camera.
  function update(dt) {
    if (!C.active) return false; const s = C.shots[C.i]; C.t += dt;
    if (s.text && C.chars < s.text.length) { C.chars = Math.min(s.text.length, C.chars + dt * 55); txEl.textContent = s.text.slice(0, Math.floor(C.chars)); if (C.chars >= s.text.length) nxEl.style.visibility = 'visible'; }
    if (!s.text && C.t > (s.hold || 1.6)) advance();
    if (s.cam) {
      const k = 1 - Math.exp(-2.4 * C.t), drift = Math.min(1, C.t / 6);
      const to = V(s.cam.pos); if (s.cam.pos2) to.lerp(V(s.cam.pos2), drift);
      const lk = V(s.cam.look); if (s.cam.look2) lk.lerp(V(s.cam.look2), drift);
      camera.position.lerpVectors(C.camFrom, to, s.cut ? 1 : k); C.look.lerpVectors(C.lookFrom, lk, s.cut ? 1 : k); camera.lookAt(C.look);
      return true;
    }
    return false;
  }
  return { play, update, advance, finish, get active() { return C.active; } };
}
