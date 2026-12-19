// ROAD TO HER (Hark, 2026-12-18 night, README 181): codes that only showed a message now act in play, and the Cat gets his own HP,
// knock-out (12 min, back on his own: DECISIONS 9), revive and levels (CD 17: "healing improves as the cat levels up").
// Hark design, owner may change. Every number here is PROPOSED. Called from game.js: extrasTick (every play frame, after catAssist)
// and applyCode (after enterCode saved the code).
import { G, glowMat } from './gfx.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { UI, WEAPONS, CARDS } from './ui.js';
import { FX } from './entities.js';
import { Store } from './save.js';
import { CAT } from './cat.js';
import { CARD_MAX } from './cards.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

// ---------------- the Magic Sword (README 6.7: Lv 1-369, stages at 36 / 69 / 123 / 246 / 369) ----------------
export const SWORD_STAGES = [[1, 'Apprentice'], [36, 'Awakened'], [69, 'Singing'], [123, 'Radiant'], [246, 'Legendary'], [369, 'The 369 Blade']];
// its own level lives in s.swordLv (s.weapons.sword stays the forge level 1-10, which the strike formula reads as x1.16 per level)
export const swordLv = s => Math.max(1, Math.min(369, Math.max(+((s && s.swordLv) || 0), (s && s.level) || 1)));   // it grows with him
export const swordStage = lv => { let st = SWORD_STAGES[0]; for (const x of SWORD_STAGES) if (lv >= x[0]) st = x; return st; };
// damage: 14 at Lv 1, +0.12 per level, x1.15 per stage reached (Lv 369 ~ 14+44 = 58 x 2.0)
const swordDmg = s => { const lv = swordLv(s); const k = SWORD_STAGES.filter(x => x[0] > 1 && lv >= x[0]).length; return Math.round((14 + lv * 0.12) * Math.pow(1.15, k)); };
if (!WEAPONS.sword) Object.defineProperty(WEAPONS, 'sword', { enumerable: true, value: {
  ic: '\u2694\ufe0f', get name() { const s = window.RTH && window.RTH.s; const lv = swordLv(s); return `The Magic Sword \u00b7 ${swordStage(lv)[1]} Lv ${lv}`; },
  get dmg() { return swordDmg(window.RTH && window.RTH.s); }, range: 2.8, cd: 0.42, kind: 'melee', price: 0, noShop: true } });
export function giveSword(g, lv = 1, equip = true) { const s = g.s; s.weapons = s.weapons || {}; s.weapons.sword = s.weapons.sword || 1; s.swordLv = Math.max(+s.swordLv || 0, lv); if (equip) s.weapon = 'sword'; UI.updateHud && UI.updateHud(); g.save && g.save(); }

// ---------------- codes ----------------
// a boss-replay list (BOSS MASTER): each realm's guardian (Lv 21) and boss (Lv 41) + Level 369
export function bossList() { const out = []; for (let r = 0; r < 9; r++) { out.push(r * 41 + 21); out.push(r * 41 + 41); } out.push(369); return [...new Set(out)].filter(n => n >= 3 && n <= 369); }
export function openBossReplay(g) {
  Input.uiOpen = true; g.paused = true;
  const rows = bossList().map(n => `<button class="btn" data-boss="${n}" style="margin:3px">Level ${n}</button>`).join('');
  UI.openModal(`${UI.head('Boss Master', 'sparkle', 'every guardian and boss, open for replay')}<div style="display:flex;flex-wrap:wrap;gap:4px">${rows}</div>`);
  document.querySelectorAll('[data-boss]').forEach(b => b.onclick = () => { const n = +b.dataset.boss; UI.closeModal(); g.paused = false; Input.uiOpen = false; const S = g.s.lvl || (g.s.lvl = { cur: 3, max: 3, done: {}, intro: {}, travel: {}, items: {}, whale: 0 }); S.cur = n; g.enterLevel && g.enterLevel(n, true); });
}
export function applyCode(g, code) {
  if (!g || !g.s) return; const s = g.s; s.flags = s.flags || {};
  if (code === 'SHADOWMAN' || code === 'CELLO' || code === 'MUSICBOX') { g.applyCodesToState(); UI.updateHud && UI.updateHud(); g.save(); }   // now, not on the next load
  if (code === 'LILSYNN') giveSword(g, 5); if (code === '369') giveSword(g, 369);
  if (code === 'BOSSMASTER') { s.flags.bossMaster = 1; g.save(); setTimeout(() => { try { UI.closeModal(); } catch (e) {} openBossReplay(g); }, 500); }
  if (code === 'PINK') { s.flags.pinkQuest = 1; g.save(); }
  if (code === 'PINKSTORM') { s.flags.pinkStorm = 1; g.save(); }
  if (code === 'WINGS') { s.flags.wings = 1; g.save(); }
  // SONIC BOOM "Maximum Sonic Blast" (README 10.3): the Sonic Blast card at its top forged level (README 188); free cast + Lightning x2 stay as before
  if (code === 'SONICBOOM') { s.cardLv = s.cardLv || {}; s.cardLv.sonic = CARD_MAX || 10; s.cards = s.cards || []; if (!s.cards.includes('sonic')) s.cards.push('sonic'); UI.updateHud && UI.updateHud(); g.save(); }
  if (code === 'LOSTKITTENS') { s.flags.lostKittens = 1; g.save(); }
  if (code === 'BLACKCAT' || code === 'CATDAD') catLook(g, true);
}

