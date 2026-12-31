// ROAD TO HER · GEAR SCREEN + TOP NAVIGATION (README 219, OWNER DIRECTIVE 2026-12-27 D1 D2 D13 D15; Hark design, owner may change).
// D2: a GEAR icon on the bottom bar (phone: on the bar beside the backpack; PC: at the end of the attack bar; key I) opens ONE screen:
//   - Equipment: what you wear (weapon in hand + switch, Neon Hoodie, Pink Aviators, Block), the stones in their sockets, the forge
//     bonuses, your total bonus stats, class / rank / specialization (choose here when it is due). Forging + socketing happen at Logan.
//   - Ability cards: every card you own (NEW badge for unseen ones), the class + level table (what you learn and when), and the loadout:
//     pick a card, then a slot, on the PC attack bar (keys 1-8) and on the phone bar pages (ATTACKS / AOE / ITEMS). Replacing a card puts
//     the old one back in the list: nothing is ever removed (D13). The primary action bar (D15) = these slots.
//   - Buff bar: the 5 slots of the thin top bar (js/buffbar.js) and the buff cards you own.
// D1: World Map, Store and Journal are top icons (phone: beside the pause button; PC: the top-right rail keeps them); View mode and
//   Cards & Gear moved into Settings (new tab "Game & view"); the anvil Forge icon is gone (forging is Logan's, js/logan.js).
//   This replaces the queued 2026-12-27 2:14 AM proposal "▲ becomes a Menu button", which is NOT built.
import { UI, CARDS, WEAPONS } from './ui.js';
import { icon, CARD_ICON, WEAPON_ICON } from './icons.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { GEAR, cardLv, cardAff, CARD_AFFIX } from './cards.js';
import { CLASSES, CLASS_LEVEL, openClassChoice } from './progression.js';
import { STONES, wornKeys, socketCount, sockets } from './stones.js';
import { fmtStats } from './charmods.js';
import { abilityTable, rankName, SPEC_LEVEL, openSpecChoice, classTable } from './abilities.js';
import { BUFF_CARDS, bcid, bstate, setSlot as setBuffSlot, SLOTS as BSLOTS } from './buffbar.js';

const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cIc = c => c === 'strike' ? icon('sword') : icon(CARD_ICON[c] || 'sparkle');
const KEYNAME = k => k === 'hoodie' ? GEAR.hoodie.name : k === 'aviators' ? GEAR.aviators.name : (WEAPONS[k.slice(2)] || {}).name || k;
let V = { tab: 'equip', pick: null, bpick: null };

// loadout logic (pure, exported for tests): put card c on PC slot i; the card it replaces is not removed from s.cards
export function assignPc(s, i, c) { if (i < 0 || i >= s.hotbar.length) return false; if (s.hotbar[i] === 'strike' && c !== 'strike') return false; if (c && !s.cards.includes(c) && c !== 'strike') return false;
  const prev = c ? s.hotbar.indexOf(c) : -1; if (prev >= 0) s.hotbar[prev] = null; s.hotbar[i] = c || null; return true; }

