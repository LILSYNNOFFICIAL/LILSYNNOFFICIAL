// ROAD TO HER · THE THIN TOP CARD BAR: buff / debuff / stat-modifier cards (README 216, OWNER DIRECTIVE 2026-12-27 D16 D17 D18;
// Hark design, owner may change: names, numbers, prices in docs/DESIGN_DECISIONS_2026-12-27.md).
// A SEPARATE system from the attack / AOE bar (hotbar212 + the PC hotbar): 5 slots across the top of the play view.
//  - PERMANENT cards work while they sit in a slot (Fire Ward = fire / hazard protection, Iron Skin, ...). Never used up.
//  - TEMPORARY cards are used from their slot (tap it, or keys 9 0 - = ` on a keyboard): the card is spent, the effect runs on a
//    countdown shown on the bar, then ends by itself and the stats go back (js/charmods.js Mods: keyed, refresh-not-stack, own expiry).
//  - some cards carry a DEBUFF side (Berserk Riff, Glass Heart): a negative modifier shown in red.
// Data: s.bbar = { slots: [5 card ids | null] }; the cards are items in s.inv ('bc_<id>'); timed effects in s.mods (saved).
// Cards come from Autumn (the Merchant), quest rewards and exploration finds. Slotting is done in the Gear screen or on the bar itself.
import { Mods, fmtStats } from './charmods.js';
import { addStatSource, invalidateStats } from './charhooks.js';
import { ITEM_CARDS } from './cards.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';

export const BUFF_CARDS = {
  fireward:  { name: 'Fire Ward', icon: '🔥', perm: true, stats: { fire: 50 }, price: 120, desc: 'PERMANENT while slotted: 50% less fire / hazard damage' },
  ironskin:  { name: 'Iron Skin', icon: '🪨', perm: true, stats: { def: 8 }, price: 90, desc: 'PERMANENT while slotted: +8 Defense' },
  spellguard:{ name: 'Spell Guard', icon: '🔮', perm: true, stats: { mdef: 8 }, price: 90, desc: 'PERMANENT while slotted: +8 Magic defense' },
  keeneye:   { name: 'Keen Eye', icon: '🎯', perm: true, stats: { crit: 3 }, price: 110, desc: 'PERMANENT while slotted: +3% critical' },
  glass:     { name: 'Glass Heart', icon: '💔', perm: true, stats: { atk: 12, def: -10 }, price: 140, desc: 'PERMANENT while slotted: +12 Attack, -10 Defense (debuff side)' },
  moonshell: { name: 'Moon Shell', icon: '🌙', dur: 25, stats: { mdef: 100 }, price: 25, desc: 'TEMPORARY: +100 Magic defense for 25 s' },
  fury:      { name: 'Fury Chord', icon: '⚡', dur: 20, stats: { atk: 25 }, price: 25, desc: 'TEMPORARY: +25 Attack for 20 s' },
  bulwark:   { name: 'Bulwark', icon: '🛡️', dur: 20, stats: { def: 60 }, price: 25, desc: 'TEMPORARY: +60 Defense for 20 s' },
  allegro:   { name: 'Allegro', icon: '💨', dur: 15, stats: { spd: 30 }, price: 20, desc: 'TEMPORARY: +30% speed for 15 s' },
  berserk:   { name: 'Berserk Riff', icon: '😤', dur: 15, stats: { atk: 40, def: -30 }, price: 30, desc: 'TEMPORARY: +40 Attack and -30 Defense (debuff side) for 15 s' },
  lullaby:   { name: 'Lullaby', icon: '🎵', dur: 30, stats: { regen: 6 }, price: 30, desc: 'TEMPORARY: mends 6 hearts a minute for 30 s' },
};
export const SLOTS = 5, KEYS = ['Digit9', 'Digit0', 'Minus', 'Equal', 'Backquote'], KEY_LABEL = ['9', '0', '-', '=', '`'];
export const bcid = id => 'bc_' + id;
for (const [id, C] of Object.entries(BUFF_CARDS)) ITEM_CARDS[bcid(id)] = { name: `Buff card · ${C.name}`, desc: C.desc, kind: 'bcard', ic: 'cards', sell: Math.max(3, Math.round(C.price * 0.25)) };

export function bstate(s) { const b = s.bbar = s.bbar || {}; const a = Array.isArray(b.slots) ? b.slots.slice(0, SLOTS) : []; while (a.length < SLOTS) a.push(null); b.slots = a; return b; }
const have = (s, id) => (s.inv && s.inv[bcid(id)]) || 0;
// permanent cards count while slotted AND owned (a permanent card is kept, not spent)
export function passiveStats(s) { const o = {}; for (const id of bstate(s).slots) { const C = id && BUFF_CARDS[id]; if (!C || !C.perm || !have(s, id)) continue; for (const k in C.stats) o[k] = (o[k] || 0) + C.stats[k]; } return o; }
export function setSlot(s, i, id) { const b = bstate(s); if (i < 0 || i >= SLOTS) return false; if (id && !BUFF_CARDS[id]) return false; if (id && !have(s, id)) return false;
  if (id) b.slots = b.slots.map(x => x === id ? null : x); b.slots[i] = id || null; invalidateStats(); return true; }
