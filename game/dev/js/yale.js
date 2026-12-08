// ROAD TO HER: 605 E Yale Ave, Fresno (secret Level 1002). Owner 2026-12-07 5:33 PM PT (README owner log row 81):
// "605 E Yale Ave (second house on the left going east from Van Ness): door carved 'Autumn' and 'Logan' in a heart, a redheaded girl with
//  wavy hair and blue eyes at the window; at the door she hugs him, says she loves him, gives a stuffed blue elephant = strongest shield
//  (+1000 damage, magic and all-element resistance, +40 run speed, reflect: attacker takes -4000 life when it hits you, float so you can't
//  drown, lets you fly up where UFOs and Fresno nightcrawlers are; optional, not needed to beat the game)".
// Her only line is "I love you." (owner's words; no other dialogue invented).
// GPU memory rule (README top): one small door texture (256x512) and, when it can be made, one recoloured copy of the Girl's albedo,
// both built only in 1002 and disposed when the level is left.
import { G, pbr, glowMat } from './gfx.js';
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

// copy of the Girl's albedo with brown hair turned copper red (pixels that are dark, warm and not skin/dress); null if it can't be read
async function redheadMaterial(girl) { try {
  const m0 = girl.meshes.map(m => m.material).find(m => m && m.albedoTexture); if (!m0) return null; const tex = m0.albedoTexture;
  const px = await tex.readPixels(); if (!px) return null; const { width: w, height: h } = tex.getSize(); const out = new Uint8Array(w * h * 4);
  for (let i = 0; i < w * h; i++) { const r = px[i * 4], g = px[i * 4 + 1], b = px[i * 4 + 2]; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); const v = mx / 255, sat = mx ? (mx - mn) / mx : 0;
    // hair: dark brown (value < 0.42, warm hue: r >= g >= b, some saturation)
    const hair = v < 0.42 && r >= g && g >= b * 0.9 && sat > 0.25;
    if (hair) { const L = (r + g + b) / 3 / 255; const k = 0.55 + L * 1.6; out[i * 4] = Math.min(255, 175 * k + 30); out[i * 4 + 1] = Math.min(255, 62 * k + 8); out[i * 4 + 2] = Math.min(255, 26 * k); }
    else { out[i * 4] = r; out[i * 4 + 1] = g; out[i * 4 + 2] = b; } out[i * 4 + 3] = 255; }
  const t2 = B.RawTexture.CreateRGBATexture(out, w, h, G.scene, true, tex.invertY, B.Texture.TRILINEAR_SAMPLINGMODE); t2.name = 'yaleRedhead';
  const m = m0.clone('yaleGirlM'); m.albedoTexture = t2; return { m, t2, orig: girl.meshes.map(x => x.material) };
} catch (e) { console.warn('[rth] redhead recolour skipped', e); return null; } }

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
  const doorSpot = at(-F.ext * 0.35, 1.5); const girlWin = V3(bc.x - F.nx * 0.05, by + 0.02, bc.z - F.nz * 0.05); const faceOut = Math.atan2(F.nx, F.nz);
  const Y = { root, F, door, doorSpot, girlWin, faceOut, bayLight, dT, mat: null, stand: 'window', tt: 0 };
  w.yale = Y;
  // her at the window: idle, now and then turning a little as if watching the street
  const girl = g.actors && g.actors.GIRL;
  if (girl) { girl.setEnabled(true); girl.setPos(girlWin.x, girlWin.y, girlWin.z); girl.setYaw(faceOut); bayLight.includedOnlyMeshes = girl.meshes.slice();
    redheadMaterial(girl).then(r => { if (!r || Y.disposed) { if (r) { r.t2.dispose(); r.m.dispose(); } return; } Y.mat = r; girl.meshes.forEach(m => { if (m.material === r.orig[girl.meshes.indexOf(m)] && m.material && m.material.albedoTexture) m.material = r.m; }); }); }
  w.updaters.push(dt => { if (!girl || g.cut || Y.stand !== 'window') return; Y.tt += dt; girl.setPos(girlWin.x, girlWin.y, girlWin.z); const look = faceOut + Math.sin(Y.tt * 0.35) * 0.35; girl.yawTarget = look; if (girl.update) girl.update(dt, 0, { turnRate: 2, pitch: 0, yOff: 0 }); });
  (w.disposers = w.disposers || []).push(() => { Y.disposed = true; try { bayLight.dispose(); dT.dispose(); } catch (e) {} if (girl && Y.mat) { girl.meshes.forEach((m, i) => { m.material = Y.mat.orig[i]; }); Y.mat.t2.dispose(); Y.mat.m.dispose(); } if (girl) girl.setEnabled(false); });
  return Y;
}