export function openGear(g, tab) { if (!g || !g.s) return; if (tab) V.tab = tab; V.pick = null; V.bpick = null; if (g.state === 'play') g.paused = true; draw(g); g.emit && g.emit('cards'); }
function close(g) { UI.closeModal(); if (g.resume) g.resume(); else g.paused = false; }
function draw(g) { const s = g.s; const T = [['equip', 'hoodie', 'Equipment'], ['cards', 'cards', 'Ability cards'], ['buffs', 'sparkle', 'Buff bar'], ['bag', 'bag', 'Backpack']];
  let body = ''; const st = window.__rthChar ? window.__rthChar.charStats() : null; const HB = window.__rthHB;
  if (V.tab === 'equip') {
    const weps = Object.keys(s.weapons || {}).filter(k => WEAPONS[k]).map(k => `<button class="ctile wep ${s.weapon === k ? 'active' : ''}" data-wep="${k}"><span class="ci">${icon(WEAPON_ICON[k] || 'sword')}</span><b>${esc(WEAPONS[k].name)}</b><small>Lv ${s.weapons[k]}${s.weapon === k ? ' · in hand' : ''}</small></button>`).join('');
    const worn = wornKeys(s).map(k => { const n = socketCount(s, k); const a = sockets(s, k); const lv = k === 'hoodie' ? s.hoodie : k === 'aviators' ? s.gear.lv.aviators : s.weapons[k.slice(2)]; const b = s.eqx && s.eqx[k];
      return `<div class="item"><div class="ic">${icon(k === 'hoodie' ? 'hoodie' : k === 'aviators' ? 'eye' : (WEAPON_ICON[k.slice(2)] || 'sword'))}</div><div class="nm"><b>${esc(KEYNAME(k))} · Lv ${lv}</b><small>${k === 'hoodie' ? GEAR.hoodie.desc(lv) : k === 'aviators' ? GEAR.aviators.desc(lv) : 'Weapon in hand'}${b && fmtStats(b) ? ' · forged: ' + fmtStats(b) : ''}</small><div class="sockets">${a.slice(0, n).map(id => id ? `<span class="sock full"><i class="gem" style="background:${STONES[id].col}"></i><small>${esc(STONES[id].name)}</small></span>` : '<span class="sock"><small>empty socket</small></span>').join('')}</div></div></div>`; }).join('');
    const bl = (s.block && s.block.lv) || 1; const C = s.cls && CLASSES[s.cls];
    body = `<h3>Weapon in hand</h3><div class="tiles">${weps}</div>
      <h3>What you wear</h3><div class="list">${worn}<div class="item"><div class="ic">${icon('shield')}</div><div class="nm"><b>Block · Lv ${bl}</b><small>Hold BLOCK. Forged at Logan.${s.eqx && s.eqx.block ? ' Forged: ' + fmtStats(s.eqx.block) : ''}</small></div></div></div>
      <div class="note-card"><p><b>Bonus stats now:</b> ${esc(st && fmtStats(st) || 'none yet: forge gear and socket stones at Logan, slot buff cards on the top bar')}</p></div>
      <h3>Class</h3><div class="list"><div class="item"><div class="ic">${icon('star')}</div><div class="nm"><b>${esc(rankName(s))}</b><small>${C ? esc(C.role + ' · ' + C.perk) : `Choose a class at Lv ${CLASS_LEVEL}`}${s.cls && !s.spec ? ` · specialize at Lv ${SPEC_LEVEL}` : ''}</small></div>${!s.cls && s.level >= CLASS_LEVEL ? '<button class="btn sm primary" id="gsCls">Choose class</button>' : ''}${s.cls && !s.spec && s.level >= SPEC_LEVEL ? '<button class="btn sm primary" id="gsSpec">Specialize</button>' : ''}</div></div>
      <div class="note-card"><p>${icon('anvil')} Forging, stones and card forging are done by <b>Logan the blacksmith</b>: he is on every map. <button class="btn sm ghost" id="gsLogan">Show me where</button></p></div>`;
  }
  if (V.tab === 'cards') {
    const newC = s.newCards || []; const own = s.cards.filter(c => CARDS[c] && c !== 'potion' && c !== 'manapotion');
    const tiles = own.map(c => `<button class="ctile ${V.pick === c ? 'active' : ''} ${s.hotbar.includes(c) ? 'onbar' : ''}" data-card="${c}"><span class="ci">${cIc(c)}</span><b>${esc(CARDS[c].name)}${cardLv(s, c) > 1 ? ' · Lv ' + cardLv(s, c) : ''}${newC.includes(c) ? ' <i class="newb">NEW</i>' : ''}</b><small>${esc(CARDS[c].desc || '')}${cardAff(s, c).length ? ' · ' + cardAff(s, c).map(a => CARD_AFFIX[a].name).join(', ') : ''}</small></button>`).join('');
    const pc = s.hotbar.map((c, i) => `<button class="hslot ${c ? '' : 'empty'} ${V.pick ? 'target' : ''}" data-slot="${i}" title="${c ? esc(CARDS[c] ? CARDS[c].name : c) : 'empty'}"><span class="k">${i + 1}</span>${c ? cIc(c) : ''}</button>`).join('');
    let phone = ''; if (HB && HB.hbState) { const h = HB.hbState(s); const P = V.pick && HB.pageOf ? HB.pageOf(V.pick) : null;
      phone = ['atk', 'aoe', 'item'].map(p => `<div class="hbrow"><small>${{ atk: 'ATTACKS', aoe: 'AOE', item: 'ITEMS' }[p]}</small><div class="hslots">${h.pages[p].map((c, i) => `<button class="hslot ${c ? '' : 'empty'} ${P === p ? 'target' : ''}" data-hp="${p}|${i}"><span class="k">${i + 1}</span>${c ? cIc(c) : ''}</button>`).join('')}</div></div>`).join(''); }
    const table = abilityTable(s).map(([lv, c]) => `<span class="abt ${s.cards.includes(c) ? 'have' : ''}" title="${esc(CARDS[c] ? CARDS[c].desc : '')}">Lv ${lv} ${esc(CARDS[c] ? CARDS[c].name : c)}</span>`).join('');
    const preview = !s.cls ? Object.keys(CLASSES).map(k => `<small>${CLASSES[k].name}: ${classTable(k).map(([lv, c]) => `Lv ${lv} ${CARDS[c] ? CARDS[c].name : c}`).join(' · ')}</small>`).join('<br>') : '';
    body = `<p class="muted">${V.pick ? `Now tap a slot for <b>${esc(CARDS[V.pick].name)}</b>. The card it replaces stays yours.` : 'Pick a card, then a slot. New abilities never replace yours by themselves: you choose what stays on the bar.'}</p>
      <h3>Attack bar · keys 1-8</h3><div class="hslots">${pc}</div>${phone ? `<h3>Phone bar</h3>${phone}` : ''}
      <h3>Your ability cards · ${own.length}</h3><div class="tiles">${tiles}</div>
      <h3>What you learn and when</h3><div class="abtable">${table}</div>${preview ? `<div class="note-card"><p>Class tables (choose a class at Lv ${CLASS_LEVEL}):<br>${preview}</p></div>` : ''}`;
  }
  if (V.tab === 'buffs') { const b = bstate(s); const own = Object.keys(BUFF_CARDS).filter(id => s.inv && s.inv[bcid(id)] > 0);
    body = `<p class="muted">The thin bar at the top is its own system. PERMANENT cards work while they sit there; TEMPORARY ones are used from it (tap, or keys 9 0 - = \`) and run on a timer.</p>
      <div class="hslots">${b.slots.map((id, i) => `<button class="hslot ${id ? '' : 'empty'} ${V.bpick ? 'target' : ''}" data-bs="${i}"><span class="k">${['9', '0', '-', '=', '`'][i]}</span>${id ? BUFF_CARDS[id].icon : ''}</button>`).join('')}</div>
      <div class="tiles">${own.map(id => `<button class="ctile ${V.bpick === id ? 'active' : ''}" data-bc="${id}"><span class="ci">${BUFF_CARDS[id].icon}</span><b>${esc(BUFF_CARDS[id].name)} × ${s.inv[bcid(id)]}</b><small>${esc(BUFF_CARDS[id].desc)}</small></button>`).join('') || '<p class="muted">No buff cards yet: Autumn sells them; quests sometimes give them.</p>'}</div>`; }
  const tabs = T.map(([k, ic, l]) => `<button class="tab ${k === V.tab ? 'active' : ''}" data-tab="${k}">${icon(ic)}<span>${l}</span></button>`).join('');
  UI.openModal(`${UI.head('Gear', 'hoodie', 'Equipment, ability cards and the buff bar')}<nav class="tabs">${tabs}</nav><div class="gearscreen">${body}</div><footer class="pf"><span></span><button class="btn sm primary" id="gsBack">${icon('check')}Close</button></footer>`, () => close(g), 'wide gearpanel');
  const P = document.getElementById('panel'); const on = (sel, fn) => P.querySelectorAll(sel).forEach(b => b.onclick = () => fn(b));
  on('[data-tab]', b => { Audio.sfx('ui'); if (b.dataset.tab === 'bag') { const BP = window.__rthBackpack; if (BP && BP.open) { BP.open(g, { tab: 'items', back: () => openGear(g) }); return; } } V.tab = b.dataset.tab; V.pick = null; V.bpick = null; if (V.tab === 'cards') { /* seen */ } draw(g); });
  on('[data-wep]', b => { g.equipWeapon(b.dataset.wep); try { window.__rthChar.invalidate(); } catch (e) {} draw(g); });
  on('[data-card]', b => { V.pick = V.pick === b.dataset.card ? null : b.dataset.card; s.newCards = (s.newCards || []).filter(c => c !== b.dataset.card); Audio.sfx('ui'); draw(g); });
  on('[data-slot]', b => { const i = +b.dataset.slot; if (!V.pick) { if (s.hotbar[i] === 'strike') { UI.toast("Strike stays on slot 1"); return; } s.hotbar[i] = null; } else if (!assignPc(s, i, V.pick)) { UI.toast("Strike can't be replaced"); return; } else g.onHotbarChanged && g.onHotbarChanged(V.pick);
    V.pick = null; Audio.sfx('uiOk'); try { UI.renderHotbar(); } catch (e) {} g.save && g.save(); draw(g); });
  on('[data-hp]', b => { const [p, i] = b.dataset.hp.split('|'); if (!HB) return; if (V.pick) { if (!HB.setSlot(s, p, +i, V.pick)) { UI.toast(`That card goes on the ${{ atk: 'ATTACKS', aoe: 'AOE', item: 'ITEMS' }[HB.pageOf(V.pick)]} page`); return; } } else HB.setSlot(s, p, +i, null);
    V.pick = null; Audio.sfx('uiOk'); try { HB.render(true); } catch (e) {} g.save && g.save(); draw(g); });
  on('[data-bc]', b => { V.bpick = V.bpick === b.dataset.bc ? null : b.dataset.bc; Audio.sfx('ui'); draw(g); });
  on('[data-bs]', b => { const i = +b.dataset.bs; setBuffSlot(s, i, V.bpick || null); V.bpick = null; Audio.sfx('uiOk'); try { window.__rthBuffBar && window.__rthBuffBar.setSlot(i, bstate(s).slots[i]); } catch (e) {} g.save && g.save(); draw(g); });
  const cl = document.getElementById('gsCls'); if (cl) cl.onclick = () => { UI.closeModal(); g.paused = false; openClassChoice(g); };
  const sp = document.getElementById('gsSpec'); if (sp) sp.onclick = () => { UI.closeModal(); g.paused = false; openSpecChoice(g); };
  const lg = document.getElementById('gsLogan'); if (lg) lg.onclick = () => { close(g); window.__rthLogan && window.__rthLogan.pointToLogan(); };
  document.getElementById('gsBack').onclick = () => close(g);
}

