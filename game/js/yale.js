// ROAD TO HER: 605 E Yale Ave, Fresno (secret Level 1002). Owner 2026-12-07 5:33 PM PT (README owner log row 81):
// "605 E Yale Ave (second house on the left going east from Van Ness): door carved 'Autumn' and 'Logan' in a heart, a redheaded girl with
//  wavy hair and blue eyes at the window; at the door she hugs him, says she loves him, gives a stuffed blue elephant = strongest shield
//  (+1000 damage, magic and all-element resistance, +40 run speed, reflect: attacker takes -4000 life when it hits you, float so you can't
//  drown, lets you fly up where UFOs and Fresno nightcrawlers are; optional, not needed to beat the game)".
// Her only line is "I love you." (owner's words; no other dialogue invented).
// Owner 2026-12-07 9:46 PM PT: the girl is about 5, red wavy hair, blue eyes, blue dress, pink butterfly wings: her own character (LittleGirl).
// GPU memory rule (README top): one small door texture (256x512), no other textures; everything built only in 1002 and disposed on leave.
import { G, pbr, glowMat, Tex } from './gfx.js';
import { FX, Enemy } from './entities.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { faceOf } from './fresno.js';
import { Cutscene } from './story.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
export const ELEPHANT = 'blueElephant';
export const hasElephant = s => !!(s && s.gear && s.gear.shield === ELEPHANT);

// the face of building b that looks toward point (px, pz): the house's front door side
function faceToward(b, px, pz) { let best = null, bd = -1e9; for (const f of [1, -1, 2, -2]) { const F = faceOf([b[0], b[1], b[2], b[3], b[4], b[5], b[6], f]); const d = F.nx * (px - b[0]) + F.nz * (pz - b[1]); if (d > bd) { bd = d; best = F; } } return best; }

function doorTexture(s) { // carved heart with "Autumn" and "Logan" inside, on painted wood
  const dt = new B.DynamicTexture('yaleDoorT', { width: 256, height: 512 }, s, true); const c = dt.getContext();
  const gr = c.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, '#6a3f24'); gr.addColorStop(0.5, '#7a4a2a'); gr.addColorStop(1, '#5e3820'); c.fillStyle = gr; c.fillRect(0, 0, 256, 512);
  c.strokeStyle = 'rgba(40,20,10,.35)'; c.lineWidth = 2; for (let x = 12; x < 256; x += 22) { c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + 6, 170, x - 6, 340, x + 3, 512); c.stroke(); }
  c.strokeStyle = 'rgba(30,14,6,.55)'; c.lineWidth = 6; c.strokeRect(26, 30, 204, 190); c.strokeRect(26, 300, 204, 180);
  // the carving: cut-in heart (dark groove with a light lower lip so it reads as carved)
  const heart = (ox, oy) => { c.beginPath(); c.moveTo(128 + ox, 236 + oy); c.bezierCurveTo(40 + ox, 176 + oy, 44 + ox, 92 + oy, 96 + ox, 92 + oy); c.bezierCurveTo(116 + ox, 92 + oy, 126 + ox, 106 + oy, 128 + ox, 118 + oy); c.bezierCurveTo(130 + ox, 106 + oy, 140 + ox, 92 + oy, 160 + ox, 92 + oy); c.bezierCurveTo(212 + ox, 92 + oy, 216 + ox, 176 + oy, 128 + ox, 236 + oy); c.closePath(); };
  c.lineWidth = 7; heart(0, 2); c.strokeStyle = 'rgba(220,170,120,.55)'; c.stroke(); heart(0, 0); c.strokeStyle = '#2a140a'; c.stroke();
  c.textAlign = 'center'; c.font = 'italic bold 30px Georgia, serif';
  for (const [t, y] of [['Autumn', 150], ['Logan', 190]]) { c.fillStyle = 'rgba(220,170,120,.5)'; c.fillText(t, 128, y + 2); c.fillStyle = '#24110a'; c.fillText(t, 128, y); }
  c.font = 'bold 18px Georgia, serif'; c.fillStyle = '#24110a'; c.fillText('+', 128, 168);
  c.fillStyle = '#d8b25a'; c.beginPath(); c.arc(214, 270, 9, 0, 6.28); c.fill(); // knob
  dt.update(); return dt; }

