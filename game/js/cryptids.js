// ROAD TO HER: cryptids and folklore creatures in the background of the levels (owner 2026-12-07 4:19 PM PT):
// "creatures like cryptids, Loch Ness monster, the Fresno nightcrawler, giant spiders, bigfoot, aliens and UFOs, the kraken,
//  tiny little creepy gnomes, that are in the background or you come across - some you fight, others you don't - the aliens
//  have psychic and telepathic powers, can levitate things, they teach him self-love - and more folklore creatures".
// Fightable ones (spider, gnome, nightcrawler, chupacabra) are Enemy kinds in entities.js. This file is the ones you watch:
// Nessie, the Kraken, Bigfoot, Mothman, the Jackalope, a UFO, creepy gnomes that vanish, nightcrawler walkers, and the
// friendly aliens. Alien lines (README 170, Hark design, owner may change): one telepathic line per realm (ALIEN_LINES, tied to that realm's
// boss), then README 3.2's lesson as the closing line.
import { G, pbr, glowMat } from './gfx.js';
import { FX } from './entities.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { Cutscene } from './story.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const part = (mesh, mat, parent, x = 0, y = 0, z = 0) => { mesh.material = mat; mesh.parent = parent; mesh.position.set(x, y, z); mesh.isPickable = false; return mesh; };
function node(name, w) { const n = new B.TransformNode(name, G.scene); n.parent = w.root; return n; }

export function nessie(w, x, y, z) { const s = G.scene, n = node('nessie', w), m = pbr('nessieM', { color: '#2e5a4a', rough: 0.5, clear: 0.6 });
  const neck = part(B.MeshBuilder.CreateTube('neck', { path: [V3(0, -0.5, 0), V3(0, 2, 0.4), V3(0, 4, 1.4), V3(0, 4.6, 2.6)], radius: 0.45, tessellation: 10, cap: 3 }, s), m, n);
  part(B.MeshBuilder.CreateSphere('head', { diameter: 1.2, segments: 8 }, s), m, n, 0, 4.7, 3); for (const sx of [-1, 1]) part(B.MeshBuilder.CreateSphere('e', { diameter: 0.16 }, s), glowMat('nessieEye', '#ffe36a', 2), n, sx * 0.3, 4.95, 3.4);
  for (let k = 1; k <= 3; k++) part(B.MeshBuilder.CreateSphere('hump', { diameter: 2.2 - k * 0.3, slice: 0.5, segments: 8 }, s), m, n, 0, -0.4, -k * 2.4);
  n.position.set(x, y, z); let t = Math.random() * 10; w.updaters.push(dt => { t += dt; n.position.y = y - 0.5 + Math.sin(t * 0.5) * 0.6; n.position.x = x + Math.sin(t * 0.05) * 14; n.rotation.y = Math.cos(t * 0.05) > 0 ? Math.PI / 2 : -Math.PI / 2; neck.rotation.z = Math.sin(t * 0.8) * 0.05; }); return n; }
export function kraken(w, x, y, z) { const s = G.scene, n = node('kraken', w), m = pbr('krakenM', { color: '#7a2a4a', rough: 0.45, clear: 0.5 }); const arms = [];
  for (let k = 0; k < 6; k++) { const a = new B.TransformNode('arm', s); a.parent = n; a.position.set(Math.cos(k) * 5, 0, Math.sin(k) * 5); const segs = []; let p = a;
    for (let j = 0; j < 6; j++) { const seg = part(B.MeshBuilder.CreateCylinder('ka', { height: 1.6, diameterTop: 0.9 - j * 0.13, diameterBottom: 1.05 - j * 0.13, tessellation: 8 }, s), m, p, 0, j ? 1.5 : 0.8, 0); segs.push(seg); p = seg; } arms.push(segs); }
  part(B.MeshBuilder.CreateSphere('kh', { diameter: 5, segments: 10 }, s), m, n, 0, -0.6, 0); for (const sx of [-1, 1]) part(B.MeshBuilder.CreateSphere('ke', { diameter: 0.7 }, s), glowMat('krakenEye', '#ffd04a', 2.4), n, sx * 1.1, 0.9, 2.1);
  n.position.set(x, y, z); let t = 0; w.updaters.push(dt => { t += dt; arms.forEach((segs, k) => segs.forEach((sg, j) => { sg.rotation.z = Math.sin(t * 1.1 + k + j * 0.6) * 0.25; sg.rotation.x = Math.cos(t * 0.9 + k * 2 + j * 0.5) * 0.2; })); n.position.y = y + Math.sin(t * 0.3) * 0.6; }); return n; }