// ---------------- the Cat's look: BLACK CAT (black coat), CAT DAD (tiny crown) ----------------
function catLook(g, force) {
  const cat = g.story && g.story.cat; if (!cat || !cat.a || !cat.a.pivot) return; const T = Store.codes.toggles || {}, U = Store.codes.unlocked || [];
  const black = !!(T.BLACKCAT || U.includes('BLACKCAT')), crown = !!T.CATDAD;
  if (cat._black !== black || force) { cat._black = black; for (const m of cat.a.meshes || []) { const mt = m.material; if (!mt || !mt.albedoColor) continue; if (!mt._origAlb) mt._origAlb = mt.albedoColor.clone(); mt.albedoColor = black ? new B.Color3(0.09, 0.08, 0.1) : mt._origAlb; } }
  if (crown && !cat._crown) { const c = B.MeshBuilder.CreateCylinder('catCrown', { height: 0.09, diameterTop: 0.15, diameterBottom: 0.12, tessellation: 8 }, G.scene); c.material = glowMat('catCrownM', '#ffcf5a', 1.2); c.parent = cat.a.pivot; c.position.set(0, 0.42, 0.18); c.isPickable = false; cat._crown = c; }
  if (cat._crown) cat._crown.setEnabled(crown);
  const shades = !!(window.RTH && window.RTH.s && window.RTH.s.flags && window.RTH.s.flags.catShades);
  if (shades && !cat._shades) { const m = B.MeshBuilder.CreateTorus('catShades', { diameter: 0.07, thickness: 0.018, tessellation: 8 }, G.scene); m.material = glowMat('catShadesW', '#ff7ad9', 1.1); m.parent = cat.a.pivot; m.position.set(0, 0.33, 0.26); m.scaling.set(2.2, 1, 1); m.isPickable = false; cat._shades = m; }
}

