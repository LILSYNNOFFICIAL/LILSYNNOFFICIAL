// ROAD TO HER — 637 E Dayton Ave, Fresno (owner story 2026-12-07 10:00 PM PT; Street View reference Feb 2022, hand-built, no Google imagery):
// pale sage-green lap-sided ranch, grey-brown shingles, RED front door in a shallow recessed porch, red-brick walkway from the street,
// tall clipped green hedge across the front. After 605 E Yale goes dark, this is the house with its lights on. His dad waits at the door,
// semi-ghostly (brownish skin, gray/black hair): "Son, you're doing well. Take this." A cup of coffee: +72 magic damage. They hug; he fades
// up into the sky; the town gets darker. Then: the gate at the back of the house, and what is under it.
// GPU memory rule (README top): no textures; ~10 small meshes + one merged ghost, built only in 1002 and disposed on leave.
import { enterCrawl } from './fresnoextras.js';
import { G, pbr, glowMat } from './gfx.js';
import { FX } from './entities.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { faceOf } from './fresno.js';
import { Cutscene } from './story.js';
import { darkness } from './yale.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

// his dad, semi-ghostly: one merged mesh per material, translucent, faint blue-white glow
class Dad {
  constructor(parent) { const s = G.scene; this.pivot = new B.TransformNode('dad', s); this.pivot.parent = parent; this.t = 0; this.fade = 0.62;
    const M = (n, c, e) => { const m = new B.StandardMaterial('dad' + n, s); m.diffuseColor = B.Color3.FromHexString(c); m.emissiveColor = B.Color3.FromHexString(e); m.alpha = this.fade; m.specularColor = new B.Color3(0.1, 0.1, 0.12); return m; };
    const skin = M('Skin', '#8a5a3c', '#3a3048'), hair = M('Hair', '#5a5a5e', '#2a2a36'), shirt = M('Shirt', '#5a6a7a', '#28303e'), pants = M('Pants', '#2e3440', '#161a24'), cup = M('Cup', '#f4f0e8', '#6a6050');
    this.mats = [skin, hair, shirt, pants, cup]; const groups = new Map(); const add = (mesh, mat, x, y, z, sx = 1, sy = 1, sz = 1, rz = 0) => { mesh.position.set(x, y, z); mesh.scaling.set(sx, sy, sz); mesh.rotation.z = rz; if (!groups.has(mat)) groups.set(mat, []); groups.get(mat).push(mesh); };
    const sph = d => B.MeshBuilder.CreateSphere('d', { diameter: d, segments: 10 }, s), cyl = (h, dt, db) => B.MeshBuilder.CreateCylinder('d', { height: h, diameterTop: dt, diameterBottom: db, tessellation: 12 }, s);
    for (const sx of [-1, 1]) { add(cyl(0.88, 0.15, 0.13), pants, sx * 0.1, 0.46, 0); add(sph(0.14), pants, sx * 0.1, 0.05, 0.04, 1, 0.6, 1.6); }
    add(cyl(0.62, 0.42, 0.36), shirt, 0, 1.2, 0, 1, 1, 0.62); add(sph(0.42), shirt, 0, 1.48, 0, 1.05, 0.5, 0.62);
    for (const sx of [-1, 1]) { add(cyl(0.58, 0.1, 0.085), shirt, sx * 0.25, 1.2, 0.02, 1, 1, 1, sx * 0.12); add(sph(0.09), skin, sx * 0.28, 0.9, 0.04); }
    add(cyl(0.1, 0.1, 0.11), skin, 0, 1.6, 0); add(sph(0.25), skin, 0, 1.75, 0, 0.92, 1.1, 1);
    add(sph(0.27), hair, 0, 1.82, -0.02, 0.96, 0.75, 1.02); add(sph(0.12), hair, 0, 1.66, 0.1, 1.2, 0.5, 0.5); // gray/black hair + short beard
    this.cupMesh = cyl(0.11, 0.08, 0.07); add(this.cupMesh, cup, 0.28, 0.98, 0.12);
    this.meshes = []; for (const [mat, list] of groups) { const m = B.Mesh.MergeMeshes(list, true, true); if (!m) continue; m.material = mat; m.parent = this.pivot; m.isPickable = false; this.meshes.push(m); if (mat === cup) this.cup = m; }
    this.glow = new B.PointLight('dadGlow', V3(0, 1.4, 0.4), s); this.glow.parent = this.pivot; this.glow.diffuse = new B.Color3(0.7, 0.8, 1); this.glow.intensity = 1.6; this.glow.range = 3; this.glow.includedOnlyMeshes = this.meshes.slice(); }
  setAlpha(a) { this.fade = a; for (const m of this.mats) m.alpha = a; this.glow.intensity = 1.6 * a / 0.62; }
  update(dt) { this.t += dt; if (!this.rising) this.pivot.getChildMeshes().forEach(m => m.position.y = Math.sin(this.t * 1.4) * 0.03); }
  dispose() { this.pivot.dispose(false, true); }
}

