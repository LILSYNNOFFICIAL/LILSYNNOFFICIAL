// ROAD TO HER · LOGAN (blacksmith) ON EVERY MAP + AUTUMN (merchant) + stone sources (README 215, OWNER DIRECTIVE 2026-12-27 D3 D4 D6 D9 D10;
// Hark design, owner may change).
// D3/D4: forging is ONLY through Logan. Every map (the Level 0 meadow, Realm 1 levels 1-2, levels 3-369, the secret worlds, the 5.5 dream
//   worlds, the Pink Whale, the Dream Chambers...) gets a physical Logan: when a world loads and has no Logan yet, a kid blacksmith with an
//   anvil and a glowing forge is placed beside the merchant, or a few steps from where you arrive when the map has no merchant. Walk up to
//   him and press E / USE ("Forge") to open his forge. The old global ways in (the anvil rail icon, the K key, the pause menu's "The Forge",
//   the main menu's Upgrades tile, the Cards & Gear "Forge" button) no longer open it: they point to Logan on this map (marker + minimap).
//   CONFLICT with README 95 / 212 (global Forge icon + K key) resolved in favour of the directive (docs/DESIGN_DECISIONS_2026-12-27.md).
// D3/D6: the Merchant is AUTUMN (merchant + item trader): potions, Health Packs, consumables, buff cards, equipment stones. Weapons stay
//   with Autumn (the existing economy); Logan only forges, sockets and repairs.
// D9/D10: stones from Autumn, quest rewards (rollQuestBonus), exploration finds (one glinting stone per regular level, collected once with
//   the action button) and occasional NPC gifts (first talk with an NPC on a map: 8%).
import { G, glowMat } from './gfx.js';
import { UI, CARDS } from './ui.js';
import { CARD_ICON } from './icons.js';
import { Audio } from './audio.js';
import { FX } from './entities.js';
import { makeLoganKid } from './kidnpcs.js';
import { addItem, itemName, giveCard } from './cards.js';
import { STONES, sid, rollStone, STONE_PRICE, SOLD_RARES } from './stones.js';
import { BUFF_CARDS, bcid } from './buffbar.js';
import { openForge } from './forge.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
export const AUTUMN = 'Autumn';
export const HEALTH_PACK = { price: 6, hearts: 5 };   // PROPOSED: a Health Pack mends 5 hearts (the Heart Potion mends 2)
export const NPC_GIFT = 0.08;
export const isLogan = it => !!(it && /logan/i.test(it.id || ''));
export function nearLogan(g) { return isLogan(g && g.near); }
export function loganOf(g) { return (g.interactables || []).find(isLogan) || null; }

