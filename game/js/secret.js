// ROAD TO HER: the secret Trailer Park and Fresno (owner 2026-12-07 4:19 PM PT), not needed to beat the game:
// "trailer park (you can only unlock it by having the cat beat all of the cat's side quests) - in the trailer park there's a
//  special cutscene of them singing as a flashback together in a hotel... then it cuts to it being in a dilapidated house with
//  floor boards missing and she's pacing back and forth and you have to make her feel better by leving the place
//  and exploring a map that looks like Fresno, California near Christmas Tree Lane, and you go home
//  and sleep and wake up on the Pink Whale where a hidden item has been unlocked - a magic spell that does 95% damage, more
//  than any weapon in the game, to a target's overall HP". Also: "go heavy on the nightcrawlers in the trailer park / Fresno".
// Levels 1001 (The Trailer Park) and 1002 (Christmas Tree Lane) reuse the level builder (biomes 'trailer' / 'fresno').
// Cutscene text describes only what the owner wrote; no new dialogue (song title, spell name: UNRESOLVED, ask owner).
import { G, Tex, pbr, glowMat, scopeAllLights } from './gfx.js';
import { FX } from './entities.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { Cutscene } from './story.js';
import { levelSpec, catQuestLevels } from './levels-data.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));
export const SPELL = 'hiddenspell';
export function catQuestsDone(s) { const done = (s.lvl && s.lvl.done) || {}; return catQuestLevels().every(n => done[n]); }
export function trailerUnlocked(g) { return !!(g.cheats && g.cheats.TRAILERPARK) || !!(g.s.flags && g.s.flags.trailerOpen) || catQuestsDone(g.s); }

const box = (name, w, h, d, mat, x, y, z, parent, ry = 0) => { const m = B.MeshBuilder.CreateBox(name, { width: w, height: h, depth: d }, G.scene); m.position.set(x, y, z); m.rotation.y = ry; m.material = mat; m.parent = parent; m.receiveShadows = true; return m; };
function thinBox(name, mat, mats, parent, size = 1) { const m = B.MeshBuilder.CreateBox(name, { size }, G.scene); m.material = mat; m.parent = parent; m.isPickable = false; const buf = new Float32Array(Math.max(1, mats.length) * 16); mats.forEach((x, i) => x.copyToArray(buf, i * 16)); m.thinInstanceSetBuffer('matrix', buf, 16, true); return m; }
function thinSph(name, mat, mats, parent, d = 1) { const m = B.MeshBuilder.CreateSphere(name, { diameter: d, segments: 6 }, G.scene); m.material = mat; m.parent = parent; m.isPickable = false; const buf = new Float32Array(Math.max(1, mats.length) * 16); mats.forEach((x, i) => x.copyToArray(buf, i * 16)); m.thinInstanceSetBuffer('matrix', buf, 16, true); return m; }
const MR = (x, y, z, sx, sy, sz, ry = 0) => B.Matrix.Compose(V3(sx, sy, sz), B.Quaternion.RotationYawPitchRoll(ry, 0, 0), V3(x, y, z));
const LIGHTS = ['#ff3a3a', '#3aff6a', '#3a8aff', '#ffd23a', '#ff6ad8', '#ffffff'];