// the little girl at 605 E Yale (owner 2026-12-07 9:46 PM PT): about 5 years old, so small; red wavy hair, blue eyes, a blue dress and
// pink butterfly wings. Her own character (not the Girl rig). Procedural stand-in until a modelled character exists: one node, 8 materials.
export class LittleGirl {
  constructor(parent) { const s = G.scene; const P = this.pivot = new B.TransformNode('yaleKid', s); P.parent = parent; const body = this.body = new B.TransformNode('yaleKidBody', s); body.parent = P; this.t = Math.random() * 6;
    const M = (n, c, o = {}) => { const m = pbr('yaleKid' + n, Object.assign({ color: c, rough: 0.6, unique: true }, o)); return m; };
    const skin = M('Skin', '#f3cdb4', { rough: 0.55 }), dress = M('Dress', '#3d7fe0', { rough: 0.5, sheen: 1 }), hair = M('Hair', '#b5401c', { rough: 0.45, sheen: 1 }), shoe = M('Shoe', '#f0f0f6', { rough: 0.4 });
    const white = M('EyeW', '#ffffff', { rough: 0.2 }), iris = M('EyeB', '#2f7cff', { rough: 0.15 }), pupil = M('EyeP', '#0a0a14', { rough: 0.1 }), lip = M('Lip', '#e0828a', { rough: 0.5 });
    iris.emissiveColor = new B.Color3(0.05, 0.18, 0.5);
    const wing = new B.StandardMaterial('yaleKidWing', s); wing.diffuseColor = B.Color3.FromHexString('#ff7ad8'); wing.emissiveColor = B.Color3.FromHexString('#ff5ac8').scale(0.45); wing.alpha = 0.82; wing.backFaceCulling = false; wing.specularColor = new B.Color3(0.3, 0.3, 0.3);
    const groups = new Map(); const add = (m, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.scaling.set(sx, sy, sz); m.rotation.set(rx, ry, rz); m.parent = body; if (!groups.has(mat)) groups.set(mat, []); groups.get(mat).push(m); return m; };
    const sph = (d, seg = 10) => B.MeshBuilder.CreateSphere('k', { diameter: d, segments: seg }, s), cyl = (h, dt, db, t = 10) => B.MeshBuilder.CreateCylinder('k', { height: h, diameterTop: dt, diameterBottom: db, tessellation: t }, s);
    // legs + shoes
    for (const sx of [-1, 1]) { add(cyl(0.34, 0.07, 0.06), skin, sx * 0.055, 0.2, 0); add(sph(0.1, 8), shoe, sx * 0.055, 0.035, 0.025, 0.9, 0.6, 1.4); }
    // dress: flared skirt + bodice, white collar
    add(cyl(0.36, 0.2, 0.46, 16), dress, 0, 0.47, 0); add(cyl(0.2, 0.19, 0.21, 14), dress, 0, 0.72, 0); add(cyl(0.03, 0.2, 0.2, 14), shoe, 0, 0.83, 0);
    // arms (short sleeves in blue, then skin)
    for (const sx of [-1, 1]) { add(sph(0.11, 8), dress, sx * 0.12, 0.79, 0); add(cyl(0.3, 0.055, 0.05), skin, sx * 0.15, 0.62, 0.01, 1, 1, 1, 0, 0, sx * 0.18); add(sph(0.065, 8), skin, sx * 0.175, 0.47, 0.015); }
    // head (big, child proportions), neck
    add(cyl(0.06, 0.07, 0.08), skin, 0, 0.86, 0); add(sph(0.3, 16), skin, 0, 1.0, 0, 1, 1.02, 0.96);
    // blue eyes: white, iris, pupil, tiny highlight
    for (const sx of [-1, 1]) { add(sph(0.06, 10), white, sx * 0.06, 1.01, 0.125, 1, 1.1, 0.5); add(sph(0.042, 10), iris, sx * 0.06, 1.008, 0.142, 1, 1.1, 0.45); add(sph(0.02, 8), pupil, sx * 0.06, 1.006, 0.152, 1, 1, 0.4); }
    add(sph(0.05, 8), lip, 0, 0.92, 0.135, 1, 0.35, 0.4); add(sph(0.03, 8), skin, 0, 0.97, 0.15, 1, 1, 0.8); // mouth, nose
    // red wavy hair: cap, fringe, and wavy locks down to the shoulders (zig-zag chains of curls)
    add(sph(0.33, 16), hair, 0, 1.04, -0.02, 1.02, 0.98, 1.02); add(sph(0.2, 10), hair, 0, 1.13, 0.07, 1.3, 0.45, 0.7);
    for (let k = 0; k < 9; k++) { const a = -2.4 + k * 0.6; const bx = Math.sin(a) * 0.15, bz = -Math.cos(a) * 0.12 - 0.02; for (let j = 0; j < 4; j++) { const wv = Math.sin(j * 2.2 + k) * 0.018; add(sph(0.085 - j * 0.008, 8), hair, bx * (1 + j * 0.08) + wv, 0.98 - j * 0.065, bz * (1 + j * 0.06) - j * 0.01, 1, 1.1, 1); } }
    // pink butterfly wings on her back (two upper, two lower), they flap slowly
    this.wings = []; for (const sx of [-1, 1]) { const wr = new B.TransformNode('yaleKidWingR', s); wr.parent = body; wr.position.set(sx * 0.03, 0.74, -0.12); this.wings.push({ n: wr, sx });
      const up = B.MeshBuilder.CreateDisc('kw', { radius: 0.2, tessellation: 20, sideOrientation: B.Mesh.DOUBLESIDE }, s); up.material = wing; up.parent = wr; up.position.set(sx * 0.17, 0.1, 0); up.scaling.set(1, 0.75, 1); up.rotation.z = sx * 0.5;
      const lo = B.MeshBuilder.CreateDisc('kw', { radius: 0.13, tessellation: 18, sideOrientation: B.Mesh.DOUBLESIDE }, s); lo.material = wing; lo.parent = wr; lo.position.set(sx * 0.12, -0.1, 0); lo.scaling.set(1, 0.8, 1); lo.rotation.z = -sx * 0.6;
      const spot = B.MeshBuilder.CreateDisc('kws', { radius: 0.05, tessellation: 12, sideOrientation: B.Mesh.DOUBLESIDE }, s); spot.material = glowMat('yaleKidWingSpot', '#fff0fa', 1.4); spot.parent = wr; spot.position.set(sx * 0.2, 0.12, -0.003); }
    // merge each material's parts into one mesh (8 draws for the body + wings)
    this.meshes = []; for (const [mat, list] of groups) { const m = B.Mesh.MergeMeshes(list, true, true); if (!m) continue; m.material = mat; m.parent = body; m.isPickable = false; this.meshes.push(m); }
    this.meshes.push(...body.getChildMeshes().filter(m => m.name.startsWith('kw')));
  }
  // her stuffed blue elephant, held to her chest (small: 3 merged parts)
  holdElephant(on) { if (on && !this.ele) { const s = G.scene, m = pbr('yaleKidEle', { color: '#5a9cff', rough: 0.8, unique: true }); const parts = [];
      const sp = (d, x, y, z, sx = 1, sy = 1, sz = 1) => { const q = B.MeshBuilder.CreateSphere('ke', { diameter: d, segments: 8 }, s); q.position.set(x, y, z); q.scaling.set(sx, sy, sz); parts.push(q); };
      sp(0.16, 0, 0.66, 0.15, 1, 0.9, 0.8); sp(0.12, 0, 0.77, 0.2); sp(0.05, 0, 0.72, 0.27, 0.8, 1.6, 0.8); sp(0.08, -0.07, 0.79, 0.18, 0.5, 1, 1); sp(0.08, 0.07, 0.79, 0.18, 0.5, 1, 1);
      this.ele = B.Mesh.MergeMeshes(parts, true, true); this.ele.material = m; this.ele.parent = this.body; this.ele.isPickable = false; this.meshes.push(this.ele); }
    if (this.ele) this.ele.setEnabled(!!on); this.scared = !!on; }
  setEnabled(v) { this.pivot.setEnabled(v); }
  setPos(x, y, z) { this.pivot.position.set(x, y, z); }
  setYaw(a) { this.pivot.rotation.y = a; }
  update(dt, look) { this.t += dt; for (const w of this.wings) w.n.rotation.y = w.sx * (0.35 + Math.sin(this.t * 2.6) * 0.3); this.body.position.y = Math.abs(Math.sin(this.t * 1.3)) * 0.012; if (this.scared) this.body.rotation.z = Math.sin(this.t * 23) * 0.012; /* trembling */ if (look != null) this.pivot.rotation.y = look; }
  dispose() { this.pivot.dispose(false, true); }
}