// ---------------- the Cat's HP / knock-out / levels (CD 17, DECISIONS 9) ----------------
export const CATX = { HP0: 10, HP_LV: 2, HIT_EVERY: 0.8, REACH: 1.3, DOWN_S: 720, REGEN_EVERY: 10, XP_LV: 30, HEAL0: 0.5, HEAL_LV: 0.1, HEAL_MAX: 1.5 };
export function catState(s) { const c = s.catx || (s.catx = { lv: 1, xp: 0, hp: CATX.HP0, down: 0 }); c.max = CATX.HP0 + CATX.HP_LV * (c.lv - 1); if (c.hp > c.max) c.hp = c.max; return c; }
export const catDown = g => !!(g && g.s && g.s.catx && g.s.catx.down > 0);
let hitT = 0, regT = 0, lastHits = 0, stormT = 12, lookT = 0;
export function extrasTick(g, dt) {
  const s = g.s, cat = g.story && g.story.cat, pl = g.player; if (!g._wishWrap) wrapWish(g); if (!s || !pl || g.cut || g.state !== 'play') return;
  if ((lookT -= dt) <= 0) { lookT = 2; catLook(g, false); } achTick(g, dt);
  // WINGS: hold Jump in the air to glide down slowly (flight where supported = anywhere he can jump)
  if (s.flags && s.flags.wings && !pl.onGround && !pl.swimming && Input.held && Input.held.jump && pl.vy < -1.2) pl.vy = -1.2;
  const c = catState(s);
  // Cat level from his own hits (psi bolts + slams), healing grows with it
  const hits = (g._catHits || 0) + (g._catSlams || 0) * 3; if (hits > lastHits) { c.xp += hits - lastHits; lastHits = hits; while (c.xp >= CATX.XP_LV * c.lv) { c.xp -= CATX.XP_LV * c.lv; c.lv++; c.hp = catState(s).max; UI.toast(`\ud83d\udc31 The Cat reached Lv ${c.lv}: healing ${Math.min(CATX.HEAL_MAX, CATX.HEAL0 + CATX.HEAL_LV * (c.lv - 1)).toFixed(1)} \u2764`); } } else lastHits = hits;
  CAT.HEAL_AMOUNT = Math.min(CATX.HEAL_MAX, CATX.HEAL0 + CATX.HEAL_LV * (c.lv - 1));
  if (!cat || !cat.a || !cat.a.pivot || !cat.a.pivot.isEnabled() || g.catPlay) return;
  if (c.down > 0) { c.down -= dt; if (c.down <= 0) { c.down = 0; c.hp = c.max; UI.toast('\ud83d\udc31 The Cat shakes himself off and pads back to you.'); try { FX.burst(cat.pos.add(V3(0, 0.5, 0)), '#7affc8', 18); } catch (e) {} } return; }
  if ((regT += dt) >= CATX.REGEN_EVERY) { regT = 0; if (c.hp < c.max) c.hp++; }
  if ((hitT += dt) >= CATX.HIT_EVERY) { hitT = 0; let dmg = 0; for (const e of g.enemies || []) if (e.alive && !e.passive && e.pos && d2(e.pos, cat.pos) < CATX.REACH + (e.r || 0.4)) dmg += (e.boss || e.big) ? 2 : 1;
    if (dmg > 0 && !(g.cheats && g.cheats.GODMODE)) { c.hp -= dmg; try { FX.floatText('-' + dmg + ' \ud83d\udc31', cat.pos.add(V3(0, 1, 0)), ''); } catch (e) {}
      if (c.hp <= 0) { c.hp = 0; c.down = CATX.DOWN_S; if (g.world) g.world._catKO = 1; UI.toast('\ud83d\udc31 The Cat is knocked out. He\u2019ll be back on his own in 12 minutes.'); Audio.sfx && Audio.sfx('hurt'); g.save && g.save(); } } }
  // PINK STORM: every 30 s in a fight, pink lightning strikes the 3 nearest foes (x3 his weapon hit)
  if (s.flags && s.flags.pinkStorm) { stormT -= dt; if (stormT <= 0) { const foes = (g.enemies || []).filter(e => e.alive && !e.passive && e.pos && d2(e.pos, pl.pos) < 14).sort((a, b) => d2(a.pos, pl.pos) - d2(b.pos, pl.pos)).slice(0, 3);
    if (foes.length) { stormT = 30; const base = (WEAPONS[s.weapon] || WEAPONS.notes).dmg * g.dmgMul(); FX.floatText('PINK STORM', pl.pos.add(V3(0, 2.4, 0)), 'gold big'); Audio.sfx && Audio.sfx('shock');
      for (const e of foes) { FX.ring(e.pos, 1.6, '#ff4fd8', 0.4); g.damage(e, base * 3, { kb: 3 }); } } else stormT = 1; } }
}
// level hooks (levels-flow setupEntities): LOST KITTENS beacon over the level's lost kitten; PINK: the Lost Microphone
export function levelExtras(g, L, w, P) {
  const s = g.s; if (!s || !L || !w) return;
  const kit = g.interactables.find(i => i.id === 'kitten');
  if (kit && s.flags.lostKittens) { const b = B.MeshBuilder.CreateCylinder('kittenBeacon', { height: 14, diameter: 0.35, tessellation: 6 }, G.scene); b.material = glowMat('kittenBeaconM', '#ffd36a', 1.4, 0.5); b.position.set(kit.pos.x, kit.pos.y + 7, kit.pos.z); b.parent = w.root || null; b.isPickable = false; }
  // the Cat's first mission (owner notes 2026-12-04: "Collect the sunglasses"): his little pink shades (lilsynn.com sticker "the cat
  // sneezing its shades down") lie in Realm 1 Level 5 and in every 5th level after until found. Hark design, owner may change.
  if (!s.flags.catShades && P && P.pocket && !L.secret && L.n >= 5 && L.n % 5 === 0) { const at = P.pocket.add(V3(2, 0, 2)), y = w.groundAt(at.x, at.z);
    const sh = B.MeshBuilder.CreateTorus('catShadesLost', { diameter: 0.18, thickness: 0.04, tessellation: 10 }, G.scene); sh.material = glowMat('catShadesM', '#ff7ad9', 1.4); sh.position.set(at.x, y + 0.4, at.z); sh.scaling.set(1.6, 1, 1); sh.parent = w.root || null; sh.isPickable = false;
    g.addInteract('catShades', V3(at.x, y + 0.4, at.z), 'Pick up the Cat\u2019s little pink sunglasses', () => { g.removeInteract('catShades'); sh.dispose(); s.flags.catShades = 1; g.addXP && g.addXP(30); s.syn = (s.syn || 0) + 10; Audio.sfx('heart'); g.save(); catLook(g, true);
      UI.say('THE CAT', '(The Cat sits very still while you slide the little pink sunglasses onto his nose. He sneezes. They slip down. He looks extremely cool anyway.) The Cat\u2019s mission: the sunglasses \u2714 +10 SYN'); }, { verb: 'Pick up' }); }
  if (s.flags.pinkQuest && !s.flags.magicMic && P && P.pocket && !L.secret) {
    const at = P.pocket.add(V3(-2, 0, 0)), y = w.groundAt(at.x, at.z); const m = B.MeshBuilder.CreateCapsule('lostMic', { height: 0.5, radius: 0.08 }, G.scene); m.material = glowMat('lostMicM', '#ff7ad9', 1.6); m.position.set(at.x, y + 0.7, at.z); m.rotation.z = 0.5; m.parent = w.root || null; m.isPickable = false;
    UI.toast('\ud83c\udfa4 The Cat\u2019s ears turn: the Lost Microphone is somewhere in this level.', 3200);
    g.addInteract('lostMic', V3(at.x, y + 0.6, at.z), 'Pick up the Lost Microphone', () => { g.removeInteract('lostMic'); m.dispose(); s.flags.magicMic = 1; s.syn = (s.syn || 0) + 25; g.addXP && g.addXP(40); Audio.sfx('heart'); g.save();
      UI.say('THE CAT', '(The Cat drops a pink microphone at your feet, very pleased with himself. It hums. The Magical Microphone: it waits for the stage, not the fight.) +25 SYN'); }, { verb: 'Pick up' });
  }
}

