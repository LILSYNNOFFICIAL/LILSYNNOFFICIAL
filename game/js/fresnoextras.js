// ROAD TO HER: Fresno map extras (owner 2026-12-13 4:53 PM PT, README owner log 148-150). Built by Hark. Names / numbers PROPOSED.
// (a) house beacons: a tall soft light column + a bobbing pin over the two story houses (605 E Yale = her house, 637 E Dayton = Dad's
//     house), seen from the street at night. One beam mesh + one pin mesh, two thin instances each (2 draws), no textures, no lights.
// (b) the trap door behind 637 E Dayton (the "gate around back" / "something big is breathing under the house"): it used to only
//     print a toast. Now a real hatch by the purple vent opens (after Dad's coffee) and drops him into UNDER THE HOUSE, a crawlspace
//     with the sleeping demon (wake it for the demon fight, README 165); a ladder takes him back up.
// (c) Easter eggs: 24 small finds spread over the whole map (seeded, one per map cell, on a residential street's curb). One gold-record
//     mesh as thin instances (1 draw). Each gives a little SYN + a line; finding all 24 gives a bonus. Saved in s.flags.fzEggs.
import { G, pbr, glowMat } from './gfx.js';
import { FX, Enemy } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { ProcActor } from './realms.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; }
function segDist(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1; let t = ((px - ax) * dx + (pz - az) * dz) / l2; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - ax - dx * t, pz - az - dz * t); }

export const FZX = { // PROPOSED (owner to rename / retune)
  beamH: 60, beamD: 2.2, eggCount: 24, eggSyn: 2, eggAllBonus: 25, crawlSyn: 5, demonSyn: 150, demonXp: 120,
  eggs: ['A gold record nailed to a fence post. Someone up here is a fan.', 'A LIL SYNN sticker on a stop sign. Tiny. Pink. Perfect.', 'A chalk heart on the curb with two initials scuffed out.',
    'A cassette in the gutter labelled "demos, do not lose".', 'A lost-cat flyer. The cat in the photo looks a lot like your cat.', 'A guitar pick wedged in the sidewalk crack.',
    'A note in a bottle: "If you find this, call your mom."', 'Somebody spray-painted "SYNN WAS HERE" very, very small.', 'A mixtape with only one song on it, forty times.',
    'A porch gnome wearing a tiny hoodie.', 'A gold note stuck in a palm tree. How did it get up there?', 'A receipt: 1 coffee, 1 rose, 1 second chance.',
    'A pink balloon tied to a mailbox, still floating.', 'A busted boombox. It still plays one bar of the chorus.', 'A Polaroid of the Tower Theatre at night.',
    'A lucky penny, heads up, dated the year you met.', 'A tiny Pink Whale keychain.', 'A setlist taped to a lamppost. Track 3 is circled twice.',
    'A paper crane folded from a parking ticket.', 'A golden mic charm on a shoelace.', 'Christmas Tree Lane light bulb, still glowing in your hand.',
    'A Fresno State ticket stub from a game nobody remembers.', 'An old phone with one unread text: "proud of you".', 'A yellow ribbon, like the one from the meadow.'],
};

