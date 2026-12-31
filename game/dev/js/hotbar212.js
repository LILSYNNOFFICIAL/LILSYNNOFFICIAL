// ROAD TO HER · touch bottom bar + paged hotbar + actions row (README 212, owner Jarred 2026-12-26 10:52 PT; Hark design, owner may change).
// Owner ask (paraphrased): ATTACK becomes the big bottom-right button, AOE next to / above it, DASH and BLOCK by JUMP, all of them further
// right and closer together; a styled bottom bar; the white icon rail on the right leaves the play view (an "actions" up-arrow on the bar
// opens it as ONE tiny row); a backpack; clear as much of the view as possible while keeping every attack, mount, item and gear reachable.
// Game logic (Grand Fantasia style, decided by Hark):
//  - Bottom bar = [▲ actions][5 slots of the current page][🎒 backpack]. Pages: ATTACKS / AOE / ITEMS. Swipe the slots or tap the page tab.
//  - Tapping an ATTACKS slot casts it once at once AND makes it the ATTACK button's attack (selected slot glows pink). Same for AOE -> AOE
//    button. ITEMS slots use the item: Heart Potion, Mana Potion, mount on / off, and the support cards (heal, shield, speed, buffs).
//  - ATTACK tap casts the picked attack; while it cools down / lacks mana (or Strike is picked) it throws the weapon hit, so it never feels
//    dead. Hold ATTACK still opens the slowed-time menu (tactical.js). Long-press a slot = open the backpack to change it.
//  - Locked / unearned attacks never show; a newly earned attack / AOE / item drops into the first empty slot of its page (else it waits
//    in the backpack). Data: s.hb212 = { v, page, pages: { atk[5], aoe[5], item[5] }, sel: { atk, aoe }, seen[] }. s.hotbar (the 8-slot
//    PC bar, keys 1-8) is NOT changed: PC / keyboard layout is a standing rule.
// Touch only (body.hb212on). The backpack lives in js/backpack212.js (window.__rthBackpack).
import { UI, CARDS } from './ui.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { icon, CARD_ICON, WEAPON_ICON } from './icons.js';
import { Rewards } from './rewards.js';
import { MOUNTS } from './rewards-data.js';

export const PAGES = [['atk', 'ATTACKS'], ['aoe', 'AOE'], ['item', 'ITEMS']];
const N = 5;
const SUPPORT = ['heal', 'shield', 'buff', 'counter'];
export function pageOf(id) {
  if (!id) return null; if (id === 'mount' || String(id).startsWith('mount:')) return 'item';
  const D = CARDS[id]; if (!D) return null;
  if (id === 'potion' || id === 'manapotion' || D.item || SUPPORT.includes(D.atk) || id === 'healnote' || id === 'speed') return 'item';
  if (D.atk === 'area' || D.atk === 'calm' || ['shockwave', 'bassdrop', 'cello'].includes(id)) return 'aoe';
  return 'atk';
}
export const iconOf = (id, s) => id === 'strike' ? icon(WEAPON_ICON[s && s.weapon] || 'sword') : (id === 'mount' || String(id).startsWith('mount:')) ? icon('paw') : icon(CARD_ICON[id] || 'sparkle');
export function nameOf(id) { if (id === 'mount') { const m = Rewards.ownedMount(); return m && MOUNTS[m] ? MOUNTS[m].name : 'Mount'; } if (String(id).startsWith('mount:')) { const m = MOUNTS[id.slice(6)]; return m ? m.name : 'Mount'; } return CARDS[id] ? CARDS[id].name : id; }
export function owns(s, id) {
  if (!s || !id) return false; if (id === 'mount') return !!Rewards.ownedMount(s);
  if (String(id).startsWith('mount:')) { const k = id.slice(6); return !!MOUNTS[k] && (((s.unlocks && s.unlocks.mount) || []).includes(k) || Rewards.ownedMount(s) === k); }
  if (id === 'strike') return true; return !!CARDS[id] && (s.cards || []).includes(id);
}
const count = (s, id) => id === 'potion' ? (s.potions | 0) : id === 'manapotion' ? (s.mpotions | 0) : null;
// every id the player owns that can sit on the bar, in a stable order: strike, then s.hotbar order, then s.cards order, then the mount
export function ownedIds(s) { const out = []; const add = c => { if (c && !out.includes(c) && owns(s, c) && pageOf(c)) out.push(c); };
  add('strike'); (s.hotbar || []).forEach(add); (s.cards || []).forEach(add); if (Rewards.ownedMount(s)) add('mount'); return out; }