// ---------- the house: door, porch light, bay window with her in it ----------
export function buildYale(g, w, data) {
  const sp = data.special || {}; const b = data.buildings[sp.yale605]; if (!b) return null; const s = G.scene; const root = new B.TransformNode('yale605', s); root.parent = w.root;
  const pt = sp.yale605Point || [b[0], b[1] - 20]; const F = faceToward(b, pt[0], pt[1]); const [hx, hz] = b;
  const fx = hx + F.nx * F.dep, fz = hz + F.nz * F.dep; // centre of the front wall
  const at = (t, out) => V3(fx + F.tx * t + F.nx * out, 0, fz + F.tz * t + F.nz * out);
  // door with the carving (offset to one side of the front, window on the other)
  const dT = doorTexture(s); const dm = new B.StandardMaterial('yaleDoorM', s); dm.diffuseTexture = dT; dm.specularColor = new B.Color3(0.08, 0.06, 0.05); dm.emissiveColor = new B.Color3(0.18, 0.14, 0.12);
  const door = B.MeshBuilder.CreatePlane('yaleDoor', { width: 1.15, height: 2.3, sideOrientation: B.Mesh.DOUBLESIDE }, s); door.material = dm; door.parent = root; const dp = at(-F.ext * 0.35, 0.09); door.position.set(dp.x, 1.15, dp.z); door.rotation.y = Math.atan2(-F.nx, -F.nz); door.isPickable = false;
  const frame = B.MeshBuilder.CreateBox('yaleDoorFrame', { width: 1.4, height: 2.5, depth: 0.04 }, s); frame.material = pbr('yaleFrameM', { color: '#e8e0d0', rough: 0.7 }); frame.parent = root; const fp = at(-F.ext * 0.35, 0.02); frame.position.set(fp.x, 1.25, fp.z); frame.rotation.y = door.rotation.y;
  const step = B.MeshBuilder.CreateBox('yaleStep', { width: 2.2, height: 0.18, depth: 1.2 }, s); step.material = pbr('yaleStepM', { color: '#8a8478', rough: 0.9 }); step.parent = root; const sp0 = at(-F.ext * 0.35, 0.6); step.position.set(sp0.x, 0.09, sp0.z); step.rotation.y = door.rotation.y;
  const porch = B.MeshBuilder.CreateSphere('yalePorchLight', { diameter: 0.32 }, s); porch.material = glowMat('yalePorchM', '#fff0c0', 3.4); porch.parent = root; const pp = at(-F.ext * 0.35 + 1.0, 0.2); porch.position.set(pp.x, 2.6, pp.z);
  // bay window: a lit nook that sticks out of the front wall so she can stand in it and look out (the wall itself is a solid instance)
  const bayT = F.ext * 0.35, bw = 1.6, bd = 0.95, bh = 2.1, by = 0.35; const bc = at(bayT, bd / 2);
  const bayRoot = new B.TransformNode('yaleBay', s); bayRoot.parent = root; bayRoot.position.set(bc.x, 0, bc.z); bayRoot.rotation.y = door.rotation.y;
  const wallM = pbr('yaleBayWall', { color: '#e8dcc8', rough: 0.85 }), inM = pbr('yaleBayIn', { color: '#f4dcb0', rough: 0.9 }); inM.emissiveColor = new B.Color3(0.34, 0.24, 0.14);
  const part = (name, wd, ht, dp2, x, y, z, m) => { const p = B.MeshBuilder.CreateBox(name, { width: wd, height: ht, depth: dp2 }, s); p.material = m; p.parent = bayRoot; p.position.set(x, y, z); p.isPickable = false; return p; };
  part('yaleBayBase', bw + 0.2, by, bd + 0.1, 0, by / 2, 0, wallM); part('yaleBayTop', bw + 0.3, 0.25, bd + 0.2, 0, by + bh + 0.12, 0, pbr('yaleBayRoof', { color: '#4a3a3a', rough: 0.9 }));
  part('yaleBaySideL', 0.1, bh, bd, -bw / 2, by + bh / 2, 0, wallM); part('yaleBaySideR', 0.1, bh, bd, bw / 2, by + bh / 2, 0, wallM); part('yaleBayBack', bw, bh, 0.05, 0, by + bh / 2, bd / 2 - 0.02, inM);
  const glass = B.MeshBuilder.CreatePlane('yaleGlass', { width: bw - 0.1, height: bh - 0.1 }, s); const gm = new B.StandardMaterial('yaleGlassM', s); gm.diffuseColor = new B.Color3(0.7, 0.85, 1); gm.alpha = 0.18; gm.specularColor = new B.Color3(0.9, 0.9, 1); gm.backFaceCulling = false; glass.material = gm; glass.parent = bayRoot; glass.position.set(0, by + bh / 2, -bd / 2 + 0.02); glass.isPickable = false;
  for (const x of [-bw / 6, bw / 6]) part('yaleMullion', 0.05, bh, 0.05, x, by + bh / 2, -bd / 2 + 0.03, wallM); part('yaleTransom', bw, 0.05, 0.05, 0, by + bh * 0.62, -bd / 2 + 0.03, wallM);
  const bayLight = new B.PointLight('yaleBayLight', V3(bc.x, by + bh - 0.3, bc.z), s); bayLight.diffuse = new B.Color3(1, 0.82, 0.6); bayLight.intensity = 6; bayLight.range = 4; bayLight.includedOnlyMeshes = []; // lights only her (set below)
  // collision for the bay + step
  (w.colliders = w.colliders || []).push((pos, rr) => { const dx = pos.x - bc.x, dz = pos.z - bc.z; const lx = dx * F.tx + dz * F.tz, lz = dx * F.nx + dz * F.nz; const ex = bw / 2 + rr - Math.abs(lx), ez = bd / 2 + rr - Math.abs(lz); if (ex > 0 && ez > 0 && lz > -bd / 2 - rr) { const push = ez; const nl = lz + Math.sign(lz || 1) * push; pos.x = bc.x + F.tx * lx + F.nx * nl; pos.z = bc.z + F.tz * lx + F.nz * nl; } });
  const doorSpot = at(-F.ext * 0.35, 1.5); const girlWin = V3(bc.x - F.nx * 0.08, by + 0.01, bc.z - F.nz * 0.08); const faceOut = Math.atan2(F.nx, F.nz);
  const Y = { root, F, door, doorSpot, girlWin, faceOut, bayLight, dT, mat: null, stand: 'window', tt: 0 };
  w.yale = Y;
  // ALL the lights on (owner 2026-12-07 9:47 PM PT: the only house in the city with every light on) + a fire with smoke from the chimney
  const [, , hw, hd, ang, h] = b; const yaw = -ang, ca = Math.cos(yaw), sa = Math.sin(yaw); const lp = (lx, lz, y) => V3(hx + lx * ca + lz * sa, y, hz - lx * sa + lz * ca);
  const winM = glowMat('yaleWinM', '#ffd27a', 2.2); const wins = [];
  for (const [ax, ex, ez] of [[0, hw, hd], [Math.PI / 2, hd, hw], [Math.PI, hw, hd], [-Math.PI / 2, hd, hw]]) { const n = Math.max(1, Math.round(ex * 2 / 3.2)); for (let j = 0; j < n; j++) { const t = ((j + 0.5) / n * 2 - 1) * ex * 0.78; const lx = Math.cos(ax) * t + Math.sin(ax) * (ez + 0.04), lz = -Math.sin(ax) * t + Math.cos(ax) * (ez + 0.04);
    const q = lp(lx, lz, Math.min(h * 0.55, 1.6)); if (Math.hypot(q.x - dp.x, q.z - dp.z) < 1.1 || Math.hypot(q.x - bc.x, q.z - bc.z) < 1.3) continue; const wq = B.MeshBuilder.CreatePlane('yaleWin', { width: 1.1, height: 1.05, sideOrientation: B.Mesh.DOUBLESIDE }, s); wq.material = winM; wq.parent = root; wq.position.copyFrom(q); wq.rotation.y = yaw + ax; wq.isPickable = false; wins.push(wq); } }
  // fireplace glow: one front window flickers orange
  const fireM = glowMat('yaleFireM', '#ff7a2a', 2.6); const fireWin = wins.find(q => Math.abs((q.position.x - hx) * F.nx + (q.position.z - hz) * F.nz) > F.dep - 0.2) || wins[0]; if (fireWin) fireWin.material = fireM;
  const roofH = Math.min(hw, hd) * 0.55; const chP = lp(hw * 0.45, hd * 0.2, h + roofH * 0.55); const chim = B.MeshBuilder.CreateBox('yaleChimney', { width: 0.7, height: roofH + 1.2, depth: 0.7 }, s); chim.material = pbr('yaleChimM', { color: '#7a4a3a', rough: 0.95 }); chim.parent = root; chim.position.set(chP.x, h + (roofH + 1.2) / 2 - 0.2, chP.z); chim.isPickable = false;
  const smoke = new B.ParticleSystem('yaleSmoke', G.P.lite ? 40 : 90, s); smoke.particleTexture = Tex.disc(s); smoke.emitter = V3(chP.x, h + roofH + 1.05, chP.z); smoke.minEmitBox = V3(-0.15, 0, -0.15); smoke.maxEmitBox = V3(0.15, 0, 0.15);
  smoke.color1 = new B.Color4(0.55, 0.55, 0.6, 0.35); smoke.color2 = new B.Color4(0.4, 0.4, 0.45, 0.25); smoke.colorDead = new B.Color4(0.3, 0.3, 0.35, 0); smoke.minSize = 0.5; smoke.maxSize = 1.1; smoke.minLifeTime = 3; smoke.maxLifeTime = 5.5; smoke.emitRate = G.P.lite ? 8 : 16;
  smoke.direction1 = V3(-0.15, 1, -0.1); smoke.direction2 = V3(0.25, 1.4, 0.2); smoke.minEmitPower = 0.5; smoke.maxEmitPower = 0.9; smoke.gravity = V3(0.18, 0.05, 0.08); smoke.addSizeGradient(0, 0.5); smoke.addSizeGradient(1, 2.6); smoke.blendMode = B.ParticleSystem.BLENDMODE_STANDARD; smoke.start();
  let ft = 0; w.updaters.push(dt => { if (!Y.lightsOn) return; ft += dt; fireM.emissiveColor.set(1 * (0.8 + 0.25 * Math.sin(ft * 13) * Math.sin(ft * 7.3)), 0.42 * (0.8 + 0.2 * Math.sin(ft * 9.1)), 0.12); });
  Y.setLights = on => { Y.lightsOn = on; for (const q of wins) q.setEnabled(on); porch.setEnabled(on); bayLight.setEnabled(on); inM.emissiveColor.set(on ? 0.34 : 0.02, on ? 0.24 : 0.02, on ? 0.14 : 0.03); if (on) smoke.start(); else smoke.stop(); };
  // her at the window: the little girl (her own character), standing on the window seat looking out at the street
  const kid = new LittleGirl(w.root); Y.kid = kid; kid.setPos(girlWin.x, girlWin.y, girlWin.z); kid.setYaw(faceOut); bayLight.includedOnlyMeshes = kid.meshes.slice();
  w.updaters.push(dt => { if (g.cut) { kid.update(dt); return; } if (Y.stand !== 'window') return; Y.tt += dt; kid.setPos(girlWin.x, girlWin.y, girlWin.z); kid.update(dt, faceOut + Math.sin(Y.tt * 0.35) * 0.35); });
  kid.holdElephant(true); // scared, holding the blue elephant that keeps her safe
  const done = !!(g.s.flags && g.s.flags.blueElephant); Y.setLights(!done); kid.setEnabled(!done); if (done) Y.stand = 'inside';
  (w.disposers = w.disposers || []).push(() => { Y.disposed = true; try { smoke.dispose(); bayLight.dispose(); dT.dispose(); kid.dispose(); } catch (e) {} });
  return Y;
}