// ---------- (a) beacons over the two story houses ----------
export function houseBeacons(w, data) {
  const s = G.scene, sp = data.special || {}; const ids = [sp.yale605, sp.dayton].filter(i => i != null && data.buildings[i]); if (!ids.length) return null;
  const beamM = new B.StandardMaterial('fzBeaconBeamM', s); beamM.disableLighting = true; beamM.emissiveColor = B.Color3.FromHexString('#ffb8e6'); beamM.alpha = 0.5; beamM.fogEnabled = false; beamM.backFaceCulling = false; beamM.alphaMode = B.Engine.ALPHA_ADD;
  const pinM = new B.StandardMaterial('fzBeaconPinM', s); pinM.disableLighting = true; pinM.emissiveColor = B.Color3.FromHexString('#ff5ac8'); pinM.fogEnabled = false;
  const beam = B.MeshBuilder.CreateCylinder('fzBeaconBeam', { height: 1, diameterTop: FZX.beamD * 0.7, diameterBottom: FZX.beamD, tessellation: 8, cap: B.Mesh.NO_CAP }, s); beam.material = beamM; beam.parent = w.root; beam.isPickable = false;
  const pin = B.MeshBuilder.CreateCylinder('fzBeaconPin', { height: 1.6, diameterTop: 1.1, diameterBottom: 0, tessellation: 6 }, s); pin.material = pinM; pin.parent = w.root; pin.isPickable = false;
  const bm = [], pm = [], tops = [];
  for (const id of ids) { const b = data.buildings[id]; const top = (b[5] || 7) + 0.5; tops.push([b[0], top, b[1]]);
    bm.push(B.Matrix.Compose(V3(1, FZX.beamH, 1), B.Quaternion.Identity(), V3(b[0], top + FZX.beamH / 2, b[1]))); pm.push(B.Matrix.Compose(V3(1, 1, 1), B.Quaternion.Identity(), V3(b[0], top + 3, b[1]))); }
  const set = (mesh, mats) => { const buf = new Float32Array(mats.length * 16); mats.forEach((m, i) => m.copyToArray(buf, i * 16)); mesh.thinInstanceSetBuffer('matrix', buf, 16, false); mesh.thinInstanceRefreshBoundingInfo(false); return buf; };
  set(beam, bm); const pbuf = set(pin, pm);
  let acc = 0; w.updaters.push(dt => { acc += dt; if (acc < 0.1) return; const t = performance.now() / 1000; acc = 0;   // pin bob, 10 Hz, matrix buffer only
    tops.forEach(([x, y, z], i) => { pbuf[i * 16 + 13] = y + 3 + Math.sin(t * 2 + i) * 0.35; }); pin.thinInstanceBufferUpdated('matrix'); });
  w.beacons = { beam, pin, count: ids.length, tops };
  return w.beacons;
}

