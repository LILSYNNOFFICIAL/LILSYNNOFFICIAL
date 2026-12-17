// ROAD TO HER · the finale concert stage (2026-12-16, Hark; README 3.8 / owner log rows 37-38, 158).
// Canon (README "The concert"): the adventure becomes a concert: a stage, the lights rise, and the real recording of
// "Rescue You (Acoustic)" plays. The Girl reacts, LIL SYNN performs, and Shadow Man watches from a distance. Then the credits.
// buildStage() makes a small, cheap stage (about 1.5k triangles, glow materials only, no new textures, no lights: LOW budget safe)
// in front of the castle keep; concertSteps() returns the Cutscene steps; the song step holds until the acoustic track has played
// through once (Audio 'heard'), or a fallback time when the music cannot play (offline, blocked autoplay, muted stream error).
import { G, glowMat, pbr } from './gfx.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';

const B = window.BABYLON; const V3 = (x, y, z) => new B.Vector3(x, y, z);
export const STAGE_H = 0.6;   // stage deck height (m); a ground override makes it walkable

/** Stage centred at (x, z) on ground y, front edge facing -z (towards the audience). Returns { root, deck, top, update(dt, t), dispose() } */
export function buildStage(w, x, y, z, opt = {}) {
  const s = G.scene; const root = new B.TransformNode('concertStage', s); root.position.set(x, y, z); if (w && w.root) root.parent = w.root;   // disposed with the level
  const W = opt.width || 9, D = opt.depth || 5.5, H = STAGE_H; const meshes = [];
  const own = (m, mat, px, py, pz) => { m.parent = root; m.position.set(px, py, pz); m.material = mat; m.isPickable = false; meshes.push(m); return m; };
  const deckM = pbr('stageDeck', { color: '#1a1022', rough: 0.35, metal: 0.2 }); const trussM = pbr('stageTruss', { color: '#c9c3d6', metal: 0.85, rough: 0.35 });
  const deck = own(B.MeshBuilder.CreateBox('stageDeck', { width: W, height: H + 1.4, depth: D }, s), deckM, 0, (H - 1.4) / 2, 0);   // skirt runs 1.4 m into sloped ground deck.receiveShadows = true;
  own(B.MeshBuilder.CreateBox('stageEdge', { width: W + 0.1, height: 0.07, depth: 0.07 }, s), glowMat('stageEdgeM', '#ff4fd8', 1.6), 0, H + 0.02, -D / 2);
  own(B.MeshBuilder.CreateBox('stageStep', { width: 2.2, height: H / 2, depth: 0.7 }, s), deckM, 0, H / 4, -D / 2 - 0.35);
  // truss: two towers + a top beam
  for (const sx of [-1, 1]) own(B.MeshBuilder.CreateBox('stageTower', { width: 0.35, height: 5.2, depth: 0.35 }, s), trussM, sx * (W / 2 - 0.2), H + 2.6, D / 2 - 0.4);
  own(B.MeshBuilder.CreateBox('stageBeam', { width: W, height: 0.35, depth: 0.35 }, s), trussM, 0, H + 5.2, D / 2 - 0.4);
  own(B.MeshBuilder.CreateBox('stageBeamF', { width: W, height: 0.3, depth: 0.3 }, s), trussM, 0, H + 4.6, -D / 2 + 0.6);
  for (const sx of [-1, 1]) own(B.MeshBuilder.CreateBox('stageTowerF', { width: 0.3, height: 4.6, depth: 0.3 }, s), trussM, sx * (W / 2 - 0.2), H + 2.3, -D / 2 + 0.6);
  // LED wall behind him: 12 vertical bars that pulse with the music
  const bars = []; const BN = 12, bw = (W - 1.2) / BN;
  own(B.MeshBuilder.CreateBox('stageWall', { width: W - 0.8, height: 4, depth: 0.12 }, s), deckM, 0, H + 2.4, D / 2 - 0.05);
  for (let i = 0; i < BN; i++) { const m = glowMat('stageBar' + i, i % 2 ? '#ff4fd8' : '#8a5aff', 1.6); m.backFaceCulling = false; const b = own(B.MeshBuilder.CreatePlane('stageBar', { width: bw * 0.86, height: 3.6 }, s), m, -W / 2 + 0.6 + bw * (i + 0.5), H + 2.4, D / 2 - 0.14); bars.push(b); }
  // mic stand where he sings
  const micM = pbr('stageMic', { color: '#2a2a30', metal: 0.9, rough: 0.3 });
  own(B.MeshBuilder.CreateCylinder('micStand', { height: 1.45, diameter: 0.04, tessellation: 6 }, s), micM, 0, H + 0.72, -0.9);
  own(B.MeshBuilder.CreateCylinder('micBase', { height: 0.04, diameter: 0.45, tessellation: 10 }, s), micM, 0, H + 0.02, -0.9);
  own(B.MeshBuilder.CreateSphere('micHead', { diameter: 0.11, segments: 6 }, s), glowMat('micHeadM', '#ffd36a', 1.3), 0, H + 1.48, -0.95);
  // light beams: additive cones hanging from the front beam, swept with the beat
  const beamCols = ['#ff4fd8', '#ffd36a', '#8ad8ff', '#ff8ad8', '#b98aff', '#ffd36a']; const beams = [];
  beamCols.forEach((c, i) => { const m = glowMat('stageBeamL' + i, c, 1.0, 0.16); m.alphaMode = B.Engine.ALPHA_ADD; m.disableDepthWrite = true; m.backFaceCulling = false;
    const piv = new B.TransformNode('stageBeamPiv', s); piv.parent = root; piv.position.set(-W / 2 + 0.9 + i * (W - 1.8) / 5, H + 4.45, -D / 2 + 0.6);
    const cone = B.MeshBuilder.CreateCylinder('stageCone', { height: 6, diameterTop: 0.12, diameterBottom: 2.2, tessellation: 12, cap: B.Mesh.NO_CAP }, s); cone.parent = piv; cone.position.y = -3; cone.material = m; cone.isPickable = false; meshes.push(cone);
    beams.push({ piv, m, ph: i * 1.1 }); });
  meshes.forEach(m => { m.metadata = Object.assign({}, m.metadata || {}, { noCull: true }); });
  // walkable deck
  const x0 = x - W / 2, x1 = x + W / 2, z0 = z - D / 2, z1 = z + D / 2, top = y + H;
  const over = (px, pz) => (px > x0 && px < x1 && pz > z0 && pz < z1) ? top : null; if (w && w.groundOverrides) w.groundOverrides.push(over); if (w && w.disposers) w.disposers.push(() => { const i = w.groundOverrides.indexOf(over); if (i >= 0) w.groundOverrides.splice(i, 1); });
  let lights = 0;   // 0 = dark stage, rises to 1 ("the lights rise")
  return {
    root, deck, top, beams, bars,
    rise(v) { lights = v; },
    update(dt, t) {
      const lv = Math.min(1, Math.max(0, lights)); const e = Math.min(1, ((Audio.beat && Audio.beat.energyAvg) || 0) / 140);
      bars.forEach((b, i) => { const k = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.2 + i * 0.55)) * (0.6 + e); b.material.alpha = 1; b.visibility = 0.35 + 0.65 * lv * Math.min(1, k); });
      beams.forEach((o, i) => { o.piv.rotation.z = Math.sin(t * 0.8 + o.ph) * 0.45; o.piv.rotation.x = -0.35 + Math.cos(t * 0.6 + o.ph) * 0.25; o.m.alpha = 0.16 * lv; });
    },
    dispose() { if (w && w.groundOverrides) { const i = w.groundOverrides.indexOf(over); if (i >= 0) w.groundOverrides.splice(i, 1); } root.dispose(false, true); },
  };
}