// ---------- knock: she comes to the door, hugs him, "I love you.", the blue elephant ----------
export async function yaleScene(g) { const w = g.world, Y = w.yale; if (!Y || g.cut) return; const girl = Y.kid; const s = g.s; s.flags = s.flags || {};
  const D = Y.doorSpot, F = Y.F, p = g.player; const first = !s.flags.blueElephant;
  if (!first) { UI.toast('(No one answers. The house is dark now.)'); Audio.sfx('bonk'); return; }
  const her = V3(D.x - F.nx * 0.9, 0.02, D.z - F.nz * 0.9), him = V3(D.x + F.nx * 0.3, 0, D.z + F.nz * 0.3);
  const side = V3(F.tx, 0, F.tz), camA = { pos: [him.x + F.nx * 3.2 + side.x * 2.2, 1.9, him.z + F.nz * 3.2 + side.z * 2.2], look: [D.x - F.nx * 0.3, 1.25, D.z - F.nz * 0.3] };
  const camB = { pos: [him.x + side.x * 2.2 + F.nx * 0.6, 1.25, him.z + side.z * 2.2 + F.nz * 0.6], look: [(her.x + him.x) / 2, 0.95, (her.z + him.z) / 2] };
  const close = V3(D.x + F.nx * 0.15, 0.02, D.z + F.nz * 0.15); let heartsT = null;
  const steps = [
    { cam: camA, dur: 1.8, line: ['', first ? '(He knocks on the door with the heart carved in it.)' : '(He knocks again.)'], act: () => { p.teleport(him, Math.atan2(-F.nx, -F.nz)); Audio.sfx('bonk'); } },
    { cam: camA, dur: 1.6, line: ['', '(The door opens. She has been watching everything outside, scared, holding her blue elephant.)'], act: () => { Y.stand = 'door'; girl.setEnabled(true); girl.setPos(her.x, her.y, her.z); girl.setYaw(Math.atan2(F.nx, F.nz)); Y.door.setEnabled(false); } },
    { cam: camB, dur: 1.8, line: ['', '"Daddy!"'], act: () => { girl.setPos(close.x, close.y, close.z); p.teleport(V3(D.x + F.nx * 0.5, 0, D.z + F.nz * 0.5), Math.atan2(-F.nx, -F.nz)); heartsT = setInterval(() => FX.burst(V3(D.x + F.nx * 0.3, 1.3, D.z + F.nz * 0.3), '#ff7ad8', 8, { up: 1.2 }), 380); } },
    { cam: camB, dur: 3.2, line: ['', '"I love you. Here\'s my elephant. He keep you safe!"'], act: () => { if (first) { girl.holdElephant(false); FX.burst(V3(D.x + F.nx * 0.4, 1.0, D.z + F.nz * 0.4), '#6ab8ff', 30, { up: 2 }); Audio.sfx('heart'); } } },
    { cam: camA, dur: 2.2, line: ['', '(She goes back inside. The lights go out.)'], act: () => { clearInterval(heartsT); girl.setEnabled(false); Y.stand = 'inside'; Y.door.setEnabled(true); Y.setLights(false); } },
    { cam: camA, dur: 2.0, line: ['', '(More darkness fills the town.)'], act: () => { s.flags.blueElephant = 1; darkness(g); } },
  ];
  try { await new Cutscene(g, steps).run(); } finally { clearInterval(heartsT); Y.door.setEnabled(true); p.teleport(V3(D.x + F.nx * 1.6, 0, D.z + F.nz * 1.6), Math.atan2(F.nx, F.nz)); }
  if (first) { s.flags.blueElephant = 1; s.gear = s.gear || {}; s.gear.items = Array.from(new Set([...(s.gear.items || []), ELEPHANT])); s.gear.shield = ELEPHANT; g.save(); darkness(g);
    await UI.card('<small>Optional shield · strongest in the game</small><h2>🐘 THE BLUE ELEPHANT</h2><p>+1000 damage on every hit · resists magic and every element · +40% run speed · anything that hits you takes 4000 · you float in water and never drown · hold Jump in the air to fly.</p><p><small>Equipped. Take it off any time in Cards &amp; Gear.</small></p>', 6000); UI.updateHud(); }
}

