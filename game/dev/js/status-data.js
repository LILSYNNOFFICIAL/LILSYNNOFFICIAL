// STATUS DATA (owner 2026-12-12 2:49-2:53 AM PT, README owner log 114): the ONE tuning table for buffs / debuffs.
// "think final fantasy meets grand fantasia" (2:51 AM) + "only name them something different" (2:52 AM): classic FF-style MECHANICS
// (speed up / slow, physical / magic guard, regen, poison, blind, silence, berserk, sleep, stop, petrify, confuse, countdown KO,
// reflect, float, auto-revive) with ORIGINAL names in LIL SYNN's music theme. Every name and number here is PROPOSED: the owner
// renames / retunes here only. Shared by LIL SYNN, the Girl, the Cat and every mob (js/status.js).
// Fields: name, type 'buff' | 'debuff', dur (s), max (stacks), icon (CSS glyph: emoji or 1-2 letters, no textures), desc,
//   hard (hard control: never stacks, immunity after, diminishing re-apply, bosses resist), cantAct, cantCast, cantAttack,
//   speed (move mult), dmg (damage dealt mult), taken (all damage taken mult), takenPhys / takenMagic, miss (0..1 chance own hits miss),
//   block (blocks every hit), shieldHits (blocks N hits then ends), regen [amount, every s] (hearts for the player, % max HP for mobs),
//   dot [amount, every s] (same units), breakOnHit, confuse, crit (+% crit), blockMul (block chance mult), haze (screen haze),
//   countdown (KO when it runs out), reflectMagic, revive (revive once at 1 heart / 25% HP), at (stacks -> converts to another id),
//   cleanse (which cleanse kinds remove it: 'any' default for debuffs; 'potion' = Heart Potion too).
export const ST = {
  HARD_IMMUNE: 3,          // s of immunity after any hard control ends
  HARD_DR_WINDOW: 10,      // s: re-applied within this long after the last one ended -> shorter
  HARD_DR: [1, 0.5, 0.25], // duration multipliers for the 1st / 2nd / 3rd hit inside the window; a 4th inside the window is refused
  BOSS_HARD_MUL: 0.5,      // bosses: hard control lasts half as long
  BOSS_HARD_IMMUNE: 15,    // bosses: immune this long after hard control ends
  OFFKEY_HITS: 5,          // note hits on one mob that make it Off-Key
  CAT_PURR_RANGE: 3,       // m: the Cat this close gives Purr (refreshed while close)
};

