// ROAD TO HER: level flow for Levels 3-369 (2026-12-07, Hark): enter / objectives / cutscenes / completion / Pink Whale world map /
// realm bosses and guardians / Level 369 (castle, Purple Dragon, The Mirror, reunion, concert). Story lines are the README's
// (via levels-data.js); narration only states the owner's documented events. Save: s.lvl = { cur, max, done{}, intro{}, ... }.
import { G, glowMat, pbr, scopeAllLights, freezeStaticMaterials } from './gfx.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { Cutscene } from './story.js';
import { FX, Enemy, makeHooded, makeKitten, makeDuck } from './entities.js';
import { makeAutumnKid, makeLoganKid } from './kidnpcs.js';
import { ShadowBoss } from './realm1.js';
import { buildLevel, ProcActor } from './realms.js';
import { buildStage, concertSteps } from './concert.js';
import { shadowChase, buildRooftop } from './chase.js';   // Shadow City guardian chase + rooftop duel (owner log 158)   // finale concert stage (owner log 158)
import { levelSpec, REALMS, TOTAL_LEVELS } from './levels-data.js';
import { rollCredits } from './credits.js';
import { placeCryptids } from './cryptids.js';
import { secretGoal, trailerUnlocked } from './secret.js';
import { Store } from './save.js';
import { DREAMS, dreamForGuide, dreamOpened } from './dreamworlds.js';
import { setupLevelQuests, levelQuestsDone, renderLevelTracker } from './quests.js';
import { installCatBoard } from './catquests.js';
import { gateCheck, gateMessage, trackRespawn, recLevel } from './progression.js';   // owner 2026-12-09 #7: the +2 level rule, grinding
import { installNpcQuests } from './npcquests.js';
import { heartStatus, missingText } from './hearts.js';   // 2026-12-09: placed + reachable hearts for the finale   // owner 2026-12-09 #4 #5: NPC quest chains, fetch quests, bounties
import { driveInteracts } from './shadowdrive.js';   // Shadow City driving (2026-12-13)
import { boardWhale } from './whalehub.js';
import { herFix } from './her.js';
import { levelDoors } from './melody.js';
import { levelCatMission } from './catplus.js';
import { arsenalRealmWin } from './arsenal.js';
import { dailyDone } from './daily.js';
import { levelCreature, levelGravity } from './creatures.js';   // README 194: melody doors + key doors   // README 191: Play as Her finale
import { tieBowStep, playEndings, placeRealmMemories } from './storyplus.js';
import { levelExtras, giveSword } from './extras1218.js';   // README 181: LOST KITTENS beacon, PINK microphone, the Magic Sword   // README 180: bow tie, endings, realm memories   // README 170: the Pink Whale hub (owner spec 2026-12-18)
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));

let game = null;
export function installLevels(g) {
  game = g;
  const up = g.update.bind(g); g.update = dt => { up(dt); levelTick(dt); };
  g.enterLevel = (n, fromSave = false) => enterLevel(n, fromSave);
  g.levelGate = n => gateCheck(g, n);
  g.openWorldMap = () => openWorldMap();
  g.enterMeadow = () => enterMeadow(g);
  g.teardownWorld = () => teardown(g); g.trackWorld = () => snapNew();   // 2026-12-09: ONE teardown for every world change (main.js enterRealm1 uses it too)   // 2026-12-09: Level 0 revisit from the Pink Whale (PROPOSED for the owner)
}
export function totalLevelHearts() { let t = 0; for (let n = 3; n <= TOTAL_LEVELS; n++) t += levelSpec(n).hearts; return t; }
function lv(s) { if (!s.lvl) s.lvl = { cur: 3, max: 3, done: {}, intro: {}, travel: {}, items: {}, whale: 0 }; return s.lvl; }

// ---------------- teardown of whatever world is loaded ----------------
function teardown(g) {
  if (g._whaleHub) g._whaleHub.leave(true);   // README 170: travelling from the Pink Whale hub puts the whale back first
  if (g.story) g.story.r1BossReset = null;
  g.enemies.forEach(e => e.root.dispose()); g.enemies = []; g.pickups.clear(); g.interactables = []; g.targets = []; FX.clear(); g.setMarker(null); g.setLock(null);
  (g.projectiles || []).forEach(p => p.m && p.m.dispose()); g.projectiles = [];   // 2026-12-09: notes / stars in flight never outlive their world
  if (g.bossFight) { g.bossFight.reset && g.bossFight.reset(); g.bossFight = null; } g.boss = null; UI.boss(null);
  const st = g.story; if (st) { st.girl && st.girl.a.setEnabled(false); st.sm && st.sm.a.setEnabled(false); st.smoke && st.smoke.stop(); st.lesson = null; }
  for (const k of ['KEEPER', 'SHARDWRIGHT']) if (g.actors[k]) g.actors[k].setEnabled(false);
  if (g.actors.WHALE) g.actors.WHALE.setEnabled(false); if (g.actors.DRAGON) g.actors.DRAGON.setEnabled(false);
  if (g._guardian) { g._guardian.dispose(); g._guardian = null; } if (g._mirror) { g._mirror.setEnabled(false); }
  const track = g.world && g.world.trackNew; if (g.world) g.world.dispose(); if (track) freeNew(track); if (g.whaleCloud) g.whaleCloud.setEnabled(false);
  g.companions = []; g._lvUpd && g._lvUpd(); g._lvUpd = null;
}
// GPU rule (README START HERE): a world built on demand (a level, the Level 0 visit) must give back everything it made. World.dispose()
// keeps textures (the boot meadow's stay cached for the whole session) and any material still bound somewhere, so each visit
// added ~54 MB of textures and ~20 materials (and each level change ~11-23 MB). snapNew() records what exists before the build; freeNew() disposes what the
// build added that nothing left in the scene still uses (cached procedural textures rebuild on next use, gfx.js texCache).
function snapNew() { const sc = G.scene; return { tex: new Set(sc.textures.map(t => t.uniqueId)), mats: new Set(sc.materials.map(m => m.uniqueId)) }; }
function freeNew(track) {
  const sc = G.scene; if (!sc) return;
  for (const m of sc.materials.slice()) { if (track.mats.has(m.uniqueId)) continue; const users = m.getBindedMeshes ? m.getBindedMeshes().filter(x => !x.isDisposed()) : [];
    if (!users.length && !(sc.meshes.some(x => x.material && x.material.subMaterials && x.material.subMaterials.includes(m)))) { try { m.dispose(false, false); } catch (e) {} } }
  const used = new Set(); for (const m of sc.materials) { try { for (const t of m.getActiveTextures()) used.add(t); } catch (e) {} }
  for (const ps of sc.particleSystems) { if (ps.particleTexture) used.add(ps.particleTexture); } if (sc.environmentTexture) used.add(sc.environmentTexture);
  for (const t of sc.textures.slice()) { if (track.tex.has(t.uniqueId) || t.isRenderTarget || used.has(t)) continue; try { t.dispose(); } catch (e) {} }
}
function teardownExtras(g) { if (g.story) g.story.r1BossReset = null; if (g.bossFight) { g.bossFight.reset && g.bossFight.reset(); g.bossFight = null; } for (const k of ['WHALE', 'DRAGON', 'KEEPER', 'SHARDWRIGHT']) if (g.actors[k]) g.actors[k].setEnabled(false); if (g._guardian) { g._guardian.dispose(); g._guardian = null; } }
async function actor(g, key, file) { if (!g.actors[key]) g.actors[key] = await (await import('./actors.js')).loadActor(file); return g.actors[key]; }

// ---------------- enter a level ----------------
async function enterLevel(n, fromSave) {
  const g = game, s = g.s; const L = levelSpec(n); const S = lv(s); if (g._daily && g._daily.n !== n) g._daily = null;   // README 199: leaving the daily level ends the run
  // the +2 rule (owner 2026-12-09 #7): a new level needs player level = recommended + 2. Blocked: stay here, grind, try again.
  if (!fromSave && n !== S.cur) { const chk = gateCheck(g, n); if (chk) { gateMessage(g, n, chk, true); offerRetry(g, n); return false; } }
  if (n <= 2) { teardownExtras(g); s.area = 'realm1'; s.pos = null; s.checkpoint = null; s.realm1 = Object.assign(s.realm1 || {}, { level: n }); return g.enterRealm1(true); }
  UI.fade(true); await wait(500);
  teardown(g);
  s.area = 'level'; S.cur = n; if (!L.secret) S.max = Math.max(S.max || 3, n); s.trainingDone = true; if (!fromSave) { s.checkpoint = null; s.pos = null; }
  const track = snapNew(); g.world = await buildLevel(g, n); const w = g.world, P = w.layout; w.trackNew = track;   // GPU rule: freed on leave setTimeout(scopeAllLights, 50); freezeStaticMaterials();
  const sp = s.checkpoint && fromSave ? V3(s.checkpoint.x, 0, s.checkpoint.z) : (fromSave && s.pos ? V3(s.pos.x, s.pos.y, s.pos.z) : P.start);
  g.player.teleport(V3(sp.x, w.groundAt(sp.x, sp.z), sp.z), fromSave && s.pos ? s.pos.yaw : 0); g.cam.recenter(g.player.yaw);
  const cat = g.story.cat; cat.place(sp.add(V3(1.2, 0, -1))); cat.mode = 'follow'; g.companions = [cat];
  setupEntities(g, L, w, P); w._t0 = G.time || 0;   // README 184 par time
  try { placeRealmMemories(g, L, w, P); levelExtras(g, L, w, P); sunkenGuardian(g, L, w, P); levelDoors(g, L, w, P); levelCatMission(g, L, w, P); levelCreature(g, L, w, P); levelGravity(g, L, w, P); } catch (e) { console.warn('memories', e); }   // README 3.12 realm + musical memories, Shadow Man's feathers (README 180)
  UI.showHud(true); UI.fade(false); g.save(); UI.updateHud();
  // cutscenes: realm intro (first visit), Keeper / Shardwright, level card
  if (L.realmIntro && !S.intro['r' + L.realm]) { await realmIntro(g, L, w, P); S.intro['r' + L.realm] = 1; g.save(); }
  else if (L.secret && !S.intro[n]) await UI.card(`<small>Secret world</small><h2>${L.name.toUpperCase()}</h2><small>night</small>`, 2800);
  else if (!S.intro[n]) await UI.card(`<small>${L.R.name} · Level ${L.i} / 41 · ${n} / 369</small><h2>${L.name.toUpperCase()}</h2><p>"${L.lesson}"</p><small>${L.landmark ? 'Inside ' + L.landmark + ' · ' : ''}${L.zone} · ${L.weather}</small>`, 2800);
  S.intro[n] = 1; g.save();
  objective(g, L);
  if (Input.device === 'kbm') Input.requestLock();
  UI.applyTouchVisibility();
}

// after a blocked level start: a "Continue to Level n" spot right where he stands, so he can try again after grinding
function offerRetry(g, n) { const p = g.player.pos.clone(); g.removeInteract('lvRetry');
  g.addInteract('lvRetry', p, `Continue to Level ${n} (needs Lv ${recLevel(n) + 2})`, () => { const chk = gateCheck(g, n); if (chk) { gateMessage(g, n, chk, true); return; } g.removeInteract('lvRetry'); enterLevel(n, false); }, { verb: 'Go', r: 3 }); }

async function realmIntro(g, L, w, P) {
  const R = L.R, h = w.groundAt(0, 8);
  await UI.card(`<small>Realm ${R.id} · Levels ${(R.id - 1) * 41 + 1}-${R.id * 41}</small><h2>${R.name.toUpperCase()}</h2><p>"${R.lessons[0]}"</p><small>${R.look}</small>`, 3400);
  const steps = R.intro.map(([who, line], k) => ({ cam: k === 0 ? { pos: [4, h + 3, -6], look: [0, h + 1, 30], pos2: [2, h + 2.4, -2] } : { pos: [1.6, h + 1.7, 2.4], look: [g.player.pos.x, h + 1.5, g.player.pos.z] }, dur: 3, line: [who, line], dof: k ? 2.6 : 0 }));
  if (L.keeper) steps.push({ cam: { pos: [P.keeper.x + 3, h + 2, P.keeper.z - 3], look: [P.keeper.x, h + 1.6, P.keeper.z] }, dur: 3.2, line: ['', 'At the realm gate the cloaked figure waits, golden lantern in hand. He says nothing.'] });
  if (L.shardwright) steps.push({ cam: { pos: [P.shard.x + 3, h + 2.2, P.shard.z - 3], look: [P.shard.x, h + 1.8, P.shard.z] }, dur: 3.2, line: ['', 'Where the world is cracked, a figure of obsidian and glass mends it. Shards orbit him. What he mends comes back a little different.'] });
  await new Cutscene(g, steps).run();
}

