// Realm 1 · Whispering Woods · Level 1 (hand-made prologue clearing) + Shadow Man's first test.
import { levelAtmosphere } from './graphics-pipeline.js';
import { World, makeLantern } from './world.js';
import { applyLook } from './lighting.js';
import { G, Tex, pbr, glowMat, spriteMat, fbm2, addShadowCaster, blobShadow, setSky, refreshEnv, grade, terrSubdiv } from './gfx.js';
import { FX, Enemy, makeChest, makeHooded } from './entities.js';
import { makeAutumnKid, makeLoganKid } from './kidnpcs.js';
import { Audio } from './audio.js';
import { UI, WEAPONS, CARDS } from './ui.js';
import { Input } from './input.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const flat = v => V3(v.x, 0, v.z);
function smooth(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }
function distPoly(x, z, poly) { let best = 1e9; for (let i = 0; i < poly.length - 1; i++) { const a = poly[i], b = poly[i + 1]; const abx = b[0] - a[0], abz = b[1] - a[1]; let t = ((x - a[0]) * abx + (z - a[1]) * abz) / (abx * abx + abz * abz); t = Math.max(0, Math.min(1, t)); const dx = x - (a[0] + abx * t), dz = z - (a[1] + abz * t); best = Math.min(best, dx * dx + dz * dz); } return Math.sqrt(best); }

export const R1 = { start: V3(0, 0, 0), fork: V3(0, 0, 38), rest: V3(0, 0, 78), merchant: V3(5, 0, 74), checkpoint: V3(-3, 0, 77), shrine: V3(-5, 0, 77), obelisk: V3(-22, 0, 86), pocketChest: V3(-25, 0, 90), arena: V3(0, 0, 128), level2Start: V3(0, 0, 145), grove: V3(0, 0, 198), keeper: V3(-4, 0, 6) };
const PATHS = [[[0, -6], [0, 20], [0, 38]], [[0, 38], [-14, 50], [-12, 64], [0, 78]], [[0, 38], [13, 52], [12, 66], [0, 78]], [[0, 78], [0, 100], [0, 116], [0, 145], [0, 170], [0, 198]], [[0, 80], [-14, 84], [-24, 88]]];
export function r1Height(x, z) {
  let h = fbm2(x * 0.03, z * 0.03, 21, 4) * 5 - 2 + fbm2(x * 0.1, z * 0.1, 22, 2) * 0.6;
  const dp = Math.min(...PATHS.map(p => distPoly(x, z, p))); h = h * smooth(2, 10, dp) + (1 - smooth(2, 10, dp)) * (fbm2(x * 0.03, z * 0.03, 21, 4) * 1.2);
  const da = Math.hypot(x - R1.arena.x, z - R1.arena.z); h = h * smooth(16, 24, da) + (1 - smooth(16, 24, da)) * 0.4;
  const dr = Math.hypot(x, z - 78); h = h * smooth(7, 13, dr) + (1 - smooth(7, 13, dr)) * 0.5;
  // forest walls: rise outside the play space
  h += smooth(14, 30, dp) * 6;
  return h;
}

