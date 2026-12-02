// LIL SYNN: Broken Hearts — the home in the meadow (training, Level 0).
// A big wooden house with red carpets, built only from code: basement (pool hall, wine cellar, secret tunnel to the garden),
// ground floor (living room, kitchen, music studio), upstairs (two bedrooms, balcony), attic and a rooftop stargazing deck.
// Hidden doors open on varied triggers (book, fireplace, lever, studio keys, rug heart, painting, wine bottle);
// behind them: secret rooms with chests and memories of the couple.
// The house sits on a stone foundation: the basement is at garden level (y 0), the ground floor at y 2.4.
// Floors above the player hide (dollhouse cut-away), so the camera can always see the room you're in and upper floors cast no shadow.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addRelief, woodMaps, stoneMaps, carpetMaps } from './textures.js?v=20261202s';

export const HF = { F: 2.4, U: 5.4, A: 8.4, D: 11.0, X: 11, Z0: 0, Z1: 34 };

function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const rnd = (() => { let s = 1234567; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
// vertical wood planks with grain lines
function plankTex(base, dark) { return canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h); const pw = 32;
  for (let x = 0; x < w; x += pw) { g.fillStyle = `rgba(0,0,0,${0.05 + rnd() * 0.12})`; g.fillRect(x, 0, pw, h);
    for (let k = 0; k < 7; k++) { g.strokeStyle = `rgba(${dark},${0.12 + rnd() * 0.2})`; g.lineWidth = 1; g.beginPath(); const x0 = x + 3 + rnd() * (pw - 6); g.moveTo(x0, 0);
      for (let y = 0; y <= h; y += 16) g.lineTo(x0 + Math.sin(y * 0.05 + k) * 2.5, y); g.stroke(); }
    g.fillStyle = 'rgba(20,8,0,.55)'; g.fillRect(x, 0, 2, h); }
}); }
function carpetTex() { return canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#8e0f1e'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? '255,60,80' : '40,0,8'},${rnd() * 0.18})`; g.fillRect(rnd() * w, rnd() * h, 1, 1); }
  g.strokeStyle = '#d8a83a'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); g.strokeStyle = 'rgba(216,168,58,.5)'; g.lineWidth = 1.5; g.strokeRect(14, 14, w - 28, h - 28);
}); }
function stoneTex() { return canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#7a746a'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = (y / 32) % 2 ? -24 : 0; x < w; x += 48) { const v = 100 + rnd() * 50; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.fillRect(x + 2, y + 2, 44, 28); }
}); }
function waterTex() { return canvasTex(128, 128, (g, w, h) => {
  g.fillStyle = '#1aa8d8'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(255,255,255,${0.15 + rnd() * 0.3})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); const x = rnd() * w, y = rnd() * h; g.arc(x, y, 6 + rnd() * 14, rnd() * 3, rnd() * 3 + 2); g.stroke(); }
}); }