/** True once the finale song has played through (or could not play). */
function songDone(st, t, trackId) {
  const L = Audio.list || {}; const id = trackId || L.endingTrackId;
  if (id && Audio.heard && Audio.heard.has(id)) return true;
  const el = Audio.el; const playing = !!(el && !el.paused && Audio.current && Audio.current.id === id && el.currentTime > 0);
  if (playing) st._seen = true;
  if (st._seen && Audio.current && Audio.current.id !== id) return true;   // the rotation moved on (song ended)
  if (!st._seen && t > 8) return t > 24;   // no music after 8 s (offline / blocked / error): a 24 s concert, then the credits
  return t > 420;   // safety cap
}

/** Cutscene steps for the concert. P = { stage, kp (stage centre), y (ground), girl, sm, player } */
export function concertSteps(g, P) {
  const { stage, x, z, y } = P; const top = stage.top; let T = 0;
  const tick = dt => { T += dt; stage.update(dt, T); };
  const songStep = { cam: { pos: [x - 2.2, top + 2.0, z - 9.5], look: [x, top + 1.5, z] }, camDur: 2.5, dur: 9999,
    line: null, act: (skipping) => { if (skipping) return; if (P.trackId) Audio.playId(P.trackId, true); else Audio.playEnding(); },
    tick: (dt, t) => { tick(dt); if (songDone(songStep, t, P.trackId)) songStep.dur = 0.01; } };
  return [
    { cam: { pos: [x, top + 7, z - 18], look: [x, top + 2, z] }, dur: 3.2, line: ['', 'The adventure becomes a concert.'], act: () => { stage.root.setEnabled(true); stage.rise(0.05); }, tick },
    { cam: { pos: [x, top + 3.5, z - 12], look: [x, top + 1.6, z] }, dur: 3.2, line: ['', 'A stage. The lights rise.'], tick: (dt, t) => { tick(dt); stage.rise(Math.min(1, t / 2.5)); } },
    songStep,
    { cam: { pos: [x + 2.5, y + 1.7, z - 7.5], look: [x, top + 1.5, z] }, dur: 4, line: ['', 'She listens. Far back, Shadow Man watches, his purpose understood.'], tick },
  ];
}