// migrate (or create) s.hb212 from the old 8-slot s.hotbar + s.cards, losing nothing: every owned card still lives in the backpack
export function hbState(s) {
  if (!s) return null; let h = s.hb212;
  if (!h || h.v !== 1 || !h.pages) {
    h = { v: 1, page: 0, pages: { atk: [], aoe: [], item: [] }, sel: { atk: 'strike', aoe: null }, seen: [] };
    for (const c of ownedIds(s)) { const p = pageOf(c); if (h.pages[p].length < N) h.pages[p].push(c); h.seen.push(c); }
    if (owns(s, 'potion') && !h.pages.item.includes('potion')) { h.pages.item.unshift('potion'); h.pages.item.length = Math.min(N, h.pages.item.length); }
    for (const p in h.pages) while (h.pages[p].length < N) h.pages[p].push(null);
    h.sel.aoe = h.pages.aoe.find(Boolean) || null; s.hb212 = h;
  }
  for (const p of ['atk', 'aoe', 'item']) { const a = h.pages[p] = Array.isArray(h.pages[p]) ? h.pages[p].slice(0, N) : []; while (a.length < N) a.push(null); }
  h.sel = h.sel || { atk: 'strike', aoe: null }; h.seen = Array.isArray(h.seen) ? h.seen : []; h.page = Math.max(0, Math.min(2, h.page | 0));
  return h;
}
// newly earned ids drop into the first empty slot of their page (README 212); returns true when something changed
export function autoFill(s) {
  const h = hbState(s); if (!h) return false; let ch = false;
  for (const c of ownedIds(s)) { if (h.seen.includes(c)) continue; h.seen.push(c); ch = true; const p = pageOf(c); const pg = h.pages[p];
    if (Object.values(h.pages).some(a => a.includes(c))) continue; const e = pg.indexOf(null);
    if (e >= 0) { pg[e] = c; if (p === 'aoe' && !h.sel.aoe) h.sel.aoe = c; } else UI.toast(`🎒 ${nameOf(c)} is in your backpack (hotbar page full)`); }
  return ch;
}
// put id on page slot i (removes it from any other slot first); id null = empty the slot
export function setSlot(s, p, i, id) { const h = hbState(s); if (!h || !h.pages[p]) return false; if (id && pageOf(id) !== p) return false;
  if (id) for (const q in h.pages) h.pages[q] = h.pages[q].map(c => c === id ? null : c);
  const old = h.pages[p][i]; h.pages[p][i] = id || null;
  if (p === 'atk' && old && h.sel.atk === old && old !== id) h.sel.atk = id || 'strike';
  if (p === 'aoe' && old && h.sel.aoe === old && old !== id) h.sel.aoe = id || h.pages.aoe.find(Boolean) || null;
  if (p === 'aoe' && id && !h.sel.aoe) h.sel.aoe = id; return true; }
export function removeEverywhere(s, id) { const h = hbState(s); if (!h) return; for (const q in h.pages) h.pages[q] = h.pages[q].map(c => c === id ? null : c);
  if (h.sel.atk === id) h.sel.atk = 'strike'; if (h.sel.aoe === id) h.sel.aoe = h.pages.aoe.find(Boolean) || null; }

let G = null, built = false, lastSig = '', lastCd = '', press = null;
const $ = s => document.querySelector(s);
const canPlay = g => g && g.state === 'play' && g.s && !g.paused && !g.cut && !g.catPlay && !(UI.modalOpen && UI.modalOpen());
const manaOf = c => c === 'lightning' ? 6 : (CARDS[c] && CARDS[c].mana) || 0;
const ready = (g, c) => c && CARDS[c] && (g.cool[c] || 0) <= 0 && (!manaOf(c) || g.s.mana >= manaOf(c) || (g.cheats && g.cheats.PINKMAGIC));