// ---------------- entities ----------------
function setupEntities(g, L, w, P) {
  const s = g.s, S = lv(s), R = L.R, H = (x, z) => w.groundAt(x, z); const r = mulberry(L.seed + 5);
  // broken hearts along the paths (ids L<n>_<k>: collected stays collected on revisits; the Whale brings you back for the rest)
  const spots = []; for (const poly of [w.layout.paths[0], ...w.layout.lanes, w.layout.paths[3], w.layout.paths[4]]) for (let k = 0; k < poly.length - 1; k++) spots.push([(poly[k][0] + poly[k + 1][0]) / 2 + (r() - 0.5) * 2, (poly[k][1] + poly[k + 1][1]) / 2]);
  for (let k = 0; k < L.hearts; k++) { const [x, z] = spots[(k * 7) % spots.length]; const id = `L${L.n}_${k}`; if (!s.collected[id]) g.pickups.add('broken', V3(x + (k % 3) * 0.6, H(x, z) + 0.6, z + (k % 2) * 1.2), { id }); }
  for (let k = 0; k < 4; k++) { const [x, z] = spots[(k * 5 + 2) % spots.length]; g.pickups.add('syn', V3(x + 1.2, H(x, z) + 0.5, z), { value: 1 }); }
  // mob camps (tent + campfire): along the lanes, the pocket and the hub; numbers and toughness from the difficulty curve
  const done = !!S.done[L.n]; const d = L.d; const fireM = glowMat('campFire', '#ff9a3a', 2); const tentM = pbr('campTent', { color: '#3a2a4a', rough: 0.9 });
  const campAt = [[w.layout.lanes[0][2][0], w.layout.lanes[0][2][1]], [w.layout.lanes[1][2][0], w.layout.lanes[1][2][1]], [P.pocket.x, P.pocket.z - 3], [P.hub.x + 4, P.hub.z], [w.layout.paths[3][1][0] - 5, w.layout.paths[3][1][1]], [w.layout.paths[0][2][0] + 5, w.layout.paths[0][2][1]]];
  w.camps = [];
  if (L.kind === 'level') for (let c = 0; c < Math.min(L.camps, campAt.length); c++) { const [cx, cz] = campAt[c]; const cy = H(cx + 2.2, cz + 2);
    const tent = B.MeshBuilder.CreateCylinder('tent', { height: 1.8, diameterTop: 0, diameterBottom: 2.2, tessellation: 4 }, G.scene); tent.position.set(cx + 2.2, cy + 0.9, cz + 2); tent.material = tentM; tent.parent = w.root; w.addCircle(cx + 2.2, cz + 2, 1);
    const fire = B.MeshBuilder.CreateCylinder('campfire', { height: 0.5, diameterTop: 0, diameterBottom: 0.5, tessellation: 6 }, G.scene); fire.position.set(cx + 0.6, H(cx + 0.6, cz + 0.4) + 0.25, cz + 0.4); fire.material = fireM; fire.parent = w.root;
    // 2026-12-09 (owner #6 #7 grinding): cleared levels keep half their camps, and every camp mob comes back 45 s after it falls
    const per = done ? Math.ceil(L.perCamp / 2) : L.perCamp;
    for (let k = 0; k < per; k++) { const kind = L.mobs[(c + k) % L.mobs.length]; const a = k / per * 6.28; const x = cx + Math.cos(a) * 2.2, z = cz + Math.sin(a) * 2.2;
      const o = { aggro: L.n <= 10 ? 7 : 9, leash: 15, hpMul: d, dmgMul: d }; const e = new Enemy(kind, V3(x, H(x, z), z), o); g.enemies.push(e); if (!done) w.camps.push(e); trackRespawn(g, w, e, kind, V3(x, H(x, z), z), o, w.respawns || (w.respawns = [])); } }
  // the Merchant at the rest stop; checkpoint lamp; shrine; obelisk; chest
  const mc = makeAutumnKid('merchant', { stall: true, lantern: true });   /* README 221: Autumn's own model + a little crate stall */ mc.root.position.set(P.merchant.x, H(P.merchant.x, P.merchant.z), P.merchant.z); mc.root.rotation.y = -Math.PI * 0.6; mc.root.parent = w.root; w.addCircle(P.merchant.x, P.merchant.z, 0.45);
  g.addInteract('merchant', P.merchant, 'Trade with Autumn (the Merchant)', () => { g.emit('npcTalk', 'merchant'); g.paused = true; UI.openMerchant('trade'); }, { verb: 'Trade', r: 2.6 });
  g.addInteract('cp', P.checkpoint, 'Light the checkpoint lamp', () => { if (w.lamp.lit) return; w.lamp.lit = true; w.lamp.lan.light.intensity = 1.6; s.checkpoint = { x: P.checkpoint.x + 1.5, z: P.checkpoint.z + 1.5 }; Audio.sfx('bell'); UI.toast('✦ Checkpoint'); g.save(); }, { verb: 'Light' });
  g.addInteract('shrine', P.shrine, 'Rest at the heart shrine', () => { if (w.shrine.used) { UI.toast('The shrine is resting. (Once per level)'); return; } w.shrine.used = true; g.heal(s.maxHearts); }, { verb: 'Rest' });
  if (w.drive) driveInteracts(g, w);   // Shadow City: Drive / Park the Neon Ride (js/shadowdrive.js)
  g.addInteract('obelisk', P.obelisk, 'Touch the landmark obelisk', () => { g.removeInteract('obelisk'); g.emit('obelisk'); w.obRune.material = glowMat('obRuneOn', R.accent, 2); Audio.sfx('bell'); UI.say('THE OBELISK', `"${L.lesson}"`); g.addXP(4); }, { verb: 'Touch' });
  if (!S.done[L.n] || !S['chest' + L.n]) g.addInteract('chest', P.chest, 'Open the chest', () => { g.removeInteract('chest'); S['chest' + L.n] = 1; g.emit('levelChest'); w.chest.open(); Audio.sfx('chest'); const syn = 3 + Math.floor(L.n / 30); s.syn += syn; if (L.n % 3 === 0) s.potions += 1; g.addXP(6 + Math.floor(L.n / 20)); UI.toast(`Chest: +${syn} SYN` + (L.n % 3 === 0 ? ' · +1 Heart Potion' : '')); UI.updateHud(); g.save(); }, { verb: 'Open' });
  // pocket guard
  if (!done && L.kind === 'level') { const kind = L.mobs[L.mobs.length - 1]; const e = new Enemy(kind, V3(P.pocket.x, H(P.pocket.x, P.pocket.z), P.pocket.z), { aggro: 8, leash: 12, hpMul: d * 1.2, dmgMul: d }); g.enemies.push(e); }
  // traveler side quest (levels 3, 14, 25, 36 of each realm): README 4.10 lines verbatim
  if (L.traveler) travelerQuest(g, L, w, P);
  // The Keeper (realm gate, levels 20 and 40) and The Shardwright (cracked worlds): each reveals a hidden cache (README 3.7)
  if (L.keeper) placeKeeper(g, L, w, P); if (L.shardwright) placeShardwright(g, L, w, P);
  placeCryptids(g, L, w, P); // background creatures + aliens (owner 2026-12-07 4:19 PM PT)
  // the Pink Whale (after Level 15): it waits above the start and flies you to any unlocked level
  if (whaleUnlocked(g)) placeWhale(g, w, P);   // 2026-12-12: not for a whale flag a secret level set before Level 15
  // hazards + fall rescue
  let safe = g.player.pos.clone(), hzCd = 0;
  const upd = (dt) => { const p = g.player.pos; hzCd -= dt;
    if (g.player.onGround && p.y > -2 && !w.hazards.some(h => Math.hypot(p.x - h.x, p.z - h.z) < h.r + 1)) safe.copyFrom(p);
    if (hzCd <= 0 && w.hazards.some(h => Math.hypot(p.x - h.x, p.z - h.z) < h.r && p.y < w.groundAt(p.x, p.z) + 0.3)) { hzCd = 1; g.hurt(0.5, null); g.player.teleport(safe.clone()); UI.toast(`The ${R.hazard} pushes you back`); }
    if (p.y < -6 && !(w.swimAt && w.swimAt(p.x, p.z) && p.y > w.groundAt(p.x, p.z, p.y) - 1)) { g.hurt(0.5, null); g.player.teleport(safe.clone()); } };   /* 2026-12-13: deep Sunken water (lagoon beds / open water below -6) is not a fall */
  w.updaters.push(upd); g._lvUpd = () => {};
  g.mmPoints = [{ pos: P.merchant, col: '#ffcf5a' }, { pos: L.kind === 'level' ? P.exit : P.arena, col: '#c04dff', r: 5 }];
  // exit portal
  g.addInteract('exit', P.exit, 'Step through the portal', () => tryExit(g, L), { verb: 'Enter', r: 3.2 });
  setupGoal(g, L, w, P);
  // 2026-12-09: every level has required quests (goal + 1-2 extras, quests.js) and the Cat's side-quest bed beside the Merchant
  setupLevelQuests(g, L, w, P, S); if (!L.secret) installCatBoard(g, P.merchant.add(V3(2.4, 0, 1.6)), w);
  // 2026-12-09: the realm's traveler gives optional quest chains + a bounty (npcquests.js); not on boss / guardian / their own find-quest levels
  if (!L.secret) { const giver = L.kind === 'level' && !L.traveler && L.i >= 3 ? P.merchant.add(V3(-3.2, 0, 2.6)) : null;
    installNpcQuests(g, { key: 'r' + L.realm, w, pos: giver, mobs: L.mobs.slice(), levelN: L.n }); }
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------- level goals (README 5.2: rescue, race, puzzle, arena, chase, music rhythm...) ----------------
function setupGoal(g, L, w, P) {
  const s = g.s, S = lv(s), H = (x, z) => w.groundAt(x, z); const G0 = w.goal = { met: !!S.done[L.n], text: L.objText, progress: () => '' };
  const open = () => { if (G0.met) return; G0.met = true; w.exit.setOpen(true); Audio.sfx('bell'); UI.toast(levelQuestsDone(w) ? '✦ The exit portal is open' : '✦ Goal done. Finish the other required quests to open the exit.'); objective(g, L); };
  if (L.secret) { secretGoal(g, L, w, P, { objective: () => objective(g, L), complete: () => completeSecret(g, L), wakeOnWhale: () => wakeOnWhale(g) }); return; }
  if (G0.met || L.obj === 'reach') { G0.met = true; w.exit.setOpen(true); }
  else if (L.obj === 'camps') { G0.progress = () => `${w.camps.filter(e => e.alive).length} left`; w.updaters.push(() => { if (!G0.met && w.camps.length && w.camps.every(e => !e.alive)) open(); else if (!w.camps.length) open(); }); }
  else if (L.obj === 'hearts') { const need = Math.max(3, Math.ceil(L.hearts * 0.6)); const have = () => Object.keys(s.collected).filter(k => k.startsWith(`L${L.n}_`)).length; G0.progress = () => `${Math.min(need, have())} / ${need}`; w.updaters.push(() => { if (!G0.met && have() >= need) open(); }); }
  else if (L.obj === 'plates' || L.obj === 'lanterns') { const pts = [[w.layout.lanes[0][2][0], w.layout.lanes[0][2][1] + 3], [P.pocket.x, P.pocket.z + 5], [P.hub.x - 4, P.hub.z]]; let on = 0; G0.progress = () => `${on} / 3`;
    pts.forEach(([x, z], k) => { const y = H(x, z); if (L.obj === 'plates') { const m = B.MeshBuilder.CreateCylinder('plate', { diameter: 1.6, height: 0.14, tessellation: 20 }, G.scene); m.position.set(x, y + 0.05, z); m.material = pbr('lvStone' + L.realm); m.parent = w.root; const ring = B.MeshBuilder.CreateTorus('plateRing', { diameter: 1.3, thickness: 0.06, tessellation: 24 }, G.scene); ring.position.set(x, y + 0.13, z); ring.scaling.y = 0.3; ring.material = glowMat('plateOff', '#5a4632', 0.6); ring.parent = w.root; let lit = false;
        w.updaters.push(() => { if (lit) return; const p = g.player.pos; if (Math.hypot(p.x - x, p.z - z) < 0.8 && Math.abs(p.y - y) < 0.6) { lit = true; on++; ring.material = glowMat('plateOn', L.R.accent, 2); Audio.sfx('bell'); UI.toast(`Plate ${on} / 3`); objective(g, L); if (on >= 3) open(); } }); }
      else { const lan = B.MeshBuilder.CreateBox('goalLantern', { width: 0.4, height: 0.6, depth: 0.4 }, G.scene); lan.position.set(x, y + 1.8, z); lan.material = glowMat('lanOff', '#4a3a2a', 0.5); lan.parent = w.root; const po = B.MeshBuilder.CreateCylinder('lanPost', { height: 1.6, diameter: 0.12 }, G.scene); po.position.set(x, y + 0.8, z); po.material = pbr('iron'); po.parent = w.root; w.addCircle(x, z, 0.2);
        g.addInteract('lantern' + k, V3(x, y, z), 'Light the lantern', () => { g.removeInteract('lantern' + k); lan.material = glowMat('lanOn', L.R.accent, 2.4); on++; Audio.sfx('bell'); UI.toast(`Lantern ${on} / 3`); objective(g, L); if (on >= 3) open(); }, { verb: 'Light' }); } }); }
  else if (L.obj === 'wisps') { const c = P.hub; const ws = []; for (let k = 0; k < 4 + Math.floor(L.i / 10); k++) { const a = k / 6 * 6.28; const e = new Enemy('wisp', V3(c.x + Math.cos(a) * 5, H(c.x, c.z), c.z + Math.sin(a) * 5), { aggro: 9, leash: 12, hpMul: L.d, dmgMul: L.d }); g.enemies.push(e); ws.push(e); }
    G0.progress = () => `${ws.filter(e => e.alive).length} wisps left`; w.updaters.push(() => { if (!G0.met && ws.every(e => !e.alive)) open(); }); }
  else if (L.obj === 'rescue') { const k = makeKitten(['#f2e6d8', '#2a2230', '#d88a4a', '#8a8a9a'][L.n % 4]); const kp = P.pocket.add(V3(P.side * 3, 0, 5)); k.position && k.position.set(kp.x, H(kp.x, kp.z), kp.z); if (k.root) { k.root.position.set(kp.x, H(kp.x, kp.z), kp.z); k.root.parent = w.root; } else k.parent = w.root;
    g.addInteract('kitten', kp, 'Pick up the lost kitten', () => { g.removeInteract('kitten'); (k.root || k).setEnabled(false); s.kittens = (s.kittens || 0) + 1; Audio.sfx('mana'); UI.say('THE CAT', '(The Cat purrs. The kitten curls up on your shoulder.)'); open(); }, { verb: 'Pick up' }); G0.progress = () => 'in the side pocket'; }
  else if (L.obj === 'race') { G0.met = true; w.exit.setOpen(true); let t = 0, on = false, best = 0; const lim = 70 + L.n * 0.05; G0.progress = () => on ? `${Math.max(0, lim - t).toFixed(0)} s` : 'start at the fork';
    w.updaters.push(dt => { const p = g.player.pos; if (!on && !best && p.z > P.fork.z) { on = true; t = 0; UI.toast(`Race the light: ${lim.toFixed(0)} s`); } if (on) { t += dt; if (t > lim) { on = false; best = -1; UI.toast('Too slow this time. No penalty.'); } if (Math.hypot(p.x - P.exit.x, p.z - P.exit.z) < 4) { on = false; best = 1; s.syn += 3; Audio.sfx('coin'); UI.toast('✦ Beat the light: +3 SYN'); } } }); }
  else if (L.obj === 'rhythm') { const c = P.hub; const n = L.n <= 10 ? 3 : Math.min(6, 3 + Math.floor(L.i / 14)); const bells = []; const order = Array.from({ length: n }, (_, k) => k).sort(() => r2(L.n) - 0.5); let step = 0;
    for (let k = 0; k < n; k++) { const a = k / n * 6.28; const x = c.x + Math.cos(a) * 4, z = c.z + Math.sin(a) * 4, y = H(x, z); const post = B.MeshBuilder.CreateBox('bellPost', { width: 0.16, height: 2.6, depth: 0.16 }, G.scene); post.position.set(x, y + 1.3, z); post.material = pbr('houseWoodDark', { color: '#3a2a20' }); post.parent = w.root; w.addCircle(x, z, 0.2);
      const bell = B.MeshBuilder.CreateCylinder('bell', { height: 0.5, diameterTop: 0.16, diameterBottom: 0.55, tessellation: 18 }, G.scene); bell.position.set(x, y + 2.3, z); bell.material = pbr('bellGold', { color: '#ffcf5a', metal: 1, rough: 0.2 }); bell.parent = w.root; bell.metadata = { dynamic: true }; bells.push({ bell, pos: V3(x, y + 2.3, z) }); }
    const show = async () => { for (const k of order) { FX.ring(bells[k].pos, 1.2, L.R.accent, 0.6); FX.notes(bells[k].pos, 4); Audio.sfx('bell'); await wait(650); } };
    bells.forEach((b, k) => g.targets.push({ pos: b.pos.subtract(V3(0, 0.6, 0)), h: 0.6, r: 0.5, onHit: () => { if (G0.met) return 'ok'; b.bell.rotation.z = 0.4; setTimeout(() => b.bell.rotation.z = 0, 200); Audio.sfx('bell');
      if (order[step] === k) { step++; FX.notes(b.pos, 3); if (step >= n) open(); } else { step = 0; UI.toast('Not that one. The Cat shows you again.'); show(); } return 'ok'; } }));
    let shown = false; w.updaters.push(() => { if (!shown && Math.hypot(g.player.pos.x - c.x, g.player.pos.z - c.z) < 9) { shown = true; UI.toast('Watch the order, then ring them'); show(); } }); G0.progress = () => `${step} / ${n}`; }
  else if (L.obj === 'guardian' || L.obj === 'boss') { G0.progress = () => 'in the arena'; armBoss(g, L); }
  if (L.kind !== 'level' && S.done[L.n]) { g.removeInteract('boss'); G0.met = true; w.exit.setOpen(true); }
  if (G0.met) w.exit.setOpen(true);
}
function armBoss(g, L) { const P = g.world.layout; g.removeInteract('boss');
  g.story.r1BossReset = () => { if (g._guardian) { g._guardian.dispose(); g._guardian = null; } if (g.actors.DRAGON) g.actors.DRAGON.setEnabled(false); if (g._mirror) g._mirror.setEnabled(false); if (L.obj === 'boss' && L.n !== 369) { g.actors.SHADOW_MAN.setEnabled(false); } armBoss(g, L); objective(g, L); };
  if (L.obj === 'guardian') g.addInteract('boss', P.arena, 'Face the guardian', () => startGuardian(g, L), { verb: 'Face', r: 7 });
  else g.addInteract('boss', P.arena, L.n === 369 ? (g.s.flags.mirrorDone ? 'Face the Purple Dragon' : 'Face The Mirror') : 'Face Shadow Man', () => L.n === 369 ? finale(g, L) : startRealmBoss(g, L), { verb: 'Face', r: 7 }); }
const r2 = n => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };

