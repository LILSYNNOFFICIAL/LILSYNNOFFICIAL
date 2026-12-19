// THE CAT'S SIDE QUESTS, played AS the Cat (owner 2026-12-09 1:49 AM PT: "side quests for the cat where the cat has his own mini map and
// you play as cat"). Added 2026-12-09 by Hark.
// Where: the Cat's bed (paw-print cushion) by the porch in the meadow, and beside the Merchant in every level (3-369). Optional.
// Accepting one: LIL SYNN waits; you control the Cat (third person: smaller, 30% faster, much higher jump, no weapons; ATTACK = scratch)
// in its own compact mini map, built on demand far away and disposed after. Finish it (or leave from the pause menu) and you are back
// where you were, with a reward. Save: s.catq = { rooftop, garden, alley } (1 = done).
// Secret Trailer Park (1001) rule, PROPOSED reading: it opens when every Cat side quest is done = these three AND every Cat level
// (levels-data catQuestLevels). secret.js catQuestsDone checks both. Cheat TRAILERPARK / ROSIE still open it.
// GPU: one unit box per material drawn as thin instances (5-7 draw calls for a whole map), no lights, no shadows.
import { G, pbr, glowMat } from './gfx.js';
import { World } from './world.js';
import { FX, makeKitten } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { Input } from './input.js';
import { questTracker, clearTracker } from './quests.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
const O = { x: 800, z: -800 }; // the mini maps are built here, far from every level

export const CAT_QUESTS = {
  rooftop: { name: 'Rooftop Run', blurb: 'Hop the rooftops, gather 8 fish treats, then sit on the moonlit chimney.', reward: { syn: 6, xp: 12 } },
  garden: { name: 'The Garden Yarn', blurb: 'Find 5 lost balls of yarn in the garden and chase off 3 shadow mice (scratch them). Then curl up in your basket.', reward: { syn: 6, xp: 12 } },
  alley: { name: 'Alley Kittens', blurb: 'Three lost kittens are hiding in the back alleys. Find each one and lead it home to the basket.', reward: { syn: 8, xp: 15, potion: 1 } },
};
export function catQuestCount(s) { const q = s.catq || {}; return Object.keys(CAT_QUESTS).filter(k => q[k]).length; }
export function catMiniDone(s) { return catQuestCount(s) >= Object.keys(CAT_QUESTS).length; }
const available = g => { const s = g.s; return !!(s.flags.bowGiven || s.trainingDone || s.flags.catQuestsOpen); };

// ---------------- the Cat's bed (quest giver) ----------------
export function installCatBoard(g, pos, world = g.world) {
  const s = G.scene; const y = world.groundAt(pos.x, pos.z); const root = new B.TransformNode('catBed', s); root.parent = world.root; root.position.set(pos.x, y, pos.z);
  const bed = B.MeshBuilder.CreateCylinder('catBedC', { diameter: 0.9, height: 0.16, tessellation: 18 }, s); bed.position.y = 0.08; bed.material = pbr('catBedM', { color: '#7a3a6a', rough: 0.95 }); bed.parent = root;
  const rim = B.MeshBuilder.CreateTorus('catBedR', { diameter: 0.9, thickness: 0.16, tessellation: 18 }, s); rim.position.y = 0.14; rim.material = bed.material; rim.parent = root;
  const paw = B.MeshBuilder.CreatePlane('catBedPaw', { size: 0.55 }, s); paw.billboardMode = 7; paw.position.y = 1.0; paw.parent = root; paw.material = glowMat('catPawM', '#ffcf5a', 1.6, 0.9); paw.metadata = { dynamic: true };
  world.updaters.push((dt, t) => { paw.position.y = 1.0 + Math.sin(t * 2.2) * 0.08; paw.setEnabled(available(g) && !g.catPlay && catQuestCount(g.s) < 3); });
  g.addInteract('catBoard', V3(pos.x, 0, pos.z), "The Cat's side quests", () => openBoard(g), { verb: 'Look', r: 1.9, enabled: () => available(g) && !g.catPlay });
  world.addCircle(pos.x, pos.z, 0.4);
}
export function openBoard(g) {   // exported for the Pink Whale hub (README 170)
  const s = g.s; s.catq = s.catq || {}; g.paused = true; Input.uiOpen = true;
  const rows = Object.entries(CAT_QUESTS).map(([k, q]) => `<div class="item"><div class="nm"><b>${s.catq[k] ? '✔ ' : '🐾 '}${q.name}</b><small>${q.blurb} Reward: +${q.reward.syn} SYN${q.reward.potion ? ' · +1 Heart Potion' : ''}.</small></div><button class="btn sm ${s.catq[k] ? '' : 'primary'}" data-cq="${k}">${s.catq[k] ? 'Play again' : 'Play as the Cat'}</button></div>`).join('');
  UI.openModal(`${UI.head("The Cat's side quests", 'sparkle', `${catQuestCount(s)} / 3 done · you play as the Cat`)}<p style="color:#bba7e8;margin:6px 0 10px">The Cat stretches, looks at you, then at the door. Controls stay the same: move, jump (very high), sprint. ${Input.glyph('attack')} scratches.</p>${rows}<footer class="pf"><button class="btn sm ghost" id="cqBack">Not now</button></footer>`, () => close(), 'narrow');
  const close = () => { UI.closeModal(); g.paused = false; Input.uiOpen = false; };
  document.getElementById('cqBack').onclick = close;
  document.querySelectorAll('[data-cq]').forEach(b => b.onclick = () => { close(); startCatQuest(g, b.dataset.cq); });
}

