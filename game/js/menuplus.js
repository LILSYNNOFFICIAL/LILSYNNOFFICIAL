// ROAD TO HER · THE FULL MAIN MENU + THREE SAVE SLOTS (README 12.1 main menu, 12.5 "three manual save slots"; README 201, Hark design, owner may change).
// Title: Continue / New Game / Load / More / Settings / Codes / Credits. "More" opens the rest of README 12.1 as a grid: Load, Character select (once YELLOW DRESS
// is entered), World map, Daily challenge, Inventory, Upgrades (Forge), Achievements, Gallery, Store, Sign in / Account. The ones that need a running game
// continue your save first, then open (a short wait on the title). Gallery = the Journal (memories, letters, kittens, achievements): there is no replay
// of cutscenes (not built). SAVE SLOTS: three manual slots per character (LIL SYNN / HER each have their own three), kept in localStorage beside the autosave;
// Save and Load are in the pause menu and on the title. Loading a slot replaces the current save with it and reloads the game (autosave keeps running).
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { Store } from './save.js';
import { Input } from './input.js';
const $ = s => document.querySelector(s);
const SLOTS = 3;
const slotKey = (i, her = Store.rosie) => `rth3_slot${i}_${her ? 'her' : 'main'}_v1`;
const mainKey = () => Store.rosie ? 'rth3_save_rosie_v1' : 'rth3_save_v1';
export function slotInfo(i) { try { const raw = localStorage.getItem(slotKey(i)); if (!raw) return null; const d = JSON.parse(raw); return d && d.s ? d : null; } catch (e) { return null; } }
const where = s => s.lvl && s.lvl.cur >= 3 && s.area === 'level' ? `Level ${s.lvl.cur}` : s.area === 'realm1' ? 'Realm 1' : 'Enchanted Meadow';
export function describe(d) { const s = d.s; const t = new Date(d.at || s.savedAt || 0); return `Lv ${s.level || 1} \u00b7 ${where(s)} \u00b7 ${s.syn || 0} SYN \u00b7 ${t.toLocaleDateString()} ${t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`; }
export function saveSlot(g, i) { if (!g || !g.s) return false; try { g.save && g.save(); const s = JSON.parse(JSON.stringify(g.s)); localStorage.setItem(slotKey(i), JSON.stringify({ at: Date.now(), her: !!Store.rosie, s })); return true; } catch (e) { return false; } }
export function loadSlotData(i) { const d = slotInfo(i); if (!d) return null; return d.s; }
export function loadSlot(i) { const s = loadSlotData(i); if (!s) return false; try { s.savedAt = Date.now(); localStorage.setItem(mainKey(), JSON.stringify(s)); sessionStorage.setItem('rth_autostart', 'continue'); return true; } catch (e) { return false; } }
export function openSlots(g, mode, back) {   // g may be null on the title (load only)
  const rows = []; for (let i = 1; i <= SLOTS; i++) { const d = slotInfo(i); rows.push(`<div class="item"><div class="nm"><b>Slot ${i}${Store.rosie ? ' (HER)' : ''}</b><small>${d ? describe(d) : 'Empty'}</small></div>${mode === 'save' ? `<button class="btn" data-sv="${i}">${d ? 'Overwrite' : 'Save'}</button>` : `<button class="btn" data-ld="${i}" ${d ? '' : 'disabled'}>Load</button>`}</div>`); }
  const close = () => { UI.closeModal(); if (back) back(); };
  UI.openModal(`${UI.head(mode === 'save' ? 'Save to a slot' : 'Load a slot', 'save', 'Three manual slots')}${rows.join('')}<p style="color:#bba7e8;font-size:.85em;margin:8px 0">${mode === 'load' ? 'Loading replaces your current save with the slot and restarts the game.' : 'The game also autosaves.'}</p><button class="btn" id="slBack">Back</button>`, close);
  $('#slBack').onclick = close;
  document.querySelectorAll('[data-sv]').forEach(b => b.onclick = () => { const i = +b.dataset.sv; const go = () => { if (saveSlot(g, i)) { Audio.sfx('uiOk'); UI.toast(`Saved to slot ${i}`); } else UI.toast('Could not save'); openSlots(g, 'save', back); }; if (slotInfo(i)) { UI.openModal(`<h2>OVERWRITE</h2><p>Replace slot ${i} with your current game?</p><div class="row"><button class="btn" id="oN">Cancel</button><button class="btn primary" id="oY">Overwrite</button></div>`, () => openSlots(g, 'save', back)); $('#oN').onclick = () => openSlots(g, 'save', back); $('#oY').onclick = go; } else go(); });
  document.querySelectorAll('[data-ld]').forEach(b => b.onclick = () => { const i = +b.dataset.ld; UI.openModal(`<h2>LOAD SLOT ${i}</h2><p>${describe(slotInfo(i))}</p><p>Your current save will be replaced.</p><div class="row"><button class="btn" id="lN">Cancel</button><button class="btn primary" id="lY">Load</button></div>`, () => openSlots(g, 'load', back)); $('#lN').onclick = () => openSlots(g, 'load', back); $('#lY').onclick = () => { if (loadSlot(i)) { try { if (g) g.s = null; } catch (e) {} location.reload(); } else UI.toast('That slot could not be read'); }; });
}
const herUnlocked = () => !!(Store.rosie || (Store.codes && Store.codes.unlocked && (Store.codes.unlocked.includes('YELLOWDRESS') || Store.codes.unlocked.includes('YELLOW DRESS'))));
function characterSelect() {
  UI.openModal(`${UI.head('Character select', 'sparkle', 'Each has their own save and their own three slots')}<div class="item"><div class="nm"><b>LIL SYNN</b><small>His story${Store.rosie ? '' : ' (playing)'}</small></div><button class="btn" id="chL" ${Store.rosie ? '' : 'disabled'}>Play</button></div><div class="item"><div class="nm"><b>HER</b><small>Her story, her mage kit${Store.rosie ? ' (playing)' : ''}</small></div><button class="btn" id="chH" ${Store.rosie ? 'disabled' : ''}>Play</button></div><button class="btn" id="chBack">Back</button>`, () => UI.closeModal());
  $('#chBack').onclick = () => UI.closeModal();
  const sw = on => { try { if (on) localStorage.setItem('rth3_rosie_mode', '1'); else localStorage.removeItem('rth3_rosie_mode'); } catch (e) {} location.reload(); };
  $('#chL').onclick = () => sw(false); $('#chH').onclick = () => sw(true);
}
export function installMenuPlus(game, startGame) {
  const post = fn => { startGame(false); let n = 0; const iv = setInterval(() => { if (++n > 80) return clearInterval(iv); if (game.state === 'play' && !game.cut && game.s && game.world) { clearInterval(iv); setTimeout(() => { try { fn(); } catch (e) { console.warn('menu post', e); } }, 1200); } }, 500); };
  const hasSave = () => !!Store.loadGame();
  const more = () => {
    const B = (id, l, off = false) => `<button class="btn" id="mp_${id}" ${off ? 'disabled' : ''} style="min-height:44px">${l}</button>`; const need = !hasSave();
    UI.openModal(`${UI.head('Menu', 'home', need ? 'Start a game to use the ones that are greyed out' : 'Your save continues first')}<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${B('load', 'Load a slot')}${herUnlocked() ? B('char', 'Character select') : ''}${B('map', 'World map', need)}${B('daily', 'Daily challenge', need)}${B('inv', 'Inventory', need)}${B('up', 'Upgrades (Forge)', need)}${B('ach', 'Achievements', need)}${B('gal', 'Gallery (Journal)', need)}${B('store', 'Store')}${B('sign', 'Sign in / Account')}</div><button class="btn" id="mp_back" style="margin-top:10px">Close</button>`, () => UI.closeModal());
    const on = (id, fn) => { const e = $('#mp_' + id); if (e) e.onclick = () => { Audio.sfx('uiOk'); fn(); }; };
    on('back', () => UI.closeModal()); on('load', () => openSlots(null, 'load', more)); on('char', characterSelect);
    on('map', () => { UI.closeModal(); post(() => import('./levels-flow.js').then(m => m.openWorldMap())); });
    on('daily', () => { UI.closeModal(); post(() => import('./daily.js').then(m => m.openDaily(game))); });
    on('inv', () => { UI.closeModal(); post(() => game.openCards()); }); on('up', () => { UI.closeModal(); post(() => game.openForge()); });
    on('ach', () => { UI.closeModal(); post(() => game.openJournal()); }); on('gal', () => { UI.closeModal(); post(() => game.openJournal()); });
    on('store', () => { UI.closeModal(); import('./online-ui.js').then(m => m.openStore()); }); on('sign', () => { UI.closeModal(); import('./online-ui.js').then(m => m.openAccount({ reason: 'Sign in to keep your progress on every device.' })); });
  };
  const nav = $('#titleMenu'); if (nav && !$('#btnLoad')) { const mk = (id, act, label, before) => { const b = document.createElement('button'); b.className = 'mitem'; b.id = id; b.dataset.act = act; b.textContent = label; nav.insertBefore(b, before); return b; };
    const settings = nav.querySelector('[data-act="settings"]'); mk('btnLoad', 'load', 'Load', settings); mk('btnMore', 'more', 'More', settings);
    nav.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.act === 'load') openSlots(null, 'load'); if (b.dataset.act === 'more') more(); }, true); }
  if (!game._pausePlus) { game._pausePlus = 1; const op = game.pause.bind(game);
    game.pause = function () { op(); const nav2 = document.querySelector('.pmenu'); if (!nav2 || document.getElementById('pSlots')) return; const save = document.getElementById('pSave'); if (!save) return;
      const mk = (id, label, fn) => { const b = document.createElement('button'); b.className = 'mitem'; b.id = id; b.innerHTML = `<span>${label}</span>`; b.onclick = fn; nav2.insertBefore(b, save.nextSibling); return b; };
      const back = () => { game.paused = false; game.pause(); };
      mk('pLoadSlot', 'Load slot', () => openSlots(game, 'load', back)); mk('pSlots', 'Save to slot', () => openSlots(game, 'save', back)); }; }
}