export function bigfoot(w, a, b) { const s = G.scene, n = node('bigfoot', w), m = pbr('bigfootM', { color: '#4a3424', rough: 1, sheen: 1 });
  part(B.MeshBuilder.CreateCapsule('bfb', { height: 2.4, radius: 0.55 }, s), m, n, 0, 1.6, 0); part(B.MeshBuilder.CreateSphere('bfh', { diameter: 0.75, segments: 8 }, s), m, n, 0, 3.0, 0.1);
  const arms = [-1, 1].map(sx => part(B.MeshBuilder.CreateCapsule('bfa', { height: 1.6, radius: 0.18 }, s), m, n, sx * 0.7, 1.7, 0)); const legs = [-1, 1].map(sx => part(B.MeshBuilder.CreateCapsule('bfl', { height: 1.2, radius: 0.22 }, s), m, n, sx * 0.3, 0.5, 0));
  let t = Math.random(), dir = 1; w.updaters.push(dt => { t += dt * 0.025 * dir; if (t > 1 || t < 0) { dir *= -1; t = Math.max(0, Math.min(1, t)); } const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; n.position.set(x, w.groundAt(x, z), z); n.rotation.y = Math.atan2((b.x - a.x) * dir, (b.z - a.z) * dir);
    const sw = Math.sin(G.time * 4); arms[0].rotation.x = sw * 0.5; arms[1].rotation.x = -sw * 0.5; legs[0].rotation.x = -sw * 0.4; legs[1].rotation.x = sw * 0.4; }); return n; }
export function mothman(w, x, z) { const s = G.scene, n = node('mothman', w), m = pbr('mothM', { color: '#16121a', rough: 0.9 });
  part(B.MeshBuilder.CreateCapsule('mb', { height: 2.6, radius: 0.4 }, s), m, n, 0, 1.4, 0); for (const sx of [-1, 1]) { const wg = part(B.MeshBuilder.CreateDisc('mw', { radius: 1.8, tessellation: 3, sideOrientation: B.Mesh.DOUBLESIDE }, s), m, n, sx * 1.3, 2, -0.2); wg.rotation.z = sx * 0.5; }
  for (const sx of [-1, 1]) part(B.MeshBuilder.CreateSphere('me', { diameter: 0.26 }, s), glowMat('mothEye', '#ff1a2a', 3.2), n, sx * 0.18, 2.5, 0.35);
  n.position.set(x, w.groundAt(x, z), z); return n; }
export function jackalope(w, x, z) { const s = G.scene, n = node('jackalope', w), m = pbr('jackM', { color: '#a88a6a', rough: 0.9 }), horn = pbr('jackHorn', { color: '#e8dcc8', rough: 0.6 });
  part(B.MeshBuilder.CreateSphere('jb', { diameter: 0.5, segments: 8 }, s), m, n, 0, 0.3, 0); part(B.MeshBuilder.CreateSphere('jh', { diameter: 0.3, segments: 8 }, s), m, n, 0, 0.55, 0.22);
  for (const sx of [-1, 1]) { const h = part(B.MeshBuilder.CreateCylinder('jhorn', { height: 0.4, diameterTop: 0.02, diameterBottom: 0.05, tessellation: 4 }, s), horn, n, sx * 0.08, 0.8, 0.2); h.rotation.z = -sx * 0.4; }
  let t = Math.random() * 5, hx = x, hz = z; n.position.set(x, w.groundAt(x, z), z); w.updaters.push(dt => { t += dt; const hop = Math.max(0, Math.sin(t * 5)); if (hop > 0.95 && Math.random() < 0.05) { hx = x + (Math.random() - 0.5) * 8; hz = z + (Math.random() - 0.5) * 8; }
    n.position.x += (hx - n.position.x) * dt; n.position.z += (hz - n.position.z) * dt; n.position.y = w.groundAt(n.position.x, n.position.z) + hop * 0.3; n.rotation.y = Math.atan2(hx - n.position.x, hz - n.position.z); }); return n; }
