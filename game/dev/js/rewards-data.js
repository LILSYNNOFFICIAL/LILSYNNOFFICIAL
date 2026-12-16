// REWARDS DATA (2026-12-12, owner 5:40-5:43 AM PT): the ONE tuning table for the mansion rewards: "gear, mount, one attack that is
// psychic power which drains hp and mp from target" + "the more grand fantasia style stuff we add in, the better".
// Grand Fantasia structure (stat gear in slots, a costume layer worn over it, a summoned mount) with ORIGINAL music-themed names.
// EVERY name and number here is PROPOSED: the owner renames / retunes here only. Logic: js/rewards.js. Unlocks: js/unlocks.js.

// ---- Soul Siphon: LIL SYNN's psychic drain (an attack card, locked until unlock kind 'skill' id 'soulsiphon') ----
export const SIPHON = {
  id: 'soulsiphon', name: 'Soul Siphon', ic: '🌀',
  range: 14,          // m (auto-targets the locked / nearest foe in front, like Lightning)
  cd: 8,              // s cooldown
  mana: 5,            // pink mana cost (it pays itself back on a mob that has MP)
  power: 10,          // base HP drained, x his level damage (+3%/lv) x gear damage x class; capped at the target's HP left
  hpHeal: 0.5,        // he heals by half the HP drained ...
  heartHp: 20,        // ... at 20 drained HP per heart (10 drained = +0.25 heart)
  maxHeal: 1,         // never more than 1 heart a cast
  mpDrain: 15,        // MP taken from a target that HAS MP (MOB_MP in status-data.js); none from a target without it
  mpGain: 0.6,        // he regains 60% of the MP drained as pink mana
};

// ---- gear: 5 stat slots (Grand Fantasia style), stats feed his damage / defense / move speed ----
// dmg: +% damage dealt · def: % less damage taken · spd: +% move speed. Totals capped by GEAR_CAPS.
export const SLOTS = [
  { id: 'head', name: 'Head', ic: '🎩' }, { id: 'body', name: 'Body', ic: '🧥' }, { id: 'hands', name: 'Hands', ic: '🧤' },
  { id: 'feet', name: 'Feet', ic: '👟' }, { id: 'accessory', name: 'Accessory', ic: '💍' },
];
export const GEAR_CAPS = { dmg: 30, def: 30, spd: 25 };
export const GEAR = {
  reverbcrown:   { slot: 'head', name: 'Reverb Crown', ic: '👑', dmg: 4, desc: '+4% damage' },
  bassline:      { slot: 'body', name: 'Bassline Coat', ic: '🧥', def: 8, desc: '8% less damage taken' },
  fadergloves:   { slot: 'hands', name: 'Fader Gloves', ic: '🧤', dmg: 6, desc: '+6% damage' },
  tempokicks:    { slot: 'feet', name: 'Tempo Kicks', ic: '👟', spd: 8, desc: '+8% move speed' },
  metronome:     { slot: 'accessory', name: 'Metronome Charm', ic: '⏱️', def: 5, spd: 3, desc: '5% less damage taken, +3% speed' },
};
// ---- costume layer: cosmetic only, worn OVER the stat gear (no stats). One cheap glow piece built in code ----
export const COSTUMES = {
  encorehalo: { name: 'Encore Halo', ic: '😇', color: '#ffd36a', desc: 'A gold ring of light over his head (looks only)' },
  // the Wardrobe (2026-12-16, README 160; js/wardrobe.js builds them): unlocked by codes or bought in the SYN store (stats.costume)
  galaxy: { name: 'Galaxy', ic: '🌌', look: true }, royalgold: { name: 'Royal Gold', ic: '👑', look: true }, stagelights: { name: 'Stage Lights', ic: '🎤', look: true },
  shadowhunter: { name: 'Shadow Hunter', ic: '🗡️', look: true }, lillegend: { name: 'LIL Legend', ic: '✨', look: true }, studio: { name: 'JARRED · Studio', ic: '🎧', look: true }, fresno: { name: 'JARRED · Fresno', ic: '🧢', look: true },
};

// ---- the ONE mount (locked until unlock kind 'mount' id 'wooferglider'): a low-poly hover speaker board built in code ----
export const MOUNTS = {
  wooferglider: { name: 'Woofer Glider', ic: '🔊', speed: 1.6, color: '#1a1030', glow: '#ff4fd8', desc: '+60% travel speed · no attacking while riding · knocked off by any hit' },
  // DEV mounts (owner 2026-12-13 3:00 / 3:01 AM PT, codes DEVMOUNT / DEVFLY; js/mounts.js). "+100 run speed" = x2.0 in the game's +N% unit.
  // sturdy = a hit does not knock him off (dev mounts; PROPOSED), attacks = the wolf's own attacks while riding, fly = free flight.
  pinkwolf: { name: 'Pink Wolf', ic: '🐺', speed: 2.0, color: '#ff8fc8', glow: '#ff8fc8', model: 'wolf', sturdy: true, attacks: true, dev: true, desc: '+100% run speed · Fang Snap / Pounce Rush / Moon Howl while riding · DEV' },
  devdragon: { name: 'Dev Dragon', ic: '🐉', speed: 2.0, color: '#5b2b93', glow: '#c23aa4', model: 'dragon', sturdy: true, fly: true, dev: true, desc: '+100% run speed · flies: Jump climbs, Crouch (C / ▼) descends · DEV' },
  // Shadow City car (2026-12-13, README owner log 152; js/shadowdrive.js): parked on every Shadow City level; code FAST LANE makes it a mount anywhere riding is allowed. PROPOSED.
  neonride: { name: 'Neon Ride', ic: '🚗', speed: 2.2, color: '#22113a', glow: '#ff4fd8', model: 'car', sturdy: true, vehicle: true, desc: '+120% speed · ram mobs by driving into them · parked on every Shadow City level, anywhere with code FAST LANE' },
};
// starter set handed out by the mansion (mansion-build fires these): 5 gear + 1 costume + the mount + Soul Siphon
export const STARTER_UNLOCKS = [
  ...Object.keys(GEAR).map(id => ({ kind: 'gear', id })), { kind: 'costume', id: 'encorehalo' },
  { kind: 'mount', id: 'wooferglider' }, { kind: 'skill', id: 'soulsiphon' },
];
