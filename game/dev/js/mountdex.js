// MOUNTDEX (2026-12-16, owner 6:17 PM PT, README owner log 161): "make all of the mounts look better and some can attack - add a few
// dragons in - and not as many wolves - add different types and looks and +run speed, +defense +magic defense and different buffs to the
// mounts and gear - for all items in shop". Owner: store dragons stay on the GROUND (breath attack + short glide); flight stays DEVFLY.
// PURE DATA, no Babylon: imported by gear.js (offline stats), rewards.js (summon), mountmodels.js (looks), online-ui.js (cards) and
// tools/gen-mounts-sql.mjs (writes supabase/migrations/20261216200000_mounts_buffs.sql from THIS file, so SQL and offline play match).
// Every number PROPOSED (owner tunes here, then re-run the generator).

// ---- elements: body colour + glow accent (no textures; the glow is a glowMat) ----
export const ELEMENTS = {
  fire: { body: '#a8321c', dark: '#5e1a10', light: '#ffb45c', glow: '#ff8a2a', status: 'sournote' },   // burn = Sour Note DoT
  ice: { body: '#cfeefa', dark: '#6fa8c8', light: '#ffffff', glow: '#6fe0ff', status: 'bassshake' },   // chill = slowed 40%
  storm: { body: '#3b3f78', dark: '#20234a', light: '#c9ccff', glow: '#ffe45c', status: 'stun' },
  shadow: { body: '#2a1d36', dark: '#120b19', light: '#6d5a80', glow: '#b05cff', status: 'fear' },
  gold: { body: '#d9a63a', dark: '#8a6216', light: '#fff0c0', glow: '#fff1a8' },
  venom: { body: '#2f6b3a', dark: '#173a1e', light: '#b8e6a0', glow: '#7dff6a', status: 'sournote' },
  cosmic: { body: '#2a1f5e', dark: '#140e33', light: '#b9a8ff', glow: '#ff6fe0' },
  crystal: { body: '#bfa8ff', dark: '#7a64c8', light: '#f4efff', glow: '#e9fbff' },
  moon: { body: '#c9c4e8', dark: '#7d77a8', light: '#f3f1ff', glow: '#9fd7ff' },
  neon: { body: '#1a1030', dark: '#0d0814', light: '#3a2a5a', glow: '#ff4fd8' },
  aurora: { body: '#3a8f8a', dark: '#1d4f4c', light: '#c8fff0', glow: '#9dffcf' },
  spirit: { body: '#e8f4ff', dark: '#a8c4dc', light: '#ffffff', glow: '#7ff6ff' },
  earth: { body: '#6b4a2e', dark: '#3b2716', light: '#c9a27a', glow: '#ffb35c' },
  star: { body: '#f4efff', dark: '#b8b0d8', light: '#ffffff', glow: '#ffd84d' },
  rose: { body: '#f7b6d2', dark: '#c96a96', light: '#fff0f6', glow: '#ff4fa0' },
  prism: { body: '#e6e6f0', dark: '#9a9ab0', light: '#ffffff', glow: '#5bfff0' },
  chrome: { body: '#8a8fa0', dark: '#3c4050', light: '#d8dce8', glow: '#29e0ff' },
  pink: { body: '#ff8fc8', dark: '#e0579f', light: '#ffd6ea', glow: '#7ff6ff' },
};

// ---- species: model, attack, defense / magic defense base, signature buff (value = per x tier 1..5, PROPOSED) ----
// attack: 'breath' = element cone (dragons) · 'maul' = bite / pounce / roar (WolfAtk pattern) · null = no attack, these are the fast ones
export const SPECIES = {
  dragon: { name: 'Dragon', ic: '🐉', model: 'dragon', attack: 'breath', glide: true, def: 6, mdef: 8, sig: ['magic_pct', 2, 2] },
  wolf: { name: 'Wolf', ic: '🐺', model: 'wolf', attack: 'maul', def: 6, mdef: 5, sig: ['crit_pct', 1, 1] },
  bear: { name: 'Bear', ic: '🐻', model: 'beast', attack: 'maul', def: 10, mdef: 4, sig: ['knockback_resist', 8, 0] },
  lion: { name: 'Lion', ic: '🦁', model: 'beast', attack: 'maul', def: 8, mdef: 5, sig: ['lifesteal_pct', 1, 0] },
  tiger: { name: 'Tiger', ic: '🐯', model: 'beast', attack: 'maul', def: 7, mdef: 5, sig: ['damage_pct', 1, 1] },
  panther: { name: 'Panther', ic: '🐆', model: 'beast', attack: 'maul', def: 5, mdef: 6, sig: ['dodge_pct', 1, 0] },
  stag: { name: 'Stag', ic: '🦌', model: 'beast', attack: null, def: 4, mdef: 6, sig: ['hp_regen', 0.1, 0] },
  unicorn: { name: 'Unicorn', ic: '🦄', model: 'beast', attack: null, def: 3, mdef: 9, sig: ['mana_regen_pct', 5, 0] },
  bird: { name: 'Roc', ic: '🦅', model: 'bird', attack: null, def: 3, mdef: 5, sig: ['dash_cooldown_pct', -4, 0] },
  board: { name: 'Board', ic: '🛹', model: 'board', attack: null, def: 2, mdef: 4, sig: ['pickup_radius_pct', 8, 0] },
};