// tiny creepy gnomes that stand and stare, and are gone when you get close
export function creepyGnomes(g, w, spots) { const s = G.scene, hat = pbr('gnomeHat', { color: '#b81a2a', rough: 0.7 }), skin = pbr('gnomeSkin', { color: '#d8b89a', rough: 0.8 }), beard = pbr('gnomeBeard', { color: '#eeeeee', rough: 0.9 });
  const list = spots.map(([x, z]) => { const n = node('gnome', w); part(B.MeshBuilder.CreateCylinder('gbd', { height: 0.45, diameterTop: 0.2, diameterBottom: 0.32, tessellation: 8 }, s), pbr('gnomeCoat', { color: '#2a4a8a', rough: 0.8 }), n, 0, 0.22, 0);
    part(B.MeshBuilder.CreateSphere('gh', { diameter: 0.24, segments: 6 }, s), skin, n, 0, 0.52, 0); part(B.MeshBuilder.CreateCylinder('ght', { height: 0.38, diameterTop: 0, diameterBottom: 0.26, tessellation: 8 }, s), hat, n, 0, 0.78, 0); part(B.MeshBuilder.CreateSphere('gbe', { diameter: 0.2, segments: 6 }, s), beard, n, 0, 0.44, 0.08);
    for (const sx of [-1, 1]) part(B.MeshBuilder.CreateSphere('gey', { diameter: 0.04 }, s), glowMat('gnomeEye', '#ff2a2a', 2.5), n, sx * 0.05, 0.55, 0.11);
    n.position.set(x, w.groundAt(x, z), z); return n; });
  w.updaters.push(() => { const p = g.player.pos; for (const n of list) { if (!n.isEnabled()) continue; n.rotation.y = Math.atan2(p.x - n.position.x, p.z - n.position.z); if (B.Vector3.Distance(p, n.position) < 5) { FX.burst(n.position.add(V3(0, 0.4, 0)), '#2a1a2a', 8, { up: 1 }); n.setEnabled(false); } } }); return list; }
// the Fresno nightcrawler, ambient walkers: white, all legs, a little head that is mostly pants
export function nightcrawlerWalker(w, a, b, speed = 0.05) { const s = G.scene, n = node('nightcrawler', w), m = glowMat('ncWalk', '#f4f4ff', 0.8);
  part(B.MeshBuilder.CreateSphere('nch', { diameter: 0.5, segments: 8 }, s), m, n, 0, 1.75, 0); const legs = [-1, 1].map(sx => part(B.MeshBuilder.CreateCylinder('ncl', { height: 1.55, diameter: 0.12, tessellation: 6 }, s), m, n, sx * 0.13, 0.78, 0));
  let t = Math.random(), dir = 1; w.updaters.push(dt => { t += dt * speed * dir; if (t > 1 || t < 0) { dir *= -1; t = Math.max(0, Math.min(1, t)); } const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; n.position.set(x, w.groundAt(x, z), z); n.rotation.y = Math.atan2((b.x - a.x) * dir, (b.z - a.z) * dir);
    const sw = Math.sin(G.time * 6); legs[0].rotation.x = sw * 0.45; legs[1].rotation.x = -sw * 0.45; }); return n; }
export function ufo(w, x, y, z, opts = {}) { const s = G.scene, n = node('ufo', w);
  part(B.MeshBuilder.CreateSphere('ud', { diameter: 7, segments: 16 }, s), pbr('ufoM', { color: '#b8c0d0', metal: 0.9, rough: 0.2 }), n).scaling.y = 0.22; part(B.MeshBuilder.CreateSphere('udome', { diameter: 2.6, slice: 0.5, segments: 12 }, s), glowMat('ufoDome', '#7affc8', 1.2, 0.7), n, 0, 0.5, 0);
  const lights = []; for (let k = 0; k < 8; k++) lights.push(part(B.MeshBuilder.CreateSphere('ul', { diameter: 0.35 }, s), glowMat('ufoL' + (k % 2), k % 2 ? '#ff6ad8' : '#6affd8', 2.6), n, Math.cos(k / 8 * 6.28) * 3.2, 0, Math.sin(k / 8 * 6.28) * 3.2));
  let beam = null; if (opts.beam) { beam = part(B.MeshBuilder.CreateCylinder('ubeam', { height: y, diameterTop: 1.6, diameterBottom: 5, tessellation: 20, cap: B.Mesh.NO_CAP }, s), glowMat('ufoBeam', '#9affd8', 0.9, 0.18), n, 0, -y / 2, 0); beam.material.backFaceCulling = false; }
  n.position.set(x, y, z); let t = Math.random() * 6; w.updaters.push(dt => { t += dt; n.rotation.y += dt * 0.6; n.position.y = y + Math.sin(t * 0.8) * 0.5; if (!opts.still) { n.position.x = x + Math.sin(t * 0.12) * 20; n.position.z = z + Math.cos(t * 0.09) * 12; } }); return n; }