export const STATUS = {
  // ---- buffs (FF equivalent in brackets, for the owner's reference only; never shown) ----
  tempo:      { name: 'Tempo', type: 'buff', dur: 6, icon: '⏩', speed: 1.5, desc: '+50% move speed' },                                   // [haste]
  basswall:   { name: 'Bass Wall', type: 'buff', dur: 10, icon: '🧱', takenPhys: 0.6, desc: '-40% physical damage taken' },                // [protect]
  echoveil:   { name: 'Echo Veil', type: 'buff', dur: 10, icon: '🫧', takenMagic: 0.6, desc: '-40% magic damage taken' },                  // [shell]
  goldenhour: { name: 'Golden Hour', type: 'buff', dur: 20, icon: '🌇', regen: [1, 5], desc: 'Mends 1 heart every 5 s' },                 // [regen]
  harmony:    { name: 'Harmony', type: 'buff', dur: 4, icon: '🛡️', block: true, desc: 'Blocks every hit' },
  kindheart:  { name: 'Kind Heart', type: 'buff', dur: 3, icon: '💗', shieldHits: 1, desc: 'Blocks the next hit' },
  mosh:       { name: 'Mosh', type: 'buff', dur: 8, icon: '🤘', dmg: 1.5, speed: 1.2, desc: '+50% damage, +20% speed, charges in' },        // [berserk]
  feedback:   { name: 'Feedback', type: 'buff', dur: 8, icon: '📢', reflectMagic: true, desc: 'Magic bounces back at the caster' },        // [reflect]
  lift:       { name: 'Lift', type: 'buff', dur: 30, icon: '🎈', desc: 'Floats over ground hazards' },                                     // [float] data only: no ground hazards read it yet
  secondwind: { name: 'Second Wind', type: 'buff', dur: 600, icon: '🔆', revive: true, desc: 'Revive once at 1 heart' },                   // [reraise]
  purr:       { name: 'Purr', type: 'buff', dur: 2, icon: '🐾', crit: 10, desc: '+10% critical hits (the Cat is close)' },
  onbeat:     { name: 'On Beat', type: 'buff', dur: 6, icon: '♪', dmg: 1.25, desc: '+25% damage' },                                       // data only: combo reward not wired yet
  hype:       { name: 'Hype', type: 'buff', dur: 8, icon: '🔥', max: 3, dmg: 1.15, desc: '+15% damage per stack' },                        // data only
  // ---- debuffs ----
  bassshake:  { name: 'Bass Shake', type: 'debuff', dur: 4, icon: '〰️', speed: 0.6, desc: 'Slowed 40%' },                                // [slow]
  sournote:   { name: 'Sour Note', type: 'debuff', dur: 8, icon: '🤢', dot: [0.25, 2], cleanse: 'potion', desc: 'Loses health over time' }, // [poison]
  bleed:      { name: 'Bleed', type: 'debuff', dur: 6, icon: '🩸', max: 3, dot: [0.25, 2], cleanse: 'potion', desc: 'Thorns: damage over time (stacks 3)' },
  strobe:     { name: 'Strobe', type: 'debuff', dur: 5, icon: '💡', miss: 0.5, desc: 'Half your hits miss' },                              // [blind]
  muted:      { name: 'Muted', type: 'debuff', dur: 4, icon: '🔇', cantCast: true, desc: 'No cards or abilities' },                       // [silence]
  fear:       { name: 'Fear', type: 'debuff', dur: 2, icon: '😱', cantAttack: true, desc: "Can't attack" },
  spores:     { name: 'Spores', type: 'debuff', dur: 4, icon: '🍄', speed: 0.75, haze: true, desc: 'Hazy and slowed 25%' },
  sundered:   { name: 'Sundered', type: 'debuff', dur: 6, icon: '⛓️', blockMul: 0.5, desc: 'Block chance halved' },
  offkey:     { name: 'Off-Key', type: 'debuff', dur: 6, icon: '🎵', taken: 1.2, desc: 'Takes +20% damage' },
  notehit:    { name: 'Notes', type: 'debuff', dur: 4, icon: '♫', max: ST.OFFKEY_HITS, at: 'offkey', desc: 'Note hits: 5 = Off-Key', quiet: true },
  nibbled:    { name: 'Nibbled', type: 'debuff', dur: 1.5, icon: '🦷', desc: 'A tiny bite (no effect)' },
  offbeat:    { name: 'Off-Beat', type: 'debuff', dur: 4, icon: '😵', confuse: true, desc: 'Left and right swapped' },                    // [confuse] (= the doc's "Dazed")
  finalbar:   { name: 'Final Bar', type: 'debuff', dur: 12, icon: '⏳', countdown: true, desc: 'When the count ends you fall · cleanse it' }, // [doom]
  stoneskin:  { name: 'Stone Skin', type: 'debuff', dur: 6, icon: '🪨', max: 3, speed: 0.8, at: 'setinstone', desc: 'Slowed; 3 stacks = Set in Stone' }, // [petrify, stacking]
  // ---- hard control (never stacks, immunity after, diminishing, bosses resist) ----
  frozen:     { name: 'Freeze Frame', type: 'debuff', dur: 5, icon: '🧊', hard: true, cantAct: true, desc: "Can't move or act" },        // [stop]; the goo shows "Goo'd"
  stun:       { name: 'Stun', type: 'debuff', dur: 1, icon: '💫', hard: true, cantAct: true, desc: "BONK! Can't act" },
  lullaby:    { name: 'Lullaby', type: 'debuff', dur: 8, icon: '💤', hard: true, cantAct: true, breakOnHit: true, desc: 'Asleep until hit' }, // [sleep]
  root:       { name: 'Pinned', type: 'debuff', dur: 2, icon: '📌', hard: true, speed: 0, desc: "Can't move" },
  setinstone: { name: 'Set in Stone', type: 'debuff', dur: 3, icon: '🗿', hard: true, cantAct: true, desc: 'Turned to stone' },
  mindlift:   { name: 'Mind Lift', type: 'debuff', dur: 1.6, icon: '🌀', hard: true, cantAct: true, desc: 'Held in the air by the Cat' },
};

