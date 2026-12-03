// Menus, HUD, dialogue, cutscene overlays, touch layout + HUD editor, settings and rebinding.
import { Input, ACTIONS, ACTION_LABEL, DEFAULT_PAD, PAD_LABEL } from './input.js';
import { Store, DEFAULT_SETTINGS } from './save.js';
import { Audio } from './audio.js';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

export const CARDS = {
  strike: { ic: '⚔️', name: 'Strike', desc: "Your weapon's hit", cd: 0 },
  shockwave: { ic: '💥', name: 'Shockwave', desc: 'Pink rings, area 4.5 m, ×1.4', cd: 6 },
  potion: { ic: '🧪', name: 'Heart Potion', desc: 'Mends 2 hearts (uses a potion)', cd: 1 },
  sonic: { ic: '🎵', name: 'Sonic Blast', desc: 'Pink notes shot (10 mana)', cd: 0.6 },
  healnote: { ic: '🎶', name: 'Healing Note', desc: 'Mends 1 heart', cd: 18 },
  speed: { ic: '⏩', name: 'Speed Tempo', desc: '+50% speed for 6 s', cd: 20 },
  bassdrop: { ic: '🔊', name: 'Bass Drop', desc: 'Huge purple ring, 6.5 m, ×2.4', cd: 12 },
  cello: { ic: '🎻', name: 'Cello Wave', desc: 'Pink Cello wave: area at 30% of attack', cd: 600 },
};
export const WEAPONS = {
  mic: { ic: '🎤', name: 'Pink Mic', dmg: 10, range: 1.9, cd: 0.33, kind: 'melee', price: 0 },
  blade: { ic: '🗡️', name: 'Melody Blade', dmg: 15, range: 2.5, cd: 0.4, kind: 'melee', price: 15 },
  wand: { ic: '🪄', name: 'Star Wand', dmg: 9, range: 14, cd: 0.5, kind: 'ranged', price: 25 },
  hammer: { ic: '🔨', name: 'Bass Hammer', dmg: 24, range: 2.3, cd: 0.8, kind: 'melee', splash: 2, price: 30 },
};

// default touch layout: centre positions as fractions of the viewport (landscape-first)
const TOUCH_DEFAULT = {
  attack: { x: 0.885, y: 0.80, s: 1, o: 0.9 }, jump: { x: 0.955, y: 0.62, s: 1, o: 0.85 }, dodge: { x: 0.78, y: 0.88, s: 1, o: 0.85 },
  skill1: { x: 0.775, y: 0.71, s: 0.9, o: 0.85 }, skill2: { x: 0.81, y: 0.585, s: 0.9, o: 0.85 }, skill3: { x: 0.885, y: 0.54, s: 0.9, o: 0.85 }, skill4: { x: 0.69, y: 0.84, s: 0.9, o: 0.85 },
  interact: { x: 0.68, y: 0.6, s: 1, o: 0.95 }, lock: { x: 0.955, y: 0.42, s: 0.85, o: 0.8 }, mic: { x: 0.6, y: 0.86, s: 0.85, o: 0.8 },
  headbutt: { x: 0.955, y: 0.27, s: 1, o: 0.75 }, potion: { x: 0.04, y: 0.42, s: 1, o: 0.75 }, autorun: { x: 0.04, y: 0.55, s: 1, o: 0.75 }, view: { x: 0.04, y: 0.29, s: 1, o: 0.75 }, weapon: { x: 0.885, y: 0.4, s: 1, o: 0.75 },
};