// a kid blacksmith + anvil + forge glow, parented to the world root so the level teardown frees it
export function placeLogan(g, w, at, opts = {}) {
  if (!g || !w || !at || (!opts.force && loganOf(g))) return null; const n = (g.interactables || []).filter(isLogan).length; const sc = G.scene; const root = new B.TransformNode('loganNpc', sc); root.parent = w.root || null;
  const y = (w.groundAt ? w.groundAt(at.x, at.z, at.y) : at.y) || 0; root.position.set(at.x, y, at.z);
  const lk = makeLoganKid('loganKid'); lk.root.parent = root;   /* README 221: his own model (js/kidnpcs.js), built at kid height */ lk.root.rotation.y = opts.yaw || 0; lk.root.getChildMeshes().forEach(m => m.isPickable = false);
  const metal = new B.StandardMaterial('loganAnvilM', sc); metal.diffuseColor = new B.Color3(0.22, 0.22, 0.26); metal.specularColor = new B.Color3(0.4, 0.4, 0.45);
  const anvil = B.MeshBuilder.CreateBox('loganAnvil', { width: 0.7, height: 0.4, depth: 0.32 }, sc); anvil.material = metal; anvil.parent = root; anvil.position.set(0.9, 0.55, 0.3); anvil.isPickable = false;
  const foot = B.MeshBuilder.CreateBox('loganAnvilFoot', { width: 0.3, height: 0.35, depth: 0.3 }, sc); foot.material = metal; foot.parent = root; foot.position.set(0.9, 0.17, 0.3); foot.isPickable = false;
  const fire = B.MeshBuilder.CreateCylinder('loganForgeFire', { height: 0.12, diameter: 0.7, tessellation: 10 }, sc); fire.material = glowMat('loganFire', '#ff8a2a', 2); fire.parent = root; fire.position.set(-0.9, 0.5, 0.4); fire.isPickable = false;
  const base = B.MeshBuilder.CreateCylinder('loganForge', { height: 0.45, diameterTop: 0.8, diameterBottom: 0.95, tessellation: 10 }, sc); base.material = metal; base.parent = root; base.position.set(-0.9, 0.22, 0.4); base.isPickable = false;
  const mark = B.MeshBuilder.CreatePlane('loganMark', { size: 0.5 }, sc); mark.billboardMode = 7; mark.material = glowMat('loganMarkM', '#ff9a3a', 1.8); mark.parent = root; mark.position.y = 2.3; mark.isPickable = false;
  if (w.addCircle) try { w.addCircle(at.x, at.z, 0.45); } catch (e) {}
  const pos = V3(at.x, y, at.z);
  g.addInteract(n ? 'logan' + n : 'logan', pos, 'Logan the blacksmith: forge, stones, ability cards', () => talkLogan(g), { verb: 'Forge', r: 2.6, cave: !!opts.cave });
  g.mmPoints = g.mmPoints || []; g.mmPoints.push({ pos, col: '#ff9a3a', r: 3 });
  w._logan = { root, pos }; return root;
}
export function talkLogan(g) { g.emit && g.emit('npcTalk', 'logan'); Audio.sfx('ui');
  if (!(g.s.flags && g.s.flags.loganMet)) { g.s.flags.loganMet = 1; UI.say('LOGAN', 'I\'m Logan. I forge. Gear gets stronger here, stones go in sockets here, ability cards get sharper here. Autumn sells the stones and the potions; I just hit things till they listen.', () => openForge(g, 'equip')); return; }
  openForge(g, 'equip'); }
// where to put Logan on a map that has none
const posOf = it => typeof it.pos === 'function' ? it.pos() : it.pos;
const dist = (g, p) => Math.hypot(p.x - g.player.pos.x, p.z - g.player.pos.z);
export function loganNear(g, r) { return (g.interactables || []).filter(isLogan).some(it => dist(g, posOf(it)) < r); }
function spotFor(g, w, r = 1e9) {
  const m = (g.interactables || []).find(i => /merchant/i.test(i.id || '') && dist(g, posOf(i)) < r); const mp = m && posOf(m);
  if (mp) return { at: V3(mp.x + 3.2, mp.y || 0, mp.z - 1.6), cave: !!m.cave };
  const p = g.player && g.player.pos; if (!p) return null; const yaw = g.player.yaw || 0;
  return { at: V3(p.x + Math.sin(yaw + 0.9) * 4.5, p.y, p.z + Math.cos(yaw + 0.9) * 4.5), cave: false };
}
// D4: the old global ways into the forge point to Logan instead
export function pointToLogan(g) { const L = (g.interactables || []).filter(isLogan).sort((a, b) => dist(g, posOf(a)) - dist(g, posOf(b)))[0]; if (!L) { UI.toast('Logan the blacksmith is somewhere on this map: find him to forge.', 3200); return; }
  const p = typeof L.pos === 'function' ? L.pos() : L.pos; try { g.setMarker && g.setMarker(p); } catch (e) {}
  const d = g.player ? Math.round(Math.hypot(p.x - g.player.pos.x, p.z - g.player.pos.z)) : 0; UI.toast(`⚒ Forging is done by Logan the blacksmith: he is ${d} m away (marked). Walk to him and press ${'E / USE'}.`, 3600); Audio.sfx('ui'); }

