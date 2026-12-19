// ROAD TO HER: day / night cycle + live weather + twilight memory flashbacks (owner 2026-12-07 2:14 PM PT):
// "Implement weather and night/day. Day lasts 1 hour, then twilight happens, then night where even more scary mobs come out,
//  and then dawn and twilight where LIL SYNN has memory flashbacks of good times with the girl in the yellow dress... it haunts
//  him... and flashbacks of him calling her stupid and feeling bad about it."
// Runs in the realms (Realm 1 and Levels 3-369). Not in the Meadow / training (she is there in person; PROPOSED, ask owner).
// Twilight / night / dawn lengths are not given by the owner: 4 / 15 / 4 minutes here (PROPOSED). Flashback lines are the
// README's own: the good times are README 3.12 memories + 3.2 breakfast; the fight is README 3.2 verbatim.
import { G, Tex } from './gfx.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { FX, Enemy } from './entities.js';
import { Cutscene } from './story.js';
import { levelSpec } from './levels-data.js';
import { buildHouse, HOUSE, STUDIO } from './meadow-house.js';
import { scopeAllLights } from './gfx.js';
// MOBILE LAG FIX (Hark 2026-12-12, owner: "Fresno level ... lagging hard on mobile"). Every write to
// imageProcessingConfiguration.exposure fires Babylon's onUpdateParameters, and EVERY material then marks ALL its sub-meshes
// dirty (defines re-checked on the next render). apply() used to write exposure twice per frame on nightLift worlds
// (Fresno 1002, Trailer Park 1001: base value, then x lift), so the value changed every frame: ~230-340 ms of CPU per
// 1/60 s logic step on Fresno's 2,300 meshes (headless profile: _markAllSubMeshesAsDirty). Now: one write, quantised to
// 1/400, skipped when unchanged. Twilight/dawn fades still move it (a handful of writes per minute instead of 60/s).
function setExposure(s, v) { const ip = s.imageProcessingConfiguration; const q = Math.round(v * 400) / 400; if (Math.abs(ip.exposure - q) > 1e-6) ip.exposure = q; }

const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
export const CYCLE = { day: 3600, dusk: 240, night: 900, dawn: 240 }; // seconds of play
const TOTAL = CYCLE.day + CYCLE.dusk + CYCLE.night + CYCLE.dawn;
const lerp = (a, b, k) => a + (b - a) * k; const lerp3 = (a, b, k) => a.map((v, i) => lerp(v, b[i], k));
const sm = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

// weather each realm can have (README 5.3 looks); 'storm' adds lightning, 'fog' thickens the air
const WEATHER = { forest: ['clear', 'clear', 'cloudy', 'rain', 'fog', 'storm'], kingdom: ['clear', 'clear', 'cloudy', 'rain', 'fog'], sky: ['clear', 'clear', 'cloudy', 'rain', 'storm'], city: ['clear', 'rain', 'rain', 'storm', 'fog'],
  sea: ['clear', 'cloudy', 'storm'], temple: ['clear', 'cloudy', 'rain', 'fog'], cosmic: ['clear', 'clear', 'cloudy'], shadow: ['clear', 'fog'], dragon: ['clear', 'clear', 'cloudy', 'rain'] };
const WX = { clear: { fog: 1, sun: 1, cloud: 0, rain: 0 }, cloudy: { fog: 1.25, sun: 0.75, cloud: 1, rain: 0 }, rain: { fog: 1.45, sun: 0.55, cloud: 1, rain: 1 }, storm: { fog: 1.75, sun: 0.4, cloud: 1, rain: 1.6, bolt: 1 }, fog: { fog: 2.6, sun: 0.7, cloud: 0.6, rain: 0 } };
// graphics pass 2 (2026-12-14): rain / storm / fog multipliers were 1.7 / 2.1 / 3.2 (with the LOW fog floor they turned every rainy level into a grey wall)
const WX_NAME = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', storm: 'Storm', fog: 'Fog' };