export async function buildRealm1(game) {
  const w = new World('realm1'); const s = G.scene; w.heightFn = r1Height; w.bounds = { x: 0, z: 100, r: 145 };
  w.terrain(420, terrSubdiv(190), // LOW 86 (15k tris) · MEDIUM 133 · HIGH 190 (72k)
    (x, z, y) => {
    const dp = Math.min(...PATHS.map(p => distPoly(x, z, p))); const n = fbm2(x * 0.12, z * 0.12, 23, 3);
    let c = [0.16 + n * 0.08, 0.34 + n * 0.14, 0.2 + n * 0.06]; const pw = 1 - smooth(1.0, 2.4 + n, dp); c = c.map((v, i) => v * (1 - pw) + [0.42, 0.36, 0.26][i] * pw);
    const da = Math.hypot(x - R1.arena.x, z - R1.arena.z); if (da < 16) { const k = 1 - smooth(13, 16, da); c = c.map((v, i) => v * (1 - k) + [0.3, 0.3, 0.34][i] * k); }
    return c; }, 70);
  w.originX = 0; w.spawnPoint = R1.start.clone();
  // owner 2026-12-04: daytime almost always (night only rarely, by design choice per level). Bright emerald-forest day.
  setSky({ zenith: [0.24, 0.46, 0.86], horizon: [0.86, 0.92, 0.8], ground: [0.3, 0.36, 0.26], sunCol: [1.0, 0.95, 0.8], stars: 0.0, cloudCol: [1.0, 0.98, 0.95], clouds: 0.85, bright: 1.0 });
  s.fogColor = new B.Color3(0.7, 0.82, 0.74); s.fogDensity = 0.006; G.worldFog = 0.006;
  G.sun.direction = V3(0.3, -0.8, 0.5).normalize(); G.sun.intensity = 2.7; G.sun.diffuse = new B.Color3(1, 0.97, 0.86);
  G.hemi.diffuse = new B.Color3(0.92, 1, 0.94); G.hemi.groundColor = new B.Color3(0.26, 0.34, 0.22); G.hemi.intensity = 0.7;
  grade({ exposure: 1.0, contrast: 1.18, sat: 30, hHue: 120, sHue: 200 }); applyLook(w, { horizon: [0.86, 0.92, 0.8] }); refreshEnv(); levelAtmosphere(s, { biome: 'forest' });   // owner log 153
  // dense emerald forest
  const tA = w.treeTemplate('R1A', { h: 16, crown: 5.5, trunk: 1.0, leaf: '#3f9a5a', leafKey: 'R1A' }), tB = w.treeTemplate('R1B', { h: 12, crown: 4.2, trunk: 0.8, leaf: '#58b06a', leafKey: 'R1B' });
  tA.parent = tB.parent = w.root;
  let n = 0; const target = G.preset === 'LOW' ? 70 : 130; let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1800 && n < target; i++) { const x = (rnd() - 0.5) * 220, z = -30 + rnd() * 240; const dp = Math.min(...PATHS.map(p => distPoly(x, z, p))); if (dp < 6.5 || Math.hypot(x - R1.arena.x, z - R1.arena.z) < 20 || Math.hypot(x, z - 78) < 12 || Math.hypot(x - R1.grove.x, z - R1.grove.z) < 12) continue; w.placeTree(rnd() < 0.55 ? tA : tB, x, z, 0.8 + rnd() * 0.6, 0.9); n++; }
  for (let i = 0; i < 30; i++) { const x = (rnd() - 0.5) * 120, z = -10 + rnd() * 150; const dp = Math.min(...PATHS.map(p => distPoly(x, z, p))); if (dp < 4 || dp > 14) continue; w.rock(x, z, 0.6 + rnd() * 1.2, { mat: pbr('mossRock', { tex: Tex.moss(s), uv: 2, bump: Tex.normalNoise(s, 'tNrmR'), bumpLevel: 1, rough: 0.95 }) }); }
  // glowing plants + mushrooms
  const mush = glowMat('mushGlow', '#7affd0', 1.4), mush2 = glowMat('mushGlow2', '#ff7ad9', 1.3);
  // (game4 perf) mushrooms are 3 thin-instanced meshes (2 cap colours + stems) instead of ~120 separate low-segment-count
  // spheres/cylinders: 3 draw calls total and ~60 triangles per cap instead of ~1000.
  { const capA = [], capB = [], stems = [];
    for (let i = 0; i < 90; i++) { const x = (rnd() - 0.5) * 90, z = -6 + rnd() * 140; const dp = Math.min(...PATHS.map(p => distPoly(x, z, p))); if (dp < 2 || dp > 9) continue;
      const d = 0.4 + rnd() * 0.4; const y = r1Height(x, z); (rnd() < 0.7 ? capA : capB).push(B.Matrix.Compose(V3(d, d, d), B.Quaternion.Identity(), V3(x, y + 0.25, z))); stems.push(B.Matrix.Translation(x, y + 0.12, z)); }
    const thin = (name, mesh, mat, list) => { mesh.material = mat; mesh.isPickable = false; mesh.parent = w.root; const buf = new Float32Array(Math.max(1, list.length) * 16); list.forEach((m, i) => m.copyToArray(buf, i * 16)); mesh.thinInstanceSetBuffer('matrix', buf, 16, true); mesh.thinInstanceCount = list.length; mesh.thinInstanceRefreshBoundingInfo(false); mesh.freezeWorldMatrix(); return mesh; };
    thin('mcA', B.MeshBuilder.CreateSphere('mcA', { diameter: 1, slice: 0.5, segments: 6 }, s), mush, capA);
    thin('mcB', B.MeshBuilder.CreateSphere('mcB', { diameter: 1, slice: 0.5, segments: 6 }, s), mush2, capB);
    thin('ms', B.MeshBuilder.CreateCylinder('ms', { height: 0.3, diameter: 0.08, tessellation: 6 }, s), pbr('stemM', { color: '#e8f0e0', rough: 0.8 }), stems); }
  // god rays through the canopy
  const rayMat = spriteMat('rayM', Tex.ray(s), '#d8ffd0', 0.35); rayMat.alpha = 0.5;
  const nRays = G.P.lite ? 0 : G.preset === 'MEDIUM' ? 8 : 16; // overdraw-heavy transparent quads: none on LOW
  for (let i = 0; i < nRays; i++) { const x = (rnd() - 0.5) * 50, z = rnd() * 130; const r = B.MeshBuilder.CreatePlane('ray', { width: 4 + rnd() * 4, height: 30 }, s); r.position.set(x, r1Height(x, z) + 14, z); r.rotation.z = 0.35; r.rotation.y = rnd() * 3; r.billboardMode = 2; r.material = rayMat; r.parent = w.root; r.isPickable = false; }
  w.grass(G.P.grass * 0.6, () => { const x = (Math.random() - 0.5) * 100, z = -8 + Math.random() * 150; const dp = Math.min(...PATHS.map(p => distPoly(x, z, p))); if (dp < 1.4 || dp > 16 || Math.hypot(x - R1.arena.x, z - R1.arena.z) < 14) return null; return { x, z }; }, [0.55, 0.85, 0.7]);
  w.particles('wisps', { emitter: V3(0, 1, 60), box: [40, 4, 70], cap: 300, rate: 50, c1: '#a8ffd8ff', c2: '#7ad7ffff', minSize: 0.05, maxSize: 0.14, life: [3, 7], noise: 1.5 });
  w.particles('mist', { emitter: V3(0, 0.2, 60), box: [40, 0.5, 70], cap: 120, rate: 14, c1: '#c8ffe822', c2: '#9ad0c022', minSize: 3, maxSize: 7, life: [6, 10], d1: V3(-0.1, 0, -0.1), d2: V3(0.1, 0.05, 0.1) }).blendMode = B.ParticleSystem.BLENDMODE_STANDARD;
  // rest stop: checkpoint + shrine (+ merchant placed by game)
  const lamp = new B.TransformNode('r1lamp', s); lamp.parent = w.root; lamp.position.set(R1.checkpoint.x, r1Height(R1.checkpoint.x, R1.checkpoint.z), R1.checkpoint.z);
  const post = B.MeshBuilder.CreateCylinder('lp', { height: 2.6, diameterTop: 0.08, diameterBottom: 0.16 }, s); post.position.y = 1.3; post.parent = lamp; post.material = pbr('iron', { color: '#2b2433', metal: 0.8, rough: 0.4 });
  const lan = makeLantern('#7ad7ff'); lan.root.parent = lamp; lan.root.position.y = 2.7; lan.light.intensity = 0; w.lamp = { lan, lit: false }; w.addCircle(R1.checkpoint.x, R1.checkpoint.z, 0.2);
  const sh = new B.TransformNode('r1shrine', s); sh.parent = w.root; sh.position.set(R1.shrine.x, r1Height(R1.shrine.x, R1.shrine.z), R1.shrine.z);
  const base = B.MeshBuilder.CreateCylinder('sb', { height: 0.9, diameterTop: 0.7, diameterBottom: 1.0, tessellation: 8 }, s); base.position.y = 0.45; base.parent = sh; base.material = pbr('mossRock');
  const hs = B.MeshBuilder.CreateSphere('sh', { diameter: 0.4 }, s); hs.position.y = 1.25; hs.parent = sh; hs.material = glowMat('shrineGlow', '#ff4fa3', 1.8); w.addCircle(R1.shrine.x, R1.shrine.z, 0.5); w.shrine = { used: false };
  // side pocket: landmark obelisk + chest
  const ob = B.MeshBuilder.CreateBox('obelisk', { width: 0.9, height: 4.2, depth: 0.9 }, s); ob.position.set(R1.obelisk.x, r1Height(R1.obelisk.x, R1.obelisk.z) + 2.1, R1.obelisk.z); ob.parent = w.root; ob.material = pbr('obMat', { tex: Tex.stone(s), uv: 1, color: '#8fa39a', rough: 0.85 }); w.blob(R1.obelisk.x, R1.obelisk.z, 1.0); w.addCircle(R1.obelisk.x, R1.obelisk.z, 0.7); w.cam(ob);
  const obRune = B.MeshBuilder.CreatePlane('obr', { width: 0.5, height: 2.6 }, s); obRune.parent = ob; obRune.position.z = 0.46; obRune.rotation.y = Math.PI; obRune.material = glowMat('obRune', '#7affd0', 0.6); w.obRune = obRune;
  w.chest = makeChest(V3(R1.pocketChest.x, r1Height(R1.pocketChest.x, R1.pocketChest.z), R1.pocketChest.z), 0.8); w.chest.root.parent = w.root; w.addCircle(R1.pocketChest.x, R1.pocketChest.z, 0.55);
  // the boss arena: ring of stones + a barrier that rises when the fight starts
  const A = R1.arena; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; if (Math.abs(a - Math.PI * 1.5) < 0.3) continue; const x = A.x + Math.cos(a) * 15, z = A.z + Math.sin(a) * 15; const st = B.MeshBuilder.CreateBox('as', { width: 1.2, height: 3 + (i % 3), depth: 0.8 }, s); st.position.set(x, r1Height(x, z) + 1.5, z); st.rotation.y = -a; st.material = pbr('mossRock'); st.parent = w.root; w.blob(x, z, 1.1); w.addCircle(x, z, 0.7); w.cam(st); w.staticProps.push(st); }
  const bar = B.MeshBuilder.CreateCylinder('barrier', { height: 6, diameter: 32, tessellation: 64, cap: B.Mesh.NO_CAP, sideOrientation: B.Mesh.DOUBLESIDE }, s); bar.position.set(A.x, 2.5, A.z); bar.parent = w.root;
  const bm = glowMat('barrierM', '#9a4dff', 0.8, 0.18); bm.backFaceCulling = false; bar.material = bm; bar.setEnabled(false); w.barrier = bar; bar.isPickable = false;
  w.particles('arenaP', { emitter: V3(A.x, 0.2, A.z), box: [14, 0.5, 14], cap: 120, rate: 20, c1: '#b06cffaa', c2: '#ff4fd8aa', minSize: 0.05, maxSize: 0.15, life: [2, 5], d1: V3(0, 0.3, 0), d2: V3(0, 0.8, 0) });
  const grove = new B.TransformNode('quietGrove', s); grove.parent = w.root; grove.position.set(R1.grove.x, r1Height(R1.grove.x, R1.grove.z), R1.grove.z);
  const groveStone = pbr('groveStone', { color: '#526b58', tex: Tex.moss(s), uv: 1, rough: 0.95 });
  const groveRune = glowMat('groveRune', '#7affd0', 1.2);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2; const x = Math.cos(a) * 5, z = Math.sin(a) * 5;
    const stone = B.MeshBuilder.CreateCylinder('groveStone', { height: 2.1 + (i % 3) * 0.3, diameterTop: 0.65, diameterBottom: 0.9, tessellation: 7 }, s);
    stone.position.set(x, 1.05 + (i % 3) * 0.15, z); stone.rotation.y = -a; stone.parent = grove; stone.material = groveStone; w.staticProps.push(stone); w.blob(R1.grove.x + x, R1.grove.z + z, 0.8);
    const rune = B.MeshBuilder.CreatePlane('groveRune', { width: 0.16, height: 1.1 }, s); rune.position.set(x, 1.25, z + 0.46); rune.rotation.y = Math.PI; rune.parent = grove; rune.material = groveRune; rune.setEnabled(false);
  }
  const core = B.MeshBuilder.CreateSphere('groveCore', { diameter: 1.2, segments: 12 }, s); core.position.y = 1.3; core.parent = grove; core.material = glowMat('groveCoreM', '#a8ffd8', 2.2); core.setEnabled(false);
  const groveLight = new B.PointLight('groveLight', V3(0, 1.5, 0), s); groveLight.parent = grove; groveLight.diffuse = new B.Color3(0.45, 1, 0.72); groveLight.intensity = 0; groveLight.range = 16; // lit by intensity, never toggled (a toggle recompiles every lit material)
  w.groveCore = core; w.groveLight = groveLight;
  // merge static rocks / standing stones by material (one draw call per material instead of ~50)
  w.mergeList(w.staticProps);
  return w;
}

