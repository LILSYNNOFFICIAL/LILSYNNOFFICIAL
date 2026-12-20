// ROAD TO HER · INSIDE THE WHALE: the Dreaming Whale adventure (README 5.4, README 193, Hark design, owner may change).
// README 5.4 text: "floating gardens, waterfalls and glowing chambers. Talk to the whale, help tiny creatures, solve musical puzzles, find
// treasure and a lost kitten, help the whale through music, and travel between dimensions. Side quests: fight little starfish and other
// creatures to level up weapons and gear. A possible hiding place of the lost microphone." The hub deck itself stays mob-free (owner spec);
// this is a SIDE AREA reached from the glowing ring on the deck, built like the dream worlds (a small island high above the level, no level load).
// Everything inside is Hark design: the whale (talk), 4 Pips (tiny creatures), 2 musical puzzles (3 pitch crystals, 4 bells), the lost
// kitten behind the waterfall, a starfish arena (kills level the equipped weapon, +1 level per 5, max 10), and a finale that points at the
// 3-6-9 melody routes. Rewards once: puzzle chests, kitten, whale song. Leave = the glowing spot, back on the deck.
import { G, pbr, glowMat, scopeAllLights } from './gfx.js';
import { UI, WEAPONS } from './ui.js';
import { Audio } from './audio.js';
import { FX, Enemy, makeKitten } from './entities.js';
import { openMelodyPad, MELODIES } from './melody.js';   // README 194: 3-6-9 melody routes
const B = window.BABYLON; const V3 = (x, y, z) => new B.Vector3(x, y, z);
export const WD = { y: 300, HW: 14, STAR_N: 6, STARS_PER_LV: 5, P1: [0, 2, 1], P2: [1, 3, 0, 2] };   // P1: crystal order, P2: bell order (indices)
const NOTE = ['C', 'E', 'G'], BELL = ['first', 'second', 'third', 'fourth'];