// ---------------- 1003 The Hidden Concert Stage (code HEADLINER; README 5.5, owner log 158) ----------------
// A night venue: the stage at the hub, a crowd of glowing light sticks in front, and a Perform prompt on the deck. Perform opens the
// set list (every song in the music list); the chosen song plays through on the stage (Skip ends it), then LIL SYNN is back on the
// deck and can play another. The first full show marks the level done (secret worlds are not needed to beat the game). No new
// story, items or dialogue are invented here: rewards for it are UNRESOLVED (owner).
export function headlinerFlow(g, L, w, P, api) {
  const s = g.s, G0 = w.goal, hub = P.hub, sx = hub.x, sz = hub.z + 4; const sy = Math.max(...[[-4.5, -2.8], [4.5, -2.8], [-4.5, 2.8], [4.5, 2.8], [0, 0]].map(([dx, dz]) => w.height(sx + dx, sz + dz)));
  const stage = buildStage(w, sx, sy, sz); g._stage = stage; stage.rise(0.6);
  // crowd: light sticks on thin instances (one draw call), swaying
  const stick = B.MeshBuilder.CreateBox('crowdStick', { width: 0.05, height: 0.42, depth: 0.05 }, G.scene); stick.material = glowMat('crowdStickM', '#ffd8ff', 1.6); stick.parent = w.root; stick.isPickable = false;
  const N = G.P.lite ? 90 : 160, base = []; for (let k = 0; k < N; k++) { const a = Math.random() * Math.PI, d = 6 + Math.random() * 12; const x = sx + Math.cos(a) * d * 1.3, z = sz - 3.5 - Math.sin(a) * d; base.push([x, w.height(x, z) + 1.6 + Math.random() * 0.5, z, Math.random() * 6]); }
  const buf = new Float32Array(N * 16); const M = new B.Matrix(); const q = new B.Quaternion(); const one = new B.Vector3(1, 1, 1); const pos = new B.Vector3();
  const pose = t => { base.forEach(([x, y, z, ph], k) => { B.Quaternion.RotationYawPitchRollToRef(0, 0, Math.sin(t * 2.4 + ph) * 0.5, q); pos.set(x, y + Math.max(0, Math.sin(t * 4.8 + ph)) * 0.12, z); B.Matrix.ComposeToRef(one, q, pos, M); M.copyToArray(buf, k * 16); }); stick.thinInstanceSetBuffer('matrix', buf, 16, false); };
  pose(0); let T = 0; w.updaters.push(dt => { T += dt; pose(T); if (!g.cut) stage.update(dt, T); });
  G0.text = 'Take the stage: climb up and Perform.'; G0.progress = () => (s.lvl && s.lvl.done && s.lvl.done[1003]) ? 'Show played. Play another, or take the Pink Whale.' : ''; api.objective(); g.setMarker(new B.Vector3(sx, stage.top, sz - 0.6));
  const perform = async (forced) => {
    const list = ((Audio.list && Audio.list.tracks) || []).filter(t => t && t.id);
    const pick = forced || await new Promise(res => { if (!list.length) return res(null); g.paused = true;
      UI.openModal(`<h2>🎤 SET LIST</h2><p style="color:#bba7e8">Pick the song for this show. It plays all the way through (Skip ends the show early).</p>${list.map(t => `<div class="item"><div class="nm"><b>${t.title}</b><small>${t.folder || ''}</small></div><button class="btn sm" data-hsong="${t.id}">Play</button></div>`).join('')}<div class="row"><span></span><button class="btn sm" id="hsCancel">Back</button></div>`, () => { g.paused = false; res(null); });
      document.querySelectorAll('[data-hsong]').forEach(b => b.onclick = () => { UI.closeModal(); g.paused = false; res(b.dataset.hsong); });
      document.getElementById('hsCancel').onclick = () => { UI.closeModal(); g.paused = false; res(null); }; });
    if (!pick && list.length) return;
    g.player.teleport(new B.Vector3(sx, stage.top + 0.05, sz - 0.4), Math.PI); stage.rise(0.05);
    const steps = concertSteps(g, { stage, x: sx, z: sz, y: sy, player: g.player, trackId: pick || undefined }).filter((st, i) => i === 1 || i === 2);
    steps[0].line = ['', 'The lights rise. The crowd goes quiet.'];
    await new (await import('./story.js')).Cutscene(g, steps).run(); stage.rise(0.6);
    if (Audio._unfix) { try { Audio._unfix(); } catch (e) {} }
    const S = s.lvl || (s.lvl = { done: {} }); S.done = S.done || {}; const first = !S.done[1003]; S.done[1003] = 1; g.save(); api.objective();
    // show rewards (Hark design, owner may change): first show 30 SYN + 80 XP + the Headliner Pass (double with GOLDENTICKET); later shows 3 SYN each, the first 20 after that
    const gold = (await import('./save.js')).Store.codes.unlocked.includes('GOLDENTICKET') ? 2 : 1; s.flags = s.flags || {}; s.flags.shows = (s.flags.shows || 0) + 1;
    if (first) { s.syn += 30 * gold; g.addXP(80 * gold); s.loot = s.loot || {}; s.loot['🎤 Headliner Pass'] = 1; UI.toast(`🎤 Headliner: first show! +${30 * gold} SYN · 🎤 Headliner Pass. The crowd wants an encore.`, 3600); }
    else if (s.flags.shows <= 21) { s.syn += 3; UI.toast('🎤 Another show played: +3 SYN'); } else UI.toast('🎤 Another show played.');
    UI.updateHud(); g.save();
  };
  g.addInteract('perform', new B.Vector3(sx, stage.top, sz - 0.4), 'Perform', () => { perform(); });
  // ENCORE (code, after the ending): the final performance replays on this stage, Rescue You (Acoustic)
  if (g._encore) { g._encore = 0; const id = Audio.list && Audio.list.endingTrackId; let et = 0, go = true;   // start once the level is up (intro card gone, playing, no cutscene)
    w.updaters.push(dt => { if (!go) return; et += dt; if (et < 1.5 || g.cut || g.paused || g.state !== 'play' || (UI.modalOpen && UI.modalOpen())) return; go = false; perform(id || null); }); }
}
