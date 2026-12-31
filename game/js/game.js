// Core game state + systems: combat, cards, pickups, enemies, NPC companions, interactables, codes, saving.
import { VFX } from './vfx.js';   // pooled combat VFX (owner log 153)
import { G, Tex, pbr, glowMat, spriteMat, dynamicResolution, refreshEnv } from './gfx.js';
import { Input } from './input.js';
import { Store, newGameState } from './save.js';
import { Audio } from './audio.js';
import { UI, CARDS, WEAPONS } from './ui.js';
import { FX, Pickups, Enemy, makeWeaponMesh, makeHooded } from './entities.js';
import { lerpAngle } from './actors.js';
import { catAssist } from './cat.js';
import { Status, StatusHUD } from './status.js';   // status core (owner 2026-12-12, README owner log 114)
import { MOB_STATUS } from './status-data.js';
import { castLightning } from './lightning.js';
// 2026-12-09 owner #2-#8: cards that level up, the Forge + Block, mob loot, progression (+2 rule, classes), NPC quests
import { cardMul, cardCd, giveCard, cardView, cardManaMul } from './cards.js';
import { xpNeeded as xpCurve, mobXpMul, curGameLevel, onLevelUp, progressionTick, classDmgMul, classDef, setUiHelpers } from './progression.js';
import { rollDrops, takeLoot, isLoot } from './loot.js';
import { openForge, blockTick, blockCut, blockStats } from './forge.js';
import { npcQuestLines } from './npcquests.js';
import { icon as _icon } from './icons.js';
import { heartStatus } from './hearts.js';
import { heartSongBars, playHeartSong, stopHeartSong, barStrip, BARS } from './heartsong.js';   // the heart song (owner log 38 / 158)
import { Net } from './online.js';   // signed-in check for server-confirmed SYN spends (2026-12-09)
import { Gear, applyPendingBoosts, heartBoostTick, storeSummary } from './gear.js';
import { Rewards } from './rewards.js';
import { CODE_LOOKS } from './wardrobe.js';   // Wardrobe outfit codes (README 160)
import { unlock, unlocked } from './unlocks.js';   // DEV mount codes (owner 2026-12-13)   // mansion rewards: gear slots, the mount, Soul Siphon (owner 2026-12-12 5:40-5:43 AM PT)
import { isAttackCard } from './cards.js';   // store gear + boosts in gameplay (2026-12-09 #6)
import { wearWeapon, wearGear, isBroken, repairAt, repairRows, repairAll, repairAllCost } from './durability.js';   // gear durability + repair (README 6.9, 2026-12-09 #7)
setUiHelpers(_icon, c => (CARDS[c] ? CARDS[c].name : c));
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const flat = v => V3(v.x, 0, v.z);

import { extrasTick, applyCode } from './extras1218.js';
import { herTick } from './her.js';
import { ngTick } from './ngopen.js';
import { arsenalTick } from './arsenal.js';   // README 198
import { bookTick } from './book.js';   // README 197
import { catPlusTick } from './catplus.js';   // README 196: Cat menu, tokens, shop, hiss arrow   // README 191: Play as Her kit + shove
export const CODES = {
  // README 5.5 secret worlds (README 167, Hark design): each code opens its island in play; GOLDENTICKET opens all (js/dreamworlds.js)
  CLOUDKINGDOM: { mark: false, msg: '☁️ Cloud Kingdom opens in play (not in a fight or a cutscene).' }, GIANTGARDEN: { mark: false, msg: '🌻 Giant Garden opens in play.' }, CRYSTALSYMPHONY: { mark: false, msg: '💎 Crystal Symphony opens in play.' },
  SWEETKINGDOM: { mark: false, msg: '🍭 Sweet Kingdom opens in play.' }, MUSICALDIMENSIONS: { mark: false, msg: '🎼 Musical Dimensions opens in play.' }, KITTENSANCTUARY: { mark: false, msg: '🐱 Magical Kitten Sanctuary opens in play.' },
  // ROSIE and MESS RETIRED by owner 2026-12-05 4:53 PM PT ("until I know what I want it to do"); YELLOW DRESS is the Play as Her code.
  LILSYNN: { mark: true, msg: 'The Magic Sword at level 5, equipped.' },
  YELLOWDRESS: { mark: false, msg: 'Play as Her.' }, SHADOWMAN: { mark: true, msg: 'Max hearts doubled.' },
  CELLO: { mark: true, msg: 'The Pink Cello is unlocked early.' }, PINK: { mark: false, msg: 'The Lost Microphone quest is active. The Cat knows where it is.' },
  JARRED: { mark: false, msg: 'Two JARRED outfits (Studio, Fresno) in the Wardrobe: 🎒 Gear & costume to wear them.' }, JUNE23: { mark: false, msg: 'Song Selector unlocked: 🎵 in the pause menu.' },
  HEADLINER: { mark: false, msg: 'Secret concert level unlocked: The Hidden Concert Stage (Pink Whale, Secret).' }, GODMODE: { mark: true, toggle: true, msg: 'God mode' }, INFINITEHEARTS: { mark: true, toggle: true, msg: 'Infinite hearts' },
  BOSSMASTER: { mark: true, msg: 'Every boss open for replay.' }, LOSTKITTENS: { mark: false, msg: 'Kitten locations revealed to the Cat.' },
  PINKMAGIC: { mark: true, toggle: true, msg: 'Unlimited mana' }, SONICBOOM: { mark: true, msg: 'Maximum Sonic Blast.' }, PURPLERAIN: { mark: false, toggle: true, msg: 'Purple rain dash trail' },
  CATDAD: { mark: false, toggle: true, msg: 'Tiny crown for the Cat' }, MEOW: { mark: false, toggle: true, msg: 'Giant Cat' }, UNDERWATER: { mark: true, msg: 'Unlimited air.' }, WINGS: { mark: true, msg: 'Wings: hold Jump in the air to glide.' },
  FASTLANE: { mark: false, msg: 'Vehicles unlocked (Shadow City).' }, MUSICBOX: { mark: true, msg: 'All musical weapons unlocked.' }, 369: { mark: true, msg: 'The Magic Sword at level 369 (The 369 Blade), equipped.' },
  PINKSTORM: { mark: true, msg: 'Pink Storm: every 30 s in a fight, pink lightning hits the 3 nearest foes.' }, GALAXY: { mark: false, msg: 'Galaxy outfit in the Wardrobe: 🎒 Gear & costume to wear it.' }, CROWN: { mark: false, msg: 'Royal Gold outfit in the Wardrobe: 🎒 Gear & costume to wear it.' },
  STAGELIGHTS: { mark: false, msg: 'Stage Lights outfit in the Wardrobe: 🎒 Gear & costume to wear it.' }, ACOUSTIC: { mark: false, toggle: true, msg: '🎸 Acoustic mode (the music plays only the acoustic versions, softer sounds):' }, TRAILERPARK: { mark: true, msg: 'Secret Trailer Park unlocked on the Pink Whale map.' }, FRESNO: { mark: true, msg: 'Secret Fresno map unlocked on the Pink Whale map.' }, DEVMOUNT: { mark: true, msg: 'DEV MOUNT: the Pink Wolf (+100% run speed, Fang Snap / Pounce Rush / Moon Howl). Tap 🐺 to ride.' }, DEVFLY: { mark: true, msg: 'DEV FLY: the Dev Dragon (+100% run speed, flies: Jump climbs, C / ▼ descends). Tap 🐉 to ride.' }, ICECREAM: { mark: true, msg: 'ICE CREAM: dropping you into Fresno with every real pole, light, sign and driveway.' }, BLACKCAT: { mark: false, toggle: true, msg: 'Black Cat: the Cat wears a black coat (README 181)' },
  SHADOWHUNTER: { mark: false, msg: 'Shadow Hunter outfit in the Wardrobe: 🎒 Gear & costume to wear it.' }, ENCORE: { mark: false, msg: 'Final performance replay: after the ending, the Pink Whale map has 🎤 Encore.' }, SYNTIENT: { mark: false, msg: 'The SYNTIENT room: opening the studio door.' },
  LILLEGEND: { mark: false, msg: 'LIL Legend outfit in the Wardrobe: 🎒 Gear & costume to wear it.' }, GOLDENTICKET: { mark: false, msg: '🎟 Golden Ticket: every secret world is open on the Pink Whale map (Trailer Park, Fresno, Hidden Concert Stage, Cloud Kingdom, Giant Garden, Crystal Symphony, Sweet Kingdom, Musical Dimensions, Kitten Sanctuary), and your first Headliner show pays double.' },
};

// Lightning Bolt (attack 2, unlocked in the underground under the meadow, 2026-12-09): a card that lives in hotbar slot 2
export function giveLightning(s) {
  if (!s.cards.includes('lightning')) s.cards.push('lightning');
  if (!s.hotbar.includes('lightning')) { const old = s.hotbar[1]; s.hotbar[1] = 'lightning'; if (old && old !== 'lightning') { const e = s.hotbar.indexOf(null); if (e >= 0) s.hotbar[e] = old; } }
}

// Merchant prices for forge cards in SYN (owner 2026-12-09 #8, PROPOSED; the premium-store rows are in docs/FORGE_STORE_TODO.md)
export const FORGE_PRICES = { forge_minor: 15, forge_major: 40, forge_perfect: 100 };

export class Game {
  constructor() {
    this.state = 'boot'; this.s = null; this.world = null; this.timeScale = 1; this.paused = false; this.talking = false;
    this.enemies = []; this.pickups = new Pickups(); this.interactables = []; this.targets = []; this.projectiles = []; this.cool = {}; this.combo = { n: 0, t: 0 };
    this.attacking = 0; this.micUp = false; this.calm = 0; this.speedBuff = 0; this.combatEnabled = true; this.faceYaw = null; this.marker = null;
    this.tmp = {}; this.lessonHooks = {}; this.cut = null; this.bossFight = null;
    Status.g = this; Status.ui = UI; Rewards.init(this, { UI, FX, Audio, giveCard, isAttackCard: c => isAttackCard(c) && !['healnote', 'speed'].includes(c) && !['heal', 'shield', 'calm'].includes((CARDS[c] || {}).atk) });
  }
  // ---------------- state ----------------
  get cheats() { return Store.codes.toggles; }
  save() { if (!this.s) return; const s = this.s; if (this.player) s.pos = { x: this.player.pos.x, y: this.player.pos.y, z: this.player.pos.z, yaw: this.player.yaw };
    // 2026-12-09: never save a spot inside a temporary area (underground cavern, cat mini map): save where he comes back up instead
    if (this._whaleHub) s.pos = Object.assign({}, this._whaleHub.ret); else if (this.catPlay) s.pos = Object.assign({}, this.catPlay.ret); else if (this.world && this.world.cave && this.world.cave.under(this.player.pos.y) && this.world.cave.ret) s.pos = Object.assign({}, this.world.cave.ret);
    // 2026-12-09: a Level 0 visit (Pink Whale -> meadow) saves the spot he left, so a reload continues in that level
    let cp; const vr = this.world && this.world.visitRet; if (vr) { s.pos = vr.pos ? Object.assign({}, vr.pos) : null; cp = s.checkpoint; s.checkpoint = vr.checkpoint; }
    Store.saveGame(s); if (vr) s.checkpoint = cp; }
  heartsInGame() { return heartStatus(this.s).need; }   // 2026-12-09: every PLACED heart (meadow 18 + Realm 1 Levels 1-2 28 + Levels 3-369), hearts.js
  heartStatus() { return heartStatus(this.s); }
  // store gear (gear.js, 2026-12-09): hooks read by progression.js (mana), entities.js (pickups), player.js (dash), ui.js (journal)
  // owner 2026-12-10 8:01 AM PT: "in cutscenes the characters are standing in the middle of furniture". Every cutscene frame, push the
  // people (LIL SYNN, the Girl, Shadow Man, the Cat, the Keeper, the Shardwright) and the player out of any prop collider they overlap.
  // 2026-12-12 (owner 5:31 AM PT, same report again): colliders alone missed props that have none (dining chairs, small furniture),
  // so each standing actor is now also tested against every prop's own box (world.unclipStand: pieces recorded before the merge),
  // radius 0.35 m (Cat 0.2), and moved to the nearest clear floor. Actors in the air (Shadow Man rising, flying) are left alone.
  unclipCut() { const w = this.world; if (!w || !w.collide) return; const A = this.actors || {};
    const stand = (p, r) => { const gy = w.groundAt(p.x, p.z, p.y + 0.4); if (Math.abs(p.y - gy) > 0.25) return false; return w.unclipStand ? w.unclipStand(p, r, p.y) : (w.collide(p, r, p.y), false); };
    for (const k of ['LIL_SYNN', 'GIRL', 'SHADOW_MAN', 'CAT', 'KEEPER', 'SHARDWRIGHT']) { const a = A[k]; if (!a || !a.pivot || !a.pivot.isEnabled()) continue; stand(a.pivot.position, k === 'CAT' ? 0.2 : 0.35); }
    const pl = this.player; if (pl && pl.pos) stand(pl.pos, 0.35); }
  gearBroken(key) { return isBroken(this.s, key); }   // durability.js: a broken item gives no stats
  repairRows() { return repairRows(this.s); } repairAllCost() { return repairAllCost(this.s); } repairAt(key, pay, where) { return repairAt(this, key, pay, where); }
  manaRegenMul() { return Gear.manaMul(this); } pickupR() { return Gear.pickupR(this); } dashCdMul() { return Gear.dashCdMul(this); } storeSummary() { return storeSummary(this); }
  xpNeeded() { return xpCurve(this.s.level); }   // PROPOSED curve 2026-12-09 (progression.js)
  addXP(n) { const s = this.s; if (n > 0) n = Math.round(n * Gear.xpMul(this)); s.xp += n; while (s.xp >= this.xpNeeded()) { s.xp -= this.xpNeeded(); s.level++; s.syn += 1; UI.toast(`✦ LEVEL UP · Lv ${s.level} · +1 SYN · +3% damage`); Audio.sfx('levelup'); FX.burst(this.player.pos.add(V3(0, 1, 0)), '#ffcf5a', 50); this._lvUp = true; } if (this._lvUp) { this._lvUp = false; onLevelUp(this); } UI.updateHud(); }
  speedMul() { const sm = this.player && this.player.statMods; return (sm ? sm.speed : 1) * Gear.speedMul(this) * (this.blocking ? 0.45 : 1) * (this.speedBuff > 0 ? 1.5 : 1) * (this.elephant() ? 1.4 : 1) * (this.catPlay ? 1.3 : 1) * Rewards.speedMul(this); }   // + mansion gear speed and the mount (rewards.js)
  // the Blue Elephant shield (605 E Yale, Fresno; owner 2026-12-07 5:33 PM PT): equipped when s.gear.shield === 'blueElephant'
  mountFly() { return Rewards.flyMount(); }   mountGlide() { return Rewards.glideMount(); }   /* store dragons: short glide (README 161) */   /* Dev Dragon (DEVFLY): player.js flies while this is true */
  elephant() { const g = this.s && this.s.gear; return !!(g && g.shield === 'blueElephant'); }
  dmgMul() { return Math.pow(1.03, this.s.level - 1) * Rewards.dmgMul(this); }   // + mansion gear damage (rewards.js)
  blockChance() { const sm = this.player && this.player.statMods; return (sm ? sm.blockMul : 1) * Math.min(Gear.blockCap(this) / 100, (this.gearBroken('g.hoodie') ? 0 : (this.s.hoodie - 1) * 0.055) + Gear.blockPct(this) / 100); }   // Neon Hoodie + store gear block_pct (cap 50%, or the outfit's block_cap_pct)
  dashColor() { return this.cheats.PURPLERAIN ? '#9a4dff' : '#ff4fd8'; }
  cdFrac(card) { const c = this.cool[card]; if (!c) return 0; const tot = card === 'strike' ? WEAPONS[this.s.weapon].cd : cardCd(this.s, card) * Gear.cdMul(this); return Math.max(0, c / tot); }

