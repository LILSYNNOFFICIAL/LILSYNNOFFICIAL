// ROAD TO HER · BACKPACK + hotbar editor + sell to the Merchant (README 212, owner Jarred 2026-12-26 10:52 PT; Hark design, owner may change).
// Owner ask: the backpack stores old items, lets the player remove / discard them, and sell them back to the Merchant. Hark game logic:
//  - Tabs: Gear (weapons, mansion gear + costumes, store purchases), Items (forge / unlock / quest cards), Potions & Mana, Mounts, Cards
//    (every attack card owned), Hotbar (3 pages x 5 slots: drag a tile onto a slot, or tap a tile then a slot; tap a filled slot to empty it).
//  - Per item: Equip / Use / Ride, Add to hotbar (choose the slot), Remove from hotbar, Store (puts it on the "Stored" shelf at the end of its
//    tab and off the bar) / Take out, Discard (tap twice), Sell.
//  - SELL only at the Merchant (near him, or from the new Sell tab in his shop). Selling pays BROKEN HEARTS (the earn-in-play coin that the
//    Merchant trades 10 : 1 for SYN), never SYN, at 25% of what the item is worth in SYN (x10 broken hearts per SYN): Heart Potion 5,
//    Mana Potion 7, Lucky Note 37, Harmony 100, Perfect Pitch 250, a bought weapon its price + upgrades x 2.5, unlock cards 10. PROPOSED numbers.
//  - PROTECTED (can be stored / hidden, never sold or discarded): anything from the premium store (Net.items / shop_items, real money or
//    SYN store), attack cards (abilities, not items), mounts, mansion gear / costumes, the starter Music Notes, class weapons and the
//    realm / dream music weapons (story rewards), quest items, and the weapon in hand (equip another first).
// Data: s.bag212 = { stash: { key: 1 } }. Everything else reuses s.weapons / s.potions / s.mpotions / s.inv / s.cards / s.unlocks / Net.items.
import { UI, CARDS, WEAPONS } from './ui.js';
import { Audio } from './audio.js';
import { icon, CARD_ICON, WEAPON_ICON } from './icons.js';
import { ITEM_CARDS, FORGE_CARDS } from './cards.js';
import { Rewards } from './rewards.js';
import { GEAR, COSTUMES, MOUNTS } from './rewards-data.js';

const TABS = [['gear', 'sword', 'Gear'], ['items', 'fcard', 'Items'], ['potions', 'potion', 'Potions & Mana'], ['mounts', 'paw', 'Mounts'], ['cards', 'cards', 'Cards'], ['hotbar', 'grid', 'Hotbar']];
const FORGE_SYN = { forge_minor: 15, forge_major: 40, forge_perfect: 100 };
export const SELL_RATE = 0.25, HEARTS_PER_SYN = 10;
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const HB = () => window.__rthHB;
const bag = s => { const b = s.bag212 || (s.bag212 = { stash: {} }); b.stash = b.stash || {}; return b; };
const heartsFor = syn => Math.max(1, Math.floor(syn * SELL_RATE * HEARTS_PER_SYN));
const storeItems = () => { const N = window.RTHOnline && window.RTHOnline.Net; return N && N.items ? [...N.items].map(([k, v]) => ({ id: k, v })) : []; };

