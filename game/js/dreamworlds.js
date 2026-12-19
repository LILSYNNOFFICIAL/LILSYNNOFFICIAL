// ROAD TO HER · Six secret worlds from README 5.5: Cloud Kingdom, Giant Garden, Crystal Symphony, Sweet Kingdom, Musical Dimensions,
// Magical Kitten Sanctuaries. The README gives only the names ("Each holds something meaningful: rare items, weapons, lore, characters,
// abilities, quests, achievements"), so everything inside is a Hark design, owner may change (docs/DESIGN_DECISIONS_2026-12-16.md, README 167).
// Built like the SYNTIENT room: a small themed island built high above the current world (inside the level bounds, so no level loads),
// entered by a code or a Pink Whale map button (GOLDENTICKET opens all six), Leave puts him back. Find the 6 treasures to get the
// world's gift once (40 SYN + 100 XP + a lore line). GPU: ~100 small meshes, 1 point light scoped to the island, no textures.
import { G, pbr, glowMat, scopeAllLights } from './gfx.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { FX, makeKitten } from './entities.js';
const B = window.BABYLON; const V3 = (x, y, z) => new B.Vector3(x, y, z);
const O = V3(0, 360, 80), HW = 13;   // island centre and half size (26 x 26 m)

export const DREAMS = {
  CLOUDKINGDOM: { id: 'cloud', name: 'Cloud Kingdom', icon: '☁️', code: 'CLOUDKINGDOM', sky: '#f4faff', floor: '#f2f6ff', accent: '#ffe27a', light: '#fff3d0', treasure: 'Sun Drop', tcol: '#ffd23f',
    intro: 'Soft white towers float in a gold light. Six Sun Drops fell between the clouds. Find them.', lore: 'The cloud folk keep the day: every Sun Drop they find goes back up so morning can come. You carried six home.' },
  GIANTGARDEN: { id: 'garden', name: 'Giant Garden', icon: '🌻', code: 'GIANTGARDEN', sky: '#dff7d0', floor: '#4f9a4a', accent: '#ff7ac8', light: '#fff0d8', treasure: 'Dewdrop', tcol: '#8ae8ff',
    intro: 'Everything here is huge, or you are tiny. Six Dewdrops sit on the petals. Find them.', lore: 'The ladybugs say the garden grew this big because somebody finally watered it with kindness. Six dewdrops, six wishes.' },
  CRYSTALSYMPHONY: { id: 'crystal', name: 'Crystal Symphony', icon: '💎', code: 'CRYSTALSYMPHONY', sky: '#1a1030', floor: '#2a2050', accent: '#7ae0ff', light: '#c8b0ff', treasure: 'Singing Shard', tcol: '#c89aff',
    intro: 'The crystals hum in chords. Six Singing Shards are out of tune. Find them.', lore: 'A crystal only rings true when it is heard. Six shards are tuned, and the chord they make sounds a little like her laugh.' },
  SWEETKINGDOM: { id: 'sweet', name: 'Sweet Kingdom', icon: '🍭', code: 'SWEETKINGDOM', sky: '#ffe6f2', floor: '#ffc2dd', accent: '#7affc8', light: '#ffe0ee', treasure: 'Golden Jellybean', tcol: '#ffd23f',
    intro: 'Candy canes, gumdrop hills, frosting for a floor. Six Golden Jellybeans are hiding. Find them.', lore: 'The sweetest thing in the kingdom is not the sugar. It is that somebody saved you a jellybean.' },
  MUSICALDIMENSIONS: { id: 'music', name: 'Musical Dimensions', icon: '🎼', code: 'MUSICALDIMENSIONS', sky: '#10122a', floor: '#1a1c44', accent: '#ff4fd8', light: '#9ab0ff', treasure: 'Lost Note', tcol: '#ff9ae6',
    intro: 'Staff lines hang in the dark and notes drift between them. Six Lost Notes are missing from the song. Find them.', lore: 'Three notes, six notes, nine: every melody is a door. These six open the one that leads back to her voice.' },
  KITTENSANCTUARY: { id: 'kitten', name: 'Magical Kitten Sanctuary', icon: '🐱', code: 'KITTENSANCTUARY', sky: '#fff0dc', floor: '#d8b48a', accent: '#c89aff', light: '#ffe2b8', treasure: 'Sleepy Kitten', tcol: '#2a2230',
    intro: 'Cat trees, cushions and warm lanterns. Six kittens are napping somewhere. Pet each one.', lore: 'Sparx says every kitten here was once lost. Six kittens, six purrs, and the sanctuary is whole again.' },
};
export const DREAM_CODES = Object.keys(DREAMS);
// README 176 (Hark design, owner may change): Keeper / Shardwright portals. Each world has a home realm (0-based realm index) and a guide
// who stands there. After his second talk on a level of that realm, a third talk opens a portal beside him; stepping through opens the world
// for good (flags.dreamOpen_<id>, a Pink Whale map button), codes and GOLDENTICKET still open them as before.
export const DREAM_PORTALS = {
  GIANTGARDEN: { realm: 0, guide: 'keeper' },       // Whispering Woods: the woods grow into a garden of giants
  SWEETKINGDOM: { realm: 1, guide: 'keeper' },      // Lost Kingdom: a kingdom you can still taste
  CLOUDKINGDOM: { realm: 2, guide: 'shard' },       // Skybound Isles: a cracked sky, mended into clouds
  MUSICALDIMENSIONS: { realm: 3, guide: 'keeper' }, // Shadow City: the city's noise turned into music
  KITTENSANCTUARY: { realm: 4, guide: 'keeper' },   // Sunken World: the lost things that wash up, kept warm
  CRYSTALSYMPHONY: { realm: 6, guide: 'shard' },    // Cosmic Frontier: shattered stars that still sing
};
export const dreamForGuide = (realmIdx, guide) => Object.keys(DREAM_PORTALS).find(k => DREAM_PORTALS[k].realm === realmIdx && DREAM_PORTALS[k].guide === guide) || null;
export const dreamOpened = (s, key) => !!(s && s.flags && DREAMS[key] && s.flags['dreamOpen_' + DREAMS[key].id]);