function objective(g, L) {
  const w = g.world, G0 = w.goal; const head = `${L.R.name.toUpperCase()} · LEVEL ${L.i} / 41`;
  if (L.secret) { UI.objective(G0.text, 'SECRET · ' + L.name.toUpperCase()); return; }
  // required quests (2026-12-09): the exit opens only when the goal AND every extra quest are done
  const all = !!G0.met && levelQuestsDone(w); const want = all || (lv(g.s).done[L.n] && L.kind !== 'level');
  if (w._exitOpen !== want) { w._exitOpen = want; w.exit.setOpen(!!want); }
  const cur = renderLevelTracker(g, L, head);
  if (cur && cur.id !== 'goal' && cur.marker) { g.setMarker(cur.marker()); return; }
  if (L.obj === 'boss' || L.obj === 'guardian') { g.setMarker(lv(g.s).done[L.n] && all ? w.layout.exit : w.layout.arena); return; }
  g.setMarker(G0.met ? w.layout.exit : w.layout.hub);
}
async function tryExit(g, L) { if (!g.world.goal.met || !levelQuestsDone(g.world)) { const left = (g.world.quests || []).filter(q => !q.done()).map(q => q.t()).join(' · ');
  // store Skeleton Key (gear.js, PROPOSED reading of "opens one locked gate"): goal done, only extra required quests left
  if (left && g.world.goal.met && g.s.keys > 0 && !L.secret) { g.s.keys--; g.world.exit.setOpen(true); g.world._exitOpen = true; Audio.sfx('chest'); UI.toast(`🗝 Skeleton Key: the portal opens (${g.s.keys} left)`, 3200); g.save(); await completeLevel(g, L); return; }
  if (left) { UI.toast('The portal is still closed. Required: ' + left + (g.s.keys > 0 && !g.world.goal.met ? ' (a Skeleton Key works once the goal is done)' : '')); objective(g, L); return; } }
  if (!g.world.goal.met || !g.world.exit.open) { UI.toast('The portal is still closed. ' + L.objText); objective(g, L); return; } await completeLevel(g, L); }

// ---------------- Level 0 revisit: the Enchanted Meadow from the Pink Whale (2026-12-09, PROPOSED for the owner) ----------------
// Saves that finished training had no way back to the meadow (its 18 broken hearts, the Underground, the range, the Merchant),
// and the finale needs every placed heart (hearts.js). The visit frees the current level first (teardown), then builds ONE
// meadow with the same buildMeadow() + story.setupMeadow() path as a new game (Underground included), marked as a visit:
// no lessons, no Girl, no day/night, and a save made here stores the spot he left (a reload continues in that level).
// Leaving (the beacon at the start, the portal stones or the Pink Whale map) goes through enterLevel(), whose teardown
// disposes the meadow world (World.dispose frees its meshes, cave and per-world quest hooks).
async function enterMeadow(g) {
  const s = g.s, S = lv(s); if (!s.trainingDone) { UI.toast('The meadow is where you are.'); return false; }
  if (g.world && g.world.name === 'meadow') { UI.toast('You are already in the Enchanted Meadow.'); return false; }
  g.save(); const ret = { pos: s.pos ? Object.assign({}, s.pos) : null, checkpoint: s.checkpoint ? Object.assign({}, s.checkpoint) : null, area: s.area };
  UI.fade(true); await wait(500);
  teardown(g); const track = snapNew();
  const { buildMeadow, P: MP } = await import('./meadow.js');
  g.world = await buildMeadow(); const w = g.world; w.visitRet = ret; w.trackNew = track; w._noCycle = true; s.checkpoint = null;
  const st = g.story; st.lesson = null; st.girl.mode = 'idle'; st.girl.a.setEnabled(false); st.sm.a.setEnabled(false); st.smoke && st.smoke.stop();
  st.setupMeadow(); g.removeInteract('portalSealed'); setTimeout(scopeAllLights, 50); freezeStaticMaterials();
  w.setPortal && w.setPortal('purple'); if (w.portalParticles) w.portalParticles.emitRate = 60;
  const sp = MP.start; g.player.teleport(V3(sp.x, w.groundAt(sp.x, sp.z), sp.z), 0); g.cam.recenter(g.player.yaw);
  const cat = st.cat; cat.place(sp.add(V3(1.2, 0, -1))); cat.mode = 'follow'; g.companions = [cat];
  // the way back: a Pink Whale beacon beside the start and the portal stones both open the world map
  const bp = sp.add(V3(-2.4, 0, 1.5)), by = w.groundAt(bp.x, bp.z); const bc = B.MeshBuilder.CreateCylinder('whaleBeacon', { height: 0.2, diameter: 1.4, tessellation: 24 }, G.scene); bc.position.set(bp.x, by + 0.1, bp.z); bc.material = glowMat('whaleBeacon', '#ff8ad8', 1.4); bc.parent = w.root;
  g.addInteract('whale', bp, whaleUnlocked(g) ? 'Board the Pink Whale' : 'Call the Pink Whale (world map)', () => whaleUnlocked(g) ? boardWhale(g) : openWorldMap(), { verb: whaleUnlocked(g) ? 'Board' : 'Call', r: 2.4 });
  g.addInteract('meadowPortal', MP.portal, 'Step through the portal (Pink Whale map)', () => openWorldMap(), { verb: 'Enter', r: 4.5 });
  g.mmPoints = [{ pos: MP.merchant, col: '#ffcf5a' }, { pos: MP.portal, col: '#c04dff', r: 5 }, { pos: bp, col: '#ff8ad8', r: 4 }];
  const hs = heartStatus(s), left = hs.missing.find(m => m.key === 'meadow');
  UI.showHud(true); UI.fade(false); UI.updateHud();
  UI.objective(left ? `Broken hearts still here: ${left.left}. The Pink Whale beacon by the start takes you back.` : 'Every heart here is found. The Pink Whale beacon by the start takes you back.', 'ENCHANTED MEADOW · LEVEL 0');
  g.setMarker(null); await UI.card(`<small>Level 0 · a visit</small><h2>THE ENCHANTED MEADOW</h2><p>${left ? `${left.left} broken heart${left.left > 1 ? 's' : ''} still here.` : 'Home. Quiet now.'}</p>`, 2400);
  if (Input.device === 'kbm') Input.requestLock(); UI.applyTouchVisibility(); g.refreshContext && g.refreshContext(); return true;
}