// which effects a mob kind puts on itself (buffs) and on LIL SYNN (inflicts), per realm (STATUS_AND_MASTERY.md realm table).
// buffs: { id, when: 'aggro' | 'lowhp' | 'every', every (s), chance, dur? }   inflicts: { id, chance, dur?, stacks? } rolled when its hit lands
// steal: the Cat's Pickpaw table { common: loot kind, rare: loot kind, syn: amount } (PROPOSED; bosses: rare only)
// wired: true = built and tested this pass; false = data ready for that realm's art pass (the engine already reads it).
export const MOB_STATUS = {
  rangeMob:  { wired: true, buffs: [], inflicts: [{ id: 'nibbled', chance: 1 }], note: 'practice jellybeans: goo = Freeze Frame "Goo\'d" (jellybean.js), bite = Nibbled' },
  gloomling: { wired: true, buffs: [{ id: 'tempo', when: 'lowhp', chance: 0.5 }], inflicts: [], steal: { common: 'broken', rare: 'potion', syn: 1 } },
  moss:      { wired: true, buffs: [{ id: 'goldenhour', when: 'lowhp', chance: 1, dur: 10 }], inflicts: [{ id: 'spores', chance: 0.35 }], steal: { common: 'broken', rare: 'mpotion', syn: 1 } },
  fox:       { wired: true, buffs: [{ id: 'tempo', when: 'aggro', chance: 0.6, dur: 5 }], inflicts: [{ id: 'bleed', chance: 0.4 }], steal: { common: 'syn', rare: 'potion', syn: 2 } },
  blob:      { wired: true, buffs: [{ id: 'mosh', when: 'lowhp', chance: 0.7 }], inflicts: [{ id: 'fear', chance: 0.3 }], steal: { common: 'broken', rare: 'card', syn: 1 } },
  bat:       { wired: true, buffs: [], inflicts: [{ id: 'strobe', chance: 0.25, dur: 3 }], steal: { common: 'syn', rare: 'mpotion', syn: 1 } },
  wisp:      { wired: true, buffs: [{ id: 'echoveil', when: 'aggro', chance: 0.4 }], inflicts: [], steal: { common: 'broken', rare: 'mpotion', syn: 1 } },
  // later realms: data ready, wired with their art passes
  armor:     { wired: false, buffs: [{ id: 'basswall', when: 'aggro', chance: 0.8 }], inflicts: [{ id: 'sundered', chance: 0.35 }], steal: { common: 'syn', rare: 'gear', syn: 3 } },
  statue:    { wired: false, buffs: [{ id: 'echoveil', when: 'aggro', chance: 0.6 }], inflicts: [{ id: 'stoneskin', chance: 0.4 }], steal: { common: 'broken', rare: 'card', syn: 2 } },
  brute:     { wired: false, buffs: [{ id: 'mosh', when: 'lowhp', chance: 1 }], inflicts: [{ id: 'stun', chance: 0.25, dur: 1.5 }], steal: { common: 'potion', rare: 'gear', syn: 4 } },
  storm:     { wired: false, buffs: [{ id: 'tempo', when: 'every', every: 12, chance: 0.5 }], inflicts: [{ id: 'sournote', chance: 0.3 }], steal: { common: 'syn', rare: 'mpotion', syn: 2 } },
  gull:      { wired: false, buffs: [], inflicts: [{ id: 'strobe', chance: 0.4 }], steal: { common: 'syn', rare: 'potion', syn: 2 } },
  shade:     { wired: false, buffs: [{ id: 'tempo', when: 'aggro', chance: 0.5 }], inflicts: [{ id: 'offbeat', chance: 0.3 }], steal: { common: 'syn', rare: 'card', syn: 3 } },
  graffiti:  { wired: false, buffs: [], inflicts: [{ id: 'sundered', chance: 0.3 }], steal: { common: 'syn', rare: 'mpotion', syn: 2 } },
  jelly:     { wired: false, buffs: [{ id: 'goldenhour', when: 'lowhp', chance: 0.6 }], inflicts: [{ id: 'sournote', chance: 0.4 }, { id: 'bassshake', chance: 0.3 }], steal: { common: 'mpotion', rare: 'potion', syn: 2 } },
  crab:      { wired: false, buffs: [{ id: 'basswall', when: 'aggro', chance: 0.7 }], inflicts: [{ id: 'root', chance: 0.3 }], steal: { common: 'syn', rare: 'gear', syn: 3 } },
  sentinel:  { wired: false, buffs: [{ id: 'feedback', when: 'every', every: 15, chance: 0.6 }], inflicts: [{ id: 'muted', chance: 0.35 }], steal: { common: 'card', rare: 'gear', syn: 4 } },
  comet:     { wired: false, buffs: [{ id: 'tempo', when: 'aggro', chance: 0.7 }], inflicts: [{ id: 'bassshake', chance: 0.35 }], steal: { common: 'syn', rare: 'mpotion', syn: 3 } },
  mirror:    { wired: false, buffs: [{ id: 'feedback', when: 'aggro', chance: 0.8 }], inflicts: [{ id: 'offbeat', chance: 0.3 }, { id: 'finalbar', chance: 0.05 }], steal: { common: 'syn', rare: 'card', syn: 5 } },
};

