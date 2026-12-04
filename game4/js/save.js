// Local persistence: progress, settings, key bindings, touch HUD layout.
const K = { save: 'rth3_save_v1', settings: 'rth3_settings_v1', binds: 'rth3_binds_v1', hud: 'rth3_hud_v1', codes: 'rth3_codes_v1' };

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
  shake: true, reduceMotion: false, vibration: true, touchInertia: 0.85,
  master: 0.9, music: 0.6, sfx: 0.8, brightness: 1.0,
};

export const Store = {
  settings: Object.assign({}, DEFAULT_SETTINGS, read(K.settings, {})),
  saveSettings() { write(K.settings, this.settings); },
  loadGame() { return read(K.save, null); },
  saveGame(s) { s.savedAt = Date.now(); write(K.save, s); },
  clearGame() { try { localStorage.removeItem(K.save); } catch (e) {} },
  loadBinds() { return read(K.binds, null); },
  saveBinds(b) { write(K.binds, b); },
  loadHud() { return read(K.hud, null); },
  saveHud(h) { write(K.hud, h); },
  codes: read(K.codes, { unlocked: [], toggles: {} }),
  saveCodes() { write(K.codes, this.codes); },
};

export function newGameState() {
  return {
    v: 1,
    area: 'meadow',
    lesson: 0,              // index into the training script
    trainingDone: false,
    cheated: false,
    hearts: 5, maxHearts: 5, mana: 0, maxMana: 100,
    syn: 0, brokenBank: 0, brokenTotal: 0, collected: {},   // collected[id]=1 for level-placed broken hearts
    xp: 0, level: 1,
    potions: 0,
    weapons: { mic: 1 },     // id -> level
    weapon: 'mic',
    hoodie: 1,
    cards: ['strike', 'shockwave', 'potion'],           // owned cards
    hotbar: ['strike', 'shockwave', 'potion', null, null, null, null, null],
    flags: {},               // story / lesson flags
    memories: [], chestsOpened: {},
    pos: null, checkpoint: null,
    realm1: { cleared: false, level: 1, level2Intro: false, level2Cleared: false },
  };
}