// ---------------- stone + item sources ----------------
// D10: quest bonus roll. rnd injectable. Returns { stone, item } added to s.inv (either may be null). Stones are occasional.
export function rollQuestBonus(s, opts = {}, rnd = Math.random) { const out = { stone: null, item: null };
  const chance = opts.stoneChance != null ? opts.stoneChance : 0.3; if (rnd() < chance) { out.stone = rollStone(rnd, opts.tierMax || 2); addItem(s, sid(out.stone)); }
  if (rnd() < (opts.itemChance != null ? opts.itemChance : 0.25)) { const pool = ['bc_moonshell', 'bc_fury', 'bc_bulwark', 'bc_allegro', 'hpack']; const k = pool[Math.floor(rnd() * pool.length) % pool.length];
    if (k === 'hpack') { s.hpacks = (s.hpacks || 0) + 1; if (Array.isArray(s.cards)) giveCard(s, 'hpack'); out.item = 'Health Pack'; } else { addItem(s, k); out.item = itemName(k); } }
  return out; }
export function bonusText(b) { const p = []; if (b.stone) p.push(STONES[b.stone].name + ' (stone)'); if (b.item) p.push(b.item); return p.join(' · '); }

// one glinting stone per regular level (exploration find), collected once with the action button
function placeFind(g, w) { const L = w.levelSpec; if (!L || L.secret || !w.layout || !w.layout.pocket) return; const s = g.s; s.finds = s.finds || {}; if (s.finds[L.n]) return;
  const P = w.layout.pocket; const at = V3(P.x - 2.5, 0, P.z + 2.5); const y = w.groundAt(at.x, at.z);
  const tierMax = L.n > 120 ? 3 : 2; const id = rollStone(mulberry(L.n * 977 + 13), tierMax);
  const gem = B.MeshBuilder.CreatePolyhedron('stoneFind', { type: 1, size: 0.22 }, G.scene); gem.material = glowMat('stoneFind_' + id, STONES[id].col, 1.6); gem.parent = w.root; gem.position.set(at.x, y + 0.5, at.z); gem.isPickable = false;
  w.updaters.push((dt, t) => { if (!gem.isDisposed()) { gem.rotation.y += dt * 1.5; gem.position.y = y + 0.5 + Math.sin(t * 2) * 0.08; } });
  g.addInteract('stoneFind', V3(at.x, y, at.z), `A glinting stone: ${STONES[id].name}`, () => { g.removeInteract('stoneFind'); s.finds[L.n] = id; addItem(s, sid(id)); gem.dispose(); Audio.sfx('chest'); FX.burst(V3(at.x, y + 0.6, at.z), STONES[id].col, 24); UI.toast(`💎 Found a stone: ${STONES[id].name} (socket it at Logan's forge)`, 3200); g.emit && g.emit('stoneFound', id); g.save && g.save(); }, { verb: 'Pick up', r: 2 }); }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------------- Autumn: the Merchant panel gets her name + new stock ----------------