export function buildDayton(g, w, data) {
  const sp = data.special || {}; const b = data.buildings[sp.dayton]; if (!b) return null; const s = G.scene; const root = new B.TransformNode('dayton637', s); root.parent = w.root;
  const F = faceOf(b); const [hx, hz, hw, hd, ang, h] = b; const fx = hx + F.nx * F.dep, fz = hz + F.nz * F.dep; const yaw = F.yaw;
  const at = (t, out, y = 0) => V3(fx + F.tx * t + F.nx * out, y, fz + F.tz * t + F.nz * out);
  const mk = (name, wd, ht, dp, p, mat, ry = yaw) => { const m = B.MeshBuilder.CreateBox(name, { width: wd, height: ht, depth: dp }, s); m.material = mat; m.parent = root; m.position.copyFrom(p); m.rotation.y = ry; m.isPickable = false; return m; };
  // sage-green lap siding shell over the footprint (the instanced walls take random colours)
  const sage = pbr('daytonSage', { color: '#a7b79c', rough: 0.85 }); mk('daytonShell', hw * 2 + 0.06, h + 0.02, hd * 2 + 0.06, V3(hx, h / 2, hz), sage, -ang);
  for (let k = 1; k < 7; k++) mk('daytonLap', (Math.abs(F.yaw + ang) < 0.1 ? hw : hd) * 2 + 0.1, 0.03, 0.02, at(0, 0.035, h * k / 7), pbr('daytonLapM', { color: '#8e9e84', rough: 0.9 }));
  // red door in a shallow recessed porch (replaces the generic door), porch light
  const doorT = 0; const red = pbr('daytonRedDoor', { color: '#a3201e', rough: 0.45 }); const door = mk('daytonRed', 1.05, 2.15, 0.08, at(doorT, 0.06, 1.08), red);
  mk('daytonTrim', 1.35, 2.4, 0.04, at(doorT, 0.03, 1.2), pbr('daytonTrimM', { color: '#efeee6', rough: 0.7 }));
  const porchL = B.MeshBuilder.CreateSphere('daytonPorchL', { diameter: 0.28 }, s); porchL.material = glowMat('daytonPorchM', '#fff0c8', 3); porchL.parent = root; porchL.position.copyFrom(at(doorT + 0.95, 0.15, 2.3));
  // front windows (lit when it's his turn)
  const winM = glowMat('daytonWinM', '#ffd890', 2.0); const wins = []; for (const t of [-F.ext * 0.7, F.ext * 0.35, F.ext * 0.7]) { const q = B.MeshBuilder.CreatePlane('daytonWin', { width: 1.3, height: 1.1, sideOrientation: B.Mesh.DOUBLESIDE }, s); q.material = winM; q.parent = root; q.position.copyFrom(at(t, 0.05, 1.5)); q.rotation.y = yaw; q.isPickable = false; wins.push(q); }
  // red-brick walkway straight from the street to the door, and the tall clipped hedge across the front (gap for the walk)
  const walkLen = 9; const brick = pbr('daytonBrick', { color: '#9a4a36', rough: 0.95 }); mk('daytonWalk', 1.3, 0.06, walkLen, at(doorT, walkLen / 2 + 0.3, 0.03), brick);
  for (let k = 1; k < walkLen / 0.45; k++) mk('daytonJoint', 1.3, 0.065, 0.025, at(doorT, 0.3 + k * 0.45, 0.032), pbr('daytonMortar', { color: '#b8a894', rough: 1 }));
  const hedge = pbr('daytonHedge', { color: '#2f5a2a', rough: 1 }); const hy = 0.8, hOut = walkLen - 0.6; const hl = F.ext + 1.5;
  const leftW = (doorT - 0.9) - (-hl), rightW = hl - (doorT + 0.9); mk('daytonHedgeL', leftW, hy * 2, 0.9, at(-hl + leftW / 2, hOut, hy), hedge); mk('daytonHedgeR', rightW, hy * 2, 0.9, at(doorT + 0.9 + rightW / 2, hOut, hy), hedge);
  (w.colliders = w.colliders || []).push((pos, rr) => { const dx = pos.x - fx, dz = pos.z - fz; const lt = dx * F.tx + dz * F.tz, ln = dx * F.nx + dz * F.nz; if (Math.abs(ln - hOut) < 0.45 + rr && lt > -hl && lt < hl && Math.abs(lt - doorT) > 0.9) { const nl = ln > hOut ? hOut + 0.45 + rr : hOut - 0.45 - rr; pos.x = fx + F.tx * lt + F.nx * nl; pos.z = fz + F.tz * lt + F.nz * nl; } });
  // the gate at the back of the house: wooden side-yard gate behind the back corner; under the house a purple glow through the vents
  const back = (t, out, y = 0) => V3(hx - F.nx * (F.dep + out) + F.tx * t, y, hz - F.nz * (F.dep + out) + F.tz * t);
  const gate = mk('daytonGate', 1.4, 1.8, 0.08, back(F.ext * 0.6, 1.2, 0.9), pbr('daytonGateM', { color: '#6a5038', rough: 0.9 }));
  const vent = mk('daytonVent', 0.9, 0.3, 0.04, back(0, -0.02, 0.25), glowMat('daytonVentM', '#8a3aff', 1.6)); vent.rotation.y = yaw + Math.PI;
  // the trap door in the back (owner 2026-12-13 4:53 PM PT "the trap door in the back doesn't work"): a wooden hatch on the ground under
  // the purple vent; it opens once Dad has given the coffee and drops him UNDER THE HOUSE (js/fresnoextras.js crawlspace)
  const trapM = pbr('daytonTrapM', { color: '#4a3424', rough: 0.95 }); const trap = mk('daytonTrap', 1.3, 0.07, 1.1, back(0, 1.1, 0.035), trapM);
  mk('daytonTrapRing', 0.22, 0.09, 0.05, back(0.35, 1.5, 0.05), glowMat('daytonTrapRingM', '#c89aff', 0.8));
  const D = { root, F, door, doorSpot: at(doorT, 1.4), gateSpot: back(F.ext * 0.6, 2.0), trapSpot: back(0, 1.9), trap, wins, porchL, lightsOn: false };
  D.setLights = on => { D.lightsOn = on; for (const q of wins) q.setEnabled(on); porchL.setEnabled(on); };
  // dad on the porch while it's his turn
  const dad = new Dad(root); D.dad = dad; const dp = at(doorT, 0.55); dad.pivot.position.copyFrom(dp); dad.pivot.rotation.y = Math.atan2(F.nx, F.nz);
  w.updaters.push(dt => { if (dad.pivot.isEnabled()) dad.update(dt); });
  D.sync = () => { const f = (g.s && g.s.flags) || {}; const turn = !!f.blueElephant && !f.dadCoffee; D.setLights(turn); dad.pivot.setEnabled(turn); };
  D.sync(); w.dayton = D;
  (w.disposers = w.disposers || []).push(() => { try { dad.dispose(); } catch (e) {} });
  return D;
}