export const ALIEN_LINES = [
  'We have watched your world a long time. Fear is loud. It is never as big as it sounds.',               // 1 Whispering Woods (Fear)
  'Every kingdom we visited fell the same way. Someone was too proud to say sorry first.',                // 2 Lost Kingdom (Pride)
  'Light from your sun takes eight minutes to reach you. Some things are worth the wait.',               // 3 Skybound Isles (Impatience)
  'So many voices in your city. Only one of them has to like the song: yours.',                          // 4 Shadow City (The Crowd)
  'Anger is a storm under water. Swim down past it. It is calm at the bottom.',                          // 5 Sunken World (Anger)
  'You keep a list of every wrong note you played. She does not. Put the list down.',                    // 6 Forgotten Realm (Shame)
  'Out here between the stars it is very quiet. Quiet is not empty. Listen.',                            // 7 Cosmic Frontier (The Void)
  'What was recorded is only one take. You are allowed to sing it again.',                               // 8 Shadow Dimension (The Record)
  'The last thing you fight will have your face. Be gentle with it.',                                    // 9 Dragon's Realm (The Mirror)
];
// a friendly grey alien with a levitation field: telepathy + floating stones (a cutscene when you come near)
export function alienEncounter(g, w, L, pos) { const s = G.scene, n = node('alien', w), m = pbr('alienM', { color: '#9aa8a0', rough: 0.5, clear: 0.6 });
  part(B.MeshBuilder.CreateCapsule('ab', { height: 1.2, radius: 0.22 }, s), m, n, 0, 0.6, 0); const head = part(B.MeshBuilder.CreateSphere('ah', { diameter: 0.7, segments: 12 }, s), m, n, 0, 1.45, 0); head.scaling.set(1, 1.25, 0.95);
  for (const sx of [-1, 1]) { const e = part(B.MeshBuilder.CreateSphere('ae', { diameter: 0.26, segments: 8 }, s), glowMat('alienEye', '#0a0a12', 0.2), n, sx * 0.15, 1.45, 0.27); e.scaling.set(0.8, 1.3, 0.4); e.rotation.z = sx * 0.4; }
  const halo = part(B.MeshBuilder.CreateTorus('ahalo', { diameter: 1.4, thickness: 0.04, tessellation: 32 }, s), glowMat('alienHalo', '#9affd8', 1.8, 0.6), n, 0, 1.45, 0); halo.rotation.x = Math.PI / 2;
  const stones = []; for (let k = 0; k < 7; k++) { const st = part(B.MeshBuilder.CreateIcoSphere('ast', { radius: 0.2 + Math.random() * 0.25, subdivisions: 1 }, s), pbr('alienStone', { color: '#7a7088', rough: 0.9, emissive: '#9affd8', ei: 0.12 }), n); stones.push(st); }
  n.position.set(pos.x, w.groundAt(pos.x, pos.z), pos.z); const sky = ufo(w, pos.x + 3, n.position.y + 14, pos.z + 4, { beam: true, still: true });
  let t = 0, lift = 0.4; w.updaters.push(dt => { t += dt; n.position.y = w.groundAt(pos.x, pos.z) + 0.25 + Math.sin(t * 1.5) * 0.12; const p = g.player.pos; n.rotation.y = Math.atan2(p.x - n.position.x, p.z - n.position.z);
    stones.forEach((st, k) => { const a = t * 0.7 + k / 7 * 6.28; st.position.set(Math.cos(a) * 1.4, lift + 0.6 + Math.sin(t * 1.3 + k) * 0.3, Math.sin(a) * 1.4); st.rotation.y += dt; }); halo.scaling.setAll(1 + Math.sin(t * 3) * 0.08); });
  const id = 'alien' + L.n; const S = g.s.lvl.items = g.s.lvl.items || {};
  g.addInteract(id, n.position, 'Approach the visitor', async () => { if (g.cut) return; const y = n.position.y; lift = 2.2; Audio.sfx('portal');
    const cam = { pos: [pos.x - 3, y + 2.2, pos.z - 3.5], look: [pos.x, y + 1.4, pos.z] };
    const steps = [{ cam, dur: 3, line: ['', '(The visitor does not move its mouth. The words arrive inside his head. Stones lift off the ground and circle him.)'] },
      { cam, line: ['VISITOR', `"${ALIEN_LINES[Math.max(0, Math.min(8, Math.floor(((L.n || 1) - 1) / 41)))]}"`] },
      { cam, line: ['VISITOR', '"You must become kind and patient with others, and most importantly, yourself."'] }, { cam, dur: 2.6, line: ['', '(The stones settle. For a moment he feels lighter.)'], act: () => { lift = 0.4; } }];
    await new Cutscene(g, steps).run(); if (!S[id]) { S[id] = 1; g.s.potions = (g.s.potions || 0) + 1; UI.toast('The visitor left you a potion.', 2400); } });
  return n; }