// ---------------- secret levels (Trailer Park 1001 -> Fresno 1002 -> wake on the Pink Whale) ----------------
async function completeSecret(g, L) { const S = lv(g.s); S.done[L.n] = 1; g.save(); if (L.n === 1003) return; if (L.n === 1001) return enterLevel(1002, false); S.cur = Math.max(3, S.max || 3); g.save(); openWorldMap(); }
async function wakeOnWhale(g) { const W = await actor(g, 'WHALE', 'WHALE'); const p = g.player.pos; const y = g.world.groundAt(p.x, p.z);
  W.setEnabled(true); W.setPos(p.x - 6, y + 8, p.z + 14); W.setYaw(Math.PI / 2);
  await new Cutscene(g, [{ cam: { pos: [p.x + 6, y + 14, p.z - 4], look: [p.x - 6, y + 9, p.z + 14], pos2: [p.x + 2, y + 12, p.z + 2] }, dur: 4.2, line: ['', 'He wakes up on the Pink Whale.'] }]).run(); W.setEnabled(false); }

// ---------------- completion ----------------
async function completeLevel(g, L) {
  if (g._daily && await dailyDone(g, L)) return;   // README 199: the daily challenge never changes story progress
  const s = g.s, S = lv(s); const first = !S.done[L.n]; S.done[L.n] = 1; g.removeInteract('exit');
  if (first) { const syn = 2 + Math.floor(L.n / 25); s.syn += syn; g.addXP(10 + Math.floor(L.n / 8)); }
  const got = Object.keys(s.collected).filter(k => k.startsWith(`L${L.n}_`)).length;
  // README 6.10 stars per level (README 184, Hark design, owner may change): every broken heart here · the Cat never knocked out here · par time
  const par = Math.round(150 + L.n * 0.9), took = (G.time || 0) - (g.world._t0 || 0); const st = [got >= L.hearts, !(g.world._catKO), took <= par];
  S.stars = S.stars || {}; const nst = st.filter(Boolean).length; S.stars[L.n] = Math.max(S.stars[L.n] || 0, nst); const tot = Object.values(S.stars).reduce((a, b) => a + b, 0);
  await UI.card(`<small>Level complete · ${L.R.name} · ${L.i} / 41</small><h2>${L.name.toUpperCase()}</h2><p style="font-size:1.4em;letter-spacing:.2em;color:#ffcf5a">${st.map(x => x ? '\u2605' : '\u2606').join('')}</p><p><small>${st[0] ? '\u2605' : '\u2606'} hearts ${got} / ${L.hearts} \u00b7 ${st[1] ? '\u2605' : '\u2606'} the Cat stayed up \u00b7 ${st[2] ? '\u2605' : '\u2606'} par ${Math.floor(par / 60)}:${String(par % 60).padStart(2, '0')} (${Math.floor(took / 60)}:${String(Math.floor(took % 60)).padStart(2, '0')}) \u00b7 stars ${tot} / 1101</small></p><p>"${L.R.lessons[(L.i) % L.R.lessons.length]}"</p>`, 3600);
  if (L.whale && !S.whale) { await whaleCutscene(g); S.whale = 1; } if (L.whale) S.whaleReal = 1;
  if (L.n >= TOTAL_LEVELS) return;
  S.max = Math.max(S.max, L.n + 1); g.save();
  const ok = await enterLevel(L.n + 1, false);
  if (ok === false) g.addInteract('exit', g.world.layout.exit, 'Step through the portal', () => tryExit(g, L), { verb: 'Enter', r: 3.2 });   // gated: grind, then try again
}

// ---------------- Pink Whale (README 3.6 / 5.4) ----------------
async function whaleCutscene(g) {
  const W = await actor(g, 'WHALE', 'WHALE'); const p = g.player.pos; const y = g.world.groundAt(p.x, p.z);
  W.setEnabled(true); W.setPos(p.x - 30, y + 24, p.z + 40); W.setYaw(Math.PI / 2);
  await new Cutscene(g, [
    { cam: { pos: [p.x + 4, y + 2, p.z - 6], look: [p.x - 20, y + 20, p.z + 40], pos2: [p.x + 2, y + 1.6, p.z - 4] }, dur: 4, line: ['', 'A giant, gentle, ancient pink whale swims up out of the sky above him.'], tick: (dt, t) => W.setPos(p.x - 30 + t * 6, y + 24 - t * 2, p.z + 40) },
    { cam: { pos: [p.x + 10, y + 12, p.z + 10], look: [p.x, y + 18, p.z + 30] }, dur: 4, line: ['', 'From now on she is his home base and his airship. She can take him back to any level he has unlocked, so nothing is ever lost for good.'] },
  ]).run();
  W.setEnabled(false); UI.toast('The Pink Whale joined you. Board her at the beacon at the start of any level: rest, trade, forge, and steer her to any level you have reached.', 5200);
}
function placeWhale(g, w, P) {
  const p = P.whaleCall; const y = w.groundAt(p.x, p.z);
  actor(g, 'WHALE', 'WHALE').then(W => { if (g.world !== w) return; W.setEnabled(true); W.setPos(p.x - 12, y + 26, p.z + 30); W.setYaw(Math.PI / 2); w.updaters.push(dt => { const t = performance.now() / 1000; if (g._whaleHub) return; W.setPos(p.x - 12 + Math.sin(t * 0.1) * 8, y + 26 + Math.sin(t * 0.5) * 0.8, p.z + 30); }); });
  const bc = B.MeshBuilder.CreateCylinder('whaleBeacon', { height: 0.2, diameter: 1.4, tessellation: 24 }, G.scene); bc.position.set(p.x, y + 0.1, p.z); bc.material = glowMat('whaleBeacon', '#ff8ad8', 1.4); bc.parent = w.root;
  g.addInteract('whale', p, 'Board the Pink Whale', () => boardWhale(g), { verb: 'Board', r: 2.4 });   // README 170: the hub (control station = the map)
}
// the real Pink Whale: met at Level 15 (whaleCutscene), or ROSIE / master unlock / LEVELSELECT. A secret level (Trailer Park / Fresno) no longer counts.
export function whaleUnlocked(g) { const S = lv(g.s), C = Store.codes || {}; return !!((S.whale && (S.max >= 15 || S.whaleReal || C.master)) || (g.cheats && g.cheats.LEVELSELECT) || C.master || (g.s.flags && g.s.flags.allLevels)); }
export function openWorldMap() {
  const g = game, s = g.s, S = lv(s);
  // owner 2026-12-12 5:35 AM PT: "if rosie or fresno cheat codes are entered before level 15, the pink whale/world map unlocks - fresno
  // just unlocks you being able to go to fresno - rosie unlocks all levels for pink whale". The full map (realm tabs + level list) needs
  // the real whale (Level 15, or ROSIE / master / level select). Before that, FRESNO / ICE CREAM / TRAILERPARK only open a small
  // secret-trips box with just those destinations.
  const whaleOpen = whaleUnlocked(g);
  const fresnoOpen = !!(g.cheats && g.cheats.FRESNO) || Store.codes.unlocked.includes('GOLDENTICKET') || Store.codes.unlocked.includes('FRESNO') || Store.codes.unlocked.includes('ICECREAM') || !!(lv(g.s).done && lv(g.s).done[1001]); // owner 2026-12-07 6:00 PM PT: cheat FRESNO unlocks the map
  const headOpen = Store.codes.unlocked.includes('HEADLINER') || Store.codes.unlocked.includes('GOLDENTICKET');   // the Hidden Concert Stage (owner log 158)
  const headBtn = headOpen ? `<button class="btn" data-secret="1003">🎤 Secret: The Hidden Concert Stage</button>` : '';
  const dreamBtns = ['CLOUDKINGDOM', 'GIANTGARDEN', 'CRYSTALSYMPHONY', 'SWEETKINGDOM', 'MUSICALDIMENSIONS', 'KITTENSANCTUARY'].filter(k => Store.codes.unlocked.includes(k) || Store.codes.unlocked.includes('GOLDENTICKET') || dreamOpened(g.s, k)).map(k => { const T = DREAMS[k]; return `<button class="btn" data-dream="${k}">${T.icon} Secret: ${T.name}${g.s.flags && g.s.flags['dw_' + T.id] ? ' ✓' : ''}</button>`; }).join('');   // README 167
  const encOpen = Store.codes.unlocked.includes('ENCORE') && !!(s.flags && s.flags.finished);   // ENCORE: replay the final performance (after the ending)
  const encBtn = encOpen ? `<button class="btn" data-encore="1">🎤 Encore: the final concert</button>` : '';
  if (!whaleOpen) {
    const trips = headBtn + dreamBtns + (trailerUnlocked(g) ? `<button class="btn" data-secret="1001">🐾 Secret: The Trailer Park</button>` : '') + (fresnoOpen ? `<button class="btn" data-secret="1002">🎄 Secret: Christmas Tree Lane, Fresno</button>` : '');
    if (!trips) { UI.toast('The Pink Whale joins you after Level 15.'); return; }
    g.paused = true; Input.uiOpen = true; const close0 = () => { UI.closeModal(); g.paused = false; Input.uiOpen = false; };
    UI.openModal(`<h2>SECRET TRIP</h2><p>The Pink Whale joins you after Level 15. A code opened this trip for you:</p><div class="row" id="wmSecretOnly" style="flex-wrap:wrap;gap:6px">${trips}</div>`, () => close0());
    document.querySelectorAll('[data-secret]').forEach(b => b.onclick = () => { close0(); enterLevel(+b.dataset.secret || 1001, false); }); document.querySelectorAll('[data-dream]').forEach(b => b.onclick = () => { close0(); import('./dreamworlds.js').then(m => m.openDreamWorld(g, b.dataset.dream)); }); return;
  }
  g.paused = true; Input.uiOpen = true;
  const realmTabs = REALMS.map(R => `<button class="btn ${R.id === Math.ceil(Math.max(3, S.cur) / 41) ? 'primary' : ''}" data-realm="${R.id}">${R.id}. ${R.name}</button>`).join('');
  const mh = heartStatus(s).missing.find(m => m.key === 'meadow');
  const meadowBtn = s.trainingDone ? `<button class="btn" data-meadow="1" title="Training grounds, the Underground, the range">🌸 Enchanted Meadow (Level 0)${mh ? ' 💔' : ''}</button>` : '';   // 2026-12-09 revisit (PROPOSED)
  const secretBtn = meadowBtn + headBtn + dreamBtns + encBtn + (trailerUnlocked(g) ? `<button class="btn" data-secret="1001">🐾 Secret: The Trailer Park</button>` : '') + (fresnoOpen ? `<button class="btn" data-secret="1002">🎄 Secret: Christmas Tree Lane, Fresno</button>` : '');
  UI.openModal(`<h2>THE PINK WHALE</h2><p>Where to? Any level you have unlocked. Hearts you missed are marked.</p><div class="row" style="flex-wrap:wrap;gap:6px">${realmTabs}${secretBtn}</div><div id="wmLevels" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px;max-height:48vh;overflow:auto"></div>`, () => close());
  const close = () => { UI.closeModal(); g.paused = false; Input.uiOpen = false; };
  const show = rid => { const box = document.getElementById('wmLevels'); const a = (rid - 1) * 41 + 1; let h = '';
    for (let n = a; n < a + 41; n++) { const L = levelSpec(n); const open = n <= Math.max(S.max || 3, 3) || (n <= 2); const got = Object.keys(s.collected).filter(k => k.startsWith(`L${n}_`)).length; const miss = n > 2 && got < L.hearts;
      h += `<button class="btn" ${open ? '' : 'disabled'} data-go="${n}" title="${L.name}" style="min-width:54px">${n}${L.kind === 'boss' ? ' ★' : L.kind === 'guardian' ? ' ◆' : ''}${open && miss ? ' 💔' : ''}${S.done[n] ? ' ✓' : ''}</button>`; }
    box.innerHTML = h; box.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { close(); enterLevel(+b.dataset.go, false); }); };
  document.querySelectorAll('[data-meadow]').forEach(b => b.onclick = () => { close(); enterMeadow(g); });
  document.querySelectorAll('[data-encore]').forEach(b => b.onclick = () => { close(); g._encore = 1; enterLevel(1003, false); });
  document.querySelectorAll('[data-secret]').forEach(b => b.onclick = () => { close(); enterLevel(+b.dataset.secret || 1001, false); });
  document.querySelectorAll('[data-dream]').forEach(b => b.onclick = () => { close(); import('./dreamworlds.js').then(m => m.openDreamWorld(g, b.dataset.dream)); });
  document.querySelectorAll('[data-realm]').forEach(b => b.onclick = () => show(+b.dataset.realm)); show(Math.min(9, Math.ceil(Math.max(3, S.cur) / 41)));
}