// memory flashbacks: good times (README 3.12 + 3.2), then the fight (README 3.2, verbatim)
const GOOD = [
  ['Breakfast in the big wooden house. She gives him a small box: a golden cross on a chain. He puts it on.', null],
  ['The First Swing: two sets of initials carved into an old swing seat.', 'First date, she pushed me higher than I wanted to go.'],
  ['Sunrise: the two of them wrapped in one blanket at dawn. On the back:', 'this is the song.'],
  ['Golden Hour: a polaroid of her laughing at the sunset. He is in the corner, looking at her instead.', null],
  ['The Umbrella: a yellow umbrella with a broken spoke. He held it over her and got soaked, and was happy.', null],
  ['The Crowd: a ticket stub from his first real show.', "I was the one screaming loudest. Look for me."],
  ['The Pink Star: a star chart with one pink star circled.', "ours. don't tell anyone."],
  ['The Small Light: the tiny lamp she bought for his studio because he hated working in the dark.', null],
  ['Home: the wooden house with every window lit.', "come home. I'll leave the porch light on."],
];
const FIGHT = [['LIL SYNN', "Part of it? You don't even get what I'm doing in here!"], ['HER', "Then explain it to me. I'm trying."], ['LIL SYNN', "That's why you're stupid!"], ['HER', '...Okay.']];