export function setupRealm1Entities(game, story) {
  const g = game, s = g.s, w = g.world;
  const level = Number(s.realm1.level) || 1;
  // breadcrumb hearts along the path ("These are hers. Every one is something I said.")
  const hearts = [[0, 6], [0.5, 12], [-0.5, 18], [0.5, 24], [0, 30], [-8, 46], [-13, 56], [-12, 64], [9, 47], [13, 58], [11, 68], [0, 90], [0.5, 98], [0, 106], [-20, 87], [-24, 92], [24, 30], [-30, 20], [3, 84], [-3, 112], [8, 120], [-8, 120], [-18, 70], [18, 76]];
  hearts.forEach(([x, z], i) => { const id = 'r1_' + i; if (!s.collected[id]) g.pickups.add('broken', V3(x, w.groundAt(x, z) + 0.6, z), { id }); });
  [[0, 151], [-4, 162], [4, 174], [0, 186]].forEach(([x, z], i) => { const id = 'r1_2_' + i; if (!s.collected[id]) g.pickups.add('broken', V3(x, w.groundAt(x, z) + 0.6, z), { id }); });
  for (const [x, z] of [[-2, 34], [6, 60], [-6, 100]]) g.pickups.add('syn', V3(x, w.groundAt(x, z) + 0.5, z), { value: 1 });
  // mob camps: left lane (moss sprites), right lane (thorn foxes), pocket guard (blob)
  const spawn = (k, x, z, o = {}) => { const e = new Enemy(k, V3(x, w.groundAt(x, z), z), Object.assign({ aggro: 10, leash: 16 }, o)); g.enemies.push(e); };
  if (level === 1 && !s.realm1.mobs) { spawn('moss', -12, 54); spawn('moss', -15, 58); spawn('moss', -10, 60); spawn('fox', 13, 54); spawn('fox', 11, 62); spawn('blob', -22, 90); spawn('blob', 2, 100); spawn('bat', -2, 104); spawn('bat', 3, 26, { aggro: 8 }); }
  if (level === 2 && !s.realm1.level2Cleared) { spawn('moss', -4, 167); spawn('moss', 4, 173); spawn('fox', 0, 181, { aggro: 8 }); }
  // the Merchant at the rest stop
  const mc = makeAutumnKid('merchant', { stall: true, lantern: true });   /* README 221 */ mc.root.position.set(R1.merchant.x, w.groundAt(R1.merchant.x, R1.merchant.z), R1.merchant.z); mc.root.rotation.y = -Math.PI * 0.6; mc.root.parent = w.root; w.addCircle(R1.merchant.x, R1.merchant.z, 0.45);
  g.addInteract('merchant', R1.merchant, 'Trade with Autumn (the Merchant)', () => { g.paused = true; UI.openMerchant('trade'); }, { verb: 'Trade', r: 2.6 });
  g.addInteract('cp', R1.checkpoint, 'Light the checkpoint lamp', () => { if (w.lamp.lit) return; w.lamp.lit = true; w.lamp.lan.light.setEnabled(true); w.lamp.lan.light.intensity = 1.6; s.checkpoint = { x: R1.checkpoint.x + 1.5, z: R1.checkpoint.z + 1.5 }; Audio.sfx('bell'); UI.toast('✦ Checkpoint'); g.save(); }, { verb: 'Light', enabled: () => !w.lamp.lit });
  g.addInteract('shrine', R1.shrine, 'Rest at the heart shrine', () => { if (w.shrine.used) { UI.toast('The shrine is resting. (Once per level)'); return; } w.shrine.used = true; g.heal(s.maxHearts); }, { verb: 'Rest' });
  g.addInteract('obelisk', R1.obelisk, 'Touch the landmark obelisk', () => { g.removeInteract('obelisk'); w.obRune.material = glowMat('obRuneOn', '#7affd0', 2); s.brokenBank += 3; s.brokenTotal += 3; Audio.sfx('bell'); UI.say('THE OBELISK', '"Patience starts with your own feet. One step, then the next."'); UI.toast('+3 💔 · the chest in this level is marked'); g.mmPoints.push({ pos: R1.pocketChest, col: '#ffcf5a' }); UI.updateHud(); }, { verb: 'Touch' });
  g.addInteract('chest', R1.pocketChest, 'Open the chest', () => { g.removeInteract('chest'); w.chest.open(); Audio.sfx('chest'); s.syn += 4; s.potions += 1; g.addXP(8); UI.toast('Chest: +4 SYN · +1 Heart Potion'); UI.updateHud(); }, { verb: 'Open' });
  if (level === 2 && !s.realm1.level2Cleared) g.addInteract('grove', R1.grove, 'Restore the Quiet Grove', () => restoreGrove(g), { verb: 'Listen', r: 4, enabled: () => groveClear(g) });
  g.mmPoints = [{ pos: R1.merchant, col: '#ffcf5a' }, { pos: level === 1 ? R1.arena : R1.grove, col: '#c04dff', r: 5 }];
}

