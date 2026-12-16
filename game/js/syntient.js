// ROAD TO HER · The SYNTIENT room (code SYNTIENT; README 5.5 "a cozy studio with SYNTIENT RECORDS / SYNOVA MEDIA touches and notes
// from the creator"). Built 2026-12-16 by Hark (owner log 158 part 5). Entered from the code box in play: a small studio built high
// above the current world (like the Trailer Park's hotel room), inside the level bounds (actors are clamped to them) but far overhead, so no new level and nothing loads; Leave puts him back where he was.
// "Notes from the creator" are the owner's own words from the end credits (credits.js), framed on the wall. No new text is invented.
// GPU: one point light scoped to the room while inside, a few small materials, two 512 px sign textures freed on leave.
import { G, Tex, pbr, glowMat, scopeAllLights } from './gfx.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';

const B = window.BABYLON; const V3 = (x, y, z) => new B.Vector3(x, y, z);
const O = V3(0, 320, 80), HW = 6, HD = 5, HT = 3.6;   // room origin (floor centre) and half sizes

// the creator's notes: owner text from the end credits (dedications), kept word for word
export const NOTES = [
  ['LIL SYNN', 'To my late father, Stephen, whose love of music shaped mine. He would have gotten a kick out of this game.'],
  ['LIL SYNN', 'To my late grandmother, Evelyn "Dodie," who encouraged me in technology and taught me to carry myself with respect and elegance. I miss you both.'],
  ['LIL SYNN', 'To everyone who has stuck by me.'],
];