  // ---------------- per-frame ----------------
  update(dt) {
    const I = Input;
    G.time += dt; Audio.update(dt);
    if (this.state !== 'play') { UI.navUpdate(); return; }
    if (UI.modalOpen()) { UI.navUpdate(); if (I.pressed.pause || (I.padNav && I.padNav.start)) { UI.modalBack && UI.modalBack(); } return; }
    if (this.cut) { this.cut.update(dt); const pn = I.padNav || {}; if (this.cut && (pn.left)) UI.csBack(); if (this.cut && (I.pressed.jump || I.pressed.interact || pn.ok || pn.right)) UI.csNext(); if (this.cut && (I.pressed.pause || pn.back || pn.start || I.pressed.dodge)) this.cut.skip(); this.world.update(dt, G.time); this.updateActors(dt); FX.update(dt); return; } // this.cut can end inside update() (2026-12-05 fix: TypeError on the last frame of a cutscene)
    // dialogue pager (owner 2026-12-09 #9): controller A / D→ next, D← back, B / Start skip; keyboard handled in ui.js (→ ← Esc) + E / Space
    if (UI.dialogVisible()) { const pn = I.padNav || {}; const live = UI.dialogOpen();
      if (pn.left || pn.right) { I.pressed.potion = false; I.pressed.headbutt = false; }
      if (pn.left) UI.dlgBack();
      else if (live && (pn.back || pn.start)) { UI.dlgSkip(); I.pressed.pause = false; I.pressed.dodge = false; }
      else if (pn.right || ((live || UI._hIdx >= 0) && (I.pressed.interact || I.pressed.jump || pn.ok))) { UI.dlgNext(); I.pressed.jump = false; I.pressed.interact = false; } }
    if (I.pressed.pause) { this.pause(); return; }
    dt *= this.timeScale;
    for (const k in this.cool) if (this.cool[k] > 0) this.cool[k] -= dt;
    this.combo.t -= dt; this.attacking = Math.max(0, this.attacking - dt); this.calm = Math.max(0, this.calm - dt); this.speedBuff = Math.max(0, this.speedBuff - dt);
    if (this.cheats.PINKMAGIC) this.s.mana = this.s.maxMana;
    progressionTick(this, dt); if (this.shieldT > 0) this.shieldT -= dt;
    heartBoostTick(this, dt); Gear.regenTick(this, dt); if (this._pbS !== this.s) { this._pbS = this.s; applyPendingBoosts(this); } if ((this._ghT = (this._ghT || 0) - dt) <= 0) { this._ghT = 1; Gear.syncHearts(this); }   // store boosts + gear hearts (gear.js)   // mana regen (DECISIONS 6) + Harmony Shield / Sound Barrier
    blockTick(this, I.held.block);
    this.handleActions(dt);
    this.player.update(dt, this.cam);
    if (this.bossFight && this.bossFight.target) Status.tick(this.bossFight.target, dt);   // boss targets carry statuses too
    StatusHUD.update(this, dt / Math.max(0.05, this.timeScale)); Rewards.tick(this, dt);
    this.cam.update(dt, this.player, this.world, this.player.lockTarget);
    this.updateActors(dt);
    for (const e of this.enemies) e.update(dt, this); this.enemies = this.enemies.filter(e => e.alive);
    if (this.player.lockTarget && (!this.player.lockTarget.alive || B.Vector3.Distance(this.player.lockTarget.pos, this.player.pos) > 22)) this.setLock(null);
    this.updateProjectiles(dt);
    this.pickups.update(dt, this.player, this.world, this);
    catAssist(this, dt); extrasTick(this, dt); herTick(this, dt); ngTick(this, dt); catPlusTick(this, dt); bookTick(this); arsenalTick(this, dt);   // README 181: Cat HP / KO / levels, WINGS glide, PINK STORM, Cat looks (js/extras1218.js)
    this._updateWeaponVis();
    this.world.update(dt, G.time); FX.update(dt);
    this.updateInteract(); this.updateMarker(dt); this._updateClickMarker(dt); this.drawMinimap();
    this.story && this.story.update(dt);
    this.bossFight && this.bossFight.update(dt);
    if (this._hudT === undefined || (this._hudT -= dt) < 0) { this._hudT = 0.1; UI.renderHotbar(); }
    dynamicResolution(dt / this.timeScale);
    Input.lockActive = !!this.player.lockTarget;
    if (this.world.pollen) this.world.pollen.emitter = this.player.pos.add(V3(0, 1, 0));
    this._saveT = (this._saveT || 0) + dt; if (this._saveT > 20) { this._saveT = 0; this.save(); }
  }
  updateActors(dt) { this.companions && this.companions.forEach(c => c.update(dt)); }

  // ---------------- input -> actions ----------------
  handleActions(dt) {
    const I = Input, s = this.s, p = this.player; if (p.frozen) return;
    if (I.pressed.view) { const m = this.cam.cycleView(); UI.toast('View: ' + { normal: 'NORMAL', fp: 'FIRST PERSON', over: 'OVERHEAD' }[m]); document.getElementById('reticle').classList.toggle('hidden', m !== 'fp'); this.emit('view', m); }
    if (I.pressed.journal) { this.openJournal(); return; }
    if (I.pressed.inventory) { this.openCards(); return; }
    if (I.pressed.map) { import('./levels-flow.js').then(m => m.openWorldMap()).catch(() => UI.toast('World map opens with the Pink Whale (after Level 15).')); return; }   // owner 2026-12-12 7:26 AM PT: MAP button now opens the map (codes FRESNO / ROSIE count)
    if (I.pressed.store) UI.toast('🛒 The store opens from the Merchant in this build.');
    if (I.pressed.forge) { this.openForge(); return; }
    if (I.pressed.nextSong) Audio.next();
    if (I.pressed.lock) this.toggleLock();
    if (I.pressed.lockNext || I.pressed.lockPrev) this.cycleLock(I.pressed.lockNext ? 1 : -1);
    if (I.pressed.weapon) this.cycleWeapon();
    if (I.pressed.potion) this.useCard('potion', true);
    if (I.pressed.headbutt) this.headbutt();
    if (I.pressed.interact && this.near && !this.talking) { const it = this.near; it.action(); this.emit('interact', it.id); return; }
    // microphone removed (owner 2026-12-05): pink hearts are absorbed by walking near them
    // attack: tap = combo strike, hold = charge, release = charged attack
    if (this.catPlay) { if (I.pressed.attack) this.catPlay.scratch && this.catPlay.scratch(); return; } // play-as-Cat: scratch only (catquests.js)
    if (this.blocking) return;   // holding BLOCK: no attacks (owner 2026-12-09 #2)
    if (I.pressed.attack2) this.useCard('lightning'); // attack 2: Lightning Bolt (G; slot 2 on pad / touch)
    if (I.pressed.attack && !(this.touchAttack && this.touchAttack())) this.strike();   // README 212: on touch the ATTACK button casts the attack picked on the bottom bar (js/hotbar212.js); off cooldown / no mana / Strike = the weapon hit
    if (I.pressed.aoe && this.touchAoe) this.touchAoe();   // README 212 AOE button (touch)
    if (I.charging > 0 && !this._chargeFx) { this._chargeFx = true; }
    if (I.charging > 0) { this._chargeGlow(I.charging); } else if (this._chargeFx) { this._chargeFx = false; this._chargeGlow(0); }
    if (I.chargeReleased) this.chargedAttack(I.chargeReleased);
    for (let i = 1; i <= 8; i++) if (I.pressed['skill' + i]) { const c = s.hotbar[i - 1]; if (c === 'strike') this.strike(); else if (c) this.useCard(c); }
    if (I.pressed.skillA) { const c = s.hotbar[1]; if (c) this.useCard(c); } if (I.pressed.skillB) { const c = s.hotbar[3]; if (c) this.useCard(c); }
  }
  // the charge light is created once, lights LIL SYNN only and is never toggled on/off (toggling a light recompiles shaders = a hitch)
  _chargeGlow(k) { const a = this.player.a; if (!this._cg) { this._cg = new B.PointLight('chargeL', V3(0, 1.2, 0.4), G.scene); this._cg.metadata = { global: true }; this._cg.parent = a.pivot; this._cg.diffuse = new B.Color3(1, 0.3, 0.8); this._cg.range = 4; this._cg.includedOnlyMeshes = a.meshes.slice(); }
    this._cg.intensity = k * 3; if (k >= 1 && !this._cgFull) { this._cgFull = true; Audio.sfx('note'); Input.rumble(0.2, 0.3, 80); } if (k === 0) this._cgFull = false; }