export function useId(g, id) {
  if (!canPlay(g) || !id) return; const s = g.s;
  if (id === 'strike') { Input._virtPress('attack'); return; }
  if (id === 'mount') { Rewards.toggleMount(); return; }
  if (String(id).startsWith('mount:')) { const k = id.slice(6); if (Rewards.mounted() && Rewards.mountId === k) Rewards.dismount(''); else { Rewards.selectMount(k); if (!Rewards.mounted()) Rewards.summon(); } return; }
  if (g.blocking && pageOf(id) !== 'item') return; g.useCard(id, false); void s;
}
function tapSlot(i) {
  const g = G, s = g && g.s; if (!s) return; const h = hbState(s); const p = PAGES[h.page][0]; const id = h.pages[p][i];
  if (!id || !owns(s, id)) { openBag({ page: p, slot: i }); return; }
  Audio.sfx('ui'); if (p === 'atk') h.sel.atk = id; if (p === 'aoe') h.sel.aoe = id; useId(g, id); g.save && g.save(); render(true);
}
export function flip(d) { const s = G && G.s; if (!s) return; const h = hbState(s); h.page = (h.page + d + 3) % 3; Audio.sfx('ui'); render(true); }
export function openBag(opt) { setAct(false); const B = window.__rthBackpack; if (B && B.open) B.open(G, opt || {}); else if (G && G.openCards) G.openCards(); }
export function setAct(on) { document.body.classList.toggle('hb-act-open', !!on); const b = $('#hb212 [data-hb=act]'); b && b.setAttribute('aria-expanded', on ? 'true' : 'false'); }

