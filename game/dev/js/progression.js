// PROGRESSION (owner 2026-12-09 #7): player level, XP from grinding mobs, the +2 level rule before each game level, the class
// choice at Level 10 (README "Class choice at level 10", DECISIONS 8), slow mana regen (DECISIONS 6) and camps that come back so
// you can grind. Added 2026-12-09 by Hark. Every number below is PROPOSED for owner tuning (README owner log 95, HANDOFF).
//  XP to go from level L to L+1:   10 + 8 x (L - 1)                    (was 10 + 12 x (L - 1))
//  XP per mob:                     README 6.10 base (blob/bat 2, brute 5...) x (1 + (game level - 1) / 20)
//  Recommended player level:       Level 1-2 -> 1, then 1 + floor((n - 1) / 3.75)  (Level 41 -> 11, 123 -> 33, 369 -> 99)
//  Required to START a level:      recommended + 2 (training -> Level 1 needs player level 3). Levels you already cleared,
//                                  and saves with the level-select / master unlocks, are never gated.
//  Mana regen:                     1.5 mana / s (+ Pink Aviators 0.3 per level)
//  Camp respawn:                   a defeated camp mob returns after 45 s once you are 20 m away (grinding)
import { UI, WEAPONS } from './ui.js';
import { Audio } from './audio.js';
import { Store } from './save.js';
import { FX, Enemy } from './entities.js';
import { giveCard } from './cards.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const XP = { base: 10, step: 8 };
export function xpNeeded(level) { return XP.base + (Math.max(1, level) - 1) * XP.step; }
export function mobXpMul(n) { return 1 + Math.max(0, n - 1) / 20; }
export function recLevel(n) { if (n <= 2) return 1; return Math.min(99, 1 + Math.floor((n - 1) / 3.75)); }
export function gateLevel(n) { return recLevel(n) + 2; }
export const MANA_REGEN = 1.5, RESPAWN = { t: 45, away: 20 };

// which game level the player is on now: 0 = training, 1-2 = Realm 1 opening, 3-369 levels, 1001+ secret
export function curGameLevel(g) { const s = g.s; if (!s) return 0; if (s.area === 'level' && g.world && g.world.levelSpec) return g.world.levelSpec.n; if (s.area === 'realm1') return (s.realm1 && s.realm1.level) || 1; return 0; }
function cleared(s, n) { if (n === 1) return !!(s.realm1 && s.realm1.cleared); if (n === 2) return !!(s.realm1 && s.realm1.level2Cleared); return !!(s.lvl && s.lvl.done && s.lvl.done[n]); }
export function gateBypass(g, n) { const s = g.s, C = Store.codes || {}; return n > 369 || cleared(s, n) || !!(s.flags && s.flags.allLevels) || !!(g.cheats && g.cheats.LEVELSELECT) || !!C.master; }
// null when he may start level n, else { need, rec, have }
export function gateCheck(g, n) { if (gateBypass(g, n)) return null; const need = gateLevel(n), have = g.s.level; return have >= need ? null : { need, rec: recLevel(n), have }; }
export function grindHint(g) { const s = g.s; if (s.area === 'meadow') return 'Train at the target range east of Echo Rock: the practice shadows keep coming. Every shadow gives XP.';
  return 'The shadow camps on this level come back about 45 seconds after you clear them (walk 20 m away). Every shadow gives XP.'; }
let _lastGateMsg = 0;
export function gateMessage(g, n, chk, force) {
  const now = performance.now(); if (!force && now - _lastGateMsg < 9000) return; _lastGateMsg = now;
  const where = n === 1 ? 'the portal' : `Level ${n}`;
  UI.toast(`✦ Lv ${chk.need} needed for ${where} · you are Lv ${chk.have}`, 4200);
  UI.say('SHADOW MAN', `Not yet. ${where === 'the portal' ? 'The portal' : where} asks for level ${chk.need} (recommended ${chk.rec}, and two more to be safe). You are level ${chk.have}. ${grindHint(g)}`);
}

// ---------------- classes (README "Class choice at level 10"; names approved in DECISIONS 8) ----------------
export const CLASS_LEVEL = 10, CLASS_CARD2 = 20;
export const CLASSES = {
  bladesinger: { name: 'Bladesinger', role: 'Sword-focused melee mage', perk: '+15% melee damage', weapon: 'blade', cards: ['chorusslash', 'crescendo'], mul: { melee: 1.15 }, ic: 'blade' },
  ranger: { name: 'Starbow Ranger', role: 'Bow and arrow', perk: '+15% ranged damage', weapon: 'starbow', cards: ['volley', 'rainnotes'], mul: { ranged: 1.15 }, ic: 'bow2' },
  maestro: { name: 'Maestro', role: 'Pure caster', perk: '+20% card and magic damage · +30 max mana', weapon: 'baton', cards: ['chordburst', 'tempofreeze'], mul: { magic: 1.2 }, mana: 30, ic: 'note' },
  guardian: { name: 'Echo Guardian', role: 'Defensive', perk: '15% less damage taken · +1 max heart', weapon: 'gauntlets', cards: ['barrier', 'bassslam'], def: 0.15, hearts: 1, ic: 'shield' },
};
export function classDmgMul(s, opts = {}) { const C = s && s.cls && CLASSES[s.cls]; if (!C || !C.mul || opts.reflect) return 1;
  const kind = opts.area || opts.magic || opts.lightning || opts.card ? 'magic' : opts.ranged ? 'ranged' : 'melee'; return C.mul[kind] || 1; }