function autumnPanel(g, tab) { const P = document.getElementById('panel'); if (!P) return; const s = g.s;
  const nav = P.querySelector('nav.tabs'); if (!nav) return;
  if (!nav.querySelector('[data-tab=stones]')) { for (const [k, ic, l] of [['buffs', 'cards', 'Buff cards'], ['stones', 'sparkle', 'Stones']]) { const b = document.createElement('button'); b.className = 'tab' + (tab === k ? ' active' : ''); b.dataset.tab = k; b.innerHTML = `<svg class="ic"><use href="#i-${ic}"/></svg><span>${l}</span>`; b.onclick = () => { Audio.sfx('ui'); UI.openMerchant(k); }; const after = nav.querySelector('[data-tab=items]'); after ? after.after(b) : nav.appendChild(b); } }
  const list = P.querySelector('.list'); if (!list) return;
  const row = (ic, name, desc, code, dis, cost) => `<div class="item"><div class="ic">${ic}</div><div class="nm"><b>${name}</b><small>${desc}</small></div><span class="price"><i class="coin"></i>${cost}</span><button class="btn sm ${dis ? '' : 'primary'}" ${dis ? 'disabled' : ''} data-au="${code}">Buy</button></div>`;
  if (tab === 'items') list.insertAdjacentHTML('afterbegin', row('❤️‍🩹', `Health Pack · have ${s.hpacks || 0}`, `Mends ${HEALTH_PACK.hearts} hearts (use it from the bag or the ITEMS page)`, 'hpack', s.syn < HEALTH_PACK.price, HEALTH_PACK.price));
  if (tab === 'stones') list.innerHTML = `<p class="muted">Stones go into sockets on your gear at Logan's forge. Some add a stat, some trade one stat for another, some carry a special. Rarer stones come from quests and exploring.</p>` + Object.entries(STONES).filter(([id, S]) => S.tier === 1 || SOLD_RARES.includes(id)).map(([id, S]) => { const c = STONE_PRICE[S.tier]; return row(`<i class="gem" style="background:${S.col}"></i>`, `${S.name}${S.tier > 1 ? ' · rare' : ''} · have ${(s.inv && s.inv[sid(id)]) || 0}`, S.desc + (Object.keys(S.stats).length ? '' : ''), 'stone:' + id, s.syn < c, c); }).join('');
  if (tab === 'buffs') list.innerHTML = `<p class="muted">Buff cards go on the thin bar at the top. PERMANENT ones work while they sit there; TEMPORARY ones are used from it and run on a timer.</p>` + Object.entries(BUFF_CARDS).map(([id, C]) => row(C.icon, `${C.name} · have ${(s.inv && s.inv[bcid(id)]) || 0}`, C.desc, 'bc:' + id, s.syn < C.price || (C.perm && (s.inv && s.inv[bcid(id)]) > 0), C.price)).join('');
  if (tab === 'stones' || tab === 'buffs') nav.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  list.querySelectorAll('[data-au]').forEach(b => b.onclick = () => { autumnBuy(g, b.dataset.au); UI.openMerchant(tab); });
}
export function autumnBuy(g, code) { const s = g.s; const [k, id] = code.split(':');
  const pay = (n, label, undo) => { if (!(s.syn >= n)) { UI.toast('Not enough SYN'); return false; } s.syn -= n; Audio.sfx('coin'); try { g.spendSyn && g.spendSyn(n, label, undo); } catch (e) {} return true; };
  if (k === 'hpack' && pay(HEALTH_PACK.price, 'The Health Pack', () => { s.hpacks = Math.max(0, (s.hpacks || 0) - 1); })) { s.hpacks = (s.hpacks || 0) + 1; giveCard(s, 'hpack'); UI.toast('✦ Health Pack (ITEMS page / bag)'); }
  if (k === 'stone' && STONES[id] && (STONES[id].tier === 1 || SOLD_RARES.includes(id)) && pay(STONE_PRICE[STONES[id].tier], STONES[id].name, () => { if (s.inv && s.inv[sid(id)] > 0) s.inv[sid(id)]--; })) { addItem(s, sid(id)); UI.toast(`💎 ${STONES[id].name}: socket it at Logan's forge`); }
  if (k === 'bc' && BUFF_CARDS[id] && pay(BUFF_CARDS[id].price, BUFF_CARDS[id].name, () => { if (s.inv && s.inv[bcid(id)] > 0) s.inv[bcid(id)]--; })) { addItem(s, bcid(id)); UI.toast(`${BUFF_CARDS[id].icon} ${BUFF_CARDS[id].name}: put it on the top bar (Gear)`); }
  g.emit && g.emit('buy'); g.save && g.save(); UI.updateHud(); }