function sign(name, text, w, h, col, s) { const p = B.MeshBuilder.CreatePlane(name, { width: w, height: h }, s); const dt = new B.DynamicTexture(name + 'T', { width: 512, height: Math.round(512 * h / w) }, s, true);
  const c = dt.getContext(); c.fillStyle = '#120a1c'; c.fillRect(0, 0, dt.getSize().width, dt.getSize().height); c.fillStyle = col; c.font = `bold ${Math.round(dt.getSize().height * 0.42)}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.shadowColor = col; c.shadowBlur = 18; c.fillText(text, dt.getSize().width / 2, dt.getSize().height / 2); dt.update();
  const m = new B.StandardMaterial(name + 'M', s); m.emissiveTexture = dt; m.diffuseColor = B.Color3.Black(); m.specularColor = B.Color3.Black(); m.disableLighting = true; p.material = m; return p; }

export async function openSyntientRoom(g) {
  if (!g.world || !g.player || g.cut || g.boss || g._syntient) return false;
  const s = G.scene, w = g.world, root = new B.TransformNode('syntientRoom', s); root.parent = w.root; root.position.copyFrom(O);
  const wall = pbr('stWall', { color: '#2a1e36', rough: 0.9 }), floor = pbr('stFloor', { tex: Tex.planks(s), uv: 2, color: '#6a4a3a', rough: 0.7 }), rug = pbr('stRug', { color: '#6a2a5a', rough: 1 });
  const dark = pbr('stDark', { color: '#121018', rough: 0.5, metal: 0.3 }), gold = pbr('stGold', { color: '#ffd27a', metal: 0.9, rough: 0.25 }), couchM = pbr('stCouch', { color: '#4a2a6a', rough: 0.95, sheen: 0.5 }), wood = pbr('stWood', { color: '#4a3020', rough: 0.7 });
  const meshes = []; const box = (n, bw, bh, bd, m, x, y, z, ry = 0) => { const b = B.MeshBuilder.CreateBox(n, { width: bw, height: bh, depth: bd }, s); b.material = m; b.parent = root; b.position.set(x, y, z); b.rotation.y = ry; b.receiveShadows = true; meshes.push(b); return b; };
  box('stFloor', HW * 2, 0.1, HD * 2, floor, 0, -0.05, 0); box('stCeil', HW * 2, 0.1, HD * 2, wall, 0, HT, 0);
  box('stBack', HW * 2, HT, 0.12, wall, 0, HT / 2, HD); box('stFront', HW * 2, HT, 0.12, wall, 0, HT / 2, -HD); for (const sx of [-1, 1]) box('stSide', 0.12, HT, HD * 2, wall, sx * HW, HT / 2, 0);
  box('stRug', 5, 0.02, 3.4, rug, 0, 0.01, 0);
  // the desk: mixing board, two monitors, speakers
  box('stDesk', 3.6, 0.08, 1.1, wood, 0, 0.82, 3.9); for (const sx of [-1, 1]) box('stDeskLeg', 0.08, 0.8, 1.0, wood, sx * 1.7, 0.4, 3.9);
  box('stBoard', 1.6, 0.1, 0.6, dark, 0, 0.91, 3.75); const faders = glowMat('stFader', '#ff4fd8', 1.4); for (let k = 0; k < 8; k++) box('stFaderK', 0.05, 0.03, 0.18, faders, -0.7 + k * 0.2, 0.98, 3.7);
  const scr = glowMat('stScreen', '#6a8aff', 1.1); for (const sx of [-0.9, 0.9]) { box('stMon', 1.0, 0.6, 0.06, dark, sx, 1.3, 4.2); const p = B.MeshBuilder.CreatePlane('stScreenP', { width: 0.9, height: 0.5 }, s); p.material = scr; p.parent = root; p.position.set(sx, 1.3, 4.165); p.rotation.y = Math.PI; meshes.push(p); }
  for (const sx of [-1, 1]) { box('stSpeaker', 0.45, 0.7, 0.4, dark, sx * 2.3, 1.2, 4.2); const cone = B.MeshBuilder.CreateCylinder('stCone', { height: 0.04, diameter: 0.3, tessellation: 12 }, s); cone.material = gold; cone.parent = root; cone.position.set(sx * 2.3, 1.1, 3.99); cone.rotation.x = Math.PI / 2; meshes.push(cone); }
  // couch, gold records, signs
  box('stCouch', 3, 0.45, 0.9, couchM, 0, 0.32, -3.9); box('stCouchBack', 3, 0.7, 0.25, couchM, 0, 0.8, -4.35); for (const sx of [-1, 1]) box('stCouchArm', 0.25, 0.6, 0.9, couchM, sx * 1.5, 0.5, -3.9);
  for (const [x, z, ry] of [[-HW + 0.07, -1.5, Math.PI / 2], [-HW + 0.07, 1.5, Math.PI / 2]]) { const frame = box('stFrame', 1.0, 1.0, 0.05, dark, x, 2.0, z, ry); const disc = B.MeshBuilder.CreateCylinder('stRecord', { height: 0.02, diameter: 0.7, tessellation: 24 }, s); disc.material = gold; disc.parent = root; disc.position.set(x + 0.05, 2.0, z); disc.rotation.z = Math.PI / 2; meshes.push(disc); }
  const s1 = sign('stSignSR', 'SYNTIENT RECORDS', 4.2, 0.7, '#ff7ae0', s); s1.parent = root; s1.position.set(0, 2.85, HD - 0.08); s1.rotation.y = Math.PI; meshes.push(s1);
  const s2 = sign('stSignSM', 'SYNOVA MEDIA', 3.2, 0.6, '#8ad8ff', s); s2.parent = root; s2.position.set(HW - 0.08, 2.6, 0); s2.rotation.y = Math.PI / 2; meshes.push(s2);
  // the creator's notes: three framed notes on the right wall
  const noteM = pbr('stNote', { color: '#f4ecd8', rough: 0.9, emissive: '#f4ecd8', ei: 0.15 }); const notePos = [];
  NOTES.forEach((_, k) => { const z = -2.4 + k * 1.6; box('stNoteFrame', 0.05, 0.9, 0.7, wood, HW - 0.08, 1.5, z); box('stNotePaper', 0.02, 0.76, 0.56, noteM, HW - 0.11, 1.5, z); notePos.push(O.add(V3(HW - 0.6, 0, z))); });
  const door = box('stDoor', 1.1, 2.2, 0.06, wood, 0, 1.1, -HD + 0.07); const doorGlow = glowMat('stDoorGlow', '#ffd27a', 1.2); const knob = B.MeshBuilder.CreateSphere('stKnob', { diameter: 0.08, segments: 6 }, s); knob.material = doorGlow; knob.parent = root; knob.position.set(0.4, 1.05, -HD + 0.12); meshes.push(knob);
  meshes.forEach(m => w.cam(m));
  // walkable floor + walls (2D collision boxes), removed on leave
  const over = (x, z) => (Math.abs(x - O.x) < HW && Math.abs(z - O.z) < HD) ? O.y : null; w.groundOverrides.push(over);
  const walls = [w.addBox(O.x, O.z + HD, HW, 0.2), w.addBox(O.x, O.z - HD, HW, 0.2), w.addBox(O.x - HW, O.z, 0.2, HD), w.addBox(O.x + HW, O.z, 0.2, HD), w.addBox(O.x, O.z + 3.9, 1.9, 0.6), w.addBox(O.x, O.z - 3.95, 1.6, 0.55)];
  const light = new B.PointLight('syntientLight', O.add(V3(0, HT - 0.4, 0)), s); light.intensity = 7; light.range = 14; light.diffuse = B.Color3.FromHexString('#ffd2b0'); light.parent = null; setTimeout(scopeAllLights, 50);
  const back = g.player.pos.clone(), yaw = g.player.a ? g.player.a.yaw : 0; const prevNight = w.forceNight;
  g.player.teleport(O.add(V3(0, 0.05, -2.6)), 0);
  const ids = []; NOTES.forEach(([who, text], k) => { const id = 'stNote' + k; ids.push(id); g.addInteract(id, notePos[k], 'Read the note', () => UI.say(who, text), { verb: 'Read', r: 1.6 }); });
  const leave = () => { for (const id of ids) g.removeInteract(id); g.removeInteract('stLeave'); for (const b of walls) { const i = w.boxes.indexOf(b); if (i >= 0) w.boxes.splice(i, 1); } const i = w.groundOverrides.indexOf(over); if (i >= 0) w.groundOverrides.splice(i, 1);
    const cm = new Set(meshes); w.camMeshes = w.camMeshes.filter(m => !cm.has(m)); light.dispose(); root.dispose(false, true); w.forceNight = prevNight; g._syntient = null; g.player.teleport(back, yaw); setTimeout(scopeAllLights, 50); UI.toast('Back from the SYNTIENT room.'); };
  g.addInteract('stLeave', O.add(V3(0, 0, -HD + 0.8)), 'Leave the studio', leave, { verb: 'Leave', r: 1.5 });
  g._syntient = { leave, root, O }; try { Audio.sfx('portal'); } catch (e) {}
  UI.toast('🎚️ The SYNTIENT room. Read the notes on the wall; the door takes you back.');
  return true;
}
