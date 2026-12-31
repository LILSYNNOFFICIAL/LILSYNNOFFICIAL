// ROAD TO HER · THE PINK WHALE HUB (README 170, OWNER SPEC 2026-12-18 ~6:07 PM PT, not a Hark design):
// "Pink whale is a level where the character is within the canopy of the pink whale ... in there is a save crystal and health [fountain],
//  the merchant and Logan the blacksmith (he forges items) and remember they're both kids ... you can go back to any prior level so long
//  as you don't go above your current level ... think of the pink whale like the airship in Final Fantasy X ... get items, forge items and
//  rest and go to any prior level ... cat side quests ... There are no mobs on this level." + "Inside the pink whale will be a control
//  station as it soars along in the sky. If you interact with it, it then brings up a menu."
// Built like the SYNTIENT room / dream worlds: the deck is built high above the current world (no level load), inside the Pink Whale GLB
// (the session's one WHALE actor, its cloud material seen from inside = a soft pink canopy), clouds stream past outside. On board:
//   save crystal (saves; a reload puts him back where he boarded) · health fountain (full hearts + mana) · the Merchant (a kid) ·
//   Logan the blacksmith (a kid, opens the Forge) · the Cat's bed (Cat side quests) · the control station (the travel menu =
//   openWorldMap: levels up to his current one, the Enchanted Meadow, secret worlds, the codes' trips) · the hatch (go back down).
// Unlock + level limits are the existing ones (levels-flow.js whaleUnlocked / openWorldMap: Level 15 or ROSIE / master / LEVELSELECT;
// levels up to s.lvl.max; FRESNO / TRAILERPARK / GOLDENTICKET / Cat side quests for the secret trips). No mobs: the level's mobs are
// parked while he is on board and night mobs do not spawn here (daynight.js). GPU: ~60 small meshes, no textures, 1 scoped point light.
import { G, pbr, glowMat, scopeAllLights } from './gfx.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { FX, makeHooded } from './entities.js';
const B = window.BABYLON; const V3 = (x, y, z) => new B.Vector3(x, y, z);
export const HUB = { y: 430, HL: 15, HW: 5.2, len: 50, speed: 7 };   // deck height (above the level's centre: the world clamps him to its bounds circle), half length (z) / half width (x), whale length (m), cloud speed (m/s)