// ---------------- travelers, Keeper, Shardwright ----------------
function travelerQuest(g, L, w, P) {
  const s = g.s, S = lv(s), R = L.R; const [who, what] = R.traveler; const key = 't' + L.n; const st = S.travel[key] || 0; // 0 new, 1 searching, 2 done
  const tv = makeHooded('traveler', '#5a3a2a'); tv.root.position.set(P.traveler.x, w.groundAt(P.traveler.x, P.traveler.z), P.traveler.z); tv.root.rotation.y = Math.PI; tv.root.parent = w.root; w.addCircle(P.traveler.x, P.traveler.z, 0.45);
  const mark = B.MeshBuilder.CreatePlane('travMark', { size: 0.6 }, G.scene); mark.billboardMode = 7; mark.position.set(P.traveler.x, w.groundAt(P.traveler.x, P.traveler.z) + 2.4, P.traveler.z); mark.parent = w.root; mark.material = glowMat('travMark', '#ffcf5a', 2); mark.setEnabled(st < 2);
  const items = []; const r = mulberry(L.n * 3);
  const spawnItems = () => { for (let k = 0; k < 5; k++) { const id = `it${L.n}_${k}`; if (S.items[id]) continue; const poly = w.layout.paths[1 + (k % 4)]; const q = poly[1 + Math.floor(r() * (poly.length - 2))]; const x = q[0] + (r() - 0.5) * 6, z = q[1] + (r() - 0.5) * 6;
    const m = B.MeshBuilder.CreateSphere('lostItem', { diameter: 0.3, segments: 8 }, G.scene); m.position.set(x, w.groundAt(x, z) + 0.4, z); m.material = glowMat('lostItem' + R.id, R.accent, 1.8); m.parent = w.root; items.push(m);
    w.updaters.push(dt => { if (!m.isEnabled()) return; m.rotation.y += dt * 2; const p = g.player.pos; if (Math.hypot(p.x - m.position.x, p.z - m.position.z) < 1.1) { m.setEnabled(false); S.items[id] = 1; Audio.sfx('pickup'); const c = Object.keys(S.items).filter(k => k.startsWith(`it${L.n}_`)).length; UI.toast(`${what}: ${c} / 5`); } }); } };
  if (st === 1) spawnItems();
  g.addInteract('traveler', P.traveler, `Talk to ${who}`, () => { const c = Object.keys(S.items).filter(k => k.startsWith(`it${L.n}_`)).length; const cur = S.travel[key] || 0;
    if (cur === 0) { UI.say(who.toUpperCase(), `Oh! A kind face. I hope it's a kind face. (${who} lost ${what}: five of them, somewhere on this level.)`); S.travel[key] = 1; spawnItems(); g.save(); }
    else if (cur === 1 && c >= 5) { UI.say(who.toUpperCase(), 'You came back. People don\'t always come back. Thank you, truly.'); S.travel[key] = 2; s.syn += 5; g.addXP(15); mark.setEnabled(false); Audio.sfx('coin'); UI.toast('+5 SYN'); g.save(); }
    else if (cur === 1) UI.say(who.toUpperCase(), `(${c} / 5 ${what} found.)`);
    else UI.say(who.toUpperCase(), 'You came back. People don\'t always come back. Thank you, truly.'); }, { verb: 'Talk' });
}
// The Keeper + The Shardwright (owner descriptions 2026-12-09 10:56 PM PT, README 4.x / 14 q4). Lines in quotes are the owner's own
// words where he gave them; the rest is staging. Mechanics marked PROPOSED are Hark's reading of his "gameplay purpose" lists.
function hiddenCache(g, L, w, at, id, mat, o = {}) { // a glowing path to a small cache. o.end: where it ends; o.fake: the path leads nowhere (Keeper misdirection); o.changed: Shardwright's "a little changed" reward
  const S = lv(g.s); if (S[id]) return; const end = o.end || at.add(V3(L.n % 2 ? 9 : -9, 0, 6)); const stones = [];
  for (let k = 1; k <= 6; k++) { const p = B.Vector3.Lerp(at, end, k / 7); const m = B.MeshBuilder.CreateCylinder('revealStone', { height: 0.12, diameter: 0.9, tessellation: 12 }, G.scene); m.position.set(p.x, w.groundAt(p.x, p.z) + 0.06, p.z); m.material = mat; m.parent = w.root; stones.push(m); }
  if (o.fake) { // PROPOSED: the Keeper "sometimes deliberately sends him in the wrong direction": this path ends at nothing
    g.addInteract(id, end, 'Search where the light ends', () => { g.removeInteract(id); S[id] = 1; stones.forEach(m => m.setEnabled(false)); UI.say('', '(Nothing. The golden particles go out one by one. Somewhere behind you, one golden eye is still watching.)'); g.save(); }, { verb: 'Search' });
    return; }
  const c = B.MeshBuilder.CreateBox('cache', { size: 0.7 }, G.scene); c.position.set(end.x, w.groundAt(end.x, end.z) + 0.35, end.z); c.material = mat; c.parent = w.root;
  g.addInteract(id, end, 'Open the hidden cache', () => { g.removeInteract(id); S[id] = 1; c.setEnabled(false); let syn = 4 + Math.floor(L.n / 40);
    if (o.changed) { // PROPOSED: "he cannot restore something without changing it slightly": the cache is mended, but never quite what it was
      const r = mulberry(L.n * 7 + 3)(); if (r < 0.34) { g.s.mpotions = (g.s.mpotions || 0) + 1; g.s.syn += syn; Audio.sfx('chest'); UI.toast(`Mended cache: +${syn} SYN · a Mana Potion where a Heart Potion used to be`); }
      else if (r < 0.67) { syn = Math.round(syn * 1.5); g.s.syn += syn; Audio.sfx('chest'); UI.toast(`Mended cache: +${syn} SYN (more than there was) · no potion`); }
      else { g.s.syn += syn; g.s.potions++; g.s.brokenBank = (g.s.brokenBank || 0) + 1; Audio.sfx('chest'); UI.toast(`Mended cache: +${syn} SYN · +1 Heart Potion · a cracked heart that wasn't there before`); }
    } else { g.s.syn += syn; g.s.potions++; Audio.sfx('chest'); UI.toast(`Hidden cache: +${syn} SYN · +1 Heart Potion`); }
    UI.updateHud(); g.save(); }, { verb: 'Open' });
}
const dirWord = (from, to) => { const a = Math.atan2(to.x - from.x, to.z - from.z); return ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8]; };
// README 176 (Hark design, owner may change): the portal the Keeper (golden, from his lantern) or the Shardwright (icy, a mended crack) opens to
// this realm's README 5.5 secret world. Stepping through opens the world for good (flags.dreamOpen_<id>) and enters it (dreamworlds.js).
function dreamPortal(g, L, w, at, key, guide) {
  const T = DREAMS[key], gold = guide === 'keeper'; const p = at.add(V3(gold ? -2.6 : 2.6, 0, -2.2)); const y0 = w.groundAt(p.x, p.z);
  const ring = B.MeshBuilder.CreateTorus('dreamPortal_' + T.id, { diameter: 2.4, thickness: 0.14, tessellation: 32 }, G.scene); ring.rotation.x = Math.PI / 2; ring.position.set(p.x, y0 + 1.4, p.z); ring.material = glowMat(gold ? 'dreamPortalG' : 'dreamPortalI', gold ? '#ffd36a' : '#a8e8ff', 1.5); ring.parent = w.root; ring.isPickable = false;
  const disc = B.MeshBuilder.CreateDisc('dreamPortalIn_' + T.id, { radius: 1.08, tessellation: 32 }, G.scene); disc.position.copyFrom(ring.position); disc.billboardMode = 2; disc.material = glowMat('dreamPortalIn_' + T.id, T.accent, 0.9); disc.material.alpha = 0.6; disc.parent = w.root; disc.isPickable = false;
  w.updaters.push(dt => { ring.rotation.z += dt * (gold ? 0.5 : -0.7); });
  g.addInteract('dreamPortal', p, `${T.icon} Step into ${T.name}`, () => { g.s.flags = g.s.flags || {}; const first = !g.s.flags['dreamOpen_' + T.id]; g.s.flags['dreamOpen_' + T.id] = 1; g.save();
    if (first) UI.toast(`${T.icon} ${T.name} is open on the Pink Whale map now.`); FX.ring(g.player.pos, 2.4, gold ? '#ffd36a' : '#a8e8ff', 0.5); Audio.sfx('portal');
    import('./dreamworlds.js').then(m => m.openDreamWorld(g, key)); }, { verb: 'Enter', r: 2 });
  return ring;
}
function placeKeeper(g, L, w, P) {
  // THE KEEPER (owner): tall, cloaked, masked, one glowing golden eye, an antique golden lantern holding a tiny galaxy. "The lantern
  // doesn't contain light. It contains memories." Reveals hidden passages, unlocks forgotten memories, gives cryptic clues, opens portals,
  // knows about the girl in the yellow dress and refuses to explain. Never tells the whole truth; not a villain: players should wonder.
  actor(g, 'KEEPER', 'THE_KEEPER').then(k => { if (g.world !== w) return; k.setEnabled(true); k.setPos(P.keeper.x, w.groundAt(P.keeper.x, P.keeper.z), P.keeper.z); k.setYaw(Math.PI * 0.8);
    w.particles('keeperMotes', { emitter: k.pivot.position.add(V3(0.6, 1.2, 0.4)), box: [0.3, 0.3, 0.3], cap: 60, rate: 12, c1: '#ffd36aff', c2: '#fff0b0ff', minSize: 0.03, maxSize: 0.08, life: [1, 2.5], gravity: V3(0, -0.3, 0) }); });
  const id = 'keeper' + L.n, S = lv(g.s); let talks = S[id + 't'] || (S[id] ? 1 : 0);
  const lies = L.n % 3 === 0;   // PROPOSED: on every third Keeper level, one of his two paths is false and his clue points the wrong way
  const at = P.keeper; const endA = at.add(V3(L.n % 2 ? 9 : -9, 0, 6)), endB = at.add(V3(L.n % 2 ? -8 : 8, 0, -5));
  const gold = glowMat('keeperPath', '#ffd36a', 1.4);
  g.addInteract('keeper', P.keeper, 'Approach the cloaked figure', () => {
    if (talks === 0) { talks = 1; S[id + 't'] = 1; g.s.flags.keeperMemories = (g.s.flags.keeperMemories || 0) + 1;
      UI.say('THE KEEPER', '(He opens the golden lantern. It holds no light: it holds a memory. For a moment a piece of someone\'s past is visible inside it, then golden particles drift out and settle on the ground, marking a way that was not there before.)');
      if (lies) { const real = L.n % 2 ? endA : endB, fake = L.n % 2 ? endB : endA; hiddenCache(g, L, w, at, id, gold, { end: real }); hiddenCache(g, L, w, at, id + 'f', gold, { end: fake, fake: true }); }
      else hiddenCache(g, L, w, at, id, gold, { end: endA });
      g.save(); return; }
    if (talks === 1) { talks = 2; S[id + 't'] = 2; const exit = P.exit || P.arena; const truth = exit ? dirWord(at, exit) : 'ahead';
      const said = lies ? ({ north: 'south', south: 'north', east: 'west', west: 'east', 'north-east': 'south-west', 'south-west': 'north-east', 'north-west': 'south-east', 'south-east': 'north-west' })[truth] || truth : truth;
      UI.say('THE KEEPER', `(The golden eye turns ${said}. The way out lies that way, he seems to say. Or he wants you to believe it does.)` + (dreamK ? ' (The lantern flickers, as if a door were waiting inside it. Speak to him again.)' : '')); g.save(); return; }
    if (dreamK && !dreamP) { dreamP = dreamPortal(g, L, w, at, dreamK, 'keeper'); UI.say('THE KEEPER', `(He lifts the lantern higher. Inside it, instead of a memory, a door: ${DREAMS[dreamK].icon} ${DREAMS[dreamK].name}. The door steps out of the lantern and stands beside him, open.)`); return; }
    UI.say('THE KEEPER', '(You ask about the girl in the yellow dress. The golden eye closes. He knows, and he will not say.)'); }, { verb: 'Approach', r: 3 });
  const dreamK = dreamForGuide(L.R ? L.R.id - 1 : -1, 'keeper'); let dreamP = null; if (dreamK && dreamOpened(g.s, dreamK)) dreamP = dreamPortal(g, L, w, at, dreamK, 'keeper');
}
function placeShardwright(g, L, w, P) {
  // THE SHARDWRIGHT, Architect of Broken Worlds (owner): obsidian, translucent crystal and shattered glass, faceless with a crystalline core,
  // orbiting shards, fractured reflective robes, icy blue and silver, a fractured crystal staff, tiny galaxies in his fragments.
  // Reconstructs broken memories, reveals hidden pathways, opens portals between fractured dimensions. "He cannot restore something
  // without changing it slightly." His question: "If you could put something broken back together, would it ever be the same again?"
  actor(g, 'SHARDWRIGHT', 'THE_SHARDWRIGHT').then(k => { if (g.world !== w) return; k.setEnabled(true); k.setPos(P.shard.x, w.groundAt(P.shard.x, P.shard.z), P.shard.z); k.setYaw(-Math.PI * 0.8);
    w.particles('shardMotes', { emitter: k.pivot.position.add(V3(0, 1.4, 0)), box: [0.7, 0.9, 0.7], cap: 50, rate: 10, c1: '#a8e8ffff', c2: '#e8f4ffff', minSize: 0.03, maxSize: 0.09, life: [1.5, 3], gravity: V3(0, 0.05, 0) }); });
  const id = 'shard' + L.n, S = lv(g.s); let talks = S[id + 't'] || (S[id] ? 1 : 0); const ice = glowMat('shardPath', '#a8e8ff', 1.4);
  // PROPOSED: a refraction portal between fractured dimensions: a one-way shortcut to the exit (the exit still needs the level's quests)
  let portal = null; const openPortal = () => { if (portal || !P.exit) return; const at = P.shard.add(V3(L.n % 2 ? -3 : 3, 0, 2)); const y0 = w.groundAt(at.x, at.z);
    portal = B.MeshBuilder.CreateTorus('shardPortal', { diameter: 2.2, thickness: 0.12, tessellation: 32 }, G.scene); portal.rotation.x = Math.PI / 2; portal.position.set(at.x, y0 + 1.3, at.z); portal.material = ice; portal.parent = w.root;
    const disc = B.MeshBuilder.CreateDisc('shardPortalIn', { radius: 1.0, tessellation: 32 }, G.scene); disc.position.copyFrom(portal.position); disc.billboardMode = 2; disc.material = glowMat('shardPortalIn', '#d8f2ff', 0.9); disc.material.alpha = 0.55; disc.parent = w.root;
    w.updaters.push(dt => { portal.rotation.z += dt * 0.6; });
    g.addInteract('shardPortal', at, 'Step through the fractured portal', () => { const ex = P.exit; g.player.teleport(V3(ex.x, w.groundAt(ex.x, ex.z - 5), ex.z - 5)); FX.ring(g.player.pos, 2.4, '#a8e8ff', 0.5); Audio.sfx('portal'); UI.toast('The world refracts and folds. You come out somewhere else, almost where you meant to be.'); }, { verb: 'Enter', r: 2 }); };
  if (talks >= 2) openPortal();
  g.addInteract('shard', P.shard, 'Approach the glass figure', () => {
    if (talks === 0) { talks = 1; S[id + 't'] = 1; UI.say('THE SHARDWRIGHT', '(He raises the fractured crystal staff. A broken stretch of ground mends itself into a hidden path, almost as it was. Not quite.)'); hiddenCache(g, L, w, P.shard, id, ice, { changed: true }); g.save(); return; }
    if (talks === 1) { talks = 2; S[id + 't'] = 2; UI.say('THE SHARDWRIGHT', '(The orbiting shards align. Between them the air cracks like glass and opens onto another piece of this world.) If you could put something broken back together, would it ever be the same again?' + (dreamK ? ' (Another crack glitters behind him, not yet open. Speak to him again.)' : '')); openPortal(); g.save(); return; }
    if (dreamK && !dreamP) { dreamP = dreamPortal(g, L, w, P.shard, dreamK, 'shard'); UI.say('THE SHARDWRIGHT', `(He taps the staff once. A second crack opens, wider, and through it a broken world mends itself: ${DREAMS[dreamK].icon} ${DREAMS[dreamK].name}. Almost as it was. Not quite.)`); return; }
    UI.say('THE SHARDWRIGHT', '(The shards keep orbiting. Tiny galaxies turn inside them. He does not look up.)'); }, { verb: 'Approach', r: 3 });
  const dreamK = dreamForGuide(L.R ? L.R.id - 1 : -1, 'shard'); let dreamP = null; if (dreamK && dreamOpened(g.s, dreamK)) dreamP = dreamPortal(g, L, w, P.shard, dreamK, 'shard');
}