export class DayNight {
  constructor(game) {
    this.g = game; this.t = null; this.world = null; this.base = null; this.wx = 'clear'; this.wxK = { fog: 1, sun: 1, cloud: 0, rain: 0 }; this.wxT = 0;
    this.nightMobs = []; this.spawnT = 8; this.pendingFlash = null; this.lastPhase = null; this.bolt = 0; this.boltT = 10; this.saveT = 0; this.flashI = 0;
    this.pill = document.createElement('div'); this.pill.id = 'todPill'; this.pill.style.cssText = 'position:absolute;top:52px;right:12px;font:600 11px/1 system-ui,sans-serif;color:#fff;background:rgba(30,18,46,.55);padding:4px 10px;border-radius:12px;pointer-events:none;letter-spacing:.04em;white-space:nowrap;z-index:5';
    (document.getElementById('hud') || document.body).appendChild(this.pill); this.pill.style.display = 'none';
  }
  phase(t = this.t) { t = ((t % TOTAL) + TOTAL) % TOTAL; if (t < CYCLE.day) return 'day'; t -= CYCLE.day; if (t < CYCLE.dusk) return 'dusk'; t -= CYCLE.dusk; if (t < CYCLE.night) return 'night'; return 'dawn'; }
  // n: night amount 0..1, tw: twilight glow 0..1
  mix(t = this.t) { t = ((t % TOTAL) + TOTAL) % TOTAL; const D = CYCLE.day; let n = 0, tw = 0, u;
    if (t < D) { n = 0; tw = 0; } else if (t < D + CYCLE.dusk) { u = (t - D) / CYCLE.dusk; tw = u < 0.5 ? sm(u * 2) : 1 - sm((u - 0.5) * 2); n = sm((u - 0.35) / 0.65); }
    else if (t < D + CYCLE.dusk + CYCLE.night) { n = 1; } else { u = (t - D - CYCLE.dusk - CYCLE.night) / CYCLE.dawn; tw = u < 0.5 ? sm(u * 2) : 1 - sm((u - 0.5) * 2); n = 1 - sm(u / 0.65); }
    return { n, tw }; }
  eligible() { const s = this.g.s; return !!s && (s.area === 'realm1' || s.area === 'level') && this.g.world && !this.g.world._noCycle; }
  attach(w) { // capture this world's own daytime look as the base the cycle blends from
    this.detach(); this.world = w; const m = G.sky && G.sky.mat; const v3 = k => { const v = m && m._vectors3 && m._vectors3[k]; return v ? [v.x, v.y, v.z] : null; }; const f = k => (m && m._floats && m._floats[k] != null ? m._floats[k] : null);
    const s = G.scene, ip = s.imageProcessingConfiguration;
    this.base = { zenith: v3('zenith') || [0.3, 0.5, 0.9], horizon: v3('horizon') || [0.9, 0.9, 0.9], sunCol: v3('sunCol') || [1, 1, 1], stars: f('stars') || 0, clouds: f('clouds') ?? 0.6, bright: f('bright') ?? 1,
      sunI: G.sun.intensity, sunD: G.sun.direction.clone(), sunC: G.sun.diffuse.clone(), hemiI: G.hemi.intensity, hemiC: G.hemi.diffuse.clone(), hemiG: G.hemi.groundColor.clone(), fogC: s.fogColor.clone(), fogD: G.worldFog != null ? G.worldFog : s.fogDensity, exp: ip.exposure };
    const L = this.spec(); const kit = L ? L.R.kit : 'forest'; this.kit = kit;
    const ws = L ? L.weather : ''; this.setWeather(/storm/.test(ws) ? 'storm' : /after rain|wet street/.test(ws) ? 'clear' : /rain|drizzle/.test(ws) ? 'rain' : /mist|haze/.test(ws) ? 'fog' : /cloud/.test(ws) ? 'cloudy' : 'clear', true);
    this.wxT = 360 + Math.random() * 420; this.pill.style.display = '';
    // player-following rain (one system; the level's own fixed rain is not used any more)
    this.rain = new B.ParticleSystem('dnRain', G.P.lite ? 900 : 2200, s); this.rain.particleTexture = Tex.disc(s);
    this.rain.emitter = V3(0, 12, 0); this.rain.minEmitBox = V3(-22, 0, -22); this.rain.maxEmitBox = V3(22, 2, 22); this.rain.color1 = new B.Color4(0.78, 0.85, 1, 0.55); this.rain.color2 = new B.Color4(0.7, 0.8, 1, 0.4); this.rain.colorDead = new B.Color4(0.7, 0.8, 1, 0);
    this.rain.minSize = 0.04; this.rain.maxSize = 0.07; this.rain.minScaleY = 9; this.rain.maxScaleY = 14; this.rain.minLifeTime = 0.6; this.rain.maxLifeTime = 0.9; this.rain.direction1 = V3(0.3, -20, 0.1); this.rain.direction2 = V3(0.6, -24, 0.3); this.rain.minEmitPower = 1; this.rain.maxEmitPower = 1;
    this.rain.billboardMode = B.ParticleSystem.BILLBOARDMODE_STRETCHED; this.rain.emitRate = 0; this.rain.start();
  }
  detach() { if (this.rain) { this.rain.dispose(); this.rain = null; } this.clearNightMobs(false); this.world = null; this.base = null; this.pill.style.display = 'none'; }
  spec() { const s = this.g.s; if (s.area === 'level' && this.g.world && this.g.world.levelSpec) return this.g.world.levelSpec; if (s.area === 'realm1') return levelSpec(s.realm1 && s.realm1.level === 2 ? 2 : 1); return null; }
  setWeather(k, instant = false) { this.wx = k; if (instant) Object.assign(this.wxK, WX[k]); if (!instant && this.base) UI.toast(`Weather: ${WX_NAME[k]}`, 2200); }
  setTime(phase) { const D = CYCLE.day; this.t = phase === 'dusk' ? D + 1 : phase === 'night' ? D + CYCLE.dusk + 1 : phase === 'dawn' ? D + CYCLE.dusk + CYCLE.night + 1 : 300; }