// ---- the 40 generated store mounts (g5_mount_01..40) + 3 launch mounts: id -> [species, element, name] ----
// 8 dragons, 4 wolves, 4 stags, 4 unicorns, 4 rocs, 4 boards, 3 bears, 3 lions, 3 tigers, 3 panthers
const L = [
  ['dragon', 'fire', 'Ember Dragon'], ['stag', 'ice', 'Frost Stag'], ['board', 'neon', 'Neon Speaker Board'], ['wolf', 'moon', 'Moon Wolf'],
  ['panther', 'storm', 'Storm Panther'], ['lion', 'fire', 'Sunfire Lion'], ['bird', 'aurora', 'Aurora Roc'], ['unicorn', 'crystal', 'Crystal Unicorn'],
  ['dragon', 'ice', 'Frost Dragon'], ['tiger', 'fire', 'Ember Tiger'], ['board', 'rose', 'Subwoofer Board'], ['bear', 'earth', 'Iron Bear'],
  ['dragon', 'storm', 'Storm Dragon'], ['wolf', 'shadow', 'Shadow Wolf'], ['unicorn', 'star', 'Starlight Unicorn'], ['bird', 'storm', 'Thunder Roc'],
  ['dragon', 'shadow', 'Shadow Dragon'], ['lion', 'gold', 'Golden Lion'], ['stag', 'spirit', 'Spirit Stag'], ['dragon', 'gold', 'Gold Dragon'],
  ['bear', 'ice', 'Frost Bear'], ['panther', 'shadow', 'Midnight Panther'], ['board', 'prism', 'Prism Board'], ['bird', 'fire', 'Phoenix Roc'],
  ['dragon', 'venom', 'Venom Dragon'], ['stag', 'aurora', 'Aurora Stag'], ['tiger', 'ice', 'Snow Tiger'], ['unicorn', 'rose', 'Rose Unicorn'],
  ['wolf', 'storm', 'Storm Wolf'], ['board', 'chrome', 'Chrome Bass Board'], ['bear', 'fire', 'Lava Bear'], ['panther', 'venom', 'Jade Panther'],
  ['dragon', 'cosmic', 'Cosmic Dragon'], ['lion', 'shadow', 'Shadow Lion'], ['tiger', 'storm', 'Thunder Tiger'], ['unicorn', 'cosmic', 'Nebula Unicorn'],
  ['stag', 'gold', 'Golden Stag'], ['bird', 'ice', 'Frost Roc'], ['wolf', 'gold', 'Sun Wolf'], ['dragon', 'crystal', 'Crystal Dragon'],
];
const TIERS = ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'];
// same tier formula as 20261205160000_catalog_500.sql (mount / outfit / weapon one tier up)
export function g5Tier(i, kind) { let t = Math.min(5, Math.floor((i - 1) / 4) % 5 + 1); if (['mount', 'outfit', 'weapon'].includes(kind)) t = Math.min(5, t + 1); return t; }
export const DEX = {};
L.forEach(([sp, el, name], k) => { const i = k + 1; const id = 'g5_mount_' + String(i).padStart(2, '0'); DEX[id] = { id, species: sp, element: el, name, tier: g5Tier(i, 'mount'), speed: Math.round((1.2 + 0.25 * g5Tier(i, 'mount')) * 100) / 100 }; });
DEX.bh_mount_neon_board = { id: 'bh_mount_neon_board', species: 'board', element: 'neon', name: 'Neon Board', tier: 2, speed: 1.4 };
DEX.bh_mount_pink_wolf = { id: 'bh_mount_pink_wolf', species: 'wolf', element: 'pink', name: 'Pink Wolf', tier: 3, speed: 1.8 };
DEX.bh_mount_star_stag = { id: 'bh_mount_star_stag', species: 'stag', element: 'star', name: 'Star Stag', tier: 4, speed: 2.2 };

const r2 = v => Math.round(v * 100) / 100;
// the stats every store mount row carries (merged over its existing speed_mult)
export function mountStats(id) {
  const d = DEX[id]; if (!d) return null; const S = SPECIES[d.species]; const t = d.tier;
  const [sk, per, add] = S.sig; const st = { speed_mult: d.speed, species: d.species, element: d.element, defense_pct: S.def + t, magic_def_pct: S.mdef + t, [sk]: r2(per * t + (per < 0 ? -add : add)) };
  if (S.attack) st.attack = S.attack; if (S.glide) st.glide = true; return st;
}
export function mountDesc(id) { const d = DEX[id]; if (!d) return ''; const S = SPECIES[d.species];
  return `${TIERS[d.tier - 1]} ${d.element} ${S.name.toLowerCase()} for LIL SYNN. ${S.attack === 'breath' ? 'Breathes ' + d.element + ' and glides (hold Jump in the air).' : S.attack ? 'Bites, pounces and roars while you ride.' : 'No attacks, built for speed.'} Equip it, then tap the mount button to ride.`; }