export function classDef(s) { const C = s && s.cls && CLASSES[s.cls]; return C && C.def ? C.def : 0; }
function applyClass(g, id) {
  const s = g.s, C = CLASSES[id]; if (!C || s.cls) return; s.cls = id; s.flags.classAt = s.level;
  if (C.weapon && !s.weapons[C.weapon]) s.weapons[C.weapon] = 1;
  giveCard(s, C.cards[0]); if (s.level >= CLASS_CARD2) giveCard(s, C.cards[1]);
  if (C.mana) s.maxMana += C.mana; if (C.hearts) { s.maxHearts += C.hearts; s.hearts += C.hearts; }
  g.equipWeapon && s.weapons[C.weapon] && g.equipWeapon(C.weapon);
  Audio.sfx('levelup'); FX.burst(g.player.pos.add(V3(0, 1, 0)), '#ffcf5a', 60); UI.toast(`✦ You are a ${C.name}`, 3600); UI.updateHud(); g.save();
}
export function openClassChoice(g) {
  if (g.s.cls || UI.modalOpen()) return; g.paused = true; let pick = null;
  const draw = () => {
    const tiles = Object.entries(CLASSES).map(([k, C]) => `<button class="ctile cls ${pick === k ? 'active' : ''}" data-cls="${k}"><span class="ci">${iconHtml(C.ic)}</span><b>${C.name}</b><small>${C.role}</small><small class="perk">${C.perk}</small><small>Weapon: ${(WEAPONS[C.weapon] || {}).name || C.weapon} · Attacks: ${C.cards.map(c => cardName(c)).join(', ')} (second at Lv ${CLASS_CARD2})</small></button>`).join('');
    UI.openModal(`${UI.head('Choose your class', 'star', `Level ${CLASS_LEVEL}: everyone shares the base kit until now. Each class has its own weapon and attacks.`)}
      <div class="tiles clsgrid">${tiles}</div>
      <footer class="pf"><button class="btn sm ghost" id="clsLater">Decide later</button><button class="btn sm primary" id="clsGo" ${pick ? '' : 'disabled'}>${pick ? 'Become a ' + CLASSES[pick].name : 'Pick a class'}</button></footer>`, () => close(), 'wide');
    document.querySelectorAll('[data-cls]').forEach(b => b.onclick = () => { pick = b.dataset.cls; Audio.sfx('ui'); draw(); });
    document.getElementById('clsGo').onclick = () => { if (!pick) return; const p = pick; close(); applyClass(g, p); };
    document.getElementById('clsLater').onclick = () => { close(); UI.toast('Choose your class anytime from the Gear screen (or Logan’s forge, Card pouch).', 3600); };
  };
  const close = () => { UI.closeModal(); g.resume ? g.resume() : (g.paused = false); };
  draw();
}
let iconHtml = n => n, cardName = c => c;
export function setUiHelpers(ic, cn) { iconHtml = ic; cardName = cn; }
// called after every level-up (and once on load)
export function onLevelUp(g) {
  const s = g.s; if (!s) return;
  if (s.cls && s.level >= CLASS_CARD2) { const c2 = CLASSES[s.cls].cards[1]; if (!s.cards.includes(c2)) { giveCard(s, c2); UI.toast(`✦ New class attack: ${cardName(c2)}`, 3600); } }
  if (!s.cls && s.level >= CLASS_LEVEL && !s.flags.classAsked) { s.flags.classAsked = 1; const tryOpen = () => { if (g.cut || UI.modalOpen() || UI.dialogVisible() || g.state !== 'play') { setTimeout(tryOpen, 1500); return; } openClassChoice(g); }; setTimeout(tryOpen, 1200); }
}

// ---------------- per-frame: mana regen ----------------
export function progressionTick(g, dt) {
  const s = g.s; if (!s || s.mana >= s.maxMana) return;
  const av = (s.gear && s.gear.lv && s.gear.lv.aviators) || 0;
  const avOn = av && !(g.gearBroken && g.gearBroken('g.aviators'));   // a broken item gives no stats (2026-12-09)
  s.mana = Math.min(s.maxMana, s.mana + (MANA_REGEN + (avOn ? av * 0.3 : 0)) * (g.manaRegenMul ? g.manaRegenMul() : 1) * dt);   // store gear mana_regen_pct (gear.js)
}

// ---------------- grinding: camps come back ----------------
export function trackRespawn(g, w, e, kind, pos, opts, list) {
  const rec = { e, kind, pos: pos.clone(), opts, t: 0 }; list.push(rec);
  if (!w._respawnOn) { w._respawnOn = true; w.updaters.push(dt => { const p = g.player.pos; for (const r of list) { if (r.e.alive) continue; r.t += dt;
    if (r.t > RESPAWN.t && Math.hypot(p.x - r.pos.x, p.z - r.pos.z) > RESPAWN.away && g.world === w) { r.t = 0; const n = new Enemy(r.kind, r.pos, r.opts); n.respawned = true; g.enemies.push(n); r.e = n; } } }); }
}