export async function boardWhale(g) {
  if (!g.world || !g.player || g.cut || g.boss || g.catPlay || g._syntient || g._dream || g._whaleHub) return false;
  const W = g.actors.WHALE || (g.actors.WHALE = await (await import('./actors.js')).loadActor('WHALE'));
  const s = G.scene, w = g.world, { HL, HW } = HUB, S = g.s; const bd = w.bounds; const O = V3(bd ? bd.x : 0, HUB.y, bd ? bd.z : 0);
  UI.fade(true); await new Promise(r => setTimeout(r, 450));
  const root = new B.TransformNode('whaleHub', s); root.parent = w.root; root.position.copyFrom(O);
  const meshes = []; const reg = (m, cam = true) => { m.parent = m.parent || root; m.isPickable = false; if (cam) w.cam(m); meshes.push(m); return m; };
  const box = (bw, bh, bd, m, x, y, z, ry = 0, par = root) => { const b = B.MeshBuilder.CreateBox('wh', { width: bw, height: bh, depth: bd }, s); b.material = m; b.parent = par; b.position.set(x, y, z); b.rotation.y = ry; return reg(b); };
  const cyl = (d1, d2, h, m, x, y, z, tess = 12, par = root) => { const c = B.MeshBuilder.CreateCylinder('wh', { height: h, diameterTop: d2, diameterBottom: d1, tessellation: tess }, s); c.material = m; c.parent = par; c.position.set(x, y, z); return reg(c); };
  const sph = (d, m, x, y, z, seg = 10, par = root, cam = true) => { const c = B.MeshBuilder.CreateSphere('wh', { diameter: d, segments: seg }, s); c.material = m; c.parent = par; c.position.set(x, y, z); return reg(c, cam); };
  const M = { deck: pbr('whDeck', { color: '#f3c2d8', rough: 0.7 }), rib: pbr('whRib', { color: '#e48ab4', rough: 0.6 }), wood: pbr('whWood', { color: '#6a3f2c', rough: 0.8 }), stone: pbr('whStone', { color: '#d8d0e0', rough: 0.5 }),
    metal: pbr('whMetal', { color: '#3a3448', rough: 0.35, metal: 0.7 }), pink: glowMat('whGlowPink', '#ff7ad8', 1.4), cyan: glowMat('whGlowCyan', '#7ff6ff', 1.6), gold: glowMat('whGlowGold', '#ffd27a', 1.5),
    water: glowMat('whWater', '#8ae8ff', 1.1, 0.75), cloud: glowMat('whCloud', '#ffffff', 0.95, 0.85) };
  // ---- deck: a long rounded floor with a soft pink runner, ribs (the whale's) arching overhead ----
  box(HW * 2, 0.3, HL * 2, M.deck, 0, -0.15, 0); cyl(HW * 2, HW * 2, 0.3, M.deck, 0, -0.15, HL, 24).scaling.z = 0.45; cyl(HW * 2, HW * 2, 0.3, M.deck, 0, -0.15, -HL, 24).scaling.z = 0.45;
  box(1.4, 0.04, HL * 2 - 1, M.pink, 0, 0.02, 0);
  const rib = B.MeshBuilder.CreateTorus('whRib', { diameter: HW * 2 + 1.2, thickness: 0.28, tessellation: 28 }, s); rib.material = M.rib; rib.parent = root; rib.position.set(0, 0.2, -HL + 3); rib.rotation.z = Math.PI / 2; rib.rotation.y = Math.PI / 2; rib.scaling.set(1, 1, 1.35); reg(rib, false);
  for (let k = 1; k < 5; k++) { const i = rib.createInstance('whRibI'); i.parent = root; i.position.set(0, 0.2, -HL + 3 + k * ((HL * 2 - 6) / 4)); i.rotation.copyFrom(rib.rotation); i.scaling.copyFrom(rib.scaling); meshes.push(i); }
  // low rails (also the walls)
  for (const sx of [-1, 1]) { box(0.12, 0.9, HL * 2, M.rib, sx * HW, 0.45, 0); box(0.16, 0.06, HL * 2, M.pink, sx * HW, 0.92, 0); }
  // ---- the five stations (front of the whale is +z) ----
  const st = {};
  // control station (helm) at the front: a console, a glowing screen, a ship's wheel
  st.helm = V3(0, 0, HL - 2.2); box(2.2, 1.0, 0.9, M.metal, 0, 0.5, HL - 1.6); const scr = box(2.0, 0.9, 0.06, M.cyan, 0, 1.35, HL - 1.25); scr.rotation.x = -0.35;
  const wheel = B.MeshBuilder.CreateTorus('whWheel', { diameter: 1.1, thickness: 0.09, tessellation: 20 }, s); wheel.material = M.wood; wheel.parent = root; wheel.position.set(0, 1.35, HL - 2.15); wheel.rotation.x = Math.PI / 2 - 0.35; reg(wheel, false);
  for (let k = 0; k < 4; k++) { const sp = box(1.3, 0.06, 0.06, M.wood, 0, 0, 0, 0, wheel); sp.position.set(0, 0, 0); sp.rotation.y = k * Math.PI / 4; }
  // save crystal (port side, middle-front) on a small plinth
  st.crystal = V3(-HW + 1.6, 0, 6); cyl(0.9, 1.1, 0.5, M.stone, st.crystal.x, 0.25, st.crystal.z, 8); const crys = B.MeshBuilder.CreatePolyhedron('whCrystal', { type: 1, size: 0.45 }, s); crys.material = M.cyan; crys.parent = root; crys.position.set(st.crystal.x, 1.4, st.crystal.z); crys.scaling.y = 1.6; reg(crys, false);
  // health fountain (starboard, middle-front): a basin, a column, a glowing pool
  st.fountain = V3(HW - 1.8, 0, 6); cyl(2.0, 2.2, 0.55, M.stone, st.fountain.x, 0.27, st.fountain.z, 16); cyl(1.7, 1.7, 0.08, M.water, st.fountain.x, 0.56, st.fountain.z, 16); cyl(0.3, 0.4, 1.3, M.stone, st.fountain.x, 0.9, st.fountain.z, 8); sph(0.5, M.water, st.fountain.x, 1.65, st.fountain.z, 8);
  // the Merchant (a kid) at a small stall, port side aft
  st.merchant = V3(-HW + 1.5, 0, -3); box(1.6, 0.9, 0.7, M.wood, st.merchant.x + 0.9, 0.45, st.merchant.z + 1.1); box(1.8, 0.08, 0.9, M.pink, st.merchant.x + 0.9, 1.6, st.merchant.z + 1.1);
  const mk = makeHooded('whMerchantKid', '#2a1f3a', { lantern: true }); mk.root.parent = root; mk.root.position.set(st.merchant.x, 0, st.merchant.z); mk.root.scaling.setAll(0.68); mk.root.rotation.y = Math.PI / 2; mk.root.getChildMeshes().forEach(m => { m.isPickable = false; meshes.push(m); });
  // Logan the blacksmith (a kid): an anvil, a glowing forge, a hammer, starboard aft
  st.logan = V3(HW - 1.5, 0, -3); box(0.7, 0.45, 0.4, M.metal, st.logan.x - 0.9, 0.55, st.logan.z + 0.9); box(0.3, 0.33, 0.3, M.metal, st.logan.x - 0.9, 0.16, st.logan.z + 0.9); cyl(1.1, 1.3, 0.9, M.stone, st.logan.x + 0.1, 0.45, st.logan.z + 2.0, 10); cyl(0.8, 0.8, 0.06, glowMat('whForgeFire', '#ff8a2a', 2), st.logan.x + 0.1, 0.92, st.logan.z + 2.0, 10);
  const lk = makeHooded('whLoganKid', '#5a3a24'); lk.root.parent = root; lk.root.position.set(st.logan.x, 0, st.logan.z); lk.root.scaling.setAll(0.66); lk.root.rotation.y = -Math.PI / 2; lk.root.getChildMeshes().forEach(m => { m.isPickable = false; meshes.push(m); });
  const ham = box(0.08, 0.5, 0.08, M.wood, 0.34, 0.9, 0.25, 0, lk.root); ham.rotation.x = 0.6; box(0.22, 0.12, 0.12, M.metal, 0, 0.25, 0, 0, ham);
  // the Cat's bed (side quests) on the runner, aft
  st.cat = V3(0, 0, -8); cyl(0.9, 0.9, 0.16, pbr('catBedM', { color: '#7a3a6a', rough: 0.95 }), st.cat.x, 0.08, st.cat.z, 18); const paw = B.MeshBuilder.CreatePlane('whPaw', { size: 0.5 }, s); paw.billboardMode = 7; paw.material = glowMat('catPawM', '#ffcf5a', 1.6, 0.9); paw.parent = root; paw.position.set(st.cat.x, 1.0, st.cat.z); reg(paw, false);
  // the Magic Book (README 197): a glowing lectern, starboard aft beside Logan's forge
  st.book = V3(HW - 1.4, 0, -7.2); cyl(0.6, 0.8, 0.9, M.wood, st.book.x, 0.45, st.book.z, 8); const bk = box(0.7, 0.08, 0.5, M.gold, st.book.x, 1.0, st.book.z); bk.rotation.x = -0.4;
  // the daily challenge board (README 199), port side near the ring
  st.daily = V3(-HW + 1.5, 0, 1.8); box(0.12, 1.4, 1.5, M.wood, st.daily.x - 0.5, 0.9, st.daily.z); box(0.04, 1.0, 1.2, M.gold, st.daily.x - 0.43, 1.0, st.daily.z);
  // the Dream Chambers ring (README 193): a glowing ring on the runner, mid-deck, leads to the Dreaming Whale adventure
  st.dream = V3(0, 0, 1.8); cyl(2.2, 2.2, 0.05, M.gold, st.dream.x, 0.03, st.dream.z, 24); cyl(1.4, 1.4, 0.06, M.pink, st.dream.x, 0.05, st.dream.z, 20);
  // the hatch (go back down) at the tail
  st.hatch = V3(0, 0, -HL + 1.4); cyl(1.4, 1.4, 0.06, M.pink, st.hatch.x, 0.03, st.hatch.z, 20); cyl(1.6, 1.6, 0.1, M.metal, st.hatch.x, 0.0, st.hatch.z, 20);
  // ---- outside: clouds streaming past (the whale soars along); a few below too ----
  const clouds = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 12; k++) { const n = new B.TransformNode('whCloudN', s); n.parent = root; const side = k % 2 ? 1 : -1; n.position.set(side * (16 + rnd() * 30), -14 + rnd() * 26, -80 + k * 14);
    for (let j = 0; j < 3; j++) { const c = sph(6 + rnd() * 5, M.cloud, j * 4 - 4, (j === 1 ? 1.5 : 0), rnd() * 2, 8, n, false); c.scaling.y = 0.45; } clouds.push(n); }
  // ---- the whale itself, around the deck (the session's one WHALE actor: remember where it was, restore it on leave) ----
  const wPrev = { pos: W.pivot.position.clone(), scale: W.pivot.scaling.clone(), yaw: W.yaw || 0, en: W.pivot.isEnabled(), parent: W.pivot.parent };
  const mats = new Set(W.meshes.map(m => m.material).filter(Boolean)); const mPrev = [...mats].map(m => [m, m.backFaceCulling, m.alpha]);
  W.setEnabled(true); W.pivot.scaling.setAll(1); W.setYaw(0); W.pivot.computeWorldMatrix(true);
  let { min, max } = W.pivot.getHierarchyBoundingVectors(true); const ext0 = max.subtract(min); const alongX = ext0.x > ext0.z;
  W.setYaw(alongX ? Math.PI / 2 : 0); W.pivot.computeWorldMatrix(true); ({ min, max } = W.pivot.getHierarchyBoundingVectors(true));
  const k0 = HUB.len / Math.max(1e-3, max.z - min.z); W.pivot.scaling.setAll(k0); W.pivot.computeWorldMatrix(true); ({ min, max } = W.pivot.getHierarchyBoundingVectors(true));
  const cx = (min.x + max.x) / 2, cz = (min.z + max.z) / 2, yb = min.y, hgt = max.y - min.y; const wBase = W.pivot.position.clone();
  const place = (bob = 0) => W.pivot.position.set(wBase.x + (O.x - cx), wBase.y + (O.y - (yb + hgt * 0.36)) + bob, wBase.z + (O.z - cz));
  place(); for (const m of mats) { m.backFaceCulling = false; if (m.alpha < 1) m.alpha = Math.max(m.alpha, 0.42); }
  // ---- walkable deck + walls ----
  const over = (x, z) => (Math.abs(x - O.x) < HW && Math.abs(z - O.z) < HL + HW * 0.45) ? O.y : null; w.groundOverrides.push(over);
  const walls = [w.addBox(O.x - HW, O.z, 0.2, HL + 3), w.addBox(O.x + HW, O.z, 0.2, HL + 3), w.addBox(O.x, O.z + HL + 2.4, HW, 0.3), w.addBox(O.x, O.z - HL - 2.4, HW, 0.3),
    w.addBox(O.x, O.z + HL - 1.6, 1.1, 0.45), w.addBox(O.x + st.fountain.x, O.z + st.fountain.z, 1.0, 1.0), w.addBox(O.x + st.crystal.x, O.z + st.crystal.z, 0.5, 0.5), w.addBox(O.x + st.logan.x + 0.1, O.z + st.logan.z + 2.0, 0.6, 0.6), w.addBox(O.x + st.merchant.x + 0.9, O.z + st.merchant.z + 1.1, 0.8, 0.35)];
  const light = new B.PointLight('whaleHubLight', O.add(V3(0, 6, 2)), s); light.intensity = 10; light.range = 34; light.diffuse = B.Color3.FromHexString('#ffd8ea');
  // ---- no mobs on board: park the level's mobs, restore them on leave ----
  const park = { enemies: g.enemies, targets: g.targets }; g.setLock && g.setLock(null); g.enemies = []; g.targets = [];
  const ret = { x: g.player.pos.x, y: g.player.pos.y, z: g.player.pos.z, yaw: g.player.yaw }; const mmPrev = g.mmPoints;
  const at = v => O.add(v); const ids = [];
  const add = (id, v, label, fn, verb, r = 2.2) => { ids.push(id); g.addInteract(id, at(v), label, fn, { verb, r }); };
  add('whHelm', st.helm, 'Control station (travel)', () => import('./levels-flow.js').then(m => m.openWorldMap()), 'Steer', 2.4);
  add('whCrystal', st.crystal, 'Save crystal', () => { g.save(); Audio.sfx('bell'); FX.burst(at(V3(st.crystal.x, 1.4, st.crystal.z)), '#7ff6ff', 22, { up: 1.2 }); UI.toast('💎 Saved. The Pink Whale will keep your place.', 2600); }, 'Save');
  add('whFountain', st.fountain, 'Health fountain (rest)', () => { S.hearts = S.maxHearts; try { import('./status.js').then(m => { if (m.Status.apply(g.player, 'secondwind', { source: 'the fountain' })) UI.toast('\ud83d\udd06 Second Wind: if you fall in the next 10 minutes you get up once at 1 heart'); }); } catch (e) {}   /* README 6.4 Second Wind source (README 182, Hark design) */ if (S.maxMana) S.mana = S.maxMana; if (g.cat && g.cat.heal) try { g.cat.heal(999); } catch (e) {} Audio.sfx('heart'); FX.burst(at(V3(st.fountain.x, 1.6, st.fountain.z)), '#8ae8ff', 26, { up: 1.5 }); UI.updateHud && UI.updateHud(); UI.toast('⛲ You rest a moment. Hearts and mana are full.', 2600); }, 'Rest');
  add('whMerchant', st.merchant, 'Trade with Autumn (the Merchant)', () => { g.emit && g.emit('npcTalk', 'merchant'); g.paused = true; UI.openMerchant('trade'); }, 'Trade', 2.6);
  add('whLogan', st.logan, 'Logan the blacksmith (forge)', () => { if (!(g.s.weapons && g.s.weapons.sword)) { import('./extras1218.js').then(m => m.giveSword(g, 1)); UI.say('LOGAN', 'You came all this way with no sword? Here. I made it from the ringing in your ears. It grows when you grow: the Magic Sword. (Equipped. Change weapons in the bag.)'); return; } UI.toast('LOGAN: "Bring me what you want stronger. I\'ll hit it till it listens."', 2600); g.openForge && g.openForge(); }, 'Forge', 2.6);
  add('whDaily', st.daily, 'Daily challenge board', () => import('./daily.js').then(m => m.openDaily(g)), 'Read', 1.9);
  add('whBook', st.book, 'The Magic Book', () => import('./book.js').then(m => m.openMagicBook(g)), 'Open', 1.9);
  add('whDream', st.dream, 'Enter the Dream Chambers (inside the whale)', () => import('./whaledream.js').then(m => m.enterDream(g)), 'Enter', 1.9);
  add('whCat', st.cat, "The Cat's side quests", () => import('./catquests.js').then(m => m.openBoard(g)), 'Look', 1.9);
  const leave = (silent) => { if (!g._whaleHub) return; g._whaleHub = null; for (const id of ids) g.removeInteract(id); for (const b of walls) { const i = w.boxes.indexOf(b); if (i >= 0) w.boxes.splice(i, 1); } const i = w.groundOverrides.indexOf(over); if (i >= 0) w.groundOverrides.splice(i, 1);
    const cm = new Set(meshes); w.camMeshes = w.camMeshes.filter(m => !cm.has(m)); light.dispose(); root.dispose(false, true);
    for (const [m, bf, a] of mPrev) { m.backFaceCulling = bf; m.alpha = a; } W.pivot.scaling.copyFrom(wPrev.scale); W.pivot.position.copyFrom(wPrev.pos); W.setYaw(wPrev.yaw); W.setEnabled(wPrev.en);
    g.enemies = park.enemies.concat(g.enemies || []); g.targets = park.targets.concat(g.targets || []); g.mmPoints = mmPrev;
    if (!silent) { g.player.teleport(V3(ret.x, ret.y, ret.z), ret.yaw); UI.toast('Back on the ground. Call the Pink Whale at any level start.', 2600); } setTimeout(scopeAllLights, 50); };
  add('whHatch', st.hatch, 'Go back down', () => leave(false), 'Leave', 1.8);
  g.mmPoints = [{ pos: at(st.helm), col: '#7ff6ff', r: 3 }, { pos: at(st.merchant), col: '#ffcf5a' }, { pos: at(st.logan), col: '#ff8a2a' }, { pos: at(st.fountain), col: '#8ae8ff' }, { pos: at(st.crystal), col: '#7ff6ff' }, { pos: at(st.hatch), col: '#ff8ad8' }];
  let t0 = 0; w.updaters.push(dt => { if (!g._whaleHub || g._whaleHub.root !== root) return; t0 += dt;
    for (const c of clouds) { c.position.z -= dt * HUB.speed; if (c.position.z < -90) c.position.z += 168; }
    place(Math.sin(t0 * 0.6) * 0.25); crys.rotation.y += dt * 0.8; crys.position.y = 1.4 + Math.sin(t0 * 1.6) * 0.08; paw.position.y = 1.0 + Math.sin(t0 * 2.2) * 0.08; wheel.rotation.z = Math.sin(t0 * 0.4) * 0.3; });
  g._whaleHub = { leave, root, O, ret, st };
  g.player.teleport(at(V3(0, 0.05, -HL + 3.6)), 0); scopeAllLights();
  // compile the deck's shaders behind the fade (no hitch on board, and the not-ready watchdog never sees ~30 waiting meshes)
  try { const seen = new Set(); const jobs = []; for (const m of meshes) { const mt = m.material; if (!mt || seen.has(mt) || !mt.forceCompilationAsync || m.sourceMesh) continue; seen.add(mt); jobs.push(mt.forceCompilationAsync(m).catch(() => {})); }
    await Promise.race([Promise.all(jobs), new Promise(r => setTimeout(r, 2500))]); } catch (e) {}
  UI.fade(false);
  try { Audio.sfx('portal'); } catch (e) {}
  if (!(S.flags && S.flags.whaleHubSeen)) { S.flags = S.flags || {}; S.flags.whaleHubSeen = 1; UI.say('THE PINK WHALE', 'Inside her it is warm and pink, and the sky slides by outside. A save crystal, a fountain to rest at, the Merchant, Logan at his forge, the Cat\'s bed, and at the front, the control station: steer her to any level you have reached.', null); }
  else UI.toast('🐋 On board the Pink Whale. The control station at the front takes you anywhere you have been.', 3600);
  return true;
}