// ---------------- realm boss (level 41 of each realm): Shadow Man wearing one part of LIL SYNN (README 3.5, 7.2-7.4) ----------------
async function startRealmBoss(g, L) {
  const R = L.R, A = g.world.layout.arena, y = g.world.groundAt(A.x, A.z); g.removeInteract('boss');
  const sm = g.actors.SHADOW_MAN; sm.setEnabled(true); g.story.smoke && g.story.smoke.start();
  g.player.teleport(V3(A.x, y, A.z - 6), 0); sm.setPos(A.x, y, A.z + 4); sm.setYaw(Math.PI);
  await new Cutscene(g, [
    { cam: { pos: [A.x - 4, y + 2.2, A.z - 9], look: [A.x, y + 1.6, A.z + 2], pos2: [A.x - 2, y + 2, A.z - 7] }, dur: 2.4, line: ['', `SHADOW MAN · ${R.boss.toUpperCase()}`], act: () => g.world.barrier.setEnabled(true) },
    { cam: { pos: [A.x + 1.4, y + 2, A.z + 0.5], look: [A.x, y + 2, A.z + 4] }, line: ['SHADOW MAN', R.bossLines[0]], dof: 3.4 },
    { cam: { pos: [A.x - 1, y + 1.8, A.z - 3], look: [A.x, y + 1.5, A.z - 6] }, line: ['LIL SYNN', 'Where is she?'] },
    { cam: { pos: [A.x + 1.4, y + 2, A.z + 0.5], look: [A.x, y + 2, A.z + 4] }, line: ['SHADOW MAN', "Show me what you learned. Not how hard you hit: how you treat what's in front of you."] },
  ]).run();
  const hp = 60 * L.d; const boss = new ShadowBoss(g, sm, { center: A, name: `SHADOW MAN · ${R.boss.toUpperCase()}`, phases: R.phases, phaseHp: R.phases.map((_, k) => Math.round(hp * (1 + k * 0.15))), dmg: L.d > 1.8 ? 1 : 0.5, minion: L.R.mobs[0], minionHp: L.d * 0.6 });
  g.boss = boss; boss.onDefeated = () => realmBossWon(g, L); boss.begin(); g.story.sm.mode = 'boss'; g.story.sm.custom = () => 0;
}
async function realmBossWon(g, L) {
  try { arsenalRealmWin(g, L.R.id); } catch (e) {}   // README 198: a musical weapon per realm boss
  const R = L.R, sm = g.actors.SHADOW_MAN, p = sm.pivot.position;
  await new Cutscene(g, [
    { cam: { pos: [p.x + 2.4, p.y + 1.8, p.z - 2.4], look: [p.x, p.y + 1.4, p.z] }, dur: 2.2, line: ['', 'He kneels. The smoke settles.'] },
    { cam: { pos: [p.x + 1.6, p.y + 1.6, p.z - 1.8], look: [p.x, p.y + 1.2, p.z] }, line: ['SHADOW MAN', R.bossLines[1]], dof: 2.4 },
    { cam: { pos: [p.x - 3, p.y + 2.5, p.z - 4], look: [p.x, p.y + 1, p.z] }, dur: 3.4, line: ['', R.reveal], tick: (dt, t) => sm.pivot.scaling.setAll(Math.max(0.05, 1 - t / 3.4)), end: () => { sm.setEnabled(false); sm.pivot.scaling.setAll(1); g.story.smoke && g.story.smoke.stop(); } },
  ]).run();
  UI.toast(`Boss loot: ${R.loot}`, 3600); const s = g.s; s.loot = s.loot || {}; s.loot[R.loot] = 1; s.syn += 10; g.addXP(60);
  lv(s).done[L.n] = 1; g.world.exit.setOpen(true); g.world.goal.met = true; objective(g, L); g.save();
}