// ---------------- The Wish (README 3.11): an area attack of over 99,000,000 damage, 3 uses per playthrough, never refills ----------------
// Unlocked on the New Game+ path: a game started after a True clear (Store.codes.ngPlus), when she turns a bow into mana in training.
// (The full Secret Opening scene is not built yet; this is the reachable part. Hark design, owner may change.)
export const WISH = { DMG: 99000001, USES: 3, R: 14 };
if (!CARDS.wish) CARDS.wish = { ic: '\ud83c\udf20', name: 'The Wish', desc: 'Over 99,000,000 damage to every foe within 14 m. 3 uses per playthrough, never refills.', cd: 2, atk: 'wish' };
export function bowWish(g) { const s = g.s; if (!s || !(Store.codes && Store.codes.ngPlus) || (s.flags && s.flags.wish)) return; s.flags.wish = 1; s.wishLeft = WISH.USES;
  if (!s.cards.includes('wish')) s.cards.push('wish'); const e = s.hotbar.indexOf(null); if (e >= 0) s.hotbar[e] = 'wish';
  UI.say('SHADOW MAN', 'A bow into mana, on this path. You have earned The Wish. Three times, and never again. Spend them on something that matters.'); UI.updateHud && UI.updateHud(); g.save && g.save(); }
export function castWish(g) { const s = g.s, pl = g.player; if (!(s.wishLeft > 0)) { UI.toast('The Wish is spent. It never refills.'); return false; }
  const foes = (g.enemies || []).filter(e => e.alive && !e.passive && e.pos && d2(e.pos, pl.pos) < WISH.R); const bt = g.bossFight && g.bossFight.target; if (bt && bt.alive !== false && bt.pos && !foes.includes(bt)) foes.push(bt);
  if (!foes.length) { UI.toast('No foe close enough for The Wish.'); return false; }
  s.wishLeft--; FX.ring(pl.pos, WISH.R, '#ffe9a8', 0.9); FX.ring(pl.pos, WISH.R * 0.6, '#ff4fd8', 0.6); g.cam && g.cam.shake(0.3); Audio.sfx && Audio.sfx('boom'); FX.floatText('THE WISH', pl.pos.add(V3(0, 2.6, 0)), 'gold big');
  for (const e of foes) g.damage(e, WISH.DMG, { kb: 10, wish: true });
  UI.toast(`\ud83c\udf20 The Wish: ${s.wishLeft} left this playthrough`); g.save && g.save(); return true; }
export function wrapWish(g) { if (g._wishWrap) return; g._wishWrap = 1; const orig = g.useCard.bind(g);
  g.useCard = (c, quick) => { if (c !== 'wish') return orig(c, quick); if (!g.s.cards.includes('wish')) return; if ((g.cool.wish || 0) > 0) return; if (castWish(g)) { g.cool.wish = 2; UI.updateHud && UI.updateHud(); } }; }