// one row per thing the player owns; key is stable; hb = the id the hotbar uses (or null)
export function listItems(g) {
  const s = g.s, out = []; const add = o => out.push(o);
  for (const [k, lv] of Object.entries(s.weapons || {})) { const W = WEAPONS[k]; if (!W || !lv) continue; add({ tab: 'gear', key: 'w:' + k, ic: WEAPON_ICON[k] || 'sword', name: W.name, sub: `Weapon · Lv ${lv}${s.weapon === k ? ' · in hand' : ''}`, kind: 'weapon', id: k, lv, on: s.weapon === k }); }
  for (const id of (s.unlocks && s.unlocks.gear) || []) if (GEAR[id]) add({ tab: 'gear', key: 'gear:' + id, emo: GEAR[id].ic, name: GEAR[id].name, sub: GEAR[id].desc, kind: 'gear', id, on: Rewards.st() && Rewards.st().eq[GEAR[id].slot] === id });
  for (const id of (s.unlocks && s.unlocks.costume) || []) if (COSTUMES[id]) add({ tab: 'gear', key: 'cos:' + id, emo: COSTUMES[id].ic, name: COSTUMES[id].name, sub: 'Costume · looks only', kind: 'costume', id, on: Rewards.st() && Rewards.st().costume === id });
  for (const it of storeItems()) add({ tab: 'gear', key: 'store:' + it.id, ic: 'bag', name: (it.v && it.v.name) || it.id, sub: `Store purchase${it.v && it.v.equipped ? ' · equipped' : ''}`, kind: 'store', id: it.id, on: !!(it.v && it.v.equipped) });
  for (const [id, n] of Object.entries(s.inv || {})) { if (!(n > 0)) continue; const C = ITEM_CARDS[id]; add({ tab: 'items', key: 'inv:' + id, ic: C ? (C.ic || 'fcard') : 'flag', name: C ? C.name : id.replace(/_/g, ' '), sub: C ? C.desc : 'Quest item', kind: 'inv', id, n }); }
  if ((s.potions | 0) > 0 || (s.cards || []).includes('potion')) add({ tab: 'potions', key: 'potion', ic: 'potion', name: 'Heart Potion', sub: 'Mends 2 hearts', kind: 'potion', id: 'potion', n: s.potions | 0, hb: 'potion' });
  if ((s.mpotions | 0) > 0 || (s.cards || []).includes('manapotion')) add({ tab: 'potions', key: 'manapotion', ic: 'potion', name: 'Mana Potion', sub: '+50 mana', kind: 'potion', id: 'manapotion', n: s.mpotions | 0, hb: 'manapotion' });
  const ml = ((s.unlocks && s.unlocks.mount) || []).filter(id => MOUNTS[id]); const om = Rewards.ownedMount(s); if (om && !ml.includes(om)) ml.push(om);
  for (const id of ml) add({ tab: 'mounts', key: 'mount:' + id, emo: MOUNTS[id].ic, name: MOUNTS[id].name, sub: `Mount · +${Math.round((MOUNTS[id].speed - 1) * 100)}% speed`, kind: 'mount', id, hb: 'mount:' + id, on: Rewards.mounted() && Rewards.mountId === id });
  for (const c of s.cards || []) { if (!CARDS[c] || c === 'potion' || c === 'manapotion') continue; const p = HB() ? HB().pageOf(c) : 'atk'; add({ tab: 'cards', key: 'card:' + c, ic: c === 'strike' ? (WEAPON_ICON[s.weapon] || 'sword') : (CARD_ICON[c] || 'sparkle'), name: CARDS[c].name, sub: `${{ atk: 'Attack', aoe: 'AOE', item: 'Support' }[p] || 'Card'} · ${CARDS[c].desc || ''}`, kind: 'card', id: c, hb: c }); }
  return out;
}
// can it be sold / discarded, and for how many broken hearts
export function sellInfo(g, it) {
  const s = g.s; const no = why => ({ ok: false, why, value: 0 });
  if (!it) return no('');
  if (it.kind === 'store') return no('Store purchase: protected');
  if (it.kind === 'card') return no('Attack card: it is an ability, not an item');
  if (it.kind === 'mount' || it.kind === 'gear' || it.kind === 'costume') return no('Story reward: protected');
  if (it.kind === 'potion') { const n = it.id === 'potion' ? s.potions | 0 : s.mpotions | 0; if (n < 1) return no('None left'); return { ok: true, value: heartsFor(it.id === 'potion' ? 2 : 3), one: true }; }
  if (it.kind === 'inv') { const C = ITEM_CARDS[it.id]; if (!C) return no('Quest item: protected'); if (C.kind === 'forge') return { ok: true, value: heartsFor(FORGE_SYN[it.id] || 15), one: true }; if (C.kind === 'unlock') return { ok: true, value: 10, one: true }; if (C.kind === 'stone' || C.kind === 'bcard') return { ok: true, value: heartsFor(C.sell || 10), one: true }; return no('Protected'); }   // README 215-216: stones + buff cards sell to Autumn
  if (it.kind === 'weapon') { const W = WEAPONS[it.id]; if (!W || it.id === 'notes') return no('Starter weapon: protected'); if (W.cls || W.arsenal || (!(W.price > 0) && !W.drop)) return no('Story / class weapon: protected');
    if (s.weapon === it.id) return no('In hand: equip another weapon first'); const lv = s.weapons[it.id] || 1; return { ok: true, value: heartsFor((W.price > 0 ? W.price : 4) + 1.5 * lv * (lv - 1)) }; }
  return no('Protected');
}
export function atMerchant(g) { return !!(UI._bpMerchant || (g && g.near && /merchant/i.test(g.near.id || ''))); }
function takeOne(g, it) {
  const s = g.s; if (it.kind === 'potion') { if (it.id === 'potion') s.potions = Math.max(0, (s.potions | 0) - 1); else s.mpotions = Math.max(0, (s.mpotions | 0) - 1); return; }
  if (it.kind === 'inv') { s.inv[it.id] = (s.inv[it.id] | 0) - 1; if (s.inv[it.id] <= 0) delete s.inv[it.id]; return; }
  if (it.kind === 'weapon') { delete s.weapons[it.id]; if (s.dura && s.dura[it.id] != null) delete s.dura[it.id]; s.hotbar = s.hotbar.map(c => c === it.id ? null : c); }
}
export function sell(g, key) {
  const it = listItems(g).find(x => x.key === key); const si = sellInfo(g, it); if (!si.ok) { UI.toast(si.why || 'Not for sale'); return false; }
  if (!atMerchant(g)) { UI.toast('Sell at the Merchant'); return false; }
  takeOne(g, it); g.s.brokenBank = (g.s.brokenBank | 0) + si.value; Audio.sfx('coin'); UI.toast(`Sold ${it.name} for ${si.value} broken hearts`); g.emit && g.emit('sell', { key, value: si.value });
  g.save && g.save(); UI.updateHud && UI.updateHud(); return true;
}
export function discard(g, key) {
  const it = listItems(g).find(x => x.key === key); const si = sellInfo(g, it); if (!si.ok) { UI.toast(si.why || 'Protected'); return false; }
  takeOne(g, it); Audio.sfx('ui'); UI.toast(`Discarded ${it.name}`); g.save && g.save(); UI.updateHud && UI.updateHud(); return true;
}