// README 206 (fix of README 183): the Sunken World guardian is an ally, not a fight (levels-data: L185 obj 'reach'), so the fragments lines in
// startGuardian (R.id 5) could never play. It now waits beside the arena; talking to it gives the same lines, the reward once (flags.sunkenFrag).
function sunkenGuardian(g, L, w, P) {
  if (!(L.kind === 'guardian' && L.realm === 5)) return; const A = P.arena || P.hub, x = A.x + 4, z = A.z - 4, y = w.groundAt(x, z);
  const gu = new ProcActor('guardian' + L.n, '#1f5f7a', L.R.accent, 2.2, 'beast'); g._guardian = gu; gu.setPos(x, y, z); gu.setYaw(-2.4);
  w.updaters.push(dt => { if (g._guardian === gu) { gu.update(dt); gu.faceTowards && gu.faceTowards(g.player.pos, 2, dt); } });
  const talk = async () => { const p = g.player.pos, cy = w.groundAt(p.x, p.z);
    await new Cutscene(g, [
      { cam: { pos: [x - 4, y + 2.6, z - 4], look: [x, y + 1.4, z], pos2: [x - 3, y + 2.2, z - 3] }, dur: 3, line: ['', 'The underwater guardian. Not corrupted, only old. It has been waiting for him.'] },
      { cam: { pos: [x - 2.4, y + 1.8, z - 2.6], look: [x, y + 1.5, z] }, line: ['THE UNDERWATER GUARDIAN', 'You came far, little singer. Listen. The shadow that walks ahead of you has been gathering fragments down here: old pieces of power, broken off long ago. He wears one in every world. I do not know why. I only know he is gentle with them.'] },
      { cam: { pos: [x + 1.5, cy + 1.8, z - 5.5], look: [p.x, cy + 1.5, p.z] }, line: ['LIL SYNN', 'Fragments of what?'] },
      { cam: { pos: [x - 2.4, y + 1.8, z - 2.6], look: [x, y + 1.5, z] }, line: ['THE UNDERWATER GUARDIAN', 'Ask him at the end. He will tell you then.'] },
    ]).run();
    if (!g.s.flags.sunkenFrag) { g.s.flags.sunkenFrag = 1; g.s.syn += 6; g.addXP(35); UI.toast('The underwater guardian told you about the fragments (+6 SYN)'); g.save(); } };
  g.addInteract('sunkenGuardian', V3(x, y, z), 'Talk to the underwater guardian', talk, { verb: 'Talk', r: 5 });
}

// ---------------- realm guardian (level 21 of each realm; README 5.3) ----------------
async function startGuardian(g, L) {
  const R = L.R, A = g.world.layout.arena; let y = g.world.groundAt(A.x, A.z); g.removeInteract('boss');
  // Shadow City (realm 4): "a chase, then a rooftop duel" (js/chase.js, owner log 158 part 4). The chase first, then the duel on a roof.
  let roof = null; if (R.id === 4) { await new Cutscene(g, [{ cam: { pos: [A.x - 5, y + 3, A.z - 10], look: [A.x, y + 1.5, A.z] }, dur: 3, line: ['', `${R.name}: ${R.guardian}. A shade driver tears off down the road.`] }]).run();
    const ch = await shadowChase(g, L); await new Cutscene(g, [{ cam: { pos: [ch.car.root.position.x + 5, y + 3, ch.car.root.position.z - 6], look: [ch.car.root.position.x, y + 1, ch.car.root.position.z] }, dur: 3, line: ['', 'The car spins out. The driver bails and runs for the rooftops.'] }]).run();
    ch.car.root.setEnabled(false); roof = buildRooftop(g.world, A); y = roof.top; }
  const kind = { 1: 'tree', 2: 'golem', 3: 'kite', 4: 'beast', 6: 'golem', 7: 'beast' }[R.id] || 'beast';
  const name = R.id === 4 ? 'THE SHADE DRIVER' : R.guardian.replace(/^the /, '').replace(/\(.*\)/, '').trim().toUpperCase();   // Shadow City's guardian text is a description ('a chase, then a rooftop duel'); the driver's name is PROPOSED
  const gu = new ProcActor('guardian' + L.n, R.ground.length ? '#' + R.ground.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('') : '#333', R.accent, 2.6, kind); g._guardian = gu;
  gu.setPos(A.x, y, A.z + 5); gu.setYaw(Math.PI); g.player.teleport(V3(A.x, y, A.z - 6), 0);
  await new Cutscene(g, [
    { cam: { pos: [A.x - 5, y + 3, A.z - 10], look: [A.x, y + 2, A.z + 4], pos2: [A.x - 3, y + 2.4, A.z - 8] }, dur: 3, line: ['', roof ? 'The rooftop. Corrupted by the gloom, it turns to face him.' : `${R.name}: ${R.guardian}. Corrupted by the gloom, it guards the way.`], act: () => { if (!roof) g.world.barrier.setEnabled(true); } },
    { cam: { pos: [A.x + 2, y + 1.8, A.z - 3], look: [A.x, y + 1.5, A.z - 6] }, line: ['LIL SYNN', 'Where is she?'] },
  ]).run();
  const atks = { 1: [['hands', 'orbs'], ['ring', 'hands', 'orbs']], 2: [['charge', 'hands'], ['ring', 'charge', 'hands']], 3: [['rain', 'fan'], ['sweep', 'rain', 'charge']], 4: [['charge', 'orbs'], ['sweep', 'charge', 'rain']], 6: [['hands', 'ring'], ['summon', 'hands', 'ring']], 7: [['rain', 'orbs'], ['sweep', 'rain', 'summon']] }[R.id] || [['orbs', 'fan'], ['ring', 'orbs']];
  const hp = 55 * L.d; const boss = new ShadowBoss(g, gu, { center: A, name, phases: atks, phaseHp: [hp, hp * 1.2], dmg: L.d > 1.8 ? 1 : 0.5, orbColor: R.accent, minion: R.mobs[0], minionHp: L.d * 0.5 });
  g.boss = boss; boss.onDefeated = async () => {
    await new Cutscene(g, [{ cam: { pos: [A.x + 4, y + 3, A.z - 4], look: [A.x, y + 1.5, A.z + 5] }, dur: 3, line: ['', 'The gloom lifts off it like smoke. What is left is gentle again, and it lets him pass.'], tick: (dt, t) => gu.pivot.scaling.setAll(Math.max(0.05, 1 - t / 3)), end: () => { gu.dispose(); g._guardian = null; } },
      // README 4.10 (README 182, Hark wording): the Sunken World guardian is the one who tells him about Shadow Man's fragments
      ...(R.id === 5 ? [{ cam: { pos: [A.x + 2, y + 1.8, A.z - 3], look: [A.x, y + 1.5, A.z + 3] }, line: ['THE UNDERWATER GUARDIAN', 'You fought well, little singer. Listen. The shadow that walks ahead of you has been gathering fragments down here: old pieces of power, broken off long ago. He wears one in every world. I do not know why. I only know he is gentle with them.'] }, { cam: { pos: [A.x - 2, y + 1.8, A.z - 4], look: [A.x, y + 1.5, A.z - 6] }, line: ['LIL SYNN', 'Fragments of what?'] }, { cam: { pos: [A.x + 2, y + 1.8, A.z - 3], look: [A.x, y + 1.5, A.z + 3] }, line: ['THE UNDERWATER GUARDIAN', 'Ask him at the end. He will tell you then.'] }] : [])]).run();
    if (roof) { roof.dispose(); roof = null; const gy = g.world.groundAt(A.x, A.z - 12); g.player.teleport(V3(A.x, gy, A.z - 12), 0); }   // back down to the street
    g.s.syn += 6; g.addXP(35); lv(g.s).done[L.n] = 1; g.world.exit.setOpen(true); g.world.goal.met = true; objective(g, L); g.save(); };
  boss.begin();
}

