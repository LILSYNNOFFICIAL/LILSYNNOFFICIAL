// CARDS (owner 2026-12-09 #2-#4): attacks are cards that level up at the Forge, plus the card items you earn from NPC quests
// and mob drops: FORGE cards (raise a forge's success chance) and UNLOCK cards (unlock an attack, gear, a weapon, or another
// unlock). Added 2026-12-09 by Hark. Every number here is PROPOSED for owner tuning (README owner log 95, HANDOFF).
//  - s.cardLv[id]  attack card level 1..CARD_MAX (forged with hearts). Damage x(1 + 0.15 per level above 1), cooldown -3% per
//                  level (never below 70%).
//  - s.inv[id]     counts of card items (forge_minor / forge_major / forge_perfect, unlock_* cards) and quest items.
// New attack cards come from README 6.8 "More musical abilities" (Piano Strike, Drum Blast, Musical Note Storm, Harmony Shield,
// Pink Energy Burst) + the side-quest rewards Kind Word and Patience, and the class attacks from README "Class choice at level 10".
import { CARDS, WEAPONS } from './ui.js';
import { CARD_ICON, WEAPON_ICON } from './icons.js';

export const CARD_MAX = 10;
// attack cards: atk = how they fire (area | shot | multi | cone | shield | heal | calm | dash). mana = cost. cls = class-only.
const NEW_CARDS = {
  manapotion: { ic: '💧', name: 'Mana Potion', desc: 'Restores 50 mana (uses a mana potion)', cd: 1, item: true },
  drumblast: { ic: '🥁', name: 'Drum Blast', desc: 'Area 5 m, ×1.8', cd: 8, atk: 'area', r: 5, mult: 1.8, color: '#ff9a3a' },
  pianostrike: { ic: '🎹', name: 'Piano Strike', desc: 'One heavy note ×3 at your target (8 mana)', cd: 5, atk: 'shot', mult: 3, mana: 8 },
  notestorm: { ic: '🎼', name: 'Musical Note Storm', desc: 'Homing notes at up to 5 foes, ×1.3 each (20 mana)', cd: 14, atk: 'multi', n: 5, mult: 1.3, mana: 20 },
  energyburst: { ic: '💗', name: 'Pink Energy Burst', desc: 'Area 6 m, ×2.6 (25 mana)', cd: 16, atk: 'area', r: 6, mult: 2.6, mana: 25, color: '#ff2d9a' },
  harmony: { ic: '🛡️', name: 'Harmony Shield', desc: 'Blocks every hit for 4 s', cd: 25, atk: 'shield', t: 4 },
  kindword: { ic: '💬', name: 'Kind Word', desc: 'Mends 1 heart, shield for 3 s', cd: 25, atk: 'heal', heal: 1, t: 3 },
  patience: { ic: '⏳', name: 'Patience', desc: 'Every foe nearby stops still for 4 s', cd: 30, atk: 'calm', t: 4 },
  // class attacks (README "Class choice at level 10"): first at Lv 10, second at Lv 20 (PROPOSED)
  chorusslash: { ic: '🗡️', name: 'Chorus Slash', desc: 'Bladesinger: a sword wave 4.5 m in front, ×2.2', cd: 6, atk: 'cone', r: 4.5, mult: 2.2, cls: 'bladesinger' },
  crescendo: { ic: '🌀', name: 'Crescendo Spin', desc: 'Bladesinger: 360° spin 4 m, ×2.6', cd: 10, atk: 'area', r: 4, mult: 2.6, color: '#ffd36a', cls: 'bladesinger' },
  volley: { ic: '🏹', name: 'Melody Volley', desc: 'Starbow Ranger: a fan of note-arrows at up to 4 foes, ×1.6 each', cd: 7, atk: 'multi', n: 4, mult: 1.6, cls: 'ranger' },
  rainnotes: { ic: '🌧️', name: 'Rain of Notes', desc: 'Starbow Ranger: notes rain on your target area 5 m, ×2.4 (15 mana)', cd: 12, atk: 'area', r: 5, mult: 2.4, mana: 15, color: '#6ab8ff', atTarget: true, cls: 'ranger' },
  chordburst: { ic: '🎆', name: 'Chord Burst', desc: 'Maestro: circle 5.5 m, ×2.4 (15 mana)', cd: 9, atk: 'area', r: 5.5, mult: 2.4, mana: 15, color: '#c86aff', cls: 'maestro' },
  tempofreeze: { ic: '❄️', name: 'Tempo Freeze', desc: 'Maestro: every foe nearby stops still for 5 s (20 mana)', cd: 24, atk: 'calm', t: 5, mana: 20, cls: 'maestro' },
  barrier: { ic: '🔰', name: 'Sound Barrier', desc: 'Echo Guardian: blocks every hit for 5 s', cd: 20, atk: 'shield', t: 5, cls: 'guardian' },
  bassslam: { ic: '💢', name: 'Bass Drop Slam', desc: 'Echo Guardian: ground slam 5 m, ×2.2, stuns', cd: 11, atk: 'area', r: 5, mult: 2.2, stun: 1.2, color: '#9a4dff', cls: 'guardian' },
};
Object.assign(CARDS, NEW_CARDS);
Object.assign(CARD_ICON, { manapotion: 'potion', drumblast: 'shock', pianostrike: 'note', notestorm: 'sonic', energyburst: 'heart', harmony: 'shield', kindword: 'chat', patience: 'sparkle',
  chorusslash: 'blade', crescendo: 'shock', volley: 'bow2', rainnotes: 'note', chordburst: 'sparkle', tempofreeze: 'sparkle', barrier: 'shield', bassslam: 'bass' });