// 2026-12-09: the grove needs Level 2's frightened creatures calmed, not the day/night cycle's night mobs (daynight.js marks
// them e.night and keeps spawning them all night, so "no enemies at all" could stall the level until dawn)
export function groveClear(g) { return !g.enemies.some(e => e.alive !== false && !e.night); }
async function restoreGrove(game) {
  const s = game.s;
  if (s.realm1.level2Cleared || !groveClear(game)) return;
  game.removeInteract('grove'); s.realm1.level2Cleared = true; s.syn += 3; game.addXP(15);
  game.world.groveCore.setEnabled(true); game.world.groveLight.intensity = 1.8; Audio.sfx('bell'); UI.updateHud(); game.save();
  await UI.card('<small>Level complete · Whispering Woods · 2 / 41</small><h2>THE QUIET GROVE</h2><p>Fear makes people sharp. Notice when it happens to you.</p>', 3600);
  game.realm1Objective(); if (game.enterLevel) game.enterLevel(3); // 2026-12-07: the road continues (js/levels-flow.js)
}

// ---------------- Shadow Man's first test (boss telegraph prototype) ----------------
export class ShadowBoss {
  // o (2026-12-07, realms.js): { center, name, phases: [[attack..]..], phaseHp: [..], hpLabel(frac) , orbColor, guard(phase) -> 'block' message or null }
  // attacks: orbs, fan, ring (Level 1) + hands, sweep, summon, rain, charge (README 7.3)
  constructor(game, actor, o = {}) {
    this.g = game; this.a = actor; this.o = o; this.phase = 0; this.state = 'idle'; this.t = 0; this.seq = []; this.si = 0; this.tele = []; this.orbs = []; this.stagger = 0;
    this.phaseHp = o.phaseHp || [60, 70, 80]; this.hp = this.phaseHp[0]; this.phases = o.phases || [['orbs', 'fan', 'orbs', 'fan'], ['orbs', 'fan', 'orbs', 'fan', 'orbs'], ['orbs', 'ring', 'fan', 'orbs', 'ring']];
    this.name = o.name || 'SHADOW MAN · FIRST TEST'; this.dmg = o.dmg || 0.5;
    if (this.phases.some(p => p.includes('echo'))) { this._offs = [game.on('strike', () => { this._echo = { k: 'strike', t: performance.now() }; }), game.on('card', c => { this._echo = { k: 'card', c, t: performance.now() }; })]; }   // README 195: The Mirror copies his moves
    this.center = (o.center || R1.arena).clone(); this.center.y = game.world.groundAt(this.center.x, this.center.z);
    const self = this; this.target = { get pos() { return self.a.pivot.position; }, h: 1.4, r: 0.9, big: true, alive: true, dmgScale: o.dmgScale || 1, onHit: (d, o) => self.onHit(d, o) };   // dmgScale: Purple Dragon 80,000,000 HP (2026-12-09)
    this.stars = new B.TransformNode('stars', G.scene); this.stars.parent = actor.pivot; this.stars.position.y = 2.5;
    for (let i = 0; i < 5; i++) { const st = B.MeshBuilder.CreatePlane('st', { size: 0.35 }, G.scene); st.billboardMode = 7; st.material = spriteMat('starsM', Tex.sparkle(G.scene), '#ffcf5a', 2.5); st.parent = this.stars; const a = i / 5 * Math.PI * 2; st.position.set(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6); }
    this.stars.setEnabled(false);
  }
  begin() { this.phase = 0; this.hp = this.phaseHp[0]; this.state = 'attack'; this.si = 0; this.t = 0.8; this.g.bossFight = this; this.g.combatEnabled = true; UI.boss(this.name, 1); this.g.world.barrier.setEnabled(true); }
  reset() { (this.minions || []).forEach(e => { if (e.alive) { e.alive = false; e.root.dispose(); } }); this.minions = []; this.clearTele(); this.orbs.forEach(o => o.m.dispose()); this.orbs = []; this.phase = 0; this.hp = this.phaseHp[0]; this.state = 'wait'; this.stars.setEnabled(false); this.a.setPos(this.center.x, this.center.y, this.center.z + 4); this.g.world.barrier.setEnabled(false); UI.boss(null); this.g.bossFight = null; this.g.story && this.g.story.r1BossReset && this.g.story.r1BossReset(); }
  onHit(dmg, o) {
    if (this.state !== 'stagger') { this.a.attack(2); return 'block'; }
    const np = this.phases.length; if (this.o.guard) { const msg = this.o.guard(this.phase, np); if (msg) { UI.toast(msg, 3000); return 'block'; } }
    this.hp -= dmg; this.a.land(0.5); UI.boss(this.name, (this.phase * 1 + Math.max(0, 1 - this.hp / this.phaseHp[this.phase])) / np * -1 + 1);
    if (this.hp <= 0) this.nextPhase(); return 'ok';
  }
  nextPhase() {
    this.stars.setEnabled(false); this.phase++; Audio.sfx('boom'); FX.ring(this.a.pivot.position, 8, '#9a4dff', 0.8); this.g.cam.shake(0.2);
    if (this.phase >= this.phases.length) { this.state = 'done'; this.minions && this.minions.forEach(e => { if (e.alive) e.root.dispose(); }); this.minions = []; this.clearTele(); this.orbs.forEach(o => o.m.dispose()); this.orbs = []; UI.boss(null); this.g.bossFight = null; this.g.world.barrier.setEnabled(false); this.onDefeated && this.onDefeated(); return; }
    this.hp = this.phaseHp[Math.min(this.phase, this.phaseHp.length - 1)]; this.state = 'attack'; this.si = 0; this.t = 1.2; UI.toast(`Phase ${this.phase + 1}`);
  }
  update(dt) {
    const g = this.g, p = g.player; if (this.state === 'done' || this.state === 'wait') return;
    this.a.update(dt, 0, { turnRate: 6 }); this.a.faceTowards(p.pos, 5, dt);
    // drift around the arena keeping distance
    const toP = flat(p.pos.subtract(this.a.pivot.position)); const L = toP.length();
    if (this.state === 'attack' && L < 4) { this.a.pivot.position.addInPlace(toP.normalize().scale(-2.2 * dt)); }
    const fromC = flat(this.a.pivot.position.subtract(this.center)); if (fromC.length() > 11) this.a.pivot.position.subtractInPlace(fromC.normalize().scale(dt * 3));
    this.a.pivot.position.y = g.world.groundAt(this.a.pivot.position.x, this.a.pivot.position.z);
    // keep the player inside the arena while the barrier is up
    const pc = flat(p.pos.subtract(this.center)); if (pc.length() > 14.3) { const n = pc.normalize(); p.pos.x = this.center.x + n.x * 14.3; p.pos.z = this.center.z + n.z * 14.3; }
    this.updateTele(dt); this.updateOrbs(dt);
    this.t -= dt;
    if (this.state === 'stagger') { this.stars.rotation.y += dt * 3; if (this.t <= 0) { this.stars.setEnabled(false); this.state = 'attack'; this.si = 0; this.t = 0.6; } return; }
    if (this.t > 0) return;
    const seq = this.phases[this.phase];
    if (this.si >= seq.length) { this.state = 'stagger'; this.t = 4.5; this.stars.setEnabled(true); UI.toast('★ He staggers: hit him now!'); Audio.sfx('bell'); return; }
    const atk = seq[this.si++]; this.a.attack(1.4);
    if (atk === 'orbs') { this.castOrbs(); this.t = 1.8; }
    if (atk === 'fan') { this.castFan(); this.t = 2.2; }
    if (atk === 'ring') { this.castRing(); this.t = 3.0; }
    if (atk === 'hands') { this.castHands(); this.t = 2.0; }
    if (atk === 'rain') { this.castRain(); this.t = 2.4; }
    if (atk === 'charge') { this.castCharge(); this.t = 2.2; }
    if (atk === 'sweep') { this.castSweep(); this.t = 4.2; }
    if (atk === 'summon') { this.castSummon(); this.t = 2.4; }
    if (atk === 'echo') { this.castEcho(); }
  }
  // README 195 (Hark design, owner may change): THE MIRROR "mirrors his moves and his weapons" (README 3.8). It echoes what you did last: the weapon you
  // strike with (ranged -> your own kind of shot back at you, melee -> a charge with the same reach, hammer / splash -> a ring, the Magic Sword -> its sweep)
  // or the card you cast (area cards -> a ring or rain under you, shots / multi -> a fan, heals / shields -> it heals a little and fires orbs).
  castEcho() {
    const g = this.g, s = g.s, e = this._echo, W = WEAPONS[s.weapon] || WEAPONS.notes; let pick = 'orbs', what = W.name;
    if (e && e.k === 'card' && performance.now() - e.t < 12000) { const C = CARDS[e.c] || {}; what = C.name || e.c; pick = ({ shockwave: 'ring', bassdrop: 'rain', cello: 'rain', sonic: 'fan', lightning: 'hands', healnote: 'summon', speed: 'charge', potion: 'summon' })[e.c] || (C.atk === 'area' ? (C.r >= 6 ? 'rain' : 'ring') : (C.atk === 'shot' || C.atk === 'multi') ? 'fan' : (C.atk === 'cone') ? 'charge' : (C.atk === 'heal' || C.atk === 'shield' || C.atk === 'calm') ? 'summon' : (e.c === 'lightning') ? 'hands' : 'orbs'); }
    else if (s.weapon === 'sword') pick = 'sweep'; else if (W.kind === 'melee') pick = W.splash ? 'ring' : 'charge'; else pick = (W.proj === 'star') ? 'fan' : 'orbs';
    UI.toast(`\u{1FA9E} The Mirror echoes your ${what}`, 2200); FX.floatText('ECHO', this.a.pivot.position.add(V3(0, 2.6, 0)), 'cyan');
    const T = { orbs: [() => this.castOrbs(), 1.8], fan: [() => this.castFan(), 2.2], ring: [() => this.castRing(), 3.0], hands: [() => this.castHands(), 2.0], rain: [() => this.castRain(), 2.4], charge: [() => this.castCharge(), 2.2], sweep: [() => this.castSweep(), 4.2], summon: [() => this.castSummon(), 2.4] }[pick];
    T[0](); this.t = T[1]; this.lastEcho = pick;
  }
  // ---- README 7.3 attacks (2026-12-07): all telegraphed on the ground, none needs a jump ----
  _circles(pts, r, dur, col) { const mat = this['_circ' + col] || (this['_circ' + col] = glowMat('bossCirc' + col, col, 1.4, 0.4));
    const meshes = pts.map(p => { const m = B.MeshBuilder.CreateDisc('circ', { radius: r, tessellation: 28 }, G.scene); m.rotation.x = Math.PI / 2; m.position.set(p.x, this.g.world.groundAt(p.x, p.z) + 0.09, p.z); m.material = mat; m.isPickable = false; return m; });
    return meshes; }
  castHands() { // red circles under you, spikes a moment later
    const p = this.g.player.pos; const n = 2 + this.phase; const pts = [V3(p.x, 0, p.z)]; for (let i = 1; i < n; i++) { const a = Math.random() * 6.28, d = 2 + Math.random() * 4; pts.push(V3(p.x + Math.cos(a) * d, 0, p.z + Math.sin(a) * d)); }
    const meshes = this._circles(pts, 1.6, 1.1, '#ff2244'); Audio.sfx('warn');
    this.tele.push({ t: 0, dur: 1.1, meshes, kind: 'fan', fire: () => { const q = this.g.player.pos; for (const c of pts) { FX.burst(V3(c.x, this.g.world.groundAt(c.x, c.z) + 0.6, c.z), '#3a0a5a', 14, { up: 2 }); if (Math.hypot(q.x - c.x, q.z - c.z) < 1.6) { this.g.hurt(this.dmg, c); break; } } } }); }
  castRain() { // red circles; orbs fall from the sky
    const c = this.center; const n = 5 + this.phase * 2; const pts = []; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = Math.random() * 11; pts.push(V3(c.x + Math.cos(a) * d, 0, c.z + Math.sin(a) * d)); }
    const p = this.g.player.pos; pts[0] = V3(p.x, 0, p.z); const meshes = this._circles(pts, 1.4, 1.4, '#ff2244'); Audio.sfx('warn');
    this.tele.push({ t: 0, dur: 1.4, meshes, kind: 'fan', fire: () => { const q = this.g.player.pos; let hit = false; for (const cc of pts) { FX.burst(V3(cc.x, this.g.world.groundAt(cc.x, cc.z) + 0.4, cc.z), this.o.orbColor || '#8a2cff', 10, { up: 1 }); if (!hit && Math.hypot(q.x - cc.x, q.z - cc.z) < 1.4) hit = this.g.hurt(this.dmg, cc); } } }); }
  castCharge() { // a flashing red line from him to you; side-step it
    const a = this.a.pivot.position.clone(); const to = flat(this.g.player.pos.subtract(a)); const L = Math.min(18, to.length() + 4); const dir = to.normalize();
    const m = B.MeshBuilder.CreateGround('chargeLine', { width: 1.6, height: L }, G.scene); m.position.set(a.x + dir.x * L / 2, a.y + 0.1, a.z + dir.z * L / 2); m.rotation.y = Math.atan2(dir.x, dir.z); m.material = this._wedgeM || (this._wedgeM = glowMat('wedgeM', '#ff2244', 1.2, 0.35)); m.isPickable = false;
    Audio.sfx('warn');
    this.tele.push({ t: 0, dur: 1.0, meshes: [m], kind: 'fan', fire: () => { const end = a.add(dir.scale(L - 1)); this.a.pivot.position.x = end.x; this.a.pivot.position.z = end.z; FX.burst(end.add(V3(0, 1, 0)), '#3a0a5a', 24);
      const q = flat(this.g.player.pos.subtract(a)); const along = q.x * dir.x + q.z * dir.z, side = Math.abs(q.x * dir.z - q.z * dir.x); if (along > 0 && along < L && side < 1.0) this.g.hurt(this.dmg, a); } }); }
  castSweep() { // a beam fades in then rotates; safe close to him (starts 3 m out)
    const a = this.a.pivot.position.clone(); const len = 13; const m = B.MeshBuilder.CreateBox('beam', { width: 0.5, height: 0.5, depth: len }, G.scene); m.material = this._beamM || (this._beamM = glowMat('beamM', this.o.orbColor || '#b06cff', 2.2, 0.85)); m.isPickable = false;
    const start = Math.atan2(this.g.player.pos.x - a.x, this.g.player.pos.z - a.z) + 1.2; let hitCd = 0;
    this.tele.push({ t: 0, dur: 3.6, meshes: [m], kind: 'sweep', tick: (k, dt) => { const ang = start - k * Math.PI * 1.6; const live = k > 0.22; m.visibility = live ? 1 : 0.25 + k; m.position.set(a.x + Math.sin(ang) * (3 + len / 2), a.y + 1.0, a.z + Math.cos(ang) * (3 + len / 2)); m.rotation.y = ang;
      hitCd -= dt; if (live && hitCd <= 0) { const q = flat(this.g.player.pos.subtract(a)); const d = q.length(); const qa = Math.atan2(q.x, q.z); if (d > 3 && d < 3 + len && Math.abs(Math.atan2(Math.sin(qa - ang), Math.cos(qa - ang))) < 0.12) { if (this.g.hurt(this.dmg, a)) hitCd = 1; } } } }); }
  castSummon() { // wisps spawn and chase you
    const n = 2 + this.phase; this.minions = (this.minions || []).filter(e => e.alive); const kind = this.o.minion || 'bat';
    for (let i = 0; i < n && this.minions.length < 6; i++) { const ang = Math.random() * 6.28; const x = this.center.x + Math.cos(ang) * 8, z = this.center.z + Math.sin(ang) * 8;
      const e = new Enemy(kind, V3(x, this.g.world.groundAt(x, z), z), { aggro: 30, leash: 30, hpMul: this.o.minionHp || 0.8 }); this.g.enemies.push(e); this.minions.push(e); FX.burst(V3(x, e.pos.y + 1, z), '#9a4dff', 16); }
    Audio.sfx('warn'); }
  // --- attacks ---
  castOrbs() {
    const g = this.g; const from = this.a.pivot.position.add(V3(0, 1.8, 0)); const dir = flat(g.player.pos.subtract(from)).normalize(); const n = 5;
    const mat = this._orbM || (this._orbM = glowMat('orbM', '#8a2cff', 2.2));
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.22; const d = V3(dir.x * Math.cos(a) - dir.z * Math.sin(a), 0, dir.x * Math.sin(a) + dir.z * Math.cos(a));
      const m = B.MeshBuilder.CreateSphere('orb', { diameter: 0.55, segments: 8 }, G.scene); m.position.copyFrom(from); m.material = mat; this.orbs.push({ m, d, sp: 8.5, life: 3, home: this.phase >= 2 }); }
    Audio.sfx('warn');
  }
  updateOrbs(dt) {
    const p = this.g.player;
    for (let i = this.orbs.length - 1; i >= 0; i--) { const o = this.orbs[i]; o.life -= dt;
      if (o.home) { const want = flat(p.pos.subtract(o.m.position)).normalize(); o.d = B.Vector3.Lerp(o.d, want, dt * 0.9).normalize(); }
      o.m.position.addInPlace(o.d.scale(o.sp * dt)); o.m.position.y += (this.g.world.groundAt(o.m.position.x, o.m.position.z) + 1.0 - o.m.position.y) * Math.min(1, dt * 3);
      if (B.Vector3.Distance(o.m.position, p.pos.add(V3(0, 1, 0))) < 0.75) { if (this.g.hurt(0.5, o.m.position)) FX.burst(o.m.position, '#8a2cff', 12); o.life = 0; }
      if (o.life <= 0) { o.m.dispose(); this.orbs.splice(i, 1); } }
  }
  castFan() {
    // ink fan: 3 red wedges with gaps; telegraph then strike
    const base = this.a.pivot.position.clone(); const toP = flat(this.g.player.pos.subtract(base)); const ang = Math.atan2(toP.x, toP.z);
    const wedges = [-0.62, 0, 0.62].map(o => ang + o); const half = 0.2; const R = 10;
    const meshes = wedges.map(a => { const m = B.MeshBuilder.CreateDisc('wedge', { radius: R, arc: (half * 2) / (Math.PI * 2), tessellation: 32 }, G.scene); m.rotation.x = Math.PI / 2; m.rotation.y = a - Math.PI / 2 + half; m.position.set(base.x, base.y + 0.08, base.z);
      m.material = this._wedgeM || (this._wedgeM = glowMat('wedgeM', '#ff2244', 1.2, 0.35)); m.isPickable = false; return m; });
    this.tele.push({ t: 0, dur: 1.0, meshes, kind: 'fan', fire: () => { const p = this.g.player; const d = flat(p.pos.subtract(base)); const L = d.length(); const a = Math.atan2(d.x, d.z);
      FX.burst(base.add(V3(0, 1.4, 0)), '#3a0a5a', 30, { p0: 4, p1: 9, g: 0, up: 0.1 }); Audio.sfx('swing');
      if (L < R && wedges.some(w => Math.abs(Math.atan2(Math.sin(a - w), Math.cos(a - w))) < half + 0.05)) this.g.hurt(0.5, base); } });
  }
  castRing() {
    // shock ring with green gaps (3 gaps; 1 gap would be phase-3 later realms)
    const base = this.a.pivot.position.clone(); const gaps = [Math.random() * 6.28]; gaps.push(gaps[0] + 2.09, gaps[0] + 4.19); const gw = 0.32; const N = 64;
    const segs = []; const red = this._ringR || (this._ringR = glowMat('ringR', '#ff2244', 1.6)); const green = this._ringG || (this._ringG = glowMat('ringG', '#3dff7a', 2));
    for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2; const isGap = gaps.some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < gw); const m = B.MeshBuilder.CreateBox('rs', { width: 0.25, height: isGap ? 0.06 : 0.5, depth: 0.12 }, G.scene); m.material = isGap ? green : red; m.isPickable = false; segs.push({ m, a, isGap }); }
    let hitDone = false;
    this.tele.push({ t: 0, dur: 2.4, meshes: segs.map(s => s.m), kind: 'ring', tick: (k) => { const r = 0.5 + k * 15; for (const s of segs) { s.m.position.set(base.x + Math.sin(s.a) * r, this.g.world.groundAt(base.x + Math.sin(s.a) * r, base.z + Math.cos(s.a) * r) + 0.2, base.z + Math.cos(s.a) * r); s.m.rotation.y = s.a; s.m.scaling.x = r * 0.4; }
      const p = this.g.player; const d = flat(p.pos.subtract(base)); const L = d.length(); if (!hitDone && Math.abs(L - r) < 0.45) { const a = Math.atan2(d.x, d.z); const inGap = gaps.some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < gw); if (!inGap) { hitDone = this.g.hurt(0.5, base) || hitDone; } } } });
    Audio.sfx('shock');
  }
  updateTele(dt) {
    for (let i = this.tele.length - 1; i >= 0; i--) { const t = this.tele[i]; t.t += dt; const k = Math.min(1, t.t / t.dur);
      if (t.kind === 'fan') t.meshes.forEach(m => m.visibility = 0.4 + Math.sin(t.t * 20) * 0.2 + k * 0.4);
      if (t.tick) t.tick(k, dt);
      if (k >= 1) { t.fire && t.fire(); t.meshes.forEach(m => m.dispose()); this.tele.splice(i, 1); } }
  }
  clearTele() { this.tele.forEach(t => t.meshes.forEach(m => m.dispose())); this.tele = []; }
}