// ---------------- play as the Cat ----------------
export async function startCatQuest(g, id) {
  if (g.catPlay || g.cut || !CAT_QUESTS[id]) return; const w0 = g.world; if (w0.cave && w0.cave.active) return;
  const s = g.s, cat = g.cat, A = cat.a, p = g.player; g.player.frozen = true; UI.fade(true); await wait(420);
  const st = { id, ret: { x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.yaw }, world: w0, enemies: g.enemies, targets: g.targets, inter: g.interactables, items: g.pickups.items, mm: g.mmPoints, marker: g.markerPos,
    actor: p.a, pos: p.pos, radius: p.radius, zoom: g.cam.zoom, comps: (g.companions || []).map(c => [c, c.a.pivot.isEnabled()]), catMode: cat.mode, lock: p.lockTarget };
  g.catPlay = st; g.setLock(null);
  for (const e of g.enemies) e.root.setEnabled(false); for (const it of g.pickups.items) it.mesh.setEnabled(false);
  g.enemies = []; g.targets = []; g.interactables = []; g.pickups.items = []; g.mmPoints = [];
  w0.root.setEnabled(false); if (G.densityMeshes) for (const m of G.densityMeshes) if (!m.isDisposed()) { m._catWas = m.isEnabled(); m.setEnabled(false); } if (g.whaleCloud) { st.whale = true; g.whaleCloud.setEnabled(false); }
  for (const [c] of st.comps) if (c !== cat) c.a.setEnabled(false); p.a.setEnabled(false);
  // the mini map
  const w = new World('catmap_' + id); w.heightFn = () => 0; g.world = w; const map = BUILD[id](g, w); st.map = map; w.bounds = { x: O.x, z: O.z, r: map.r || 22 };
  // the Cat becomes the player
  A.setEnabled(true); A.pivot.scaling.setAll(1); A.body.rotation.x = 0; A.body.position.y = 0; p.a = A; p.pos = A.pivot.position; p.radius = 0.2; p.jumpMul = 1.38; p.headH = 0.55; g.cam.zoom = 3.0; g.cam.dist = 3.0;
  p.teleport(map.start, map.yaw || 0); g.cam.recenter(p.yaw); p.vel.setAll(0);
  st.scratch = () => { if ((st.scrT || 0) > 0) return; st.scrT = 0.35; A.attack(2.4); Audio.sfx('hiss'); const f = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)); FX.burst(p.pos.add(f.scale(0.5)).add(V3(0, 0.3, 0)), '#ffd6f5', 8, { min: 0.03, max: 0.08 }); map.scratch && map.scratch(p.pos.add(f.scale(0.45))); };
  st.leave = (won) => leaveCatQuest(g, won);
  w.updaters.push(dt => { st.scrT = (st.scrT || 0) - dt; if ((st.trT = (st.trT || 0) - dt) <= 0) { st.trT = 0.25; tracker(g, st); } if (map.done() && !st.finishing) { st.finishing = true; setTimeout(() => leaveCatQuest(g, true), 900); } });
  UI.objective('', ''); clearTracker(); g.player.frozen = false; UI.fade(false); Audio.sfx('meow');
  await UI.card(`<small>Cat side quest · you are the Cat</small><h2>${CAT_QUESTS[id].name.toUpperCase()}</h2><p>${CAT_QUESTS[id].blurb}</p>`, 2600);
}
function tracker(g, st) { const m = st.map; const steps = m.steps(); const cur = steps.find(x => x.state === 'cur');
  questTracker({ head: 'CAT SIDE QUEST', title: CAT_QUESTS[st.id].name, steps, hint: `${Input.glyph('jump')} jump (twice in the air) · ${Input.glyph('sprint')} sprint · ${Input.device === 'kbm' ? '<span class="glyph">J</span>' : Input.glyph('attack')} scratch · ${Input.glyph('pause')} to leave`, dist: g.markerDist });
  g.setMarker(m.marker ? m.marker() : null); }