// use the card in slot i. Returns the effect record or a reason string.
export function activate(g, i) { const s = g.s; const id = bstate(s).slots[i]; const C = id && BUFF_CARDS[id]; if (!C) return 'empty';
  if (C.perm) { UI.toast(`${C.icon} ${C.name} is always on while it sits on the bar`); return 'perm'; }
  if (!have(s, id)) { UI.toast(`No ${C.name} cards left: Autumn sells them`); Audio.sfx('warn'); return 'none'; }
  s.inv[bcid(id)]--; if (s.inv[bcid(id)] <= 0) delete s.inv[bcid(id)];
  const rec = Mods.add(s, { k: 'card:' + id, name: C.name, icon: C.icon, stats: C.stats, dur: C.dur }); invalidateStats();
  Audio.sfx('uiOk'); UI.toast(`${C.icon} ${C.name}: ${fmtStats(C.stats)} for ${C.dur} s`, 2200); g.emit && g.emit('buffCard', id); g.save && g.save(); render(true); return rec; }

let G = null, el = null, last = '';
const mmss = t => t >= 60 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : `${Math.ceil(t)}s`;
function build() { if (el || typeof document === 'undefined') return; const hud = document.getElementById('hud'); if (!hud) return;
  el = document.createElement('div'); el.id = 'buffBar'; el.className = 'buffbar'; el.setAttribute('aria-label', 'Buff card bar');
  el.innerHTML = `<div class="bb-slots">${Array.from({ length: SLOTS }, (_, i) => `<button class="bb-slot" data-bb="${i}" aria-label="Buff card slot ${i + 1}"><span class="bb-ic"></span><b class="bb-n"></b><i class="bb-k">${KEY_LABEL[i]}</i></button>`).join('')}</div><div class="bb-fx" aria-live="polite"></div>`;
  hud.appendChild(el);
  const tap = e => { const b = e.target.closest('[data-bb]'); if (!b) return; e.preventDefault(); e.stopPropagation(); const i = +b.dataset.bb; const s = G && G.s; if (!s) return;
    if (!bstate(s).slots[i]) { openGearAt(); return; } if (G.state !== 'play' || G.paused || G.cut) return; activate(G, i); };
  el.addEventListener('click', tap); el.addEventListener('touchend', tap, { passive: false }); el.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); el.addEventListener('mousedown', e => e.stopPropagation()); }
function openGearAt() { const g = G; if (!g) return; if (g.openGear) g.openGear('buffs'); }
export function render(force) { if (!el || !G || !G.s) return; const s = G.s; const b = bstate(s); const fx = Mods.all(s);
  const sig = b.slots.join(',') + '|' + b.slots.map(id => id ? have(s, id) : 0).join(',') + '|' + fx.map(e => e.k + ':' + (e.left == null ? 'p' : Math.ceil(e.left))).join(',');
  if (!force && sig === last) return; last = sig;
  el.querySelectorAll('.bb-slot').forEach((bt, i) => { const id = b.slots[i]; const C = id && BUFF_CARDS[id]; bt.classList.toggle('empty', !C); bt.classList.toggle('perm', !!(C && C.perm)); const on = C && (C.perm ? have(s, id) > 0 : Mods.has(s, 'card:' + id)); bt.classList.toggle('on', !!on);
    bt.querySelector('.bb-ic').textContent = C ? C.icon : '+'; bt.querySelector('.bb-n').textContent = C && !C.perm ? (have(s, id) || '0') : ''; bt.title = C ? `${C.name}: ${C.desc}` : 'Empty: put a buff card here (Gear)'; });
  el.querySelector('.bb-fx').innerHTML = fx.map(e => `<span class="bb-e ${e.kind}" title="${e.name}: ${fmtStats(e.stats)}">${e.icon}<b>${e.left == null ? '∞' : mmss(e.left)}</b></span>`).join(''); }
export function installBuffBar(game) { if (G) return; G = game; build(); addStatSource(g => passiveStats(g.s));
  if (typeof window !== 'undefined') window.addEventListener('keydown', e => { const g = G; if (!g || g.state !== 'play' || g.paused || g.cut || e.repeat) return; const t = e.target; if (t && /INPUT|TEXTAREA/.test(t.tagName)) return; const i = KEYS.indexOf(e.code); if (i < 0) return; activate(g, i); });
  const tick = () => { try { if (el) { const show = G.state === 'play' && !!G.s; el.classList.toggle('hidden', !show); if (show) render(false); } } catch (e) {} setTimeout(tick, 250); }; tick();
  window.__rthBuffBar = { activate: i => activate(G, i), setSlot: (i, id) => { const r = setSlot(G.s, i, id); render(true); return r; }, bstate: () => bstate(G.s), BUFF_CARDS, passiveStats: () => passiveStats(G.s) }; }