// new weapons: class weapons (README class table) + the Crystal Bow that mobs drop (README 6.7 "more musical weapons")
Object.assign(WEAPONS, {
  crystalbow: { ic: '🏹', name: 'Crystal Bow', dmg: 11, range: 15, cd: 0.45, kind: 'ranged', proj: 'note', price: 0, drop: true },
  starbow: { ic: '🏹', name: 'Starbow', dmg: 14, range: 17, cd: 0.45, kind: 'ranged', proj: 'star', price: 0, cls: 'ranger' },
  baton: { ic: '🪄', name: "Conductor's Baton", dmg: 11, range: 14, cd: 0.3, kind: 'ranged', proj: 'note', price: 0, cls: 'maestro' },
  gauntlets: { ic: '🥊', name: 'Amp Gauntlets', dmg: 20, range: 2.2, cd: 0.45, kind: 'melee', splash: 1.6, price: 0, cls: 'guardian' },
});
Object.assign(WEAPON_ICON, { crystalbow: 'bow2', starbow: 'bow2', baton: 'wand', gauntlets: 'hammer' });

// card items (inventory). Forge cards add to the success chance of one forge; unlock cards are used from the Forge's card pouch.
export const ITEM_CARDS = {
  forge_minor: { name: 'Forge Card · Lucky Note', desc: '+10% forge success', bonus: 10, kind: 'forge', ic: 'anvil', tier: 1 },
  forge_major: { name: 'Forge Card · Harmony', desc: '+20% forge success', bonus: 20, kind: 'forge', ic: 'anvil', tier: 2 },
  forge_perfect: { name: 'Forge Card · Perfect Pitch', desc: '+40% forge success', bonus: 40, kind: 'forge', ic: 'anvil', tier: 3 },
  unlock_drumblast: { name: 'Unlock · Drum Blast', desc: 'Adds the Drum Blast attack card', kind: 'unlock', card: 'drumblast', ic: 'cards' },
  unlock_pianostrike: { name: 'Unlock · Piano Strike', desc: 'Adds the Piano Strike attack card', kind: 'unlock', card: 'pianostrike', ic: 'cards' },
  unlock_notestorm: { name: 'Unlock · Musical Note Storm', desc: 'Adds the Musical Note Storm attack card', kind: 'unlock', card: 'notestorm', ic: 'cards' },
  unlock_energyburst: { name: 'Unlock · Pink Energy Burst', desc: 'Adds the Pink Energy Burst attack card', kind: 'unlock', card: 'energyburst', ic: 'cards' },
  unlock_harmony: { name: 'Unlock · Harmony Shield', desc: 'Adds the Harmony Shield card', kind: 'unlock', card: 'harmony', ic: 'cards' },
  unlock_kindword: { name: 'Unlock · Kind Word', desc: 'Adds the Kind Word card', kind: 'unlock', card: 'kindword', ic: 'cards' },
  unlock_patience: { name: 'Unlock · Patience', desc: 'Adds the Patience card', kind: 'unlock', card: 'patience', ic: 'cards' },
  unlock_healnote: { name: 'Unlock · Healing Note', desc: 'Adds the Healing Note card', kind: 'unlock', card: 'healnote', ic: 'cards' },
  unlock_bassdrop: { name: 'Unlock · Bass Drop', desc: 'Adds the Bass Drop card', kind: 'unlock', card: 'bassdrop', ic: 'cards' },
  unlock_aviators: { name: 'Unlock · Pink Aviators', desc: 'Gear: +3% critical hits and +0.3 mana/s per level', kind: 'unlock', gear: 'aviators', ic: 'eye' },
  unlock_crystalbow: { name: 'Unlock · Crystal Bow', desc: 'Weapon: ranged note-arrows', kind: 'unlock', weapon: 'crystalbow', ic: 'bow2' },
  unlock_heart: { name: 'Unlock · Heart Container', desc: '+1 max heart (permanent)', kind: 'unlock', heart: 1, ic: 'heart' },
  unlock_mana: { name: 'Unlock · Deep Breath', desc: '+20 max mana (permanent)', kind: 'unlock', mana: 20, ic: 'sonic' },
};
export const FORGE_CARDS = ['forge_minor', 'forge_major', 'forge_perfect'];