export async function leaveCatQuest(g, won) {
  const st = g.catPlay; if (!st || st.leaving) return; st.leaving = true; const s = g.s, p = g.player, cat = g.cat; p.frozen = true; UI.fade(true); await wait(420);
  g.world.dispose(); g.world = st.world; g.world.root.setEnabled(true); if (G.densityMeshes) for (const m of G.densityMeshes) if (!m.isDisposed() && m._catWas !== false) m.setEnabled(true); if (g.whaleCloud && st.whale) g.whaleCloud.setEnabled(!!G.P.whale && g.s.area !== 'realm1');
  p.a = st.actor; p.pos = st.actor.pivot.position; p.radius = st.radius; p.jumpMul = 1; p.headH = 0; g.cam.zoom = st.zoom; p.a.setEnabled(true);
  g.enemies = st.enemies; for (const e of g.enemies) e.root.setEnabled(true); g.targets = st.targets; g.interactables = st.inter; g.pickups.items = st.items; for (const it of st.items) it.mesh.setEnabled(true); g.mmPoints = st.mm;
  g.catPlay = null;
  p.teleport(V3(st.ret.x, st.ret.y, st.ret.z), st.ret.yaw); g.cam.recenter(p.yaw); p.vel.setAll(0);
  for (const [c, on] of st.comps) { c.a.setEnabled(on); if (on) c.place(p.pos.add(V3(c === cat ? 1 : -1.4, 0, -1.2)), p.yaw); }
  cat.mode = st.catMode === 'goto' ? 'follow' : st.catMode;
  g.setMarker(st.marker || null); clearTracker(); p.frozen = false; UI.fade(false);
  if (won) { s.catq = s.catq || {}; const first = !s.catq[st.id]; s.catq[st.id] = 1; const R = CAT_QUESTS[st.id].reward;
    if (first) { s.syn += R.syn; if (R.potion) s.potions += R.potion; g.addXP(R.xp); } else { s.syn += 1; }
    Audio.sfx('chest'); UI.updateHud(); g.save();
    await UI.card(`<small>Cat side quest complete · ${catQuestCount(s)} / 3</small><h2>${CAT_QUESTS[st.id].name.toUpperCase()}</h2><p>${first ? `+${R.syn} SYN${R.potion ? ' · +1 Heart Potion' : ''}` : '+1 SYN (replay)'}. The Cat purrs and rubs against your leg.</p>`, 2600);
  } else { UI.toast('You left the Cat quest. Try it again from the Cat\'s bed.'); g.save(); }
  if (g.story && g.story.lesson) g.story.refreshObjective(); if (g.hint) g.hint();
}