export function useHealthPack(g) { const s = g.s; if (!(s.hpacks > 0)) { UI.toast('No Health Packs: Autumn sells them'); return false; } if (s.hearts >= s.maxHearts) { UI.toast('Hearts are full'); return false; } s.hpacks--; g.heal ? g.heal(HEALTH_PACK.hearts) : (s.hearts = Math.min(s.maxHearts, s.hearts + HEALTH_PACK.hearts)); Audio.sfx('heart'); UI.toast(`❤️‍🩹 Health Pack: +${HEALTH_PACK.hearts} hearts`); UI.updateHud(); g.save && g.save(); return true; }

let installed = false;
export function installLogan(game) {
  if (installed || !game) return; installed = true; const g = game;
  // D4: no global forge; the workbench opens only next to Logan
  g.openForge = function (tab) { if (nearLogan(g)) { g.paused = true; return openForge(g, tab || 'equip'); } pointToLogan(g); };
  // Autumn
  const om = UI.openMerchant.bind(UI); UI.openMerchant = function (tab = 'trade', ...rest) { const t = (tab === 'stones' || tab === 'buffs') ? 'items' : tab; om(t, ...rest); if (t === 'sell' || t === 'store') return; autumnPanel(g, tab); };
  CARDS.hpack = { ic: '❤️‍🩹', name: 'Health Pack', desc: `Mends ${HEALTH_PACK.hearts} hearts (uses a Health Pack)`, cd: 1, item: true, atk: 'hpack' }; CARD_ICON.hpack = 'potion';
  const nc = g._newCard.bind(g); g._newCard = (c, D) => D && D.atk === 'hpack' ? (useHealthPack(g) ? undefined : false) : nc(c, D);
  // every map gets Logan: a new world, or a separate area inside one (Pink Whale hub, dream worlds, Dream Chambers, SYNTIENT room, Cat maps)
  // = a new AREA; on arrival, if no Logan stands within 60 m, one is placed by the merchant (if one is near) or a few steps from you.
  let lastKey = '', wait = 0, talked = new Set(), worldRef = null;
  const areaKey = () => [g._whaleHub ? 'hub' : '', g._dream ? 'dream' : '', g._wdream ? 'wdream' : '', g._syntient ? 'syn' : '', g.catPlay ? 'cat' : ''].join('|');
  const tick = () => { try { const w = g.world;
      if (g.state === 'play' && w && g.player && !g.cut) { const k = areaKey(); if (w !== worldRef || k !== lastKey) { if (w !== worldRef) talked = new Set(); worldRef = w; lastKey = k; wait = 0.75; }
        if (wait > 0) { wait -= 0.25; if (wait <= 0) { for (const it of g.interactables || []) if (/merchant/i.test(it.id || '') && /the Merchant/.test(it.label) && !/Autumn/.test(it.label)) it.label = it.label.replace(/the Merchant/, `${AUTUMN} (the Merchant)`);
          if (!loganNear(g, 60)) { const sp = spotFor(g, w, 60); if (sp) placeLogan(g, w, sp.at, { cave: sp.cave, force: true }); }
          if (!k.replace(/\|/g, '')) try { placeFind(g, w); } catch (e) { console.warn('stone find', e); } } } } } catch (e) { console.warn('logan', e); }
    setTimeout(tick, 250); }; tick();
  // occasional NPC gifts (D9): the first talk with an NPC on each map, 8% a stone
  g.on('interact', id => { if (!/npcq|traveler|keeper|shard|guardian|wander/i.test(id || '') || talked.has(id)) return; talked.add(id); if (Math.random() < NPC_GIFT) { const st = rollStone(); addItem(g.s, sid(st)); setTimeout(() => UI.toast(`🎁 A gift for listening: ${STONES[st].name} (stone)`, 3200), 600); g.save && g.save(); } });
  window.__rthLogan = { placeLogan: (at) => placeLogan(g, g.world, at), loganOf: () => loganOf(g), nearLogan: () => nearLogan(g), pointToLogan: () => pointToLogan(g), autumnBuy: c => autumnBuy(g, c), rollQuestBonus, useHealthPack: () => useHealthPack(g) };
}