// a run-down shack with missing floorboards (the trailer park's last stop); door faces -z (towards the start)
function dilapidatedHouse(w, c, y) { const s = G.scene, n = new B.TransformNode('oldHouse', s); n.parent = w.root; n.position.set(c.x, y, c.z);
  const wood = pbr('oldWood', { tex: Tex.planks(s), uv: 1, color: '#6a5a4a', rough: 0.95 }), dark = pbr('oldHole', { color: '#050304', rough: 1 }), roof = pbr('oldRoof', { color: '#3a3430', rough: 0.95 });
  const W = 9, D = 8, Hh = 3.2; box('ohFloorA', W, 0.12, D, wood, 0, 0.06, 0, n);
  for (const [x, z, w2, d2] of [[-2.2, 1, 0.9, 2.4], [1.6, -1.4, 1.2, 1.8], [2.8, 2.2, 0.8, 1.6], [-0.4, 2.8, 1, 1.2]]) box('ohHole', w2, 0.02, d2, dark, x, 0.13, z, n); // missing boards (shallow, nobody falls)
  box('ohBack', W, Hh, 0.2, wood, 0, Hh / 2, D / 2, n); for (const sx of [-1, 1]) box('ohSide', 0.2, Hh, D, wood, sx * W / 2, Hh / 2, 0, n);
  for (const sx of [-1, 1]) box('ohFront', (W - 1.6) / 2, Hh, 0.2, wood, sx * (W / 4 + 0.4), Hh / 2, -D / 2, n);
  const r1 = box('ohRoof', W + 0.8, 0.2, D * 0.62, roof, 0, Hh + 0.9, -D * 0.25, n); r1.rotation.x = -0.45; const r2 = box('ohRoof', W + 0.8, 0.2, D * 0.62, roof, 0, Hh + 0.9, D * 0.25, n); r2.rotation.x = 0.45;
  const bulb = B.MeshBuilder.CreateSphere('ohBulb', { diameter: 0.25 }, s); bulb.material = glowMat('ohBulb', '#ffd9a0', 2.2); bulb.parent = n; bulb.position.set(0, Hh - 0.3, 0);
  // colliders: walls with a door gap at -z
  const X = c.x, Z = c.z; w.addBox(X, Z + D / 2, W / 2, 0.15); w.addBox(X - W / 2, Z, 0.15, D / 2); w.addBox(X + W / 2, Z, 0.15, D / 2); w.addBox(X - (W / 4 + 0.4), Z - D / 2, (W - 1.6) / 4, 0.15); w.addBox(X + (W / 4 + 0.4), Z - D / 2, (W - 1.6) / 4, 0.15);
  return { node: n, door: V3(X, y, Z - D / 2 - 1), center: V3(X, y, Z), W, D }; }

// a hotel room for the singing flashback, built far away and used only by the cutscene
function hotelRoom(w) { if (w._hotel) return w._hotel; const s = G.scene, o = V3(-700, 0, 700), n = new B.TransformNode('hotel', s); n.parent = w.root; n.position.copyFrom(o);
  const paper = pbr('hotelWall', { color: '#d8c2a8', rough: 0.85 }), carpet = pbr('hotelCarpet', { color: '#5a2a3a', rough: 1 }), bedM = pbr('hotelBed', { color: '#f4efe8', rough: 0.9 }), wood = pbr('hotelWood', { tex: Tex.planks(s), uv: 1, color: '#5a3a2a', rough: 0.6 });
  box('hFloor', 10, 0.1, 9, carpet, 0, 0, 0, n); box('hCeil', 10, 0.1, 9, paper, 0, 3, 0, n); box('hBack', 10, 3, 0.1, paper, 0, 1.5, 4.5, n); for (const sx of [-1, 1]) box('hSide', 0.1, 3, 9, paper, sx * 5, 1.5, 0, n); box('hFront', 10, 3, 0.1, paper, 0, 1.5, -4.5, n);
  box('hBed', 2.2, 0.55, 2.6, bedM, 1.8, 0.3, 2.6, n); box('hHead', 2.4, 1.2, 0.15, wood, 1.8, 0.6, 3.95, n); box('hTable', 0.6, 0.6, 0.6, wood, 3.4, 0.3, 3.6, n);
  const lamp = B.MeshBuilder.CreateCylinder('hLamp', { height: 0.45, diameterTop: 0.25, diameterBottom: 0.4 }, s); lamp.material = glowMat('hLampM', '#ffd6a0', 1.8); lamp.parent = n; lamp.position.set(3.4, 0.85, 3.6);
  const win = B.MeshBuilder.CreatePlane('hWin', { width: 2.4, height: 1.4 }, s); win.material = glowMat('hWinM', '#3a4a8a', 0.9); win.parent = n; win.position.set(-2.5, 1.7, 4.44); win.rotation.y = Math.PI;
  const pl = new B.PointLight('hotelLight', o.add(V3(1, 2.4, 1.5)), s); pl.intensity = 6; pl.range = 12; pl.diffuse = B.Color3.FromHexString('#ffcf9a'); pl.parent = n; w._hotel = { o, n, light: pl }; setTimeout(scopeAllLights, 50); return w._hotel; }

