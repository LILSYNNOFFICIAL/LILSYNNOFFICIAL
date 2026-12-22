// Music streams from LIL SYNN's public Drive folder (never stored in the repo). SFX are synthesized.
import { Store } from './save.js';

export const Audio = {
  ctx: null, el: null, list: null, bag: [], current: null, playing: false, started: false, repeatId: null,
  analyser: null, data: null, beat: { last: 0, interval: 0.5, onsets: [], energyAvg: 0, phaseT: 0 }, corsOK: true,
  musicGain: null, sfxGain: null, master: null, duck: 1, onTrack: null, endingMode: false, history: [], fixedId: null, heard: new Set(),

  // Fast start (owner 2026-12-04): index.html starts fetching tracklist.json and buffering the title song on page load
  // (window.__rthMusic, preload='auto', preconnect to the relay), long before the first tap. Up to two <audio> elements:
  // the playing one and a primed spare (the title on load; the credits song once the title is playing), swapped instantly.
  els: [],
  async loadList() {
    const pm = window.__rthMusic; let r = null;
    if (pm) { try { r = await pm; } catch (e) { r = null; } }
    if (r && r.list) { this.list = r.list; if (r.el) this._adopt(r.el, r.id); }
    else {
      try { this.list = await (await fetch('tracklist.json', { cache: 'no-cache' })).json(); }
      catch (e) { console.warn('tracklist missing', e); this.list = { tracks: [] }; }
      if (this.list.titleTrackId) this.prime(this.list.titleTrackId);
    }
  },
  url(id) { return (this.list.streamUrlTemplate || 'https://drive.usercontent.google.com/download?id={id}&export=download').replace('{id}', id); },
  _mkEl() { const el = new window.Audio(); el.crossOrigin = 'anonymous'; el.preload = 'auto'; return this._adopt(el, null); },
  _adopt(el, id) {
    if (this.els.includes(el)) return el; el._id = id; this.els.push(el);
    // owner 2026-12-04: a finished song never repeats (training and last level included); it moves on to a random song. Only the title-screen song and the credits song loop. JUNE23 Song Selector still repeats the chosen song.
    el.addEventListener('ended', () => { if (el !== this.el) return; const c = this.current, L = this.list || {}; if (c) this.heard.add(c.id);
      if (c && c.id === L.trainingTrackId && this.onTrainHeard) { try { this.onTrainHeard(); } catch (e) {} } // owner 2026-12-09: training song plays once per save, then random songs forever
      if (this.creditsOn || (c && c.id === L.titleTrackId && this.fixedId === L.titleTrackId)) { this.playId(c.id, true); return; }
      if (this.repeatId) { this.playId(this.repeatId, true); return; }
      this._unfix(); this.next(true); });
    el.addEventListener('error', () => { if (el !== this.el) { el._id = null; return; } console.warn('music stream error; skipping'); el._id = null; this._errCount = (this._errCount || 0) + 1; if (this._errCount < 5) setTimeout(() => this.next(true), 800); });
    el.addEventListener('playing', () => { if (el !== this.el) return; this._errCount = 0; if (this.list && el._id === this.list.titleTrackId) this._primeCreditsSoon(); });
    el.addEventListener('canplaythrough', () => { if (this.list && el._id === this.list.titleTrackId) this._primeCreditsSoon(); });
    this._attach(el); return el;
  },
  _attach(el) { if (!this.ctx || !this.analyser || el._srcNode) return; try { el._srcNode = this.ctx.createMediaElementSource(el); el._srcNode.connect(this.analyser); } catch (e) { this.corsOK = false; } },
  // buffer a song in the spare element so it starts the instant it is asked for
  prime(id) {
    if (!id || !this.list) return; if (this.els.some(e => e._id === id)) return;
    let el = this.els.find(e => e !== this.el); if (!el) { if (this.els.length >= 2) return; el = this._mkEl(); }
    el._id = id; el.src = this.url(id); try { el.load(); } catch (e) {}
  },
  _primeCreditsSoon() { if (this._credPrimed || !this.list) return; this._credPrimed = true; const id = this.list.creditsTrackId || this.list.endingTrackId; setTimeout(() => this.prime(id), 3000); },

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = window.__rthAC || new AC(); if (this.ctx.state === 'suspended') this.ctx.resume();   // adopt the context unlocked by PLAY NOW (js/intro.js)
    this.master = this.ctx.createGain(); this.master.connect(this.ctx.destination);
    this.sfxGain = this.ctx.createGain(); this.sfxGain.connect(this.master);
    this.musicGain = this.ctx.createGain(); this.musicGain.connect(this.master);
    this.applyVolumes();
    try { this.analyser = this.ctx.createAnalyser(); this.analyser.fftSize = 1024; this.data = new Uint8Array(this.analyser.frequencyBinCount); this.analyser.connect(this.musicGain); } catch (e) { this.corsOK = false; }
    const tid = this.list && this.list.titleTrackId;
    this.el = this.els.find(e => tid && e._id === tid) || this.els[0] || this._mkEl();
    this.els.forEach(e => this._attach(e));
  },
  applyVolumes() {
    const S = Store.settings; if (!this.ctx) return;
    this.master.gain.value = S.master; this.sfxGain.gain.value = S.sfx; this.musicGain.gain.value = S.music * this.duck;
  },
  setDuck(v) { this.duck = v; if (this.musicGain) this.musicGain.gain.setTargetAtTime(Store.settings.music * v, this.ctx.currentTime, 0.4); },

  start(openingFirst = true) {
    if (!this.list || !this.list.tracks.length || this.started) return;
    this.started = true;
    const sel = Store.codes.toggles.songRepeat;
    if (sel) { this.repeatId = sel; return this.playId(sel); }
    if (this.fixedId) return this.playId(this.fixedId, true);
    if (openingFirst && this.list.openingTrackId) return this.playId(this.list.openingTrackId);
    this.next();
  },
  // random rotation: every track except the ones reserved for training, the last level and the credits
  reserved() { const L = this.list; return new Set([L.endingTrackId, L.trainingTrackId, L.titleTrackId, L.finaleTrackId, L.creditsTrackId].filter(Boolean)); },   // README 208: credits song (Rescue You) kept out of the rotation too, per the owner rules ('all else random')
  // ACOUSTIC mode (code ACOUSTIC, a toggle; README 160, Hark's design on the owner's word): the random rotation plays only the
  // ACOUSTIC folder (Black Glass, Don't Say It, Heavy, Home, Rescue You acoustic versions) and the synth SFX soften (no square / saw)
  pool() { const r = this.reserved(); const all = this.list.tracks.filter(t => !r.has(t.id)); if (!this.acoustic) return all; const ac = all.filter(t => /acoustic/i.test(t.folder || '') || /acoustic/i.test(t.title || '')); return ac.length >= 2 ? ac : all; },
  setAcoustic(on) { on = !!on; if (this.acoustic === on) return; this.acoustic = on; this.bag = [];
    const c = this.current; if (this.el && this.playing && c && !this.fixedId && !this.creditsOn && !this.locked() && on && !this.pool().some(t => t.id === c.id)) this.next(true); },
  // a level that owns its song (training, last level): plays it once (back/next locked until it ends), then the random rotation takes over
  setFixed(id) { if (!id || this.fixedId === id) return; this.fixedId = id; this.endingMode = false; if (this.el) this.playId(id, true); },
  clearFixed() { if (!this.fixedId) return; this.fixedId = null; if (this.el) this.next(); },
  // training song and last-level song cannot be skipped or rewound until they have played through once (owner 2026-12-04)
  mustFinish() { const c = this.current, L = this.list; return !!(c && L && (c.id === L.trainingTrackId || c.id === L.endingTrackId) && !this.heard.has(c.id)); },
  locked() { return !!this.creditsOn || this.mustFinish(); },
  // the player may skip or go back on any other in-game song (owner 2026-12-04): skipping a level's own song (after it played once) drops into the random rotation
  _unfix() { this.fixedId = null; this.endingMode = false; },
  // title screen: After The Cello, looped, before the game starts
  playTitle() { if (!this.el || !this.list || !this.list.titleTrackId || this.started) return; this.fixedId = this.list.titleTrackId;
    // already playing from the coming-soon/access gate (index.html): keep going, no restart
    if (this.el._id === this.fixedId && !this.el.paused) { this.current = this.list.tracks.find(x => x.id === this.fixedId) || this.current; this.playing = true; return; }
    if (!this.current || this.current.id !== this.fixedId) this.playId(this.fixedId, true); },
  leaveTitle() { this.els.forEach(e => { e.loop = false; }); if (this.list && this.fixedId && this.fixedId === this.list.titleTrackId) { this.fixedId = null; if (this.el) this.el.pause(); this.current = null; } },
  // pause menu is silent
  silence(on) { if (!this.el) return; if (on) { if (this._silenced) return; this._silenced = true; this._wasPlaying = !this.el.paused; this.el.pause(); }
    else { if (!this._silenced) return; this._silenced = false; if (this._wasPlaying) this.el.play().catch(() => {}); } },
  prev() {
    if (!this.el || this.locked()) return; this._unfix();
    if (this.el.currentTime > 4 || !this.history.length) { this.el.currentTime = 0; this.el.play().catch(() => {}); this.playing = true; return; }
    const tr = this.list && this.list.trainingTrackId; this.history = this.history.filter(h => h !== tr); if (!this.history.length) { this.el.currentTime = 0; this.el.play().catch(() => {}); this.playing = true; return; } const id = this.history.pop(); if (this.current) this.bag.push(this.current.id); this.playId(id, true);
  },
  next(auto) {
    if (this.locked()) return; if (!auto) this._unfix();
    if (this.repeatId) return this.playId(this.repeatId);
    if (!this.bag.length) {
      this.bag = this.pool().map(t => t.id);
      for (let i = this.bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]]; }
      if (this.current && this.bag[this.bag.length - 1] === this.current.id) this.bag.unshift(this.bag.pop());
    }
    this.playId(this.bag.pop());
  },
  playId(id, noHistory) {
    if (!this.el) return;
    const t = this.list.tracks.find(x => x.id === id); if (!t) return this.locked() ? null : this.next(true);
    if (!noHistory && this.current && this.current.id !== id) { this.history.push(this.current.id); if (this.history.length > 50) this.history.shift(); }
    this.current = t;
    // 2026-12-14 owner: songs were repeating forever. The title element arrives with loop=true from index.html / intro.js (title screen loop);
    // it is reused for every in-game song, so 'ended' never fired and the rotation never moved on. Looping is handled by the 'ended' handler only.
    this.els.forEach(e => { e.loop = false; });
    if (this.list && id === this.list.trainingTrackId && this.onTrainHeard) { try { this.onTrainHeard(); } catch (e) {} }   // 2026-12-12: once per save, counted when it starts
    if (this.el._id === id) { try { this.el.currentTime = 0; } catch (e) {} } // same song (loop / title): no reload
    else { const sp = this.els.find(e => e !== this.el && e._id === id);
      if (sp) { this.el.pause(); this.el = sp; this._attach(sp); try { sp.currentTime = 0; } catch (e) {} } // primed spare: instant
      else { this.el._id = id; this.el.src = this.url(id); } }
    const p = this.el.play(); if (p && p.catch) p.catch(e => console.warn('music play blocked', e.message));
    this.playing = true; this.beat.onsets = []; this.beat.interval = 0.5;
    this.onTrack && this.onTrack(t);
  },
  // last level: Rescue You (Acoustic), plays once then random. Credits: Rescue You (the original), loops. Neither enters the rotation.
  playEnding() { this.fixedId = null; this.endingMode = true; this.playId(this.list.endingTrackId, true); },
  playCredits() { this._preCredits = { fixed: this.fixedId, ending: this.endingMode, id: this.current && this.current.id, t: this.el ? this.el.currentTime : 0 };
    this.fixedId = null; this.endingMode = true; this.creditsOn = true; this.playId(this.list.creditsTrackId || this.list.endingTrackId, true); },
  endCredits() { this.creditsOn = false; const p = this._preCredits; this._preCredits = null; if (!p) return; this.endingMode = p.ending; this.fixedId = p.fixed;
    if (p.id) { this.playId(p.id, true); const t = p.t, el = this.el; if (el.readyState >= 1) { try { el.currentTime = t; } catch (e) {} } else el.addEventListener('loadedmetadata', () => { try { el.currentTime = t; } catch (e) {} }, { once: true }); } else { this.el.pause(); this.playing = false; this.current = null; } },
  toggle() { if (!this.el) return; if (this.el.paused) { this.el.play().catch(() => {}); this.playing = true; } else { this.el.pause(); this.playing = false; } },
  replay() { if (this.el) { this.el.currentTime = 0; this.el.play().catch(() => {}); } },

  // simple onset-based beat tracker on the music's low band
  update(dt) {
    const b = this.beat; b.phaseT += dt;
    if (!this.analyser || !this.playing) { if (b.phaseT > b.interval) { b.phaseT = 0; b.last = performance.now() / 1000; this.onBeat && this.onBeat(); } return; }
    this.analyser.getByteFrequencyData(this.data);
    let e = 0; for (let i = 1; i < 10; i++) e += this.data[i]; e /= 9;
    const now = performance.now() / 1000;
    if (e > b.energyAvg * 1.18 && e > 60 && now - b.last > 0.28) {
      if (b.last) { const iv = now - b.last; if (iv > 0.3 && iv < 1.0) { b.onsets.push(iv); if (b.onsets.length > 16) b.onsets.shift(); const s = [...b.onsets].sort(); b.interval = s[s.length >> 1]; } }
      b.last = now; b.phaseT = 0; this.onBeat && this.onBeat();
    } else if (b.phaseT > b.interval * 1.02) { b.phaseT = 0; b.last = now; this.onBeat && this.onBeat(); }
    b.energyAvg = b.energyAvg * 0.92 + e * 0.08;
  },
  onBeatNow() { const b = this.beat; const ph = (performance.now() / 1000 - b.last); return ph < 0.11 || (b.interval - ph) < 0.09; },

  // ---------- SFX (synthesized, no files) ----------
  tone({ f = 440, f2 = null, type = 'sine', t = 0.15, v = 0.3, a = 0.005, delay = 0, noise = false, q = 1, filt = null }) {
    if (!this.ctx) return; const c = this.ctx, now = c.currentTime + delay;
    const g = c.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(v, now + a); g.gain.exponentialRampToValueAtTime(0.0001, now + t);
    let src;
    if (noise) { const buf = c.createBuffer(1, c.sampleRate * t, c.sampleRate); const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; src = c.createBufferSource(); src.buffer = buf; }
    else { src = c.createOscillator(); src.type = this.acoustic && (type === 'square' || type === 'sawtooth') ? 'triangle' : type; src.frequency.setValueAtTime(f, now); if (f2) src.frequency.exponentialRampToValueAtTime(f2, now + t); }
    let node = src;
    if (filt) { const bq = c.createBiquadFilter(); bq.type = filt; bq.frequency.value = f; bq.Q.value = q; node.connect(bq); node = bq; }
    node.connect(g); g.connect(this.sfxGain); src.start(now); src.stop(now + t + 0.05);
  },
  sfx(name) {
    switch (name) {
      case 'hit': this.tone({ f: 180, f2: 60, type: 'square', t: 0.12, v: 0.25 }); this.tone({ noise: true, f: 1800, filt: 'bandpass', t: 0.08, v: 0.25 }); break;
      case 'hitBig': this.tone({ f: 120, f2: 40, type: 'sawtooth', t: 0.25, v: 0.35 }); this.tone({ noise: true, f: 900, filt: 'lowpass', t: 0.2, v: 0.35 }); break;
      case 'swing': this.tone({ noise: true, f: 2500, filt: 'bandpass', q: 0.8, t: 0.12, v: 0.15 }); break;
      case 'bonk': this.tone({ f: 520, f2: 180, type: 'triangle', t: 0.18, v: 0.35 }); break;
      case 'pickup': [784, 1047, 1319].forEach((f, i) => this.tone({ f, type: 'triangle', t: 0.18, v: 0.18, delay: i * 0.05 })); break;
      case 'heart': [659, 880, 1175].forEach((f, i) => this.tone({ f, type: 'sine', t: 0.3, v: 0.2, delay: i * 0.06 })); break;
      case 'mana': [523, 659, 784, 1047].forEach((f, i) => this.tone({ f, type: 'sine', t: 0.35, v: 0.12, delay: i * 0.04 })); break;
      case 'coin': this.tone({ f: 1568, type: 'square', t: 0.08, v: 0.1 }); this.tone({ f: 2093, type: 'square', t: 0.2, v: 0.1, delay: 0.07 }); break;
      case 'dash': this.tone({ noise: true, f: 1200, filt: 'bandpass', q: 0.6, t: 0.22, v: 0.2 }); break;
      case 'jump': this.tone({ f: 330, f2: 520, type: 'sine', t: 0.12, v: 0.12 }); break;
      case 'land': this.tone({ noise: true, f: 400, filt: 'lowpass', t: 0.1, v: 0.18 }); break;
      case 'drum': this.tone({ f: 150, f2: 50, type: 'sine', t: 0.3, v: 0.5 }); this.tone({ noise: true, f: 300, filt: 'lowpass', t: 0.1, v: 0.2 }); break;
      case 'bell': [880, 1320, 1760].forEach((f, i) => this.tone({ f, type: 'sine', t: 1.4 - i * 0.3, v: 0.16 / (i + 1) })); break;
      case 'shock': this.tone({ f: 90, f2: 40, type: 'sawtooth', t: 0.4, v: 0.3 }); [523, 784].forEach((f, i) => this.tone({ f, type: 'triangle', t: 0.4, v: 0.1, delay: i * .05 })); break;
      case 'note': this.tone({ f: 880 + Math.random() * 400, type: 'triangle', t: 0.25, v: 0.14 }); break;
      case 'hurt': this.tone({ f: 300, f2: 120, type: 'sawtooth', t: 0.25, v: 0.25 }); break;
      case 'ui': this.tone({ f: 1046, type: 'sine', t: 0.06, v: 0.08 }); break;
      case 'uiOk': this.tone({ f: 784, type: 'sine', t: 0.08, v: 0.1 }); this.tone({ f: 1175, type: 'sine', t: 0.12, v: 0.1, delay: .05 }); break;
      case 'chest': [392, 523, 659, 784, 1047].forEach((f, i) => this.tone({ f, type: 'triangle', t: 0.4, v: 0.14, delay: i * 0.07 })); break;
      case 'levelup': [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone({ f, type: 'square', t: 0.3, v: 0.08, delay: i * 0.08 })); break;
      case 'cello': [196, 247, 294, 392].forEach((f, i) => this.tone({ f, type: 'sawtooth', filt: 'lowpass', q: 2, t: 1.6, v: 0.12, delay: i * 0.25, a: 0.2 })); break;
      case 'portal': this.tone({ f: 80, f2: 300, type: 'sawtooth', filt: 'lowpass', t: 2.5, v: 0.2, a: 0.6 }); break;
      case 'boom': this.tone({ f: 70, f2: 30, type: 'sine', t: 0.8, v: 0.5 }); this.tone({ noise: true, f: 300, filt: 'lowpass', t: 0.6, v: 0.3 }); break;
      case 'warn': this.tone({ f: 440, type: 'square', t: 0.08, v: 0.06 }); break;
      case 'zap': this.tone({ noise: true, f: 4200, filt: 'highpass', t: 0.18, v: 0.22 }); this.tone({ f: 1800, f2: 220, type: 'sawtooth', t: 0.2, v: 0.12 }); break;
      case 'thunder': this.tone({ noise: true, f: 260, filt: 'lowpass', t: 1.1, v: 0.4, a: 0.02 }); this.tone({ f: 60, f2: 28, type: 'sine', t: 0.9, v: 0.4 }); break;
      case 'meow': this.tone({ f: 700, f2: 500, type: 'triangle', t: 0.35, v: 0.12 }); break;
      case 'hiss': this.tone({ noise: true, f: 3000, filt: 'highpass', t: 0.5, v: 0.1 }); break;
      case 'quack': this.tone({ f: 420, f2: 300, type: 'sawtooth', filt: 'bandpass', q: 3, t: 0.15, v: 0.2 }); break;
    }
  },
};