  update(dt) {
    const g = this.g; if (!this.eligible()) { if (this.world) this.detach(); return; }
    if (this.t == null) { this.t = g.s.tod != null ? g.s.tod : 300; this.flashI = g.s.flashI || 0; this.lastPhase = this.phase(); }
    if (g.world !== this.world) this.attach(g.world);
    if (g.world && g.world.forceNight) { this.t = CYCLE.day + CYCLE.dusk + 450; this.pendingFlash = null; }
    else if (!g.paused && !g.cut) this.t = (this.t + dt) % TOTAL;
    const ph = this.phase(); if (ph !== this.lastPhase && !(g.world && g.world.forceNight)) this.onPhase(ph, this.lastPhase); this.lastPhase = ph;
    // weather drift
    if (!g.cut) { this.wxT -= dt; if (this.wxT <= 0) { const list = WEATHER[this.kit] || WEATHER.forest; let k = list[Math.floor(Math.random() * list.length)]; if (k === this.wx) k = 'clear'; this.setWeather(k); this.wxT = 420 + Math.random() * 480; } }
    const tgt = WX[this.wx]; for (const k of ['fog', 'sun', 'cloud', 'rain']) this.wxK[k] = lerp(this.wxK[k], tgt[k] || 0, Math.min(1, dt * 0.15));
    this.apply(dt);
    this.updateNight(dt, ph); this.tryFlash();
    this.saveT += dt; if (this.saveT > 10) { this.saveT = 0; g.s.tod = Math.round(this.t); g.s.flashI = this.flashI; }
    const left = this.timeLeft(); const icon = { day: '☀', dusk: '🌇', night: '☾', dawn: '🌅' }[ph]; this.pill.textContent = `${icon} ${ph === 'day' ? 'Day' : ph === 'dusk' ? 'Twilight' : ph === 'night' ? 'Night' : 'Dawn'} · ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')} · ${WX_NAME[this.wx]}`;
  }
  // graphics pass 2: overcast air keeps the level's own hue (half its saturation, a touch darker) instead of a neutral grey (the old 0.62/0.64/0.68 washed Shadow City out)
  cloudFog(c) { if (this._cfSrc !== c) { const l = (c.r + c.g + c.b) / 3; this._cf = new B.Color3(l + (c.r - l) * 0.5, l + (c.g - l) * 0.5, l + (c.b - l) * 0.5).scale(0.9); this._cfSrc = c; } return this._cf; }
  timeLeft() { const t = this.t, D = CYCLE.day; const ends = [D, D + CYCLE.dusk, D + CYCLE.dusk + CYCLE.night, TOTAL]; for (const e of ends) if (t < e) return e - t; return 0; }
  apply(dt) {
    const b = this.base; if (!b) return; const { n, tw } = this.mix(); const w = this.wxK; const s = G.scene, m = G.sky.mat; const V = a => new B.Vector3(a[0], a[1], a[2]);
    const night = { zenith: [0.012, 0.02, 0.06], horizon: [0.06, 0.07, 0.16] }, dusk = { zenith: [0.28, 0.22, 0.5], horizon: [1, 0.52, 0.38] };
    const grey = a => { const l = (a[0] + a[1] + a[2]) / 3; return lerp3(a, [l, l, l * 1.05], 0.55 * w.cloud); };
    let z = lerp3(lerp3(grey(b.zenith), dusk.zenith, tw), night.zenith, n), h = lerp3(lerp3(grey(b.horizon), dusk.horizon, tw), night.horizon, n);
    // lightning: a short flash of the whole sky and light
    if (WX[this.wx].bolt && !this.g.cut) { this.boltT -= dt; if (this.boltT <= 0) { this.bolt = 1; this.boltT = 7 + Math.random() * 14; setTimeout(() => Audio.sfx('boom'), 300 + Math.random() * 900); } }
    this.bolt = Math.max(0, this.bolt - dt * 3.2); const fl = this.bolt > 0.6 || (this.bolt > 0.2 && this.bolt < 0.35) ? this.bolt : 0;
    if (fl) { z = lerp3(z, [0.85, 0.85, 1], fl * 0.6); h = lerp3(h, [0.95, 0.95, 1], fl * 0.6); }
    m.setVector3('zenith', V(z)); m.setVector3('horizon', V(h)); m.setVector3('sunCol', V(lerp3(lerp3(b.sunCol, [1, 0.55, 0.35], tw), [0.7, 0.78, 1], n)));
    m.setFloat('stars', Math.max(b.stars, n * (1 - w.cloud * 0.7))); m.setFloat('clouds', Math.max(b.clouds, w.cloud * 0.9)); m.setFloat('bright', lerp(b.bright, 0.32, n) * (1 - w.cloud * 0.12));
    // sun by day, moon by night (same light, so shadows stay coherent); low and warm at twilight
    const low = V3(b.sunD.x * 0.7, -0.22, b.sunD.z * 0.7).normalize(); const moon = V3(-b.sunD.x * 0.6 + 0.2, -0.6, -b.sunD.z * 0.6 + 0.3).normalize();
    G.sun.direction = B.Vector3.Lerp(B.Vector3.Lerp(b.sunD, low, tw), moon, n).normalize();
    G.sun.intensity = b.sunI * lerp(lerp(1, 0.6, tw), 0.22, n) * lerp(1, w.sun, 1) + fl * 2;
    G.sun.diffuse = B.Color3.Lerp(B.Color3.Lerp(b.sunC, new B.Color3(1, 0.6, 0.4), tw), new B.Color3(0.62, 0.72, 1), n);
    G.hemi.intensity = b.hemiI * lerp(lerp(1, 0.8, tw), 0.5, n) * lerp(1, 0.85, w.cloud) + fl * 1.5;
    G.hemi.diffuse = B.Color3.Lerp(B.Color3.Lerp(b.hemiC, new B.Color3(1, 0.75, 0.7), tw * 0.6), new B.Color3(0.45, 0.52, 0.85), n);
    const fc = B.Color3.Lerp(B.Color3.Lerp(b.fogC, new B.Color3(0.95, 0.62, 0.52), tw * 0.7), new B.Color3(0.05, 0.06, 0.14), n); s.fogColor = B.Color3.Lerp(fc, this.cloudFog(b.fogC).scale(1 - n * 0.8), w.cloud * 0.35 * (1 - tw));
    const fd = b.fogD * w.fog * lerp(1, 1.25, n); G.worldFog = fd; s.fogDensity = Math.max(fd, 1.45 / G.P.far);
    let exp = b.exp * lerp(1, 0.92, n); // set ONCE per frame below, and only when it really changes (perf, 2026-12-12: see setExposure)
    // moonlit night for worlds that stay at night (Fresno 1002, Trailer Park 1001): readable streets, still night (2026-12-07 Hark)
    const lift = (this.g.world && this.g.world.nightLift) || 0; if (lift && n > 0) { const k = lift * n; G.hemi.intensity += 0.85 * k; G.hemi.groundColor = B.Color3.Lerp(G.hemi.groundColor, new B.Color3(0.22, 0.24, 0.3), k); G.sun.intensity += 0.7 * k; exp *= 1 + 0.45 * k; s.fogColor = B.Color3.Lerp(s.fogColor, new B.Color3(0.1, 0.12, 0.22), k); }
    setExposure(s, exp);
    if (this.rain) { const p = this.g.player.pos; this.rain.emitter = V3(p.x, p.y + 12, p.z); this.rain.emitRate = (G.P.lite ? 380 : 900) * w.rain; }
  }
  onPhase(ph, prev) {
    const L = this.spec(); const head = L ? `${L.R.name}` : '';
    if (ph === 'dusk') { UI.toast('🌇 Twilight. The light is going.', 3000); this.pendingFlash = { t: 0 }; }
    if (ph === 'night') { UI.toast('☾ Night. Stronger shadows come out. Stay near the lamps.', 3600); this.spawnT = 6; Audio.sfx('warn'); }
    if (ph === 'dawn') { UI.toast('🌅 Dawn. The night creatures fade.', 3000); this.clearNightMobs(true); this.pendingFlash = { t: 0 }; }
    if (ph === 'day' && prev) UI.toast('☀ Day', 1800);
  }
  // ---------------- night mobs ("even more scary mobs come out") ----------------
  nightMax() { const L = this.spec(); const n = L ? L.n : 1; if (n <= 10) return 2; return Math.min(8, 3 + Math.floor((L.d - 0.85) * 2.4)); }
  updateNight(dt, ph) {
    const g = this.g; this.nightMobs = this.nightMobs.filter(e => e.alive);
    if (ph !== 'night' || g.cut || g._whaleHub || g.bossFight || g.boss && g.boss.state && g.boss.state !== 'done' && g.boss.state !== 'wait') return;
    this.spawnT -= dt; if (this.spawnT > 0 || this.nightMobs.length >= this.nightMax()) return; this.spawnT = 18 + Math.random() * 16;
    const L = this.spec(); const d = L ? L.d : 0.6; const kinds = (L ? L.mobs : ['gloomling', 'blob']).concat(L && L.n > 10 ? ['brute', 'wisp', 'nightcrawler', 'nightcrawler'] : ['wisp', 'nightcrawler']);
    const p = g.player.pos, w = g.world; let x = 0, z = 0, ok = false;
    for (let k = 0; k < 10 && !ok; k++) { const a = Math.random() * 6.28, r = 18 + Math.random() * 8; x = p.x + Math.cos(a) * r; z = p.z + Math.sin(a) * r; const y = w.groundAt(x, z); ok = Math.abs(y - p.y) < 4 && y > -3; }
    if (!ok) return;
    const kind = kinds[Math.floor(Math.random() * kinds.length)]; const e = new Enemy(kind, V3(x, w.groundAt(x, z), z), { aggro: 16, leash: 40, hpMul: d * 1.4, dmgMul: d * 1.3 });
    e.night = true; e.mat.emissiveColor = new B.Color3(0.45, 0.02, 0.12); e._glow = e.mat.emissiveColor.clone(); e.root.scaling.scaleInPlace(1.18);
    FX.burst(V3(x, e.pos.y + 1, z), '#2a0a3a', 20, { up: 2 }); g.enemies.push(e); this.nightMobs.push(e);
  }
  clearNightMobs(fx) { for (const e of this.nightMobs) if (e.alive) { if (fx) FX.burst(e.pos.add(V3(0, 0.8, 0)), '#ffd27a', 14, { up: 2 }); e.alive = false; e.root.dispose(); } this.nightMobs = []; }
  // ---------------- twilight flashbacks ----------------
  tryFlash() {
    const g = this.g, f = this.pendingFlash; if (!f) return; f.t += 1 / 60; if (f.t > 90) { this.pendingFlash = null; return; }
    if (g.cut || g.paused || g.bossFight || !g.player.onGround) return;
    if (g.enemies.some(e => e.alive && B.Vector3.Distance(e.pos, g.player.pos) < 12)) return;
    this.pendingFlash = null; this.flashback();
  }
  // owner 2026-12-07 4:19 PM PT: "the flashbacks should resemble the house in training" -> the real training house (meadow-house.js),
  // built once per level far outside the map, and used only while a flashback plays: the good memory at the breakfast table,
  // the fight upstairs in the studio (README 3.2).
  memoryHouse() { const w = this.g.world; if (w._memHouse) return w._memHouse; const o = V3(620, 0, -620);
    try { buildHouse(w, { house: o }); } catch (e) { console.error('[rth] memory house', e); return null; } setTimeout(scopeAllLights, 30); w._memHouse = { o, fl: HOUSE.floor }; return w._memHouse; }
  // free the house again after the memory (GPU memory: owner 2026-12-07 4:59 PM PT 'make sure this doesn't happen again')
  dropMemoryHouse() { const w = this.g.world; if (!w || !w._memHouse) return; try { w.root.getChildren(n => n.name === 'house').forEach(n => n.dispose(false, false)); } catch (e) {} w._memHouse = null; }
  async flashback() {
    const g = this.g; const good = GOOD[this.flashI % GOOD.length]; this.flashI++; g.s.flashI = this.flashI; const girl = g.actors.GIRL;
    const back = g.player.pos.clone(), backYaw = g.player.yaw || 0; const mh = this.memoryHouse();
    const o = mh ? mh.o : back, fl = mh ? mh.fl : 0; const T = V3(o.x - 3, o.y + fl, o.z), S = mh ? V3(o.x + STUDIO.x, o.y + STUDIO.y, o.z + STUDIO.z) : back;
    const ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;transition:background 1.2s, opacity 1.2s;opacity:0;mix-blend-mode:multiply'; document.body.appendChild(ov);
    const tint = c => { ov.style.background = c; ov.style.opacity = '1'; };
    const camT = { pos: [T.x + 2.6, T.y + 1.8, T.z - 2.4], look: [T.x, T.y + 1.1, T.z] }, camS = { pos: [S.x - 2.2, S.y + 1.7, S.z + 2.2], look: [S.x, S.y + 1.2, S.z] }, camS2 = { pos: [S.x + 1.8, S.y + 1.6, S.z + 1.6], look: [S.x - 0.6, S.y + 1.4, S.z] };
    const steps = [
      { cam: camT, dur: 3.2, line: ['', 'A memory, golden at the edges. The big wooden house.'], act: () => { tint('radial-gradient(circle, rgba(255,226,170,.15) 30%, rgba(160,110,40,.65) 100%)'); g.player.teleport(V3(T.x + 0.9, T.y, T.z - 0.9), -0.8); if (girl) { girl.setEnabled(true); girl.setPos(T.x - 0.9, T.y, T.z + 0.8); girl.setYaw(Math.PI * 0.8); } FX.burst(V3(T.x, T.y + 1.4, T.z), '#ffd27a', 24, { up: 1 }); } },
      { cam: camT, line: ['', good[0]] }, ...(good[1] ? [{ cam: camT, line: ['HER', good[1]] }] : []),
      ...FIGHT.map(([who, l], k) => ({ cam: who === 'HER' ? camS2 : camS, line: [who, l], act: () => { if (k === 0) { g.player.teleport(V3(S.x, S.y, S.z), 0.4); if (girl) { girl.setPos(S.x - 0.4, S.y, S.z + 1.6); girl.setYaw(Math.PI); } }
        tint(k < 2 ? 'radial-gradient(circle, rgba(200,200,220,.1) 30%, rgba(70,40,90,.7) 100%)' : 'radial-gradient(circle, rgba(255,80,110,.12) 25%, rgba(60,0,30,.8) 100%)'); if (k === 3 && girl) { FX.burst(V3(S.x - 0.4, S.y + 1.2, S.z + 1.6), '#ff4fa3', 30, { up: 2 }); Audio.sfx('heart'); } } })),
      { cam: camS, dur: 3.4, line: ['LIL SYNN', '...What did I just do?'], act: () => { if (girl) girl.setEnabled(false); tint('radial-gradient(circle, rgba(0,0,0,0) 40%, rgba(20,10,30,.55) 100%)'); } },
    ];
    try { await new Cutscene(g, steps).run(); } finally { if (girl && g.s.area !== 'meadow') girl.setEnabled(false); g.player.teleport(back, backYaw); this.dropMemoryHouse(); ov.style.opacity = '0'; setTimeout(() => ov.remove(), 1400); }
  }
}
export function installDayNight(game) { const dn = new DayNight(game); game.dayNight = dn; const up = game.update.bind(game); game.update = dt => { up(dt); try { dn.update(dt); } catch (e) { console.error('[rth] daynight', e); } }; window.RTH_dn = dn; return dn; }