// ---------------- the two secret levels' props (called from biomes.js) ----------------
export function trailerProps(w, L, P, H, clear, r, root) { const s = G.scene, lite = G.P.lite;
  const metal = pbr('trailerMetal', { color: '#c8c4b8', metal: 0.5, rough: 0.55 }), rust = pbr('trailerRust', { color: '#8a5a3a', rough: 0.9 }), stripe = pbr('trailerStripe', { color: '#3a6a8a', rough: 0.6 }), win = glowMat('trailerWin', '#ffd28a', 1.2);
  const tr = [], st = [], wn = []; const spots = []; for (const poly of P.paths) for (let k = 0; k < poly.length - 1; k++) { const a = poly[k], c = poly[k + 1]; const len = Math.hypot(c[0] - a[0], c[1] - a[1]); const nx = -(c[1] - a[1]) / len, nz = (c[0] - a[0]) / len, ry = Math.atan2(c[0] - a[0], c[1] - a[1]);
    for (let t = 6; t < len; t += 13) for (const sd of [-1, 1]) { const x = a[0] + (c[0] - a[0]) * t / len + nx * sd * 8, z = a[1] + (c[1] - a[1]) * t / len + nz * sd * 8; if (clear(x, z) || spots.some(p => Math.hypot(p[0] - x, p[1] - z) < 9)) continue; spots.push([x, z, ry]); } }
  for (const [x, z, ry] of spots) { const y = H(x, z); tr.push(MR(x, y + 1.5, z, 3, 2.6, 10, ry)); st.push(MR(x, y + 1.2, z, 3.04, 0.35, 10.04, ry)); wn.push(MR(x + Math.cos(ry) * 1.53 * (x > 0 ? -1 : 1), y + 1.9, z - Math.sin(ry) * 1.53 * (x > 0 ? -1 : 1), 0.05, 0.7, 1.4, ry)); w.addBox(x, z, 1.5, 5, -ry); }
  thinBox('trailers', metal, tr, root); thinBox('tStripes', stripe, st, root); thinBox('tWins', win, wn, root);
  // chain-link fences, junk cars, a lone street lamp per block, trash cans
  const fenceM = pbr('chainlink', { color: '#9a9a9a', metal: 0.7, rough: 0.5, alpha: 0.55 }); const fc = []; for (let k = 0; k < (lite ? 20 : 34); k++) { const x = (r() - 0.5) * 100, z = r() * 175; if (clear(x, z) || w._dp(x, z) < 5) continue; fc.push(MR(x, H(x, z) + 0.9, z, 6, 1.8, 0.05, r() * 3)); }
  thinBox('fences', fenceM, fc, root); const cars = []; for (let k = 0; k < (lite ? 6 : 12); k++) { const x = (r() - 0.5) * 70, z = r() * 170; if (clear(x, z) || w._dp(x, z) < 4) continue; cars.push(MR(x, H(x, z) + 0.6, z, 1.9, 1.1, 4.2, r() * 6)); w.addBox(x, z, 1, 2.1); }
  thinBox('junkCars', rust, cars, root); const lampM = glowMat('trailerLamp', '#ffb46a', 2.2); const lamps = []; for (const [x, z] of spots.filter((_, k) => k % 3 === 0)) lamps.push(MR(x * 0.6, H(x * 0.6, z) + 4.2, z, 0.35, 0.35, 0.35));
  thinSph('tLamps', lampM, lamps, root); thinBox('tPoles', pbr('poleM', { color: '#3a3a3a', rough: 0.7 }), lamps.map(m => { const p = m.getTranslation(); return MR(p.x, p.y - 2.1, p.z, 0.12, 4.2, 0.12); }), root);
  w.oldHouse = dilapidatedHouse(w, P.hub, H(P.hub.x, P.hub.z)); w.forceNight = true; }