export async function daytonScene(g) { const w = g.world, D = w.dayton; if (!D || g.cut) return; const s = g.s; s.flags = s.flags || {};
  if (s.flags.dadCoffee) { UI.toast('(The house is dark. The gate around back is open.)'); return; }
  if (!s.flags.blueElephant) { UI.toast('(No one answers. The lights are off.)'); Audio.sfx('bonk'); return; }
  const F = D.F, p = g.player, dad = D.dad; const spot = D.doorSpot; const him = V3(spot.x - F.nx * 0.35, 0, spot.z - F.nz * 0.35);
  const side = V3(F.tx, 0, F.tz); const dp = dad.pivot.position;
  const camWalk = { pos: [spot.x + F.nx * 7 + side.x * 1.5, 1.7, spot.z + F.nz * 7 + side.z * 1.5], look: [dp.x, 1.3, dp.z] };
  const camTwo = { pos: [him.x + side.x * 2.6 + F.nx * 0.8, 1.6, him.z + side.z * 2.6 + F.nz * 0.8], look: [(dp.x + him.x) / 2, 1.45, (dp.z + him.z) / 2] };
  const camSky = { pos: [him.x + F.nx * 4, 1.2, him.z + F.nz * 4], look: [dp.x, 7, dp.z] }; let riseT = null;
  const steps = [
    { cam: camWalk, dur: 2.4, line: ['', '(He walks up the brick walkway to the red door. The lights are on.)'], act: () => { p.teleport(him, Math.atan2(-F.nx, -F.nz)); } },
    { cam: camTwo, dur: 3.0, line: ['Dad', '"Son, you\'re doing well. Take this."'] },
    { cam: camTwo, dur: 2.4, line: ['', '(He hands him a cup of coffee.)'], act: () => { if (dad.cup) dad.cup.setEnabled(false); FX.burst(V3(him.x, 1.2, him.z), '#ffcf8a', 24, { up: 1.5 }); Audio.sfx('heart'); } },
    { cam: camTwo, dur: 3.0, line: ['LIL SYNN', '"I miss you so much, Dad... every day."'] },
    { cam: camTwo, dur: 4.2, line: ['Dad', '"I know, son. But take care of your mother and your true love, and you\'ll see your kids again soon."'] },
    { cam: camTwo, dur: 2.4, line: ['', '(They hug.)'], act: () => { p.teleport(V3(dp.x + F.nx * 0.45, 0, dp.z + F.nz * 0.45), Math.atan2(-F.nx, -F.nz)); } },
    { cam: camSky, dur: 3.4, line: ['', '(He fades up into the sky.)'], act: () => { dad.rising = true; let a = 0.62, y = 0; riseT = setInterval(() => { y += 0.08; a = Math.max(0, a - 0.012); dad.pivot.position.y = y; dad.setAlpha(a); if (Math.random() < 0.4) FX.burst(V3(dp.x, y + 1.2, dp.z), '#cfe0ff', 4, { up: 1 }); }, 33); } },
    { cam: camWalk, dur: 2.2, line: ['', '(The lights go out. The town gets even darker.)'], act: () => { clearInterval(riseT); s.flags.dadCoffee = 1; D.sync(); darkness(g); } },
  ];
  try { await new Cutscene(g, steps).run(); } finally { clearInterval(riseT); s.flags.dadCoffee = 1; D.sync(); darkness(g); }
  s.gear = s.gear || {}; s.gear.items = Array.from(new Set([...(s.gear.items || []), 'dadCoffee'])); g.save();
  await UI.card('<small>From Dad</small><h2>☕ A CUP OF COFFEE</h2><p>+72 magic damage on every spell and ranged hit. Kept for good.</p>', 5000); UI.updateHud();
  if (g.setMarker) g.setMarker(D.gateSpot);
}

// the back gate + trap door: before Dad's scene it's latched (and says where to go); after it, the trap door opens (2026-12-13 fix: it
// used to only print the "something big is breathing" toast and never went anywhere)
export async function daytonGate(g) { const s = g.s; if (!s.flags || !s.flags.dadCoffee) { UI.toast(s.flags && s.flags.blueElephant ? '(Latched. Someone is home: knock on the red door first.)' : '(Latched. The house is dark. Not yet.)'); Audio.sfx('bonk'); return; }
  const D = g.world.dayton; if (D && D.trap && !D.trapOpen) { D.trapOpen = true; D.trap.rotation.x = -1.2; }
  UI.toast('(Under the house, something big is breathing. Purple light leaks through the vents. You climb down.)'); enterCrawl(g); }
