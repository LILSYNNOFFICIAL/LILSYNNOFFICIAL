// Menus, HUD, dialogue, cutscene overlays, touch layout + HUD editor, settings and rebinding.
// Design system: css/game.css (tokens + components, see BUILD_NOTES §UI design system). Icons: js/icons.js.
import { Input, ACTIONS, ACTION_LABEL, DEFAULT_PAD, PAD_LABEL } from './input.js';
import { Store, DEFAULT_SETTINGS, MASTER_HASH, masterHashOf } from './save.js';
import { Audio } from './audio.js';
import { HOME_MEMORIES } from './memories-data.js';
import { journalRows, kittenLog } from './storyplus.js';   // README 180: realm + musical memories, feathers, attic letters   // README 170 home memories (Journal -> Memories)
import { icon, CARD_ICON, WEAPON_ICON, verbIcon } from './icons.js';
const isMobileUA = /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

export const CARDS = {
  strike: { ic: '⚔️', name: 'Strike', desc: "Your weapon's hit", cd: 0 },
  shockwave: { ic: '💥', name: 'Shockwave', desc: 'Pink rings, area 4.5 m, ×1.4', cd: 6 },
  potion: { ic: '🧪', name: 'Heart Potion', desc: 'Mends 2 hearts (uses a potion)', cd: 1 },
  sonic: { ic: '🎵', name: 'Sonic Blast', desc: 'Pink notes shot (10 mana)', cd: 0.6 },
  healnote: { ic: '🎶', name: 'Healing Note', desc: 'Mends 1 heart', cd: 18 },
  speed: { ic: '⏩', name: 'Speed Tempo', desc: '+50% speed for 6 s', cd: 20 },
  bassdrop: { ic: '🔊', name: 'Bass Drop', desc: 'Huge purple ring, 6.5 m, ×2.4', cd: 12 },
  cello: { ic: '🎻', name: 'Cello Wave', desc: 'Pink Cello wave: area at 30% of attack', cd: 600 },
  lightning: { ic: '⚡', name: 'Lightning Bolt', desc: 'Attack 2: a bolt strikes the nearest foe in front of you (18 m) and jumps to one more', cd: 2.2 },
  soulsiphon: { ic: '🌀', name: 'Soul Siphon', desc: 'Psychic drain (14 m): takes HP from any foe and MP from casters; you heal and regain mana (5 mana)', cd: 8, mana: 5 },   // mansion reward, rewards-data.js SIPHON (PROPOSED)
  hiddenspell: { ic: '✨', name: 'The Last Verse', desc: "Takes 95% of a target's full health (secret Trailer Park reward)", cd: 45 },
};
export const WEAPONS = {
  // owner 2026-12-05 7:32 AM PT: no microphone. Starter = thrown music notes (ranged); melee = headbutt (auto when a foe is close)
  notes: { ic: '🎵', name: 'Music Notes', dmg: 9, range: 12, cd: 0.35, kind: 'ranged', proj: 'note', price: 0 },
  blade: { ic: '🗡️', name: 'Melody Blade', dmg: 15, range: 2.5, cd: 0.4, kind: 'melee', price: 15 },
  wand: { ic: '🪄', name: 'Star Wand', dmg: 9, range: 14, cd: 0.5, kind: 'ranged', price: 25 },
  hammer: { ic: '🔨', name: 'Bass Hammer', dmg: 24, range: 2.3, cd: 0.8, kind: 'melee', splash: 2, price: 30 },
};

// ---------- touch layout ----------
// Every touch control is placed from the viewport's SHORT side (u) and the safe-area insets, so the cluster has the same
// physical feel on an 800×360 phone and a 1024×600 tablet. The HUD editor stores only offsets (in u units) + size + opacity
// on top of this default, so a saved layout still fits when the screen changes.
export const HUD_VERSION = 9;   // 9: owner 2026-12-26 10:52 PT (README 212) ATTACK largest in the corner, tight cluster, paged bottom bar. // 8: owner 2026-12-23 8:46 PM PT (README 211) "the navigation is crowded and people are gonna be using the jump button most": JUMP biggest in the thumb spot, spaced arc. 7: owner 2026-12-11 6:03 PM PT "Tactical hybrid" touch layout (big Jump/Block/Roll, Attack tap / hold = slowed-time menu, 3 favourites) + arrange-anything editor incl. the joystick
// (6: owner 2026-12-10 controls rethink, right-hand arc; 5: owner 2026-12-09 #1 smaller buttons, attacks on the bottom tray; 4: owner 2026-12-05 controls higher)   // bump to reset every saved HUD-editor layout to the new default once
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
// touch favourite buttons skill1..skill3 fire hotbar slots 2..4 (slot 1 is Strike = the ATTACK tap). The bar on desktop is the
// same s.hotbar, so the loadout picker (openLoadout) and the desktop bar always show the same cards.
export const QUICK_SLOTS = [1, 2, 3];
// HUD v7 "Tactical hybrid" (owner approved 2026-12-11 6:03 PM PT, mockup tactical.png). v7b (owner 2026-12-11 7:12 PM PT "SHIT IT
// OVERLAPPING"): same layout intent (big JUMP with BLOCK and ROLL flanking below it, biggest ATTACK at the right, 3 favourites on an
// arc over ATTACK) re-spaced so no two controls' bounding boxes touch. Each entry is [distance of the centre from the RIGHT edge,
// height of the centre above the TOP of the bottom band, radius], in px on an 800x360 phone, scaled by k = short side / 360 (0.85-1.3)
// x the Button size setting. The bottom band (--tbot) is safe-area + clamp(24.5% of the short side, 80, 100) = 88 px at 800x360,
// clear of Android's gesture / nav bar; nothing sits in it.
// v7c (owner 2026-12-12 2:11 AM PT "Switch jump and attack buttons"): JUMP now in the thumb corner, ATTACK where JUMP was.
// v8 (README 211, owner 2026-12-23 8:46 PM PT "the navigation is crowded and people are gonna be using the jump button most"; Hark design, owner may change):
// JUMP is the biggest control, in the natural right-thumb spot (bottom-right, a little in from the corner); ATTACK second-biggest just left of it;
// DASH above JUMP, BLOCK above ATTACK; USE/PET (contextual, only when there is something to use) + the 3 favourites + the loadout swap on an outer
// arc. Every pair of buttons keeps >= 12 px between their boxes at k = 1, every button is >= 48 px wide at k >= 1, and the portrait
// arc keeps >= 50 px clear of the right edge above DASH so the icon rail never touches it. Checked by tools/tests/touch211.mjs.
// v9 (README 212, owner 2026-12-26 10:52 PT: "move all action circles further right and closer together", swap ATTACK / JUMP, AOE by ATTACK,
// DASH + BLOCK by JUMP, a styled bottom bar with a paged hotbar; Hark design, owner may change). One tight cluster in the bottom-right
// corner, ~8 px between boxes: ATTACK (largest, the corner), JUMP left of it, AOE above ATTACK, DASH above JUMP, BLOCK above DASH,
// the contextual USE / PET chip above AOE (only when there is something to use). Entries: [centre from the cluster's RIGHT edge,
// centre height above the cluster's BOTTOM, radius] in px at k = 1. The bottom bar (js/hotbar212.js) sits in the bottom band:
// beside the cluster when the screen is wide enough for both, otherwise full width under it (stacked: narrow portrait phones).
export const V9 = {
  attack: [38, 38, 38], jump: [115, 31, 31], aoe: [38, 112, 28], dodge: [115, 95, 25], block: [115, 153, 25], interact: [38, 172, 24],
};
export const V7 = V9, V7P = V9;   // older names kept for anything that imported them
export const HB212 = { slot: 48, n: 7, pad: 4, gapB: 6, tab: 24 };   // bottom bar: 7 hit boxes (actions, 5 slots, backpack) of 48 px x kb, 4 px padding
export function barGeometry(W, H, ins = { t: 0, r: 0, b: 0, l: 0 }, k = 1) {
  const u = Math.min(W, H), kb = clampN(u / 360, 1, 1.2); const s = HB212.slot * kb; const w = HB212.n * s + 2 * HB212.pad, h = s + 2 * HB212.pad;
  const clW = 146 * k + 16; const stacked = W - ins.l - ins.r - 16 - clW < w;
  const left = ins.l + 8, bottom = ins.b + HB212.gapB; const top = H - bottom - h;
  return { kb, s, w, h, left, bottom, top, stacked, clW, tab: HB212.tab, clusterBottom: stacked ? top - 8 : H - ins.b - 8, band: bottom + h + 2 + HB212.tab + 8 };
}
export function touchDefaults(W, H, ins = { t: 0, r: 0, b: 0, l: 0 }, bs = 1) {
  const u = Math.min(W, H), k = clampN(u / 360, 0.85, 1.3) * bs, m = clampN(u * 0.03, 8, 16);
  const bar = barGeometry(W, H, ins, k); const bot = bar.band; const cbot = H - bar.clusterBottom;
  const R = W - ins.r - 8, Bt = bar.clusterBottom; const out = {}; const LAY = V9;
  for (const id in LAY) { const [rx, by, r] = LAY[id]; out[id] = { x: R - rx * k, y: Bt - by * k, d: 2 * r * k }; }
  out.interact.ctx = true;
  for (const id in out) { const o = out[id]; o.x = clampN(o.x, ins.l + m + o.d / 2, W - ins.r - 4 - o.d / 2); o.y = clampN(o.y, ins.t + m + o.d / 2, H - cbot - o.d / 2); }
  // joystick rest: ~95 px from the left edge, resting just above the bottom bar's page tab
  const RAD = clampN(u * 0.14, 46, 64);
  const jy = H - bot - RAD - 4;
  out.joy = { x: ins.l + clampN(u * 0.265, 90, 120), y: jy, d: RAD * 2, joy: true };
  return { items: out, u, k, bot, cbot, bar, joyRadius: RAD, joyRest: { x: out.joy.x, y: out.joy.y }, grid: Math.max(6, Math.round(u / 45)), margin: m };
}
// axis-aligned box of a placed control ({x, y, d} = centre + diameter), and whether two boxes overlap (gap px kept clear)
const boxOf = L => ({ l: L.x - L.d / 2, t: L.y - L.d / 2, r: L.x + L.d / 2, b: L.y + L.d / 2 });
const boxHit = (a, b, gap = 0) => a.l < b.r + gap && a.r > b.l - gap && a.t < b.b + gap && a.b > b.t - gap;

const cardIc = c => icon(CARD_ICON[c] || 'sparkle');
const wepIc = (k, cls) => icon(WEAPON_ICON[k] || 'sword', cls);
// leading emoji in toasts written by gameplay code become icons from the set
const TOAST_IC = [[/^🎵\s*/, 'note'], [/^💔\s*/, 'broken'], [/^🧪\s*/, 'potion'], [/^✦\s*/, 'star'], [/^🛒\s*/, 'bag'], [/^✔\s*/, 'check'], [/^🎻\s*/, 'cello'], [/^🎀\s*/, 'bow'],
  [/^🗡️?\s*/, 'blade'], [/^🪄\s*/, 'wand'], [/^🔨\s*/, 'hammer'], [/^🎤\s*/, 'mic'], [/^❤️?\s*/, 'heart'], [/^💥\s*/, 'shock'], [/^⏩\s*/, 'speed'], [/^🔊\s*/, 'bass'], [/^🎶\s*/, 'healnote'], [/^📖\s*/, 'book']];