export function fresnoProps(w, L, P, H, clear, r, root) { const s = G.scene, lite = G.P.lite;
  // Christmas Tree Lane: houses on both sides of the lane, every roofline in lights, trees in every yard, palms, street lamps
  const walls = ['#e8dcc8', '#c8d8e0', '#e0c8b8', '#d0d8c0', '#f0e8e0'].map((c, k) => pbr('fHouse' + k, { color: c, rough: 0.8 })); const roofM = pbr('fRoof', { color: '#4a3a3a', rough: 0.85 });
  const winM = glowMat('fWin', '#ffcf8a', 1.4); const bulbs = LIGHTS.map(c => ({ c, m: [] })); const roofs = [], wins = [], trees = [], ornaments = [], stars = []; const per = walls.map(() => []);
  const spots = []; for (const poly of [P.paths[0], P.paths[1], P.paths[2], P.paths[3]]) for (let k = 0; k < poly.length - 1; k++) { const a = poly[k], c = poly[k + 1]; const len = Math.hypot(c[0] - a[0], c[1] - a[1]); const nx = -(c[1] - a[1]) / len, nz = (c[0] - a[0]) / len, ry = Math.atan2(c[0] - a[0], c[1] - a[1]);
    for (let t = 5; t < len; t += 14) for (const sd of [-1, 1]) { const x = a[0] + (c[0] - a[0]) * t / len + nx * sd * 11, z = a[1] + (c[1] - a[1]) * t / len + nz * sd * 11; if (clear(x, z) || spots.some(p => Math.hypot(p[0] - x, p[1] - z) < 11)) continue; spots.push([x, z, ry, sd, nx, nz]); } }
  spots.forEach(([x, z, ry, sd, nx, nz], k) => { const y = H(x, z), hw = 4.2, hh = 3.4, hd = 5; per[k % walls.length].push(MR(x, y + hh / 2, z, hw * 2, hh, hd * 2, ry)); roofs.push(MR(x, y + hh + 0.9, z, hw * 2.2, 1.8, hd * 2.1, ry)); w.addBox(x, z, hw, hd, -ry);
    const fx = x - nx * sd * hw * 1.02, fz = z - nz * sd * hw * 1.02; wins.push(MR(fx, y + 1.7, fz, 1.2, 1, 0.08, ry + Math.PI / 2));
    for (let j = 0; j < 14; j++) { const t = (j / 13 - 0.5) * hd * 2; const bx = fx + Math.sin(ry) * t, bz = fz + Math.cos(ry) * t; bulbs[j % LIGHTS.length].m.push(MR(bx, y + hh + 0.05, bz, 0.16, 0.16, 0.16)); }
    const tx = x - nx * sd * (hw + 3), tz = z - nz * sd * (hw + 3) + 2; trees.push(MR(tx, H(tx, tz) + 1.6, tz, 1.6, 3.2, 1.6)); stars.push(MR(tx, H(tx, tz) + 3.4, tz, 0.4, 0.4, 0.4));
    for (let j = 0; j < 10; j++) { const a = j * 2.4, hy = 0.4 + (j % 5) * 0.55; const rr = 1.5 * (1 - hy / 3.4); bulbs[(j + k) % LIGHTS.length].m.push(MR(tx + Math.cos(a) * rr, H(tx, tz) + hy, tz + Math.sin(a) * rr, 0.18, 0.18, 0.18)); } });
  per.forEach((list, k) => thinBox('fHouses' + k, walls[k], list, root)); thinBox('fRoofs', roofM, roofs, root); thinBox('fWins', winM, wins, root);
  const cone = B.MeshBuilder.CreateCylinder('xmasTree', { height: 1, diameterTop: 0, diameterBottom: 1, tessellation: 9 }, s); cone.material = pbr('xmasM', { color: '#1f5a2a', rough: 0.8 }); cone.parent = root; cone.isPickable = false; { const buf = new Float32Array(Math.max(1, trees.length) * 16); trees.forEach((m, i) => m.copyToArray(buf, i * 16)); cone.thinInstanceSetBuffer('matrix', buf, 16, true); }
  thinSph('xmasStars', glowMat('xmasStar', '#ffe36a', 3), stars, root); for (const b of bulbs) thinSph('bulbs' + b.c, glowMat('bulb' + b.c, b.c, 2.6), b.m, root);
  // Fresno palms along the lane + street lamps + a lane sign
  const trunk = pbr('fPalmT', { color: '#7a5a3a', rough: 0.9 }), frond = pbr('fPalmF', { color: '#2a5a2a', rough: 0.8, backface: false }); const pt = [], pf = [];
  for (let k = 0; k < (lite ? 16 : 30); k++) { const x = (r() - 0.5) * 120, z = r() * 175; if (clear(x, z) || w._dp(x, z) < 6) continue; const y = H(x, z); pt.push(MR(x, y + 6, z, 0.5, 12, 0.5)); for (let j = 0; j < 7; j++) pf.push(B.Matrix.Compose(V3(1, 1, 1), B.Quaternion.RotationYawPitchRoll(j * 0.9, 0.6, 0), V3(x, y + 12, z))); }
  thinBox('fPalmT', trunk, pt, root); const fm = B.MeshBuilder.CreatePlane('fPalmF', { width: 1, height: 5, sideOrientation: B.Mesh.DOUBLESIDE }, s); fm.bakeTransformIntoVertices(B.Matrix.Translation(0, 2.4, 0)); fm.material = frond; fm.parent = root; fm.isPickable = false; { const buf = new Float32Array(Math.max(1, pf.length) * 16); pf.forEach((m, i) => m.copyToArray(buf, i * 16)); fm.thinInstanceSetBuffer('matrix', buf, 16, true); }
  const sign = B.MeshBuilder.CreatePlane('laneSign', { width: 4.6, height: 1.1, sideOrientation: B.Mesh.DOUBLESIDE }, s); const dt = new B.DynamicTexture('laneSignT', { width: 512, height: 128 }, s, true); const c = dt.getContext(); c.fillStyle = '#1f5a2a'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#ffffff'; c.font = 'bold 54px sans-serif'; c.textAlign = 'center'; c.fillText('CHRISTMAS TREE LANE', 256, 84); dt.update();
  const sm = new B.StandardMaterial('laneSignM', s); sm.diffuseTexture = dt; sm.emissiveTexture = dt; sm.disableLighting = true; sign.material = sm; sign.parent = root; sign.position.set(3.2, H(3.2, 8) + 3.2, 8); sign.rotation.y = Math.PI;
  // home: a small house at the end of the lane with the porch light on
  const E = P.exit, ey = H(E.x, E.z); box('homeHouse', 9, 3.6, 8, walls[0], E.x, ey + 1.8, E.z + 6, root); const hr = box('homeRoof', 9.8, 1.9, 8.6, roofM, E.x, ey + 4.5, E.z + 6, root); hr.scaling.y = 1;
  box('homeDoor', 1.2, 2.2, 0.1, pbr('homeDoorM', { color: '#5a2a2a', rough: 0.7 }), E.x, ey + 1.1, E.z + 1.95, root); const porch = B.MeshBuilder.CreateSphere('porchLight', { diameter: 0.3 }, s); porch.material = glowMat('porchM', '#fff0c0', 3); porch.parent = root; porch.position.set(E.x + 1, ey + 2.6, E.z + 1.85);
  w.addBox(E.x, E.z + 6, 4.5, 4); w.homeDoor = V3(E.x, ey, E.z + 1.2); w.forceNight = true; }