// ---------- (b) UNDER THE HOUSE (the crawlspace under 637 E Dayton) ----------
export function crawlspace(g, w) {
  if (w._crawl) return w._crawl; const s = G.scene; const d = w._fresnoData; const [x0, z0] = d ? d.bounds : [-4000, -4000];
  const o = quietSpot(d) || V3(x0 + 60, 0, z0 + 60);   /* inside the map edge (fresno.js clamps him to the bounds), away from houses + streets */ const n = new B.TransformNode('underDayton', s); n.parent = w.root; n.position.copyFrom(o);
  const dirt = pbr('crawlDirt', { color: '#2a2230', rough: 1 }), joist = pbr('crawlJoist', { color: '#3a2a22', rough: 0.95 }), glow = glowMat('crawlGlow', '#8a3aff', 1.4);
  const box = (nm, wd, ht, dp, m, x, y, z) => { const b = B.MeshBuilder.CreateBox(nm, { width: wd, height: ht, depth: dp }, s); b.material = m; b.parent = n; b.position.set(x, y, z); b.isPickable = false; if (/Wall|Ceil/.test(nm)) w.cam(b); return b; };   /* walls + ceiling hold the camera inside */
  const W = 14, D = 10, Hh = 2.3;
  box('crawlFloor', W, 0.1, D, dirt, 0, -0.05, 0); box('crawlCeil', W, 0.1, D, joist, 0, Hh, 0);
  for (let k = -6; k <= 6; k += 1.5) box('crawlJoistB', 0.18, 0.25, D, joist, k, Hh - 0.15, 0);
  for (const sx of [-1, 1]) { box('crawlWallX', 0.2, Hh, D, dirt, sx * W / 2, Hh / 2, 0); box('crawlWallZ', W, Hh, 0.2, dirt, 0, Hh / 2, sx * D / 2); }
  for (const sx of [-1, 1]) { w.addBox(o.x + sx * (W / 2 + 0.2), o.z, 0.3, D / 2 + 0.4, 0, null); w.addBox(o.x, o.z + sx * (D / 2 + 0.2), W / 2 + 0.4, 0.3, 0, null); }
  for (const [x, z] of [[-4, 4.85], [0, 4.85], [4, 4.85]]) box('crawlVentGlow', 0.9, 0.3, 0.05, glow, x, Hh - 0.4, z);   // the vents, from the inside
  box('crawlLadderL', 0.08, Hh, 0.08, joist, -5.6, Hh / 2, -4.2); box('crawlLadderR', 0.08, Hh, 0.08, joist, -5.0, Hh / 2, -4.2);
  for (let k = 0.3; k < Hh; k += 0.4) box('crawlRung', 0.6, 0.05, 0.05, joist, -5.3, k, -4.2);
  // the sleeping demon (the boss is the owner's to write): a big purple beast curled at the far end, breathing slowly
  let demon = null; try { demon = new ProcActor('underDemon', '#2a103a', '#b04dff', 2.2, 'beast'); demon.pivot.parent = n; demon.setPos(3.6, 0, 2.2); demon.setYaw(-2.4); } catch (e) {}
  w.updaters.push(dt => { if (!demon || !w._crawl || !w._crawl.inside) return; demon.update(dt); const k = 1 + Math.sin(performance.now() / 900) * 0.05; demon.body.scaling.set(k, 1 / k, k); });
  if (demon && g.s.flags && g.s.flags.daytonDemon) demon.pivot.setEnabled(false);
  const C = { o, n, demon, inside: false, spawn: o.add(V3(-4.6, 0, -3.2)), ladder: o.add(V3(-5.3, 0, -3.6)) };
  // the demon fight (README 165, Hark design, owner may change): wake it, 520 HP, phase 2 at half (roars, 3 gloomling imps, faster), 150 SYN + 120 XP once
  const wakeP = o.add(V3(3.6 - 2.4, 0, 2.2 - 1.2));
  const wake = () => { if (C.fight || C.won || !demon) return; const S = g.s; S.flags = S.flags || {}; g.removeInteract('crawlWake'); demon.pivot.setEnabled(false); Audio.sfx('portal');
    const e = new Enemy('daytondemon', o.add(V3(3.6, 0, 2.2)), { aggro: 40, leash: 40, hpMul: 1, dmgMul: 1.4 }); e.state = 'chase'; g.enemies.push(e); C.fight = { e, phase2: false, imps: [] }; e.body.parent = e.root; g.showEnemyBar && g.showEnemyBar(e);
    UI.say('THE DEMON', "You came down here. Nobody comes down here.", null); UI.toast('👹 The Dayton demon wakes. Keep moving: it hits hard.', 4200); };
  C.wake = wake; C.wakeP = wakeP;
  w.updaters.push(dt => { const F = C.fight; if (!F) return; const e = F.e;
    if (e.alive && !F.phase2 && e.hp < e.maxHp * 0.5) { F.phase2 = true; e.d.speed *= 1.35; e.cool = 1.5; FX.burst(e.pos.add(V3(0, 2, 0)), '#b04dff', 60); Audio.sfx('portal'); UI.toast('👹 It roars: the vents flare and imps pour out.', 3600);
      for (let k = 0; k < 3; k++) { const a = k * 2.1, im = new Enemy('gloomling', e.pos.add(V3(Math.cos(a) * 3, 0, Math.sin(a) * 3)), { aggro: 30, leash: 40, hpMul: 1 }); im.state = 'chase'; g.enemies.push(im); F.imps.push(im); } }
    if (!e.alive) { C.fight = null; C.won = true; const S = g.s; S.flags = S.flags || {}; for (const im of F.imps) if (im.alive) im.die(g);
      if (!S.flags.daytonDemon) { S.flags.daytonDemon = 1; S.syn += FZX.demonSyn; g.addXP && g.addXP(FZX.demonXp); try { FX.floatText('+' + FZX.demonSyn + ' SYN', C.spawn.add(V3(0, 1.6, 0)), 'gold'); } catch (e2) {} }
      g.save && g.save(); g.emit && g.emit('daytonDemon'); UI.say('THE DEMON', "...It was only ever hungry for someone to come down and not run. Go home, kid.", null); UI.toast('👹 Demon defeated: the vents go quiet.', 4200); } });
  C.interact = () => { if (!C.won && !C.fight && !(g.s.flags && g.s.flags.daytonDemon)) g.addInteract('crawlWake', wakeP, 'Wake the demon', wake, { verb: 'Wake', r: 3.2 }); };
  g.addInteract('crawlUp', C.ladder, 'Climb back up', () => leaveCrawl(g), { verb: 'Climb', r: 1.8 });
  w.disposers = w.disposers || []; w.disposers.push(() => { try { demon && demon.dispose(); } catch (e) {} });
  w._crawl = C; return C;
}
// an empty 40 x 40 m patch inside the map, near its south-west corner (the crawlspace is a sealed room, so nothing outside shows)
function quietSpot(d) { if (!d) return null; const [x0, z0] = d.bounds; const near = []; for (const b of d.buildings) if (b[0] < x0 + 900 && b[1] < z0 + 900) near.push(b);
  const segs = []; for (const rd of d.roads) { const p = rd.p; for (let i = 0; i < p.length - 2; i += 2) if (Math.min(p[i], p[i + 2]) < x0 + 900 && Math.min(p[i + 1], p[i + 3]) < z0 + 900) segs.push([p[i], p[i + 1], p[i + 2], p[i + 3]]); }
  for (let r = 60; r < 900; r += 20) for (let k = 60; k <= r; k += 20) for (const [x, z] of [[x0 + r, z0 + k], [x0 + k, z0 + r]]) {
    if (near.some(b => Math.hypot(b[0] - x, b[1] - z) < 28 + Math.max(b[2], b[3]))) continue; if (segs.some(q => segDist(x, z, ...q) < 26)) continue; return V3(x, 0, z); }
  return null; }