export async function openDreamWorld(g, key) {
  const T = DREAMS[key]; if (!T || !g.world || !g.player || g.cut || g.boss || g._syntient || g._dream) return false;
  const s = G.scene, w = g.world, root = new B.TransformNode('dream_' + T.id, s); root.parent = w.root; root.position.copyFrom(O); const S = g.s; S.flags = S.flags || {};
  const floorM = pbr('dwFloor' + T.id, { color: T.floor, rough: 0.9 }), accM = pbr('dwAcc' + T.id, { color: T.accent, rough: 0.5 }), glow = glowMat('dwGlow' + T.id, T.accent, 1.6), white = pbr('dwWhite' + T.id, { color: '#ffffff', rough: 0.95 });
  const meshes = []; const reg = m => { m.parent = root; m.isPickable = false; w.cam(m); meshes.push(m); return m; };
  const box = (bw, bh, bd, m, x, y, z, ry = 0) => { const b = B.MeshBuilder.CreateBox('dw', { width: bw, height: bh, depth: bd }, s); b.material = m; b.position.set(x, y, z); b.rotation.y = ry; b.receiveShadows = true; return reg(b); };
  const cyl = (d1, d2, h, m, x, y, z, tess = 8) => { const c = B.MeshBuilder.CreateCylinder('dw', { height: h, diameterTop: d2, diameterBottom: d1, tessellation: tess }, s); c.material = m; c.position.set(x, y, z); return reg(c); };
  const sph = (d, m, x, y, z, sy = 1) => { const c = B.MeshBuilder.CreateSphere('dw', { diameter: d, segments: 8 }, s); c.material = m; c.position.set(x, y, z); c.scaling.y = sy; return reg(c); };
  box(HW * 2, 0.3, HW * 2, floorM, 0, -0.15, 0);
  // seeded scatter keeps the props off the middle (spawn) and the treasure spots
  let seed = 11 + T.id.length * 97; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; const ring = (min, max) => { const a = r() * 6.283, d = min + r() * (max - min); return [Math.cos(a) * d, Math.sin(a) * d]; };
  const pal = ['#ff7ac8', '#ffd23f', '#7ae0ff', '#a98aff', '#7affc8', '#ff9a5a'];
  const col = k => pbr('dwP' + T.id + k, { color: pal[k % pal.length], rough: 0.55 });
  const fx = []; const colliders = [];
  if (T.id === 'cloud') { for (let k = 0; k < 16; k++) { const [x, z] = ring(5, 12); const y = 0.5 + r() * 2.5; for (let j = 0; j < 3; j++) sph(2.4 + r() * 1.6, white, x + j * 1.2 - 1.2, y + (j === 1 ? 0.5 : 0), z, 0.6); }
    for (const a of [0.8, 2.4, 4.0, 5.5]) { const x = Math.cos(a) * 9, z = Math.sin(a) * 9; box(2.2, 5, 2.2, white, x, 2.5, z); cyl(3, 0, 2.2, glow, x, 6.1, z, 6); colliders.push([x, z, 1.2]); } }
  if (T.id === 'garden') { for (let k = 0; k < 14; k++) { const [x, z] = ring(4.5, 12); const h = 3 + r() * 5; cyl(0.35, 0.35, h, pbr('dwStem', { color: '#2f7a2f', rough: 0.9 }), x, h / 2, z, 6); const pc = col(k); for (let j = 0; j < 6; j++) { const a = j / 6 * 6.283; sph(1.5, pc, x + Math.cos(a) * 1.1, h, z + Math.sin(a) * 1.1, 0.35); } sph(1.1, pbr('dwCore', { color: '#ffd23f', rough: 0.6 }), x, h + 0.1, z, 0.7); colliders.push([x, z, 0.5]); }
    for (let k = 0; k < 5; k++) { const [x, z] = ring(6, 12); cyl(1.6, 1.6, 1.4, white, x, 0.7, z, 8); sph(3.6, col(k + 2), x, 1.5, z, 0.55); colliders.push([x, z, 1.0]); } }
  if (T.id === 'crystal') { for (let k = 0; k < 22; k++) { const [x, z] = ring(4, 12.4); const h = 1.5 + r() * 4.5; const m = glowMat('dwCr' + (k % 6), pal[k % 6], 1.1, 0.8); const c = cyl(1.1 + r() * 0.8, 0, h, m, x, h / 2, z, 5); c.rotation.z = (r() - 0.5) * 0.3; colliders.push([x, z, 0.7]); }
    box(6, 0.12, 6, glow, 0, 0.03, 0); }
  if (T.id === 'sweet') { for (let k = 0; k < 9; k++) { const [x, z] = ring(5, 12); const h = 3 + r() * 2.5; cyl(0.35, 0.35, h, white, x, h / 2, z, 6); const cn = cyl(0.37, 0.37, h * 0.96, pbr('dwStripe', { color: '#ff3a5a', rough: 0.4 }), x, h / 2, z, 6); cn.scaling.x = 1.01; sph(1.8, col(k), x, h + 0.4, z, 0.35); colliders.push([x, z, 0.5]); }
    for (let k = 0; k < 8; k++) { const [x, z] = ring(3.5, 12); sph(2 + r() * 1.8, col(k + 1), x, 0.4, z, 0.7); } }
  if (T.id === 'music') { for (let k = 0; k < 5; k++) box(HW * 2, 0.06, 0.08, glow, 0, 2.2 + k * 0.45, -2 + 0.0); for (let k = 0; k < 14; k++) { const [x, z] = ring(4, 12); const y = 1 + r() * 4; const n = sph(0.7, col(k), x, y, z, 0.8); const st = cyl(0.08, 0.08, 1.4, col(k), x + 0.3, y + 0.7, z, 5); fx.push(n, st); }
    for (let k = -6; k < 7; k++) box(1.6, 0.12, 6, (k % 2 ? pbr('dwKeyB', { color: '#101018', rough: 0.4 }) : white), k * 1.9, 0.06, -8.5); }
  if (T.id === 'kitten') { for (let k = 0; k < 4; k++) { const [x, z] = ring(6, 11.5); cyl(0.5, 0.5, 3.2, accM, x, 1.6, z, 8); box(1.8, 0.2, 1.8, floorM, x, 3.2, z); box(1.6, 0.2, 1.6, floorM, x + 0.4, 2.0, z); colliders.push([x, z, 0.9]); }
    for (let k = 0; k < 8; k++) { const [x, z] = ring(3, 11); sph(1.5, col(k), x, 0.25, z, 0.35); } for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; sph(0.3, glowMat('dwLan', '#ffd27a', 2), Math.cos(a) * 12, 3.2, Math.sin(a) * 12); } }
  // low glowing rim so the edge reads (the walls below stop him)
  for (const [x, z, sx, sz] of [[0, HW, HW * 2, 0.3], [0, -HW, HW * 2, 0.3], [HW, 0, 0.3, HW * 2], [-HW, 0, 0.3, HW * 2]]) box(sx, 0.35, sz, glow, x, 0.17, z);
  // the six treasures
  const spots = []; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283 + 0.4 + r() * 0.5, d = 5.5 + r() * 6; spots.push([Math.cos(a) * d, Math.sin(a) * d]); }
  const tm = glowMat('dwT' + T.id, T.tcol, 2.2); const items = []; let got = 0; const ids = [];
  const gotKey = 'dw_' + T.id; const prior = S.flags[gotKey] || 0;
  spots.forEach(([x, z], k) => { const node = new B.TransformNode('dwTr', s); node.parent = root; node.position.set(x, 1.1, z);
    if (T.id === 'kitten') { const kit = makeKitten(['#2a2230', '#e8c8a0', '#8a8a96', '#d8782a', '#f4f0e8', '#5a3a2a'][k]); kit.parent = node; kit.scaling.setAll(2.4); kit.position.y = -1.1; reg0(kit); }
    else { const m = B.MeshBuilder.CreateSphere('dwTm', { diameter: 0.55, segments: 6 }, s); m.material = tm; m.parent = node; if (T.id === 'crystal') { m.scaling.y = 1.5; } if (T.id === 'music') m.scaling.set(1.2, 0.9, 0.9); }
    const id = 'dwTr' + k; ids.push(id); items.push({ node, k, id });
    g.addInteract(id, O.add(V3(x, 0, z)), T.id === 'kitten' ? 'Pet the kitten' : 'Take the ' + T.treasure, () => take(k), { verb: T.id === 'kitten' ? 'Pet' : 'Take', r: 2.2 }); });
  function reg0(n) { n.getChildMeshes().forEach(m => { w.cam(m); }); }
  const take = k => { const it = items.find(i => i.k === k); if (!it) return; items.splice(items.indexOf(it), 1); g.removeInteract(it.id); const p = it.node.getAbsolutePosition().clone(); FX.burst(p.add(V3(0, 0.6, 0)), T.tcol, 24); try { Audio.sfx('heart'); } catch (e) {} it.node.dispose(false, true); got++;
    UI.toast(`${T.icon} ${T.id === 'kitten' ? 'Purr' : T.treasure} ${got} / 6`);
    if (got >= 6) { const first = !S.flags[gotKey]; S.flags[gotKey] = 1; if (first) { S.syn += 40; g.addXP && g.addXP(100); try { FX.floatText('+40 SYN', g.player.pos.add(V3(0, 2.2, 0)), 'gold'); } catch (e) {} }
      UI.say(T.name.toUpperCase(), T.lore + (first ? '  (+40 SYN, +100 XP)' : ''), null); g.save && g.save(); g.emit && g.emit('dreamDone', T.id); } };
  // walkable floor, island walls, props as 2D colliders
  const over = (x, z) => (Math.abs(x - O.x) < HW && Math.abs(z - O.z) < HW) ? O.y : null; w.groundOverrides.push(over);
  const walls = [w.addBox(O.x, O.z + HW, HW, 0.3), w.addBox(O.x, O.z - HW, HW, 0.3), w.addBox(O.x - HW, O.z, 0.3, HW), w.addBox(O.x + HW, O.z, 0.3, HW), ...colliders.map(([x, z, rr]) => w.addBox(O.x + x, O.z + z, rr, rr))];
  const light = new B.PointLight('dreamLight', O.add(V3(0, 7, 0)), s); light.intensity = 9; light.range = 26; light.diffuse = B.Color3.FromHexString(T.light); setTimeout(scopeAllLights, 50);
  const back = g.player.pos.clone(), yaw = g.player.a ? g.player.a.yaw : 0; const prevNight = w.forceNight;
  g.player.teleport(O.add(V3(0, 0.05, -2)), 0);
  const leave = () => { for (const it of items) g.removeInteract(it.id); g.removeInteract('dwLeave'); for (const b of walls) { const i = w.boxes.indexOf(b); if (i >= 0) w.boxes.splice(i, 1); } const i = w.groundOverrides.indexOf(over); if (i >= 0) w.groundOverrides.splice(i, 1);
    const cm = new Set(meshes); w.camMeshes = w.camMeshes.filter(m => !cm.has(m)); light.dispose(); root.dispose(false, true); w.forceNight = prevNight; g._dream = null; g.player.teleport(back, yaw); setTimeout(scopeAllLights, 50); UI.toast(`Back from the ${T.name}.`); };
  g.addInteract('dwLeave', O.add(V3(0, 0, 0)), 'Leave ' + T.name, leave, { verb: 'Leave', r: 1.6 });
  w.updaters.push(dt => { if (!g._dream || g._dream.T !== T) return; const t = performance.now() / 1000; for (const it of items) it.node.position.y = 1.1 + Math.sin(t * 2 + it.k) * 0.15; });
  g._dream = { leave, root, T, O }; try { Audio.sfx('portal'); } catch (e) {}
  UI.toast(`${T.icon} ${T.name}. ${T.intro} (the glowing spot at the centre leaves)`, 6500);
  return true;
}
