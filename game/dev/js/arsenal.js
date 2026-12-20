// ROAD TO HER · THE 14 MUSICAL WEAPONS + EACH CLASS'S 3RD AND 4TH ATTACK (README 6.7, README "Class choice at level 10"; README 198, Hark design,
// owner may change). Owner text: "More musical weapons, found and earned across the realms: Heart Hammer, Crystal Bow, Bubble Blaster, Melody Sword,
// Plushie Launcher, Note Storm, Butterfly Wand, Rainbow Boomerang, Shooting Star Launcher, Pink Crystal Staff, Golden Bell, Candy Comet, Dreamcatcher
// Staff, and the Magical Microphone (a special skin from the Lost Microphone quest)" = 14. The Crystal Bow already drops from mobs (cards.js); the
// Magical Microphone is the PINK quest skin (extras1218.js, never a combat weapon). The other 12 are new here. HOW THEY ARE EARNED (Hark design): the nine
// realm bosses (Heart Hammer R1 ... Pink Crystal Staff = The Mirror R9) and three secret worlds (Cloud Kingdom = Golden Bell, Sweet Kingdom = Candy Comet,
// Kitten Sanctuary = Dreamcatcher Staff). Code MUSICBOX gives every one. Each has a small special (below). Classes: README lists four attacks per
// class; two existed (Lv 10, Lv 20). The 3rd comes at Lv 30 and the 4th at Lv 40 (PROPOSED).
import { UI, WEAPONS, CARDS } from './ui.js';
import { WEAPON_ICON, CARD_ICON } from './icons.js';
import { CLASSES } from './progression.js';
import { Status } from './status.js';
import { Audio } from './audio.js';
import { FX } from './entities.js';
import { Store } from './save.js';
const B = window.BABYLON; const V3 = (x, y, z) => new B.Vector3(x, y, z);
const flat = v => V3(v.x, 0, v.z);
// sp = special on every strike: ring (burst ring r at the target), multi (n extra notes), echo (a second shot back after 0.45 s), heal (every nth strike mends 0.5),
// stun (area stun), mana (+n mana per strike), pierce (the nearest other foe is hit too), splash (existing melee splash)
export const MUSIC_WEAPONS = {
  heartham: { ic: '\u{1F498}', name: 'Heart Hammer', dmg: 22, range: 2.4, cd: 0.75, kind: 'melee', splash: 2.4, price: 0, sp: { heal: 5 }, realm: 1, icon: 'hammer' },
  bubble: { ic: '\u{1FAE7}', name: 'Bubble Blaster', dmg: 7, range: 12, cd: 0.22, kind: 'ranged', proj: 'note', price: 0, sp: {}, realm: 2, icon: 'wand' },
  meloswd: { ic: '\u{1F3B5}', name: 'Melody Sword', dmg: 18, range: 2.8, cd: 0.36, kind: 'melee', price: 0, sp: { mana: 1 }, realm: 3, icon: 'blade' },
  plushie: { ic: '\u{1F9F8}', name: 'Plushie Launcher', dmg: 14, range: 14, cd: 0.8, kind: 'ranged', proj: 'star', price: 0, sp: { ring: 2.6 }, realm: 4, icon: 'wand' },
  notestorm: { ic: '\u{1F300}', name: 'Note Storm', dmg: 6, range: 13, cd: 0.55, kind: 'ranged', proj: 'note', price: 0, sp: { multi: 2 }, realm: 5, icon: 'wand' },
  butterfly: { ic: '\u{1F98B}', name: 'Butterfly Wand', dmg: 9, range: 14, cd: 0.4, kind: 'ranged', proj: 'star', price: 0, sp: { heal: 6 }, realm: 6, icon: 'wand' },
  boomerang: { ic: '\u{1F308}', name: 'Rainbow Boomerang', dmg: 10, range: 14, cd: 0.6, kind: 'ranged', proj: 'star', price: 0, sp: { echo: 1 }, realm: 7, icon: 'bow2' },
  shootingstar: { ic: '\u{1F320}', name: 'Shooting Star Launcher', dmg: 20, range: 18, cd: 1.0, kind: 'ranged', proj: 'star', price: 0, sp: { ring: 3 }, realm: 8, icon: 'bow2' },
  pinkcrystal: { ic: '\u{1F48E}', name: 'Pink Crystal Staff', dmg: 13, range: 15, cd: 0.5, kind: 'ranged', proj: 'note', price: 0, sp: { pierce: 1 }, realm: 9, icon: 'wand' },
  goldbell: { ic: '\u{1F514}', name: 'Golden Bell', dmg: 14, range: 2.3, cd: 0.5, kind: 'melee', splash: 1.5, price: 0, sp: { stun: 0.7 }, dream: 'cloud', icon: 'hammer' },
  candycomet: { ic: '\u{1F36C}', name: 'Candy Comet', dmg: 15, range: 15, cd: 0.65, kind: 'ranged', proj: 'star', price: 0, sp: { ring: 2.2 }, dream: 'sweet', icon: 'wand' },
  dreamcatcher: { ic: '\u{1F578}\uFE0F', name: 'Dreamcatcher Staff', dmg: 12, range: 14, cd: 0.5, kind: 'ranged', proj: 'note', price: 0, sp: { mana: 2 }, dream: 'kitten', icon: 'wand' },
};
for (const [k, W] of Object.entries(MUSIC_WEAPONS)) { if (!WEAPONS[k]) WEAPONS[k] = { ic: W.ic, name: W.name, dmg: W.dmg, range: W.range, cd: W.cd, kind: W.kind, proj: W.proj, splash: W.splash, price: 0, arsenal: true }; WEAPON_ICON[k] = W.icon; }
export const ARSENAL_KEYS = Object.keys(MUSIC_WEAPONS);
// class attacks 3 and 4 (README "Class choice at level 10")
const NEW = {
  bladedash: { ic: '\u{1F4A8}', name: 'Blade Dash', desc: 'Bladesinger: dash 6 m forward cutting through foes, \u00d72.4', cd: 7, atk: 'dash', r: 3, mult: 2.4, cls: 'bladesinger' },
  rhythmcombo: { ic: '\u{1F941}', name: 'Rhythm Combo', desc: 'Bladesinger: for 8 s your hits chain: +50% damage', cd: 22, atk: 'buff', t: 8, mult: 1.5, cls: 'bladesinger' },
  chargedshot: { ic: '\u{1F3AF}', name: 'Charged Shot', desc: 'Starbow Ranger: one heavy arrow \u00d75 (10 mana)', cd: 8, atk: 'shot', mult: 5, mana: 10, cls: 'ranger' },
  piercenote: { ic: '\u{1F3BC}', name: 'Piercing High Note', desc: 'Starbow Ranger: six notes, \u00d71.9 each (18 mana)', cd: 14, atk: 'multi', n: 6, mult: 1.9, mana: 18, cls: 'ranger' },
  soundwave: { ic: '\u{1F30A}', name: 'Sound Wave', desc: 'Maestro: a wide cone 7 m, \u00d72.2 (10 mana)', cd: 8, atk: 'cone', r: 7, mult: 2.2, mana: 10, cls: 'maestro' },
  homingnotes: { ic: '\u{1F3B6}', name: 'Thrown Music Notes', desc: 'Maestro: eight homing notes, \u00d71.1 each (18 mana)', cd: 10, atk: 'multi', n: 8, mult: 1.1, mana: 18, cls: 'maestro' },
  taunt: { ic: '\u{1F4E3}', name: 'Feedback Taunt', desc: 'Echo Guardian: a screech 8 m: foes stunned 1.5 s', cd: 16, atk: 'area', r: 8, mult: 0.5, stun: 1.5, color: '#ff4f6a', cls: 'guardian' },
  counterecho: { ic: '\u{1F501}', name: 'Counter Echo', desc: 'Echo Guardian: blocks every hit for 4 s, then returns it as a ring \u00d73', cd: 24, atk: 'counter', t: 4, r: 6, mult: 3, cls: 'guardian' },
};
Object.assign(CARDS, NEW); Object.assign(CARD_ICON, { bladedash: 'blade', rhythmcombo: 'note', chargedshot: 'bow2', piercenote: 'note', soundwave: 'sonic', homingnotes: 'note', taunt: 'shock', counterecho: 'shield' });
CLASSES.bladesinger.cards.push('bladedash', 'rhythmcombo'); CLASSES.ranger.cards.push('chargedshot', 'piercenote'); CLASSES.maestro.cards.push('soundwave', 'homingnotes'); CLASSES.guardian.cards.push('taunt', 'counterecho');
export const CLASS_CARD_LV = [10, 20, 30, 40];
export function grantWeapon(g, k, why) { const s = g.s; if (!MUSIC_WEAPONS[k] || (s.weapons && s.weapons[k])) return false; s.weapons[k] = s.weapons[k] || 1; Audio.sfx('levelup'); UI.toast(`${WEAPONS[k].ic} New weapon: ${WEAPONS[k].name}${why ? ' (' + why + ')' : ''}`, 4200); UI.updateHud && UI.updateHud(); g.save && g.save(); return true; }
export const weaponForRealm = id => ARSENAL_KEYS.find(k => MUSIC_WEAPONS[k].realm === id);
export const weaponForDream = id => ARSENAL_KEYS.find(k => MUSIC_WEAPONS[k].dream === id);
let _g = null, _t = 0, _buff = 0, _sw = 0;
export function arsenalTick(g, dt) {
  const s = g.s; if (!s || g.state !== 'play') return;
  if (_g !== g) { _g = g;
    const dm = g.dmgMul.bind(g); g.dmgMul = () => dm() * (_buff > 0 ? 1.5 : 1);
    g.on('dreamDone', id => { const k = weaponForDream(id); if (k) grantWeapon(g, k, 'a gift from the secret world'); });
    g.on('strike', () => { const W = MUSIC_WEAPONS[g.s.weapon]; if (!W) return; const sp = W.sp, t = g.player.lockTarget || (g.autoFace && g.autoFace(W.range + 1)); const tp = t && t.pos; _sw++;
      if (sp.heal && _sw % sp.heal === 0 && g.s.hearts < g.s.maxHearts) { g.heal && g.heal(0.5); FX.floatText('\u2665', g.player.pos.add(V3(0, 2.2, 0)), 'gold'); }
      if (sp.mana) g.s.mana = Math.min(g.s.maxMana, g.s.mana + sp.mana);
      if (sp.multi && tp) for (let i = 1; i <= sp.multi; i++) setTimeout(() => { const o = V3(Math.cos(i * 2.1) * 0.9, 0, Math.sin(i * 2.1) * 0.9); g.shoot(W.proj, WEAPONS[g.s.weapon].dmg * 0.6 * g.dmgMul(), { pos: tp.add(o), alive: true, h: t.h }, false); }, 90 * i);
      if (sp.echo && t) setTimeout(() => { if (t.alive !== false) g.shoot(W.proj, WEAPONS[g.s.weapon].dmg * 0.8 * g.dmgMul(), t, false); }, 450);
      if (sp.ring && tp) setTimeout(() => { FX.ring(tp, sp.ring, '#ffb0e0', 0.4); for (const e of g.allTargets()) if (e !== t && B.Vector3.Distance(flat(e.pos), flat(tp)) < sp.ring) g.damage(e, WEAPONS[g.s.weapon].dmg * 0.7 * g.dmgMul(), { area: true, kb: 3 }); }, 350);
      if (sp.pierce && tp) { const o = g.allTargets().filter(e => e !== t && B.Vector3.Distance(e.pos, tp) < 6).sort((a, b) => B.Vector3.Distance(a.pos, tp) - B.Vector3.Distance(b.pos, tp))[0]; if (o) setTimeout(() => g.damage(o, WEAPONS[g.s.weapon].dmg * 0.6 * g.dmgMul(), { ranged: 'note' }), 160); }
      if (sp.stun) for (const e of g.allTargets()) if (B.Vector3.Distance(flat(e.pos), flat(g.player.pos)) < 3.2) e.stun = Math.max(e.stun || 0, sp.stun); });
    const nc = g._newCard.bind(g); g._newCard = function (c, D) { const p = this.player;
      if (D.atk === 'dash') { const f = V3(Math.sin(p.yaw), 0, Math.cos(p.yaw)); p.vel.addInPlace(f.scale(18)); p.a.attack(1.9); FX.ring(p.pos, D.r, '#ffd36a', 0.35); for (let i = 1; i <= 3; i++) setTimeout(() => this.meleeHit(D.r, (WEAPONS[this.s.weapon] || WEAPONS.notes).dmg * this.dmgMul() * D.mult / 3, { kb: 6, tag: '' }), 80 * i); Audio.sfx('dash'); return; }
      if (D.atk === 'buff') { _buff = D.t; UI.toast(`\u{1F941} ${D.name}: +50% damage for ${D.t} s`); FX.ring(p.pos, 2.4, '#ffd23f'); Audio.sfx('uiOk'); return; }
      if (D.atk === 'counter') { Status.apply(p, 'harmony', { duration: D.t, source: D.name }); FX.ring(p.pos, 2.2, '#ffd36a'); UI.toast(`\u{1F501} ${D.name}: every hit blocked for ${D.t} s, then returned`); const at = () => { FX.ring(p.pos, D.r, '#ff9a3a', 0.5); const b = (WEAPONS[this.s.weapon] || WEAPONS.notes).dmg * this.dmgMul(); for (const e of this.allTargets()) if (B.Vector3.Distance(flat(e.pos), flat(p.pos)) < D.r) this.damage(e, b * D.mult, { kb: 8, area: true, card: true }); Audio.sfx('boom'); }; setTimeout(at, D.t * 1000); return; }
      return nc(c, D); };
  }
  if (_buff > 0) _buff -= dt;
  if ((_t -= dt) > 0) return; _t = 2;
  if (s.cls && CLASSES[s.cls]) for (let i = 2; i < 4; i++) { const c = CLASSES[s.cls].cards[i]; if (c && s.level >= CLASS_CARD_LV[i] && !s.cards.includes(c)) { s.cards.push(c); UI.toast(`\u2726 New class attack: ${CARDS[c].name}`, 3800); } }
  if (Store.codes && Store.codes.unlocked && Store.codes.unlocked.includes('MUSICBOX')) giveAllMusical(g);   // code MUSICBOX: every musical weapon
}
export function arsenalRealmWin(g, realmId) { const k = weaponForRealm(realmId); if (k) grantWeapon(g, k, `Realm ${realmId} won`); }
export function giveAllMusical(g) { let n = 0; for (const k of ARSENAL_KEYS) if (grantWeapon(g, k)) n++; return n; }