// MOB MP (owner 2026-12-12 5:42 AM PT "yes some mobs the magic ones will have mp"): magic-type mobs carry an MP pool and spend it on
// their spell. At 0 MP they can't cast and fall back to the normal lunge, so Soul Siphon (js/rewards.js) draining MP stops their magic.
// Mobs NOT listed here have no MP (Soul Siphon then drains HP only). All names and numbers PROPOSED.
// mp: pool, cost: MP per cast, regen: MP a second (0 = only what they start with), range (m), cd (s between casts),
// dmg (hearts, a 'magic' hit: Echo Veil / Feedback / block apply), spell (shown over the mob), color (the bolt).
export const MOB_MP = {
  wisp:     { mp: 30, cost: 10, regen: 0, range: 8, cd: 3.5, dmg: 0.5, spell: 'Hex Spark', color: '#b06cff' },
  storm:    { mp: 40, cost: 10, regen: 0.5, range: 9, cd: 4, dmg: 0.5, spell: 'Static Crack', color: '#fff36a' },
  jelly:    { mp: 30, cost: 10, regen: 0.5, range: 7, cd: 4, dmg: 0.5, spell: 'Sting Pulse', color: '#ffb0f0' },
  sentinel: { mp: 50, cost: 15, regen: 0.5, range: 10, cd: 5, dmg: 1, spell: 'Warden Beam', color: '#ffd76a' },
  comet:    { mp: 40, cost: 10, regen: 0.5, range: 10, cd: 3.5, dmg: 0.5, spell: 'Tail Flare', color: '#8a6aff' },
  mirror:   { mp: 60, cost: 15, regen: 1, range: 9, cd: 4.5, dmg: 1, spell: 'Glass Echo', color: '#6a2aff' },
  ufo:      { mp: 80, cost: 20, regen: 1, range: 12, cd: 5, dmg: 1, spell: 'Tractor Zap', color: '#6affd8' },
};