// gear (README 6.9: the look never changes; gear changes stats only). hoodie = s.hoodie (Merchant Lv 1-10, Forge to 30).
export const GEAR = {
  hoodie: { name: 'Neon Hoodie', desc: lv => `+${Math.min(50, (lv - 1) * 5.5).toFixed(1)}% block chance · +1 max heart at Lv 4, 7, 10`, ic: 'hoodie', max: 30 },
  aviators: { name: 'Pink Aviators', desc: lv => `+${lv * 3}% critical hits · +${(lv * 0.3).toFixed(1)} mana/s`, ic: 'eye', max: 30 },
};

export function cardLv(s, c) { return Math.max(1, (s.cardLv && s.cardLv[c]) || 1); }
// README 217 (OWNER DIRECTIVE D14): forging an ability card at Logan also adds ATTRIBUTES at card Lv 3, 6 and 9 (s.cardAff[id], Hark design):
//   power +12% this card's damage · swift -10% cooldown · focus -25% mana cost · reach +20% radius / range of its area
export const CARD_AFFIX = { power: { name: 'Power', desc: '+12% damage' }, swift: { name: 'Swift', desc: '-10% cooldown' }, focus: { name: 'Focus', desc: '-25% mana cost' }, reach: { name: 'Reach', desc: '+20% radius' } };
export const AFFIX_AT = [3, 6, 9];
export function cardAff(s, c) { return (s && s.cardAff && s.cardAff[c]) || []; }
const affN = (s, c, k) => cardAff(s, c).filter(a => a === k).length;
export function cardMul(s, c) { return (1 + 0.15 * (cardLv(s, c) - 1)) * (1 + 0.12 * affN(s, c, 'power')); }
export function cardCd(s, c) { const d = CARDS[c]; if (!d) return 0; return d.cd * Math.max(0.7, 1 - 0.03 * (cardLv(s, c) - 1)) * Math.pow(0.9, affN(s, c, 'swift')); }
export function cardManaMul(s, c) { return Math.pow(0.75, affN(s, c, 'focus')); }
// the definition a cast uses (reach widens r); a copy, so CARDS itself never changes
export function cardView(s, c) { const D = CARDS[c]; if (!D) return D; const n = affN(s, c, 'reach'); if (!n || !D.r) return D; return Object.assign({}, D, { r: D.r * Math.pow(1.2, n) }); }
// pick the attribute a card gains at a milestone (rnd injectable)
export function rollCardAffix(s, c, rnd = Math.random) { const ks = Object.keys(CARD_AFFIX).filter(k => k !== 'reach' || (CARDS[c] && CARDS[c].r)).filter(k => k !== 'focus' || (CARDS[c] && (CARDS[c].mana || c === 'lightning')));
  const k = ks[Math.floor(rnd() * ks.length) % ks.length]; s.cardAff = s.cardAff || {}; (s.cardAff[c] = s.cardAff[c] || []).push(k); return k; }
export function isAttackCard(c) { const d = CARDS[c]; return !!d && !d.item && c !== 'potion' && c !== 'manapotion'; }
export function addItem(s, id, n = 1) { s.inv = s.inv || {}; s.inv[id] = (s.inv[id] || 0) + n; }
export function takeItem(s, id, n = 1) { if (!s.inv || (s.inv[id] || 0) < n) return false; s.inv[id] -= n; if (s.inv[id] <= 0) delete s.inv[id]; return true; }
export function giveCard(s, c) { if (!s.cards.includes(c)) s.cards.push(c); if (!s.hotbar.includes(c)) { const e = s.hotbar.indexOf(null); if (e >= 0) s.hotbar[e] = c; } }
export function itemName(id) { return (ITEM_CARDS[id] && ITEM_CARDS[id].name) || id; }
