// ROAD TO HER · gear durability and repair (README 6.9 "Durability: weapons and gear wear and need repairs", 2026-12-09 Hark,
// owner list item 7). Weapons wear a little with every strike that lands; the Neon Hoodie and the Pink Aviators wear when a hit
// gets through. Broken (0%) gear gives NO stats but is never deleted. Repair to 100% at the Forge or at any Merchant, paying SYN
// or broken hearts. Old saves have no s.dura: everything starts at 100%. Store items are NOT worn (owner to decide: paid gear).
// Every number in DURA is PROPOSED for owner tuning (README 6.9 / HANDOFF 2026-12-09).
import { UI, WEAPONS } from './ui.js';
import { Audio } from './audio.js';
import { GEAR } from './cards.js';

export const DURA = {
  max: 100,            // % per item
  weaponPerHit: 0.25,  // a weapon loses 0.25% per strike that lands (about 400 hits from 100% to broken)
  gearPerHit: 0.5,     // hoodie and aviators lose 0.5% per hit that gets through (about 200 hits)
  warnAt: 20,          // a warning toast once when an item drops to 20%
  synPer: 10,          // repair cost: 1 SYN per 10% missing ...
  heartsPer: 5,        // ... or 1 broken heart per 5% missing
  tierEvery: 10,       // ... times 1 + floor((item level - 1) / 10): Lv 1-10 x1, Lv 11-20 x2, Lv 21-30 x3
};
// keys use '.' (merchant action codes split on ':'): w.<weapon id> · g.hoodie · g.aviators
export function duraItems(s) {
  const out = []; for (const k of Object.keys(s.weapons || {})) if (WEAPONS[k] && k !== 'notes') out.push({ key: 'w.' + k, name: WEAPONS[k].name, lv: s.weapons[k] || 1, ic: 'sword', type: 'weapon' });
  out.push({ key: 'g.hoodie', name: GEAR.hoodie.name, lv: s.hoodie || 1, ic: 'hoodie', type: 'gear' });
  const av = s.gear && s.gear.lv && s.gear.lv.aviators; if (av) out.push({ key: 'g.aviators', name: GEAR.aviators.name, lv: av, ic: 'eye', type: 'gear' });
  return out;
}
export function dura(s, key) { const v = s && s.dura && s.dura[key]; return v == null ? DURA.max : Math.max(0, v); }
export function isBroken(s, key) { return dura(s, key) <= 0; }
const nameOf = (s, key) => (duraItems(s).find(i => i.key === key) || { name: key }).name;
export function wear(g, key, amt) {
  const s = g.s; if (!s || !(amt > 0)) return; const before = dura(s, key); if (before <= 0) return;
  const after = Math.max(0, Math.round((before - amt) * 100) / 100); s.dura = s.dura || {}; s.dura[key] = after;
  if (before > DURA.warnAt && after <= DURA.warnAt && after > 0) UI.toast(`⚠ ${nameOf(s, key)} is wearing out (${Math.ceil(after)}%). Repair it at the Forge or a Merchant.`, 3600);
  if (after <= 0) { UI.toast(`✖ ${nameOf(s, key)} is broken: no stats until it is repaired (Forge or Merchant). It is not lost.`, 4200); Audio.sfx('warn'); }
}
export const wearWeapon = g => { const w = g.s && g.s.weapon; if (w && w !== 'notes') wear(g, 'w.' + w, DURA.weaponPerHit); };
export const wearGear = g => { const s = g.s; if (!s) return; wear(g, 'g.hoodie', DURA.gearPerHit); if (s.gear && s.gear.lv && s.gear.lv.aviators) wear(g, 'g.aviators', DURA.gearPerHit); };
export function repairCost(s, key) {
  const it = duraItems(s).find(i => i.key === key); if (!it) return null; const miss = DURA.max - dura(s, key); if (miss <= 0) return null;
  const tier = 1 + Math.floor((Math.max(1, it.lv) - 1) / DURA.tierEvery); return { miss, syn: Math.ceil(miss / DURA.synPer) * tier, hearts: Math.ceil(miss / DURA.heartsPer) * tier };
}
// pay 'syn' (through g.spendSyn: confirmed by the server when signed in, refunded + undone if refused) or 'hearts' (the bank)
export function repairAt(g, key, pay, where = 'forge') {
  const s = g.s, c = repairCost(s, key); if (!c) { UI.toast('Nothing to repair.'); return false; } const before = dura(s, key), name = nameOf(s, key);
  if (pay === 'hearts') { if (s.brokenBank < c.hearts) { UI.toast(`Not enough broken hearts (${c.hearts} needed)`); Audio.sfx('warn'); return false; } s.brokenBank -= c.hearts; }
  else { if (!(s.syn >= c.syn)) { UI.toast(`Not enough SYN (${c.syn} needed)`); Audio.sfx('warn'); return false; } s.syn -= c.syn; Audio.sfx('coin');
    g.spendSyn && g.spendSyn(c.syn, `The repair of ${name}`, () => { s.dura = s.dura || {}; s.dura[key] = before; UI.updateHud(); }); }
  s.dura = s.dura || {}; s.dura[key] = DURA.max; Audio.sfx('uiOk'); UI.toast(`✔ ${name} repaired to 100%${where === 'merchant' ? ' by the Merchant' : ''}`); g.emit && g.emit('repair', key); UI.updateHud(); g.save && g.save(); return true;
}
// rows for the Forge's and the Merchant's Repair tabs
export function repairRows(s) { return duraItems(s).map(i => ({ ...i, d: dura(s, i.key), cost: repairCost(s, i.key) })); }