export function enterCrawl(g) { const w = g.world; const C = crawlspace(g, w); const s = g.s; s.flags = s.flags || {};
  C.inside = true; if (C.interact) C.interact(); g.player.teleport(C.spawn.clone(), Math.PI * 0.25); if (g.cam && g.cam.recenter) g.cam.recenter(Math.PI * 0.25);   /* no fade: an instant drop, nothing left on screen */
  Audio.sfx('portal'); UI.toast('(Under the house. Something huge is asleep in the dark. It breathes. Walk up to it if you dare.)', 4200);
  if (!s.flags.underDayton) { s.flags.underDayton = 1; s.syn += FZX.crawlSyn; try { FX.floatText('+' + FZX.crawlSyn + ' SYN', C.spawn.add(V3(0, 1.6, 0)), 'gold'); } catch (e) {} g.save && g.save(); }
  g.emit && g.emit('underDayton'); }
export function leaveCrawl(g) { const w = g.world, C = w._crawl, D = w.dayton; if (!C) return; C.inside = false; if (C.fight) { const F = C.fight; C.fight = null; for (const x of [F.e, ...F.imps]) if (x.alive) { x.alive = false; try { x.root.dispose(); } catch (e) {} g.enemies = g.enemies.filter(q => q !== x); } if (C.demon) C.demon.pivot.setEnabled(true); } const p = D ? D.trapSpot || D.gateSpot : null;
  if (p) { g.player.teleport(V3(p.x, 0, p.z), 0); if (g.cam && g.cam.recenter) g.cam.recenter(0); } Audio.sfx('jump'); }