// ---- extra buffs for every other shop item, by family / kind and tier (1..5) ----
// key -> [stat, per tier]. Two entries = two buffs.
const FAMB = {
  boots: [['knockback_resist', 5]], kicks: [['knockback_resist', 4], ['defense_pct', 1]], hshoe: [['knockback_resist', 5]],
  hood: [['defense_pct', 2], ['magic_def_pct', 1]], jkt: [['defense_pct', 2]], jeans: [['defense_pct', 1], ['hp_regen', 0.05]],
  shade: [['magic_def_pct', 2]], frame: [['magic_def_pct', 1], ['hp_regen', 0.05]],
  chain: [['magic_def_pct', 2]], ear: [['hp_regen', 0.1]], ring: [['lifesteal_pct', 1]], cap: [['hp_regen', 0.1]],
  hbow: [['magic_def_pct', 2]], hair: [['hp_regen', 0.1]], hjwl: [['magic_def_pct', 2]], hear: [['hp_regen', 0.1]],
  set: [['defense_pct', 2], ['magic_def_pct', 2]], blade: [['lifesteal_pct', 1]], staff: [['lifesteal_pct', 1], ['magic_def_pct', 1]], hwand: [['magic_def_pct', 2]],
  elix: [['guard_s', 6]],   // boosts are used, not worn: guard_s = seconds of +25% defense after drinking it (PROPOSED)
};
// launch + outfit rows: [family-like key, tier]
const FIXED = {
  bh_shades_nebula_gold: ['shade', 3], bh_shades_heart_frames: ['frame', 2], bh_shades_neon_visor: ['shade', 1], bh_acc_crown_chain: ['chain', 4], bh_acc_star_earring: ['ear', 3],
  bh_cloth_galaxy_hoodie: ['hood', 3], bh_cloth_chrome_bomber: ['jkt', 3], bh_cloth_neon_boots: ['boots', 2], bh_outfit_synthwave: ['set', 4], bh_outfit_midnight_prince: ['set', 5],
  bh_boost_guardian_elixir: ['elix', 3], bh_boost_double_hearts: ['elix', 1], bh_boost_revive_token: ['elix', 2], bh_boost_skeleton_key: ['elix', 1],
  bh_wpn_thunder_mic: ['staff', 4], bh_wpn_heartsteal_blade: ['blade', 4], bh_wpn_supernova_bow: ['hwand', 5],
  rth_look_studio: ['set', 2], rth_look_fresno: ['set', 2], rth_look_galaxy: ['set', 3], rth_look_stagelights: ['set', 3], rth_look_shadowhunter: ['set', 3], rth_look_royalgold: ['set', 4], rth_look_lillegend: ['set', 5],
};
// generic fallback for a row no table names (kind -> family key); SQL does the same by kind + stats.tier
export const KIND_FAM = { clothing: 'jkt', sunglasses: 'shade', accessory: 'chain', outfit: 'set', weapon: 'blade', boost: 'elix', item: 'jkt', armor: 'jkt', bundle: 'set' };
export const TIER_N = { Common: 1, Rare: 2, Epic: 3, Legendary: 4, Mythic: 5 };
export function famBonus(fam, t) { const o = {}; for (const [k, per] of FAMB[fam] || []) o[k] = r2(per * t); return o; }
// extra buffs for one non-mount item id ({} when unknown)
export function bonusStats(id) {
  if (FIXED[id]) return famBonus(FIXED[id][0], FIXED[id][1]);
  const m = /^g5_([a-z]+)_(\d+)$/.exec(id); if (!m || m[1] === 'mount' || !FAMB[m[1]]) return {};
  const kind = { set: 'outfit', blade: 'weapon', staff: 'weapon', hwand: 'weapon' }[m[1]] || 'clothing';
  return famBonus(m[1], g5Tier(+m[2], kind));
}
export const BONUS_IDS = () => [...Object.keys(FIXED)];
export const FAMB_KEYS = Object.keys(FAMB);
// all g5 family counts (catalog_500.sql) so the generator can list every id
export const G5_COUNTS = { boots: 40, kicks: 30, hood: 30, jkt: 30, jeans: 30, shade: 30, frame: 20, chain: 30, ear: 20, ring: 20, cap: 20, set: 40, mount: 40, blade: 20, staff: 10, elix: 20, hbow: 20, hair: 10, hjwl: 10, hear: 10, hshoe: 10, hwand: 10 };