// ---------------- the secret levels' flow (called from levels-flow setupGoal) ----------------
export function secretGoal(g, L, w, P, api) { const s = g.s, G0 = w.goal; g.removeInteract('exit'); w.exit.ring.setEnabled(false); w.exit.disc.setEnabled(false); G0.met = false;
  if (L.n === 1001) return trailerFlow(g, L, w, P, api); return fresnoFlow(g, L, w, P, api); }
function trailerFlow(g, L, w, P, api) { const s = g.s, G0 = w.goal, oh = w.oldHouse; let stage = 0; const girl = g.actors.GIRL;
  G0.text = 'Find her. A light is on in the old house at the end of the park.'; G0.progress = () => ''; api.objective(); g.setMarker(oh.center);
  w.updaters.push(dt => { const p = g.player.pos; if (g.cut) return; const din = Math.hypot(p.x - oh.center.x, p.z - oh.center.z);
    if (stage === 0 && din < 3.2) { stage = 1; hotelScene(g, w, oh).then(() => { stage = 2; G0.text = 'Make her feel better: leave the place.'; api.objective(); g.setMarker(oh.door); }); }
    if (stage === 2 && din > 9) { stage = 3; if (girl) girl.setEnabled(false); (async () => { await UI.card('<small>The Trailer Park</small><h2>HE LEAVES HER BE</h2><p>He walks out into the night and lets her have the quiet.</p>', 3000); api.complete(); })(); } });
  // she paces inside once the flashback is over
  let tt = 0; w.updaters.push(dt => { if (stage !== 2 || !girl || g.cut) return; tt += dt; const k = (Math.sin(tt * 0.7) + 1) / 2; const x = oh.center.x - 2.6 + k * 5.2, z = oh.center.z + 1.6; girl.setEnabled(true); girl.setPos(x, oh.center.y + 0.12, z); girl.setYaw(Math.cos(tt * 0.7) > 0 ? Math.PI / 2 : -Math.PI / 2); if (girl.update) girl.update(dt); }); }