let V = { tab: 'gear', sel: null, pick: null, page: 'atk', arm: null, merchant: false, back: null };
const icn = it => it.emo ? `<span class="bp-emo">${esc(it.emo)}</span>` : icon(it.ic || 'sparkle');
export function open(g, opt = {}) {
  if (!g || !g.s) return; V = { ...V, sel: null, pick: null, arm: null, merchant: !!opt.merchant, back: opt.back || null };
  if (opt.tab) V.tab = opt.tab; if (opt.page) { V.tab = 'hotbar'; V.page = opt.page; V.slot = opt.slot; } else V.slot = null;
  UI._bpMerchant = V.merchant; if (g.state === 'play') g.paused = true; draw(g);
}
function close(g) { UI._bpMerchant = false; if (V.back) { const b = V.back; V.back = null; b(); return; } UI.closeModal(); g.resume ? g.resume() : (g.paused = false); }
function draw(g) {
  const s = g.s, H = HB(); const all = listItems(g); const st = bag(s).stash; const merch = atMerchant(g);
  const tabs = TABS.map(([k, ic, l]) => `<button class="tab ${k === V.tab ? 'active' : ''}" data-bt="${k}">${icon(ic)}<span>${l}</span></button>`).join('');
  let body = '';
  if (V.tab === 'hotbar') body = hotbarView(g);
  else { const rows = all.filter(it => it.tab === V.tab); const live = rows.filter(it => !st[it.key]), kept = rows.filter(it => st[it.key]);
    const tile = it => { const onBar = it.hb && H && Object.values(H.hbState(s).pages).some(a => a.includes(it.hb)); return `<button class="bp-tile ${V.sel === it.key ? 'active' : ''} ${it.on ? 'on' : ''} ${onBar ? 'onbar' : ''}" data-key="${esc(it.key)}" draggable="false">${icn(it)}${it.n != null ? `<b class="bp-n">${it.n}</b>` : ''}<span class="bp-nm">${esc(it.name)}</span></button>`; };
    body = `<div class="bp-grid">${live.map(tile).join('') || `<p class="bp-empty">${{ gear: 'No gear yet.', items: 'No card items yet: NPC quests and mobs drop them.', potions: 'No potions: the Merchant sells them.', mounts: 'No mount yet: it is hidden in the mansion.', cards: 'No cards yet.' }[V.tab]}</p>`}</div>`
      + (kept.length ? `<h4 class="bp-h">Stored</h4><div class="bp-grid stored">${kept.map(tile).join('')}</div>` : '');
    const it = all.find(x => x.key === V.sel); if (it) body += detail(g, it, merch); }
  const sub = V.merchant ? 'Sell to the Merchant for broken hearts (10 = 1 SYN). Store purchases, attack cards and story rewards are protected.' : `Everything you own. ${merch ? 'You are at the Merchant: Sell is on.' : 'Sell is on at the Merchant.'}`;
  UI.openModal(`${UI.head(V.merchant ? 'Sell to the Merchant' : 'Backpack', 'bag', sub)}
    <div class="wallet"><span class="chip"><i class="coin"></i><b>${s.syn}</b> SYN</span><span class="chip">${icon('broken')}<b>${s.brokenBank | 0}</b> broken hearts</span></div>
    <nav class="tabs bp-tabs">${tabs}</nav><div class="bp-body">${body}</div>
    <footer class="pf"><span></span><button class="btn sm primary" id="bpBack">${icon('back')}${V.merchant ? 'Back to the Merchant' : 'Close'}</button></footer>`, () => close(g), 'wide bp212');
  const P = document.getElementById('panel');
  P.querySelectorAll('[data-bt]').forEach(b => b.onclick = () => { Audio.sfx('ui'); V.tab = b.dataset.bt; V.sel = null; V.arm = null; draw(g); });
  P.querySelectorAll('.bp-tile[data-key]').forEach(b => b.onclick = () => { Audio.sfx('ui'); V.sel = V.sel === b.dataset.key ? null : b.dataset.key; V.arm = null; draw(g); });
  P.querySelectorAll('[data-do]').forEach(b => b.onclick = () => doAct(g, b.dataset.do, b.dataset.arg));
  const bk = document.getElementById('bpBack'); if (bk) bk.onclick = () => close(g);
  if (V.tab === 'hotbar') bindHotbar(g, P);
  const d = P.querySelector('.bp-detail'); if (d && d.scrollIntoView) d.scrollIntoView({ block: 'nearest' });
}
function detail(g, it, merch) {
  const s = g.s, H = HB(); const si = sellInfo(g, it); const st = bag(s).stash[it.key]; const page = it.hb && H ? H.pageOf(it.hb) : null; const onBar = page && Object.values(H.hbState(s).pages).some(a => a.includes(it.hb));
  const b = (act, ic, label, dis, cls = '') => `<button class="btn sm ${cls}" data-do="${act}" ${dis ? 'disabled' : ''}>${icon(ic)}${label}</button>`;
  let use = '';
  if (it.kind === 'weapon') use = b('equip', 'sword', it.on ? 'In hand' : 'Equip', it.on, 'primary');
  if (it.kind === 'gear' || it.kind === 'costume') use = b('gearpanel', 'gear', it.on ? 'Worn · change' : 'Wear', false, 'primary');
  if (it.kind === 'store') use = b('store', 'bag', 'Open in Store', false, 'primary');
  if (it.kind === 'potion') use = b('use', 'potion', 'Use', !(it.n > 0), 'primary');
  if (it.kind === 'mount') use = b('ride', 'paw', it.on ? 'Get off' : 'Ride', false, 'primary');
  if (it.kind === 'card') use = page === 'atk' ? b('setatk', 'sword', H && H.hbState(s).sel.atk === it.id ? 'Is your ATTACK' : 'Set as ATTACK', false, 'primary') : page === 'aoe' ? b('setaoe', 'shock', H && H.hbState(s).sel.aoe === it.id ? 'Is your AOE' : 'Set as AOE', false, 'primary') : b('use', 'sparkle', 'Use', false, 'primary');
  const bar = page ? (onBar ? b('unbar', 'close', 'Remove from hotbar') : b('tobar', 'plus', 'Add to hotbar')) : '';
  const stash = b('stash', st ? 'back' : 'save', st ? 'Take out' : 'Store', false);
  const disc = si.ok ? b('discard', 'close', V.arm === 'discard' ? 'Tap again: discard' : 'Discard', false, V.arm === 'discard' ? 'danger' : 'ghost') : '';
  const sellB = si.ok ? `<button class="btn sm ${merch ? 'gold' : 'ghost'}" data-sell="${esc(it.key)}" data-do="sell" ${merch ? '' : 'disabled'}>${icon('broken')}${merch ? `Sell ${si.one ? '1 ' : ''}for ${si.value}` : 'Sell at the Merchant'}</button>` : '';
  return `<div class="bp-detail"><div class="bp-dh">${icn(it)}<div><b>${esc(it.name)}</b><small>${esc(it.sub || '')}</small>${si.ok ? `<small class="bp-val">Worth ${si.value} broken hearts${si.one ? ' each' : ''} at the Merchant</small>` : `<small class="bp-lock">${icon('lockpad')}${esc(si.why)} · can be stored, not sold</small>`}</div></div>
    <div class="bp-acts">${use}${bar}${stash}${sellB}${disc}</div></div>`;
}
function doAct(g, act, arg) {
  const s = g.s, H = HB(); const it = listItems(g).find(x => x.key === V.sel); Audio.sfx('ui'); void arg;
  if (!it) return draw(g);
  if (act === 'equip') g.equipWeapon(it.id);
  if (act === 'gearpanel') { V.back = null; UI._bpMerchant = false; Rewards.openPanel(); return; }
  if (act === 'store') { UI.closeModal(); const O = window.RTHOnline; if (O && O.openStore) O.openStore('items', () => open(g, { tab: 'gear' })); return; }
  if (act === 'use' && it.hb) g.useCard(it.hb, false);
  if (act === 'ride') { UI.closeModal(); g.paused = false; g.resume && g.resume(); if (Rewards.mounted() && Rewards.mountId === it.id) Rewards.dismount(''); else { Rewards.selectMount(it.id); if (!Rewards.mounted()) Rewards.summon(); } return; }
  if (act === 'setatk' && H) { const h = H.hbState(s); h.sel.atk = it.id; if (!h.pages.atk.includes(it.id)) { const e = h.pages.atk.indexOf(null); H.setSlot(s, 'atk', e >= 0 ? e : 0, it.id); h.sel.atk = it.id; } }
  if (act === 'setaoe' && H) { const h = H.hbState(s); h.sel.aoe = it.id; if (!h.pages.aoe.includes(it.id)) { const e = h.pages.aoe.indexOf(null); H.setSlot(s, 'aoe', e >= 0 ? e : 0, it.id); h.sel.aoe = it.id; } }
  if (act === 'tobar' && H) { V.tab = 'hotbar'; V.page = H.pageOf(it.hb); V.pick = it.hb; V.sel = null; return save(g); }
  if (act === 'unbar' && H) H.removeEverywhere(s, it.hb);
  if (act === 'stash') { const b = bag(s); if (b.stash[it.key]) delete b.stash[it.key]; else { b.stash[it.key] = 1; if (it.hb && H) H.removeEverywhere(s, it.hb); } }
  if (act === 'discard') { if (V.arm !== 'discard') { V.arm = 'discard'; return draw(g); } V.arm = null; if (discard(g, it.key) && !listItems(g).some(x => x.key === it.key)) V.sel = null; }
  if (act === 'sell') { if (sell(g, it.key) && !listItems(g).some(x => x.key === it.key)) V.sel = null; }
  save(g);
}
function save(g) { g.save && g.save(); const H = HB(); H && H.render(true); draw(g); }
// ---------- hotbar editor (also Settings > Hotbar) ----------
function hotbarView(g) {
  const s = g.s, H = HB(); if (!H) return '<p class="bp-empty">The hotbar is a touch feature.</p>'; const h = H.hbState(s); const st = bag(s).stash;
  const pages = H.PAGES.map(([p, label]) => `<div class="bp-hpage ${V.page === p ? 'cur' : ''}" data-hp="${p}"><b>${label}</b><div class="bp-hslots">${h.pages[p].map((c, i) => { const ok = c && H.owns(s, c); return `<button class="bp-hslot ${ok ? '' : 'empty'} ${(p === 'atk' && h.sel.atk === c) || (p === 'aoe' && h.sel.aoe === c) ? 'sel' : ''} ${V.page === p && V.slot === i ? 'target' : ''}" data-hs="${p}:${i}" title="${ok ? esc(H.nameOf(c)) : 'Empty'}">${ok ? H.iconOf(c, s) : icon('plus')}</button>`; }).join('')}</div></div>`).join('');
  const own = H.ownedIds(s).filter(c => H.pageOf(c) === V.page && !st[c.startsWith('mount') ? c : (c === 'potion' || c === 'manapotion' ? c : 'card:' + c)]);
  if (V.page === 'item') { const ml = ((s.unlocks && s.unlocks.mount) || []).filter(id => MOUNTS[id]); for (const id of ml) { const k = 'mount:' + id; if (!own.includes(k) && !st[k]) own.push(k); } }
  const tiles = own.map(c => `<button class="bp-tile sm ${V.pick === c ? 'active' : ''} ${Object.values(h.pages).some(a => a.includes(c)) ? 'onbar' : ''}" data-hc="${esc(c)}">${H.iconOf(c, s)}<span class="bp-nm">${esc(H.nameOf(c))}</span></button>`).join('');
  return `<p class="bp-tip">${V.pick ? `Now tap a slot on <b>${H.PAGES.find(x => x[0] === V.page)[1]}</b> for ${esc(H.nameOf(V.pick))}.` : 'Drag a tile onto a slot, or tap a tile then a slot. Tap a filled slot to empty it. Tapping a bar slot in play casts it and makes it your ATTACK / AOE.'}</p>
    <div class="bp-hpages">${pages}</div><h4 class="bp-h">${H.PAGES.find(x => x[0] === V.page)[1]} you own</h4><div class="bp-grid">${tiles || '<p class="bp-empty">Nothing for this page yet.</p>'}</div>`;
}
function bindHotbar(g, P) {
  const s = g.s, H = HB(); if (!H) return;
  P.querySelectorAll('[data-hp]').forEach(d => d.querySelector('b').onclick = () => { V.page = d.dataset.hp; V.pick = null; V.slot = null; draw(g); });
  const put = (p, i, c) => { if (H.pageOf(c) !== p) { UI.toast(`${H.nameOf(c)} goes on the ${H.PAGES.find(x => x[0] === H.pageOf(c))[1]} page`); return; } H.setSlot(s, p, i, c); V.pick = null; V.slot = null; Audio.sfx('uiOk'); save(g); };
  P.querySelectorAll('[data-hs]').forEach(b => b.onclick = () => { const [p, i] = b.dataset.hs.split(':'); if (V.pick) return put(p, +i, V.pick); const h = H.hbState(s); if (h.pages[p][+i]) { H.setSlot(s, p, +i, null); save(g); } else { V.page = p; V.slot = +i; draw(g); } });
  P.querySelectorAll('[data-hc]').forEach(b => {
    b.onclick = () => { const c = b.dataset.hc; if (V.slot != null) { const i = V.slot; return put(V.page, i, c); } V.pick = V.pick === c ? null : c; draw(g); };
    // pointer drag (works with fingers and the mouse): a ghost follows, drop on a slot of the right page
    b.addEventListener('pointerdown', e => { const c = b.dataset.hc; const x0 = e.clientX, y0 = e.clientY; let gh = null;
      const mv = ev => { if (!gh && Math.hypot(ev.clientX - x0, ev.clientY - y0) > 10) { gh = b.cloneNode(true); gh.className = 'bp-ghost'; document.body.appendChild(gh); } if (gh) { gh.style.left = ev.clientX - 24 + 'px'; gh.style.top = ev.clientY - 24 + 'px'; } };
      const up = ev => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!gh) return; gh.remove(); const t = document.elementFromPoint(ev.clientX, ev.clientY); const sl = t && t.closest && t.closest('[data-hs]');
        if (sl) { const [p, i] = sl.dataset.hs.split(':'); b.onclick = null; setTimeout(() => put(p, +i, c), 0); } };
      addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); });
  });
}
// Merchant: a Sell tab in his shop (opens the backpack in sell mode, back returns to him); Settings: a Hotbar button
export function installBackpack212(game) {
  if (window.__rthBackpack) return;
  window.__rthBackpack = { open: (g, o) => open(g || game, o), listItems: () => listItems(game), sellInfo: (it) => sellInfo(game, it), sell: k => sell(game, k), discard: k => discard(game, k), atMerchant: () => atMerchant(game) };
  const om = UI.openMerchant.bind(UI);
  UI.openMerchant = function (tab = 'trade') {
    if (tab === 'sell') { open(game, { merchant: true, tab: 'potions', back: () => { UI._bpMerchant = false; UI.openMerchant('trade'); } }); return; }
    om(tab); const nav = document.querySelector('#panel nav.tabs'); if (nav && !nav.querySelector('[data-tab=sell]')) { const b = document.createElement('button'); b.className = 'tab'; b.dataset.tab = 'sell'; b.innerHTML = `${icon('broken')}<span>Sell</span>`; b.onclick = () => { Audio.sfx('ui'); UI.openMerchant('sell'); }; nav.appendChild(b); }
  };
  const os = UI.openSettings.bind(UI);
  UI.openSettings = function (back, tab) { os(back, tab); const nav = document.querySelector('#panel nav.tabs'); if (nav && !nav.querySelector('[data-tab=hb212]')) { const b = document.createElement('button'); b.className = 'tab'; b.dataset.tab = 'hb212'; b.innerHTML = `${icon('grid')}<span>Hotbar</span>`;
    b.onclick = e => { e.stopPropagation(); Audio.sfx('ui'); open(game, { tab: 'hotbar', back: () => UI.openSettings(back, tab) }); }; nav.appendChild(b); } };
}