// the town gets darker with each goodbye (owner story 2026-12-07 10:00 PM PT): Yale, then Dayton
export function darkness(g) { const w = g.world; if (!w || !w.yale && !w.fresno) return; const f = (g.s && g.s.flags) || {}; const stage = (f.blueElephant ? 1 : 0) + (f.dadCoffee ? 1 : 0); w.nightLift = Math.max(0.3, 1 - stage * 0.33); w.darkStage = stage; if (w.dayton && w.dayton.sync) w.dayton.sync(); }

// ---------- sky mobs: UFOs and flying Fresno nightcrawlers, only up where the elephant lets him fly ----------
export function skyMobs(g, w) { const mobs = []; let t = 0, lowT = 0;
  w.updaters.push(dt => { if (g.cut) return; t -= dt; const p = g.player; const gy = w.groundAt(p.pos.x, p.pos.z); const high = p.pos.y - gy > 14;
    for (let i = mobs.length - 1; i >= 0; i--) if (!mobs[i].alive) mobs.splice(i, 1);
    if (!high) { lowT += dt; if (lowT > 20 && mobs.length) { for (const e of mobs) { e.alive = false; try { e.root.dispose(); } catch (er) {} } g.enemies = g.enemies.filter(e => !mobs.includes(e)); mobs.length = 0; } return; } lowT = 0;
    if (t > 0 || mobs.length >= 4) return; t = 6 + Math.random() * 5;
    const kind = mobs.filter(e => e.kind === 'ufo').length < 2 ? 'ufo' : 'skycrawler'; const a = Math.random() * 6.28, r = 26 + Math.random() * 14; const x = p.pos.x + Math.cos(a) * r, z = p.pos.z + Math.sin(a) * r;
    const e = new Enemy(kind, V3(x, w.groundAt(x, z), z), { aggro: 45, leash: 120, hpMul: 6, dmgMul: 1.6, alt: p.pos.y - gy + (Math.random() - 0.3) * 6, sky: true }); g.enemies.push(e); mobs.push(e);
    FX.burst(V3(x, p.pos.y, z), kind === 'ufo' ? '#9affd8' : '#ffffff', 20, { up: 1 }); });
  return mobs; }