async function hotelScene(g, w, oh) { const girl = g.actors.GIRL, h = hotelRoom(w), o = h.o; const back = g.player.pos.clone(), yaw = g.player.yaw;
  const camH = { pos: [o.x - 3.2, o.y + 1.7, o.z - 1.8], look: [o.x + 0.8, o.y + 1.2, o.z + 1.6] }; const camO = { pos: [oh.center.x - 3.5, oh.center.y + 2.4, oh.center.z - 3], look: [oh.center.x, oh.center.y + 1, oh.center.z + 1.2] };
  let sing = null; const ov = document.createElement('div'); ov.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:40;transition:opacity 1.2s;opacity:0;mix-blend-mode:multiply;background:radial-gradient(circle, rgba(255,226,170,.12) 35%, rgba(150,100,40,.6) 100%)'; document.body.appendChild(ov);
  const steps = [
    { cam: camO, dur: 2.8, line: ['', '(The old house. The light is on.)'] },
    { cam: camH, dur: 3.2, line: ['', '(A memory: a hotel room. The two of them, singing together.)'], act: () => { ov.style.opacity = '1'; g.player.teleport(V3(o.x + 0.4, o.y + 0.06, o.z + 1), Math.PI * 0.3); if (girl) { girl.setEnabled(true); girl.setPos(o.x + 1.3, o.y + 0.06, o.z + 1.4); girl.setYaw(-Math.PI * 0.6); }
      sing = setInterval(() => { FX.notes(V3(o.x + 0.8, o.y + 1.8, o.z + 1.2), 3, Math.random() < 0.5 ? '#ff7ad8' : '#ffd27a'); Audio.sfx('note'); }, 600); } },
    { cam: { pos: [o.x + 3.4, o.y + 1.5, o.z - 1.4], look: [o.x + 0.8, o.y + 1.3, o.z + 1.2] }, dur: 3.6, line: ['', '(They sing.)'] },
    { cam: camO, dur: 3.4, line: ['', '(Now. Floorboards missing. She paces back and forth and will not look at him.)'], act: () => { clearInterval(sing); ov.style.opacity = '0'; g.player.teleport(V3(oh.center.x, oh.center.y + 0.12, oh.center.z - 2.4), 0); if (girl) { girl.setPos(oh.center.x - 1, oh.center.y + 0.12, oh.center.z + 1.6); girl.setYaw(Math.PI / 2); } } },
  ];
  try { await new Cutscene(g, steps).run(); } finally { clearInterval(sing); ov.remove(); if (Math.hypot(g.player.pos.x - o.x, g.player.pos.z - o.z) < 20) g.player.teleport(V3(oh.center.x, oh.center.y + 0.12, oh.center.z - 2.4), 0); } }