// ---------------- D1 navigation + D2 bottom Gear icon ----------------
let installed = false;
export function installGearScreen(game) { if (installed || !game) return; installed = true; const g = game;
  g.openCards = () => openGear(g); g.openGear = tab => openGear(g, tab); UI.openCards = () => openGear(g);
  // Settings: "Game & view" tab (View mode, Cards & Gear, Find Logan, Auto-run)
  UI.gameTab = { html: () => { const m = g.cam && g.cam.mode ? g.cam.mode : 'normal';
      return `<h3>View</h3><div class="row"><span class="rl">View mode<small>Also the V key. Normal, first person or overhead.</small></span><div class="seg">${['normal', 'fp', 'over'].map(v => `<button class="${m === v ? 'on' : ''}" data-view="${v}">${{ normal: 'Normal', fp: 'First person', over: 'Overhead' }[v]}</button>`).join('')}</div></div>
        <h3>Character</h3><div class="row"><span class="rl">Cards &amp; Gear<small>Equipment, ability-card loadout, buff bar (also the Gear icon on the bottom bar, key I)</small></span><button class="btn sm primary" id="sgGear">${icon('hoodie')}Open Gear</button></div>
        <div class="row"><span class="rl">Forge<small>Forging is done by Logan the blacksmith, on every map</small></span><button class="btn sm" id="sgLogan">${icon('anvil')}Show me Logan</button></div>
        <div class="row"><span class="rl">Auto-run<small>Also the U key</small></span><button class="btn sm" id="sgAuto">${icon('autorun')}Toggle</button></div>`; },
    bind: (P, back) => { P.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { const want = b.dataset.view; for (let i = 0; i < 3 && g.cam.mode !== want; i++) g.cam.cycleView(); document.getElementById('reticle').classList.toggle('hidden', g.cam.mode !== 'fp'); g.emit && g.emit('view', g.cam.mode); Audio.sfx('ui'); UI.openSettings(back, 'game'); });
      const a = P.querySelector('#sgGear'); if (a) a.onclick = () => { UI.closeModal(); openGear(g, 'equip'); };
      const l = P.querySelector('#sgLogan'); if (l) l.onclick = () => { UI.closeModal(); g.resume ? g.resume() : (g.paused = false); window.__rthLogan && window.__rthLogan.pointToLogan(); };
      const u = P.querySelector('#sgAuto'); if (u) u.onclick = () => { Input._virtPress && Input._virtPress('autorun'); UI.closeModal(); g.resume ? g.resume() : (g.paused = false); }; } };
  const build = () => {
    // PC: a Gear button at the end of the desktop attack bar
    const hb = document.getElementById('hotbar'); if (hb && !hb.querySelector('#hbGearPc')) { const b = document.createElement('button'); b.id = 'hbGearPc'; b.className = 'slot hbgearpc'; b.title = 'Gear (I): equipment, ability cards, buff bar, backpack'; b.setAttribute('aria-label', 'Gear'); b.innerHTML = `<span class="k">I</span>${icon('hoodie')}`; b.onclick = e => { e.stopPropagation(); if (g.state === 'play' && !g.cut) openGear(g); }; b.addEventListener('mousedown', e => e.stopPropagation()); hb.appendChild(b); }
    // phone: World Map, Store, Journal beside the pause button
    if (!document.getElementById('topNav')) { const n = document.createElement('div'); n.id = 'topNav'; n.className = 'topnav';
      n.innerHTML = [['map', 'map', 'World map'], ['store', 'bag', 'Store'], ['journal', 'book', 'Journal']].map(([a, ic, l]) => `<button class="tbtn" data-tn="${a}" title="${l}" aria-label="${l}">${icon(ic)}</button>`).join('');
      n.addEventListener('click', e => { const b = e.target.closest('[data-tn]'); if (!b) return; e.stopPropagation(); Audio.sfx('ui'); topAction(g, b.dataset.tn); });
      n.addEventListener('touchstart', e => e.stopPropagation(), { passive: true }); n.addEventListener('mousedown', e => e.stopPropagation()); document.body.appendChild(n); } };
  const rh = UI.renderHotbar.bind(UI); UI.renderHotbar = function (...a) { const r = rh(...a); try { build(); } catch (e) {} return r; };
  build(); const t = () => { try { build(); } catch (e) {} setTimeout(t, 1500); }; t();
  window.__rthGear = { openGear: tab => openGear(g, tab), assignPc, topAction: a => topAction(g, a) };
}
export function topAction(g, a) { if (g.state !== 'play' || g.cut) return; if (UI.modalOpen()) { try { UI.closeModal(); } catch (e) {} g.paused = false; }
  if (a === 'map') import('./levels-flow.js').then(m => m.openWorldMap()).catch(() => UI.toast('World map opens with the Pink Whale (after Level 15).'));
  if (a === 'journal') g.openJournal();
  if (a === 'store') { const S = window.RTHOnline; if (S && S.openStore) S.openStore('items'); else { Input.pressed.store = true; } } }