// ---------------- achievements (README 6.10; README 185, Hark design, owner may change): checked every 3 s, toast once, Journal lists them ----------------
const lvDone = s => Object.keys((s.lvl && s.lvl.done) || {}).filter(k => +k >= 3 && +k <= 369).length;
const mem = (s, re) => (s.memories || []).filter(m => re.test(m)).length;
export const ACHIEVEMENTS = [
  ['first_steps', 'First Steps', 'Finish training at home', s => !!s.trainingDone],
  ['realm1', 'Through the Woods', 'Beat Fear, the boss of Whispering Woods', s => !!(s.lvl && s.lvl.done && s.lvl.done[41])],
  ['lv100', 'One Hundred Steps', 'Finish 100 levels', s => lvDone(s) >= 100],
  ['lv369', 'Three Hundred Sixty-Nine', 'Finish every level', s => lvDone(s) >= 367],
  ['finished', 'Rescue You', 'Bring her home', s => !!(s.flags && s.flags.finished)],
  ['true_end', 'No Shortcuts', 'The True ending (no cheat codes)', s => !!(s.endings && s.endings.true)],
  ['completionist', 'Every Last Thing', 'The Completionist ending', s => !!(s.endings && s.endings.completionist)],
  ['shadow_end', 'Together at Sunset', 'The Secret Shadow Man lore ending', s => !!(s.endings && s.endings.shadow)],
  ['home_mem', 'Home Again', 'Every memory at home (9)', s => mem(s, /^home_/) >= 9],
  ['realm_mem', 'The Long Road', 'Every memory on the road (18)', s => mem(s, /^realm_/) >= 18],
  ['music_mem', 'Where Music Comes From', 'Every musical memory (9)', s => mem(s, /^music_/) >= 9],
  ['feathers', 'Feather Gift', 'All nine of Shadow Man\u2019s feathers', s => mem(s, /^feather_/) >= 9],
  ['attic', 'She Did Love Me', 'Read the last letter in the attic', s => !!(s.flags && s.flags.atticRead)],
  ['shades', 'Cool Cat', 'Find the Cat\u2019s sunglasses', s => !!(s.flags && s.flags.catShades)],
  ['kittens10', 'Kitten Whisperer', 'Bring 10 lost kittens home', s => (s.kittens || 0) >= 10],
  ['cat10', 'Psychic Paws', 'The Cat reaches Lv 10', s => !!(s.catx && s.catx.lv >= 10)],
  ['sword123', 'Radiant', 'The Magic Sword reaches Lv 123', s => (s.swordLv || 0) >= 123 || (s.level || 0) >= 123],
  ['stars100', 'Star Collector', 'Earn 100 level stars', s => Object.values((s.lvl && s.lvl.stars) || {}).reduce((a, b) => a + b, 0) >= 100],
  ['wish', 'Make a Wish', 'Use The Wish', s => s.flags && s.flags.wish && s.wishLeft < 3],
  ['syn1000', 'Pocket Full of SYN', 'Hold 1,000 SYN', s => (s.syn || 0) - (s.cheatSyn || 0) >= 1000],
  ['mic', 'On the Mic', 'Find the Lost Microphone', s => !!(s.flags && s.flags.magicMic)],
];
window.__rthACH = ACHIEVEMENTS;
let achT = 3;
export function achTick(g, dt) { const s = g.s; if (!s || (achT -= dt) > 0) return; achT = 3; s.ach = s.ach || {}; let got = 0;
  for (const [id, name, , test] of ACHIEVEMENTS) if (!s.ach[id]) { let ok = false; try { ok = !!test(s); } catch (e) {} if (ok) { s.ach[id] = 1; got++; if (got <= 2) UI.toast(`\ud83c\udfc6 Achievement: ${name}`); } }
  if (!(s.flags && s.flags.kittensAll)) { import('./storyplus.js').then(m => { const K = m.kittenLog(s); if (K.length && K.every(k => k.home) && !s.flags.kittensAll) { s.flags.kittensAll = 1; s.syn = (s.syn || 0) + 200; g.addXP && g.addXP(300); UI.say('THE CAT', '(Every lost kitten is home. The Cat counts them twice, then falls asleep in the middle of the pile.) +200 SYN, +300 XP'); g.save && g.save(); } }); }
  if (got) { Audio.sfx && Audio.sfx('levelup'); g.save && g.save(); } }