function fresnoFlow(g, L, w, P, api) { const G0 = w.goal; G0.text = 'Christmas Tree Lane, Fresno. Go home and sleep.'; G0.progress = () => ''; api.objective(); g.setMarker(w.homeDoor);
  g.addInteract('goHome', w.homeDoor, 'Go home and sleep', async () => { g.removeInteract('goHome'); await sleepAndWake(g, api); }, { verb: 'Sleep', r: 2.6 });
  if (w.daytonDoor) g.addInteract('daytonExtra', w.daytonDoor, 'Knock', () => extraScene(g), { verb: 'Knock', r: 2.4 }); }
// the E Dayton Ave scene (owner 2026-12-07 5:26 PM PT): plays /game/extra/mov/EXTRA.mp4 once the owner adds it; until then a picture
async function extraScene(g) { if (document.getElementById('extraScene')) return; const ov = document.createElement('div'); ov.id = 'extraScene';
  ov.style.cssText = 'position:fixed;inset:0;z-index:60;background:#000;display:flex;align-items:center;justify-content:center;cursor:pointer';
  const close = () => { ov.remove(); g.paused = false; try { Audio.setDuck(1); } catch (e) {} if (window.__I) window.__I.uiOpen = false; removeEventListener('keydown', onKey); }; const onKey = e => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') close(); };
  g.paused = true; if (window.__I) window.__I.uiOpen = true; document.body.appendChild(ov); addEventListener('keydown', onKey);
  let hasMovie = false; try { const r = await fetch('/game/extra/mov/EXTRA.mp4', { method: 'HEAD', cache: 'no-store' }); hasMovie = r.ok && !/text\/html/.test(r.headers.get('content-type') || ''); } catch (e) {}
  if (hasMovie) { const v = document.createElement('video'); v.src = '/game/extra/mov/EXTRA.mp4'; v.autoplay = true; v.controls = true; v.playsInline = true; v.style.cssText = 'max-width:100%;max-height:100%'; v.onended = close; ov.appendChild(v); try { Audio.setDuck(0.08); } catch (e) {} }
  else { const img = document.createElement('img'); img.src = '/game/extra/mov/EXTRA.jpg'; img.style.cssText = 'max-width:100%;max-height:100%;object-fit:contain'; ov.appendChild(img); ov.onclick = close; }
  const x = document.createElement('div'); x.textContent = '✕'; x.style.cssText = 'position:absolute;top:16px;right:22px;color:#fff;font:700 28px system-ui;cursor:pointer'; x.onclick = e => { e.stopPropagation(); close(); }; ov.appendChild(x); }
async function sleepAndWake(g, api) { const s = g.s; UI.fade(true); await wait(900); await UI.card('<small>Fresno</small><h2>HOME</h2><p>He goes home and sleeps.</p>', 2600);
  const S = s.lvl; S.whale = 1; s.flags = s.flags || {}; s.flags.trailerDone = 1; if (!s.cards.includes(SPELL)) s.cards.push(SPELL); const slot = s.hotbar.findIndex((c, i) => i > 0 && !c); if (slot >= 0) s.hotbar[slot] = SPELL;
  UI.fade(false); await api.wakeOnWhale(); await UI.card('<small>Hidden item unlocked</small><h2>✨ THE HIDDEN SPELL</h2><p>A magic spell that takes 95% of a target\'s full health. Stronger than any weapon in the game.</p>', 4200);
  g.save(); UI.updateHud(); api.complete(); }
export { levelSpec };