// pick the background creatures for a level by its biome (deterministic per level)
export function placeCryptids(g, L, w, P) {
  const b = L.biome || 'realm', kit = L.R.kit, r = mulberry(L.seed + 77), side = P.side; const outdoors = !['pyramidIn', 'landmark', 'underground', 'sewer'].includes(b);
  const far = (z, d = 28) => ({ x: side * d, z });
  try {
    if (b === 'trailer' || b === 'fresno') { for (let k = 0; k < (b === 'trailer' ? 12 : 10); k++) { const z = 10 + r() * 160, sd = r() < 0.5 ? -1 : 1; nightcrawlerWalker(w, { x: sd * (5 + r() * 6), z }, { x: sd * (12 + r() * 14), z: z + 10 + r() * 20 }, 0.04 + r() * 0.04); } if (b === 'trailer') ufo(w, side * 40, 40, 120); return; }
    if ((b === 'lake' || b === 'water') && w.waterY != null) nessie(w, -side * (b === 'water' ? 40 : 30), w.waterY, 60 + r() * 60);
    if (b === 'water' || (kit === 'sea' && b === 'realm')) kraken(w, side * 60, (w.waterY ?? 0) - 1, 140);
    if (b === 'forest' || b === 'jungle' || (kit === 'forest' && b === 'realm' && L.n % 3 === 0)) bigfoot(w, far(40, 32), far(120, 36));
    if (b === 'spirit' || b === 'underground' || (L.n % 7 === 0 && outdoors)) mothman(w, -side * 34, 90 + r() * 50);
    if (b === 'desert' || b === 'pyramid' || b === 'lake') for (let k = 0; k < 3; k++) jackalope(w, side * (10 + r() * 6), 20 + k * 40 + r() * 10);
    if (b === 'forest' || b === 'spirit' || b === 'jungle' || (kit === 'forest' && b === 'realm')) creepyGnomes(g, w, Array.from({ length: 6 }, () => [(r() - 0.5) * 2 * (9 + r() * 6), 10 + r() * 150]));
    if (b === 'sewer' || b === 'desert' || L.n % 5 === 0) for (let k = 0; k < (b === 'sewer' ? 4 : 2); k++) { const z = 20 + r() * 140; nightcrawlerWalker(w, { x: -side * 16, z }, { x: -side * 26, z: z + 20 }); }
    if (outdoors && (b === 'nebula' || b === 'desert' || L.n % 4 === 0)) ufo(w, side * 30, 34, 100, { beam: b === 'desert' });
    if (outdoors && (L.i === 12 || L.i === 33 || b === 'nebula' && L.i % 2 === 0)) alienEncounter(g, w, L, V3(P.rest.x - 7, 0, P.rest.z + 9));
  } catch (e) { console.error('[rth] cryptids', e); }
}
function mulberry(a) { return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