// ---------- (c) Easter eggs over the whole map ----------
export function fresnoEggs(g, w, data) {
  const s = G.scene, S = g.s; S.flags = S.flags || {}; const got = S.flags.fzEggs = S.flags.fzEggs || {};
  const [x0, z0, x1, z1] = data.bounds; const N = FZX.eggCount; const cols = 6, rows = 4; const r = rng(1213);
  const res = data.roads.filter(rd => rd.c === 'residential' || rd.c === 'living_street' || rd.c === 'tertiary');
  // bucket residential street points by map cell; one egg per cell (6 x 4 = 24 cells across the whole map)
  const cell = new Map(); for (const rd of res) { const p = rd.p; for (let i = 0; i < p.length - 2; i += 2) { const mx = (p[i] + p[i + 2]) / 2, mz = (p[i + 1] + p[i + 3]) / 2;
    const cx = Math.min(cols - 1, Math.floor((mx - x0) / (x1 - x0) * cols)), cz = Math.min(rows - 1, Math.floor((mz - z0) / (z1 - z0) * rows)); const k = cx + ',' + cz; if (!cell.has(k)) cell.set(k, []); cell.get(k).push([p[i], p[i + 1], p[i + 2], p[i + 3], rd.w || 8]); } }
  const eggs = []; const keys = [...cell.keys()].sort();
  for (const k of keys) { const list = cell.get(k); const sg = list[Math.floor(r() * list.length)]; const t = 0.3 + r() * 0.4; const dx = sg[2] - sg[0], dz = sg[3] - sg[1], len = Math.hypot(dx, dz) || 1;
    const side = r() < 0.5 ? -1 : 1; const off = sg[4] / 2 + 1.4; const x = sg[0] + dx * t - dz / len * off * side, z = sg[1] + dz * t + dx / len * off * side; eggs.push({ x, z }); }
  // fill up to N with extra seeded picks if some cells had no streets (keep them 150 m apart)
  for (let tries = 0; eggs.length < N && tries < 4000; tries++) { const rd = res[Math.floor(r() * res.length)]; const p = rd.p; const i = 2 * Math.floor(r() * (p.length / 2 - 1)); const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], len = Math.hypot(dx, dz) || 1; const off = (rd.w || 8) / 2 + 1.4;
    const x = (p[i] + p[i + 2]) / 2 - dz / len * off, z = (p[i + 1] + p[i + 3]) / 2 + dx / len * off; if (eggs.every(e => Math.hypot(e.x - x, e.z - z) > 150)) eggs.push({ x, z }); }
  eggs.length = Math.min(eggs.length, N); eggs.forEach((e, i) => { e.i = i; e.line = FZX.eggs[i % FZX.eggs.length]; e.got = !!got[i]; });
  const recM = pbr('fzEggGold', { color: '#ffcf4a', metal: 0.9, rough: 0.25, emissive: '#ffb020', ei: 0.9 });
  const rec = B.MeshBuilder.CreateCylinder('fzEgg', { height: 0.05, diameter: 0.55, tessellation: 16 }, s); rec.material = recM; rec.parent = w.root; rec.isPickable = false;
  const buf = new Float32Array(eggs.length * 16); const mat = (e) => B.Matrix.Compose(e.got ? V3(0, 0, 0) : V3(1, 1, 1), B.Quaternion.FromEulerAngles(Math.PI / 2 - 0.25, e.i * 1.7, 0), V3(e.x, 0.55, e.z));
  eggs.forEach((e, i) => mat(e).copyToArray(buf, i * 16)); rec.thinInstanceSetBuffer('matrix', buf, 16, false); rec.thinInstanceRefreshBoundingInfo(false);
  let acc = 0; w.updaters.push(dt => { acc += dt; if (acc < 0.2) return; acc = 0; const p = g.player && g.player.pos; if (!p) return;
    for (const e of eggs) { if (e.got || Math.abs(p.x - e.x) > 1.6 || Math.abs(p.z - e.z) > 1.6 || Math.hypot(p.x - e.x, p.z - e.z) > 1.4) continue; collectEgg(g, w, e); } });
  const collectEgg = (g, w, e) => { e.got = true; got[e.i] = 1; mat(e).copyToArray(buf, e.i * 16); rec.thinInstanceBufferUpdated('matrix'); S.syn += FZX.eggSyn; const n = eggs.filter(q => q.got).length;
    try { Audio.sfx('coin'); FX.burst(V3(e.x, 0.8, e.z), '#ffd27a', 14, { up: 1 }); } catch (er) {}
    UI.toast(`Fresno find ${n}/${eggs.length}: ${e.line} (+${FZX.eggSyn} SYN)`, 3800);
    if (n === eggs.length && !S.flags.fzEggsAll) { S.flags.fzEggsAll = 1; S.syn += FZX.eggAllBonus; setTimeout(() => UI.toast(`Every Fresno find! +${FZX.eggAllBonus} SYN. You know this town by heart.`, 4200), 3900); }
    g.save && g.save(); };
  w.fzEggs = { eggs, mesh: rec, collect: e => collectEgg(g, w, e) };
  return w.fzEggs;
}