export const UI = {
  game: null, hudLayout: null, menuStack: [], focusIdx: 0, dialogCb: null, typing: null,
  init(game) {
    this.game = game;
    this.hudLayout = Object.assign({}, TOUCH_DEFAULT, Store.loadHud() || {});
    this.applyTouchLayout(); this.applySettingsCss();
    window.addEventListener('resize', () => { this.applyTouchLayout(); this.checkOrientation(); });
    $('#btnPause').onclick = () => game.pause(); $('#btnJournal').onclick = () => game.openJournal();
    document.querySelectorAll('#music .mbtn').forEach(b => b.onclick = () => { const m = b.dataset.m; if (m === 'next') Audio.next(); if (m === 'toggle') Audio.toggle(); if (m === 'replay') Audio.replay(); this.updateMusic(); });
    Audio.onTrack = t => this.updateMusic();
    $('#skipBtn').onclick = () => game.cut && game.cut.skip();
    $('#rotateOk').onclick = () => { this._portraitOk = true; this.checkOrientation(); };
    Input.on('device', () => { this.refreshPrompts(); this.applyTouchVisibility(); });
    Input.on('toast', t => this.toast(t));
    Input.on('wheel', w => this.skillWheel(w));
    $('#dialog').addEventListener('click', () => this.advanceDialog());
    document.getElementById('csSub').addEventListener('click', () => game.cut && game.cut.advance());
  },
  applySettingsCss() {
    const S = Store.settings; const r = document.documentElement.style;
    r.setProperty('--ui-scale', S.uiScale); r.setProperty('--sub-scale', S.subScale);
    document.body.classList.toggle('reduce-motion', !!S.reduceMotion);
    document.getElementById('c').style.filter = S.brightness !== 1 ? `brightness(${S.brightness})` : '';
    this.applyTouchLayout();
  },
  // ---------- touch layout ----------
  applyTouchLayout() {
    const W = window.innerWidth, H = window.innerHeight, S = Store.settings; const portrait = H > W;
    document.querySelectorAll('#touch .tctl').forEach(el => {
      const L = this.hudLayout[el.dataset.id] || { x: .5, y: .5, s: 1, o: .8 };
      let x = L.x, y = L.y; if (portrait) { y = 0.45 + y * 0.55; }
      const base = el.dataset.id === 'attack' ? 92 : el.classList.contains('small') ? 46 : 64; const size = base * L.s * S.buttonSize;
      el.style.width = el.style.height = size + 'px'; el.style.left = `calc(${x * W - size / 2}px)`; el.style.top = `calc(${y * H - size / 2}px)`; el.style.opacity = L.o;
    });
  },
  applyTouchVisibility() { const t = Input.device === 'touch' && this.game.state === 'play'; $('#touch').classList.toggle('hidden', !t); this.checkOrientation(); },
  checkOrientation() { const show = Input.device === 'touch' && window.innerHeight > window.innerWidth && !this._portraitOk && this.game && this.game.state === 'play'; $('#rotate').classList.toggle('hidden', !show); },
  openHudEditor() {
    this.closeModal(); const ed = $('#hudEdit'); ed.classList.remove('hidden'); document.body.classList.add('editing'); $('#touch').classList.remove('hidden');
    let sel = null;
    ed.innerHTML = `<div class="bar"><b>HUD editor</b><span id="heSel">Tap a button, drag to move</span>
      <label>Size <input type="range" id="heSize" min="0.6" max="1.8" step="0.05"></label><label>Opacity <input type="range" id="heOp" min="0.2" max="1" step="0.05"></label>
      <button class="btn sm" id="heReset">Reset</button><button class="btn sm primary" id="heDone">Save</button></div>`;
    const pick = el => { document.querySelectorAll('#touch .tctl').forEach(e => e.classList.remove('sel')); sel = el; el.classList.add('sel'); const L = this.hudLayout[el.dataset.id]; $('#heSel').textContent = el.dataset.id; $('#heSize').value = L.s; $('#heOp').value = L.o; };
    const els = [...document.querySelectorAll('#touch .tctl')]; els.forEach(el => el.classList.remove('hidden'));
    const onDown = e => { const el = e.target.closest('.tctl'); if (!el || !document.body.classList.contains('editing')) return; e.preventDefault(); pick(el);
      const tc = e.touches ? e.touches[0] : e; const sx = tc.clientX, sy = tc.clientY; const L = this.hudLayout[el.dataset.id]; const ox = L.x, oy = L.y;
      const mv = ev => { const t = ev.touches ? ev.touches[0] : ev; L.x = Math.min(0.98, Math.max(0.02, ox + (t.clientX - sx) / innerWidth)); L.y = Math.min(0.98, Math.max(0.02, oy + (t.clientY - sy) / innerHeight)); this.applyTouchLayout(); ev.preventDefault(); };
      const up = () => { window.removeEventListener('touchmove', mv); window.removeEventListener('mousemove', mv); window.removeEventListener('touchend', up); window.removeEventListener('mouseup', up); };
      window.addEventListener('touchmove', mv, { passive: false }); window.addEventListener('mousemove', mv); window.addEventListener('touchend', up); window.addEventListener('mouseup', up); };
    this._heDown = onDown; document.addEventListener('touchstart', onDown, { passive: false, capture: true }); document.addEventListener('mousedown', onDown, { capture: true });
    $('#heSize').oninput = e => { if (sel) { this.hudLayout[sel.dataset.id].s = +e.target.value; this.applyTouchLayout(); } };
    $('#heOp').oninput = e => { if (sel) { this.hudLayout[sel.dataset.id].o = +e.target.value; this.applyTouchLayout(); } };
    $('#heReset').onclick = () => { this.hudLayout = JSON.parse(JSON.stringify(TOUCH_DEFAULT)); this.applyTouchLayout(); };
    $('#heDone').onclick = () => { Store.saveHud(this.hudLayout); ed.classList.add('hidden'); document.body.classList.remove('editing'); document.removeEventListener('touchstart', this._heDown, { capture: true }); document.removeEventListener('mousedown', this._heDown, { capture: true });
      els.forEach(e => e.classList.remove('sel')); this.toast('Touch layout saved'); this.applyTouchVisibility(); this.game.refreshContext(); };
    this.hudLayout = JSON.parse(JSON.stringify(this.hudLayout));
  },
  // ---------- HUD ----------
  showHud(v) { $('#hud').classList.toggle('hidden', !v); this.applyTouchVisibility(); },
  heartSvg(fill) { // fill: 1, 0.5, 0
    const p = 'M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z';
    if (fill >= 1) return `<svg viewBox="0 0 24 24"><path d="${p}" fill="#ff2d7a" stroke="#ffd0e6" stroke-width="1"/></svg>`;
    if (fill > 0) return `<svg viewBox="0 0 24 24"><defs><clipPath id="hc"><rect x="0" y="0" width="12" height="24"/></clipPath></defs><path d="${p}" fill="#2a0f1e" stroke="#ff8fbf" stroke-width="1"/><path d="${p}" fill="#ff2d7a" clip-path="url(#hc)"/><path d="M12 7l-1.5 4 2 2-1.5 4" stroke="#ffd0e6" fill="none" stroke-width="1"/></svg>`;
    return `<svg viewBox="0 0 24 24"><path d="${p}" fill="#1a0a14" stroke="#7a3a5a" stroke-width="1"/><path d="M12 7l-1.5 4 2 2-1.5 4" stroke="#7a3a5a" fill="none" stroke-width="1.2"/></svg>`;
  },
  updateHud() {
    const s = this.game.s; if (!s) return;
    let h = ''; for (let i = 0; i < s.maxHearts; i++) { const f = Math.max(0, Math.min(1, s.hearts - i)); h += `<div class="h">${this.heartSvg(f)}</div>`; }
    $('#hearts').innerHTML = h; $('#lvl').textContent = '✦ ' + s.level; $('#syn b').textContent = s.syn; $('#bh b').textContent = s.brokenBank;
    $('#manaFill').style.width = (s.mana / s.maxMana * 100) + '%'; $('#manaTxt').textContent = Math.floor(s.mana);
    this.renderHotbar();
  },
  renderHotbar() {
    const s = this.game.s; const hb = $('#hotbar'); let html = '';
    for (let i = 0; i < 8; i++) { const c = s.hotbar[i]; const cd = c ? this.game.cdFrac(c) : 0; const ic = c ? (c === 'strike' ? WEAPONS[s.weapon].ic : CARDS[c].ic) : '';
      const extra = c === 'potion' ? `<small style="position:absolute;right:4px;bottom:1px;font-size:11px">${s.potions}</small>` : '';
      html += `<div class="slot ${c ? (cd <= 0 ? 'ready' : '') : 'empty'}" title="${c ? CARDS[c].name : 'empty'}"><span class="k">${i + 1}</span>${ic}${extra}<i class="cdm" style="--p:${(cd * 100).toFixed(0)}%"></i></div>`; }
    if (hb._last !== html) { hb.innerHTML = html; hb._last = html; }
    // touch skill buttons show hotbar slots 2,3,4,5 (slot 1 Strike is the big attack button)
    const slots = [2, 3, 4, 5]; Input.touchSkillSlots = slots;
    slots.forEach((n, i) => { const el = document.querySelector(`#touch .tctl[data-id=skill${i + 1}]`); if (!el) return; const c = s.hotbar[n - 1];
      el.querySelector('span').textContent = c ? CARDS[c].ic : ''; el.style.visibility = c ? '' : 'hidden'; el.querySelector('.cd').style.setProperty('--p', ((c ? this.game.cdFrac(c) : 0) * 100).toFixed(0) + '%'); });
    const wb = document.querySelector('#touch .tctl[data-id=weapon] span'); if (wb) wb.textContent = WEAPONS[s.weapon].ic;
  },
  updateMusic() { const t = Audio.current; $('#mTitle').textContent = '♪ ' + (t ? t.title : 'Music'); $('#mToggle').textContent = Audio.playing ? '❚❚' : '▶'; },
  objective(text, sub = 'OBJECTIVE') { $('#objective').innerHTML = text ? `<b>${sub}</b>${text}` : ''; this._obj = [text, sub]; },
  refreshPrompts() { if (this._obj) this.objective(...this._obj); if (this._prompt) this.prompt(this._prompt); if (this.game && this.game.hint) this.game.hint(); },
  prompt(html) { this._prompt = html; const el = $('#prompt'); if (!html) { el.classList.add('hidden'); return; } el.innerHTML = typeof html === 'function' ? html() : html; el.classList.remove('hidden'); },
  toast(t, ms = 2400) { const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = t; $('#toasts').appendChild(el); setTimeout(() => el.remove(), ms); },
  beat() { const b = $('#beat'); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); },
  boss(name, frac) { const bb = $('#bossbar'); if (name == null) { bb.classList.add('hidden'); return; } bb.classList.remove('hidden'); $('#bossName').textContent = name; $('#bossFill').style.width = (Math.max(0, frac) * 100) + '%'; },
  skillWheel(w) {
    const el = $('#skillwheel'); if (!w.open) { el.classList.add('hidden'); this.game.timeScale = 1; return; }
    this.game.timeScale = 0.25; el.classList.remove('hidden'); const s = this.game.s; let html = '';
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const c = s.hotbar[i]; html += `<div class="ws ${w.sel === i ? 'sel' : ''}" style="left:${160 + Math.sin(a) * 118}px;top:${160 - Math.cos(a) * 118}px">${c ? (c === 'strike' ? '⚔️' : CARDS[c].ic) : ''}</div>`; }
    const sc = w.sel >= 0 ? s.hotbar[w.sel] : null; html += `<div class="wl">${sc ? CARDS[sc].name : 'Pick a card'}</div>`; el.innerHTML = html;
  },
  // ---------- dialogue ----------
  say(name, text, cb, opts = {}) {
    const d = $('#dialog'); d.classList.remove('hidden'); $('#dName').textContent = name; this.dialogCb = cb; this._full = text; this.game.talking = true;
    const t = $('#dText'); t.textContent = ''; let i = 0; clearInterval(this.typing);
    this.typing = setInterval(() => { i += 2; t.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(this.typing); this.typing = null; } }, 18);
    $('#dNext').innerHTML = cb ? `${Input.glyph(Input.device === 'kbm' ? 'interact' : 'jump')} next` : '';
    clearTimeout(this._autoClose); if (!cb && opts.auto !== false) this._autoClose = setTimeout(() => { if (this._full === text) this.closeDialog(); }, opts.ms || Math.max(3500, text.length * 70));
  },
  advanceDialog() { if (this.typing) { clearInterval(this.typing); this.typing = null; $('#dText').textContent = this._full; return; } const cb = this.dialogCb; this.closeDialog(); cb && cb(); },
  closeDialog() { $('#dialog').classList.add('hidden'); this.dialogCb = null; this._full = null; this.game.talking = false; },
  dialogOpen() { return !$('#dialog').classList.contains('hidden') && !!this.dialogCb; },
  // ---------- cutscene overlay ----------
  letterbox(on) { $('#letterbox').classList.toggle('on', on); },
  csLine(name, text) { $('#csName').textContent = name || ''; const t = $('#csText'); t.textContent = ''; let i = 0; clearInterval(this._csType); this._csFull = text;
    this._csType = setInterval(() => { i += 2; t.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(this._csType); this._csType = null; } }, 22); },
  csFinish() { if (this._csType) { clearInterval(this._csType); this._csType = null; $('#csText').textContent = this._csFull; return false; } return true; },
  fade(on) { $('#fade').classList.toggle('on', on); },
  card(html, ms = 3000) { const c = $('#card'); c.innerHTML = html; c.classList.remove('hidden'); return new Promise(r => setTimeout(() => { c.classList.add('hidden'); r(); }, ms)); },
  // ---------- screens & modals ----------
  showScreen(id, on) { $('#' + id).classList.toggle('show', on); if (on) this._bindMenu($('#' + id)); },
  openModal(html, onBack) { const m = $('#modal'); $('#panel').innerHTML = html; m.classList.remove('hidden'); this.modalBack = onBack || (() => this.closeModal()); Input.uiOpen = true; Input.releaseLock(); this._bindMenu($('#panel')); },
  closeModal() { $('#modal').classList.add('hidden'); Input.uiOpen = this.game.state !== 'play'; this.modalBack = null; if (this.game.state === 'play' && !this.game.paused) Input.uiOpen = false; },
  modalOpen() { return !$('#modal').classList.contains('hidden'); },
  _bindMenu(root) { this._menuRoot = root; this.focusIdx = 0; this._focus(); },
  _focusables() { const r = this._menuRoot; if (!r) return []; return [...r.querySelectorAll('button:not([disabled]),select,input')].filter(e => e.offsetParent !== null); },
  _focus() { const f = this._focusables(); f.forEach(e => e.classList.remove('focus')); if (Input.device === 'kbm' || Input.device === 'touch') return; const e = f[this.focusIdx]; if (e) { e.classList.add('focus'); e.scrollIntoView({ block: 'nearest' }); } },
  // gamepad / keyboard menu navigation
  navUpdate() {
    const n = Input.padNav; if (!n || !this._menuRoot) return; const f = this._focusables(); if (!f.length) return;
    if (n.down || n.right && f[this.focusIdx]?.tagName !== 'INPUT' && f[this.focusIdx]?.tagName !== 'SELECT') { this.focusIdx = (this.focusIdx + 1) % f.length; this._focus(); Audio.sfx('ui'); }
    if (n.up) { this.focusIdx = (this.focusIdx - 1 + f.length) % f.length; this._focus(); Audio.sfx('ui'); }
    const cur = f[this.focusIdx];
    if (cur && (cur.tagName === 'INPUT' && cur.type === 'range') && (n.left || n.right)) { const st = +cur.step || 0.1; cur.value = +cur.value + (n.right ? st : -st); cur.dispatchEvent(new Event('input')); cur.dispatchEvent(new Event('change')); }
    if (cur && cur.tagName === 'SELECT' && (n.left || n.right)) { cur.selectedIndex = Math.max(0, Math.min(cur.options.length - 1, cur.selectedIndex + (n.right ? 1 : -1))); cur.dispatchEvent(new Event('change')); }
    if (n.ok && cur) { if (cur.tagName === 'BUTTON') { cur.click(); Audio.sfx('uiOk'); } else if (cur.type === 'checkbox') { cur.checked = !cur.checked; cur.dispatchEvent(new Event('change')); } }
    if (n.back) { if (this.modalOpen() && this.modalBack) this.modalBack(); else if (this.game.state === 'title') this.game.titleBack(); }
  },
  // ---------- settings ----------
  openSettings(back, tab = 'graphics') {
    const S = Store.settings; const t = tab;
    const sel = (k, opts) => `<select data-k="${k}">${opts.map(o => `<option value="${o}" ${String(S[k]) === String(o) ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
    const rng = (k, a, b, st) => `<input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}" value="${S[k]}">`;
    const chk = k => `<input type="checkbox" data-k="${k}" ${S[k] ? 'checked' : ''}>`;
    const row = (l, c) => `<div class="row"><span>${l}</span>${c}</div>`;
    let body = '';
    if (t === 'graphics') body = row('Graphics quality', sel('quality', ['AUTO', 'LOW', 'MEDIUM', 'HIGH', 'ULTRA'])) + row('Frame-rate target (auto quality)', sel('fpsTarget', ['AUTO', '30', '60'])) + row('Field of view', rng('fov', 60, 90, 1)) + row('Brightness', rng('brightness', 0.7, 1.4, 0.05)) + row('Camera shake', chk('shake')) + row('Reduce motion', chk('reduceMotion')) + `<p style="color:#bba7e8;font-size:14px">Quality changes apply fully after a reload.</p>`;
    if (t === 'camera') body = row('Mouse sensitivity', rng('sensMouse', 0.2, 3, 0.05)) + row('Controller sensitivity', rng('sensPad', 0.2, 3, 0.05)) + row('Touch sensitivity', rng('sensTouch', 0.2, 3, 0.05)) + row('Touch look inertia', rng('touchInertia', 0, 0.95, 0.05)) + row('Invert X', chk('invertX')) + row('Invert Y', chk('invertY')) + row('Auto-turn camera', sel('autoTurn', ['off', 'gentle', 'strong'])) + row('Aim-assist strength', rng('aimAssist', 0, 1, 0.05));
    if (t === 'controls') {
      body = row('Sprint (keyboard)', sel('sprintMode', ['hold', 'toggle'])) + row('Stick dead zone', rng('padDeadzone', 0.05, 0.35, 0.01)) + row('Stick response curve', rng('padCurve', 1, 3, 0.1)) + row('Vibration / rumble', chk('vibration'));
      body += `<h3>Keyboard &amp; mouse</h3>` + ACTIONS.map(a => row(ACTION_LABEL[a], `<button class="btn sm bind" data-bind="key:${a}">${(Input.keys[a] || []).map(Input.keyName).join(' / ') || '—'}</button>`)).join('');
      body += `<h3>Controller (${Input.padType === 'ps' ? 'PlayStation' : 'Xbox'} layout)</h3>` + Object.keys(DEFAULT_PAD).map(a => row(PAD_LABEL[a] || a, `<button class="btn sm bind" data-bind="pad:${a}">${Input.padName(Input.pad[a])}</button>`)).join('')
        + row('Hotbar 1-4 / 5-8', `<span>${Input.padType === 'ps' ? 'hold R2 / L2' : 'hold RT / LT'} + face buttons</span>`) + row('Lock-on / switch target', `<span>${Input.padType === 'ps' ? 'R3' : 'RS'} tap · flick right stick</span>`);
      body += `<div class="row"><span></span><button class="btn sm" id="resetBinds">Reset all bindings</button></div>`;
    }
    if (t === 'touch') body = row('Button size', rng('buttonSize', 0.7, 1.6, 0.05)) + row('HUD scale', rng('uiScale', 0.8, 1.4, 0.05)) + `<div class="row"><span>Move, resize and fade every touch button</span><button class="btn sm primary" id="openHudEd">Open HUD editor</button></div>`;
    if (t === 'audio') body = row('Master', rng('master', 0, 1, 0.05)) + row('Music', rng('music', 0, 1, 0.05)) + row('Sound effects', rng('sfx', 0, 1, 0.05)) + row('Subtitles', chk('subtitles')) + row('Subtitle size', rng('subScale', 0.8, 1.6, 0.05));
    const tabs = ['graphics', 'camera', 'controls', 'touch', 'audio'].map(k => `<button class="btn ${k === t ? 'active' : ''}" data-tab="${k}">${k}</button>`).join('');
    this.openModal(`<h2>SETTINGS</h2><div class="tabs">${tabs}</div>${body}<div class="row"><button class="btn sm" id="defaults">Restore defaults</button><button class="btn sm primary" id="sBack">Back</button></div>`, back);
    const P = $('#panel');
    P.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => this.openSettings(back, b.dataset.tab));
    P.querySelectorAll('[data-k]').forEach(el => { const k = el.dataset.k; const upd = () => { S[k] = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' ? el.value : +el.value; Store.saveSettings(); this.applySettingsCss(); Audio.applyVolumes(); this.game.onSettings && this.game.onSettings(k); }; el.oninput = upd; el.onchange = upd; });
    P.querySelectorAll('[data-bind]').forEach(b => b.onclick = () => { const [kind, a] = b.dataset.bind.split(':'); b.textContent = kind === 'key' ? 'press a key…' : 'press a button…'; Input.startRebind(kind, a, () => this.openSettings(back, 'controls')); });
    const rb = $('#resetBinds'); if (rb) rb.onclick = () => { Input.resetBinds(); this.openSettings(back, 'controls'); };
    const he = $('#openHudEd'); if (he) he.onclick = () => this.openHudEditor();
    $('#defaults').onclick = () => { Object.assign(S, DEFAULT_SETTINGS); Store.saveSettings(); this.applySettingsCss(); Audio.applyVolumes(); this.openSettings(back, t); };
    $('#sBack').onclick = () => back();
  },
  // ---------- codes ----------
  openCodes(onSubmit, back, pauseOnly = false) {
    const keys = 'QWERTYUIOPASDFGHJKL ZXCVBNM123456789'.split('');
    const kb = keys.map(k => `<button data-key="${k}">${k === ' ' ? '␣' : k}</button>`).join('') + `<button data-key="DEL">⌫</button>`;
    this.openModal(`<h2>✦ CODES</h2><p style="color:#bba7e8">${pauseOnly ? 'Only MESS works here.' : 'Case and spaces don\'t matter.'}</p><input type="text" id="codeIn" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="24">
      <div class="kbd">${kb}</div><div id="codeMsg" style="min-height:26px;margin-top:10px;font-weight:700"></div><div class="row"><button class="btn sm" id="cBack">Back</button><button class="btn sm primary" id="cGo">Enter code</button></div>`, back);
    const inp = $('#codeIn'); if (Input.device === 'kbm') setTimeout(() => inp.focus(), 50);
    $('#panel').querySelectorAll('[data-key]').forEach(b => b.onclick = () => { const k = b.dataset.key; inp.value = k === 'DEL' ? inp.value.slice(0, -1) : inp.value + k; });
    const go = () => { const msg = onSubmit(inp.value); $('#codeMsg').innerHTML = msg; inp.value = ''; };
    $('#cGo').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); e.stopPropagation(); }; $('#cBack').onclick = () => back();
  },
  // ---------- merchant ----------
  openMerchant(tab = 'trade') {
    const g = this.game, s = g.s; let body = '';
    const it = (ic, name, desc, btn, dis) => `<div class="item"><div class="ic">${ic}</div><div class="nm"><b>${name}</b><small>${desc}</small></div>${btn ? `<button class="btn sm ${dis ? '' : 'primary'}" ${dis ? 'disabled' : ''} data-buy="${btn}">${btn.split(':')[2] || 'Buy'}</button>` : ''}</div>`;
    if (tab === 'trade') { const batches = Math.floor(s.brokenBank / 10);
      body = it('💔', `Broken hearts: ${s.brokenBank}`, '10 💔 = 1 SYN. They still count toward your journal total.', 'trade:one:Trade 10', batches < 1) + it('💔', 'Trade every full batch', `${batches} batch(es) → ${batches} SYN`, 'trade:all:Trade all', batches < 1); }
    if (tab === 'items') body = it('🧪', 'Heart Potion', 'Mends 2 hearts · 2 SYN', 'item:potion:Buy', s.syn < 2) + it('🎶', 'Healing Note card', 'Mends 1 heart, no potion · 6 SYN', 'card:healnote:Buy', s.syn < 6 || s.cards.includes('healnote')) + it('⏩', 'Speed Tempo card', '+50% speed for 6 s · 8 SYN', 'card:speed:Buy', s.syn < 8 || s.cards.includes('speed')) + it('🔊', 'Bass Drop card', 'Huge purple ring · 12 SYN', 'card:bassdrop:Buy', s.syn < 12 || s.cards.includes('bassdrop'));
    if (tab === 'weapons') body = Object.entries(WEAPONS).map(([k, w]) => { const lv = s.weapons[k]; if (lv) { const cost = lv * 3; return it(w.ic, `${w.name} · Lv ${lv}`, `Damage ${Math.round(w.dmg * Math.pow(1.16, lv - 1))} · upgrade ${cost} SYN (max Lv 10)`, `upg:${k}:Upgrade`, s.syn < cost || lv >= 10) + (s.weapon !== k ? it('', '', '', `equip:${k}:Equip`) : ''); }
      return it(w.ic, w.name, `${w.kind === 'ranged' ? 'Ranged star shots' : 'Melee'} · ${w.price} SYN`, `wbuy:${k}:Buy`, s.syn < w.price); }).join('');
    if (tab === 'armor') { const lv = s.hoodie; body = it('🧥', `Neon Hoodie · Lv ${lv}`, `+${(lv * 5.5).toFixed(1)}% block · +1 max heart at Lv 4, 7, 10 · upgrade ${lv * 4} SYN`, 'hood:x:Upgrade', s.syn < lv * 4 || lv >= 10); }
    if (tab === 'store') body = `<p>The premium 🛒 STORE (SYN packs, mounts, outfits) opens in a later build. It shares one wallet with <b>lilsynn.com/game/shop</b>. Everything in the story can be earned in play.</p>`;
    const tabs = ['trade', 'items', 'weapons', 'armor', 'store'].map(k => `<button class="btn ${k === tab ? 'active' : ''}" data-tab="${k}">${k === 'store' ? '🛒 store' : k}</button>`).join('');
    this.openModal(`<h2>THE MERCHANT</h2><p style="color:#d8c7ff;margin-top:-4px">“Broken hearts are heavy. I turn them into SYN.” · You have <span class="coin"></span><b>${s.syn}</b> SYN · 💔 ${s.brokenBank}</p><div class="tabs">${tabs}</div>${body}<div class="row"><span></span><button class="btn sm primary" id="mBack">Leave</button></div>`, () => { this.closeModal(); g.resume(); });
    const P = $('#panel'); P.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => this.openMerchant(b.dataset.tab));
    P.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { g.merchantAction(b.dataset.buy); this.openMerchant(tab); });
    $('#mBack').onclick = () => { this.closeModal(); g.resume(); };
  },
  // ---------- journal ----------
  openJournal() {
    const g = this.game, s = g.s;
    const quests = g.questLines();
    this.openModal(`<h2>📖 JOURNAL</h2><div class="tabs"><button class="btn active">Quests</button></div>
      <div class="item"><div class="ic">✦</div><div class="nm"><b>Adventurer level ${s.level}</b><small>${s.xp} XP · next level at ${g.xpNeeded()}</small></div></div>
      <div class="item"><div class="ic">💔</div><div class="nm"><b>Broken hearts: ${s.brokenTotal} / ${g.heartsInGame()}</b><small>Every piece of what was broken. You need them all for the end.</small></div></div>
      ${quests.map(q => `<div class="item"><div class="ic">${q.done ? '✔' : '•'}</div><div class="nm"><b>${esc(q.t)}</b><small>${esc(q.d || '')}</small></div></div>`).join('')}
      <h3>Backpack</h3><div class="item"><div class="ic">🧪</div><div class="nm"><b>Heart Potions × ${s.potions}</b></div></div>
      ${s.flags.cello ? '<div class="item"><div class="ic">🎻</div><div class="nm"><b>The Pink Cello</b><small>Secondary weapon · area at 30% of attack · 10-minute cooldown</small></div></div>' : ''}
      ${s.flags.bowKept ? '<div class="item"><div class="ic">🎀</div><div class="nm"><b>The yellow bow</b><small>She lost it chasing the duck. Keep it safe.</small></div></div>' : ''}
      <div class="row"><span></span><button class="btn sm primary" id="jBack">Close</button></div>`, () => { this.closeModal(); g.resume(); });
    $('#jBack').onclick = () => { this.closeModal(); g.resume(); };
  },
  // ---------- cards & gear ----------
  openCards() {
    const g = this.game, s = g.s; let pick = null;
    const draw = () => {
      const slots = s.hotbar.map((c, i) => `<button class="btn sm" data-slot="${i}" style="min-width:64px">${i + 1}<br>${c ? (c === 'strike' ? '⚔️' : CARDS[c].ic) : '·'}</button>`).join('');
      const cards = s.cards.map(c => `<button class="btn sm ${pick === c ? 'active' : ''}" data-card="${c}">${CARDS[c].ic} ${CARDS[c].name}</button>`).join(' ');
      const weps = Object.keys(s.weapons).map(k => `<button class="btn sm ${s.weapon === k ? 'active' : ''}" data-wep="${k}">${WEAPONS[k].ic} ${WEAPONS[k].name} Lv ${s.weapons[k]}</button>`).join(' ');
      this.openModal(`<h2>CARDS &amp; GEAR</h2><h3>Weapon</h3><div class="tabs">${weps}</div><h3>Your cards</h3><p style="color:#bba7e8;font-size:14px">Pick a card, then a slot. Pick a slot with no card chosen to clear it. Strike can't be removed.</p><div class="tabs">${cards}</div><h3>Attack bar</h3><div class="tabs">${slots}</div>
        <h3>Gear</h3><div class="item"><div class="ic">🧥</div><div class="nm"><b>Neon Hoodie · Lv ${s.hoodie}</b><small>Look never changes: gear changes stats only.</small></div></div><div class="row"><span></span><button class="btn sm primary" id="cgBack">Close</button></div>`, () => { this.closeModal(); g.resume(); });
      const P = $('#panel');
      P.querySelectorAll('[data-card]').forEach(b => b.onclick = () => { pick = b.dataset.card; draw(); });
      P.querySelectorAll('[data-wep]').forEach(b => b.onclick = () => { g.equipWeapon(b.dataset.wep); draw(); });
      P.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { const i = +b.dataset.slot; if (s.hotbar[i] === 'strike' && pick !== 'strike') { this.toast("Strike can't be removed"); return; }
        if (pick) { const prev = s.hotbar.indexOf(pick); if (prev >= 0) s.hotbar[prev] = null; s.hotbar[i] = pick; g.onHotbarChanged(pick); } else s.hotbar[i] = null; pick = null; draw(); this.renderHotbar(); });
      $('#cgBack').onclick = () => { this.closeModal(); g.resume(); };
    };
    draw();
  },
};