function build() {
  const bar = $('#hb212'); if (!bar || built) return; built = true;
  bar.innerHTML = `<div class="hbtab" data-hb="page" role="button" aria-label="Hotbar page: tap for the next page"></div>
    <button class="hbb hbact" data-hb="act" aria-label="Actions: map, quests, shop, forge, mount, auto-run, camera, cards, settings" aria-expanded="false">${icon('chev')}</button>
    <div class="hbslots">${Array.from({ length: N }, (_, i) => `<button class="hbb hbslot" data-i="${i}" aria-label="Hotbar slot ${i + 1}"><span class="hbi"></span><i class="hbcd"></i><b class="hbn"></b></button>`).join('')}</div>
    <button class="hbb hbbag hbgear" data-hb="bag" aria-label="Gear: equipment, ability cards, buff bar, backpack">${icon('hoodie')}</button>`;   // README 219 (OWNER DIRECTIVE D2): the bar's last button is the GEAR icon; the backpack is a tab inside it
  // touch: tap / swipe / long-press; mouse: click. Every event stops here so it never becomes a camera swipe or a joystick touch.
  const slots = bar.querySelector('.hbslots');
  bar.addEventListener('touchstart', e => { e.preventDefault(); e.stopPropagation(); const t = e.changedTouches[0]; const el = e.target.closest('[data-i],[data-hb]');
    press = { x: t.clientX, y: t.clientY, el, long: false, tm: setTimeout(() => { if (press && press.el && press.el.dataset.i != null) { press.long = true; Input._buzz && Input._buzz(15); const h = hbState(G.s); openBag({ page: PAGES[h.page][0], slot: +press.el.dataset.i }); } }, 550) };
    el && el.classList.add('pressed'); }, { passive: false });
  bar.addEventListener('touchmove', e => { e.preventDefault(); e.stopPropagation(); if (!press) return; const t = e.changedTouches[0]; if (Math.hypot(t.clientX - press.x, t.clientY - press.y) > 14) clearTimeout(press.tm); }, { passive: false });
  const end = e => { e.preventDefault(); e.stopPropagation(); if (!press) return; const p = press; press = null; clearTimeout(p.tm); p.el && p.el.classList.remove('pressed'); if (p.long || e.type === 'touchcancel') return;
    const t = e.changedTouches[0]; const dx = t.clientX - p.x, dy = t.clientY - p.y;
    if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy) && slots.contains(p.el || slots)) { flip(dx < 0 ? 1 : -1); return; }
    act(p.el); };
  bar.addEventListener('touchend', end, { passive: false }); bar.addEventListener('touchcancel', end, { passive: false });
  bar.addEventListener('click', e => { e.stopPropagation(); act(e.target.closest('[data-i],[data-hb]')); });
  bar.addEventListener('mousedown', e => e.stopPropagation());
  // ATTACK button shows the picked attack (icon + name + cooldown sweep)
  const at = $('#tAttack'); if (at && !$('#tAtkIc')) { const al = at.querySelector('.al'); const sp = document.createElement('span'); sp.className = 'hbic'; sp.id = 'tAtkIc'; at.insertBefore(sp, al); const cd = document.createElement('i'); cd.className = 'hbcd'; cd.id = 'tAtkCd'; at.appendChild(cd); }
  // top-right: the only icon left in the play view (pause / menu)
  if (!$('#hbPause')) { const b = document.createElement('button'); b.id = 'hbPause'; b.className = 'tbtn hbpause'; b.title = 'Pause'; b.setAttribute('aria-label', 'Pause and menu'); b.innerHTML = icon('pause');
    const h = e => { e.preventDefault(); e.stopPropagation(); Audio.sfx('ui'); setAct(false); Input._virtPress('pause'); }; b.addEventListener('click', h); b.addEventListener('touchstart', h, { passive: false }); ($('#hud') || document.body).appendChild(b); }
  // settings in the actions row (touch only; PC rail unchanged)
  const row = $('#iconRow'); if (row && !$('#btnHbSet')) { const b = document.createElement('button'); b.id = 'btnHbSet'; b.className = 'tbtn hbset'; b.title = 'Settings'; b.setAttribute('aria-label', 'Settings'); b.innerHTML = icon('gear');
    b.addEventListener('click', e => { e.stopPropagation(); Audio.sfx('ui'); setAct(false); const g = G; if (!g) return; g.paused = true; UI.openSettings(() => { UI.closeModal(); g.resume ? g.resume() : (g.paused = false); }, g.state === 'play' && UI.gameTab ? 'game' : 'graphics'); });
    row.insertBefore(b, $('#btnPause') || null); }
  // README 214 (owner 2026-12-26 3:00 PM): ONE row; swipe it, or tap the › arrow at its end to slide to the rest (‹ slides back)
  if (row && !$('#hbRowMore')) { const m = document.createElement('button'); m.id = 'hbRowMore'; m.className = 'hbmore'; m.setAttribute('aria-label', 'More actions'); m.innerHTML = icon('chev');
    const atEnd = () => row.scrollWidth > row.clientWidth + 4 && row.scrollLeft + row.clientWidth >= row.scrollWidth - 4; const sync = () => { m.classList.toggle('end', atEnd()); m.style.display = row.scrollWidth > row.clientWidth + 4 ? '' : 'none'; };
    const go = e => { e.preventDefault(); e.stopPropagation(); Audio.sfx('ui'); if (atEnd()) row.scrollTo({ left: 0, behavior: 'smooth' }); else row.scrollBy({ left: row.clientWidth - 48, behavior: 'smooth' }); };
    m.addEventListener('click', go); m.addEventListener('touchstart', go, { passive: false }); row.appendChild(m); row.addEventListener('scroll', sync, { passive: true });
    new MutationObserver(() => requestAnimationFrame(sync)).observe(document.body, { attributes: true, attributeFilter: ['class'] }); }
  // the actions row closes after any action in it, on a tap outside it, or on ▲ again
  if (row) row.addEventListener('click', () => { if (document.body.classList.contains('hb212on')) setTimeout(() => setAct(false), 0); });
  const outside = e => { if (!document.body.classList.contains('hb-act-open')) return; if (e.target.closest && (e.target.closest('#iconRow') || e.target.closest('#hb212 [data-hb=act]'))) return; setAct(false); };
  document.addEventListener('touchstart', outside, true); document.addEventListener('mousedown', outside, true);
}
function act(el) {
  if (!el) return; const g = G; if (!g || !g.s) return;
  if (el.dataset.i != null) { tapSlot(+el.dataset.i); return; }
  const k = el.dataset.hb; if (k === 'act') { Audio.sfx('ui'); setAct(!document.body.classList.contains('hb-act-open')); }
  else if (k === 'bag') { Audio.sfx('ui'); setAct(false); if (G && G.openGear) G.openGear(); else openBag({}); } else if (k === 'page') flip(1);
}
export function render(force) {
  const g = G, s = g && g.s; const on = !!(s && Input.device === 'touch' && g.state === 'play');
  if (document.body.classList.contains('hb212on') !== on) { document.body.classList.toggle('hb212on', on); if (!on) setAct(false); try { UI._rowW && UI._rowW(); } catch (e) {} }
  if (!on) return; build(); if (autoFill(s)) force = true;
  const h = hbState(s); const p = PAGES[h.page][0];
  const ids = h.pages[p].map(c => c && owns(s, c) ? c : null); const mounted = Rewards.mounted();
  const sig = [h.page, ids.join(','), h.sel.atk, h.sel.aoe, s.weapon, s.potions, s.mpotions, mounted, Rewards.ownedMount(s)].join('|');
  if (force || sig !== lastSig) { lastSig = sig;
    const tab = $('#hb212 .hbtab'); if (tab) tab.innerHTML = `<b>${PAGES[h.page][1]}</b><span class="dots">${PAGES.map((_, i) => `<i class="${i === h.page ? 'on' : ''}"></i>`).join('')}</span>`;
    document.querySelectorAll('#hb212 .hbslot').forEach((el, i) => { const c = ids[i]; el.classList.toggle('empty', !c); el.classList.toggle('sel', !!c && ((p === 'atk' && h.sel.atk === c) || (p === 'aoe' && h.sel.aoe === c)));
      el.classList.toggle('on', !!c && (c === 'mount' || String(c).startsWith('mount:')) && mounted);
      el.querySelector('.hbi').innerHTML = c ? iconOf(c, s) : icon('plus'); const n = count(s, c); el.querySelector('.hbn').textContent = n != null ? n : '';
      el.setAttribute('aria-label', c ? `${nameOf(c)}${p === 'atk' ? ' (tap: cast + set as ATTACK)' : p === 'aoe' ? ' (tap: cast + set as AOE)' : ''}` : `Empty slot ${i + 1}: add from the backpack`); el.title = c ? nameOf(c) : 'Empty'; });
    const a = h.sel.atk && owns(s, h.sel.atk) ? h.sel.atk : 'strike'; const ai = $('#tAtkIc'); if (ai) ai.innerHTML = iconOf(a, s); const ah = $('#tAttack .ah'); if (ah) ah.textContent = nameOf(a);
    const o = h.sel.aoe && owns(s, h.sel.aoe) ? h.sel.aoe : null; const oi = $('#tAoeIc'); if (oi) oi.innerHTML = o ? iconOf(o, s) : icon('shock'); const on2 = $('#tAoeNm'); if (on2) on2.textContent = o ? nameOf(o) : 'pick one';
    const ae = $('#tAoe'); ae && ae.classList.toggle('empty', !o); }
  // cooldown sweeps (writes only when the rounded value changes)
  const cds = []; document.querySelectorAll('#hb212 .hbslot').forEach((el, i) => { const c = ids[i]; const f = c && CARDS[c] ? Math.round(g.cdFrac(c) * 40) / 40 : 0; cds.push(f); el.style.setProperty('--cd', f); el.classList.toggle('cool', f > 0); });
  const a = h.sel.atk && owns(s, h.sel.atk) && h.sel.atk !== 'strike' ? h.sel.atk : null; const fa = a ? Math.round(g.cdFrac(a) * 40) / 40 : 0; const o = h.sel.aoe && owns(s, h.sel.aoe) ? h.sel.aoe : null; const fo = o ? Math.round(g.cdFrac(o) * 40) / 40 : 0;
  const cs = cds.join(',') + '|' + fa + '|' + fo; if (cs !== lastCd) { lastCd = cs; const at = $('#tAttack'); if (at) at.style.setProperty('--cd', fa); const ao = $('#tAoe'); if (ao) ao.style.setProperty('--cd', fo); }
}
export function installHotbar212(game) {
  if (window.__rthHB) return; G = game;
  // ATTACK (touch): cast the picked attack when it is ready, else the weapon hit (game.js calls this before strike())
  game.touchAttack = () => { if (Input.device !== 'touch') return false; const s = game.s; const h = s && hbState(s); const c = h && h.sel.atk;
    if (!c || c === 'strike' || !owns(s, c) || !ready(game, c)) return false; game.useCard(c); return (game.cool[c] || 0) > 0; };
  game.touchAoe = () => { const s = game.s; const h = s && hbState(s); const c = h && h.sel.aoe;
    if (!c || !owns(s, c)) { UI.toast('Pick an AOE: flip the bottom bar to AOE and tap one'); if (h) { h.page = 1; render(true); } return; } game.useCard(c); };
  window.__rthHB = { pageOf, owns, hbState, setSlot, removeEverywhere, autoFill, ownedIds, iconOf, nameOf, useId, flip, render, openBag, setAct, PAGES };
  setInterval(() => { try { render(false); } catch (e) { if (!render._w) { render._w = 1; console.warn('hotbar212', e); } } }, 120);
}