export async function enterDream(g) {
  const H = g._whaleHub; if (!H || g._wdream || g.cut) return false; const S = g.s; S.flags = S.flags || {}; const F = S.flags;
  const w = g.world, s = G.scene, { HW } = WD; const bd = w.bounds; const O = V3(bd ? bd.x : 0, WD.y, bd ? bd.z : 0);
  UI.fade(true); await new Promise(r => setTimeout(r, 400));
  const root = new B.TransformNode('whaleDream', s); root.parent = w.root; root.position.copyFrom(O);
  const meshes = []; const reg = (m, cam = true) => { m.parent = m.parent || root; m.isPickable = false; if (cam) w.cam(m); meshes.push(m); return m; };
  const M = { floor: pbr('wdFloor', { color: '#f7d3e6', rough: 0.85 }), grass: pbr('wdGrass', { color: '#7fd89a', rough: 0.9 }), wall: pbr('wdWall', { color: '#e8a2c8', rough: 0.6 }), pink: glowMat('wdPink', '#ff7ad8', 1.5), cyan: glowMat('wdCyan', '#7ff6ff', 1.6), gold: glowMat('wdGold', '#ffd27a', 1.6),
    water: glowMat('wdWater', '#8ae8ff', 1.0, 0.55), sand: pbr('wdSand', { color: '#ffe2b8', rough: 0.95 }), stone: pbr('wdStone', { color: '#d8d0e0', rough: 0.5 }) };
  const box = (bw, bh, bd2, m, x, y, z, ry = 0) => { const b = B.MeshBuilder.CreateBox('wd', { width: bw, height: bh, depth: bd2 }, s); b.material = m; b.position.set(x, y, z); b.rotation.y = ry; return reg(b); };
  const cyl = (d1, d2, h, m, x, y, z, tess = 12) => { const c = B.MeshBuilder.CreateCylinder('wd', { height: h, diameterTop: d2, diameterBottom: d1, tessellation: tess }, s); c.material = m; c.position.set(x, y, z); return reg(c); };
  const sph = (d, m, x, y, z, sy = 1) => { const c = B.MeshBuilder.CreateSphere('wd', { diameter: d, segments: 10 }, s); c.material = m; c.position.set(x, y, z); c.scaling.y = sy; return reg(c); };
  box(HW * 2, 0.3, HW * 2, M.floor, 0, -0.15, 0);
  for (const [x, z, sx, sz] of [[0, HW, HW * 2, 0.3], [0, -HW, HW * 2, 0.3], [HW, 0, 0.3, HW * 2], [-HW, 0, 0.3, HW * 2]]) box(sx, 0.5, sz, M.pink, x, 0.25, z);
  // floating gardens (north-west): grass discs with flowers; a glowing chamber arch
  const flowers = ['#ff7ac8', '#ffd23f', '#7ae0ff', '#a98aff'];
  for (const [x, z, d] of [[-8, 9, 6], [-4, 11.5, 4], [-11, 5, 4]]) { cyl(d, d * 0.8, 0.5, M.grass, x, 0.25, z, 16); for (let k = 0; k < 6; k++) { const a = k * 1.05, r = d * 0.32; sph(0.28, pbr('wdFl' + (k % 4), { color: flowers[k % 4], rough: 0.5 }), x + Math.cos(a) * r, 0.7, z + Math.sin(a) * r, 0.8); } }
  // waterfall (west wall) with the kitten's hollow behind it
  box(0.2, 7, 5, M.water, -HW + 0.6, 3.5, -4); box(0.6, 0.3, 5.4, M.cyan, -HW + 0.6, 0.15, -4); cyl(2.4, 2.4, 0.06, M.cyan, -HW + 2.5, 0.04, -4, 16);
  // the Dreaming Whale: a great glowing heart-orb on a plinth (north centre); she hums
  cyl(3.4, 3.0, 0.7, M.stone, 0, 0.35, 10.5, 14); const orb = sph(3.2, M.pink, 0, 2.8, 10.5); const halo = B.MeshBuilder.CreateTorus('wdHalo', { diameter: 4.4, thickness: 0.08, tessellation: 32 }, s); halo.material = M.cyan; halo.parent = root; halo.position.set(0, 2.8, 10.5); reg(halo, false);
  // puzzle 1: three pitch crystals (east), puzzle 2: four bells (south-east)
  const cr = [0, 1, 2].map(k => { const c = B.MeshBuilder.CreatePolyhedron('wdCr' + k, { type: 1, size: 0.5 + k * 0.12 }, s); c.material = glowMat('wdCrM' + k, ['#ff7ad8', '#ffd23f', '#7ff6ff'][k], 0.9); c.parent = root; c.position.set(9, 1.1 + k * 0.25, -2 + k * 2.4); c.scaling.y = 1.6; reg(c); cyl(0.9, 1.1, 0.4 + k * 0.25, M.stone, 9, 0.2 + k * 0.12, -2 + k * 2.4, 8); return c; });
  const bells = [0, 1, 2, 3].map(k => { const c = B.MeshBuilder.CreateCylinder('wdBell' + k, { height: 0.8, diameterTop: 0.25, diameterBottom: 0.9, tessellation: 14 }, s); c.material = glowMat('wdBellM' + k, ['#ffd27a', '#ffb0e0', '#a9f0ff', '#c8ffb0'][k], 0.9); c.parent = root; c.position.set(4 + k * 1.7, 1.3, -9.5); reg(c); box(0.08, 1.2, 0.08, M.stone, 4 + k * 1.7, 0.6, -9.5); return c; });
  // starfish arena (south-west): a sand ring
  cyl(11, 11, 0.12, M.sand, -4, 0.05, -8, 24);
  // the exit: a glowing spot on the east edge of the middle
  cyl(2, 2, 0.06, M.gold, 0, 0.04, -1.0, 20);
  const over = (x, z) => (Math.abs(x - O.x) < HW && Math.abs(z - O.z) < HW) ? O.y : null; w.groundOverrides.push(over);
  const walls = [w.addBox(O.x, O.z + HW, HW, 0.3), w.addBox(O.x, O.z - HW, HW, 0.3), w.addBox(O.x - HW, O.z, 0.3, HW), w.addBox(O.x + HW, O.z, 0.3, HW), w.addBox(O.x, O.z + 10.5, 1.6, 1.6)];
  const light = new B.PointLight('wdLight', O.add(V3(0, 7, 2)), s); light.intensity = 10; light.range = 30; light.diffuse = B.Color3.FromHexString('#ffd8ea');
  const ids = ['wdLeave', 'wdWhale']; const at = v => O.add(v); const add = (id, v, label, fn, verb, r = 2.0) => { if (!ids.includes(id)) ids.push(id); g.addInteract(id, at(v), label, fn, { verb, r }); };
  // ---------- the Pips (tiny creatures) ----------
  const pips = [['Pip', V3(-6, 0, 6), 'The whale is shy. She only answers when someone hums to her. Try the three crystals in the east: low, high, then the one between.'],
    ['Mip', V3(6, 0, 4), 'Sh! The bells in the south-east remember a song. The whale hums it: second, fourth, first, third.'],
    ['Dip', V3(-10, 0, -9), 'A kitten ran behind the waterfall and is too scared to come out. Walk right up to the water, she is waiting in the hollow.'],
    ['Lip', V3(3, 0, -4), 'The starfish used to be friends. Now they bite. Tap them gently with your weapon, again and again, and your weapon grows stronger.']];
  const pipMeshes = pips.map(([n, p, t], k) => { const b = sph(0.5, pbr('wdPip' + k, { color: flowers[k], rough: 0.5, emissive: flowers[k], ei: 0.35 }), p.x, 0.35, p.z, 1.0);
    for (const sx of [-1, 1]) { const e = B.MeshBuilder.CreateSphere('wdPe', { diameter: 0.1 }, s); e.material = pbr('wdPeM', { color: '#101018' }); e.parent = b; e.position.set(sx * 0.1, 0.08, 0.2); e.isPickable = false; meshes.push(e); }
    add('wdPip' + k, p, `Talk to ${n}`, () => UI.say(n.toUpperCase(), t), 'Talk', 1.8); return b; });
  // ---------- puzzles ----------
  const R = { p1: [], p2: [] }; let chest1 = null, chest2 = null;
  const flash = (m, hex) => { try { FX.burst(m.getAbsolutePosition(), hex, 10, { up: 0.8 }); } catch (e) {} };
  const reward = (key, label, syn, xp) => { if (F[key]) { UI.toast(`${label}: already opened`); return; } F[key] = 1; S.syn += syn; g.addXP && g.addXP(xp); Audio.sfx('chest'); UI.toast(`${label}: +${syn} SYN, +${xp} XP`, 3200); g.save && g.save(); };
  cr.forEach((c, k) => add('wdCr' + k, V3(9 - 0.8, 0, -2 + k * 2.4), `Hum the ${NOTE[k]} crystal`, () => { Audio.sfx('bell'); flash(c, ['#ff7ad8', '#ffd23f', '#7ff6ff'][k]); if (F.wd_p1) { UI.toast(`${NOTE[k]}`); return; }
    R.p1.push(k); const i = R.p1.length - 1; if (WD.P1[i] !== k) { R.p1 = []; UI.toast('The crystals fall silent. Start again.'); return; }
    if (R.p1.length === WD.P1.length) { R.p1 = []; reward('wd_p1', 'The crystals sing a chord. A chest of light', 25, 60); } else UI.toast(`${R.p1.length} / ${WD.P1.length}`); }, 'Hum', 1.6));
  bells.forEach((c, k) => add('wdBell' + k, V3(4 + k * 1.7, 0, -8.3), `Ring the ${BELL[k]} bell`, () => { Audio.sfx('bell'); flash(c, '#ffd27a'); c.rotation.z = 0.25; setTimeout(() => { c.rotation.z = 0; }, 160); if (F.wd_p2) return;
    R.p2.push(k); const i = R.p2.length - 1; if (WD.P2[i] !== k) { R.p2 = []; UI.toast('A sour note. The bells go still.'); return; }
    if (R.p2.length === WD.P2.length) { R.p2 = []; reward('wd_p2', 'The whale\u2019s song is whole. A pearl drops from the ceiling', 40, 80); F.whalePearl = 1; } else UI.toast(`${R.p2.length} / ${WD.P2.length}`); }, 'Ring', 1.5));
  // the lost kitten behind the waterfall
  const kit = makeKitten('#f4f0e8'); kit.parent = root; kit.position.set(-HW + 2.5, 0.05, -4); kit.scaling.setAll(1.6); kit.getChildMeshes().forEach(m => { w.cam(m); meshes.push(m); }); meshes.push(kit);
  add('wdKitten', V3(-HW + 3.4, 0, -4), F.wd_kit ? 'The kitten purrs' : 'Pet the lost kitten', () => { if (F.wd_kit) { UI.toast('\ud83d\udc31 Purr.'); return; } F.wd_kit = 1; S.syn += 30; g.addXP && g.addXP(70); FX.burst(at(V3(-HW + 2.5, 1, -4)), '#ffb0e0', 20, { up: 1.4 }); Audio.sfx('heart');
    UI.say('THE LOST KITTEN', 'She presses her whole face into your hand and purrs loud enough to shake the waterfall. (+30 SYN, +70 XP) She trots after the nearest Pip. They are friends now.'); g.save && g.save(); }, 'Pet', 1.9);
  // ---------- the starfish ----------
  const stars = []; const spawnStars = () => { for (let k = stars.length; k < WD.STAR_N; k++) { const a = Math.random() * 6.283, d = 2 + Math.random() * 3.6; const p = at(V3(-4 + Math.cos(a) * d, 0.05, -8 + Math.sin(a) * d)); const e = new Enemy('starfish', p, { aggro: 14, leash: 18, hpMul: 1, dmgMul: 0.8 }); e.state = 'chase'; g.enemies.push(e); stars.push(e); } };
  spawnStars();
  S.whaleStars = S.whaleStars || 0; const off = g.on('defeat', e => { if (!e || e.kind !== 'starfish') return; const i = stars.indexOf(e); if (i >= 0) stars.splice(i, 1); S.whaleStars++; S.syn += 1;
    if (S.whaleStars % WD.STARS_PER_LV === 0) { const k = S.weapon; if (k && k !== 'notes' && S.weapons[k] && S.weapons[k] < 10) { S.weapons[k]++; UI.toast(`\u2B50 ${WEAPONS[k] ? WEAPONS[k].name : k} reached Lv ${S.weapons[k]}`, 3000); } else UI.toast(`\u2B50 ${S.whaleStars} starfish`, 2000); } else UI.toast(`\u2B50 ${S.whaleStars % WD.STARS_PER_LV} / ${WD.STARS_PER_LV} to the next weapon level`, 1600);
    setTimeout(() => { if (g._wdream) spawnStars(); }, 5000); });
  // ---------- the whale ----------
  const talkWhale = () => { const done = F.wd_p1 && F.wd_p2 && F.wd_kit;
    if (!F.wd_met) { F.wd_met = 1; UI.say('THE DREAMING WHALE', 'Oh. Someone small and warm. I have carried songs across the sky for a very long time, and I have lost three of them. A chord, a melody, and a kitten who loved to hear them. Would you help me?'); return; }
    if (!done) { UI.say('THE DREAMING WHALE', `Chord ${F.wd_p1 ? '\u2714' : '\u2022'}  Melody ${F.wd_p2 ? '\u2714' : '\u2022'}  Kitten ${F.wd_kit ? '\u2714' : '\u2022'}. The Pips will tell you where to listen.`); return; }
    if (!F.wd_song) { F.wd_song = 1; S.syn += 50; g.addXP && g.addXP(150); Audio.sfx('heart'); FX.burst(at(V3(0, 3, 10)), '#ffd2f0', 40, { up: 2 });
      UI.say('THE DREAMING WHALE', 'You gave me the chord, the melody and the kitten. Listen: three notes, then six, then nine. That is how the old doors open. Music is a way between places, little one. (+50 SYN, +150 XP) Sing to me at my side, and I will tell you one old song at a time.'); g.save && g.save(); return; }
    const keys = Object.keys(MELODIES); const next = keys.find(k => !F['melHint_' + k]);
    if (next) { F['melHint_' + next] = 1; g.save && g.save(); UI.say('THE DREAMING WHALE', `An old song, hummed once: \u201c${MELODIES[next].hint}\u201d  (${keys.filter(k => F['melHint_' + k]).length} / ${keys.length}; talk to me again for the next; the Journal keeps them.)`); }
    else UI.say('THE DREAMING WHALE', 'That is every song I know. Sing them at my side and I will carry you through.'); };
  const sing = () => { if (!F.wd_song) { UI.say('THE DREAMING WHALE', 'Help me first, little one. Then we will sing.'); return; }
    openMelodyPad(g, { title: 'Sing to the whale', sub: 'Three, six or nine notes', blurb: 'The whale listens to your last notes. A true old song opens a door.', onMatch: k => { F['melHint_' + k] = 1; F['melSung_' + k] = 1; g.save && g.save(); setTimeout(() => { import('./dreamworlds.js').then(m => m.openDreamWorld(g, k)); }, 200); return true; } }); };
  add('wdSing', V3(2.2, 0, 8.3), 'Sing to the Dreaming Whale (melody pad)', sing, 'Sing', 2.2);
  add('wdWhale', V3(0, 0, 8.3), 'Talk to the Dreaming Whale', talkWhale, 'Talk', 2.6);
  // ---------- leave ----------
  const cleanup = () => { if (!g._wdream) return; g._wdream = null; off && off(); for (const id of ids) g.removeInteract(id); for (const b of walls) { const i = w.boxes.indexOf(b); if (i >= 0) w.boxes.splice(i, 1); } const i = w.groundOverrides.indexOf(over); if (i >= 0) w.groundOverrides.splice(i, 1);
    for (const e of stars) { e.alive = false; try { e.root.dispose(false, true); } catch (er) {} } g.enemies = g.enemies.filter(e => e.kind !== 'starfish'); const cm = new Set(meshes); w.camMeshes = w.camMeshes.filter(m => !cm.has(m)); light.dispose(); root.dispose(false, true); setTimeout(scopeAllLights, 50); };
  const hubLeave = H.leave; H.leave = (silent) => { cleanup(); H.leave = hubLeave; hubLeave(silent); };
  add('wdLeave', V3(0, 0, -1.0), 'Back to the whale\u2019s deck', () => { const back = H.O.add(V3(0, 0.05, 1.8)); cleanup(); H.leave = hubLeave; g.player.teleport(back, 0); UI.toast('Back on the deck.', 1800); }, 'Return', 1.7);
  let t0 = 0; w.updaters.push(dt => { if (!g._wdream || g._wdream.root !== root) return; t0 += dt; orb.scaling.setAll(1 + Math.sin(t0 * 1.3) * 0.05); halo.rotation.x = t0 * 0.4; halo.rotation.z = t0 * 0.25; pipMeshes.forEach((m, k) => { m.position.y = 0.35 + Math.abs(Math.sin(t0 * 2 + k)) * 0.15; }); cr.forEach((c, k) => { c.rotation.y += dt * (0.4 + k * 0.1); }); });
  g._wdream = { root, O, cleanup, stars };
  g.player.teleport(at(V3(0, 0.05, -3)), 0); scopeAllLights();
  try { const seen = new Set(); const jobs = []; for (const m of meshes) { const mt = m.material; if (!mt || seen.has(mt) || !mt.forceCompilationAsync || m.sourceMesh) continue; seen.add(mt); jobs.push(mt.forceCompilationAsync(m).catch(() => {})); } await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  UI.fade(false); try { Audio.sfx('portal'); } catch (e) {}
  if (!F.wd_seen) { F.wd_seen = 1; UI.say('INSIDE THE WHALE', 'Floating gardens, a waterfall, glowing chambers. The Dreaming Whale is at the north end. Tiny Pips wander the island and know where everything is. Starfish snap in the sand to the south-west.'); }
  return true;
}