export function buildHouse(api) {
  const { L } = api; const { F, U, A, D, X } = HF;
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 12), SPH = new THREE.SphereGeometry(1, 14, 10);
  const std = (o) => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.75, metalness: 0 }, o));
  const MAT = {
    wall: std({ map: plankTex('#a8703e', '40,18,4') }), wallIn: std({ map: plankTex('#c89060', '60,28,8'), roughness: 0.8 }),
    floor: std({ map: plankTex('#8a5228', '30,10,0'), roughness: 0.55 }), carpet: std({ map: carpetTex(), roughness: 0.97 }),
    stone: std({ map: stoneTex(), roughness: 0.95 }), trim: std({ color: 0xf4ead8, roughness: 0.5 }), dark: std({ color: 0x3a2214, roughness: 0.6 }),
    roof: std({ color: 0x6a2a1e, roughness: 0.9 }), glass: std({ color: 0xbfe6ff, emissive: 0x6a9ac8, emissiveIntensity: 0.45, transparent: true, opacity: 0.5, roughness: 0.05 }),
    gold: std({ color: 0xffd23a, metalness: 0.9, roughness: 0.3 }), black: std({ color: 0x141018, roughness: 0.4, metalness: 0.3 }),
    pink: std({ color: 0xff2fa8, emissive: 0xff2fa8, emissiveIntensity: 2.2 }), cyan: std({ color: 0x29e0ff, emissive: 0x29e0ff, emissiveIntensity: 2.2 }),
    purple: std({ color: 0x9a4dff, emissive: 0x9a4dff, emissiveIntensity: 1.8 }), white: std({ color: 0xffffff, roughness: 0.6 }),
    sofa: std({ color: 0x9a1a2a, roughness: 0.95 }), yellow: std({ color: 0xffe36a, roughness: 0.9 }), leaf: std({ color: 0x4f9a40, roughness: 0.9 }),
    water: std({ map: waterTex(), color: 0x7ad8ff, emissive: 0x0a5a8a, emissiveIntensity: 0.5, transparent: true, opacity: 0.82, roughness: 0.05, metalness: 0.2 }),
    tile: std({ color: 0xdff4ff, roughness: 0.3 }), fire: std({ color: 0xff8a2a, emissive: 0xff6a1a, emissiveIntensity: 2.4 }), book: std({ color: 0xd8203a, emissive: 0x400010, emissiveIntensity: 0.6 }),
  };
  addRelief(MAT.wall, woodMaps(), 0.7); addRelief(MAT.wallIn, woodMaps(), 0.5); addRelief(MAT.floor, woodMaps(), 0.6); addRelief(MAT.stone, stoneMaps(), 1.0); addRelief(MAT.carpet, carpetMaps(), 0.6); // G: canvas PBR relief, MEDIUM+
  const groups = { B: new THREE.Group(), G: new THREE.Group(), U: new THREE.Group(), A: new THREE.Group(), R: new THREE.Group() };
  for (const g of Object.values(groups)) L.root.add(g);
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  // a box from corners; solid boxes also become colliders. Static ones get merged per floor at the end.
  const bx = (grp, x0, x1, y0, y1, z0, z1, mat, solid = true, dyn = false) => {
    const m = new THREE.Mesh(BOX, mat); m.scale.set(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    m.castShadow = m.receiveShadow = true; m.userData.dyn = dyn; groups[grp].add(m);
    let c = null; if (solid) { c = { min: V(Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), max: V(Math.max(x0, x1), Math.max(y0, y1), Math.max(z0, z1)), mesh: m }; L.colliders.push(c); }
    return { m, c };
  };
  const shape = (grp, geo, mat, x, y, z, sx, sy, sz, dyn = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy ?? sx, sz ?? sx); m.castShadow = true; m.userData.dyn = dyn; groups[grp].add(m); return m; };
  const T = 0.3;
  // wall along x at z (gaps: [x0, x1, top]) and wall along z at x
  const wallX = (grp, z, x0, x1, y, h, gaps = [], mat = MAT.wall) => { let a = x0; for (const [g0, g1, top] of [...gaps].sort((p, q) => p[0] - q[0])) { if (g0 > a) bx(grp, a, g0, y, y + h, z - T / 2, z + T / 2, mat); if (top !== undefined && top < h) bx(grp, g0, g1, y + top, y + h, z - T / 2, z + T / 2, mat); a = g1; } if (a < x1) bx(grp, a, x1, y, y + h, z - T / 2, z + T / 2, mat); };
  const wallZ = (grp, x, z0, z1, y, h, gaps = [], mat = MAT.wall) => { let a = z0; for (const [g0, g1, top] of [...gaps].sort((p, q) => p[0] - q[0])) { if (g0 > a) bx(grp, x - T / 2, x + T / 2, y, y + h, a, g0, mat); if (top !== undefined && top < h) bx(grp, x - T / 2, x + T / 2, y + top, y + h, g0, g1, mat); a = g1; } if (a < z1) bx(grp, x - T / 2, x + T / 2, y, y + h, a, z1, mat); };
  const slab = (grp, x0, x1, z0, z1, y, mat = MAT.floor) => bx(grp, x0, x1, y - 0.25, y, z0, z1, mat);
  const rug = (grp, x0, x1, z0, z1, y, mat = MAT.carpet) => bx(grp, x0, x1, y, y + 0.02, z0, z1, mat, false);
  // stairs: a ramp for the physics plus visible steps (z0 < z1; y0 at z0)
  const stairs = (grp, x0, x1, z0, z1, y0, y1) => {
    L.ramps.push({ minX: x0, maxX: x1, z0, z1, y0, y1 }); const n = Math.max(4, Math.round(Math.abs(y1 - y0) / 0.24)), dz = (z1 - z0) / n, dy = (y1 - y0) / n;
    for (let i = 0; i < n; i++) { const top = y0 + dy * (i + 1); bx(grp, x0, x1, Math.min(y0, y1) - 0.05, Math.max(top, y0 + dy * i), z0 + dz * i, z0 + dz * (i + 1), i % 2 ? MAT.carpet : MAT.floor, false); }
  };
  const rail = (grp, x0, x1, z0, z1, y) => { bx(grp, x0, x1, y, y + 1.0, z0, z1, MAT.dark); };
  const H = { min: V(-X, 0, -3.2), max: V(X, 14, HF.Z1), groups, roof: groups.R }; L.house = H;
  L.doors = []; L.acts = []; L.steps = []; L.memories = []; L.houseChests = [];
  // hidden door: a wall panel that slides into the wall when its trigger fires
  const door = (grp, x0, x1, y0, y1, z0, z1, slide, mat = MAT.wallIn) => { const d = bx(grp, x0, x1, y0, y1, z0, z1, mat, true, true); const o = { m: d.m, c: d.c, from: d.m.position.clone(), to: d.m.position.clone().add(slide), open: false, k: 0 }; L.doors.push(o); return o; };
  const openDoor = (d) => { if (d.open) return false; d.open = true; const i = L.colliders.indexOf(d.c); if (i >= 0) L.colliders.splice(i, 1); return true; };
  const act = (x, y, z, label, fn, r = 1.8) => { const a = { pos: V(x, y, z), r, label, fn, used: false }; L.acts.push(a); return a; };
  const memory = (grp, id, x, y, z, title, text) => { const g = new THREE.Group(); g.position.set(x, y + 1.2, z);
    const fr = new THREE.Mesh(BOX, MAT.gold); fr.scale.set(0.7, 0.55, 0.06); g.add(fr); const ph = new THREE.Mesh(BOX, std({ color: 0xffd8f0, emissive: 0xff7ab8, emissiveIntensity: 0.6 })); ph.scale.set(0.58, 0.43, 0.08); g.add(ph);
    groups[grp].add(g); L.memories.push({ id, title, text, obj: g, base: y + 1.2 }); };
  const chest = (x, y, z) => L.houseChests.push(V(x, y, z));
  const plight = (grp, c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 2); l.position.set(x, y, z); groups[grp].add(l); return l; };

  // ================= BASEMENT (y 0): stone foundation, pool hall, wine cellar, secret tunnel =================
  wallX('B', 0, -X, X, 0, F - 0.25, [[-9, -7]], MAT.stone); wallX('B', HF.Z1, -X, X, 0, F - 0.25, [], MAT.stone);
  wallZ('B', -X, 0, HF.Z1, 0, F - 0.25, [], MAT.stone); wallZ('B', X, 0, HF.Z1, 0, F - 0.25, [], MAT.stone);
  wallZ('B', -1.3, 0, 22, 0, F - 0.25, [[17, 21]], MAT.stone); wallZ('B', 1.3, 0, 22, 0, F - 0.25, [[17, 21]], MAT.stone);
  wallX('B', 22, -X, X, 0, F - 0.25, [[-1.3, 1.3]], MAT.stone);
  bx('B', -X, X, 0, 0.02, 0, HF.Z1, MAT.stone, false);
  // pool hall (east): tiled rim you can step over, shimmering water, blue light
  for (const [x0, x1, z0, z1] of [[3, 9.6, 3, 3.6], [3, 9.6, 18.4, 19], [3, 3.6, 3, 19], [9, 9.6, 3, 19]]) bx('B', x0, x1, 0, 0.3, z0, z1, MAT.tile);
  const water = bx('B', 3.6, 9, 0.2, 0.26, 3.6, 18.4, MAT.water, false, true).m; L.anims.push(t => { MAT.water.map.offset.set(Math.sin(t * 0.3) * 0.05, t * 0.03); });
  plight('B', 0x5ad8ff, 6, 14, 6.3, 1.8, 11); bx('B', 9.8, 10.6, 0, 0.45, 6, 8, MAT.white); bx('B', 9.8, 10.6, 0, 0.45, 13, 15, MAT.white); // loungers
  bx('B', 2, 2.4, 0, 1.6, 2, 2.6, MAT.dark, false); shape('B', SPH, MAT.white, 2.2, 1.7, 2.3, 0.15);
  // wine cellar (west): barrels, racks, the wine-bottle lever that opens the tunnel
  for (let i = 0; i < 4; i++) { const b = shape('B', CYL, MAT.dark, -9.6, 0.55, 5 + i * 2.2, 0.55, 1.1, 0.55); b.rotation.x = Math.PI / 2; b.position.y = 0.6; }
  for (let k = 0; k < 3; k++) bx('B', -4.6, -2, 0.3 + k * 0.6, 0.38 + k * 0.6, 12, 14, MAT.dark, false);
  bx('B', -4.6, -4.4, 0, 2, 12, 14, MAT.dark); bx('B', -2.2, -2, 0, 2, 12, 14, MAT.dark);
  const tunnelDoor = door('B', -9, -7, 0, F - 0.25, -0.15, 0.15, V(0, -(F - 0.2), 0), MAT.stone);
  const bottle = shape('B', CYL, MAT.leaf, -7.6, 1.2, 1.0, 0.07, 0.45, 0.07, true);
  act(-7.6, 0, 1.4, 'PULL THE OLD WINE BOTTLE', () => { bottle.rotation.x = 0.6; return openDoor(tunnelDoor) && 'Stone grinds. A tunnel opens to the garden.'; });
  // the tunnel: a short covered passage out under the porch to the garden
  bx('B', -9.4, -9, 0, 2.2, -3.4, 0, MAT.stone); bx('B', -7, -6.6, 0, 2.2, -3.4, 0, MAT.stone); bx('B', -9.4, -6.6, 2.2, 2.45, -3.4, 0, MAT.stone);
  chest(-4, 0, 3); memory('B', 'cellar', -10.6, 0, 18, 'THE CELLAR', 'A note taped to a barrel, in her handwriting: "If you ever hide down here again, I\'m coming to find you. Love, me."');
  rug('B', -1.2, 1.2, 0, 22, 0.02);

  // ================= GROUND FLOOR (y 2.4) =================
  slab('G', -X, -1, 0, HF.Z1, F); slab('G', 1, X, 0, HF.Z1, F); slab('G', -1, 1, 0, 26, F); slab('G', -1, 1, 32, HF.Z1, F);
  const GH = U - 0.25 - F; // wall height
  wallX('G', 0, -X, X, F, GH, [[-1.3, 1.3, 2.3]]); wallX('G', HF.Z1, -X, X, F, GH);
  wallZ('G', -X, 0, HF.Z1, F, GH); wallZ('G', X, 0, HF.Z1, F, GH);
  wallZ('G', -1.3, 0, HF.Z1, F, GH, [[5, 8, 2.3], [22.6, 25.4, 2.3]], MAT.wallIn); wallZ('G', 1.3, 0, HF.Z1, F, GH, [[4, 7, 2.3], [17, 20, 2.3]], MAT.wallIn);
  // basement stairs (top at z 26, down toward the back), with rails
  stairs('B', -1, 1, 26, 32, F, 0); rail('G', -1.3, -1, 26, 32, F); rail('G', 1, 1.3, 26, 32, F); rail('G', -1, 1, 31.8, 32.1, F);
  rug('G', -1.3, 1.3, 0, 26, F);
  // front porch: steps from the garden up to the door, posts and a little roof
  stairs('G', -1.3, 1.3, -4.4, -0.2, 0, F); bx('G', -2.4, 2.4, F - 0.25, F, -1.6, 0, MAT.floor);
  for (const sx of [-2.2, 2.2]) bx('G', sx - 0.12, sx + 0.12, 0, F + 2.4, -1.5, -1.26, MAT.trim);
  bx('G', -2.6, 2.6, F + 2.4, F + 2.55, -1.9, 0.1, MAT.roof, false);
  // windows on the outside walls
  for (const [x, z, rx] of [[-X - 0.17, 4, 1], [-X - 0.17, 11, 1], [X + 0.17, 6, 1], [X + 0.17, 22, 1], [-6, -0.17, 0], [6, -0.17, 0]])
    for (const yy of [F + 0.9, U + 0.9]) bx(yy > U ? 'U' : 'G', x - (rx ? 0.03 : 1.1), x + (rx ? 0.03 : 1.1), yy, yy + 1.2, z - (rx ? 1.1 : 0.03), z + (rx ? 1.1 : 0.03), MAT.glass, false);
  // --- living room (west front): red carpet, sofa, fireplace, bookshelf, piano corner, photo
  rug('G', -10.2, -2.2, 1, 15, F);
  bx('G', -10.6, -9.6, F, F + 0.5, 4, 9, MAT.sofa); bx('G', -10.9, -10.5, F + 0.5, F + 1.1, 4, 9, MAT.sofa);
  for (const zz of [5, 8]) bx('G', -10.4, -9.9, F + 0.5, F + 0.85, zz - 0.4, zz + 0.4, MAT.yellow, false);
  bx('G', -7.6, -6.4, F, F + 0.45, 5.6, 7.4, MAT.dark); shape('G', SPH, MAT.pink, -7, F + 0.6, 6.5, 0.12);
  // fireplace on the back wall (z 16): stone surround, hearth, a fire that lights on interaction
  bx('G', -9.9, -7.1, F, F + 1.9, 15.4, 15.85, MAT.stone); bx('G', -9.2, -7.8, F, F + 0.9, 15.3, 15.5, MAT.black, false);
  const fire = shape('G', BOX, MAT.fire, -8.5, F + 0.3, 15.35, 0.8, 0.45, 0.1, true); fire.visible = false; const fireL = plight('G', 0xff9a4a, 0, 8, -8.5, F + 1, 14.6);
  L.anims.push(t => { if (fire.visible) fire.scale.y = 0.45 * (0.8 + Math.sin(t * 9) * 0.15 + Math.sin(t * 13) * 0.1); });
  // bookshelf with one red book that pulls
  bx('G', -5.2, -2.8, F, F + 2.3, 15.4, 15.85, MAT.dark);
  for (let k = 0; k < 4; k++) for (let b = 0; b < 6; b++) { if (k === 2 && b === 3) continue; bx('G', -5 + b * 0.36, -4.72 + b * 0.36, F + 0.2 + k * 0.52, F + 0.6 + k * 0.52, 15.25, 15.4, [MAT.pink, MAT.yellow, MAT.white, MAT.leaf, MAT.dark][(k + b) % 5], false); }
  const redBook = shape('G', BOX, MAT.book, -3.78, F + 1.44, 15.3, 0.26, 0.42, 0.2, true);
  plight('G', 0xffd8a0, 5, 13, -6, F + 2.2, 8);
  // --- secret rooms behind the living room: the Hearth Room (fireplace) and the Library (bookshelf)
  wallX('G', 16, -X, -1.3, F, GH, [[-9.2, -7.8], [-4.6, -3.4]], MAT.wallIn); wallX('G', 22, -X, -1.3, F, GH, [], MAT.wallIn); wallZ('G', -6, 16, 22, F, GH, [], MAT.wallIn);
  const hearthDoor = door('G', -9.2, -7.8, F, F + 2.2, 15.86, 16.16, V(0, -2.3, 0));
  const libDoor = door('G', -4.6, -3.4, F, F + 2.2, 15.86, 16.16, V(1.3, 0, 0));
  act(-8.5, F, 14.4, 'LIGHT THE FIREPLACE', () => { fire.visible = true; fireL.intensity = 6; return openDoor(hearthDoor) && 'The fire catches… and the back of the hearth slides away.'; }, 1.6);
  act(-3.8, F, 14.6, 'PULL THE RED BOOK', () => { redBook.position.z -= 0.25; redBook.rotation.x = -0.4; return openDoor(libDoor) && 'Click. The bookshelf swings open: a hidden library.'; }, 1.5);
  rug('G', -10.6, -6.4, 16.4, 21.6, F); chest(-8.5, F, 20.4); memory('G', 'hearth', -10.7, F, 19, 'THE HEARTH ROOM', 'A photo of the two of them asleep by a fire, her yellow bow on his shoulder. On the back: "Our first winter. You hummed all night."');
  for (let k = 0; k < 3; k++) bx('G', -5.6 + k * 1.4, -4.6 + k * 1.4, F, F + 2.2, 21.4, 21.8, MAT.dark);
  memory('G', 'library', -2, F, 18.8, 'THE LIBRARY', 'A notebook of his lyrics. In the margin, her tiny drawings: a cat in sunglasses, a sun, a heart. "Sing this one to me someday."');
  // --- stair hall (west back): stairs up
  stairs('G', -10.6, -9, 24, 32, F, U); rail('G', -9, -8.7, 24, 31, F);
  rug('G', -8.4, -1.6, 23, 33, F);
  // --- kitchen (east front): counters, island, the pantry lever
  wallX('G', 12, 1.3, X, F, GH, [], MAT.wallIn);
  bx('G', 9.8, 10.8, F, F + 0.95, 4.2, 11.6, MAT.white); bx('G', 9.7, 10.9, F + 0.95, F + 1.02, 4.1, 11.7, MAT.dark, false);
  bx('G', 4.5, 7.5, F, F + 0.95, 6.5, 8.5, MAT.dark); for (const dx of [4.2, 7.8]) shape('G', CYL, MAT.pink, dx, F + 0.35, 7.5, 0.25, 0.7, 0.25);
  wallZ('G', 8, 0, 3.6, F, GH, [[0.4, 3.2]], MAT.wallIn); wallX('G', 3.6, 8, X, F, GH, [], MAT.wallIn);
  const pantryDoor = door('G', 7.85, 8.15, F, F + 2.4, 0.4, 3.2, V(0, 0, 3));
  const lever = shape('G', BOX, MAT.gold, 10.75, F + 1.4, 3.9, 0.08, 0.5, 0.08, true); lever.rotation.x = -0.5;
  act(10.4, F, 4.4, 'PULL THE LEVER', () => { lever.rotation.x = 0.5; return openDoor(pantryDoor) && 'A low rumble. The pantry wall slides aside.'; }, 1.6);
  chest(9.6, F, 1.8); memory('G', 'pantry', 10.7, F, 0.9, 'THE PANTRY', 'A burnt pancake, kept in a jar like a trophy. The label says: "The morning we tried to cook together. Best worst breakfast ever."');
  // --- music studio (east middle): mixing desk, monitors, mic booth, neon, studio keys and playable speakers
  wallX('G', 28, 1.3, X, F, GH, [[5.4, 6.8]], MAT.wallIn);
  rug('G', 2, 10.6, 12.6, 27.4, F, std({ color: 0x1a0a22, roughness: 1 }));
  bx('G', 4, 8, F, F + 0.9, 22.4, 23.6, MAT.black); bx('G', 4.1, 7.9, F + 0.9, F + 0.98, 22.5, 23.5, MAT.dark, false);
  for (let i = 0; i < 12; i++) shape('G', CYL, i % 3 ? MAT.cyan : MAT.pink, 4.4 + i * 0.29, F + 1.02, 23, 0.04, 0.06, 0.04);
  const spk = []; for (const sx of [3.4, 8.6]) { bx('G', sx - 0.4, sx + 0.4, F, F + 1.4, 23.2, 23.9, MAT.black); const cone = shape('G', CYL, MAT.dark, sx, F + 0.9, 23.15, 0.28, 0.05, 0.28, true); cone.rotation.x = Math.PI / 2; spk.push(cone); const tw = shape('G', CYL, MAT.dark, sx, F + 1.25, 23.15, 0.1, 0.05, 0.1); tw.rotation.x = Math.PI / 2; }
  L.speakerPulse = 0; L.anims.push((t, dt) => { L.speakerPulse = Math.max(0, L.speakerPulse - (dt || 0.016)); const s = 0.28 * (1 + (L.speakerPulse > 0 ? Math.abs(Math.sin(t * 16)) * 0.25 : 0)); for (const c of spk) c.scale.set(s, 0.05, s); });
  for (const sx of [4.6, 7.4]) { bx('G', sx - 0.35, sx + 0.35, F + 1.0, F + 1.5, 23.3, 23.4, MAT.black, false); bx('G', sx - 0.3, sx + 0.3, F + 1.05, F + 1.45, 23.25, 23.3, MAT.cyan, false); }
  // mic booth: glass walls, a mic on a stand, pink neon
  bx('G', 7.6, 7.7, F, F + 2.4, 13, 17, MAT.glass); bx('G', 7.6, 10.9, F, F + 2.4, 17, 17.1, MAT.glass, true);
  shape('G', CYL, MAT.dark, 9.3, F + 0.75, 15, 0.03, 1.5, 0.03); shape('G', SPH, MAT.black, 9.3, F + 1.55, 15, 0.09); bx('G', 10.8, 10.85, F + 2.0, F + 2.08, 13, 17, MAT.pink, false);
  for (const [x0, x1, z0, z1] of [[1.5, 10.8, 27.7, 27.75], [10.75, 10.8, 12.4, 27.7]]) bx('G', x0, x1, F + 2.5, F + 2.55, z0, z1, MAT.purple, false);
  // studio keys: play the three notes (C, E, G) to open the vault
  bx('G', 2.0, 2.8, F, F + 0.8, 18.5, 21.5, MAT.black); for (let k = 0; k < 10; k++) bx('G', 2.1, 2.75, F + 0.8, F + 0.86, 18.6 + k * 0.29, 18.85 + k * 0.29, k % 2 ? MAT.white : std({ color: 0xf0f0f0 }), false);
  const vaultDoor = door('G', 5.4, 6.8, F, F + 2.3, 27.85, 28.15, V(0, -2.4, 0));
  let notes = 0; const NOTES = ['C', 'E', 'G'];
  act(2.6, F, 20, 'PLAY THE STUDIO KEYS', () => { if (vaultDoor.open) return '♪ C · E · G'; notes++; if (notes < 3) return `♪ ${NOTES.slice(0, notes).join(' · ')}… one more`; return openDoor(vaultDoor) && '♪ C · E · G. The chord echoes, and the back wall of the studio sinks into the floor.'; }, 1.6).repeat = true;
  act(6, F, 21.6, 'PLAY THE SPEAKERS', () => { L.speakerPulse = 3; dispatchEvent(new Event('lsbh-speakers')); return '♪ The monitors kick in: next song'; }, 1.7).repeat = true;
  plight('G', 0xff2fa8, 4, 10, 6, F + 2.2, 20);
  chest(4, F, 32); memory('G', 'vault', 9.8, F, 33.4, 'THE STUDIO VAULT', 'The first song he ever finished, on a dusty tape. Her voice at the start, laughing: "Is it recording? Okay, okay, go!"');

  // ================= UPSTAIRS (y 5.4) =================
  slab('U', -8.6, X, 0, HF.Z1, U); slab('U', -X, -8.6, 0, 23.5, U); slab('U', -X, -8.6, 32, HF.Z1, U); slab('U', -6, 6, -3, 0, U);
  const UH = A - 0.25 - U;
  wallX('U', 0, -X, X, U, UH, [[-1.3, 1.3, 2.3]]); wallX('U', HF.Z1, -X, X, U, UH); wallZ('U', -X, 0, HF.Z1, U, UH); wallZ('U', X, 0, HF.Z1, U, UH);
  wallZ('U', -1.3, 0, HF.Z1, U, UH, [[5, 8, 2.3], [26, 29, 2.3]], MAT.wallIn); wallZ('U', 1.3, 0, HF.Z1, U, UH, [[5, 8, 2.3], [21, 24, 2.3]], MAT.wallIn);
  rail('U', -8.9, -8.6, 23.5, 32, U); rail('U', -X, -8.6, 23.2, 23.5, U);
  rug('U', -1.3, 1.3, 0, HF.Z1, U);
  // balcony with a railing
  rail('U', -6, 6, -3.1, -2.9, U); rail('U', -6.1, -5.9, -3, 0, U); rail('U', 5.9, 6.1, -3, 0, U);
  bx('U', -4.5, -3.5, U, U + 0.45, -2.4, -1.4, MAT.white); bx('U', 3.5, 4.5, U, U + 0.45, -2.4, -1.4, MAT.white);
  // master bedroom (west front): big bed with the yellow blanket, rug with a heart that is really a switch, wardrobe
  rug('U', -10.4, -2, 1, 15, U);
  bx('U', -10.8, -7.8, U, U + 0.55, 3, 6.4, MAT.dark); bx('U', -10.7, -7.9, U + 0.55, U + 0.75, 3.1, 6.3, MAT.yellow, false); bx('U', -10.9, -10.6, U, U + 1.5, 3, 6.4, MAT.dark);
  for (const zz of [3.9, 5.5]) bx('U', -10.5, -10, U + 0.7, U + 0.95, zz - 0.5, zz + 0.5, MAT.white, false);
  const heart = new THREE.Mesh(new THREE.CircleGeometry(0.7, 24), std({ color: 0xff7ab8, emissive: 0xff2fa8, emissiveIntensity: 0.5 })); heart.rotation.x = -Math.PI / 2; heart.position.set(-5.5, U + 0.04, 8); groups.U.add(heart);
  wallX('U', 16, -X, -1.3, U, UH, [[-10.2, -8.6]], MAT.wallIn); wallX('U', 20.6, -X, -7, U, UH, [], MAT.wallIn); wallZ('U', -7, 16, 20.6, U, UH, [], MAT.wallIn);
  bx('U', -10.4, -8.4, U, U + 2.4, 15.2, 15.7, MAT.dark, false);
  const closetDoor = door('U', -10.2, -8.6, U, U + 2.3, 15.85, 16.15, V(0, 0, 0.001));
  L.steps.push({ pos: V(-5.5, U, 8), r: 0.8, fn: () => { heart.material.emissiveIntensity = 2; if (!openDoor(closetDoor)) return null; closetDoor.to = closetDoor.from.clone().add(V(1.7, 0, 0)); closetDoor.m.userData.wardrobe = true; return 'The heart in the rug clicks under your foot. The wardrobe slides open.'; } });
  chest(-8.5, U, 19.2); memory('U', 'closet', -10.6, U, 18, 'THE WARDROBE', 'Her first yellow dress, folded with a ribbon. A tag in his handwriting: "The day I saw you in this, I forgot every word I knew."');
  // second bedroom (east front) with a painting that hides the song room
  rug('U', 2, 10.4, 1, 11.4, U); bx('U', 8.2, 10.8, U, U + 0.5, 2, 4.4, MAT.dark); bx('U', 8.3, 10.7, U + 0.5, U + 0.7, 2.1, 4.3, MAT.white, false);
  wallX('U', 12, 1.3, X, U, UH, [[5.3, 6.7]], MAT.wallIn); wallX('U', 18, 1.3, X, U, UH, [], MAT.wallIn);
  const songDoor = door('U', 5.3, 6.7, U, U + 2.3, 11.85, 12.15, V(0, 0, 0.001));
  const painting = bx('U', 5.2, 6.8, U + 1.2, U + 2.1, 11.6, 11.7, std({ color: 0xffd23a, emissive: 0xff7ab8, emissiveIntensity: 0.25 }), false, true).m;
  act(6, U, 10.6, 'STRAIGHTEN THE PAINTING', () => { painting.rotation.z = 0.25; if (!openDoor(songDoor)) return null; songDoor.to = songDoor.from.clone().add(V(1.5, 0, 0)); return 'The painting tilts, and the wall behind it slides away.'; }, 1.6);
  rug('U', 2, 10.4, 12.6, 17.4, U, MAT.carpet); chest(9.6, U, 16.2); memory('U', 'song', 2.2, U, 16.6, 'THE SONG ROOM', 'Lyric sheets pinned everywhere. One is circled in pink: "When you\'re patient with me, I learn to be patient with me."');
  // stairs up to the attic (east back)
  stairs('U', 9, 10.6, 20, 28, U, A); rail('U', 8.7, 9, 21, 28, U); rail('A', 8.6, 8.9, 19.5, 28, A); rail('A', 8.6, X, 19.2, 19.5, A);
  rug('U', 2, 8.4, 19, 33, U);

  // ================= ATTIC (y 8.4) + ROOFTOP STARGAZING DECK (y 11) =================
  slab('A', -X, 8.6, 14, HF.Z1, A); slab('A', 8.6, X, 14, 19.5, A); slab('A', 8.6, X, 28, HF.Z1, A);
  const AH = 2.35; wallX('A', 14, -X, X, A, AH); wallX('A', HF.Z1, -X, X, A, AH); wallZ('A', -X, 14, HF.Z1, A, AH); wallZ('A', X, 14, HF.Z1, A, AH);
  for (const [x, z] of [[-9, 16], [-7.6, 16.4], [-9.4, 27], [6, 31], [-3, 32]]) bx('A', x - 0.5, x + 0.5, A, A + 0.8, z - 0.5, z + 0.5, std({ color: 0xb08a5a, roughness: 0.9 }));
  bx('A', -6, -4, A, A + 0.9, 30, 31, MAT.dark); memory('A', 'attic', -5, A, 30.4, 'THE ATTIC', 'A shoebox of photos. The two of them on the roof, pointing at stars. "Ours is the little pink one. Don\'t tell anyone."');
  stairs('A', -0.8, 0.8, 16, 24, A, D); rail('A', -1.1, -0.8, 16, 23, A); rail('A', 0.8, 1.1, 16, 23, A);
  slab('A', -X, X, 24, HF.Z1, D, MAT.floor);
  for (const [x0, x1, z0, z1] of [[-X, X, 33.8, 34], [-X, -10.8, 24, 34], [10.8, X, 24, 34], [-X, -1.1, 24, 24.2], [1.1, X, 24, 24.2]]) bx('A', x0, x1, D, D + 1.0, z0, z1, MAT.dark);
  // telescope + a blanket + little star lights strung along the rail
  const tel = shape('A', CYL, MAT.gold, 4, D + 1.3, 29, 0.12, 1.4, 0.12); tel.rotation.x = -0.9; shape('A', CYL, MAT.dark, 4, D + 0.5, 29, 0.04, 1.0, 0.04);
  bx('A', -4, -1, D, D + 0.04, 27, 30, MAT.yellow, false);
  for (let i = 0; i < 16; i++) shape('A', SPH, i % 2 ? MAT.pink : MAT.cyan, -X + 0.1 + i * 1.45, D + 1.05, 33.9, 0.07);
  memory('A', 'stars', -2.5, D, 28.5, 'THE ROOFTOP', 'Two names scratched into the railing, inside a heart. Under it, newer, in his handwriting: "I\'ll do better. I promise."');
  // pitched roof over the front half (hides while you are inside)
  const span = X + 0.8, pitch = 0.42, rl = span / Math.cos(pitch);
  for (const sd of [-1, 1]) { const r = new THREE.Mesh(BOX, MAT.roof); r.scale.set(rl, 0.2, 15.4); r.position.set(sd * span / 2, A - 0.25 + Math.tan(pitch) * span / 2, 6.8); r.rotation.z = -sd * pitch; r.castShadow = true; groups.R.add(r); }
  const chim = new THREE.Mesh(BOX, MAT.stone); chim.scale.set(1, 2.4, 1); chim.position.set(-8.5, A + 2.2, 12); groups.R.add(chim);

  // where the opening cutscene stages its actors (ground floor)
  L.anchors = { sofa: V(-8.6, F, 6.5), living: V(-5.5, F, 7.5), window: V(-9.8, F, 11.5), studio: V(6, F, 21), door: V(0, F, 1.2), porch: V(0, 0, -5.2), garden: V(3, 0, -7.5), smIn: V(-5.5, F, 11.5) };
  L.start.set(-4.5, F, 8);

  // merge the static meshes of each floor by material (far fewer draw calls on phones)
  for (const g of Object.values(groups)) {
    const by = new Map(); for (const m of [...g.children]) { if (!m.isMesh || m.userData.dyn || m.material.transparent) continue; m.updateMatrix(); const k = m.material.uuid; if (!by.has(k)) by.set(k, { mat: m.material, geos: [] }); const geo = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); geo.applyMatrix4(m.matrix); worldUV(geo); by.get(k).geos.push(geo); g.remove(m); }
    for (const { mat, geos } of by.values()) { const keep = geos.map(q => { for (const a of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(a)) q.deleteAttribute(a); return q; }); const mg = mergeGeometries(keep, false); keep.forEach(q => q.dispose()); if (!mg) continue; const mm = new THREE.Mesh(mg, mat); mm.castShadow = mm.receiveShadow = true; g.add(mm); }
  }
  // door slides and memory bobbing
  L.anims.push((t, dt) => {
    for (const d of L.doors) if (d.open && d.k < 1) { d.k = Math.min(1, d.k + (dt || 0.016) * 0.9); d.m.position.lerpVectors(d.from, d.to, d.k * d.k * (3 - 2 * d.k)); }
    for (const m of L.memories) if (!m.got) { m.obj.position.y = m.base + Math.sin(t * 2 + m.base) * 0.08; m.obj.rotation.y = t * 0.8; }
  });
  return H;
}

// box-projected UVs in world space (2 m per texture tile), so planks/carpet/stone keep the same size on every surface
function worldUV(geo) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv; if (!p || !n || !uv) return;
  for (let i = 0; i < p.count; i++) { const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (ay >= ax && ay >= az) uv.setXY(i, p.getX(i) / 2, p.getZ(i) / 2); else if (ax >= az) uv.setXY(i, p.getZ(i) / 2, p.getY(i) / 2); else uv.setXY(i, p.getX(i) / 2, p.getY(i) / 2); }
  uv.needsUpdate = true;
}
// which floors to show for a player position (dollhouse cut-away)
export function houseVisibility(H, p) {
  const { F, U, A } = HF; const g = H.groups;
  const inside = p.x > H.min.x - 0.6 && p.x < H.max.x + 0.6 && p.z > H.min.z - 0.4 && p.z < H.max.z + 0.6;
  const y = p.y; const lvl = !inside ? 9 : y < F - 0.6 ? 0 : y < U - 0.6 ? 1 : y < A - 0.6 ? 2 : 3;
  g.G.visible = lvl >= 1; g.U.visible = lvl >= 2; g.A.visible = lvl >= 3; g.R.visible = lvl === 9;
}