const SET_TABS = [['game', 'eye', 'Game & view'], ['graphics', 'display', 'Graphics'],   // 'game' = README 219 (OWNER DIRECTIVE D1: View mode + Cards & Gear live in Settings; js/gearscreen.js fills it)
  ['camera', 'camera', 'Camera'], ['controls', 'pad', 'Controls'], ['touch', 'touch', 'Touch'], ['audio', 'sound', 'Audio']];

export const UI = {
  game: null, hudLayout: null, menuStack: [], focusIdx: 0, dialogCb: null, typing: null,
  init(game) {
    this.game = game;
    const saved = Store.loadHud();
    // version bump: any layout saved by an older HUD (absolute x/y fractions) is dropped once in favour of the new default
    this.hudLayout = saved && saved.v === HUD_VERSION && saved.items ? saved : { v: HUD_VERSION, items: {} };
    if (saved && saved.v !== HUD_VERSION) Store.saveHud(this.hudLayout);
    this.applyTouchLayout(); this.applySettingsCss();
    // the attack bar along the bottom is tappable (touch and mouse): a filled slot fires its card, an empty slot opens Cards & Gear to arrange the bar
    const hbEl = $('#hotbar'); const hbTap = e => { const el = e.target.closest('.slot'); if (!el || !this.game || this.game.state !== 'play') return; e.preventDefault(); e.stopPropagation();
      const i = +el.dataset.slot; const s = this.game.s; if (s && s.hotbar[i]) Input._virtPress('skill' + (i + 1)); else Input._virtPress('inventory'); };
    hbEl.addEventListener('touchstart', hbTap, { passive: false }); hbEl.addEventListener('mousedown', e => { if (e.button === 0) hbTap(e); });
    // touch quick skills (owner log 102): skill1..4 fire hotbar slots 2..5; an empty one, or the loadout button, opens the picker
    Input.touchSkillSlots = QUICK_SLOTS.map(i => i + 1);
    document.querySelectorAll('#touch .tctl[data-id=loadout], #touch .tctl.skill').forEach(el => { const h = e => { if (document.body.classList.contains('editing') || !this.game || this.game.state !== 'play' || this.game.paused) return;
      if (el.dataset.id === 'loadout' || !el.dataset.card) { e.preventDefault(); this.openLoadout(); } };
      el.addEventListener('touchstart', h, { passive: false }); el.addEventListener('click', h); });
    let rz; const onResize = () => { this.applyTouchLayout(); cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { this.applyTouchLayout(); this.checkOrientation(); }); };   // owner log 153: lay out at once too, so a slow frame (low-end phone) never shows controls in the notch
    window.addEventListener('resize', onResize); window.addEventListener('orientationchange', onResize);
    document.querySelectorAll('#iconRow .tbtn').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); Audio.sfx('ui'); Input._virtPress(b.dataset.a); }));
    Input.on('autorun', on => $('#btnAuto').classList.toggle('on', !!on));
    document.querySelectorAll('#music .mbtn').forEach(b => b.onclick = () => { const m = b.dataset.m; if (m === 'next') Audio.next(); if (m === 'toggle') Audio.toggle(); if (m === 'prev') Audio.prev(); if (m === 'replay') Audio.replay(); this.updateMusic(); this._musicOpen(true); });
    // owner log 153: the music player is a compact pill; tap = open the transport, tap again / tap elsewhere / 6 s idle = closed
    { const mu = $('#music'), pill = $('#mPill'); if (mu && pill) { const tap = e => { e.preventDefault(); e.stopPropagation(); Audio.sfx('ui'); this._musicOpen(!mu.classList.contains('open')); };
      pill.addEventListener('click', tap); pill.addEventListener('touchstart', tap, { passive: false }); pill.addEventListener('mousedown', e => e.stopPropagation());
      mu.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
      let open = true; try { open = localStorage.getItem('rth_music_open') !== '0'; } catch (e) {} this._musicOpen(open); } }   // owner 2026-12-14: song bar always visible (back / play / forward); pill tap hides or shows it, remembered
    Audio.onTrack = t => this.updateMusic();
    $('#skipBtn').onclick = () => game.cut && game.cut.skip();
    // owner log 153: the rotate hint is dismissible (X) and remembered on this device
    try { this._portraitOk = localStorage.getItem('rth_rotate_ok') === '1'; } catch (e) {}
    { const rx = $('#rotateOk'); const h = e => { e.preventDefault(); e.stopPropagation(); this._portraitOk = true; try { localStorage.setItem('rth_rotate_ok', '1'); } catch (er) {} this.checkOrientation(); }; rx.addEventListener('click', h); rx.addEventListener('touchstart', h, { passive: false }); }
    Input.on('device', () => { this.refreshPrompts(); this.applyTouchVisibility(); this.fitTracker(); this._rowW(); requestAnimationFrame(() => this._rowW()); });
    Input.on('toast', t => this.toast(t));
    Input.on('wheel', w => this.skillWheel(w));
    $('#dialog').addEventListener('click', e => { if (e.target.closest('.dbtn')) return; this.dlgNext(); });
    const tapBtn = (id, fn) => { const b = $(id); const h = e => { e.preventDefault(); e.stopPropagation(); Audio.sfx('ui'); fn(); }; b.addEventListener('click', h); b.addEventListener('touchstart', h, { passive: false }); b.addEventListener('mousedown', e => e.stopPropagation()); };
    tapBtn('#dBack', () => this.dlgBack()); tapBtn('#dFwd', () => this.dlgNext()); tapBtn('#dSkip', () => this.dlgSkip());
    tapBtn('#csBack', () => this.csBack()); tapBtn('#csFwd', () => this.csNext());
    document.getElementById('csSub').addEventListener('click', () => this.csNext());
    // keyboard paging for both the dialogue box and cutscenes: → / Enter = next, ← / Backspace = back, Esc = skip.
    // (Space / E / A / ✕ keep working through Input; this listener runs first and swallows only these keys.)
    window.addEventListener('keydown', e => {
      const dlg = this.dialogVisible(), cut = !!(this.game && this.game.cut); if ((!dlg && !cut) || this.modalOpen() || e.repeat) return;
      const k = e.code; let used = true;
      if (k === 'ArrowRight' || k === 'Enter' || k === 'NumpadEnter') cut ? this.csNext() : this.dlgNext();
      else if (k === 'ArrowLeft' || k === 'Backspace') cut ? this.csBack() : this.dlgBack();
      else if (k === 'Escape' && dlg && !cut) this.dlgSkip();
      else used = false;
      if (used) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    // panel close buttons and pointer focus
    $('#panel').addEventListener('click', e => { if (e.target.closest('[data-close]')) { Audio.sfx('ui'); this.modalBack && this.modalBack(); } });
    $('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal' && this.modalBack) this.modalBack(); });
  },
  applySettingsCss() {
    const S = Store.settings; const r = document.documentElement.style;
    r.setProperty('--ui-scale', S.uiScale); r.setProperty('--sub-scale', S.subScale);
    document.body.classList.toggle('reduce-motion', !!S.reduceMotion);
    document.getElementById('c').style.filter = S.brightness !== 1 ? `brightness(${S.brightness})` : '';
    this.applyTouchLayout();
  },
  // ---------- touch layout ----------
  _insets() {
    const p = document.getElementById('safeProbe'); if (!p) return { t: 0, r: 0, b: 0, l: 0 };
    const cs = getComputedStyle(p); return { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
  },
  touchGeometry() {
    const W = window.innerWidth, H = window.innerHeight; const ins = this._insets();
    const D = touchDefaults(W, H, ins, Store.settings.buttonSize || 1); const it = this.hudLayout.items || {};
    const out = {};
    for (const k in D.items) {
      const d = D.items[k], o = it[k] || {}; const s = o.s || 1; const dia = d.d * s;
      let x = d.x + (o.dx || 0) * D.u, y = d.y + (o.dy || 0) * D.u;
      x = clampN(x, ins.l + dia / 2 + 4, W - ins.r - dia / 2 - 4); y = clampN(y, ins.t + dia / 2 + 4, H - (D.cbot || D.bot) - dia / 2);   // HUD-editor offsets can't push a button into the bottom band either
      out[k] = { x, y, d: dia, o: o.o != null ? o.o : 1, ctx: d.ctx, joy: d.joy };
    }
    // the joystick is arranged like a button (HUD v7 editor): its rest spot and radius follow the saved offset + size
    const fixJoy = j => { j.x = clampN(j.x, ins.l + j.d / 2 + 4, W * 0.4); j.y = clampN(j.y, ins.t + j.d / 2 + 4, H - D.bot - j.d / 2); };
    if (out.joy) fixJoy(out.joy);
    // v7b (owner 2026-12-11 7:12 PM PT): a saved arrangement may never leave two controls overlapping (an old save, a smaller screen,
    // a bigger Button size). Outside the editor, any arranged control that overlaps another falls back to its default spot and size.
    if (!document.body.classList.contains('editing')) for (let pass = 0; pass < 2; pass++) for (const k in out) {
      if (!it[k] || !(it[k].dx || it[k].dy || (it[k].s && it[k].s !== 1))) continue;
      if (!Object.keys(out).some(o => o !== k && boxHit(boxOf(out[k]), boxOf(out[o]), 2))) continue;
      const d = D.items[k]; out[k] = { ...out[k], x: d.x, y: d.y, d: d.d }; if (out[k].joy) fixJoy(out[k]);
    }
    if (out.joy) { D.joyRest = { x: out.joy.x, y: out.joy.y }; D.joyRadius = out.joy.d / 2; }
    return { ...D, items: out, W, H, ins };
  },
  applyTouchLayout() {
    if (!this.hudLayout) return;
    const g = this.touchGeometry(); this._geo = g;
    document.querySelectorAll('#touch .tctl').forEach(el => {
      const L = g.items[el.dataset.id]; if (!L) return;
      el.style.width = el.style.height = L.d.toFixed(1) + 'px';
      el.style.left = (L.x - L.d / 2).toFixed(1) + 'px'; el.style.top = (L.y - L.d / 2).toFixed(1) + 'px';
      el.style.setProperty('--o', L.o);
    });
    Input.joyRadius = g.joyRadius; Input.joyRest = g.joyRest; Input.joyFloor = g.bot; if (Input._joyRest && Input._touch.joyId === null) Input._joyRest();
    const r = document.documentElement.style; r.setProperty('--joy', (g.joyRadius * 2).toFixed(0) + 'px'); r.setProperty('--u', g.u + 'px'); r.setProperty('--tbot', g.bot.toFixed(0) + 'px');
    { const b = g.bar; if (b) { r.setProperty('--hb-l', b.left.toFixed(0) + 'px'); r.setProperty('--hb-b', b.bottom.toFixed(0) + 'px'); r.setProperty('--hb-w', b.w.toFixed(0) + 'px'); r.setProperty('--hb-h', b.h.toFixed(0) + 'px'); r.setProperty('--hb-s', b.s.toFixed(1) + 'px'); r.setProperty('--hb-kb', b.kb.toFixed(3)); document.body.classList.toggle('hb-stacked', b.stacked); } }   // README 212 bottom bar (js/hotbar212.js)
    // width the right-hand cluster occupies: dialogue and prompts stay clear of it on touch
    const btns = Object.values(g.items).filter(v => !v.joy && !(v.x < g.W * 0.45));
    const left = Math.min(...btns.map(v => v.x - v.d / 2)), top = Math.min(...btns.map(v => v.y - v.d / 2));
    r.setProperty('--cluster-w', Math.max(0, g.W - left + 8).toFixed(0) + 'px');
    // dialogue box (touch): between the joystick and the button arc, resting on the bottom band. On a screen too narrow for that
    // (< 300 px between them) it starts at the left edge over the idle joystick instead (movement waits while someone talks); never over the buttons.
    const dl = g.joyRest.x + g.joyRadius + 10, avail = left - 8 - dl; void top;
    r.setProperty('--dlg-l', (avail >= 300 ? dl : g.ins.l + 8).toFixed(0) + 'px'); r.setProperty('--dlg-r', (g.W - left + 8).toFixed(0) + 'px'); r.setProperty('--dlg-b', g.bot.toFixed(0) + 'px');
    r.setProperty('--grid', g.grid + 'px');
    this._rowW(); this.fitTracker();
  },
  // v7b (owner 2026-12-11 7:12 PM PT): on touch the quest tracker ends 8 px above the joystick's resting ring. When the full checklist
  // doesn't fit, it goes compact (heading, quest name and the current step only); anything still too tall is clipped, never drawn on the stick.
  fitTracker() {
    const el = document.getElementById('objective'); if (!el) return; const g = this._geo;
    { el.style.marginTop = ''; const row = document.getElementById('stRow');   // status core (2026-12-12): the tracker starts under the status icon row
      if (row && row.classList.contains('on') && el.offsetParent) { const rb = row.getBoundingClientRect(), eb = el.getBoundingClientRect(); if (rb.bottom + 4 > eb.top && rb.left < eb.right && rb.right > eb.left) el.style.marginTop = Math.ceil(rb.bottom + 4 - eb.top) + 'px'; } }
    // README 211: on touch the top stack (js/hudstack.js: song bar, street tag, time pill, prompt) sits above the tracker; push the tracker under any item it would meet
    if (document.body.classList.contains('hstack') && el.offsetParent) { let eb = el.getBoundingClientRect(); let push = 0;
      document.querySelectorAll('.hstack-item').forEach(h => { if (h.classList.contains('hidden') || getComputedStyle(h).display === 'none') return; const hb = h.getBoundingClientRect(); if (hb.height < 2) return; if (hb.bottom + 6 > eb.top + push && hb.top < eb.bottom + push && hb.left < eb.right && hb.right > eb.left) push = Math.max(push, Math.ceil(hb.bottom + 6 - eb.top)); });
      if (push > 0) el.style.marginTop = ((parseFloat(el.style.marginTop) || 0) + push) + 'px'; }
    if (Input.device !== 'touch' || !g || !el.offsetParent) { el.style.maxHeight = ''; el.classList.remove('tight'); return; }
    const top = el.getBoundingClientRect().top; const jr = g.joyRest; let joyTop = jr.y - g.joyRadius;
    const jx0 = jr.x - g.joyRadius, er = el.getBoundingClientRect();
    // README 211: the tracker also ends 8 px above any action button under it (portrait: the favourite-attack arc reaches left over the tracker's column)
    let btnTop = Infinity; document.querySelectorAll('#touch .tctl:not(.joyh):not(.off)').forEach(b => { const bb = b.getBoundingClientRect(); if (bb.width > 1 && bb.left < er.right && bb.right > er.left && bb.top > top) btnTop = Math.min(btnTop, bb.top); });
    if (er.right < jx0 && btnTop === Infinity) { el.style.maxHeight = ''; el.classList.remove('tight'); return; }
    if (er.right < jx0) joyTop = Infinity; joyTop = Math.min(joyTop, btnTop);
    const max = Math.max(0, Math.floor(joyTop - 8 - top)); el.style.maxHeight = max + 'px';
    el.classList.remove('tight'); if (el.scrollHeight > max + 1) el.classList.add('tight');
  },
  // --row-w / --row-h: icon row size. --row-bot / --row-rt: where the row actually ends inside #hud (measured from its real box, so the
  // portrait music pill sits under the icon column on every level, whatever buttons other modules add later). A ResizeObserver +
  // MutationObserver keep it current when buttons are inserted / hidden (owner log 153, 2026-12-14: pill overlapped icons on Level 41).
  _rowW() { const row = document.getElementById('iconRow'); if (!row) return; const de = document.documentElement.style;
    // measured synchronously (forced layout) so a slow frame never leaves the pill on a stale value: icon row changes, body device /
    // mode classes, injected styles, resize / orientation all re-measure at once; the ResizeObserver catches anything else at the next frame
    if (!this._rowObs && window.ResizeObserver) { const f = () => this._rowW(); this._rowObs = new ResizeObserver(f); this._rowObs.observe(row);
      new MutationObserver(f).observe(row, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
      new MutationObserver(f).observe(document.body, { attributes: true, attributeFilter: ['class'] }); new MutationObserver(f).observe(document.head, { childList: true });
      addEventListener('resize', f); addEventListener('orientationchange', () => { f(); setTimeout(f, 300); }); }
    if (!row.offsetWidth) return; de.setProperty('--row-w', (row.offsetWidth + 10) + 'px'); de.setProperty('--row-h', (row.offsetHeight + 2) + 'px');
    const hb = (row.offsetParent || document.body).getBoundingClientRect(), rb = row.getBoundingClientRect();
    de.setProperty('--row-bot', Math.ceil(rb.bottom - hb.top + 4) + 'px'); de.setProperty('--row-rt', Math.max(0, Math.round(hb.right - rb.right)) + 'px'); },
  applyTouchVisibility() { const t = Input.device === 'touch' && this.game.state === 'play' && !this.game.cut && !document.body.classList.contains('cine'); $('#touch').classList.toggle('hidden', !t); this.checkOrientation(); },
  checkOrientation() { const show = Input.device === 'touch' && window.innerHeight > window.innerWidth && !this._portraitOk && this.game && this.game.state === 'play'; $('#rotate').classList.toggle('hidden', !show); },
  // contextual buttons: shown only when they do something right now (called ~10×/s from renderHotbar, writes only on change)
  updateTouchContext() {
    const g = this.game, s = g.s; if (!s || !g.player) return;
    const lesson = g.story && g.story.lesson ? g.story.lesson.id : '';
    const p = g.player.pos; const near = (list, r) => list.some(e => { const q = e.pos || e.base; return q && Math.hypot(q.x - p.x, q.z - p.z) < r; });
    const targets = g.allTargets ? g.allTargets() : [];
    const pinks = g.pickups && g.pickups.items ? g.pickups.items.filter(i => i.kind === 'pink') : [];
    Input.setTouchVisible('block', true);   // owner 2026-12-10: dedicated BLOCK button, never hidden
    this.updateTouchSkills();
    const multi = Object.keys(s.weapons || {}).length > 1;
    if (this._multiW !== multi) { this._multiW = multi; $('#btnWeapon').classList.toggle('off', !multi); this._rowW(); }
    const lk = !!g.player.lockTarget; if (this._lk !== lk) { this._lk = lk; const el = document.querySelector('#touch .tctl[data-id=lock]'); el && el.classList.toggle('on', lk); }
  },
  // quick-skill buttons (touch): icon of the card in hotbar slots 2-5, cooldown sweep, count for potions; writes only on change
  updateTouchSkills() {
    const g = this.game, s = g && g.s; if (!s || Input.device !== 'touch') return;
    QUICK_SLOTS.forEach((hi, i) => { const el = document.querySelector(`#touch .tctl[data-id=skill${i + 1}]`); if (!el) return;
      const c = s.hotbar[hi] || null; const cd = c ? g.cdFrac(c) : 0;
      const key = c ? c + ':' + (c === 'potion' ? s.potions : c === 'manapotion' ? (s.mpotions || 0) : '') : '';
      if (el._card !== key) { el._card = key; el.dataset.card = c || '';
        el.innerHTML = `${c ? cardIc(c) : icon('plus')}<i class="cd"></i><span class="cdt">${c === 'potion' ? s.potions : c === 'manapotion' ? (s.mpotions || 0) : ''}</span>`;
        el.classList.toggle('empty', !c); el.setAttribute('aria-label', c ? CARDS[c].name : `Empty quick slot ${i + 1}`); }
      const p = (cd * 100).toFixed(0); if (el._p !== p) { el._p = p; el.style.setProperty('--p', p + '%'); el.classList.toggle('cool', cd > 0); } });
  },
  // loadout picker (owner 2026-12-10 "There's gonna be a lot of attacks he does"): choose which cards sit on the 4 quick-skill
  // buttons. Data-driven from s.cards (every attack/card the player owns); writes s.hotbar, so the desktop bar mirrors it. Saved.
  openLoadout() {
    const g = this.game, s = g.s; if (!s) return; g.paused = true; let sel = QUICK_SLOTS.findIndex(hi => !s.hotbar[hi]); if (sel < 0) sel = 0;
    const close = () => { this.closeModal(); g.resume(); };
    const draw = () => {
      const slots = QUICK_SLOTS.map((hi, i) => { const c = s.hotbar[hi]; return `<button class="hslot qslot ${c ? '' : 'empty'} ${sel === i ? 'target' : ''}" data-q="${i}"><span class="k">${i + 1}</span>${c ? cardIc(c) : ''}</button>`; }).join('');
      const own = s.cards.filter(c => CARDS[c] && c !== 'strike');
      const cards = own.map(c => { const q = QUICK_SLOTS.indexOf(s.hotbar.indexOf(c)); return `<button class="ctile ${q >= 0 ? 'onbar' : ''}" data-card="${c}"><span class="ci">${cardIc(c)}</span><b>${CARDS[c].name}${s.cardLv && s.cardLv[c] > 1 ? ` · Lv ${s.cardLv[c]}` : ''}${q >= 0 ? ` · slot ${q + 1}` : ''}</b><small>${CARDS[c].desc}</small></button>`; }).join('');
      this.openModal(`${this.head('Favourite attacks', 'swap', `Your 3 favourites sit around ATTACK. Tap a slot, then an attack. ${own.length} attacks owned · hold ATTACK for all of them.`)}
        <div class="hslots qslots">${slots}</div>
        <div class="tiles">${cards || '<p class="muted">No attack cards yet.</p>'}</div>
        <footer class="pf"><button class="btn sm ghost" id="loClear">${icon('close')}Empty slot ${sel + 1}</button><button class="btn sm ghost" id="loCards">${icon('cards')}Cards &amp; Gear</button><button class="btn sm primary" id="loDone">${icon('check')}Done</button></footer>`, close, 'wide loadout');
      const P = $('#panel');
      P.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { sel = +b.dataset.q; Audio.sfx('ui'); draw(); });
      P.querySelectorAll('[data-card]').forEach(b => b.onclick = () => { this.setQuickSlot(sel, b.dataset.card); Audio.sfx('uiOk'); sel = Math.min(QUICK_SLOTS.length - 1, sel + 1); draw(); });
      $('#loClear').onclick = () => { s.hotbar[QUICK_SLOTS[sel]] = null; g.save && g.save(); this.renderHotbar(); draw(); };
      $('#loCards').onclick = () => { this.closeModal(); g.openCards(); };
      $('#loDone').onclick = close;
    };
    draw();
  },
  // put card c on quick slot i (swaps with wherever it was on the bar; Strike's slot is never touched)
  setQuickSlot(i, c) {
    const g = this.game, s = g.s; const hi = QUICK_SLOTS[i]; if (hi == null || !c || c === 'strike') return;
    const prev = s.hotbar.indexOf(c); if (prev === hi) return;
    if (prev >= 0 && s.hotbar[prev] !== 'strike') s.hotbar[prev] = s.hotbar[hi] === 'strike' ? null : s.hotbar[hi];
    s.hotbar[hi] = c; g.onHotbarChanged && g.onHotbarChanged(c); g.save && g.save(); this.renderHotbar();
  },
  // v7b: name of the control that the placed control `id` overlaps (bounding boxes, 2 px kept clear), or '' when it is clear
  _hudOverlap(id) {
    const g = this._geo; if (!g || !g.items[id]) return ''; const a = boxOf(g.items[id]);
    for (const k in g.items) { if (k === id) continue; if (boxHit(a, boxOf(g.items[k]), 2)) { const el = document.querySelector(`#touch .tctl[data-id=${k}]`); return ((el && el.getAttribute('aria-label')) || k).replace(/\s*\(.*\)/, '').toUpperCase(); } }
    return '';
  },
  openHudEditor() {
    this.closeModal(); const ed = $('#hudEdit'); ed.classList.remove('hidden'); document.body.classList.add('editing'); $('#touch').classList.remove('hidden');
    const backup = JSON.parse(JSON.stringify(this.hudLayout)); const work = this.hudLayout; work.items = work.items || {};
    let sel = null, snap = true;
    ed.innerHTML = `<div class="he-grid"></div><div class="bar glass">
      <div class="he-title">${icon('grid')}<b>Arrange controls</b><span id="heSel">Drag any button or the joystick · pick one to resize</span></div>
      <label class="he-sl">Size<input type="range" id="heSize" min="0.7" max="1.4" step="0.05" value="1"></label>
      <label class="he-sl">Opacity<input type="range" id="heOp" min="0.3" max="1" step="0.05" value="1"></label>
      <button class="chip on" id="heSnap">${icon('grid')}Snap</button>
      <button class="btn sm ghost" id="heReset">${icon('reset')}Reset to default</button>
      <button class="btn sm ghost" id="heCancel">Cancel</button>
      <button class="btn sm primary" id="heDone">${icon('check')}Save</button></div>`;
    const els = [...document.querySelectorAll('#touch .tctl')]; els.forEach(el => el.classList.remove('off'));
    const item = id => (work.items[id] = work.items[id] || { dx: 0, dy: 0, s: 1, o: 1 });
    const pick = el => { els.forEach(e => e.classList.remove('sel')); sel = el; el.classList.add('sel'); const L = item(el.dataset.id); $('#heSel').textContent = (el.getAttribute('aria-label') || el.dataset.id).toUpperCase(); $('#heSize').value = L.s || 1; $('#heOp').value = L.o != null ? L.o : 1; };
    const onDown = e => {
      const el = e.target.closest('#touch .tctl'); if (!el || !document.body.classList.contains('editing')) return; e.preventDefault(); e.stopPropagation(); pick(el);
      const tc = e.touches ? e.touches[0] : e; const sx = tc.clientX, sy = tc.clientY; const L = item(el.dataset.id); const ox = L.dx || 0, oy = L.dy || 0; const g = this._geo;
      const mv = ev => { const t = ev.touches ? ev.touches[0] : ev; let dx = ox + (t.clientX - sx) / g.u, dy = oy + (t.clientY - sy) / g.u;
        if (snap) { const st = g.grid / g.u; const base = g.items[el.dataset.id]; const bx = base.x - (L.dx || 0) * g.u, by = base.y - (L.dy || 0) * g.u;
          dx = (Math.round((bx + dx * g.u) / g.grid) * g.grid - bx) / g.u; dy = (Math.round((by + dy * g.u) / g.grid) * g.grid - by) / g.u; void st; }
        L.dx = dx; L.dy = dy; this.applyTouchLayout(); ev.preventDefault(); };
      const up = () => { window.removeEventListener('touchmove', mv); window.removeEventListener('mousemove', mv); window.removeEventListener('touchend', up); window.removeEventListener('mouseup', up);
        // v7b: a drop that lands on another control is refused: the control snaps back to where the drag started
        const hit = this._hudOverlap(el.dataset.id); if (hit) { L.dx = ox; L.dy = oy; this.applyTouchLayout(); this.toast('Too close to ' + hit + ' · moved back'); } };
      window.addEventListener('touchmove', mv, { passive: false }); window.addEventListener('mousemove', mv); window.addEventListener('touchend', up); window.addEventListener('mouseup', up);
    };
    this._heDown = onDown; document.addEventListener('touchstart', onDown, { passive: false, capture: true }); document.addEventListener('mousedown', onDown, { capture: true });
    $('#heSize').oninput = e => { if (sel) { const L = item(sel.dataset.id), prev = L.s || 1; L.s = +e.target.value; this.applyTouchLayout();
      const hit = this._hudOverlap(sel.dataset.id); if (hit) { L.s = prev; e.target.value = prev; this.applyTouchLayout(); this.toast('Too close to ' + hit + ' to grow · move it first'); } } };
    $('#heOp').oninput = e => { if (sel) { item(sel.dataset.id).o = +e.target.value; this.applyTouchLayout(); } };
    $('#heSnap').onclick = () => { snap = !snap; $('#heSnap').classList.toggle('on', snap); ed.classList.toggle('nosnap', !snap); };
    $('#heReset').onclick = () => { work.items = {}; this.applyTouchLayout(); if (sel) pick(sel); this.toast('Layout reset to default'); };
    const close = (keep) => { if (!keep) { this.hudLayout = backup; } else Store.saveHud(this.hudLayout); this.applyTouchLayout(); ed.classList.add('hidden'); ed.innerHTML = ''; document.body.classList.remove('editing');
      document.removeEventListener('touchstart', this._heDown, { capture: true }); document.removeEventListener('mousedown', this._heDown, { capture: true });
      els.forEach(e => e.classList.remove('sel')); Input._vis = {}; if (keep) this.toast('Touch layout saved'); this.applyTouchVisibility(); this.game.refreshContext(); this.updateTouchContext(); };
    $('#heDone').onclick = () => close(true); $('#heCancel').onclick = () => close(false);
  },
  // ---------- HUD ----------
  showHud(v) { $('#hud').classList.toggle('hidden', !v); this.applyTouchVisibility(); if (v) requestAnimationFrame(() => { this._rowW(); this.fitTracker(); }); },
  heartSvg(fill) { // fill: 1, 0.5, 0
    const p = 'M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.4.7-1.2 2.2-2.4 4.3-2.4 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z';
    if (fill >= 1) return `<svg viewBox="0 0 24 24"><defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7ac0"/><stop offset="1" stop-color="#e0006f"/></linearGradient></defs><path d="${p}" fill="url(#hg)" stroke="#ffd0e6" stroke-width=".9"/><path d="M7 8.2c.8-1 2-1.2 2.8-.6" stroke="#fff" stroke-opacity=".7" stroke-width="1.2" fill="none" stroke-linecap="round"/></svg>`;
    if (fill > 0) return `<svg viewBox="0 0 24 24"><defs><clipPath id="hc"><rect x="0" y="0" width="12" height="24"/></clipPath></defs><path d="${p}" fill="#2a0f1e" stroke="#ff8fbf" stroke-width=".9"/><path d="${p}" fill="#ff2d7a" clip-path="url(#hc)"/><path d="M12 7l-1.5 4 2 2-1.5 4" stroke="#ffd0e6" fill="none" stroke-width="1"/></svg>`;
    return `<svg viewBox="0 0 24 24"><path d="${p}" fill="rgba(20,6,16,.7)" stroke="#7a3a5a" stroke-width=".9"/><path d="M12 7l-1.5 4 2 2-1.5 4" stroke="#7a3a5a" fill="none" stroke-width="1.1"/></svg>`;
  },
  updateHud() {
    const s = this.game.s; if (!s) return;
    let h = ''; for (let i = 0; i < s.maxHearts; i++) { const f = Math.max(0, Math.min(1, s.hearts - i)); h += `<div class="h">${this.heartSvg(f)}</div>`; }
    if ($('#hearts')._last !== h) { $('#hearts').innerHTML = h; $('#hearts')._last = h; }
    $('#lvl').innerHTML = `${icon('star')}<b>${s.level}</b>`; $('#syn b').textContent = s.syn; $('#bh b').textContent = s.brokenBank;
    $('#manaFill').style.transform = `scaleX(${(s.mana / s.maxMana).toFixed(3)})`; $('#manaTxt').textContent = Math.floor(s.mana);
    this.renderHotbar();
  },
  renderHotbar() {
    const s = this.game.s; if (!s) return; const hb = $('#hotbar'); let html = '';
    for (let i = 0; i < 8; i++) { const c = s.hotbar[i]; const cd = c ? this.game.cdFrac(c) : 0; const ic = c ? (c === 'strike' ? wepIc(s.weapon) : cardIc(c)) : '';
      const lv = c && s.cardLv && s.cardLv[c] > 1 ? `<small class="lv">${s.cardLv[c]}</small>` : '';   // forged card level (2026-12-09)
      const extra = (c === 'potion' ? `<small class="cnt">${s.potions}</small>` : c === 'manapotion' ? `<small class="cnt">${s.mpotions || 0}</small>` : '') + lv;
      html += `<div class="slot ${c ? (cd <= 0 ? 'ready' : 'cool') : 'empty'}" data-slot="${i}" title="${c ? CARDS[c].name : 'empty'}"><span class="k">${i + 1}</span>${ic}${extra}<i class="cdm" style="--p:${(cd * 100).toFixed(0)}%"></i></div>`; }
    if (hb._last !== html) { hb.innerHTML = html; hb._last = html; }
    this.updateTouchContext();
  },
  _musicOpen(on) { const mu = $('#music'); if (!mu) return; clearTimeout(this._muT); mu.classList.toggle('open', !!on); const p = $('#mPill'); if (p) p.setAttribute('aria-expanded', on ? 'true' : 'false'); try { localStorage.setItem('rth_music_open', on ? '1' : '0'); } catch (e) {} },
  updateMusic() { const mu = $('#music'); if (mu) mu.classList.toggle('playing', !!Audio.playing); const t = Audio.current; $('#mTitle').textContent = t ? t.title : 'Music'; const lk = Audio.locked(); document.querySelectorAll('#music .mbtn[data-m=next], #music .mbtn[data-m=prev]').forEach(b => { b.disabled = lk; b.classList.toggle('locked', lk); b.title = lk ? 'Plays through once before you can skip' : ''; }); const u = $('#mToggle use'); if (u) u.setAttribute('href', Audio.playing ? '#i-pause' : '#i-play'); },
  objective(text, sub = 'OBJECTIVE') { $('#objective').innerHTML = text ? `<b>${sub}</b><div class="ot">${text}</div>` : ''; this._obj = [text, sub]; this.fitTracker(); },
  refreshPrompts() { if (this._obj) this.objective(...this._obj); if (this._prompt) this.prompt(this._prompt); if (this.game && this.game.hint) this.game.hint(); },
  prompt(html) { this._prompt = html; const el = $('#prompt'); if (!html) { el.classList.add('hidden'); return; } el.innerHTML = typeof html === 'function' ? html() : html; el.classList.remove('hidden'); },
  toast(t, ms = 2400) {
    let ic = 'sparkle', txt = String(t); for (const [re, n] of TOAST_IC) if (re.test(txt)) { ic = n; txt = txt.replace(re, ''); break; }
    const box = $('#toasts'); while (box.children.length >= 3) box.firstChild.remove();
    const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = `${icon(ic)}<span>${txt}</span>`; box.appendChild(el);
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, ms);
  },
  beat() { const b = $('#beat'); b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); },
  boss(name, frac) { const bb = $('#bossbar'); if (name == null) { bb.classList.add('hidden'); return; } bb.classList.remove('hidden'); $('#bossName').textContent = name; $('#bossFill').style.transform = `scaleX(${Math.max(0, frac).toFixed(3)})`; },
  skillWheel(w) {
    const el = $('#skillwheel'); if (!w.open) { el.classList.add('hidden'); this.game.timeScale = 1; return; }
    this.game.timeScale = 0.25; el.classList.remove('hidden'); const s = this.game.s; let html = '';
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; const c = s.hotbar[i]; html += `<div class="ws ${w.sel === i ? 'sel' : ''} ${c ? '' : 'empty'}" style="left:${160 + Math.sin(a) * 118}px;top:${160 - Math.cos(a) * 118}px">${c ? (c === 'strike' ? wepIc(s.weapon) : cardIc(c)) : ''}</div>`; }
    const sc = w.sel >= 0 ? s.hotbar[w.sel] : null; html += `<div class="wl">${sc ? CARDS[sc].name : 'Pick a card'}</div>`; el.innerHTML = html;
  },
  // ---------- dialogue ----------
  // Pager (owner 2026-12-09 #9): every line said in a row is kept, so BACK pages to earlier lines (read-only), NEXT pages
  // forward and then continues the conversation, SKIP fast-forwards through the rest of the chained lines.
  say(name, text, cb, opts = {}) {
    const d = $('#dialog'); const now = performance.now();
    const cont = !d.classList.contains('hidden') || now - (this._closedAt || 0) < 700;   // a line said right after the last one = same conversation
    if (!cont || !this._hist) this._hist = []; this._hist.push({ name, text }); if (this._hist.length > 60) this._hist.shift(); this._hIdx = -1;
    d.classList.remove('hidden', 'review'); d.classList.remove('in'); document.body.classList.add('dlg-open'); void d.offsetWidth; d.classList.add('in');
    $('#dName').textContent = name; this.dialogCb = cb; this._full = text; this._live = { name, text }; this.game.talking = true;
    const t = $('#dText'); t.textContent = ''; let i = 0; clearInterval(this.typing);
    this.typing = setInterval(() => { i += 2; t.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(this.typing); this.typing = null; } }, 18);
    this._dlgHint(); clearTimeout(this._autoClose);
    // SKIP in progress: chained lines fly past (each callback still runs, so nothing the story needs is lost)
    if (this._skipUntil && now < this._skipUntil && cb) { this._skipUntil = now + 900; setTimeout(() => { if (this._full === text && this.dialogCb === cb) this.advanceDialog(true); }, 0); return; }
    if (!cb && opts.auto !== false) this._autoClose = setTimeout(() => { if (this._full === text && this._hIdx < 0) this.closeDialog(); }, opts.ms || Math.max(3500, text.length * 70));
  },
  _dlgHint() {
    const cb = this.dialogCb, rev = this._hIdx >= 0, H = this._hist || [];
    const key = Input.device === 'kbm' ? `${Input.glyph('interact')} / → next · ← back · Esc skip` : Input.device === 'touch' ? '' : `${Input.padName ? Input.padName(0) : 'A'} next · D← back · ${Input.padName ? Input.padName(1) : 'B'} skip`;
    $('#dNext').innerHTML = key ? `<small>${key}</small>` : '';
    const atFirst = rev ? this._hIdx <= 0 : H.length < 2; $('#dBack').disabled = atFirst;
    $('#dSkip').style.display = cb && !rev ? '' : 'none';
    $('#dFwd').querySelector('span').textContent = rev ? 'NEXT' : (cb ? 'NEXT' : 'CLOSE');
  },
  _showLine(L, review) { const d = $('#dialog'); clearInterval(this.typing); this.typing = null; $('#dName').textContent = L.name; $('#dText').textContent = L.text; d.classList.toggle('review', !!review); this._dlgHint(); },
  dialogVisible() { return !$('#dialog').classList.contains('hidden'); },
  dlgBack() { const H = this._hist || []; if (!this.dialogVisible()) return; const cur = this._hIdx >= 0 ? this._hIdx : H.length - 1; if (cur <= 0) return;
    clearTimeout(this._autoClose); if (this.typing) { clearInterval(this.typing); this.typing = null; }
    this._hIdx = cur - 1; this._showLine(H[this._hIdx], true); },
  dlgNext() { if (!this.dialogVisible()) return; const H = this._hist || [];
    if (this._hIdx >= 0) { this._hIdx++; if (this._hIdx >= H.length - 1) { this._hIdx = -1; this._showLine(this._live, false); } else this._showLine(H[this._hIdx], true); return; }
    this.advanceDialog(); },
  dlgSkip() { if (!this.dialogVisible()) return; if (!this.dialogCb) { this.closeDialog(); return; } this._skipUntil = performance.now() + 900; this._hIdx = -1; this.advanceDialog(true); },
  advanceDialog(force) { if (this._hIdx >= 0 && !force) return this.dlgNext(); if (this.typing && !force) { clearInterval(this.typing); this.typing = null; $('#dText').textContent = this._full; return; }
    if (this.typing) { clearInterval(this.typing); this.typing = null; } const cb = this.dialogCb; this.closeDialog(); cb && cb(); },
  closeDialog() { clearTimeout(this._autoClose); document.body.classList.remove('dlg-open'); $('#dialog').classList.add('hidden'); $('#dialog').classList.remove('review'); this.dialogCb = null; this._full = null; this._hIdx = -1; this._closedAt = performance.now(); this.game.talking = false; },
  dialogOpen() { return !$('#dialog').classList.contains('hidden') && !!this.dialogCb; },
  // ---------- cutscene overlay ----------
  letterbox(on) { $('#letterbox').classList.toggle('on', on); document.body.classList.toggle('cine', on); if (on) { this._csHist = []; this._csIdx = -1; this._csNav(); } this.applyTouchVisibility(); }, // owner 2026-12-05: cutscenes show no controls
  csLine(name, text) { $('#csName').textContent = name || ''; const t = $('#csText'); t.textContent = ''; let i = 0; clearInterval(this._csType); this._csFull = text;
    this._csIdx = -1; $('#letterbox').classList.remove('review'); if (text) { (this._csHist = this._csHist || []).push({ name: name || '', text }); this._csLive = { name: name || '', text }; }
    this._csType = setInterval(() => { i += 2; t.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(this._csType); this._csType = null; } }, 22); this._csNav(); },
  // cutscene pager: BACK shows earlier lines (the scene holds while you read), NEXT returns and then advances the scene
  csReviewing() { return this._csIdx >= 0; },
  _csNav() { const H = this._csHist || []; const cur = this._csIdx >= 0 ? this._csIdx : H.length - 1; const b = $('#csBack'); if (b) b.disabled = cur <= 0; },
  _csShow(L, rev) { clearInterval(this._csType); this._csType = null; $('#csName').textContent = L.name; $('#csText').textContent = L.text; $('#letterbox').classList.toggle('review', !!rev); this._csNav(); },
  csBack() { const H = this._csHist || []; const cur = this._csIdx >= 0 ? this._csIdx : H.length - 1; if (cur <= 0) return; this._csIdx = cur - 1; this._csShow(H[this._csIdx], true); },
  csNext() { const g = this.game; if (this._csIdx >= 0) { const H = this._csHist; this._csIdx++; if (this._csIdx >= H.length - 1) { this._csIdx = -1; this._csShow(this._csLive || H[H.length - 1], false); } else this._csShow(H[this._csIdx], true); return; } g && g.cut && g.cut.advance(); },
  csFinish() { if (this._csType) { clearInterval(this._csType); this._csType = null; $('#csText').textContent = this._csFull; return false; } return true; },
  fade(on) { $('#fade').classList.toggle('on', on); },
  card(html, ms = 3000) { const c = $('#card'); c.innerHTML = `<div class="card-in">${html}</div>`; c.classList.remove('hidden', 'out'); return new Promise(r => setTimeout(() => { c.classList.add('out'); setTimeout(() => { c.classList.add('hidden'); c.classList.remove('out'); r(); }, 380); }, ms)); },
  // ---------- screens & modals ----------
  showScreen(id, on) { $('#' + id).classList.toggle('show', on); if (on) this._bindMenu($('#' + id)); },
  // panels: header with icon + title + close, body, footer. A bare leading <h2> (older callers) is upgraded automatically.
  head(title, ic, sub) { return `<header class="ph"><div class="ph-ic">${icon(ic || 'sparkle')}</div><div class="ph-t"><h2>${title}</h2>${sub ? `<small>${sub}</small>` : ''}</div><button class="xbtn" data-close aria-label="Close">${icon('close')}</button></header>`; },
  openModal(html, onBack, cls = '') {
    const m = $('#modal'); const P = $('#panel');
    if (/^\s*<h2>/.test(html)) html = html.replace(/^\s*<h2>(.*?)<\/h2>/, (_, t) => this.head(t.replace(/^[^\w&]+/u, ''), /SONG/.test(t) ? 'note' : /CREDIT/.test(t) ? 'info' : /NEW/.test(t) ? 'sparkle' : /PAUSE/.test(t) ? 'pause' : 'sparkle'));
    P.className = 'panel ' + cls; P.innerHTML = html; P.scrollTop = 0;
    const wasOpen = !m.classList.contains('hidden'); m.classList.remove('hidden'); if (!wasOpen) { m.classList.remove('in'); void m.offsetWidth; m.classList.add('in'); }
    this.modalBack = onBack || (() => this.closeModal()); Input.uiOpen = true; Input.releaseLock(); this._bindMenu(P);
  },
  closeModal() { $('#modal').classList.add('hidden'); Input.uiOpen = this.game.state !== 'play'; this.modalBack = null; if (this.game.state === 'play' && !this.game.paused) Input.uiOpen = false; },
  modalOpen() { return !$('#modal').classList.contains('hidden'); },
  _bindMenu(root) { this._menuRoot = root; this.focusIdx = 0; this._focus(); },
  _focusables() { const r = this._menuRoot; if (!r) return []; return [...r.querySelectorAll('button:not([disabled]),select,input')].filter(e => e.offsetParent !== null || e.type === 'checkbox'); },
  _focus() { const f = this._focusables(); f.forEach(e => e.classList.remove('focus')); if (Input.device === 'kbm' || Input.device === 'touch') return; const e = f[this.focusIdx]; if (e) { e.classList.add('focus'); e.scrollIntoView({ block: 'nearest' }); } },
  // gamepad / keyboard menu navigation
  navUpdate() {
    const n = Input.padNav; if (!n || !this._menuRoot) return; const f = this._focusables(); if (!f.length) return;
    if (n.down || n.right && f[this.focusIdx]?.tagName !== 'INPUT' && f[this.focusIdx]?.tagName !== 'SELECT') { this.focusIdx = (this.focusIdx + 1) % f.length; this._focus(); Audio.sfx('ui'); }
    if (n.up) { this.focusIdx = (this.focusIdx - 1 + f.length) % f.length; this._focus(); Audio.sfx('ui'); }
    const cur = f[this.focusIdx];
    if (cur && (cur.tagName === 'INPUT' && cur.type === 'range') && (n.left || n.right)) { const st = +cur.step || 0.1; cur.value = +cur.value + (n.right ? st : -st); cur.dispatchEvent(new Event('input')); cur.dispatchEvent(new Event('change')); }
    if (cur && cur.tagName === 'SELECT' && (n.left || n.right)) { cur.selectedIndex = Math.max(0, Math.min(cur.options.length - 1, cur.selectedIndex + (n.right ? 1 : -1))); cur.dispatchEvent(new Event('change')); }
    if (n.ok && cur) { if (cur.tagName === 'BUTTON') { cur.click(); Audio.sfx('uiOk'); } else if (cur.type === 'checkbox') { cur.checked = !cur.checked; cur.dispatchEvent(new Event('change')); } }
    if (n.back) { if (this.modalOpen() && this.modalBack) this.modalBack(); else if (this.game.state === 'title') this.game.titleBack(); }
  },
  // ---------- settings ----------
  openSettings(back, tab = 'graphics') {
    const S = Store.settings; const t = tab;
    const LBL = { AUTO: 'Auto', LOW: 'Low', MEDIUM: 'Medium', HIGH: 'High', ULTRA: 'Ultra', off: 'Off', gentle: 'Gentle', strong: 'Strong', hold: 'Hold', toggle: 'Toggle', 30: '30', 60: '60', drag: 'Free cursor', lock: 'Pointer lock' };
    if (S.autoPreset) LBL.AUTO = 'Auto · ' + LBL[S.autoPreset];
    const seg = (k, opts) => `<div class="seg" role="radiogroup">${opts.map(o => `<button class="${String(S[k]) === String(o) ? 'on' : ''}" data-seg="${k}" data-v="${o}">${LBL[o] || o}</button>`).join('')}</div>`;
    const fmt = (k, v) => ['master', 'music', 'sfx', 'aimAssist', 'touchInertia'].includes(k) ? Math.round(v * 100) + '%' : k === 'fov' ? v + '°' : (+v).toFixed(2).replace(/0$/, '') + '×';
    const rng = (k, a, b, st) => `<div class="slider" style="--p:${((S[k] - a) / (b - a) * 100).toFixed(1)}%"><input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}" value="${S[k]}"><output>${fmt(k, S[k])}</output></div>`;
    const chk = k => `<label class="switch"><input type="checkbox" data-k="${k}" ${S[k] ? 'checked' : ''}><i></i></label>`;
    const row = (l, c, d) => `<div class="row"><span class="rl">${l}${d ? `<small>${d}</small>` : ''}</span>${c}</div>`;
    const grp = h => `<h3>${h}</h3>`;
    let body = '';
    if (t === 'graphics') body = grp('Picture') + row('Graphics quality', seg('quality', isMobileUA ? ['AUTO', 'LOW', 'MEDIUM'] : ['AUTO', 'LOW', 'MEDIUM', 'HIGH', 'ULTRA']), 'Lighting applies instantly; characters, grass and trees switch after a reload (you get a Reload button). Saved. Auto benchmarks your device once and picks for you. High / Ultra (computers): sharper 2K rock textures, ambient occlusion and anti-aliasing. Low / Medium and phones: lighter 1K textures and fewer particles, for smooth play.') + row('Frame-rate target', seg('fpsTarget', ['AUTO', '30', '60'])) + row('Field of view', rng('fov', 60, 90, 1)) + row('Brightness', rng('brightness', 0.7, 1.4, 0.05)) + row('Performance readout', chk('showFps'), 'FPS, frame time, draw calls and triangles in the corner. F3 toggles it anywhere.')
      + grp('Comfort') + row('Camera shake', chk('shake')) + row('Reduce motion', chk('reduceMotion'), 'Turns menu and HUD animations off') + row('SMART VIEW camera', chk('smartView'), 'Closer indoors, wider in boss arenas, offers OVERHEAD in puzzle rooms.') + row('Colour-blind telegraphs', chk('colorBlind'), 'Red danger zones get bold diagonal stripes and a white edge, so they read by shape, not only colour.');
    if (t === 'camera') body = grp('Mouse') + row('Mouse mode', seg('mouseLook', ['drag', 'lock']), 'Free cursor: click to move, drag to look. Pointer lock: the mouse always turns the camera (Esc frees it).') + grp('Sensitivity') + row('Mouse', rng('sensMouse', 0.2, 3, 0.05)) + row('Controller', rng('sensPad', 0.2, 3, 0.05)) + row('Touch swipe', rng('sensTouch', 0.2, 3, 0.05)) + row('Touch look momentum', rng('touchInertia', 0, 0.95, 0.05))
      + grp('Behaviour') + row('Invert X', chk('invertX')) + row('Invert Y', chk('invertY')) + row('Auto-follow camera', seg('autoTurn', ['off', 'gentle', 'strong']), 'Swings gently behind you while you move') + row('Aim assist', rng('aimAssist', 0, 1, 0.05));
    if (t === 'controls') {
      body = grp('Feel') + row('Sprint (keyboard)', seg('sprintMode', ['hold', 'toggle'])) + row('Stick dead zone', rng('padDeadzone', 0.05, 0.35, 0.01)) + row('Stick response curve', rng('padCurve', 1, 3, 0.1)) + row('Vibration', chk('vibration'), 'Phones buzz only on hits and dodges');
      body += grp('Keyboard &amp; mouse') + ACTIONS.map(a => row(ACTION_LABEL[a], `<button class="key bind" data-bind="key:${a}">${(Input.keys[a] || []).map(Input.keyName).join(' / ') || '—'}</button>`)).join('');
      body += grp(`Controller · ${Input.padType === 'ps' ? 'PlayStation' : 'Xbox'} layout`) + Object.keys(DEFAULT_PAD).map(a => row(PAD_LABEL[a] || a, `<button class="key bind" data-bind="pad:${a}">${Input.padName(Input.pad[a])}</button>`)).join('')
        + row('Hotbar 1-4 / 5-8', `<span class="note">${Input.padType === 'ps' ? 'hold R2 / L2' : 'hold RT / LT'} + face buttons</span>`) + row('Lock-on / switch target', `<span class="note">${Input.padType === 'ps' ? 'R3' : 'RS'} tap · flick right stick</span>`);
      body += `<div class="row"><span></span><button class="btn sm ghost" id="resetBinds">${icon('reset')}Reset all bindings</button></div>`;
    }
    if (t === 'touch') body = grp('Layout') + row('Button size', rng('buttonSize', 0.8, 1.3, 0.05)) + row('HUD scale', rng('uiScale', 0.8, 1.4, 0.05)) + row('HUD editor', `<button class="btn sm primary" id="openHudEd">${icon('grid')}Open editor</button>`, 'Move, resize and fade every button. Snap-to-grid and Reset to default inside.');
    if (t === 'audio') body = grp('Volume') + row('Master', rng('master', 0, 1, 0.05)) + row('Music', rng('music', 0, 1, 0.05)) + row('Sound effects', rng('sfx', 0, 1, 0.05)) + grp('Subtitles') + row('Subtitles', chk('subtitles')) + row('Subtitle size', rng('subScale', 0.8, 1.6, 0.05));
    if (t === 'game') body = this.gameTab ? this.gameTab.html() : '<p class="muted">Start a game to use these.</p>';
    const tabs = SET_TABS.filter(([k]) => k !== 'game' || (this.gameTab && this.game && this.game.state === 'play')).map(([k, ic, l]) => `<button class="tab ${k === t ? 'active' : ''}" data-tab="${k}">${icon(ic)}<span>${l}</span></button>`).join('');
    this.openModal(`${this.head('Settings', 'gear')}<div class="settings"><nav class="tabs vtabs">${tabs}</nav><div class="sbody">${body}</div></div>
      <footer class="pf"><button class="btn sm ghost" id="defaults">${icon('reset')}Restore defaults</button><button class="btn sm primary" id="sBack">${icon('check')}Done</button></footer>`, back, 'wide');
    const P = $('#panel');
    P.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { Audio.sfx('ui'); this.openSettings(back, b.dataset.tab); });
    const apply = k => { Store.saveSettings(); this.applySettingsCss(); Audio.applyVolumes(); this.game.onSettings && this.game.onSettings(k); };
    P.querySelectorAll('[data-k]').forEach(el => { const k = el.dataset.k; const upd = () => { S[k] = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' ? el.value : +el.value;
      if (el.type === 'range') { const w = el.parentElement; w.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100).toFixed(1) + '%'); w.querySelector('output').textContent = fmt(k, +el.value); } apply(k); }; el.oninput = upd; el.onchange = upd; });
    P.querySelectorAll('[data-seg]').forEach(b => b.onclick = () => { const k = b.dataset.seg; S[k] = b.dataset.v; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); Audio.sfx('ui'); apply(k); });
    P.querySelectorAll('[data-bind]').forEach(b => b.onclick = () => { const [kind, a] = b.dataset.bind.split(':'); b.textContent = kind === 'key' ? 'Press a key…' : 'Press a button…'; b.classList.add('listening'); Input.startRebind(kind, a, () => this.openSettings(back, 'controls')); });
    const rb = $('#resetBinds'); if (rb) rb.onclick = () => { Input.resetBinds(); this.openSettings(back, 'controls'); };
    const he = $('#openHudEd'); if (he) he.onclick = () => this.openHudEditor();
    $('#defaults').onclick = () => { Object.assign(S, DEFAULT_SETTINGS); Store.saveSettings(); this.applySettingsCss(); Audio.applyVolumes(); this.openSettings(back, t); };
    if (t === 'game' && this.gameTab) this.gameTab.bind(P, back);
    $('#sBack').onclick = () => back();
  },
  // ---------- codes ----------
  openCodes(onSubmit, back, pauseOnly = false) {   // pauseOnly only picks the label (2026-12-09: the old 'Only MESS works here.' was stale: MESS is retired, every code works in both places)
    const rows = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM', '123456789'];
    const kb = rows.map((r, i) => `<div class="krow">${r.split('').map(k => `<button data-key="${k}">${k}</button>`).join('')}${i === 2 ? `<button data-key="DEL" class="wide" aria-label="Delete">${icon('back')}</button>` : ''}${i === 3 ? `<button data-key=" " class="wide">SPACE</button>` : ''}</div>`).join('');
    this.openModal(`${this.head('Codes', 'sparkle', pauseOnly ? 'Every code works here too. Case and spaces don\'t matter.' : 'Every code works here and in the pause menu. Case and spaces don\'t matter.')}
      <div class="codebox"><input type="text" id="codeIn" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="64" placeholder="ENTER A CODE"><i class="caret"></i></div>
      <div class="kbd">${kb}</div><div id="codeMsg" class="codemsg"></div>
      <footer class="pf"><button class="btn sm ghost" id="cBack">${icon('back')}Back</button><button class="btn sm primary" id="cGo">${icon('check')}Enter code</button></footer>`, back, 'narrow');
    const inp = $('#codeIn'); if (Input.device === 'kbm') setTimeout(() => inp.focus(), 50);
    $('#panel').querySelectorAll('[data-key]').forEach(b => b.onclick = () => { const k = b.dataset.key; inp.value = k === 'DEL' ? inp.value.slice(0, -1) : (inp.value + k).slice(0, 64); Audio.sfx('ui'); });
    const go = async () => { const raw = inp.value; if (MASTER_HASH && raw.replace(/\s+/g, '').length >= 8 && await masterHashOf(raw) === MASTER_HASH) { const el = $('#codeMsg'); el.innerHTML = this.game.masterUnlock(); el.className = 'codemsg ok'; inp.value = ''; return; }
      const msg = onSubmit(raw); const el = $('#codeMsg'); el.innerHTML = msg; el.className = 'codemsg ' + (/^✔/.test(msg) ? 'ok' : msg ? 'no' : ''); inp.value = ''; };
    $('#cGo').onclick = go; inp.onkeydown = e => { if (e.key === 'Enter') go(); e.stopPropagation(); }; $('#cBack').onclick = () => back();
  },
  // ---------- merchant ----------
  openMerchant(tab = 'trade') {
    const g = this.game, s = g.s; let body = '';
    const price = n => n != null ? `<span class="price"><i class="coin"></i>${n}</span>` : '';
    const it = (ic, name, desc, btn, dis, cost) => `<div class="item">${ic ? `<div class="ic">${icon(ic)}</div>` : '<div class="ic ghost"></div>'}<div class="nm"><b>${name}</b><small>${desc}</small></div>${price(cost)}${btn ? `<button class="btn sm ${dis ? '' : 'primary'}" ${dis ? 'disabled' : ''} data-buy="${btn}">${btn.split(':')[2] || 'Buy'}</button>` : ''}</div>`;
    if (tab === 'trade') { const batches = Math.floor(s.brokenBank / 10);
      body = it('broken', `Broken hearts · ${s.brokenBank}`, '10 broken hearts = 1 SYN. They still count toward your journal total.', 'trade:one:Trade 10', batches < 1) + it('trade', 'Trade every full batch', `${batches} batch${batches === 1 ? '' : 'es'} → ${batches} SYN`, 'trade:all:Trade all', batches < 1); }
    if (tab === 'items') body = it('potion', 'Heart Potion', 'Mends 2 hearts', 'item:potion:Buy', s.syn < 2, 2) + it('healnote', 'Healing Note card', 'Mends 1 heart, no potion needed', 'card:healnote:Buy', s.syn < 6 || s.cards.includes('healnote'), 6) + it('speed', 'Speed Tempo card', '+50% speed for 6 s', 'card:speed:Buy', s.syn < 8 || s.cards.includes('speed'), 8) + it('bass', 'Bass Drop card', 'Huge purple ring', 'card:bassdrop:Buy', s.syn < 12 || s.cards.includes('bassdrop'), 12)
      // owner 2026-12-09 #8: forge cards + mana potions at the Merchant (PROPOSED prices; premium-store rows: docs/FORGE_STORE_TODO.md)
      + it('potion', `Mana Potion · have ${s.mpotions || 0}`, '+50 mana (Lightning, Sonic Blast and every mana card)', 'item:mpotion:Buy', s.syn < 3, 3)
      + it('fcard', `Forge Card · Lucky Note · have ${(s.inv && s.inv.forge_minor) || 0}`, '+10% success at the Forge', 'fcard:forge_minor:Buy', s.syn < 15, 15)
      + it('fcard', `Forge Card · Harmony · have ${(s.inv && s.inv.forge_major) || 0}`, '+20% success at the Forge', 'fcard:forge_major:Buy', s.syn < 40, 40)
      + it('fcard', `Forge Card · Perfect Pitch · have ${(s.inv && s.inv.forge_perfect) || 0}`, '+40% success at the Forge', 'fcard:forge_perfect:Buy', s.syn < 100, 100);
    if (tab === 'weapons') body = Object.entries(WEAPONS).map(([k, w]) => { const lv = s.weapons[k]; if (lv) { const cost = lv * 3; return it(WEAPON_ICON[k], `${w.name} · Lv ${lv}`, `Damage ${Math.round(w.dmg * Math.pow(1.16, lv - 1))} · max Lv 10${s.weapon === k ? ' · equipped' : ''}`, `upg:${k}:Upgrade`, s.syn < cost || lv >= 10, lv < 10 ? cost : null) + (s.weapon !== k ? it('', '', '', `equip:${k}:Equip`) : ''); }
      return it(WEAPON_ICON[k], w.name, w.kind === 'ranged' ? 'Ranged star shots' : 'Melee', `wbuy:${k}:Buy`, s.syn < w.price, w.price); }).join('');
    if (tab === 'armor') { const lv = s.hoodie; body = it('hoodie', `Neon Hoodie · Lv ${lv}`, `+${(lv * 5.5).toFixed(1)}% block · +1 max heart at Lv 4, 7, 10`, 'hood:x:Upgrade', s.syn < lv * 4 || lv >= 10, lv < 10 ? lv * 4 : null); }
    // 2026-12-09 (#7): repairs for SYN or broken hearts (durability.js, README 6.9)
    if (tab === 'repair') { const all = g.repairAllCost ? g.repairAllCost() : 0; body = (all ? it('anvil', 'Repair everything', `Every worn item to 100%, store gear included · ${all} SYN`, 'repairall:x:Repair all', s.syn < all, all) : ''); body += g.repairRows().map(r => it(r.ic, `${r.name} · ${Math.ceil(r.d)}%${r.d <= 0 ? ' · BROKEN' : ''}`, r.cost ? `Repair to 100%: ${r.cost.syn} SYN or ${r.cost.hearts} broken hearts${r.d <= 0 ? ' · gives no stats until repaired' : ''}` : 'Like new', r.cost ? `repair:${r.key}:Repair` : '', !r.cost || s.syn < r.cost.syn, r.cost ? r.cost.syn : null) + (r.cost && r.cost.hearts != null ? it('', `… or pay ${r.cost.hearts} broken hearts`, `You have ${s.brokenBank}`, `repairh:${r.key}:Use hearts`, s.brokenBank < r.cost.hearts) : '')).join(''); }
    if (tab === 'store') body = `<div class="note-card">${icon('bag')}<p>The premium STORE (SYN packs, mounts, outfits) opens in a later build. It shares one wallet with <b>lilsynn.com/game/shop</b>. Everything in the story can be earned in play.</p></div>`;
    const T = [['trade', 'trade', 'Trade'], ['items', 'potion', 'Items'], ['weapons', 'sword', 'Weapons'], ['armor', 'hoodie', 'Armor'], ['repair', 'anvil', 'Repair'], ['store', 'bag', 'Store']];
    const tabs = T.map(([k, ic, l]) => `<button class="tab ${k === tab ? 'active' : ''}" data-tab="${k}">${icon(ic)}<span>${l}</span></button>`).join('');
    this.openModal(`${this.head('Autumn · Merchant', 'bag', 'AUTUMN: “Broken hearts are heavy. I turn them into SYN, and SYN into potions, stones and cards.”')}
      <div class="wallet"><span class="chip"><i class="coin"></i><b>${s.syn}</b> SYN</span><span class="chip">${icon('broken')}<b>${s.brokenBank}</b> broken hearts</span></div>
      <nav class="tabs">${tabs}</nav><div class="list">${body}</div><footer class="pf"><span></span><button class="btn sm primary" id="mBack">${icon('back')}Leave</button></footer>`, () => { this.closeModal(); g.resume(); });
    const P = $('#panel'); P.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { Audio.sfx('ui'); this.openMerchant(b.dataset.tab); });
    P.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { g.merchantAction(b.dataset.buy); this.openMerchant(tab); });
    $('#mBack').onclick = () => { this.closeModal(); g.resume(); };
  },
  // ---------- journal ----------
  openJournal() {
    const g = this.game, s = g.s;
    // "Clear completed" (owner 2026-12-10, README owner log 102): hides finished quests in this log (s.qCleared, saved) and the
    // finished lines of the on-screen tracker (s.qHideDone). Quest progress is never touched; "Show cleared" brings them back.
    const qDone = q => !!q.done || /^Done/.test(q.d || ''); const cl = s.qCleared || {};
    const all = g.questLines(); const quests = all; const shown = all.filter(q => !(qDone(q) && cl[q.t])); const nDone = shown.filter(qDone).length; const nCleared = all.length - shown.length;
const xpN = g.xpNeeded(); const hs = g.heartStatus(); const tot = hs.need;   // 2026-12-09: placed hearts found / all placed hearts (hearts.js)
    const bar = f => `<div class="pbar"><i style="transform:scaleX(${Math.max(0, Math.min(1, f)).toFixed(3)})"></i></div>`;
    this.openModal(`${this.head('Journal', 'book', 'Patience remembers what anger forgets.')}
      <div class="jstats">
        <div class="stat">${icon('star')}<div><b>Level ${s.level}</b><small>${s.xp} / ${xpN} XP</small>${bar(s.xp / xpN)}</div></div>
        <div class="stat">${icon('broken')}<div><b>${hs.have} / ${tot}</b><small>Broken hearts · you need them all for the end${hs.missing.length && hs.missing.length <= 6 ? ' · missing: ' + esc(hs.missing.map(m => m.label + ' ' + m.left).join(', ')) : hs.missing.length ? ` · missing in ${hs.missing.length} places (the Pink Whale map marks them 💔)` : ''}</small>${bar(hs.have / tot)}</div></div>
      </div>
      <div class="qhead"><h3>Quests</h3>${nDone ? `<button class="btn sm ghost" id="jClear">${icon('check')}Clear completed (${nDone})</button>` : ''}${nCleared ? `<button class="btn sm ghost" id="jShow">${icon('eye')}Show cleared (${nCleared})</button>` : ''}</div><div class="list">${shown.map(q => `<div class="item quest ${qDone(q) ? 'done' : ''}"><div class="ic">${icon(qDone(q) ? 'check' : 'flag')}</div><div class="nm"><b>${esc(q.t)}</b><small>${esc(q.d || '')}</small></div></div>`).join('') || `<p class="muted">${nCleared ? 'Every quest left here is cleared. Nice.' : 'No quests yet.'}</p>`}</div>
      <h3>Backpack</h3><div class="list"><div class="item"><div class="ic">${icon('potion')}</div><div class="nm"><b>Heart Potions × ${s.potions}</b><small>Mend 2 hearts each</small></div></div>
      ${(() => { const ss = g.storeSummary ? g.storeSummary() : { n: 0 }; return ss.n ? `<div class="item"><div class="ic">${icon('bag')}</div><div class="nm"><b>Store gear · ${ss.n} equipped</b><small>${esc(ss.text)}</small></div></div>` : ''; })()}
      ${s.revives || s.keys ? `<div class="item"><div class="ic">${icon('sparkle')}</div><div class="nm"><b>${s.revives ? `Revive Tokens × ${s.revives}` : ''}${s.revives && s.keys ? ' · ' : ''}${s.keys ? `Skeleton Keys × ${s.keys}` : ''}</b><small>A token gets you up where you fell; a key opens a level portal once its goal is done</small></div></div>` : ''}
      ${s.flags.cello ? `<div class="item"><div class="ic">${icon('cello')}</div><div class="nm"><b>The Pink Cello</b><small>Secondary weapon · area at 30% of attack · 10-minute cooldown</small></div></div>` : ''}
      ${s.flags.bowKept ? `<div class="item"><div class="ic">${icon('bow')}</div><div class="nm"><b>The yellow bow</b><small>She lost it chasing the duck. Keep it safe.</small></div></div>` : ''}</div>
      ${(() => { const mem = (s.memories || []).filter(m => /^home_/.test(m) && HOME_MEMORIES[m.slice(5)]); return `<h3>Memories \u00b7 ${mem.length} / ${Object.keys(HOME_MEMORIES).length} at home</h3><div class="list">${mem.length ? mem.map(m => { const M = HOME_MEMORIES[m.slice(5)]; return `<div class="item"><div class="ic">${icon('heart')}</div><div class="nm"><b>${esc(M[0])}</b><small>${esc(M[1])}${M[2] ? ' \u201c' + esc(M[2]) + '\u201d' : ''}</small></div></div>`; }).join('') : '<div class="item"><div class="nm"><small>The golden frames behind the house\u2019s secret doors hold them.</small></div></div>'}</div>`; })()}
      ${(() => { const K = kittenLog(s); const h = K.filter(k => k.home); const next = K.find(k => !k.home); return `<h3>Lost kittens \u00b7 ${h.length} / ${K.length} home</h3><div class="list">${h.slice(-6).map(k => `<div class="item"><div class="nm"><b>\ud83d\udc31 ${esc(k.name)}</b><small>${esc(k.personality)} \u00b7 found on Level ${k.n}</small></div></div>`).join('')}${next ? `<div class="item"><div class="nm"><b>\u25cb Next: Level ${next.n}</b><small>a lost kitten waits there${h.length === K.length ? '' : ' \u00b7 bring them all home for a reward'}</small></div></div>` : ''}</div>`; })()}
      ${(() => { const ACHIEVEMENTS = window.__rthACH || []; /* README 185, set by extras1218.js (no static import: it imports ui.js) */ const A = s.ach || {}; const n = ACHIEVEMENTS.filter(a => A[a[0]]).length; return `<h3>Achievements \u00b7 ${n} / ${ACHIEVEMENTS.length}</h3><div class="list">${ACHIEVEMENTS.map(a => `<div class="item"><div class="nm"><b>${A[a[0]] ? '\ud83c\udfc6 ' : '\u25cb '}${esc(a[1])}</b><small>${esc(a[2])}</small></div></div>`).join('')}</div>`; })()}
      ${(() => { const R = journalRows(s); const n = k => R.filter(r => r.kind === k).length; return `<h3>Memories on the road \u00b7 ${n('realm')} / 18 \u00b7 musical ${n('music')} / 9 \u00b7 feathers ${n('feather')} / 9 \u00b7 letters ${n('letter')} / 5</h3><div class="list">${R.length ? R.map(r => `<div class="item"><div class="ic">${icon('heart')}</div><div class="nm"><b>${esc(r.title)}</b><small>${esc(r.text)}${r.quote ? ' \u201c' + esc(r.quote) + '\u201d' : ''}</small></div></div>`).join('') : '<div class="item"><div class="nm"><small>Golden frames wait on the 9th and 27th level of every realm.</small></div></div>'}</div>`; })()}
      <footer class="pf"><span></span><button class="btn sm primary" id="jBack">${icon('check')}Close</button></footer>`, () => { this.closeModal(); g.resume(); });
    $('#jBack').onclick = () => { this.closeModal(); g.resume(); };
    const jc = $('#jClear'); if (jc) jc.onclick = () => { this.clearCompletedQuests(); Audio.sfx('uiOk'); this.openJournal(); };
    const js = $('#jShow'); if (js) js.onclick = () => { s.qCleared = {}; s.qHideDone = 0; g.save && g.save(); Audio.sfx('ui'); this.openJournal(); };
  },
  clearCompletedQuests() { const g = this.game, s = g.s; s.qCleared = s.qCleared || {};
    for (const q of g.questLines()) if (q.done || /^Done/.test(q.d || '')) s.qCleared[q.t] = 1;
    s.qHideDone = 1; g.save && g.save(); this.toast('✔ Completed quests cleared'); },
  // ---------- cards & gear ----------
  openCards() {
    const g = this.game, s = g.s; let pick = null;
    const draw = () => {
      const slots = s.hotbar.map((c, i) => `<button class="hslot ${c ? '' : 'empty'} ${pick ? 'target' : ''}" data-slot="${i}"><span class="k">${i + 1}</span>${c ? (c === 'strike' ? wepIc(s.weapon) : cardIc(c)) : ''}</button>`).join('');
      const cards = s.cards.filter(c => CARDS[c]).map(c => `<button class="ctile ${pick === c ? 'active' : ''} ${s.hotbar.includes(c) ? 'onbar' : ''}" data-card="${c}"><span class="ci">${cardIc(c)}</span><b>${CARDS[c].name}${s.cardLv && s.cardLv[c] > 1 ? ` · Lv ${s.cardLv[c]}` : ''}</b><small>${CARDS[c].desc}</small></button>`).join('');
      const weps = Object.keys(s.weapons).map(k => `<button class="ctile wep ${s.weapon === k ? 'active' : ''}" data-wep="${k}"><span class="ci">${wepIc(k)}</span><b>${WEAPONS[k].name}</b><small>Lv ${s.weapons[k]} · ${WEAPONS[k].kind}</small></button>`).join('');
      this.openModal(`${this.head('Cards &amp; Gear', 'cards', pick ? `Now tap a slot for ${CARDS[pick].name}` : 'Pick a card, then a slot. A slot with no card chosen clears it.')}
        <h3>Attack bar</h3><div class="hslots">${slots}</div>
        <h3>Your cards</h3><div class="tiles">${cards}</div>
        <h3>Weapon</h3><div class="tiles">${weps}</div>
        <h3>Gear</h3><div class="list"><div class="item"><div class="ic">${icon('hoodie')}</div><div class="nm"><b>Neon Hoodie · Lv ${s.hoodie}</b><small>Look never changes: gear changes stats only.</small></div></div>${s.gear && s.gear.lv && s.gear.lv.aviators ? `<div class="item"><div class="ic">${icon('eye')}</div><div class="nm"><b>Pink Aviators · Lv ${s.gear.lv.aviators}</b><small>+${s.gear.lv.aviators * 3}% critical hits · +${(s.gear.lv.aviators * 0.3).toFixed(1)} mana/s</small></div></div>` : ''}<div class="item"><div class="ic">${icon('shield')}</div><div class="nm"><b>Block · Lv ${(s.block && s.block.lv) || 1}</b><small>Hold BLOCK (R · RB / R1 · the BLOCK button) to block every attack type. Forge it at the workbench.</small></div><button class="btn sm primary" id="cgForge">${icon('anvil')}Forge</button></div>${(s.gear && (s.gear.items || []).includes('blueElephant')) ? `<div class="item"><div class="ic">🐘</div><div class="nm"><b>Blue Elephant · shield</b><small>+1000 damage · half damage taken · attackers take 4000 · +40% speed · float · hold Jump in the air to fly</small></div><button class="btn sm ${s.gear.shield === 'blueElephant' ? '' : 'primary'}" id="cgEle">${s.gear.shield === 'blueElephant' ? 'Take off' : 'Equip'}</button></div>` : ''}</div>
        <footer class="pf"><span></span><button class="btn sm primary" id="cgBack">${icon('check')}Close</button></footer>`, () => { this.closeModal(); g.resume(); }, 'wide');
      const P = $('#panel');
      P.querySelectorAll('[data-card]').forEach(b => b.onclick = () => { pick = pick === b.dataset.card ? null : b.dataset.card; Audio.sfx('ui'); draw(); });
      P.querySelectorAll('[data-wep]').forEach(b => b.onclick = () => { g.equipWeapon(b.dataset.wep); draw(); });
      P.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { const i = +b.dataset.slot; if (s.hotbar[i] === 'strike' && pick !== 'strike') { this.toast("Strike can't be removed"); return; }
        if (pick) { const prev = s.hotbar.indexOf(pick); if (prev >= 0) s.hotbar[prev] = null; s.hotbar[i] = pick; g.onHotbarChanged(pick); } else s.hotbar[i] = null; pick = null; Audio.sfx('uiOk'); draw(); this.renderHotbar(); });
      $('#cgBack').onclick = () => { this.closeModal(); g.resume(); };
      const fg = $('#cgForge'); if (fg) fg.onclick = () => { this.closeModal(); g.paused = false; g.openForge && g.openForge('block'); };
      const ele = $('#cgEle'); if (ele) ele.onclick = () => { s.gear.shield = s.gear.shield === 'blueElephant' ? null : 'blueElephant'; Audio.sfx('uiOk'); g.save && g.save(); draw(); };
    };
    draw();
  },
};