// ---------- knock: she comes to the door, hugs him, "I love you.", the blue elephant ----------
export async function yaleScene(g) { const w = g.world, Y = w.yale; if (!Y || g.cut) return; const girl = g.actors.GIRL; const s = g.s; s.flags = s.flags || {};
  const D = Y.doorSpot, F = Y.F, p = g.player; const first = !s.flags.blueElephant;
  const her = V3(D.x - F.nx * 0.9, 0.18, D.z - F.nz * 0.9), him = V3(D.x + F.nx * 0.3, 0, D.z + F.nz * 0.3);
  const side = V3(F.tx, 0, F.tz), camA = { pos: [him.x + F.nx * 3.2 + side.x * 2.2, 1.9, him.z + F.nz * 3.2 + side.z * 2.2], look: [D.x - F.nx * 0.3, 1.25, D.z - F.nz * 0.3] };
  const camB = { pos: [him.x + side.x * 2.4 + F.nx * 0.6, 1.6, him.z + side.z * 2.4 + F.nz * 0.6], look: [(her.x + him.x) / 2, 1.3, (her.z + him.z) / 2] };
  const close = V3(D.x - F.nx * 0.05, 0.1, D.z - F.nz * 0.05); let heartsT = null;
  const steps = [
    { cam: camA, dur: 1.8, line: ['', first ? '(He knocks on the door with the heart carved in it.)' : '(He knocks again.)'], act: () => { p.teleport(him, Math.atan2(-F.nx, -F.nz)); Audio.sfx('bonk'); } },
    { cam: camA, dur: 1.6, line: ['', '(The door opens.)'], act: () => { Y.stand = 'door'; if (girl) { girl.setPos(her.x, her.y, her.z); girl.setYaw(Math.atan2(F.nx, F.nz)); } Y.door.setEnabled(false); } },
    { cam: camB, dur: 2.6, line: ['', '(She hugs him.)'], act: () => { if (girl) girl.setPos(close.x, close.y, close.z); p.teleport(V3(D.x + F.nx * 0.55, 0, D.z + F.nz * 0.55), Math.atan2(-F.nx, -F.nz)); heartsT = setInterval(() => FX.burst(V3(D.x + F.nx * 0.25, 1.9, D.z + F.nz * 0.25), '#ff7ad8', 8, { up: 1.2 }), 380); } },
    { cam: camB, dur: 2.4, line: ['', '"I love you."'] },
  ];
  if (first) steps.push({ cam: camB, dur: 2.6, line: ['', '(She gives him a stuffed blue elephant.)'], act: () => { FX.burst(V3(D.x + F.nx * 0.4, 1.3, D.z + F.nz * 0.4), '#6ab8ff', 30, { up: 2 }); Audio.sfx('heart'); } });
  try { await new Cutscene(g, steps).run(); } finally { clearInterval(heartsT); Y.door.setEnabled(true); Y.stand = 'window'; p.teleport(V3(D.x + F.nx * 1.6, 0, D.z + F.nz * 1.6), Math.atan2(F.nx, F.nz)); }
  if (first) { s.flags.blueElephant = 1; s.gear = s.gear || {}; s.gear.items = Array.from(new Set([...(s.gear.items || []), ELEPHANT])); s.gear.shield = ELEPHANT; g.save();
    await UI.card('<small>Optional shield · strongest in the game</small><h2>🐘 THE BLUE ELEPHANT</h2><p>+1000 damage on every hit · resists magic and every element · +40% run speed · anything that hits you takes 4000 · you float in water and never drown · hold Jump in the air to fly.</p><p><small>Equipped. Take it off any time in Cards &amp; Gear.</small></p>', 6000); UI.updateHud(); }
}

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