  // ---------------- combat ----------------
  nearestEnemy(range = 6, cone = 0.2, from = null) {
    const p = this.player.pos, f = from || V3(Math.sin(this.player.yaw), 0, Math.cos(this.player.yaw)); let best = null, bd = 1e9;
    for (const e of this.allTargets()) { const d = flat(e.pos.subtract(p)); const L = d.length(); if (L > range) continue; const dot = L > 0.01 ? B.Vector3.Dot(d.scale(1 / L), f) : 1; if (dot < cone) continue; const score = L * (1.5 - dot); if (score < bd) { bd = score; best = e; } }
    return best;
  }
  allTargets() { return [...this.enemies.filter(e => e.alive), ...this.targets.filter(t => t.active !== false), ...(this.bossFight && this.bossFight.target ? [this.bossFight.target] : [])]; }
  autoFace(range) {
    const p = this.player; const lt = p.lockTarget; let t = lt;
    if (!t) { const aa = Store.settings.aimAssist; if (aa > 0) t = this.nearestEnemy(range * (0.8 + aa * 0.6), 0.6 - aa * 0.9, Input.move.mag > 0.2 ? flat(this.cam.forward().scale(Input.move.y).add(V3(Math.cos(this.cam.yaw), 0, -Math.sin(this.cam.yaw)).scale(Input.move.x))).normalize() : null); }
    if (t) { const d = t.pos.subtract(p.pos); const y = Math.atan2(d.x, d.z); p.a.setYaw(lerpAngle(p.yaw, y, 0.85)); }
    return t;
  }
  strike() {
    const s = this.s; const w = WEAPONS[s.weapon] || WEAPONS.notes; if ((this.cool.strike || 0) > 0) return; if (this._fearBlocks()) return; if (Rewards.blockAttack(this)) return;   // riding the mount: no attacks
    this.cool.strike = w.cd; const t = this.autoFace(w.kind === 'ranged' ? w.range : w.range + 1.5);
    if (w.kind === 'ranged' && t && B.Vector3.Distance(t.pos, this.player.pos) < 1.7) { this.cool.strike = 0; return this.headbutt(); }   // too close to throw: headbutt
    // touch has no headbutt button (owner 2026-12-04: on-screen = melee, jump, dash only): the attack button headbutts in the headbutt lesson
    if (Input.device === 'touch' && this.story && this.story.lesson && this.story.lesson.id === 'headbutt') { this.cool.strike = 0; return this.headbutt(); }
    this.combo.n = this.combo.t > 0 ? this.combo.n + 1 : 1; this.combo.t = 3;
    this.player.a.attack(w.kind === 'ranged' ? 2.2 : 1.9); this.attacking = 0.22; Audio.sfx('swing'); this._wpnShow = true; VFX.attack(this.player, w.kind === 'ranged' ? 'ranged' : 'melee');   // owner log 153
    const wBroken = s.weapon !== 'notes' && this.gearBroken('w.' + s.weapon);   // a broken weapon keeps its reach and style but loses its stats: bare Notes damage, no level bonus
    const mult = this.dmgMul() * (wBroken ? 1 : Math.pow(1.16, (s.weapons[s.weapon] || 1) - 1)) * cardMul(s, 'strike');   // Strike is a card too: forge it
    let dmg = Math.max((wBroken ? WEAPONS.notes.dmg : w.dmg) * mult, Gear.strikeBase(this, 0) * this.dmgMul() * cardMul(s, 'strike')); let tag = '';   // a store weapon strikes at least best-Merchant x its value (gear.js)
    if (this.combo.n === 3) { dmg *= 1.5; tag = 'TRIPLE VERSE'; this.combo.n = 0; }
    const onBeat = Audio.onBeatNow(); if (onBeat) { dmg *= 1.25; }
    if (w.kind === 'ranged') { this.shoot(w.proj || 'star', dmg, t, onBeat, tag); const pr = this.projectiles[this.projectiles.length - 1]; if (pr) pr.strike = true; this.emit('strike'); return; }
    setTimeout(() => this.meleeHit(w.range, dmg, { tag, onBeat, splash: w.splash, strike: true }), 110);
    this.emit('strike');
  }
  meleeHit(range, dmg, opts = {}) {
    const p = this.player; const f = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)); let hitAny = false;
    for (const e of this.allTargets()) {
      const d = flat(e.pos.subtract(p.pos)); const L = d.length(); const r = range + (e.r || 0.4);
      if (L > r) continue; if (L > 0.3 && B.Vector3.Dot(d.normalize(), f) < (opts.cone ?? 0.25)) continue;
      this.damage(e, dmg, opts); hitAny = true;
      if (opts.splash) for (const o of this.enemies) if (o !== e && B.Vector3.Distance(o.pos, e.pos) < opts.splash) this.damage(o, dmg * 0.5, {});
      if (opts.strike) Gear.onStrikeHit(this, e, dmg);   // store weapon effects (chain lightning, lifesteal, burn)
    }
    if (hitAny) { this.hitStop(0.05); Input.rumble(0.5, 0.3, 90); this.cam.shake(0.06); if (opts.strike) wearWeapon(this); }
    if (opts.tag && hitAny) FX.floatText(opts.tag, p.pos.add(V3(0, 2.3, 0)), 'gold big');
    return hitAny;
  }
  damage(e, dmg, opts = {}) {
    if (this.elephant() && !opts.reflect) dmg += 1000; // Blue Elephant: +1000 damage
    { const fl = this.s && this.s.flags; if (fl && fl.dadCoffee && !opts.reflect && (opts.ranged || opts.area || opts.magic)) dmg += 72; } // Dad's coffee (637 E Dayton): +72 magic damage (spells + ranged)
    if (!opts.reflect) { dmg *= classDmgMul(this.s, opts) * (this._cardMul || 1) * (opts.fx ? 1 : Gear.dmgMul(this, opts));   // store gear damage_pct / magic_pct (gear.js)
      const av = this.s && this.s.gear && this.s.gear.lv && this.s.gear.lv.aviators; const avOn = av && !(this.gearBroken && this.gearBroken('g.aviators')); if (!opts.fx && Math.random() * 100 < (avOn ? av * 3 : 0) + Gear.critPct(this)) { dmg *= 1.5; opts.crit = true; } }   // Pink Aviators +3%/lv + store crit_pct   // Pink Aviators: +3% crit per level
    const p = this.player; const pos = e.pos.add(V3(0, (e.h || 0.8), 0)); e._lastBy = opts.lightning ? 'bolt' : 'std';
    // status core (README 6.4): his Strobe misses, his Mosh / On Beat / Hype, Purr crit; the mob's Off-Key, Bass Wall (physical), Echo Veil (magic),
    // Feedback (magic bounces back). Damage type: strikes / headbutts / cat swipes = physical; cards, area rings, lightning, star shots = magic.
    if (!opts.reflect && !opts.byCat) { const pm = p.statMods; if (pm) { if (pm.miss && Math.random() < pm.miss) { FX.floatText('MISS', pos, 'cyan'); return; } dmg *= pm.dmg;
        if (!opts.crit && !opts.fx && pm.crit && Math.random() * 100 < pm.crit) { dmg *= 1.5; opts.crit = true; } } }
    if (opts.crit) FX.floatText('CRIT', pos.add(V3(0, 0.5, 0)), 'gold');
    const magic = !!(opts.magic || opts.card || opts.area || opts.lightning || opts.ranged === 'star' || opts.psi); const em = e.statMods;
    if (em && !opts.reflect) { if (magic && em.reflectMagic && !opts.byCat) { FX.floatText('FEEDBACK', pos, 'cyan'); this.hurt(0.5, e.pos, 'magic'); return; }
      dmg *= em.taken * (magic ? em.takenMagic : em.takenPhys); }
    if (!opts.reflect) { if (opts.inflict) for (const id of opts.inflict) Status.apply(e, id, { source: 'LIL SYNN' }); if (opts.ranged === 'note' && !opts.byCat) Status.apply(e, 'notehit', { source: 'LIL SYNN' });
      if (e.onHit) Status.onHit(e); }
    if (e.dmgScale && e.dmgScale !== 1 && !opts.wish) dmg *= e.dmgScale;   // Purple Dragon: hits read at 80,000,000-HP scale (owner 2026-12-09)
    if (e.onHit) { const r = e.onHit(dmg, opts); if (r === 'block') { FX.floatText('BLOCK', pos, 'cyan'); Audio.sfx('bonk'); return; } FX.burst(pos, '#ffd6f5', 10, { min: 0.05, max: 0.12 }); FX.floatText(Math.round(dmg).toLocaleString() + (opts.onBeat ? ' ♪' : ''), pos, opts.onBeat ? 'gold' : ''); Audio.sfx('hit'); return; }
    if (!opts.reflect) Gear.lifesteal(this, dmg, opts);   // store lifesteal_pct (README 161)
    const killed = e.hit(dmg, p.pos, this, { kb: opts.kb ?? 6, stun: opts.stun }); FX.burst(pos, '#ffd6f5', 12, { min: 0.05, max: 0.14 });
    FX.floatText(Math.round(dmg) + (opts.onBeat ? ' ♪ ON BEAT' : ''), pos, opts.onBeat ? 'gold' : ''); Audio.sfx(killed ? 'hitBig' : 'hit');
  }
  headbutt() {
    if ((this.cool.headbutt || 0) > 0 || this._fearBlocks()) return; this.cool.headbutt = 0.6; this.autoFace(2);
    const p = this.player; p.a.attack(2.6); this.attacking = 0.25; p.vel.addInPlace(V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)).scale(5)); VFX.attack(p, 'headbutt');   // owner log 153
    setTimeout(() => { const hit = this.meleeHit(1.3, 4 * this.dmgMul(), { kb: 9, stun: 1.0, cone: 0.4 }); if (hit) { FX.floatText('BONK!', p.pos.add(V3(0, 2.1, 0)), 'big'); Audio.sfx('bonk'); this.emit('headbutt'); } }, 120);
  }
  chargedAttack(k) {
    const p = this.player; this.player.a.attack(1.4); this._wpnShow = true; this.attacking = 0.35; this.cam.shake(0.14); Input.rumble(0.8, 0.6, 180); Audio.sfx('shock');
    const dmg = (WEAPONS[this.s.weapon] || WEAPONS.notes).dmg * this.dmgMul() * (1.6 + k * 1.4); FX.ring(p.pos, 3.5 + k, '#ff4fd8', 0.45); FX.notes(p.pos.add(V3(0, 1.2, 0)), 10);
    for (const e of this.allTargets()) if (B.Vector3.Distance(flat(e.pos), flat(p.pos)) < 3.2 + k) this.damage(e, dmg, { kb: 10 });
    FX.floatText('BASS PULSE', p.pos.add(V3(0, 2.4, 0)), 'gold big'); this.emit('charged');
  }
  area(radius, mult, color, name) {
    const p = this.player; const inflict = name === 'bassdrop' ? ['bassshake'] : null; /* Bass Drop: Bass Shake (slow 40%) on every mob it hits */ const base = (WEAPONS[this.s.weapon] || WEAPONS.notes).dmg * this.dmgMul(); let dmg = base * mult;
    if (this.combo.t > 0 && this.combo.n >= 2 && name !== 'cello') { dmg *= 2; FX.floatText('ENCORE', p.pos.add(V3(0, 2.4, 0)), 'gold big'); this.combo.n = 0; }
    FX.ring(p.pos, radius, color, 0.5); FX.ring(p.pos, radius * 0.6, '#ffffff', 0.35); this.cam.shake(0.1); Input.rumble(0.7, 0.5, 160);
    for (const e of this.allTargets()) if (B.Vector3.Distance(flat(e.pos), flat(p.pos)) < radius + (e.r || 0.4)) this.damage(e, dmg, { kb: 9, area: true, inflict });
  }
  useCard(c, quick = false) {
    const s = this.s; if (!CARDS[c]) return; if (Rewards.blockAttack(this, c)) return; if (!s.cards.includes(c)) { if (!quick) UI.toast('You don\'t have that card yet'); return; }
    if ((this.cool[c] || 0) > 0) { UI.toast(`${CARDS[c].name} cooling down`); return; }
    { const sm = this.player.statMods; if (sm && sm.cantCast && c !== 'potion' && c !== 'manapotion') { UI.toast('🔇 Muted: no cards right now'); Audio.sfx('warn'); return; } if (sm && sm.cantAttack && CARDS[c] && CARDS[c].atk !== 'heal' && !['potion', 'manapotion', 'healnote', 'speed'].includes(c) && CARDS[c].atk !== 'shield') { UI.toast('😱 Too scared to attack'); return; } }
    const p = this.player; const D = cardView(s, c);   // README 217: forged attributes (reach) on a copy
    // 2026-12-09: mana cards (owner: "mana attacks like Lightning use mana"); Lightning costs 6 mana (PROPOSED)
    const mana = this.cheats.PINKMAGIC ? 0 : Math.round((c === 'lightning' ? 6 : D.mana || 0) * cardManaMul(s, c));   // README 217: Focus attribute
    if (mana && s.mana < mana) { UI.toast(`Not enough mana for ${D.name} (${mana}): pink hearts and mana potions refill it`); Audio.sfx('warn'); return; }
    this._cardMul = cardMul(s, c);   // forged card level (cards.js); damage() reads it for hits that land during this call
    try { if (D.atk) { if (this._newCard(c, D) === false) return; } else if (this._baseCard(c) === false) return; } finally { this._cardMul = 0; }
    if (mana) s.mana -= mana;
    this.cool[c] = cardCd(s, c) * Gear.cdMul(this); UI.updateHud(); this.emit('card', c);   // store gear card_cooldown_pct
  }
  // attack cards added 2026-12-09 (cards.js): area | shot | multi | cone | shield | heal | calm
  _newCard(c, D) {
    const p = this.player, s = this.s; const base = (WEAPONS[s.weapon] || WEAPONS.notes).dmg * this.dmgMul() * this._cardMul;
    if (D.atk === 'area') { let at = null; if (D.atTarget) { const t = this.autoFace(16); if (t) at = t.pos; } const sv0 = this._cardMul; this._cardMul = 1;
      if (at) { FX.ring(at, D.r, D.color || '#ff4fd8', 0.5); for (const e of this.allTargets()) if (B.Vector3.Distance(flat(e.pos), flat(at)) < D.r + (e.r || 0.4)) this.damage(e, base * D.mult, { kb: 6, area: true, card: true, stun: D.stun }); }
      else { FX.ring(p.pos, D.r, D.color || '#ff4fd8', 0.5); for (const e of this.allTargets()) if (B.Vector3.Distance(flat(e.pos), flat(p.pos)) < D.r + (e.r || 0.4)) this.damage(e, base * D.mult, { kb: 9, area: true, card: true, stun: D.stun }); }
      this._cardMul = sv0; p.a.attack(1.4); Audio.sfx('shock'); this.cam.shake(0.1); return; }
    if (D.atk === 'shot') { const t = this.autoFace(16); p.a.attack(2.2); const sv = this._cardMul; this._cardMul = 1; this.shoot('note', base * D.mult, t, Audio.onBeatNow()); this._cardMul = sv; return; }
    if (D.atk === 'multi') { const ts = this.allTargets().filter(e => B.Vector3.Distance(e.pos, p.pos) < 18).sort((a, b) => B.Vector3.Distance(a.pos, p.pos) - B.Vector3.Distance(b.pos, p.pos)).slice(0, D.n);
      if (!ts.length) { UI.toast('No target in range'); return false; } p.a.attack(2.2); ts.forEach((t, i) => setTimeout(() => this.shoot('note', base * D.mult, t, false), i * 90)); return; }
    if (D.atk === 'cone') { p.a.attack(1.9); this._wpnShow = true; this.autoFace(D.r); FX.ring(p.pos.add(V3(Math.sin(p.yaw) * 1.6, 0, Math.cos(p.yaw) * 1.6)), D.r * 0.6, '#ffd36a', 0.35); this.meleeHit(D.r, base * D.mult / this._cardMul, { kb: 8, cone: 0.35, tag: '' }); Audio.sfx('swing'); return; }
    if (D.atk === 'shield') { Status.apply(p, 'harmony', { duration: D.t, source: D.name }); FX.ring(p.pos, 2.2, '#ffd36a'); Audio.sfx('uiOk'); UI.toast(`${D.name}: every hit blocked for ${D.t} s`); return; }
    if (D.atk === 'heal') { if (D.heal) this.heal(D.heal); if (D.t) Status.apply(p, 'kindheart', { duration: D.t, source: D.name }); return; }   // Kind Word: Kind Heart (1-hit shield + heal)
    if (D.atk === 'calm') { this.calm = D.t; FX.ring(p.pos, 8, '#bfeaff', 0.8); Audio.sfx('bell'); return; }
  }
  _baseCard(c) {
    const s = this.s, p = this.player;
    switch (c) {
      case 'manapotion': if (!(s.mpotions > 0)) { UI.toast('No Mana Potions. Shadows drop them; the Merchant sells them for 3 SYN.'); return false; } if (s.mana >= s.maxMana) { UI.toast('Your mana is already full.'); return false; } s.mpotions--; s.mana = Math.min(s.maxMana, s.mana + 50); FX.notes(p.pos.add(V3(0, 1.4, 0)), 8, '#4fb8ff'); Audio.sfx('mana'); break;
      case 'shockwave': this.area(4.5, 1.4, '#ff4fd8', c); Audio.sfx('shock'); p.a.attack(1.5); break;
      case 'bassdrop': this.area(6.5, 2.4, '#9a4dff', c); Audio.sfx('boom'); p.a.attack(1.2); break;
      case 'cello': this.area(7, 0.3 * 10, '#ff5fb8', c); Audio.sfx('cello'); break;
      case 'potion': if (s.potions <= 0) { UI.toast('No Heart Potions. The Merchant sells them for 2 SYN.'); return false; } if (s.hearts >= s.maxHearts) { UI.toast('Your hearts are already whole.'); return false; } s.potions--; this.heal(2); Status.cleanse(p, 9, 'potion'); break;   // Heart Potion also cures Sour Note + Bleed
      case 'healnote': if (s.hearts >= s.maxHearts && !Status.cleanse(p, 1)) { UI.toast('Your hearts are already whole.'); return false; } this.heal(1); Status.cleanse(p, 1); FX.notes(p.pos.add(V3(0, 1.4, 0)), 8, '#7affc8'); break;   // Healing Note cleanses 1 debuff
      case 'speed': Status.apply(p, 'tempo', { duration: 6, source: 'Speed Tempo' }); UI.toast('⏩ Tempo · +50% speed'); FX.ring(p.pos, 2, '#29e0ff'); break;
      case 'sonic': { const cost = this.cheats.SONICBOOM ? 0 : 10; if (s.mana < cost) { UI.toast('Not enough pink mana: collect pink hearts'); return false; } s.mana -= cost; const t = this.autoFace(16); p.a.attack(2.2); this.shoot('note', 12 * this.dmgMul() * (this.cheats.SONICBOOM ? 3 : 1), t, Audio.onBeatNow()); break; }
      case 'soulsiphon': if (!Rewards.siphon(this)) return false; break;   // psychic drain (rewards.js, owner 2026-12-12 5:40 AM PT)
      case 'lightning': if (!castLightning(this)) return false; break; // attack 2 (2026-12-09): auto-targets the nearest foe in front, js/lightning.js
      case 'hiddenspell': { // owner 2026-12-07: 95% of a target's overall HP, more than any weapon
        const t = this.autoFace(22); if (!t) { UI.toast('No target in range'); return false; } const full = t.maxHp || t.hpMax || (t.boss && t.boss.phaseHp ? Math.max(...t.boss.phaseHp) : 0) || (t.hp || 300);
        p.a.attack(2.4); FX.burst(p.pos.add(V3(0, 1.4, 0)), '#ffe36a', 30, { up: 2 }); this.shoot('star', full * 0.95, t, false, 'hiddenspell'); Audio.sfx('portal'); break; }
      default: return false;
    }
  }
  heal(n) { const s = this.s; s.hearts = Math.min(s.maxHearts, s.hearts + n); FX.burst(this.player.pos.add(V3(0, 1, 0)), '#ff2d7a', 24); Audio.sfx('heart'); UI.updateHud(); }
  shoot(kind, dmg, target, onBeat, tag) {
    dmg *= (this._cardMul || 1);   // forged card level for shots fired by a card (Sonic Blast, Hidden Spell)
    const p = this.player; const start = p.pos.add(V3(Math.sin(p.yaw) * 0.5, 1.45, Math.cos(p.yaw) * 0.5));
    let dir; if (target) dir = target.pos.add(V3(0, target.h || 0.8, 0)).subtract(start).normalize();
    else { const f = this.cam.mode === 'fp' ? this.cam.cam.getForwardRay().direction : V3(Math.sin(p.yaw), 0.05, Math.cos(p.yaw)); dir = f.normalize(); }
    const m = B.MeshBuilder.CreatePlane('proj', { size: kind === 'note' ? 0.95 : 0.5 }, G.scene);   // note 0.6 -> 0.95 (2026-12-11 capture review: the note at a locked target read as a faint streak)
    m.billboardMode = 7; m.position.copyFrom(start);
    m.material = this._projMat || (this._projMat = {}); m.material = kind === 'note' ? (this._noteMat || (this._noteMat = spriteMat('noteM', Tex.note(G.scene), '#5ab8ff', 3.4))) : (this._starMat || (this._starMat = spriteMat('starM', Tex.sparkle(G.scene), '#ffe26a', 2.6)));
    this.projectiles.push({ m, dir, speed: kind === 'note' ? 18 : 22, life: 1.2, dmg, target, kind, onBeat, tag });
    Audio.sfx(kind === 'note' ? 'note' : 'swing');
  }
  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i]; pr.life -= dt;
      if (pr.target && pr.target.alive !== false && pr.target.pos) { const want = pr.target.pos.add(V3(0, pr.target.h || 0.8, 0)).subtract(pr.m.position).normalize(); pr.dir = B.Vector3.Lerp(pr.dir, want, Math.min(1, dt * 6)).normalize(); }
      pr.m.position.addInPlace(pr.dir.scale(pr.speed * dt)); pr.m.rotation.z += dt * 8;
      let hit = null; for (const e of this.allTargets()) { if (B.Vector3.Distance(pr.m.position, e.pos.add(V3(0, e.h || 0.8, 0))) < (e.r || 0.5) + 0.45) { hit = e; break; } }
      if (hit) { this.damage(hit, pr.dmg, { onBeat: pr.onBeat, ranged: pr.kind, kb: 4 }); if (pr.strike) { Gear.onStrikeHit(this, hit, pr.dmg); wearWeapon(this); } FX.burst(pr.m.position, pr.kind === 'note' ? '#5bbcff' : '#ffe26a', 16); }
      if (hit || pr.life <= 0) { pr.m.dispose(); this.projectiles.splice(i, 1); }
    }
  }
  hitStop(t) { this.timeScale = 0.05; clearTimeout(this._hs); this._hs = setTimeout(() => { if (!document.querySelector('#skillwheel:not(.hidden)')) this.timeScale = this.tactical ? 0.1 : 1; }, t * 1000); }   // tactical: HUD v7 hold-Attack menu keeps time slowed
  enemyHitsPlayer(e, dmg) {
    const em = e.statMods; if (em && (em.cantAct || em.cantAttack)) return false;
    if (em && em.miss && Math.random() < em.miss) { FX.floatText('MISS', this.player.pos.add(V3(0, 2, 0)), 'cyan'); return false; }   // the mob is Strobed
    const landed = this.hurt(dmg * (em ? em.dmg : 1), e.pos, 'melee');
    if (landed) { const t = MOB_STATUS[e.rangeMob ? 'rangeMob' : e.kind]; if (t && t.inflicts) for (const f of t.inflicts) if (Math.random() < f.chance) Status.apply(this.player, f.id, { duration: f.dur, stacks: f.stacks, source: e.kind }); }   // its debuffs (status-data.js)
    return landed; }
  _fearBlocks() { const sm = this.player && this.player.statMods; if (sm && sm.cantAttack) { if (!this._fearT || G.time - this._fearT > 1) { this._fearT = G.time; FX.floatText('😱', this.player.pos.add(V3(0, 2.1, 0)), 'cyan'); } return true; } return false; }
  // type: 'melee' (mob hits), 'magic' (boss orbs, rings, fans: anything thrown from a position), 'env' (hazards, drowning: not attacks)
  hurt(dmg, from, type) {
    const s = this.s, p = this.player; if (p.inv > 0 || this.cheats.GODMODE || this.cut) return false;
    if (this.tactical && type !== 'env') return false;   // HUD v7 (owner 2026-12-11): while the slowed-time attack menu is open, enemies deal no damage
    type = type || (from ? 'magic' : 'env');
    if (type !== 'env') {
      const pm = p.statMods;
      if (this.shieldT > 0 || (pm && pm.block) || Status.onHit(p)) { FX.floatText('BLOCK', p.pos.add(V3(0, 2, 0)), 'cyan'); p.inv = 0.3; Audio.sfx('bonk'); return false; }   // Harmony / Kind Heart (status core) + store shield_s
      if (pm && pm.reflectMagic && type === 'magic' && from) { FX.floatText('FEEDBACK', p.pos.add(V3(0, 2, 0)), 'cyan'); p.inv = 0.3; let tg = null, bd = 6; for (const t of this.allTargets()) { const d = B.Vector3.Distance(flat(t.pos), flat(from)); if (d < bd) { bd = d; tg = t; } } if (tg) this.damage(tg, 20 * this.dmgMul(), { reflect: true, kb: 6 }); return false; }
      if (pm) dmg *= pm.taken * (type === 'melee' ? pm.takenPhys : pm.takenMagic);   // Bass Wall (physical) / Echo Veil (magic)
      dmg *= Rewards.takenMul(this);   // mansion gear defense (rewards.js) · store defense_pct (melee) / magic_def_pct (magic) + elixir guard (gear.js, README 161)
      dmg *= Gear.takenMul(this, type);
      if (this.blocking) { const lv = (s.block && s.block.lv) || 1; const st = blockStats(lv);   // BLOCK (owner 2026-12-09 #2), forge.js
        if (Math.random() * 100 < st.dodge) { FX.floatText('DODGE', p.pos.add(V3(0, 2, 0)), 'cyan'); p.inv = 0.35; Audio.sfx('swing'); this.emit('block', type); VFX.shield(p, G.scene.getMeshByName('blockBubble')); return false; }
        const cut = blockCut(lv, type); dmg *= 1 - cut; FX.floatText(`BLOCK -${Math.round(cut * 100)}%`, p.pos.add(V3(0, 2, 0)), 'cyan'); Audio.sfx('bonk'); this.emit('block', type); VFX.shield(p, G.scene.getMeshByName('blockBubble'));
        s.hearts -= dmg; p.inv = 0.5; wearGear(this); Rewards.onHurt(this); UI.updateHud(); if (this.cheats.INFINITEHEARTS && s.hearts < 0.5) s.hearts = 0.5; if (s.hearts <= 0) this.faded(); return true; }
      const cd = classDef(s); if (cd) dmg *= 1 - cd;   // Echo Guardian
    }
    if (this.elephant()) { dmg *= 0.5; // Blue Elephant: magic + all-element resistance (half damage, PROPOSED reading)
      if (from && !this._reflecting) { let tg = null, bd = 4.5; for (const t of this.allTargets()) { const d = B.Vector3.Distance(flat(t.pos), flat(from)); if (d < bd) { bd = d; tg = t; } }
        if (tg) { this._reflecting = true; try { this.damage(tg, 4000, { kb: 10, reflect: true }); FX.floatText('REFLECT', p.pos.add(V3(0, 2.3, 0)), 'cyan'); FX.ring(p.pos, 2.2, '#6ab8ff', 0.35); } finally { this._reflecting = false; } } } }
    if (type !== 'env' && Math.random() * 100 < Gear.dodgePct(this)) { FX.floatText('DODGE', p.pos.add(V3(0, 2, 0)), 'cyan'); p.inv = 0.35; Audio.sfx('swing'); return false; }   // store gear dodge_pct
    if (Math.random() < this.blockChance()) { FX.floatText('BLOCK', p.pos.add(V3(0, 2, 0)), 'cyan'); p.inv = 0.4; return false; }
    s.hearts -= dmg; p.inv = 0.9; wearGear(this); Rewards.onHurt(this);   // knocked off the mount Audio.sfx('hurt'); this.cam.shake(0.18); Input.rumble(1, 0.8, 220);
    if (from) { const d = flat(p.pos.subtract(from)); if (d.length() > 0.01) p.vel.addInPlace(d.normalize().scale(6 * Gear.kbMul(this))); }   // store knockback_resist (README 161)
    FX.burst(p.pos.add(V3(0, 1.2, 0)), '#ff2d55', 16);
    if (this.cheats.INFINITEHEARTS && s.hearts < 0.5) s.hearts = 0.5;
    UI.updateHud(); if (s.hearts <= 0) this.faded(); return true;
  }
  async faded() {
    const s = this.s;
    if (Status.has(this.player, 'secondwind')) { Status.clear(this.player, 'secondwind'); s.hearts = 1; this.player.inv = 2; FX.burst(this.player.pos.add(V3(0, 1, 0)), '#ffe36a', 40); Audio.sfx('heart'); UI.toast('🔆 Second Wind: back on your feet', 2600); UI.updateHud(); return; }
    if (s.revives > 0) { s.revives--; s.hearts = s.maxHearts; this.player.inv = 2; FX.burst(this.player.pos.add(V3(0, 1, 0)), '#ffe36a', 40); Audio.sfx('heart'); UI.toast(`🔆 Revive Token: back on your feet (${s.revives} left)`, 3200); UI.updateHud(); this.save(); return; }   // store boost (gear.js)
    { const pl = this.player; for (const k in (pl.status || {})) Status.clear(pl, k, true); }   // fading clears every effect (Final Bar, Freeze Frame...)
    this.player.frozen = true; UI.fade(true); await UI.card('<small>You faded</small><h2>NOT YET</h2><p>"Even when you fall, there\'s a place to start again."</p>', 2200);
    s.hearts = s.maxHearts; const cp = s.checkpoint ? V3(s.checkpoint.x, 0, s.checkpoint.z) : this.world.spawnPoint;
    this.player.teleport(cp); this.enemies.forEach(e => { e.pos.copyFrom(e.home); e.state = 'idle'; e.hp = e.maxHp; }); this.bossFight && this.bossFight.reset && this.bossFight.reset();
    UI.fade(false); this.player.frozen = false; UI.updateHud();
  }
  onEnemyDefeated(e) {
    const s = this.s; this.addXP(Math.max(1, Math.round(e.d.xp * mobXpMul(curGameLevel(this))))); this.emit('defeat', e);   // README 6.10 XP x level scale (PROPOSED)
    // pink hearts for the mic + sometimes a broken heart or potion
    const n = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < n; i++) this.pickups.add('pink', e.pos.add(V3(0, 0.8, 0)), { vel: V3((Math.random() - .5) * 4, 4 + Math.random() * 2, (Math.random() - .5) * 4) });
    rollDrops(this, e);   // hearts, potions, mana potions, SYN, forge cards, gear, bows, quest items (loot.js, owner 2026-12-09 #6)
    if (this.cat) this.cat.onEnemyGone();
  }
  onPickup(it) {
    const s = this.s;
    if (it.kind === 'broken') { s.brokenBank += it.value * (s.heartBoost ? s.heartBoost.x : 1);   // Double Hearts boost doubles the bank, not the finale count
       s.brokenTotal += it.value; const hb0 = it.id && !s.collected[it.id] ? heartSongBars(s).bars : -1; if (it.id) s.collected[it.id] = 1; if (hb0 >= 0) { const hb1 = heartSongBars(s).bars; if (hb1 > hb0) UI.toast(hb1 >= BARS ? '♪ Heart song complete: all of Rescue You (Acoustic) is rebuilt' : `♪ Heart song: ${hb1} / ${BARS} bars of Rescue You (Acoustic) rebuilt`); } Audio.sfx('heart'); FX.burst(it.mesh.position, '#ff2d7a', 18); FX.floatText('+💔', it.mesh.position, ''); this.emit('broken', it); }
    if (it.kind === 'pink') { Status.cleanse(this.player, 1); s.mana = Math.min(s.maxMana, s.mana + 20); Audio.sfx('mana'); FX.notes(this.player.pos.add(V3(0, 1.6, 0)), 5); FX.floatText('+20 ♪', this.player.pos.add(V3(0, 2.2, 0)), 'big'); this.emit('mana'); }
    if (it.kind === 'health') { this.heal(s.maxHearts); this.emit('health'); }
    if (it.kind === 'potion') { s.potions++; Audio.sfx('pickup'); UI.toast('+1 Heart Potion'); }
    if (it.kind === 'syn') { s.syn += it.value; Audio.sfx('coin'); FX.floatText('+' + it.value + ' SYN', it.mesh.position, 'gold'); }
    if (isLoot(it.kind)) takeLoot(this, it);
    if (it.onTake) it.onTake(it);
    UI.updateHud();
  }
  // ---------------- lock-on ----------------
  setLock(t) { const p = this.player; p.lockTarget = t; if (!this._lockRing) { this._lockRing = B.MeshBuilder.CreateGround('lockRing', { width: 1.6, height: 1.6 }, G.scene); this._lockRing.material = spriteMat('lockM', Tex.ring(G.scene), '#ff2a4a', 2); this._lockRing.isPickable = false; }
    this._lockRing.setEnabled(!!t); if (t) { this.emit('lock'); } }
  toggleLock() {
    if (this.player.lockTarget) { this.setLock(null); return; }
    const t = this.nearestEnemy(18, -0.2, this.cam.forward());
    if (t) this.setLock(t); else this.cam.recenter(this.player.yaw);
  }
  cycleLock(dir) {
    const p = this.player; const cur = p.lockTarget; if (!cur) return; const f = this.cam.forward(); const r = V3(f.z, 0, -f.x);
    const list = this.allTargets().filter(e => B.Vector3.Distance(e.pos, p.pos) < 18).map(e => ({ e, a: B.Vector3.Dot(flat(e.pos.subtract(p.pos)).normalize(), r) })).sort((a, b) => a.a - b.a);
    const i = list.findIndex(x => x.e === cur); const n = list[(i + dir + list.length) % list.length]; if (n && n.e !== cur) { this.setLock(n.e); Audio.sfx('ui'); }
  }
  tapAt(x, y) { // touch: tap an enemy to lock on. scene.pick takes CSS pixels (Babylon applies the hardware scaling itself)
    // HUD v7 (owner 2026-12-11): a tap near a small mob also locks (40 px forgiveness); a tap on empty ground clears the lock
    if (this.state !== 'play' || this.cut || (UI.modalOpen && UI.modalOpen())) return;
    const pick = G.scene.pick(x, y, m => !!(m.metadata && m.metadata.enemy) && m.isEnabled());
    let e = pick && pick.hit ? pick.pickedMesh.metadata.enemy : null;
    if (!e) e = this._nearestOnScreen(this.enemies.filter(e => e.alive), x, y, t => t.pos, [0.3, 0.7], 40 * Math.max(1, Math.min(innerWidth, innerHeight) / 360));
    if (e) { this.setLock(e); Audio.sfx('ui'); } else if (this.player.lockTarget) this.setLock(null);
  }
  // ---------------- desktop click-to-move ----------------
  _screenOf(p) { // world -> CSS pixels on the canvas (null when behind the camera)
    const sc = G.scene, cam = sc.activeCamera, eng = G.engine; const w = eng.getRenderWidth(), h = eng.getRenderHeight(), k = eng.getHardwareScalingLevel();
    const v = B.Vector3.Project(p, B.Matrix.IdentityReadOnly, sc.getTransformMatrix(), cam.viewport.toGlobal(w, h));
    if (v.z < 0 || v.z > 1) return null; return { x: v.x * k, y: v.y * k };
  }
  _nearestOnScreen(list, x, y, posOf, lift, maxPx) {
    let best = null, bd = maxPx; for (const it of list) { const p = posOf(it); if (!p) continue; if (B.Vector3.Distance(p, this.player.pos) > 45) continue;
      for (const up of lift) { const s = this._screenOf(p.add(V3(0, up, 0))); if (!s) continue; const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = it; } } }
    return best;
  }
  clickAt(x, y, dbl) {
    if (this.state !== 'play' || this.cut || this.player.frozen || UI.modalOpen() || UI.dialogOpen()) return;
    const sc = G.scene; const p = this.player;
    // 1) enemy / practice target -> walk into range and strike
    let tgt = null; const ep = sc.pick(x, y, m => !!(m.metadata && m.metadata.enemy) && m.isEnabled()); if (ep && ep.hit) tgt = ep.pickedMesh.metadata.enemy;
    if (!tgt) tgt = this._nearestOnScreen(this.allTargets(), x, y, t => t.pos, [0.4, 1.0], 55);
    if (tgt) {
      const w = WEAPONS[this.s.weapon]; const reach = w.kind === 'ranged' ? Math.min(w.range || 8, 8) - 0.5 : 1.7;
      this.showClickMarker(tgt.pos, true);
      const hit = () => { if (!tgt.alive && tgt.alive !== undefined) return; const d = tgt.pos.subtract(p.pos); p.a.yawTarget = Math.atan2(d.x, d.z); Input.inject('attack'); };
      if (B.Vector3.Distance(flat(tgt.pos), flat(p.pos)) <= reach) hit(); else p.setClickGoal({ pos: () => tgt.pos, stop: reach, run: dbl || B.Vector3.Distance(tgt.pos, p.pos) > 10, onArrive: hit });
      return;
    }
    // 2) NPC / interactable -> walk there and use it
    const its = this.interactables.filter(i => i.enabled());
    let it = this._nearestOnScreen(its, x, y, i => (typeof i.pos === 'function' ? i.pos() : i.pos), [0.3, 1.1, 1.7], 70);
    const gq = this._groundPoint(x, y);
    // 2026-12-13 (README 145, meadow click-to-move 'stops short / overshoots'): the 70 px screen test ignored depth, so an interactable far
    // BEHIND the clicked ground (the meadow mailbox ~15 m back along the view) stole a floor click and he walked off toward it. Keep a
    // screen-picked interactable only when it is near the ground spot or in front of it (an NPC standing over the click).
    if (it && gq) { const ip = typeof it.pos === 'function' ? it.pos() : it.pos; const cp = sc.activeCamera.globalPosition;
      if (B.Vector3.Distance(flat(ip), flat(gq)) > 3 && B.Vector3.Distance(cp, ip) > B.Vector3.Distance(cp, gq) - 0.5) it = null; }
    if (!it && gq) { const q = gq; let bd = 1.6; for (const i of its) { const ip = typeof i.pos === 'function' ? i.pos() : i.pos; const d = B.Vector3.Distance(flat(ip), flat(q)); if (d < bd) { bd = d; it = i; } } }
    if (it) {
      const posOf = () => (typeof it.pos === 'function' ? it.pos() : it.pos); const ip = posOf(); this.showClickMarker(ip, true);
      const use = () => { this.updateInteract(); if (this.near === it && !this.talking) { it.action(); this.emit('interact', it.id); } };
      if (B.Vector3.Distance(flat(ip), flat(p.pos)) < it.r * 0.8) use(); else p.setClickGoal({ pos: posOf, stop: Math.min(1.4, it.r * 0.6), run: dbl, onArrive: use });
      return;
    }
    // 3) ground -> walk (double-click or a far spot runs)
    if (gq) {
      const q = gq; const far = B.Vector3.Distance(flat(q), flat(p.pos)) > 14;
      this.showClickMarker(q, false); p.setClickGoal({ pos: q, stop: 0.25, run: dbl || far }); this.emit('clickMove');
    }
  }
  // 2026-12-12 (owner 5:55 AM PT, README owner log 120: "in the underground area i cant click to go to an area"): the spot on the ground under
  // the cursor. Many floors are built with isPickable = false (the Underground's floor grid, parts of the meadow terrain), so a mesh pick alone
  // found nothing there. Now: the first pickable mesh OR the walkable surface along the same ray (World.groundAt, which hands over to the
  // cave floor when he is down there), whichever the ray meets first. Down in the Underground the spot is pulled back inside the cave plan.
  _groundPoint(x, y) {
    const sc = G.scene, cam = sc.activeCamera, w = this.world; if (!cam || !w) return null;
    const AM = G.actorMeshes || []; const gp = sc.pick(x, y, m => m.isPickable && m.isVisible && m.isEnabled() && !(m.metadata && m.metadata.enemy) && !AM.includes(m));   // README 175: him, the Cat, the Girl, Shadow Man never stop a ground click (the flaky Pool Grotto miss: the Cat stood in the ray)
    const ray = sc.createPickingRay(x, y, B.Matrix.Identity(), cam); const o = ray.origin, d = ray.direction;
    const maxT = Math.min(gp && gp.hit ? gp.distance : 1e9, 90);
    const under = (t) => { const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t; return py <= w.groundAt(px, pz, py); };
    let hitT = null;
    if (!under(0)) { let prev = 0; for (let t = 0.4; t <= maxT; t += 0.4) { if (under(t)) { let lo = prev, hi = t; for (let k = 0; k < 10; k++) { const m = (lo + hi) / 2; if (under(m)) hi = m; else lo = m; } hitT = hi; break; } prev = t; } }
    let q = null, src = 'none';
    if (hitT != null) { q = new B.Vector3(o.x + d.x * hitT, 0, o.z + d.z * hitT); q.y = w.groundAt(q.x, q.z, o.y + d.y * hitT + 0.3); src = 'terrain'; }
    else if (gp && gp.hit) { q = gp.pickedPoint.clone(); src = 'mesh'; }
    const cave = w.cave; if (q && cave && cave.under(this.player.pos.y)) { cave.constrain(q, 0.45); q.y = cave.floorAt(q.x, q.z); }
    this._lastGround = { src, mesh: gp && gp.hit ? gp.pickedMesh.name : null, x, y }; return q;
  }
  showClickMarker(pos, target) {
    if (!this._cm) {
      const m = B.MeshBuilder.CreateDisc('clickMark', { radius: 0.55, tessellation: 40 }, G.scene); m.rotation.x = Math.PI / 2; m.isPickable = false;
      m.material = spriteMat('clickMarkM', Tex.ring(G.scene), '#ff6ad5', 2.2); m.material.fogEnabled = false; m.material.zOffset = -2; this._cm = { m, t: 0, on: false };
      const inner = B.MeshBuilder.CreateDisc('clickDot', { radius: 0.12, tessellation: 20 }, G.scene); inner.parent = m; inner.position.z = -0.002; inner.isPickable = false;
      inner.material = spriteMat('clickDotM', Tex.dot(G.scene), '#ffd0f4', 2.4); inner.material.zOffset = -2;
    }
    const c = this._cm; c.target = target; c.pos = pos; c.t = 0; c.on = true; c.m.setEnabled(true); c.m.material.emissiveColor = B.Color3.FromHexString(target ? '#ffcf5a' : '#ff6ad5').scale(2.2);
  }
  _updateClickMarker(dt) {
    const c = this._cm; if (!c || !c.on) return; c.t += dt;
    const fading = !this.player.clickGoal; if (fading) c.fade = (c.fade || 0) + dt; else c.fade = 0;
    const live = this.player.clickGoal && typeof this.player.clickGoal.pos === 'function' ? this.player.clickGoal.pos() : c.pos;
    const y = this.world.groundAt(live.x, live.z, live.y + 0.5); c.m.position.set(live.x, y + 0.06, live.z);
    const k = 1 + 0.18 * Math.sin(c.t * 9) - (c.t < 0.18 ? (0.18 - c.t) * 3 : 0); const a = Math.max(0, 1 - c.fade / 0.35);
    c.m.scaling.setAll(k * (c.target ? 1.25 : 1) * (0.6 + 0.4 * a)); c.m.visibility = a; c.m.getChildMeshes()[0].visibility = a;
    if (a <= 0) { c.on = false; c.m.setEnabled(false); }
  }
  onClickMoveEnd() { /* marker fades on its own once the goal clears */ }
  // ---------------- weapons ----------------
  equipWeapon(k) {
    const s = this.s; if (!s.weapons[k]) return; s.weapon = k; this.attachWeapon(); UI.updateHud(); UI.toast(`${WEAPONS[k].ic} ${WEAPONS[k].name} equipped`); this.emit('equip', k);
  }
  cycleWeapon() { const ks = Object.keys(this.s.weapons); const i = ks.indexOf(this.s.weapon); this.equipWeapon(ks[(i + 1) % ks.length]); }
  // owner 2026-12-04: the held weapon (pink mic) is hidden except while a melee/charged attack clip plays
  _updateWeaponVis() { const w = this._wpn; if (!w) return; const a = this.player.a; if (this._wpnShow && !(a.attackT > 0)) this._wpnShow = false;
    const on = !!this._wpnShow; if (w.isEnabled() !== on) w.setEnabled(on); }
  attachWeapon() {
    if (this._wpn) this._wpn.dispose(); const k = this.s ? this.s.weapon : 'notes'; const MESH = { hammer: 'blade', gauntlets: 'blade', heartbow: 'wand', moonstaff: 'wand', starorb: 'wand', heartham: 'blade', meloswd: 'blade', goldbell: 'blade', bubble: 'wand', plushie: 'wand', notestorm: 'wand', butterfly: 'wand', boomerang: 'wand', shootingstar: 'wand', pinkcrystal: 'wand', candycomet: 'wand', dreamcatcher: 'wand', starbow: 'wand', crystalbow: 'wand', baton: 'wand' };   // 2026-12-09 weapons reuse existing meshes (no new assets)
    const mesh = k === 'notes' ? new B.TransformNode('noWeapon', G.scene) : makeWeaponMesh(MESH[k] || k);
    const hand = this.player.a.bone('handR');
    if (hand) { mesh.parent = hand; const sc = 1 / (this.player.a.scale * (hand.absoluteScaling ? 1 : 1)); mesh.scaling.setAll(1 / this.player.a.scale); mesh.position.set(0, 0, 0); mesh.rotation.set(Math.PI, 0, 0); }
    else { mesh.parent = this.player.a.body; mesh.position.set(0.32, 0.95, 0.15); }
    this._wpn = mesh; mesh.setEnabled(!!this._wpnShow);
  }
  // ---------------- merchant ----------------
  merchantAction(code) {
    const s = this.s; const [kind, a] = code.split(':'); const hud = () => { UI.updateHud(); };
    // pay(n, label, undo): SYN leaves the wallet now; when signed in the server confirms the spend (online.js walletTick) and,
    // if it refuses, undo() takes the item back and the SYN is restored (SECURITY 2026-12-09). A missing price is refused
    // (pay(undefined) used to turn SYN into NaN).
    const pay = (n, label, undo) => { n = Number(n); if (!Number.isFinite(n) || n <= 0) { UI.toast('That isn\u2019t for sale right now.'); return false; }
      if (!(s.syn >= n)) { UI.toast('Not enough SYN'); return false; } s.syn -= n; Audio.sfx('coin'); this.spendSyn(n, label, undo); return true; };
    if (kind === 'trade') { const b = a === 'all' ? Math.floor(s.brokenBank / 10) : Math.min(1, Math.floor(s.brokenBank / 10)); if (b > 0) { s.brokenBank -= b * 10; const syn = b + Gear.tradeBonus(this, b); s.syn += syn; Audio.sfx('coin'); UI.toast(`Traded ${b * 10} 💔 for ${syn} SYN`); this.emit('trade'); } }   // store gear syn_from_hearts_pct adds SYN (gear.js)
    if (kind === 'item' && a === 'potion' && pay(2, 'The Heart Potion', () => { s.potions = Math.max(0, s.potions - 1); hud(); })) { s.potions++; this.emit('buy'); }
    if (kind === 'card' && !s.cards.includes(a) && pay({ healnote: 6, speed: 8, bassdrop: 12 }[a], CARDS[a] ? CARDS[a].name : 'The card', () => { s.cards = s.cards.filter(c => c !== a); s.hotbar = s.hotbar.map(c => c === a ? null : c); hud(); })) { s.cards.push(a); const e = s.hotbar.indexOf(null); if (e >= 0) s.hotbar[e] = a; this.emit('buy'); }
    if (kind === 'wbuy' && WEAPONS[a] && !s.weapons[a] && pay(WEAPONS[a].price, WEAPONS[a].name, () => { delete s.weapons[a]; if (s.weapon === a) { s.weapon = 'notes'; this.attachWeapon(); } hud(); })) { s.weapons[a] = 1; this.equipWeapon(a); this.emit('buy'); }
    if (kind === 'upg' && WEAPONS[a] && s.weapons[a] < 10 && pay(s.weapons[a] * 3, `${WEAPONS[a].name} Lv ${s.weapons[a] + 1}`, () => { s.weapons[a] = Math.max(1, s.weapons[a] - 1); hud(); })) { s.weapons[a]++; UI.toast(`${WEAPONS[a].name} → Lv ${s.weapons[a]}`); this.emit('buy'); }
    if (kind === 'fcard' && pay(FORGE_PRICES[a], 'The forge card', () => { if (s.inv && s.inv[a] > 0) s.inv[a]--; hud(); })) { s.inv = s.inv || {}; s.inv[a] = (s.inv[a] || 0) + 1; UI.toast(`✦ ${a === 'forge_minor' ? 'Lucky Note' : a === 'forge_major' ? 'Harmony' : 'Perfect Pitch'} forge card`); this.emit('buy'); }   // owner 2026-12-09 #8
    if (kind === 'item' && a === 'mpotion' && pay(3, 'The Mana Potion', () => { s.mpotions = Math.max(0, (s.mpotions || 0) - 1); hud(); })) { s.mpotions = (s.mpotions || 0) + 1; giveCard(s, 'manapotion'); this.emit('buy'); }
    if (kind === 'repairall') repairAll(this);   // owner 2026-12-09: the Merchant repairs everything, store gear included, for SYN
    if (kind === 'repair' || kind === 'repairh') repairAt(this, a, kind === 'repairh' ? 'hearts' : 'syn', 'merchant');   // durability (README 6.9, 2026-12-09)
    if (kind === 'equip') this.equipWeapon(a);
    if (kind === 'hood' && s.hoodie < 10 && pay(s.hoodie * 4, `Neon Hoodie Lv ${s.hoodie + 1}`, () => { if ([4, 7, 10].includes(s.hoodie)) { s.maxHearts--; s.hearts = Math.min(s.hearts, s.maxHearts); } s.hoodie = Math.max(1, s.hoodie - 1); hud(); })) { s.hoodie++; if ([4, 7, 10].includes(s.hoodie)) { s.maxHearts++; s.hearts++; UI.toast('+1 max heart'); } this.emit('buy'); }
    UI.updateHud(); this.save();
  }
  // SYN spent in play: cheat SYN (ROSIE / master unlock, s.cheatSyn) goes first and never touches the account; the rest is
  // queued for the server (online.js walletTick -> rth_spend), which may refuse it -> undo() (SECURITY 2026-12-09)
  spendSyn(n, label, undo) {
    const s = this.s; const ch = Math.min(n, Math.max(0, +s.cheatSyn || 0)); if (ch) s.cheatSyn -= ch;
    const rest = n - ch; if (rest > 0 && Net.user) (this._spends || (this._spends = [])).push({ n: rest, cheat: ch, label, undo, reason: 'merchant' });
  }
  // ---------------- interactables ----------------
  addInteract(id, pos, label, action, opts = {}) { const it = { id, pos, label, action, r: opts.r || 2.2, enabled: opts.enabled || (() => true), verb: opts.verb || label, cave: !!opts.cave, labelFn: opts.labelFn || null }; this.interactables.push(it); return it; }
  removeInteract(id) { this.interactables = this.interactables.filter(i => i.id !== id); }
  updateInteract() {
    let best = null, bd = 1e9; const p = this.player.pos;
    const cv = this.world && this.world.cave, under = !!(cv && cv.under(p.y));
    for (const it of this.interactables) { if (!it.enabled()) continue; if (!!it.cave !== under) continue; const pp = typeof it.pos === 'function' ? it.pos() : it.pos; const d = B.Vector3.Distance(flat(pp), flat(p)); if (d < it.r && d < bd) { bd = d; best = it; } }
    if (best !== this.near) { this.near = best; this.refreshContext(); }
    else if (best && (typeof best.verb === 'function' || typeof best.labelFn === 'function') && (this._ctxT = (this._ctxT || 0) + 1) % 15 === 0) { const v = this._verbOf(best); if (v !== this._ctxV) this.refreshContext(); }   // README 218: verbs that change (Talk -> Give)
  }
  _verbOf(n) { try { return typeof n.verb === 'function' ? n.verb() : n.verb; } catch (e) { return 'Use'; } }
  refreshContext() { const n = this.near; const v = n ? this._verbOf(n) : null; this._ctxV = v; Input.setContext(n && !this.talking ? v : null); UI.prompt(n ? () => `${Input.glyph('interact')} ${typeof n.labelFn === 'function' ? n.labelFn() : n.label}` : null); }
  // ---------------- quest marker + minimap ----------------
  setMarker(pos) { this.markerPos = pos; if (!this.marker) { const m = B.MeshBuilder.CreateCylinder('arrow', { height: 0.08, diameterTop: 0, diameterBottom: 0.5, tessellation: 3 }, G.scene); m.scaling.set(1, 1, 1.8); m.material = glowMat('arrowM', '#ffcf5a', 2.2); m.isPickable = false; this.marker = m;
      // owner 2026-12-12 5:52 AM PT: "also the yellow arrow - make the tip green so user knows which way to go lol". The tip vertex is
      // found from the mesh itself (the far point of the flat triangle); a smaller copy of the same triangle, in bright green with the
      // same glow, sits on it sharing that tip, so the shaft stays gold and the point reads green.
      { const P = m.getVerticesData(B.VertexBuffer.PositionKind); let tx = 0, tz = 0, best = -1; for (let i = 0; i < P.length; i += 3) { const d = Math.hypot(P[i], P[i + 2] * 1.8); if (d > best + 1e-4) { best = d; tx = P[i]; tz = P[i + 2]; } }
        const k = 0.45; const tip = B.MeshBuilder.CreateCylinder('arrowTip', { height: 0.08, diameterTop: 0, diameterBottom: 0.5, tessellation: 3 }, G.scene); tip.parent = m; tip.scaling.setAll(k);
        tip.position.set(tx * (1 - k), 0.03, tz * (1 - k)); tip.material = glowMat('arrowTipM', '#3cff6b', 1.0); tip.isPickable = false; this.markerTip = tip; }
      // 2026-12-09 quest marker: a soft gold beam standing on the objective (one mesh, no light)
      const bm = B.MeshBuilder.CreateCylinder('questBeam', { height: 7, diameterTop: 0.15, diameterBottom: 0.55, tessellation: 10, cap: B.Mesh.NO_CAP }, G.scene); bm.material = glowMat('questBeamM', '#ffcf5a', 1.6, 0.32); bm.material.disableDepthWrite = true; bm.material.backFaceCulling = false; bm.isPickable = false; this.beam = bm; }
    this.marker.setEnabled(!!pos); this.beam.setEnabled(!!pos); }
  updateMarker(dt) {
    // HUD v7 touch: a red reticle drawn over the locked mob (DOM, one element; the ground ring stays too)
    { const el = this._ret || (this._ret = document.getElementById('lockRet')); const t = this.player && this.player.lockTarget;
      const sp = el && t && Input.device === 'touch' && t.pos ? this._screenOf(t.pos.add(V3(0, (t.d && t.d.size ? t.d.size * 0.5 : 0.5) + 0.1, 0))) : null;
      if (el) { if (sp) { el.style.transform = `translate3d(${sp.x.toFixed(1)}px,${sp.y.toFixed(1)}px,0)`; if (this._retOn !== true) { this._retOn = true; el.classList.remove('hidden'); } } else if (this._retOn !== false) { this._retOn = false; el.classList.add('hidden'); } } }
    if (this._lockRing && this.player.lockTarget) { const t = this.player.lockTarget; this._lockRing.position.set(t.pos.x, this.world.groundAt(t.pos.x, t.pos.z, t.pos.y + 1) + 0.06, t.pos.z); this._lockRing.rotation.y += dt * 2; this._lockRing.scaling.setAll(t.big ? 3 : 1); }
    if (!this.marker || !this.markerPos) return; const p = this.player.pos; const mp = typeof this.markerPos === 'function' ? this.markerPos() : this.markerPos; const d = flat(mp.subtract(p)); const L = d.length();
    this.marker.setEnabled(L > 2.5); this.markerDist = L;
    if (this.beam) { const by = mp.y && Math.abs(mp.y) > 0.01 ? mp.y : this.world.groundAt(mp.x, mp.z, p.y + 2); this.beam.setEnabled(L > 3); this.beam.position.set(mp.x, by + 3.5, mp.z); }
    if (L < 2.5) return; const yaw = Math.atan2(d.x, d.z);
    this.marker.position.set(p.x + Math.sin(yaw) * 1.1, p.y + 0.12, p.z + Math.cos(yaw) * 1.1); this.marker.rotation.y = yaw;
  }
  drawMinimap() {
    const now = performance.now(); if (now - (this._mmT || 0) < 100) return; this._mmT = now; // 10 Hz
    const c = this._mmC || (this._mmC = document.getElementById('minimap')); const x = this._mmX || (this._mmX = c.getContext('2d')); const W = c.width, R = W / 2, sc = 2.2; const p = this.player.pos; const yaw = this.cam.yaw;
    x.clearRect(0, 0, W, W); x.save(); x.beginPath(); x.arc(R, R, R - 2, 0, 6.283); x.clip(); x.fillStyle = 'rgba(30,14,50,.65)'; x.fillRect(0, 0, W, W);
    const to = (wx, wz) => { const dx = wx - p.x, dz = wz - p.z; const c2 = Math.cos(yaw), s2 = Math.sin(yaw); return [R + (dx * c2 - dz * s2) * sc, R - (dx * s2 + dz * c2) * sc]; };
    const dot = (wx, wz, col, r = 3) => { const [a, b] = to(wx, wz); if ((a - R) ** 2 + (b - R) ** 2 > R * R) return; x.fillStyle = col; x.beginPath(); x.arc(a, b, r, 0, 6.283); x.fill(); };
    x.strokeStyle = 'rgba(255,255,255,.15)'; for (const b of this.world.boxes) { const [a, bb] = to(b.x, b.z); if ((a - R) ** 2 + (bb - R) ** 2 < R * R) { x.save(); x.translate(a, bb); x.rotate(-yaw - (b.rot || 0) * 0 ); x.strokeRect(-b.hw * sc, -b.hd * sc, b.hw * 2 * sc, b.hd * 2 * sc); x.restore(); } }
    for (const it of this.pickups.items) if (it.kind === 'broken') dot(it.base.x, it.base.z, '#ff2d7a', 2.5);
    for (const e of this.enemies) dot(e.pos.x, e.pos.z, e.rangeMob ? '#ff9a5a' : '#ff4a4a', e.rangeMob ? 2.6 : 3);
    // 2026-12-11 (owner "where are the mobs on the training level"): while training, the nearest practice gloomling out of view
    // shows as a faint orange dot on the rim, so the outer-meadow mobs and the range pen are findable from anywhere
    if (this.story && this.s && !this.s.trainingDone) { let nb = null, nd = 1e9; for (const e of this.enemies) if (e.rangeMob && e.alive) { const d = Math.hypot(e.pos.x - p.x, e.pos.z - p.z); if (d < nd) { nd = d; nb = e; } }
      if (nb && nd * sc > R - 6) { let [a, b] = to(nb.pos.x, nb.pos.z); const d = Math.hypot(a - R, b - R); a = R + (a - R) / d * (R - 6); b = R + (b - R) / d * (R - 6); x.globalAlpha = 0.7; x.fillStyle = '#ff9a5a'; x.beginPath(); x.arc(a, b, 2.6, 0, 6.283); x.fill(); x.globalAlpha = 1; } }
    if (this.mmPoints) for (const m of this.mmPoints) dot(m.pos.x, m.pos.z, m.col, m.r || 3.5);
    if (this.markerPos) { const mp = typeof this.markerPos === 'function' ? this.markerPos() : this.markerPos; let [a, b] = to(mp.x, mp.z); const d = Math.hypot(a - R, b - R); if (d > R - 8) { a = R + (a - R) / d * (R - 8); b = R + (b - R) / d * (R - 8); } x.fillStyle = '#ffcf5a'; x.beginPath(); x.arc(a, b, 5, 0, 6.283); x.fill(); }
    x.restore(); x.fillStyle = '#fff'; x.beginPath(); const py = -(this.player.yaw - yaw); x.save(); x.translate(R, R); x.rotate(py); x.moveTo(0, -7); x.lineTo(5, 5); x.lineTo(-5, 5); x.closePath(); x.fill(); x.restore();
  }
  showEnemyBar(e) { /* compact: floating numbers carry the feedback */ }
  // ---------------- menus ----------------
  pause() {
    if (this.paused || this.cut) return; this.paused = true; this.state = 'play'; Input.releaseLock(); Audio.silence(true); this.emit('pause');
    const I = (n) => `<svg class="ic"><use href="#i-${n}"/></svg>`;
    const mi = (id, ic, l, cls = '') => `<button class="mitem ${cls}" id="${id}">${I(ic)}<span>${l}</span></button>`;
    const songs = Store.codes.unlocked.includes('JUNE23') ? mi('pSongs', 'note', 'Songs') : '';
    UI.openModal(`${UI.head('Paused', 'pause', this.s ? `Level ${this.s.level} · ${this.s.syn} SYN` : '')}<div class="pause-grid"><nav class="menu pmenu">${mi('pRes', 'play', 'Resume', 'primary')}${mi('pJ', 'book', 'Journal')}${mi('pC', 'cards', 'Cards &amp; Gear')}${mi('pForge', 'anvil', 'Find Logan (forge)')}${mi('pHSong', 'note', 'Heart Song')}${mi('pCodes', 'sparkle', 'Codes')}${this.catPlay ? mi('pCatLeave', 'back', 'Leave the Cat quest') : ''}
      ${mi('pSet', 'gear', 'Settings')}${mi('pHud', 'grid', 'Arrange controls')}${songs}${mi('pSave', 'save', 'Save')}${mi('pRestart', 'replay', 'Restart from checkpoint')}${mi('pMain', 'home', 'Main menu', 'quiet')}</nav></div>
      `, () => this.resume(), 'narrow');
    const q = s => document.querySelector(s);
    q('#pRes').onclick = () => this.resume();
    q('#pCodes').onclick = () => UI.openCodes(v => { const r = this.enterCode(v); if (this.s) { this.applyCodesToState(); UI.updateHud(); } return r; }, () => { this.paused = false; this.pause(); }, true); // owner 2026-12-09 1:56 AM PT: every code works in the pause menu too (true = pause-menu label only, no code is filtered)
    if (this.catPlay) q('#pCatLeave').onclick = () => { this.resume(); this.catPlay.leave(false); }; q('#pJ').onclick = () => this.openJournal(); q('#pForge').onclick = () => { UI.closeModal(); this.paused = false; this.openForge(); }; q('#pC').onclick = () => this.openCards(); q('#pHSong').onclick = () => this.openHeartSong();
    q('#pSet').onclick = () => UI.openSettings(() => { this.paused = false; this.pause(); }); q('#pHud').onclick = () => { this.paused = false; UI.openHudEditor(); };
    q('#pSave').onclick = () => { this.save(); UI.toast('Saved'); };
    q('#pRestart').onclick = () => { this.resume(); this.faded(); }; q('#pMain').onclick = () => { this.save(); location.reload(); };
    if (songs) q('#pSongs').onclick = () => this.openSongs();
  }
  resume() { UI.closeModal(); this.paused = false; Audio.silence(false); Input.uiOpen = false; this.emit('resume'); if (Input.device === 'kbm') Input.requestLock(); }
  openJournal() { this.paused = true; UI.openJournal(); this.emit('journal'); }
  openCards() { this.paused = true; UI.openCards(); this.emit('cards'); }
  openForge(tab) { this.paused = true; openForge(this, tab); }   // the workbench (owner 2026-12-09 #3)
  // the heart song (owner canon README row 38, built 2026-12-16 row 158): pieces of Rescue You (Acoustic) rebuilt by broken hearts
  openHeartSong() {
    const hs = heartSongBars(this.s); const full = hs.bars >= BARS;
    UI.openModal(`${UI.head('Heart Song', 'note', 'Rescue You (Acoustic)')}<p style="color:#bba7e8">Every broken heart you pick up rebuilds a few bars of the song. At the concert, the full song is the one you rebuilt.</p>
      ${barStrip(hs.bars)}<p class="hsong-count"><b>${hs.bars} / ${BARS}</b> bars rebuilt · ${hs.have} / ${hs.need} broken hearts</p>
      <div class="row"><button class="btn sm" id="hsBack">Back</button><button class="btn sm primary" id="hsPlay" ${hs.bars ? '' : 'disabled'}>${hs.bars ? (full ? 'Play the whole song' : 'Listen to what you rebuilt') : 'Pick up broken hearts first'}</button></div>`, () => { stopHeartSong(); this.resume(); }, 'narrow');
    const pb = document.getElementById('hsPlay');
    pb.onclick = () => { if (pb.dataset.on) { stopHeartSong(); pb.dataset.on = ''; pb.textContent = 'Listen again'; return; }
      playHeartSong(hs.bars, (st, secs) => { if (st === 'loading') pb.textContent = 'Loading…'; if (st === 'playing') { pb.dataset.on = '1'; pb.textContent = `Stop (${Math.round(secs)} s)`; } if (st === 'done') { pb.dataset.on = ''; pb.textContent = 'Listen again'; } if (st === 'error') { pb.dataset.on = ''; pb.textContent = 'The song could not load'; } }); };
    document.getElementById('hsBack').onclick = () => { stopHeartSong(); this.paused = false; this.pause(); };
  }
  openSongs() {
    const list = Audio.list.tracks.filter(t => t.id !== Audio.list.endingTrackId);
    UI.openModal(`<h2>🎵 SONG SELECTOR</h2><p style="color:#bba7e8">The chosen song plays on repeat. Tap Random songs to go back to random play.</p>${list.map(t => `<div class="item"><div class="nm"><b>${t.title}</b><small>${t.folder}</small></div><button class="btn sm" data-song="${t.id}">Play</button></div>`).join('')}<div class="row"><span></span><button class="btn sm" id="sgRandom">Random songs</button><button class="btn sm primary" id="sgBack">Back</button></div>`, () => { this.paused = false; this.pause(); });
    document.querySelectorAll('[data-song]').forEach(b => b.onclick = () => { Store.codes.toggles.songRepeat = b.dataset.song; Store.saveCodes(); Audio.repeatId = b.dataset.song; Audio.playId(b.dataset.song); UI.toast('On repeat: ' + b.parentElement.querySelector('b').textContent); });
    document.getElementById('sgBack').onclick = () => { this.paused = false; this.pause(); };
    document.getElementById('sgRandom').onclick = () => { delete Store.codes.toggles.songRepeat; Store.saveCodes(); Audio.repeatId = null; Audio.next(); UI.toast('Back to random songs.'); };
  }
  masterUnlock() { const C = Store.codes; C.master = 1; C.toggles.LEVELSELECT = true; for (const k of Object.keys(CODES)) if (!CODES[k].toggle && !C.unlocked.includes(k)) C.unlocked.push(k); Store.saveCodes(); if (this.s) { this.applyCodesToState(); UI.updateHud && UI.updateHud(); }
    return '✔ MASTER: everything in the game is unlocked on this device.'; }
  enterCode(raw, pauseMenu = false) {
    const code = String(raw || '').toUpperCase().replace(/\s+/g, '');
    if (!code) return '';
    if (code === 'MESS') return 'That code is retired for now. Nothing changed.';
    // owner 2026-12-09 1:56 AM PT: "cheat code ROSIE unlocks everything in the game" (the old ROSIE play-as-Her slot stays retired: YELLOW DRESS does that)
    if (code === 'ROSIE') { const C = Store.codes; if (!C.unlocked.includes(code)) C.unlocked.push(code); C.cheated = true; Store.saveCodes(); this.masterUnlock(); return '✔ ROSIE: everything in the game is unlocked. <small style="color:#bba7e8">(cheat: this save can\'t earn the True ending)</small>'; }
    if (code === 'YELLOWDRESS') { const C = Store.codes; if (!C.unlocked.includes(code)) C.unlocked.push(code); Store.saveCodes(); if (this.s) this.save(); setTimeout(() => Store.setRosie(true, true), 900); return '✔ YELLOW DRESS: starting over in training as Her. Your LIL SYNN save is kept: pick "Back to my game" on the title screen anytime.'; }
    const c = CODES[code]; if (!c) return 'Hmm, that code doesn\'t do anything. Nothing changed.';
    const C = Store.codes; if (!C.unlocked.includes(code)) C.unlocked.push(code);
    let msg = c.msg; if (c.toggle) { C.toggles[code] = !C.toggles[code]; msg += C.toggles[code] ? ' ON' : ' OFF'; }
    if (c.mark) C.cheated = true; Store.saveCodes();
    if (code === 'FASTLANE' && this.s) { this.applyCodesToState(); Rewards.syncButtons(); this.save(); }   /* the Neon Ride on the 🔊 button anywhere riding is allowed (js/shadowdrive.js) */
    if (code === 'SYNTIENT') { if (this.s && this.world && !this.cut && !this.boss) { setTimeout(() => { try { UI.closeModal(); } catch (e) {} this.paused = false; Input.uiOpen = false; import('./syntient.js').then(m => m.openSyntientRoom(this)); }, 600); } else msg = 'The SYNTIENT room opens in play (not in a fight or a cutscene). Enter the code again from the pause menu.'; }   // README 5.5 (owner log 158)
    if (/^(CLOUDKINGDOM|GIANTGARDEN|CRYSTALSYMPHONY|SWEETKINGDOM|MUSICALDIMENSIONS|KITTENSANCTUARY)$/.test(code)) { if (this.s && this.world && !this.cut && !this.boss) { setTimeout(() => { try { UI.closeModal(); } catch (e) {} this.paused = false; Input.uiOpen = false; import('./dreamworlds.js').then(m => m.openDreamWorld(this, code)); }, 600); } else msg = 'Secret worlds open in play (not in a fight or a cutscene). Enter the code again from the pause menu.'; }
    if (code === 'ACOUSTIC') Audio.setAcoustic(!!C.toggles.ACOUSTIC);
    if (CODE_LOOKS[code] && this.s) { this.applyCodesToState(); Rewards.syncButtons(); this.save(); }   /* Wardrobe outfits (README 160) */
    if (code === 'FRESNO' && this.s) { this.applyCodesToState(); UI.updateHud && UI.updateHud(); this.save(); }
    // owner 2026-12-13 3:00 / 3:01 AM PT: DEVMOUNT / DEVFLY unlock + equip their mount (and ride it at once when riding is allowed here)
    if ((code === 'DEVMOUNT' || code === 'DEVFLY') && this.s) { this.applyCodesToState(); const id = code === 'DEVMOUNT' ? 'pinkwolf' : 'devdragon'; Rewards.selectMount(id); if (!Rewards.mounted() || Rewards.mountId !== id) this._devRide = id; this.save(); }
    try { applyCode(this, code); } catch (e) { console.warn('code', e); }   // README 181: codes act in play now (js/extras1218.js)
    return '✔ ' + msg + (c.mark ? ' <small style="color:#bba7e8">(cheat: this save can\'t earn the True ending)</small>' : '');
  }
  applyCodesToState() {
    const s = this.s, C = Store.codes; if (C.cheated) s.cheated = true; const rosie = false; // Her mode (YELLOW DRESS, internal slot name 'rosie') no longer unlocks everything or marks the save (owner 2026-12-05)
    // owner 2026-12-12 7:18 AM PT: FRESNO or ROSIE used before character Lv 15 -> jump to Lv 16 (once per save), on top of the code's normal job
    if ((C.unlocked.includes('FRESNO') || C.unlocked.includes('ROSIE')) && !s.flags.codeLv16) { s.flags.codeLv16 = 1; if ((s.level || 1) < 15) { s.level = 16; s.xp = 0; try { onLevelUp(this); } catch (e) {} UI.toast && UI.toast('✦ CODE BOOST · Lv 16'); } }
    if (C.unlocked.includes('SHADOWMAN') && !s.flags.shadowDouble) { s.flags.shadowDouble = 1; s.maxHearts *= 2; s.hearts = s.maxHearts; }
    if (C.unlocked.includes('CELLO') || rosie) { if (!s.cards.includes('cello')) s.cards.push('cello'); s.flags.celloCode = 1; }
    if (rosie) { for (const k of ['blade', 'wand', 'hammer']) s.weapons[k] = s.weapons[k] || 10; for (const k of ['healnote', 'speed', 'bassdrop', 'sonic']) if (!s.cards.includes(k)) s.cards.push(k); s.flags.skipTraining = 1; s.potions = Math.max(s.potions, 9); }
    if (C.master) {   // MASTER: absolutely everything (owner-only)
      for (const k of Object.keys(WEAPONS)) s.weapons[k] = 15;
      for (const k of Object.keys(CARDS)) if (!s.cards.includes(k)) s.cards.push(k);
      s.maxHearts = Math.max(s.maxHearts, 20); s.hearts = s.maxHearts; s.maxMana = Math.max(s.maxMana, 300); s.mana = s.maxMana;
      // SYN from the master unlock is cheat SYN: it stays on this device (s.cheatSyn, online.js never syncs it). A save that used
      // ROSIE before 2026-12-09 has 999,999 with no cheatSyn: treat it all as cheat SYN.
      if (!(s.cheatSyn > 0) && s.syn >= 999999) s.cheatSyn = 999999; else if (s.syn < 999999) { s.cheatSyn = (+s.cheatSyn || 0) + (999999 - s.syn); s.syn = 999999; }
      s.potions = Math.max(s.potions, 99); s.level = Math.max(s.level, 99);
      s.flags.skipTraining = 1; s.flags.allLevels = 1; s.flags.celloCode = 1; s.flags.shadowDouble = 1;
      s.realm1 = Object.assign(s.realm1 || {}, { cleared: true, level2Intro: true, level2Cleared: true });
      // 2026-12-09 systems: Lightning Bolt (attack 2), the underground, every training quest, every Cat side quest, the Pink Whale level select
      s.flags.lightning = 1; s.flags.caveFound = 1; s.flags.catQuestsOpen = 1; s.flags.trailerOpen = 1; s.flags.allQuests = 1;
      giveLightning(s);
      s.lvl = Object.assign({ cur: 3, max: 3, done: {}, intro: {}, travel: {}, items: {}, whale: 0 }, s.lvl || {}); s.lvl.max = 369; s.lvl.whale = 1;
    }
    if (s.flags.lightning) giveLightning(s);
    // DEV mounts (owner 2026-12-13): unlocked in the save once the code was entered on this device (ROSIE / master unlock gives both too)
    for (const [code, id] of [['DEVMOUNT', 'pinkwolf'], ['DEVFLY', 'devdragon'], ['FASTLANE', 'neonride']]) if (C.unlocked.includes(code) && !unlocked(s, 'mount', id)) { unlock(this, 'mount', id); if (!(s.rewards && s.rewards.mount)) { s.rewards = s.rewards || { eq: {}, costume: null }; s.rewards.mount = id; } }
    if (C.unlocked.includes('MUSICBOX')) for (const k of ['blade', 'wand', 'hammer']) s.weapons[k] = s.weapons[k] || 1;
    Audio.setAcoustic && Audio.setAcoustic(!!(C.toggles && C.toggles.ACOUSTIC));   // ACOUSTIC mode (README 160)
    // Wardrobe outfit codes (README 160, js/wardrobe.js): GALAXY, CROWN, STAGELIGHTS, SHADOWHUNTER, LILLEGEND, JARRED
    for (const [code, ids] of Object.entries(CODE_LOOKS)) if (C.unlocked.includes(code)) for (const id of ids) if (!unlocked(s, 'costume', id)) unlock(this, 'costume', id);
  }
  // ---------------- tiny event bus for lessons ----------------
  emit(ev, a) { const hs = this.lessonHooks[ev]; if (hs) hs.slice().forEach(h => h(a)); }
  on(ev, fn) { (this.lessonHooks[ev] = this.lessonHooks[ev] || []).push(fn); return () => { this.lessonHooks[ev] = this.lessonHooks[ev].filter(f => f !== fn); }; }
  questLines() { return (this.story ? this.story.questLines() : []).concat(npcQuestLines(this)); }
  hint() { this.story && this.story.refreshObjective(); }
  onHotbarChanged(c) { this.emit('hotbar', c); }
  titleBack() { if (UI.modalOpen()) UI.modalBack && UI.modalBack(); }
}