// ---------------- map building helpers ----------------
function kit(w) {
  const s = G.scene; const root = w.root; const lists = {}; const mats = {
    ground: pbr('cmGround', { color: '#6f7d5a', rough: 1 }), stone: pbr('cmStone', { color: '#8a8290', rough: 0.9 }), roof: pbr('cmRoof', { color: '#7a3a3a', rough: 0.85 }), wall: pbr('cmWall', { color: '#c8b49a', rough: 0.9 }),
    wood: pbr('cmWood', { color: '#7a5434', rough: 0.9 }), hedge: pbr('cmHedge', { color: '#3f7a3a', rough: 1 }), metal: pbr('cmMetal', { color: '#4a5a62', metal: 0.4, rough: 0.6 }), asphalt: pbr('cmAsphalt', { color: '#3a3840', rough: 1 }) };
  const box = (m, x, y0, z, wd, h, d, solid = true, walk = true) => { (lists[m] = lists[m] || []).push(B.Matrix.Compose(V3(wd, h, d), B.Quaternion.Identity(), V3(O.x + x, y0 + h / 2, O.z + z))); if (solid) w.addBox(O.x + x, O.z + z, wd / 2, d / 2, 0, y0 + h, walk); };
  const finish = () => { for (const k in lists) { const m = B.MeshBuilder.CreateBox('cm_' + k, { size: 1 }, s); m.material = mats[k]; m.parent = root; m.isPickable = false; const buf = new Float32Array(lists[k].length * 16); lists[k].forEach((x, i) => x.copyToArray(buf, i * 16)); m.thinInstanceSetBuffer('matrix', buf, 16, true); m.thinInstanceRefreshBoundingInfo(false); m.receiveShadows = false; m.freezeWorldMatrix(); } };
  return { box, finish, mats, P: (x, y, z) => V3(O.x + x, y, O.z + z) };
}
// spinning collectibles (one template, instances)
function collectibles(g, w, kind, pts, color, onTake) {
  const s = G.scene; let tpl;
  if (kind === 'fish') { tpl = B.MeshBuilder.CreateSphere('cmFish', { diameter: 0.4, segments: 6 }, s); const tail = B.MeshBuilder.CreateCylinder('t', { height: 0.25, diameterTop: 0.3, diameterBottom: 0, tessellation: 3 }, s); tail.rotation.x = Math.PI / 2; tail.position.z = -0.28; tail.parent = tpl; tail.material = glowMat('cmFishM', color, 1.5); }
  else tpl = B.MeshBuilder.CreateSphere('cmYarn', { diameter: 0.42, segments: 8 }, s);
  tpl.material = glowMat(kind === 'fish' ? 'cmFishB' : 'cmYarnM', color, 1.4); tpl.parent = w.root; tpl.isVisible = false;
  const items = pts.map(([x, y, z]) => { const m = tpl.createInstance(kind); m.position.set(O.x + x, y + 0.45, O.z + z); if (kind === 'fish') m.scaling.set(0.45, 0.6, 1.1); m.parent = w.root; return { m, got: false }; });
  if (kind === 'fish') tpl.getChildMeshes().forEach(c => c.isVisible = false);
  w.updaters.push((dt, t) => { const p = g.player.pos; for (const it of items) { if (it.got) continue; it.m.rotation.y += dt * 2; it.m.position.y += Math.sin(t * 3 + it.m.position.x) * 0.004;
    if (B.Vector3.Distance(p.add(V3(0, 0.25, 0)), it.m.position) < 0.85) { it.got = true; it.m.setEnabled(false); FX.burst(it.m.position, color, 14); Audio.sfx('pickup'); onTake && onTake(items.filter(i => i.got).length); } } });
  return items;
}
const nearestOpen = (g, items) => { let b = null, bd = 1e9; for (const it of items) { if (it.got) continue; const d = B.Vector3.Distance(it.m.position, g.player.pos); if (d < bd) { bd = d; b = it; } } return b ? b.m.position : null; };
function basket(g, w, k, x, z) { const s = G.scene; const b = B.MeshBuilder.CreateCylinder('cmBasket', { diameter: 1.1, height: 0.35, tessellation: 14 }, s); b.position.set(O.x + x, 0.18, O.z + z); b.material = k.mats.wood; b.parent = w.root;
  const c = B.MeshBuilder.CreateCylinder('cmCushion', { diameter: 0.9, height: 0.1, tessellation: 14 }, s); c.position.set(O.x + x, 0.36, O.z + z); c.material = pbr('cmCushionM', { color: '#d05a9a', rough: 1 }); c.parent = w.root;
  const glow = B.MeshBuilder.CreateTorus('cmBasketGlow', { diameter: 1.6, thickness: 0.05, tessellation: 24 }, s); glow.position.set(O.x + x, 0.03, O.z + z); glow.material = glowMat('cmBasketGlowM', '#ffcf5a', 1.4); glow.parent = w.root; return V3(O.x + x, 0, O.z + z); }
