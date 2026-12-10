// LOOT (owner 2026-12-09 #6): mobs drop health potions, mana potions, gear, SYN coin, hearts, bows, forge cards and quest items.
// Added 2026-12-09 by Hark. Drop chances are PROPOSED for owner tuning (README owner log 95). GPU rule: every drop is an instance
// of one hidden template mesh per kind (entities.js Pickups), disposed on pickup, after 90 s on the ground, or on level teardown.
import { UI, WEAPONS } from './ui.js';
import { Audio } from './audio.js';
import { FX } from './entities.js';
import { addItem, itemName, GEAR } from './cards.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

// per defeated mob (independent rolls). Pink mana hearts (2-3) are always dropped as before.
export const DROPS = {
  broken: 0.55,         // broken heart (the heart bank: trade at the Merchant, spend at the Forge)
  potion: 0.12,         // Heart Potion
  mpotion: 0.10,        // Mana Potion (+50 mana)
  syn: 0.20,            // SYN coin: 1 + 1 per 3 realms
  forge_minor: 0.03, forge_major: 0.007, forge_perfect: 0.0015,
  gear: 0.02,           // Pink Aviators if you do not have them, else salvaged into 5 broken hearts
  bow: 0.015,           // Crystal Bow if you do not have it, else salvaged into 5 broken hearts
  questItem: 0.45,      // an NPC fetch quest's item, only from that quest's mob kind while the quest is active
};
const LOOK = ['mpotion', 'card', 'gear', 'xbow', 'qitem'];
export function isLoot(kind) { return LOOK.includes(kind); }
const up = () => V3((Math.random() - 0.5) * 3, 4.5 + Math.random() * 1.5, (Math.random() - 0.5) * 3);

export function rollDrops(g, e) {
  const s = g.s; const at = e.pos.add(V3(0, 0.8, 0)); const P = g.pickups; const r = Math.random;
  const realm = Math.max(1, Math.ceil(((g.world && g.world.levelSpec && g.world.levelSpec.n) || 1) / 41));
  if (r() < DROPS.broken) P.add('broken', at, { vel: up(), value: 1 });
  if (r() < DROPS.potion) P.add('potion', at, { vel: up() });
  if (r() < DROPS.mpotion) P.add('mpotion', at, { vel: up(), life: 90 });
  if (r() < DROPS.syn) P.add('syn', at, { vel: up(), value: 1 + Math.floor(realm / 3) });
  const fr = r(); const fc = fr < DROPS.forge_perfect ? 'forge_perfect' : fr < DROPS.forge_perfect + DROPS.forge_major ? 'forge_major' : fr < DROPS.forge_perfect + DROPS.forge_major + DROPS.forge_minor ? 'forge_minor' : null;
  if (fc) P.add('card', at, { vel: up(), life: 90, item: fc });
  if (r() < DROPS.gear) P.add('gear', at, { vel: up(), life: 90, item: 'aviators' });
  if (r() < DROPS.bow) P.add('xbow', at, { vel: up(), life: 90, item: 'crystalbow' });
  for (const q of g.questDrops || []) if (q.mob === e.kind && r() < (q.chance || DROPS.questItem) && q.want()) P.add('qitem', at, { vel: up(), life: 120, item: q.item, label: q.label });
}

export function takeLoot(g, it) {
  const s = g.s; const pos = it.mesh ? it.mesh.position : g.player.pos;
  if (it.kind === 'mpotion') { s.mpotions = (s.mpotions || 0) + 1; Audio.sfx('pickup'); UI.toast('+1 Mana Potion'); if (!s.cards.includes('manapotion')) { s.cards.push('manapotion'); const e = s.hotbar.indexOf(null); if (e >= 0) s.hotbar[e] = 'manapotion'; } }
  if (it.kind === 'card') { addItem(s, it.item); Audio.sfx('chest'); FX.burst(pos, '#ffd36a', 22); UI.toast(`✦ ${itemName(it.item)}`, 3000); }
  if (it.kind === 'gear') { s.gear = s.gear || {}; s.gear.lv = s.gear.lv || {};
    if (!s.gear.lv.aviators) { s.gear.lv.aviators = 1; Audio.sfx('chest'); UI.toast(`✦ Gear: ${GEAR.aviators.name} (forge it at the workbench)`, 3600); }
    else { s.brokenBank += 5; Audio.sfx('heart'); UI.toast('Spare gear salvaged: +5 💔 for the Forge'); } }
  if (it.kind === 'xbow') { if (!s.weapons.crystalbow) { s.weapons.crystalbow = 1; Audio.sfx('chest'); UI.toast(`✦ Weapon: ${WEAPONS.crystalbow.name} (switch weapons to use it)`, 3600); }
    else { s.brokenBank += 5; Audio.sfx('heart'); UI.toast('Spare bow salvaged: +5 💔 for the Forge'); } }
  if (it.kind === 'qitem') { addItem(s, it.item); Audio.sfx('pickup'); FX.floatText('+1 ' + (it.label || 'quest item'), pos, 'gold'); g.emit('questItem', it.item); }
  UI.updateHud();
}