// ---------------- Level 369: the castle, The Mirror, the Purple Dragon, the reunion, the concert (README 3.8) ----------------
// Owner canon (docs/DECISIONS_2026-12-05.md owner confirmations 4:12-4:13 AM PT; README owner log row 37): he fights HIMSELF
// first (The Mirror), THEN the Purple Dragon at her castle (owner 2026-12-18: "Dragon is castle") as the last fight, then the reunion (bow returned), the Rescue You
// (Acoustic) concert and the credits. Both fights are real, playable boss fights. (2026-12-09 reorder; before this build the
// Dragon came first.) Save: flags.mirrorDone after the Mirror, flags.crownNecklace after the Dragon. An older save that beat
// the Dragon under the old order (crownNecklace, no mirrorDone) faces the Mirror next and then the Dragon again, so the
// last fight is always the Dragon.
async function finale(g, L) { g.removeInteract('boss'); return g.s.flags.mirrorDone ? startDragon(g, L) : startMirror(g, L); }
async function startMirror(g, L) {
  const s = g.s, w = g.world, A = w.layout.arena, y = w.groundAt(A.x, A.z); g.removeInteract('boss');
  // The Mirror: LIL SYNN's own shadow self (README 3.8). Last phase needs every broken heart.
  const M = g._mirror || (g._mirror = await (await import('./actors.js')).loadActor(Store.rosie ? 'GIRL' : 'LIL_SYNN')); M.setEnabled(true); if (!M._mirrorMat) { M._mirrorMat = 1; M.meshes.forEach(m => { if (m.material) { m.material = m.material.clone('mirrorMat'); m.material.albedoColor = new B.Color3(0.08, 0.04, 0.14); m.material.emissiveColor = new B.Color3(0.25, 0.05, 0.4); } }); }
  M.setPos(A.x, y, A.z + 5); M.setYaw(Math.PI); g.player.teleport(V3(A.x, y, A.z - 6), 0);
  const R9 = REALMS[8], C = w.castle, cp = C.cage.getAbsolutePosition();
  await new Cutscene(g, herFix([
    { cam: { pos: [A.x + 6, y + 4, A.z - 14], look: [cp.x, cp.y, cp.z], pos2: [A.x + 3, y + 3, A.z - 11] }, dur: 3.6, line: ['', 'The castle. In its keep, a cage of crystal. She is inside.'] },
    { cam: { pos: [A.x - 3, y + 2, A.z - 9], look: [A.x, y + 1.4, A.z + 5] }, dur: 3, line: ['', 'THE MIRROR. Him at his worst: the voice that said "That\'s why you\'re stupid".'], act: () => w.barrier.setEnabled(true) },
    { cam: { pos: [A.x + 1.4, y + 2, A.z + 0.5], look: [A.x, y + 1.6, A.z + 5] }, line: ['SHADOW MAN', R9.bossLines[0]] },
  ])).run();
  // 2026-12-09: "every broken heart" = every PLACED heart he can still reach (hearts.js), not s.brokenTotal (loot drops counted,
  // and the 18 meadow hearts were unreachable after Realm 1). The guard names where the missing ones are.
  const mirror = new ShadowBoss(g, M, { center: A, name: 'THE MIRROR', phases: R9.phases.map((p, i) => p.length > 3 ? p.slice(0, 2).concat(['echo'], p.slice(2)) : p.concat(['echo'])), phaseHp: [200, 230, 260, 290], dmg: 1, orbColor: '#9a4dff', minion: 'mirror', minionHp: 1.4,
    guard: (ph, np) => { if (ph !== np - 1) return null; const hs = heartStatus(s); if (hs.have >= hs.need) return null;
      return `The last blow is forgiveness. It only lands with every broken heart: ${hs.have} / ${hs.need}. Still missing: ${missingText(hs)}. The Pink Whale can fly you back for them.`; } });
  g.boss = mirror; mirror.onDefeated = () => afterMirror(g, L); mirror.begin();
}
async function afterMirror(g, L) {
  const s = g.s, w = g.world, A = w.layout.arena, y = w.groundAt(A.x, A.z); const M = g._mirror, sm = g.actors.SHADOW_MAN, R9 = REALMS[8];
  sm.setEnabled(true); sm.setPos(A.x + 3, y, A.z); sm.setYaw(-Math.PI / 2);
  await new Cutscene(g, herFix([
    { cam: { pos: [A.x + 2.4, y + 1.9, A.z + 1], look: [A.x, y + 1.4, A.z + 5] }, dur: 3, line: ['', 'The Mirror lowers its hands. The dark goes out of it like smoke, and it is gone.'], tick: (dt, t) => M && M.pivot.scaling.setAll(Math.max(0.05, 1 - t / 3)), end: () => { if (M) { M.setEnabled(false); M.pivot.scaling.setAll(1); } } },
    { cam: { pos: [A.x + 4.5, y + 1.8, A.z - 2], look: [A.x + 3, y + 1.4, A.z] }, line: ['SHADOW MAN', R9.bossLines[1]], end: () => sm.setEnabled(false) },
  ])).run();
  s.flags.mirrorDone = 1; try { arsenalRealmWin(g, 9); } catch (e) {} g.save();
  await startDragon(g, L);
}
// Owner 2026-12-09 10:56 PM PT: Purple Dragon HP = 80,000,000 (real, on the bar). Same 3-phase split as the 780 build (220/260/300).
// So the fight stays beatable without The Wish (README 3.11), every hit on the Dragon is scaled by DRAGON_DMG_SCALE (80,000,000 / 780):
// the fight lasts as long as before and the numbers read at Dragon size. The Wish (99,000,000+) still ends it in one cast.
export const DRAGON_HP = [22564103, 26666667, 30769230];   // sums to 80,000,000
export const DRAGON_DMG_SCALE = 80000000 / 780;
async function startDragon(g, L) {
  const s = g.s, w = g.world, A = w.layout.arena, y = w.groundAt(A.x, A.z); g.removeInteract('boss');
  const D = await actor(g, 'DRAGON', 'DRAGON'); D.setEnabled(true); D.setPos(A.x, y, A.z + 7); D.setYaw(Math.PI);
  g.player.teleport(V3(A.x, y, A.z - 7), 0);
  await new Cutscene(g, herFix([
    { cam: { pos: [A.x - 5, y + 2.5, A.z - 6], look: [A.x, y + 4, A.z + 7] }, dur: 3.2, line: ['', 'The Purple Dragon lands between them: majestic, never cruel, its wings spread wide.'], act: () => w.barrier.setEnabled(true) },
    { cam: { pos: [A.x - 1, y + 1.8, A.z - 4], look: [A.x, y + 1.5, A.z - 7] }, line: ['LIL SYNN', 'Where is she?'] },
  ])).run();
  const dragon = new ShadowBoss(g, D, { center: A, name: 'THE PURPLE DRAGON', phases: [['orbs', 'rain'], ['sweep', 'ring', 'orbs'], ['rain', 'charge', 'sweep', 'ring']], phaseHp: DRAGON_HP, dmg: 1, orbColor: '#ff4fd8', minion: 'comet', minionHp: 1.2, dmgScale: DRAGON_DMG_SCALE });
  // owner 2026-12-09 10:56 PM PT: the Purple Dragon has 80,000,000 HP (README 3.11 / 14 q6). The bar shows the real number.
  const total = dragon.phaseHp.reduce((a, b) => a + b, 0);
  const bar = () => { const ph = Math.min(dragon.phase, dragon.phaseHp.length - 1); const left = Math.max(0, dragon.hp) + dragon.phaseHp.slice(ph + 1).reduce((a, b) => a + b, 0); UI.boss(`THE PURPLE DRAGON · ${Math.ceil(left).toLocaleString()} / ${total.toLocaleString()} HP`, left / total); };
  const upd = () => { if (g.bossFight === dragon) bar(); }; w.updaters.push(upd); g._dragonBar = bar;
  g.boss = dragon; dragon.onDefeated = () => afterDragon(g, L, D); dragon.begin(); bar();
}
async function afterDragon(g, L, D) {
  const s = g.s, w = g.world, A = w.layout.arena, y = w.groundAt(A.x, A.z); const sm = g.actors.SHADOW_MAN;
  sm.setEnabled(true); sm.setPos(A.x + 3, y, A.z); sm.setYaw(-Math.PI / 2);
  await new Cutscene(g, herFix([
    { cam: { pos: [A.x + 5, y + 3, A.z - 6], look: [A.x, y + 2, A.z + 7] }, dur: 3, line: ['', 'The Dragon folds its wings and lies down. The way into the castle is open.'], end: () => D.setEnabled(false) },
    { cam: { pos: [A.x + 4.5, y + 1.8, A.z - 2], look: [A.x + 3, y + 1.4, A.z] }, dur: 3.4, line: ['', 'Shadow Man gives LIL SYNN the crown necklace. He keeps the golden cross on too.'] },
  ])).run();
  s.flags.crownNecklace = 1; sm.setEnabled(false); g.save();
  await reunion(g, L);
}
async function reunion(g, L) {
  const s = g.s, w = g.world; const C = w.castle; const A = w.layout.arena;
  // 2026-12-16: the reunion + concert play in the fight arena. castle.keepFront lies past the level's edge (treeline), where the
  // actors were clamped to the boundary; the arena is open ground the player already stands on.
  const kp = V3(A.x, 0, A.z + 4); const y = w.groundAt(kp.x, kp.z);
  if (g._mirror) g._mirror.setEnabled(false);
  const girl = g.actors.GIRL, sm = g.actors.SHADOW_MAN; girl.setEnabled(true); girl.setPos(kp.x, y, kp.z + 1.5); girl.setYaw(Math.PI); g.player.teleport(V3(kp.x, y, kp.z - 2), 0); sm.setEnabled(true); sm.setPos(kp.x + 6, y, kp.z - 1); sm.setYaw(-Math.PI / 2);
  await new Cutscene(g, herFix([
    { cam: { pos: [kp.x + 3, y + 2.2, kp.z - 5], look: [kp.x, y + 1.6, kp.z + 1.5] }, dur: 3, line: ['', 'The cage cracks like ice in the sun.'], act: () => C.cage.setEnabled(false) },
    { cam: { pos: [kp.x - 1.2, y + 1.7, kp.z - 1], look: [kp.x, y + 1.5, kp.z + 1.5] }, line: ['HER', 'You came. All this way.'], dof: 2 },
    { cam: { pos: [kp.x + 1.2, y + 1.7, kp.z + 0.8], look: [kp.x, y + 1.5, kp.z - 2] }, line: ['LIL SYNN', "I'm sorry. For what I said, and for how long it took me to learn how to say this. I'm sorry."], dof: 2 },
    // README 166 (Hark design, owner may change; DECISIONS 4 "recovers it from the duck in the final realm, just before the reunion"):
    // the duck followed her through the portal and waddles up with the bow in its beak; he does not chase it, he kneels, and it drops the bow at his hand.
    { cam: { pos: [kp.x + 4.5, y + 1.5, kp.z - 4], look: [kp.x + 3, y + 0.5, kp.z + 1] }, dur: 3, line: ['', 'Something small waddles out from behind the keep. The duck. The yellow bow is in its beak.'],
      act: () => { try { const d = makeDuck(); d.position.set(kp.x + 5, w.groundAt(kp.x + 5, kp.z + 4), kp.z + 4); d.scaling.setAll(1.5); const bw = B.MeshBuilder.CreateTorus('yb2', { diameter: 0.1, thickness: 0.035 }, G.scene); bw.scaling.set(2, 1, 1); bw.material = pbr('bowMat2', { color: '#ffd23f', rough: 0.45, sheen: 1, emissive: '#ffb000', ei: 0.6 }); bw.parent = d; bw.position.set(0, 0.42, 0.4); d._bow = bw; g._finDuck = d; } catch (e) {} },
      tick: dt => { const d = g._finDuck; if (!d) return; const tx = kp.x + 0.6, tz = kp.z - 1.4, dx = tx - d.position.x, dz = tz - d.position.z, L = Math.hypot(dx, dz); if (L > 0.4) { d.position.x += dx / L * dt * 1.6; d.position.z += dz / L * dt * 1.6; d.position.y = w.groundAt(d.position.x, d.position.z); d.rotation.y = Math.atan2(dx, dz); } } },
    { cam: { pos: [kp.x - 1.4, y + 1.1, kp.z - 3.4], look: [kp.x + 0.6, y + 0.5, kp.z - 1.4] }, line: ['LIL SYNN', "Hey. It's okay. I'm not going to chase you."], dof: 2 },
    { cam: { pos: [kp.x + 2, y + 1.0, kp.z - 0.5], look: [kp.x + 0.5, y + 0.55, kp.z - 1.4] }, dur: 3.4, line: ['', 'He kneels in the grass and holds out an open hand. The duck stops. It tilts its head, then sets the bow down in his palm.'],
      act: () => { const d = g._finDuck; if (d && d._bow) d._bow.setEnabled(false); try { Audio.sfx('heart'); FX.burst(V3(kp.x + 0.5, y + 0.6, kp.z - 1.2), '#ffd23f', 24); } catch (e) {} } },
    { cam: { pos: [kp.x + 2, y + 1.6, kp.z - 0.5], look: [kp.x, y + 1.2, kp.z] }, dur: 3, line: ['', 'He holds out the yellow bow she lost chasing the duck.'], act: () => { const d = g._finDuck; if (d) { d.dispose(false, true); g._finDuck = null; } } },
    { cam: { pos: [kp.x + 7, y + 2, kp.z - 4], look: [kp.x + 6, y + 1.6, kp.z - 1] }, dur: 3.2, line: ['', "Shadow Man's shadows fall away. Underneath there is no monster, only a soft light shaped like a man."] },
    { cam: { pos: [kp.x + 5, y + 2, kp.z - 2.5], look: [kp.x + 6, y + 1.6, kp.z - 1] }, line: ['SHADOW MAN', 'I was never your enemy, LIL SYNN. I was the patient part of you. The part that never gave up on you. Every lesson was yours. Kindness for her. Patience for you.'] },
    tieBowStep(g, girl, kp, y),   // README 3.8 "She ties the bow back in her hair" (README 180)
    { cam: { pos: [kp.x - 1.2, y + 1.7, kp.z - 1], look: [kp.x, y + 1.5, kp.z + 1.5] }, line: ['HER', "I forgive you. Let's go home."], dof: 2 },
  ])).run();
  // 2026-12-16 (owner log 158): the concert is a real stage now (js/concert.js), not one narration line. The stage stands in front of
  // the keep, LIL SYNN sings at the mic facing the courtyard, the Girl is in front of the stage, Shadow Man watches from far back.
  // The stage stands at the back of the arena, facing the way he came in. The song step holds until "Rescue You (Acoustic)" has played through once (or ~24 s when the music cannot play), then the credits.
  const sz = A.z, sy = Math.max(...[[-4.5, -2.8], [4.5, -2.8], [-4.5, 2.8], [4.5, 2.8], [0, 0]].map(([dx, dz]) => w.height(kp.x + dx, sz + dz))), stage = buildStage(w, kp.x, sy, sz); g._stage = stage;   // freed with the level (snapNew / freeNew track every new mesh)
  g.player.teleport(V3(kp.x, stage.top + 0.05, sz - 0.4), Math.PI); girl.setPos(kp.x - 0.8, w.groundAt(kp.x - 0.8, sz - 7), sz - 7); girl.setYaw(0);
  sm.setPos(kp.x + 9, w.groundAt(kp.x + 9, sz - 14), sz - 14); sm.setYaw(-0.5);
  await new Cutscene(g, [
    ...concertSteps(g, { stage, x: kp.x, z: sz, y, player: g.player }),
    { cam: { pos: [kp.x, y + 3, kp.z - 12], look: [kp.x, stage.top + 1.4, sz] }, dur: 5, line: ['', 'Be kind. Be patient. And when you hurt someone, be brave enough to make it right.'], tick: dt => stage.update(dt, (stage._t = (stage._t || 0) + dt)) },
  ]).run();
  lv(s).done[369] = 1; s.flags.finished = 1; s.checkpoint = null; g.save();
  // README 3.9 endings (README 180): True / Completionist / the Secret Shadow Man lore ending, before the credits
  try { await playEndings(g, V3(kp.x, 0, kp.z - 6)); } catch (e) { console.warn('endings', e); }
  // 2026-12-09: the end credits run as the ending (credits.js fromEnding: Skip, not Close), then back to the title screen
  // instead of leaving him standing in the Level 369 world (the save is kept; Continue returns to the castle)
  try { Input.uiOpen = true; await rollCredits({ fromEnding: true }); } finally { Input.uiOpen = false; }
  if (!s.flags.atticRead) { s.flags.atticCall = 1; g.save(); }   // the Cat's attic mission waits at home (storyplus.js lastLetter)
  if (g.toTitle) g.toTitle(); else location.reload();
}

// keep the HUD objective fresh (progress counters)
let _t = 0; export function levelTick(dt) { if (!game || game.catPlay || !game.world || !game.world.levelSpec || !game.world.goal) return; _t += dt; if (_t > 0.5) { _t = 0; if (!game.cut) objective(game, game.world.levelSpec); } }