function ground(w, k, size, mat = 'ground') { const s = G.scene; const gr = B.MeshBuilder.CreateGround('cmFloor', { width: size, height: size }, s); gr.position.set(O.x, 0, O.z); gr.material = k.mats[mat]; gr.parent = w.root; gr.isPickable = false; }
function fence(k, size, h, mat) { const H = size / 2; k.box(mat, 0, 0, H, size, h, 0.4, true, false); k.box(mat, 0, 0, -H, size, h, 0.4, true, false); k.box(mat, H, 0, 0, 0.4, h, size, true, false); k.box(mat, -H, 0, 0, 0.4, h, size, true, false); }

// ---------------- the three mini maps ----------------
const BUILD = {
  // rooftops: climb the crates, then roof to roof up to the moonlit chimney
  rooftop(g, w) {
    const k = kit(w); ground(w, k, 46, 'asphalt'); fence(k, 44, 10, 'wall');
    // crate stairs at the start
    k.box('wood', -15, 0, -15, 1.2, 0.8, 1.2); k.box('wood', -13.6, 0, -15, 1.2, 1.6, 1.2); k.box('wood', -12.2, 0, -15, 1.2, 2.4, 1.2); k.box('wood', 12, 0, 14, 1.2, 1.2, 1.2); k.box('wood', 13.4, 0, 14, 1.2, 2.2, 1.2);
    // buildings (x, z, w, d, h): a rising loop around the yard
    const bld = [[-10, -15, 5, 6, 3], [-3.5, -15, 5, 6, 4.4], [3.2, -14, 5, 7, 5.6], [10, -12, 5, 6, 6.8], [15, -5, 5, 6, 5.4], [15, 3, 5, 6, 6.8], [12, 10, 4, 4, 3.2], [8, 15, 5, 5, 4.6], [1, 15, 5, 6, 6], [-6, 14, 5, 6, 7.4], [-13, 10, 5, 6, 8.6], [-15, 2, 5, 7, 7.2], [-14, -6, 5, 6, 9.6]];
    for (const [x, z, wd, d, h] of bld) { k.box('wall', x, 0, z, wd, h - 0.3, d); k.box('roof', x, h - 0.3, z, wd + 0.3, 0.3, d + 0.3); }
    // the moon chimney on the last roof
    const ch = [-14, -6]; k.box('stone', ch[0] + 1.2, 9.6, ch[1] + 1.4, 1.2, 1.4, 1.2); const top = 11.0;
    const moon = B.MeshBuilder.CreateSphere('cmMoon', { diameter: 4, segments: 12 }, G.scene); moon.position.set(O.x - 26, 22, O.z - 30); moon.material = glowMat('cmMoonM', '#fff2c8', 1.6); moon.parent = w.root;
    const fish = []; for (const [x, z, , , h] of [bld[1], bld[2], bld[3], bld[5], bld[7], bld[8], bld[10], bld[11]]) fish.push([x, h, z]);
    const items = collectibles(g, w, 'fish', fish, '#7fd0ff', n => UI.toast(`🐟 Fish treats ${n} / 8`));
    const chimney = V3(O.x + ch[0] + 1.2, top, O.z + ch[1] + 1.4); const sp = B.MeshBuilder.CreateTorus('cmChRing', { diameter: 1.3, thickness: 0.06, tessellation: 20 }, G.scene); sp.position.copyFrom(chimney).addInPlace(V3(0, 0.05, 0)); sp.material = glowMat('cmChRingM', '#ffcf5a', 1.6); sp.parent = w.root;
    k.finish(); let sat = false; w.updaters.push(() => { const p = g.player.pos; if (items.every(i => i.got) && B.Vector3.Distance(p, chimney) < 0.9) sat = true; });
    const got = () => items.filter(i => i.got).length;
    return { start: V3(O.x - 17, 0, O.z - 17), yaw: Math.PI / 2, r: 21.5, done: () => sat,
      steps: () => [{ t: 'Gather the fish treats', state: got() >= 8 ? 'done' : 'cur', prog: `${got()} / 8` }, { t: 'Sit on the moonlit chimney', state: sat ? 'done' : got() >= 8 ? 'cur' : 'todo' }],
      marker: () => got() >= 8 ? chimney : nearestOpen(g, items) };
  },
  // garden: hedges, a shed, a greenhouse; yarn, shadow mice, then the basket
  garden(g, w) {
    const k = kit(w); ground(w, k, 44); fence(k, 40, 1.8, 'wood');
    for (const [x, z, wd, d] of [[-8, -6, 10, 1], [-13, 2, 1, 12], [6, 4, 12, 1], [12, -6, 1, 10], [-2, 12, 14, 1], [4, -13, 1, 8]]) k.box('hedge', x, 0, z, wd, 1.3, d);
    k.box('wood', 12, 0, 12, 5, 2.6, 4); k.box('roof', 12, 2.6, 12, 5.6, 0.3, 4.6); k.box('wood', 8.8, 0, 10.6, 1, 1.2, 1); // shed + step crate
    k.box('metal', -12, 0, -12, 5, 2.2, 4); k.box('stone', -2, 0, -2, 2.2, 0.5, 1); // greenhouse frame, bench
    for (let i = 0; i < 6; i++) k.box('wood', -17 + i * 1.6, 0, 16.5, 0.4, 1.2 + i * 0.35, 0.4); // fence posts route
    const yarn = collectibles(g, w, 'yarn', [[12, 2.9, 12], [-15, 0, 8], [-2, 0, -3.4], [-12, 2.2, -12], [-9, 2.95, 16.5]], '#ff7ad0', n => UI.toast(`🧶 Yarn ${n} / 5`));
    // shadow mice: little dark blobs that scurry; scratch them
    const mice = [[5, -4], [-6, 6], [8, 9]].map(([x, z], i) => { const m = B.MeshBuilder.CreateSphere('cmMouse', { diameter: 0.32, segments: 6 }, G.scene); m.scaling.set(0.8, 0.6, 1.3); m.material = glowMat('cmMouseM', '#2a1a3a', 0.6); m.parent = w.root; m.position.set(O.x + x, 0.12, O.z + z);
      return { m, home: V3(O.x + x, 0.12, O.z + z), a: i * 2, alive: true }; });
    w.updaters.push((dt, t) => { const p = g.player.pos; for (const ms of mice) { if (!ms.alive) continue; const d = B.Vector3.Distance(p, ms.m.position); let dir;
      if (d < 3) { dir = ms.m.position.subtract(p); dir.y = 0; dir.normalize(); } else { ms.a += dt * 0.8; dir = V3(Math.cos(ms.a), 0, Math.sin(ms.a)); }
      ms.m.position.addInPlace(dir.scale(dt * (d < 3 ? 3.2 : 1.2))); const off = ms.m.position.subtract(ms.home); if (off.length() > 5) ms.m.position.copyFrom(ms.home.add(off.normalize().scale(5))); ms.m.rotation.y = Math.atan2(dir.x, dir.z); } });
    const home = basket(g, w, k, -16, -16); k.finish(); let back = false;
    const scratch = (at) => { for (const ms of mice) if (ms.alive && B.Vector3.Distance(at, ms.m.position) < 1.3) { ms.alive = false; ms.m.setEnabled(false); FX.burst(ms.m.position, '#c9a6ff', 20); Audio.sfx('heart'); UI.toast(`🐭 Mice chased off ${mice.filter(m => !m.alive).length} / 3`); } };
    const nY = () => yarn.filter(i => i.got).length, nM = () => mice.filter(m => !m.alive).length;
    w.updaters.push(() => { if (nY() >= 5 && nM() >= 3 && B.Vector3.Distance(g.player.pos, home) < 1.1) back = true; });
    return { start: V3(O.x - 14, 0, O.z - 14), yaw: Math.PI / 4, r: 19.5, scratch, done: () => back,
      steps: () => [{ t: 'Find the yarn', state: nY() >= 5 ? 'done' : 'cur', prog: `${nY()} / 5` }, { t: 'Scratch the shadow mice', state: nM() >= 3 ? 'done' : 'cur', prog: `${nM()} / 3` }, { t: 'Curl up in your basket', state: back ? 'done' : nY() >= 5 && nM() >= 3 ? 'cur' : 'todo' }],
      marker: () => (nY() >= 5 && nM() >= 3) ? home : (nY() < 5 ? nearestOpen(g, yarn) : (mice.find(m => m.alive) || {}).m?.position) };
  },
  // alleys: find three kittens and lead them home
  alley(g, w) {
    const k = kit(w); ground(w, k, 44, 'asphalt'); fence(k, 40, 6, 'wall');
    for (const [x, z, wd, d, h] of [[-6, -8, 2, 22, 5], [6, 6, 2, 22, 5], [-12, 10, 14, 2, 5], [12, -10, 14, 2, 5]]) k.box('wall', x, 0, z, wd, h, d);
    for (const [x, z, h] of [[-2, -12, 1.6], [2, -4, 1.6], [-14, -2, 1.7], [14, 2, 1.7], [0, 14, 1.6]]) k.box('wood', x, 0, z, 5, h, 0.25); // fences to hop
    for (const [x, z] of [[-15, -14], [10, 15], [-3, 4]]) { k.box('metal', x, 0, z, 2.2, 1.3, 1.2); } // dumpsters
    for (const [x, z, h] of [[15, -15, 0.8], [15.9, -15, 1.6], [16.8, -15, 2.4], [-16, 15, 0.9], [-16, 13.8, 1.8]]) k.box('wood', x, 0, z, 0.9, h, 0.9); // crate stacks
    const home = basket(g, w, k, 0, -17);
    const spots = [[-15, 1.3, -14], [16.8, 2.4, -15], [-16, 1.8, 13.8]];
    const kits = spots.map(([x, y, z], i) => { const m = makeKitten(['#f2e6d8', '#d88a4a', '#8a8a9a'][i]); m.position.set(O.x + x, y, O.z + z); m.parent = w.root; return { m, state: 0 }; }); // 0 lost, 1 following, 2 home
    k.finish();
    w.updaters.push((dt, t) => { const p = g.player.pos; let lead = p; for (const kt of kits) { if (kt.state === 0 && B.Vector3.Distance(p, kt.m.position) < 1.2) { kt.state = 1; Audio.sfx('meow'); UI.toast('🐈 A kitten follows you'); }
      if (kt.state === 1) { const d = lead.subtract(kt.m.position); d.y = 0; const L = d.length(); if (L > 0.8) kt.m.position.addInPlace(d.scale(Math.min(1, dt * 4 * (L - 0.7) / L))); kt.m.position.y = w.groundAt(kt.m.position.x, kt.m.position.z, kt.m.position.y + 0.5); kt.m.rotation.y = Math.atan2(d.x, d.z); lead = kt.m.position;
        if (B.Vector3.Distance(kt.m.position, home) < 1.4) { kt.state = 2; kt.m.position.copyFrom(home.add(V3((kits.indexOf(kt) - 1) * 0.3, 0.42, 0))); FX.burst(home.add(V3(0, 0.6, 0)), '#ffcf5a', 16); Audio.sfx('heart'); UI.toast(`🏠 Kittens home ${kits.filter(x => x.state === 2).length} / 3`); } } } });
    const nH = () => kits.filter(x => x.state === 2).length;
    return { start: V3(O.x + 2, 0, O.z - 15), yaw: 0, r: 19.5, done: () => nH() >= 3,
      steps: () => [{ t: 'Find the lost kittens', state: kits.every(x => x.state) ? 'done' : 'cur', prog: `${kits.filter(x => x.state).length} / 3` }, { t: 'Lead them home to the basket', state: nH() >= 3 ? 'done' : kits.some(x => x.state === 1) ? 'cur' : 'todo', prog: `${nH()} / 3` }],
      marker: () => kits.some(x => x.state === 1) ? home : (kits.find(x => x.state === 0) || {}).m?.position || home };
  },
};
