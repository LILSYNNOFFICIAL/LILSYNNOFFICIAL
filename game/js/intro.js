// ROAD TO HER · start sequence (owner 2026-12-05 1:26 AM + 1:29 AM + 1:32 AM PT). Classic script (not a module), loaded
// before the access gate in index.html. Order on every load:
//   1. PLAY NOW screen (owner's gold lettering on black). Nothing else shows. Click / tap / Enter / Space = the user
//      gesture: the intro video starts WITH SOUND inside that handler, and the title song + an AudioContext are
//      unlocked in the same gesture (window.__rthAC is adopted by js/audio.js).
//   2. Intro video (owner's INTRO.mp4, hosted on Supabase Storage because it carries music; never in the repo).
//      Skip button always. Rare case play() still rejects: plays muted and unmutes on the first touch/key anywhere.
//   3. Animated main-menu background (owner's art, WebGL loop, see TBG below) + header on top + the access-code box.
//      After the code, the same background + header stay and the title menu loads in over them.
// Toggle: INTRO_EVERY_LOAD (owner said "upon game load" = every load). false = once per browser tab session.
(function () {
  'use strict';
  var INTRO_EVERY_LOAD = true;
  var VIDEO_URL = 'https://hmhyfzwxvghagmkqlquh.supabase.co/storage/v1/object/public/game-media/rth-intro-1080.mp4';
  var BASE = (document.querySelector('base') || {}).href || location.href;
  var A = function (p) { return new URL(p, BASE).href; };
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isFF = /firefox/i.test(navigator.userAgent);
  var api = window.RTH_intro = { done: false, tbg: null };
  var doneR; api.finished = new Promise(function (r) { doneR = r; });

  // a reload made by the game itself (lost GPU context, ROSIE code switch) goes straight back in: no PLAY NOW / intro
  var auto = null; try { auto = sessionStorage.getItem('rth_autostart'); } catch (e) {}
  var seen = false; try { seen = !INTRO_EVERY_LOAD && sessionStorage.getItem('rth_intro_seen') === '1'; } catch (e) {}
  var skipIntro = !!auto || seen || /[?&]nointro\b/.test(location.search);

  // ---------------------------------------------------------------- DOM
  var css = document.createElement('style');
  css.textContent = [
    '#rthPlay,#rthIntro{position:fixed;inset:0;z-index:200000;background:#000;display:flex;align-items:center;justify-content:center}',
    '#rthPlay{flex-direction:column;gap:clamp(10px,3vh,26px)}',
    '#rthPlayBtn{position:relative;display:block;border:0;padding:clamp(10px,2.4vh,22px) clamp(14px,3vw,30px);margin:0;background:transparent;cursor:pointer;border-radius:28px;outline:none;-webkit-tap-highlight-color:transparent;',
    '  width:min(560px,78vw);transition:transform .35s cubic-bezier(.2,.8,.2,1),filter .35s;filter:drop-shadow(0 0 10px rgba(255,190,70,.28)) drop-shadow(0 0 26px rgba(255,0,143,.16))}',
    '@media (max-height:480px){#rthPlayBtn{width:min(460px,62vw)}}',
    '@media (orientation:portrait){#rthPlayBtn{width:min(560px,86vw)}}',
    '#rthPlayBtn img{display:block;width:100%;height:auto;pointer-events:none;user-select:none;-webkit-user-drag:none}',
    '#rthPlayBtn:before{content:"";position:absolute;inset:8% 4%;border-radius:999px;background:radial-gradient(ellipse at 50% 55%,rgba(255,196,80,.22),rgba(255,0,143,.08) 55%,transparent 72%);opacity:.55;transition:opacity .35s;pointer-events:none}',
    '#rthPlayBtn:hover,#rthPlayBtn:focus-visible{transform:scale(1.045);filter:drop-shadow(0 0 14px rgba(255,200,90,.55)) drop-shadow(0 0 34px rgba(255,0,143,.3))}',
    '#rthPlayBtn:hover:before,#rthPlayBtn:focus-visible:before{opacity:1}',
    '#rthPlayBtn:active,#rthPlayBtn.press{transform:scale(.97);filter:drop-shadow(0 0 20px rgba(255,210,110,.75)) drop-shadow(0 0 40px rgba(255,0,143,.4));transition-duration:.08s}',
    '#rthPlay .rp-sub{font:600 12px/1 Rajdhani,system-ui,sans-serif;letter-spacing:.42em;color:rgba(255,226,170,.42);text-transform:uppercase;padding-left:.42em}',
    '@media (max-height:480px){#rthPlay .rp-sub{display:none}}',
    '@media (prefers-reduced-motion:no-preference){#rthPlayBtn{animation:rpIn .9s cubic-bezier(.2,.8,.2,1) both}}',
    '@keyframes rpIn{from{opacity:0;transform:scale(.96)}}',
    '#rthIntro video{width:100%;height:100%;object-fit:contain;background:#000}',
    '#rthIntro .ri-skip{position:absolute;right:calc(14px + env(safe-area-inset-right));bottom:calc(14px + env(safe-area-inset-bottom));min-height:40px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.28);',
    '  background:rgba(0,0,0,.45);color:#f3ead8;font:700 13px Rajdhani,system-ui,sans-serif;letter-spacing:.2em;text-transform:uppercase;cursor:pointer;opacity:.72;transition:opacity .2s}',
    '#rthIntro .ri-skip:hover,#rthIntro .ri-skip:focus-visible{opacity:1;outline:none;border-color:rgba(255,207,90,.7)}',
    '#rthIntro .ri-snd{position:absolute;left:calc(14px + env(safe-area-inset-left));bottom:calc(14px + env(safe-area-inset-bottom));display:none;align-items:center;gap:8px;min-height:36px;padding:0 12px;border-radius:999px;',
    '  background:rgba(0,0,0,.45);border:1px solid rgba(255,255,255,.2);color:#f3ead8;font:600 12px Rajdhani,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;pointer-events:none}',
    '#rthIntro.muted .ri-snd{display:inline-flex}',
    '#rthIntro .ri-snd svg{width:16px;height:16px}',
    '#rthIntro .ri-wait{position:absolute;left:50%;top:50%;width:34px;height:34px;margin:-17px;border-radius:50%;border:2px solid rgba(255,207,90,.2);border-top-color:#ffcf5a;animation:riSpin 1s linear infinite;display:none}',
    '#rthIntro.wait .ri-wait{display:block}',
    '@keyframes riSpin{to{transform:rotate(360deg)}}',
    '#rthPlay.out,#rthIntro.out{opacity:0;transition:opacity .45s;pointer-events:none}',
    // animated background + header (TBG)
    '#tbg{position:fixed;inset:0;z-index:15;background:#05010b;opacity:0;transition:opacity .8s}',
    '#tbg.on{opacity:1}',
    '#tbg canvas,#tbg .tbg-still{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '#tbg .tbg-still{background-size:cover;background-position:50% 50%;display:none}',
    '#tbg.still .tbg-still{display:block}#tbg.still canvas{display:none}',
    '#tbgHeader{position:fixed;left:50%;top:calc(env(safe-area-inset-top) + clamp(4px,1.6vh,18px));z-index:45;transform:translateX(-50%);pointer-events:none;opacity:0;transition:opacity .8s .15s;',
    '  width:min(38vw,46vh,600px);height:auto;filter:drop-shadow(0 6px 18px rgba(0,0,0,.55))}',
    '#tbgHeader.on{opacity:1}',
    '@media (orientation:portrait){#tbgHeader{width:min(84vw,34vh,560px)}}',
    '@media (max-height:480px) and (orientation:landscape){#tbgHeader{width:min(36vw,34vh * 1.5,280px);top:calc(env(safe-area-inset-top) + 2px)}}'
  ].join('\n');
  document.head.appendChild(css);

  function el(tag, attrs, html) { var e = document.createElement(tag); for (var k in attrs || {}) e.setAttribute(k, attrs[k]); if (html) e.innerHTML = html; return e; }
  var small = Math.max(screen.width, screen.height) * Math.min(devicePixelRatio || 1, 1.5) <= 1300;

  // animated background layer + header: built now (sits under everything), shown after the intro
  var tbgWrap = el('div', { id: 'tbg', 'aria-hidden': 'true' }); var still = el('div', { 'class': 'tbg-still' }); tbgWrap.appendChild(still);
  var header = el('img', { id: 'tbgHeader', alt: 'LIL SYNN: ROAD TO HER', decoding: 'async', src: A(small ? 'assets/title/header-640.webp' : 'assets/title/header.webp') });

  // ---------------------------------------------------------------- start
  function mount() {
    document.body.appendChild(tbgWrap); document.body.appendChild(header);
    document.documentElement.classList.add('tbg-mode'); document.body.classList.add('tbg');
    if (skipIntro) { finish(true); return; }
    playScreen();
  }

  var video = null;
  function makeVideo() {
    video = document.createElement('video'); video.preload = 'auto'; video.playsInline = true; video.setAttribute('playsinline', ''); video.setAttribute('webkit-playsinline', '');
    video.crossOrigin = 'anonymous'; video.src = VIDEO_URL; try { video.load(); } catch (e) {}
    return video;
  }

  function playScreen() {
    makeVideo();   // starts buffering while PLAY NOW is on screen
    var scr = el('div', { id: 'rthPlay', role: 'dialog', 'aria-label': 'LIL SYNN: ROAD TO HER' });
    var btn = el('button', { id: 'rthPlayBtn', type: 'button', 'aria-label': 'Play now' });
    var img = el('img', { alt: '', src: A(small ? 'assets/title/play-now-600.webp' : 'assets/title/play-now.webp') });
    btn.appendChild(img); scr.appendChild(btn); scr.appendChild(el('div', { 'class': 'rp-sub' }, 'LIL SYNN &middot; ROAD TO HER'));
    document.body.appendChild(scr);
    setTimeout(function () { try { btn.focus({ preventScroll: true }); } catch (e) {} }, 50);
    var go = false;
    function start(e) {
      if (go) return; go = true; if (e) { e.preventDefault(); e.stopPropagation(); }
      btn.classList.add('press');
      document.removeEventListener('keydown', onKey, true);
      startIntro(scr);   // synchronous: video.play() runs inside this gesture
    }
    function onKey(e) { if (e.code === 'Enter' || e.code === 'Space' || e.code === 'NumpadEnter' || e.key === ' ' || e.key === 'Enter') start(e); }
    btn.addEventListener('click', start);
    document.addEventListener('keydown', onKey, true);
  }

  // everything audio that must happen inside the PLAY NOW gesture
  function unlockAudio() {
    try { var AC = window.AudioContext || window.webkitAudioContext; if (AC && !window.__rthAC) window.__rthAC = new AC(); if (window.__rthAC && window.__rthAC.state === 'suspended') window.__rthAC.resume(); } catch (e) {}
    // title-song element (index.html head script): a muted play/pause in the gesture unlocks it for later (iOS needs this)
    var m = window.__rthMusicEl;
    if (m) { try { m.muted = true; var p = m.play(); var back = function () { try { m.pause(); m.currentTime = 0; } catch (e) {} m.muted = false; }; if (p && p.then) p.then(back, function () { m.muted = false; }); else back(); } catch (e) { m.muted = false; } }
  }

  function startIntro(playScr) {
    var box = el('div', { id: 'rthIntro', 'class': 'wait' });
    box.appendChild(video);
    var skip = el('button', { 'class': 'ri-skip', type: 'button', 'aria-label': 'Skip intro' }, 'Skip &#9656;');
    var snd = el('div', { 'class': 'ri-snd' }, '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l4 6M21 9l-4 6"/></svg><span>Tap for sound</span>');
    var wait = el('div', { 'class': 'ri-wait' });
    box.appendChild(wait); box.appendChild(snd); box.appendChild(skip);
    document.body.appendChild(box);
    video.muted = false; video.volume = 1;
    var p; try { p = video.play(); } catch (e) { p = null; }   // inside the PLAY NOW click: sound allowed
    unlockAudio();
    playScr.classList.add('out'); setTimeout(function () { playScr.remove(); }, 500);
    var ended = false;
    function end() {
      if (ended) return; ended = true; offUnmute();
      try { video.pause(); } catch (e) {}
      box.classList.add('out'); setTimeout(function () { box.remove(); try { video.removeAttribute('src'); video.load(); } catch (e) {} }, 500);
      finish(false);
    }
    function unmute() { if (!video.muted) return offUnmute(); video.muted = false; box.classList.remove('muted'); if (video.paused) { var q = video.play(); if (q && q.catch) q.catch(function () {}); } offUnmute(); }
    var evs = ['pointerdown', 'touchstart', 'keydown', 'click'];
    function onUnmute(e) { if (e.target === skip) return; unmute(); }
    function offUnmute() { evs.forEach(function (n) { document.removeEventListener(n, onUnmute, true); }); }
    function mutedFallback() {
      video.muted = true; box.classList.add('muted');
      evs.forEach(function (n) { document.addEventListener(n, onUnmute, true); });
      var q; try { q = video.play(); } catch (e) { q = null; }
      if (q && q.catch) q.catch(function () { end(); });   // cannot play at all: go on to the menu
    }
    if (p && p.then) p.catch(function (err) { if (!ended) { console.warn('[rth intro] unmuted play rejected:', err && err.name); mutedFallback(); } });
    video.addEventListener('playing', function () { box.classList.remove('wait'); });
    video.addEventListener('waiting', function () { box.classList.add('wait'); });
    video.addEventListener('ended', end);
    video.addEventListener('error', function () { console.warn('[rth intro] video error; skipping'); end(); });
    skip.addEventListener('click', function (e) { e.stopPropagation(); end(); });
    document.addEventListener('keydown', function k(e) { if (ended) { document.removeEventListener('keydown', k, true); return; } if (e.code === 'Escape') { e.preventDefault(); document.removeEventListener('keydown', k, true); end(); } }, true);
    // nothing has started after 12 s (very slow network): show the skip button larger; the player can always skip
    setTimeout(function () { if (!ended && video.currentTime < 0.1) skip.style.opacity = '1'; }, 12000);
    api.video = video; api.skip = end;
  }

  function finish(noIntro) {
    if (api.done) return; api.done = true;
    try { sessionStorage.setItem('rth_intro_seen', '1'); } catch (e) {}
    showTitleBg();
    // the title song starts now, as it did on the gate before (same <audio> element; audio.js adopts it)
    if (!noIntro || auto == null) playTitleSong();
    doneR(true);
    if (typeof window.__rthStartGate === 'function') window.__rthStartGate();
  }
  function playTitleSong() {
    (window.__rthMusic || Promise.reject()).then(function (m) { var e = m && m.el; if (!e) return; e.loop = true; e.muted = false; var q = e.play(); if (q && q.catch) q.catch(function () {}); }).catch(function () {});
  }

  // ---------------------------------------------------------------- TBG: animated title background
  // Owner art: assets/title/bg-wide*.webp (2560x1440) and bg-tall*.webp (1440x2560), picked by orientation, live on rotate.
  // One WebGL full-screen quad. Per orientation: the art and a mask (R = LIL SYNN's silhouette, kept for tools; G = 0 at
  // his outline rising to 1 at 170 px away, so the swirl and the eye never drag him). Every motion is a periodic function of t = time mod PERIOD, so frame PERIOD is
  // frame 0 exactly (perfect loop):
  //   vortex: flow-map swirl (two phases, crossfaded on a triangle wave, 4 cycles per loop) around the eye; inner rings faster
  //   eye:    iris/pupil drift along a closed Lissajous path, warp falls to 0 at the iris edge (no seam)
  //   head:   slow turn (rotation about the neck + face slide inside the hood) and back, once per loop
  //   hand:   slow reach (arm stretches toward the viewer + hand grows a little) and back, once per loop, offset phase
  //   (head + hand are a smooth warp of the whole picture around him that fades out, so there is no cut-out edge)
  var PERIOD = 16.0;
  var GEO = {
    wide: { w: 2560, h: 1440, eye: [1325, 590], R: 380, head: [1345, 690], rh: 150, pivot: [1350, 845], hand: [850, 950], shoulder: [1190, 875], focus: [0.5, 0.4] },
    tall: { w: 1440, h: 2560, eye: [800, 1112], R: 300, head: [819, 1262], rh: 125, pivot: [825, 1390], hand: [412, 1500], shoulder: [650, 1390], focus: [0.55, 0.5] }
  };
  var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*0.5+0.5;gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision highp float;varying vec2 v;',
    'uniform sampler2D uImg,uMask;uniform vec2 uRes,uImgPx,uScale,uOff;uniform float uT;',
    'uniform vec2 uEye,uHead,uPivot,uHand,uShoulder;uniform float uR,uRh;',
    'const float TAU=6.2831853;',
    'vec2 mir(vec2 u){return 1.0-abs(1.0-mod(abs(u),2.0));}',
    'vec2 rot(vec2 d,float a){float c=cos(a),s=sin(a);return vec2(c*d.x-s*d.y,s*d.x+c*d.y);}',
    'vec3 img(vec2 px){return texture2D(uImg,mir(px/uImgPx)).rgb;}',
    'void main(){',
    ' vec2 frag=vec2(v.x,1.0-v.y)*uRes;',
    ' vec2 px=(frag-uOff)/uScale;',
    ' float ph=uT/' + PERIOD.toFixed(1) + ';',
    // 1) smooth whole-image warp for LIL SYNN: head turn + hand reach. Everything near him moves with him and the
    //    weights fade to 0, so there is no cut-out edge and nothing is ever uncovered.
    ' float hT=0.5-0.5*cos(TAU*ph);',
    ' float aT=0.5-0.5*cos(TAU*ph-2.2);',
    ' vec2 wp=px;',
    ' float hd=length(px-uHead);float wh=1.0-smoothstep(uRh*0.7,uRh*1.9,hd);',
    ' float wi=1.0-smoothstep(uRh*0.2,uRh*0.95,hd);',
    ' wp=uPivot+rot(wp-uPivot,0.06*hT*wh);',
    ' wp.x+=uRh*0.07*hT*wi;wp.y+=uRh*0.015*hT*wi;',
    ' vec2 ax=uHand-uShoulder;float L=length(ax);vec2 u=ax/L;',
    ' float s=dot(px-uShoulder,u)/L;float pd=abs(dot(px-uShoulder,vec2(-u.y,u.x)));',
    ' float wa=smoothstep(0.0,0.9,s)*(1.0-smoothstep(0.35*L,0.95*L,pd))*(1.0-smoothstep(1.3,1.9,s));',
    ' float hg=1.0-smoothstep(0.0,0.7*L,length(px-uHand));',
    ' wp-=u*(0.06*L)*aT*wa;',
    ' wp-=(px-uHand)*0.05*aT*hg;',
    ' vec4 m=texture2D(uMask,clamp(wp/uImgPx,0.0,1.0));',
    ' float att=m.g;',                                            // 0 on/near him, 1 from 170 px away
    // 2) eye: iris/pupil drift on a closed path; fades to 0 at the iris edge and near him
    ' vec2 d=wp-uEye;float r=length(d);',
    ' vec2 eo=vec2(sin(TAU*ph)*0.07,sin(2.0*TAU*ph)*0.035)*uR;',
    ' float ef=1.0-clamp(r/uR,0.0,1.0);ef=ef*ef*(3.0-2.0*ef);',
    ' vec2 q=wp-eo*ef*att;',
    // 3) vortex: flow-map swirl around the eye (two phases crossfaded, 4 per loop), inner rings faster
    ' float sw=smoothstep(uR*0.8,uR*1.2,r)*att;',
    ' float amp=min(0.05,uR*0.06/max(r,1.0));',                    // angle per phase; outer rings move <= ~23 px per phase so the crossfade never shows a double image
    ' float f1=fract(ph*4.0),f2=fract(ph*4.0+0.5);',
    ' float wb=smoothstep(0.2,0.8,abs(1.0-2.0*f1));',              // short crossfade; phase 1 has 0 weight near its reset
    ' vec2 dq=q-uEye;',
    ' vec3 c1=img(uEye+rot(dq,-(f1-0.5)*amp*sw));',
    ' vec3 c2=img(uEye+rot(dq,-(f2-0.5)*amp*sw));',
    ' gl_FragColor=vec4(mix(c1,c2,wb),1.0);',
    '}'
  ].join('\n');

  function TBG(wrap, stillEl) {
    var self = this; this.wrap = wrap; this.still = stillEl; this.running = false; this.dead = false; this.t0 = performance.now(); this.timeOverride = null;
    this.cv = document.createElement('canvas'); wrap.appendChild(this.cv);
    var opt = { alpha: false, antialias: false, depth: false, stencil: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: 'low-power' };
    var gl = this.cv.getContext('webgl', opt) || this.cv.getContext('experimental-webgl', opt);
    this.gl = gl; this.sets = {}; this.cur = null; this.frameMs = 0; this.frames = 0;
    if (!gl) { this.fallback('no webgl'); return; }
    function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
    try {
      var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      this.pr = pr; gl.useProgram(pr);
    } catch (e) { console.warn('[rth tbg] shader', e); this.fallback('shader'); return; }
    var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(this.pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.u = {}; ['uImg', 'uMask', 'uRes', 'uImgPx', 'uScale', 'uOff', 'uT', 'uEye', 'uHead', 'uPivot', 'uHand', 'uShoulder', 'uR', 'uRh'].forEach(function (n) { self.u[n] = gl.getUniformLocation(self.pr, n); });
    gl.uniform1i(this.u.uImg, 0); gl.uniform1i(this.u.uMask, 1);
    this.cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); self.fallback('context lost'); }, false);
    this.onResize = function () { self.layout(); }; window.addEventListener('resize', this.onResize); window.addEventListener('orientationchange', this.onResize);
    this.onVis = function () { if (!document.hidden && self.running) self.loop(); }; document.addEventListener('visibilitychange', this.onVis);
    this.layout();
  }
  TBG.prototype.kind = function () { return innerWidth >= innerHeight ? 'wide' : 'tall'; };
  TBG.prototype.fallback = function (why) { console.warn('[rth tbg] static fallback:', why); this.static = true; this.wrap.classList.add('still'); this.setStill(); };
  TBG.prototype.setStill = function () { var k = this.kind(); this.still.style.backgroundImage = 'url("' + A('assets/title/bg-' + k + (small ? '-half' : '') + '.webp') + '")'; var g = GEO[k]; this.still.style.backgroundPosition = (g.focus[0] * 100) + '% ' + (g.focus[1] * 100) + '%'; };
  TBG.prototype.loadSet = function (k) {
    var self = this, gl = this.gl; if (this.sets[k]) return this.sets[k].ready;
    var half = small ? '-half' : '';
    var files = [A('assets/title/bg-' + k + half + '.webp'), A('assets/title/bg-' + k + '-mask' + half + '.webp')];
    var set = this.sets[k] = { tex: [], ok: false };
    set.ready = Promise.all(files.map(function (f) { return new Promise(function (res, rej) { var i = new Image(); i.crossOrigin = 'anonymous'; i.decoding = 'async'; i.onload = function () { res(i); }; i.onerror = function () { rej(new Error('load ' + f)); }; i.src = f; }); }))
      .then(function (imgs) {
        if (self.dead) return;
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
        imgs.forEach(function (im) { var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); set.tex.push(t); });
        set.ok = true;
      });
    set.ready.catch(function (e) { console.warn('[rth tbg]', e); self.fallback('assets'); });
    return set.ready;
  };
  TBG.prototype.layout = function () {
    if (this.static) { this.setStill(); return; }
    var k = this.kind(), self = this;
    // cap the drawing buffer: CSS pixels (DPR 1) and at most 1600 px on the long side; the art is soft and slow, so it
    // stays crisp enough and the iGPU / phone only shades ~1-1.6 M pixels at 30 fps
    var w = innerWidth, h = innerHeight, cap = Math.min(1, 1600 / Math.max(w, h));
    this.cv.width = Math.max(2, Math.round(w * cap)); this.cv.height = Math.max(2, Math.round(h * cap)); this.cssW = w; this.cssH = h;
    if (this.curKind !== k) { this.curKind = k; this.loadSet(k).then(function () { if (self.curKind === k) { self.cur = k; self.draw(); } }); }
    else this.draw();
  };
  TBG.prototype.setUniforms = function () {
    var gl = this.gl, g = GEO[this.cur], u = this.u, W = this.cv.width, H = this.cv.height;
    var sc = Math.max(W / g.w, H / g.h);   // object-fit: cover, around the art's focus point
    var ox = W / 2 - g.focus[0] * g.w * sc, oy = H / 2 - g.focus[1] * g.h * sc;
    ox = Math.min(0, Math.max(W - g.w * sc, ox)); oy = Math.min(0, Math.max(H - g.h * sc, oy));
    gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uImgPx, g.w, g.h); gl.uniform2f(u.uScale, sc, sc); gl.uniform2f(u.uOff, ox, oy);
    gl.uniform2f(u.uEye, g.eye[0], g.eye[1]); gl.uniform2f(u.uHead, g.head[0], g.head[1]); gl.uniform2f(u.uPivot, g.pivot[0], g.pivot[1]);
    gl.uniform2f(u.uHand, g.hand[0], g.hand[1]); gl.uniform2f(u.uShoulder, g.shoulder[0], g.shoulder[1]); gl.uniform1f(u.uR, g.R); gl.uniform1f(u.uRh, g.rh);
    var set = this.sets[this.cur]; for (var i = 0; i < 2; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, set.tex[i]); }
  };
  TBG.prototype.time = function () { if (this.timeOverride != null) return this.timeOverride; return ((performance.now() - this.t0) / 1000) % PERIOD; };
  TBG.prototype.draw = function () {
    if (this.static || this.dead || !this.cur || !this.sets[this.cur] || !this.sets[this.cur].ok) return;
    var gl = this.gl, t0 = performance.now();
    gl.viewport(0, 0, this.cv.width, this.cv.height); this.setUniforms();
    gl.uniform1f(this.u.uT, reduced ? 0 : this.time()); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    this.frameMs = this.frameMs * 0.9 + (performance.now() - t0) * 0.1; this.frames++;
    if (!this.shown) { this.shown = true; this.wrap.classList.add('on'); }
  };
  TBG.prototype.loop = function () {
    var self = this; if (this.raf || !this.running || this.dead) return;
    var last = 0, step = 1000 / 30;   // slow motion: 30 fps is plenty and halves the GPU work
    var tick = function (now) { self.raf = 0; if (!self.running || self.dead || document.hidden) return;
      if (now - last >= step - 2) { last = now; self.draw(); } self.raf = requestAnimationFrame(tick); };
    this.raf = requestAnimationFrame(tick);
  };
  // test hook: draw the loop at time t and return the pixels (proves frame 0 == frame PERIOD) + GPU time of one frame
  TBG.prototype.snapshot = function (t) {
    if (this.static || !this.cur) return null; var gl = this.gl; this.timeOverride = t; var a = performance.now(); this.draw(); gl.finish(); var ms = performance.now() - a; this.timeOverride = null;
    var w = this.cv.width, h = this.cv.height, px = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); return { w: w, h: h, px: px, ms: ms };
  };
  TBG.prototype.start = function () { this.running = true; if (this.static) { this.wrap.classList.add('on'); return; } if (reduced) { this.draw(); return; } this.loop(); };
  TBG.prototype.stop = function () { this.running = false; if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; };
  TBG.prototype.destroy = function () {
    this.stop(); this.dead = true; window.removeEventListener('resize', this.onResize); window.removeEventListener('orientationchange', this.onResize); document.removeEventListener('visibilitychange', this.onVis);
    try { var ext = this.gl && this.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) {}   // give the GPU memory back to the game
    this.cv.remove();
  };

  function showTitleBg() {
    if (!api.tbg) { api.tbg = new TBG(tbgWrap, still); if (api.tbg.static) tbgWrap.classList.add('on'); }
    tbgWrap.style.display = ''; header.style.display = ''; api.tbg.start(); header.classList.add('on'); api.visible = true;
    if (api.tbg.static) tbgWrap.classList.add('on');
  }
  // called by js/main.js: hide the layer when the 3D game takes over; show it again if the title comes back
  api.hide = function () {
    api.visible = false; header.classList.remove('on'); tbgWrap.classList.remove('on'); document.body.classList.remove('tbg');
    var t = api.tbg; api.tbg = null; setTimeout(function () { if (t) t.destroy(); if (!api.visible) { tbgWrap.style.display = 'none'; header.style.display = 'none'; } }, 850);
  };
  api.show = function () { document.body.classList.add('tbg'); showTitleBg(); };
  api.PERIOD = PERIOD;
  // start last, so every declaration above is initialised
  if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount);
})();
