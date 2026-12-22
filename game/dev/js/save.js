// Local persistence: progress, settings, key bindings, touch HUD layout.
// ROSIE mode (owner 2026-12-04): play as Her from training with a fresh save in its own slot; the normal save is never touched.
const ROSIE_KEY = 'rth3_rosie_mode';
let rosieOn = false; try { rosieOn = localStorage.getItem(ROSIE_KEY) === '1'; } catch (e) {}
const K = { save: rosieOn ? 'rth3_save_rosie_v1' : 'rth3_save_v1', settings: 'rth3_settings_v1', binds: 'rth3_binds_v1', hud: 'rth3_hud_v1', codes: 'rth3_codes_v1' };

function read(key, fallback) {
  try { const v = localStorage.getItem(key); if (!v) return fallback; return JSON.parse(v); }
  catch (e) { console.warn('save: recovered from damaged', key); return fallback; }
}
function write(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* storage full / private */ } }

export const DEFAULT_SETTINGS = {
  quality: 'AUTO',          // AUTO LOW MEDIUM HIGH ULTRA
  fpsTarget: 'AUTO',        // AUTO 30 60
  fov: 70,
  mouseLook: 'drag',       // drag (free cursor: click to move, drag to look) | lock (pointer lock, mouse always looks)
  sensMouse: 1.0, sensPad: 1.0, sensTouch: 1.0,
  invertX: false, invertY: false,
  aimAssist: 0.6,           // 0..1
  autoTurn: 'gentle',       // off gentle strong
  sprintMode: 'hold',       // hold | toggle (keyboard); pad L3 is always toggle per bible
  padDeadzone: 0.15, padCurve: 1.6,
  buttonSize: 1.0, uiScale: 1.0, subScale: 1.0, subtitles: true,
  showFps: false,          // F3 performance readout (fps, frame ms, draw calls, triangles)
  shake: true, reduceMotion: false, smartView: false, colorBlind: false, vibration: true, touchInertia: 0.85,
  master: 0.9, music: 0.6, sfx: 0.8, brightness: 1.0,
};

export const Store = {
  settings: Object.assign({}, DEFAULT_SETTINGS, read(K.settings, {})),
  saveSettings() { write(K.settings, this.settings); },
  loadGame() { const g = read(K.save, null);
    // owner 2026-12-05: the microphone weapon is gone; old saves get the music-note starter at the mic's level
    if (g && g.weapons && g.weapons.mic) { g.weapons.notes = Math.max(g.weapons.notes || 1, g.weapons.mic); delete g.weapons.mic; }
    if (g && (g.weapon === 'mic' || (g.weapons && !g.weapons[g.weapon]))) g.weapon = 'notes';
    if (g && g.hotbar) g.hotbar = g.hotbar.map(c => c === 'mic' ? null : c);
    return migrate(g); },
  saveGame(s) { s.savedAt = Date.now(); write(K.save, s); },
  clearGame() { try { localStorage.removeItem(K.save); } catch (e) {} },
  loadBinds() { return read(K.binds, null); },
  saveBinds(b) { write(K.binds, b); },
  loadHud() { return read(K.hud, null); },
  saveHud(h) { write(K.hud, h); },
  codes: read(K.codes, { unlocked: [], toggles: {} }),
  saveCodes() { write(K.codes, this.codes); },
  rosie: rosieOn,
  // switch slot and reload; autostart begins a fresh ROSIE run in training, or continues the normal save
  setRosie(on, autostart) { try { if (on) { localStorage.setItem(ROSIE_KEY, '1'); localStorage.removeItem('rth3_save_rosie_v1'); } else localStorage.removeItem(ROSIE_KEY);
    if (autostart) sessionStorage.setItem('rth_autostart', on ? 'new' : 'continue'); } catch (e) {} location.reload(); },
};

// SAVE VERSION 2 (2026-12-09, owner #2-#8): card levels, the Block, card items, mana potions, gear levels, class, NPC quests.
// migrate() fills anything missing so every older save keeps working (v1 -> v2); unknown future keys are left alone.
export const SAVE_V = 2;
export function migrate(g) {
  if (!g || typeof g !== 'object') return g;
  const v = g.v || 1;
  g.cardLv = g.cardLv && typeof g.cardLv === 'object' ? g.cardLv : {};
  g.block = g.block && g.block.lv ? g.block : { lv: 1 };
  g.inv = g.inv && typeof g.inv === 'object' ? g.inv : {};
  g.mpotions = g.mpotions | 0;
  g.gear = g.gear && typeof g.gear === 'object' ? g.gear : {}; g.gear.lv = g.gear.lv && typeof g.gear.lv === 'object' ? g.gear.lv : {};
  g.npcq = g.npcq && typeof g.npcq === 'object' ? g.npcq : { step: {}, act: {}, bounty: {} };
  if (g.cls === undefined) g.cls = null;
  if (!Array.isArray(g.cards)) g.cards = ['strike', 'shockwave', 'potion'];
  if (!Array.isArray(g.hotbar) || g.hotbar.length !== 8) g.hotbar = (Array.isArray(g.hotbar) ? g.hotbar.concat([null, null, null, null, null, null, null, null]).slice(0, 8) : ['strike', 'shockwave', 'potion', null, null, null, null, null]);
  g.flags = g.flags || {};
  if (v < 2) { g.v = 2; g.flags.migratedV2 = 1; }   // v1 saves: nothing to convert, only new fields
  return g;
}

export function newGameState() {
  return migrate({
    v: SAVE_V,
    area: 'meadow',
    lesson: 0,              // index into the training script
    trainingDone: false,
    cheated: false,
    hearts: 5, maxHearts: 5, mana: 0, maxMana: 100,
    syn: 0, brokenBank: 0, brokenTotal: 0, collected: {},   // collected[id]=1 for level-placed broken hearts
    xp: 0, level: 1,
    potions: 0,
    weapons: { notes: 1 },   // id -> level (owner 2026-12-05: starter = music notes, no mic)
    weapon: 'notes',
    hoodie: 1,
    cards: ['strike', 'shockwave', 'potion'],           // owned cards
    hotbar: ['strike', 'shockwave', 'potion', null, null, null, null, null],
    flags: {},               // story / lesson flags
    memories: [], chestsOpened: {},
    pos: null, checkpoint: null,
    realm1: { cleared: false, level: 1, level2Intro: false, level2Cleared: false },
  });
}

// owner 2026-12-05 8:03 AM PT: owner-only MASTER code. Only its SHA-256 fingerprint lives here (made with tools/master-code.html);
// the plain code is never in the repo. Empty = master code not set yet.
export const MASTER_HASH = '';
export async function masterHashOf(raw) { const n = 'RTH-MASTER-v1:' + String(raw || '').toUpperCase().replace(/\s+/g, ''); const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(n)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
