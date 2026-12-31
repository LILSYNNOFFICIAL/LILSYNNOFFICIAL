// THE FORGE + BLOCK (owner 2026-12-09 #2 #3): a WORKBENCH icon at the top of the HUD (K on keyboard, the pause menu on a
// controller) opens the Forge. Forge attack cards, the Block, gear and weapons with the broken HEARTS you collect. A forge can
// FAIL; slot up to 3 FORGE cards (quest rewards, mob drops, the Merchant) to raise the success chance. Added 2026-12-09 by Hark.
// PROPOSED numbers (owner tuning, README owner log 95):
//   success chance  = 95% - 7% per level above 1 (never below 30%) + forge cards (+10 / +20 / +40), max 100%
//   heart cost      = attack card 4 x level · Block 5 x level · gear 3 x level · weapon 4 x level
//   on a FAIL       the hearts and the slotted forge cards are used up; the item keeps its level (nothing is ever destroyed)
//   max level       attack cards 10 · Block 10 · gear 30 · weapons 30 (the Merchant still sells weapon / hoodie levels 1-10 for SYN)
// BLOCK (hold R / RB / R1 / the BLOCK button): blocks every attack type while held. Base stats (owner): +5 Dodge, +10 Magic
// Defense, +15 Melee Defense, +5 Overall Defense. While blocking: Dodge % = chance to take nothing; otherwise damage is cut by
// 50% + (Melee or Magic Defense + Overall Defense)%, max 92%. Per forged level: +2 Dodge, +4 Magic, +5 Melee, +2 Overall.
// You move at 45% speed and can't attack while you hold it. Hazards (riptide, tar...) and drowning are not attacks.
import { VFX } from './vfx.js';   // shield flash (owner log 153)
import { UI, CARDS, WEAPONS } from './ui.js';
import { Audio } from './audio.js';
import { FX } from './entities.js';
import { icon, CARD_ICON, WEAPON_ICON } from './icons.js';
import { CARD_MAX, ITEM_CARDS, FORGE_CARDS, GEAR, cardLv, isAttackCard, takeItem, addItem, giveCard, itemName, CARD_AFFIX, AFFIX_AT, cardAff, rollCardAffix } from './cards.js';
import { STONES, sid, wornKeys, socketCount, sockets, socketStone, unsocketStone, rollForgeBonus, poolOf, UNSOCKET_HEARTS } from './stones.js';
import { fmtStats, STAT_LABEL } from './charmods.js';
import { CLASSES, openClassChoice, CLASS_LEVEL } from './progression.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const FORGE = { baseChance: 95, perLevel: 7, minChance: 30, maxCards: 3, cost: { card: 4, block: 5, gear: 3, weapon: 4 }, max: { card: CARD_MAX, block: 10, gear: 30, weapon: 30 } };
export const BLOCK = { dodge: [5, 2], magic: [10, 4], melee: [15, 5], overall: [5, 2], base: 50, cap: 92, speed: 0.45 };
export function blockStats(lv = 1) { const k = Math.max(1, lv) - 1; const f = a => a[0] + a[1] * k; return { dodge: f(BLOCK.dodge), magic: f(BLOCK.magic), melee: f(BLOCK.melee), overall: f(BLOCK.overall) }; }
export function blockCut(lv, type) { const st = blockStats(lv); const d = type === 'melee' ? st.melee : st.magic; return Math.min(BLOCK.cap, BLOCK.base + d + st.overall) / 100; }
export function forgeChance(lv, slotted = []) { const base = Math.max(FORGE.minChance, FORGE.baseChance - FORGE.perLevel * (Math.max(1, lv) - 1)); const bonus = slotted.reduce((a, c) => a + (ITEM_CARDS[c] ? ITEM_CARDS[c].bonus : 0), 0); return { base, bonus, total: Math.min(100, base + bonus) }; }

// ---------------- what can be forged ----------------
function targets(s) {
  const out = [];
  for (const c of s.cards) if (isAttackCard(c) && CARDS[c] && c !== 'hpack') { const lv = cardLv(s, c), nxt = AFFIX_AT.find(x => x > lv); const af = cardAff(s, c); out.push({ type: 'card', id: c, name: CARDS[c].name, lv, max: FORGE.max.card, ic: CARD_ICON[c] || 'sparkle', desc: `Damage ×${(1 + 0.15 * (lv - 1)).toFixed(2)} → ×${(1 + 0.15 * lv).toFixed(2)} · cooldown -3%${nxt === lv + 1 ? ' · gains a new ATTRIBUTE at this level' : nxt ? ` · next attribute at Lv ${nxt}` : ''}${af.length ? ' · attributes: ' + af.map(a => CARD_AFFIX[a].name + ' (' + CARD_AFFIX[a].desc + ')').join(', ') : ''}` }); }
  const bl = (s.block && s.block.lv) || 1; const a = blockStats(bl), b = blockStats(bl + 1);
  out.push({ type: 'block', id: 'block', name: 'Block', lv: bl, max: FORGE.max.block, ic: 'shield', desc: `Dodge ${a.dodge}→${b.dodge} · Magic Def ${a.magic}→${b.magic} · Melee Def ${a.melee}→${b.melee} · Overall Def ${a.overall}→${b.overall}` });
  out.push({ type: 'gear', id: 'hoodie', name: GEAR.hoodie.name, lv: s.hoodie, max: FORGE.max.gear, ic: 'hoodie', desc: GEAR.hoodie.desc(s.hoodie + 1) });
  const av = s.gear && s.gear.lv && s.gear.lv.aviators; if (av) out.push({ type: 'gear', id: 'aviators', name: GEAR.aviators.name, lv: av, max: FORGE.max.gear, ic: 'eye', desc: GEAR.aviators.desc(av + 1) });
  for (const k of Object.keys(s.weapons)) if (WEAPONS[k]) { const lv = s.weapons[k]; out.push({ type: 'weapon', id: k, name: WEAPONS[k].name, lv, max: FORGE.max.weapon, ic: WEAPON_ICON[k] || 'sword', desc: `Damage ${Math.round(WEAPONS[k].dmg * Math.pow(1.16, lv - 1))} → ${Math.round(WEAPONS[k].dmg * Math.pow(1.16, lv))}` }); }
  for (const o of out) if (o.type !== 'card') { const b = s.eqx && s.eqx[eqKey(o)]; o.desc += ` · forging adds one of: ${poolOf(eqKey(o)).map(([k, v]) => '+' + v + ' ' + STAT_LABEL[k]).join(' / ')}${b && fmtStats(b) ? ' · forged bonuses: ' + fmtStats(b) : ''}`; }
  return out;
}
const costOf = t => FORGE.cost[t.type] * t.lv;
// README 215 / 217 (OWNER DIRECTIVE D7 D14): a successful forge also ADDS stats: equipment gets one bonus from its pool (s.eqx, stones.js),
// an ability card gains an attribute at Lv 3, 6 and 9 (s.cardAff, cards.js). Both are applied through the stat layer / the cast itself.
export const eqKey = t => t.type === 'weapon' ? 'w.' + t.id : t.type === 'block' ? 'block' : t.id;
function bump(g, t, rnd = Math.random) { const s = g.s; let extra = null;
  if (t.type !== 'card') extra = rollForgeBonus(s, eqKey(t), t.lv + 1, rnd);
  if (t.type === 'card' && AFFIX_AT.includes(t.lv + 1)) extra = { aff: rollCardAffix(s, t.id, rnd) };
  try { window.__rthChar && window.__rthChar.invalidate(); } catch (e) {}
  bump0(g, t); return extra; }
function bump0(g, t) { const s = g.s;
  if (t.type === 'card') { s.cardLv = s.cardLv || {}; s.cardLv[t.id] = t.lv + 1; }
  if (t.type === 'block') { s.block = s.block || {}; s.block.lv = t.lv + 1; }
  if (t.type === 'gear' && t.id === 'hoodie') { s.hoodie = t.lv + 1; if ([4, 7, 10].includes(s.hoodie)) { s.maxHearts++; s.hearts++; UI.toast('+1 max heart'); } }
  if (t.type === 'gear' && t.id === 'aviators') { s.gear.lv.aviators = t.lv + 1; }
  if (t.type === 'weapon') s.weapons[t.id] = t.lv + 1;
}
// one forge attempt. rnd is injectable for tests. Returns { ok, chance }
export function forgeAttempt(g, t, slotted, rnd = Math.random) {
  const s = g.s; const cost = costOf(t); if (t.lv >= t.max) return { ok: false, err: 'max' }; if (s.brokenBank < cost) return { ok: false, err: 'hearts' };
  for (const c of slotted) if (!s.inv || !(s.inv[c] > 0)) return { ok: false, err: 'cards' };
  s.brokenBank -= cost; for (const c of slotted) takeItem(s, c);
  const ch = forgeChance(t.lv, slotted); const roll = rnd() * 100; const ok = roll < ch.total;
  let extra = null; if (ok) extra = bump(g, t, rnd); s.stats = s.stats || {}; s.stats.forges = (s.stats.forges || 0) + 1; if (!ok) s.stats.forgeFails = (s.stats.forgeFails || 0) + 1;
  g.save && g.save(); g.emit && g.emit('forge', { ok, t, extra }); return { ok, chance: ch.total, roll, extra };
}
export function useUnlock(g, id) {
  const s = g.s, d = ITEM_CARDS[id]; if (!d || d.kind !== 'unlock' || !takeItem(s, id)) return false;
  if (d.card) { if (s.cards.includes(d.card)) { addItem(s, 'forge_minor', 2); UI.toast(`You already have ${CARDS[d.card].name}: +2 Lucky Note forge cards instead`); } else { giveCard(s, d.card); UI.toast(`✦ New attack card: ${CARDS[d.card].name}`); } }
  if (d.gear) { s.gear = s.gear || {}; s.gear.lv = s.gear.lv || {}; if (!s.gear.lv[d.gear]) { s.gear.lv[d.gear] = 1; UI.toast(`✦ Gear: ${GEAR[d.gear].name}`); } else { addItem(s, 'forge_minor', 2); UI.toast('Already yours: +2 Lucky Note forge cards instead'); } }
  if (d.weapon) { if (!s.weapons[d.weapon]) { s.weapons[d.weapon] = 1; UI.toast(`✦ Weapon: ${WEAPONS[d.weapon].name}`); } else { addItem(s, 'forge_minor', 2); UI.toast('Already yours: +2 Lucky Note forge cards instead'); } }
  if (d.heart) { s.maxHearts += d.heart; s.hearts += d.heart; UI.toast('✦ +1 max heart'); }
  if (d.mana) { s.maxMana += d.mana; UI.toast(`✦ +${d.mana} max mana`); }
  Audio.sfx('uiOk'); UI.updateHud(); g.save && g.save(); return true;
}

// ---------------- the Forge panel ----------------
export function openForge(g, tab = 'cards') {
  const s = g.s; if (!s) return; g.paused = true; let sel = null, slots = [];
  // README 215 (OWNER DIRECTIVE D5): Logan's tabs: FORGE (equipment: gear, weapons, Block) · STONES (sockets) · ABILITY CARDS · Repair · Card pouch
  if (tab === 'block' || tab === 'gear' || tab === 'weapons') tab = 'equip';
  const TABS = [['equip', 'anvil', 'Forge gear'], ['stones', 'sparkle', 'Stones'], ['cards', 'cards', 'Ability cards'], ['repair', 'hoodie', 'Repair'], ['pouch', 'fcard', 'Card pouch']];
  let sk = null;   // stones tab: the picked socket 'key|i'
  const draw = () => {
    const all = targets(s); const list = all.filter(t => tab === 'equip' ? t.type !== 'card' : tab === 'cards' && t.type === 'card');
    let body = '';
    if (tab === 'stones') body = stonesTab(g, sk);
    else if (tab === 'repair') {   // 2026-12-09 (#7): durability (durability.js, README 6.9): repair to 100% with broken hearts or SYN
      const rows = (g.repairRows ? g.repairRows() : []).map(r => `<div class="item"><div class="ic">${icon(r.ic)}</div><div class="nm"><b>${r.name} · Lv ${r.lv} · ${Math.ceil(r.d)}%${r.d <= 0 ? ' · BROKEN' : ''}</b><small>${r.cost ? `Repair to 100%: ${r.cost.hearts != null ? r.cost.hearts + ' 💔 or ' : ''}${r.cost.syn} SYN${r.d <= 0 ? ' · gives no stats until repaired' : ''}` : 'Like new'}</small></div>${r.cost ? `${r.cost.hearts != null ? `<button class="btn sm primary" data-rep="${r.key}|hearts" ${s.brokenBank < r.cost.hearts ? 'disabled' : ''}>${r.cost.hearts} 💔</button>` : ''}<button class="btn sm" data-rep="${r.key}|syn" ${s.syn < r.cost.syn ? 'disabled' : ''}>${r.cost.syn} SYN</button>` : ''}</div>`).join('');
      body = `<p class="muted">Weapons wear a little with every strike that lands; the hoodie and aviators wear when a hit gets through. Store gear wears too (repaired with SYN). Broken gear gives no stats, but it is never lost.</p><div class="list">${rows}</div>`;
    } else if (tab === 'pouch') {
      const inv = s.inv || {}; const rows = Object.keys(inv).filter(k => inv[k] > 0).map(k => { const d = ITEM_CARDS[k]; const qi = !d;
        return `<div class="item"><div class="ic">${icon(d ? d.ic : 'flag')}</div><div class="nm"><b>${itemName(qi && g.questItemName ? g.questItemName(k) : k)} × ${inv[k]}</b><small>${d ? d.desc : 'Quest item: bring it to whoever asked for it'}</small></div>${d && d.kind === 'unlock' ? `<button class="btn sm primary" data-use="${k}">Use</button>` : ''}</div>`; }).join('');
      body = `<p class="muted">Forge cards raise a forge's success chance (slot up to ${FORGE.maxCards}). Unlock cards add an attack, gear, a weapon or a permanent boost. Earn them from NPC quests and mob drops; forge cards are also at the Merchant.</p><div class="list">${rows || '<p class="muted">No cards yet.</p>'}</div>
        <div class="list"><div class="item"><div class="ic">${icon('potion')}</div><div class="nm"><b>Heart Potions × ${s.potions} · Mana Potions × ${s.mpotions || 0}</b><small>Dropped by shadows. Mana feeds Lightning, Sonic Blast and the other mana cards.</small></div></div>
        <div class="item"><div class="ic">${icon('star')}</div><div class="nm"><b>Class: ${s.cls ? CLASSES[s.cls].name : s.level >= CLASS_LEVEL ? 'not chosen yet' : `chosen at level ${CLASS_LEVEL}`}</b><small>${s.cls ? CLASSES[s.cls].perk : 'Bladesinger · Starbow Ranger · Maestro · Echo Guardian'}</small></div>${!s.cls && s.level >= CLASS_LEVEL ? '<button class="btn sm primary" id="fgCls">Choose</button>' : ''}</div></div>`;
    } else {
      const tiles = list.map(t => `<button class="ctile ${sel && sel.id === t.id && sel.type === t.type ? 'active' : ''}" data-t="${t.type}:${t.id}"><span class="ci">${icon(t.ic)}</span><b>${t.name}</b><small>Lv ${t.lv}${t.lv >= t.max ? ' · MAX' : ` / ${t.max}`}</small></button>`).join('');
      let bench = '<p class="muted">Pick something to forge.</p>';
      if (sel) { const t = list.find(x => x.id === sel.id && x.type === sel.type) || sel; const cost = costOf(t); const ch = forgeChance(t.lv, slots); const maxed = t.lv >= t.max;
        const fcRow = FORGE_CARDS.map(k => { const have = (s.inv && s.inv[k]) || 0, used = slots.filter(x => x === k).length; return `<div class="fcpick"><b>${ITEM_CARDS[k].name.replace('Forge Card · ', '')}</b><small>+${ITEM_CARDS[k].bonus}% · have ${have - used}</small><button class="btn sm ghost" data-fc="-${k}" ${used ? '' : 'disabled'}>−</button><button class="btn sm" data-fc="+${k}" ${have - used > 0 && slots.length < FORGE.maxCards ? '' : 'disabled'}>+</button></div>`; }).join('');
        bench = `<div class="bench"><div class="bslot">${icon(t.ic)}<b>${t.name}</b><small>Lv ${t.lv} → ${maxed ? 'MAX' : t.lv + 1}</small></div>
          <div class="bslots">${[0, 1, 2].map(i => `<div class="fslot ${slots[i] ? 'on' : ''}">${slots[i] ? icon('fcard') + '<small>+' + ITEM_CARDS[slots[i]].bonus + '%</small>' : '<small>forge card</small>'}</div>`).join('')}</div>
          <div class="bstat"><small>${t.desc}</small><div>Cost <b>${cost} 💔</b> (you have ${s.brokenBank}) · Success <b>${ch.total}%</b> <small>(${ch.base}% base${ch.bonus ? ` + ${ch.bonus}% cards` : ''} · fail ${100 - ch.total}%)</small></div></div>
          <div class="fcrow">${fcRow}</div>
          <button class="btn primary" id="fgGo" ${maxed || s.brokenBank < cost ? 'disabled' : ''}>${icon('anvil')}${maxed ? 'Max level' : s.brokenBank < cost ? 'Not enough hearts' : 'Forge'}</button></div>`; }
      body = `<div class="tiles">${tiles}</div>${bench}`;
    }
    const tabs = TABS.map(([k, ic, l]) => `<button class="tab ${k === tab ? 'active' : ''}" data-tab="${k}">${icon(ic)}<span>${l}</span></button>`).join('');
    UI.openModal(`${UI.head('Logan · The Forge', 'anvil', tab === 'stones' ? 'Put stones into the sockets of what you wear. Some add, some trade one stat for another, some carry a special.' : tab === 'cards' ? 'Forge the ability cards you own: stronger, faster, and new attributes at Lv 3, 6, 9. (New abilities come from levels and your class.)' : 'Forge with the broken hearts you collect. A forge can fail: forge cards help. Every success adds a bonus stat.')}
      <div class="wallet"><span class="chip">${icon('broken')}<b>${s.brokenBank}</b> hearts</span><span class="chip">${icon('fcard')}<b>${FORGE_CARDS.reduce((a, k) => a + ((s.inv && s.inv[k]) || 0), 0)}</b> forge cards</span><span class="chip"><i class="coin"></i><b>${s.syn}</b> SYN</span></div>
      <nav class="tabs">${tabs}</nav><div class="forge">${body}</div><div id="fgMsg" class="codemsg"></div>
      <footer class="pf"><span></span><button class="btn sm primary" id="fgBack">${icon('check')}Close</button></footer>`, () => close(), 'wide forgepanel');
    const P = document.getElementById('panel');
    P.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { Audio.sfx('ui'); tab = b.dataset.tab; sel = null; slots = []; draw(); });
    P.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const [type, id] = b.dataset.t.split(':'); sel = targets(s).find(t => t.type === type && t.id === id); slots = []; Audio.sfx('ui'); draw(); });
    P.querySelectorAll('[data-fc]').forEach(b => b.onclick = () => { const v = b.dataset.fc, k = v.slice(1); if (v[0] === '+') { if (slots.length < FORGE.maxCards) slots.push(k); } else { const i = slots.lastIndexOf(k); if (i >= 0) slots.splice(i, 1); } Audio.sfx('ui'); draw(); });
    P.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { useUnlock(g, b.dataset.use); draw(); });
    P.querySelectorAll('[data-sk]').forEach(b => b.onclick = () => { sk = sk === b.dataset.sk ? null : b.dataset.sk; Audio.sfx('ui'); draw(); });
    P.querySelectorAll('[data-put]').forEach(b => b.onclick = () => { const [key, i] = sk.split('|'); const r = socketStone(s, key, +i, b.dataset.put); if (r.ok) { Audio.sfx('uiOk'); UI.toast(`💎 ${STONES[b.dataset.put].name} socketed`); invalidate(); g.save && g.save(); } else Audio.sfx('warn'); sk = null; draw(); });
    P.querySelectorAll('[data-pull]').forEach(b => b.onclick = () => { const [key, i] = b.dataset.pull.split('|'); const r = unsocketStone(s, key, +i); if (r.ok) { Audio.sfx('uiOk'); UI.toast(`${STONES[r.id].name} is back in your bag`); invalidate(); g.save && g.save(); } else { Audio.sfx('warn'); UI.toast(r.err === 'hearts' ? `Taking a stone out costs ${UNSOCKET_HEARTS} broken hearts` : 'Empty socket'); } sk = null; draw(); });
    P.querySelectorAll('[data-rep]').forEach(b => b.onclick = () => { const [k, pay] = b.dataset.rep.split('|'); g.repairAt && g.repairAt(k, pay, 'forge'); draw(); });
    const cl = document.getElementById('fgCls'); if (cl) cl.onclick = () => { close(); openClassChoice(g); };
    const go = document.getElementById('fgGo'); if (go) go.onclick = () => { const t = targets(s).find(x => x.type === sel.type && x.id === sel.id); const r = forgeAttempt(g, t, slots.slice()); slots = [];
      if (r.err) { Audio.sfx('warn'); draw(); return; }
      sel = targets(s).find(x => x.type === t.type && x.id === t.id); draw();
      const m = document.getElementById('fgMsg'); m.className = 'codemsg ' + (r.ok ? 'ok' : 'no');
      m.innerHTML = r.ok ? `✔ FORGED! ${t.name} is now Lv ${t.lv + 1}.${r.extra && r.extra.k ? ` Bonus: +${r.extra.v} ${STAT_LABEL[r.extra.k]}.` : ''}${r.extra && r.extra.aff ? ` New attribute: ${CARD_AFFIX[r.extra.aff].name} (${CARD_AFFIX[r.extra.aff].desc}).` : ''}` : `✖ The forge cooled too fast (${r.chance}% chance). ${t.name} stays Lv ${t.lv}. The hearts and forge cards are spent.`;
      Audio.sfx(r.ok ? 'levelup' : 'bonk'); if (r.ok && g.player) FX.burst(g.player.pos.add(V3(0, 1.2, 0)), '#ffcf5a', 40); UI.updateHud(); };
    document.getElementById('fgBack').onclick = () => close();
    const bench = P.querySelector('.bench'); if (bench && sel) bench.scrollIntoView({ block: 'nearest' });   // phones: the bench sits below the tiles
  };
  const close = () => { UI.closeModal(); g.resume ? g.resume() : (g.paused = false); };
  draw(); g.emit && g.emit('forgeOpen');
}

const invalidate = () => { try { window.__rthChar && window.__rthChar.invalidate(); } catch (e) {} };
const KEYNAME = (s, k) => k === 'hoodie' ? GEAR.hoodie.name : k === 'aviators' ? GEAR.aviators.name : (WEAPONS[k.slice(2)] || {}).name || k;
// the Stones tab: every worn item with its sockets; pick a socket, then a stone from the bag (or take one out)
function stonesTab(g, sk) { const s = g.s; const owned = Object.keys(STONES).filter(id => s.inv && s.inv[sid(id)] > 0);
  const st = window.__rthChar ? window.__rthChar.charStats() : null;
  const rows = wornKeys(s).map(k => { const n = socketCount(s, k); const a = sockets(s, k);
    return `<div class="item"><div class="nm"><b>${KEYNAME(s, k)} · ${n} socket${n === 1 ? '' : 's'}</b><div class="sockets">${a.slice(0, n).map((id, i) => `<button class="sock ${id ? 'full' : ''} ${sk === k + '|' + i ? 'active' : ''}" data-sk="${k}|${i}" title="${id ? STONES[id].name + ': ' + STONES[id].desc : 'Empty socket'}">${id ? `<i class="gem" style="background:${STONES[id].col}"></i><small>${STONES[id].name}</small>` : '<small>empty</small>'}</button>${id ? `<button class="btn sm ghost" data-pull="${k}|${i}" ${s.brokenBank < UNSOCKET_HEARTS ? 'disabled' : ''}>Take out (${UNSOCKET_HEARTS} 💔)</button>` : ''}`).join('')}</div></div></div>`; }).join('');
  const pick = sk ? `<h3>Put a stone in: ${KEYNAME(s, sk.split('|')[0])}</h3><div class="list">${owned.length ? owned.map(id => `<div class="item"><div class="ic"><i class="gem" style="background:${STONES[id].col}"></i></div><div class="nm"><b>${STONES[id].name} × ${s.inv[sid(id)]}</b><small>${STONES[id].desc}${fmtStats(STONES[id].stats) ? ' · ' + fmtStats(STONES[id].stats) : ''}</small></div><button class="btn sm primary" data-put="${id}">Socket</button></div>`).join('') : '<p class="muted">No stones in your bag. Autumn sells some; quests and exploring give the rarer ones.</p>'}</div>` : '';
  return `<p class="muted">Only what you wear counts: the hoodie, the aviators and the weapon in your hand. Socketing is free; taking a stone out costs ${UNSOCKET_HEARTS} broken hearts and gives it back.</p><div class="list">${rows}</div>${pick}${st ? `<div class="note-card"><p><b>Your bonus stats now:</b> ${fmtStats(st) || 'none yet'}</p></div>` : ''}`; }

// ---------------- block: per-frame state + the shield bubble (one shared mesh, never re-created) ----------------
let bubble = null;
export function blockTick(g, held) {
  const p = g.player; const on = !!held && !p.frozen && !g.catPlay && !p.swimming && !g.cut; g.blocking = on;
  const shield = (g.shieldT || 0) > 0 || !!(p.statMods && p.statMods.block), vis = on || shield;
  if (!bubble && vis) { const sc = p.a.pivot.getScene(); bubble = B.MeshBuilder.CreateSphere('blockBubble', { diameter: 2.1, segments: 10 }, sc);
    const m = new B.StandardMaterial('blockBubbleM', sc); m.diffuseColor = new B.Color3(0, 0, 0); m.specularColor = new B.Color3(0, 0, 0); m.emissiveColor = new B.Color3(0.25, 0.75, 1); m.alpha = 0.18; m.backFaceCulling = false; m.disableLighting = true;
    bubble.material = m; bubble.isPickable = false; bubble.parent = p.a.pivot; bubble.position.y = 0.95; bubble.metadata = { global: true }; }
  if (!bubble) return; if (bubble.isDisposed()) { bubble = null; return; }
  if (on && !g._blkPrev) VFX.shield(p, bubble); g._blkPrev = on;   // shield flash on raising BLOCK (owner log 153); a blocked hit flashes too (game.js 'block' event)
  if (bubble.isEnabled() !== vis) bubble.setEnabled(vis);
  if (vis && bubble._mode !== (on ? 1 : 2)) { bubble._mode = on ? 1 : 2; if (on) bubble.material.emissiveColor.set(0.25, 0.75, 1); else bubble.material.emissiveColor.set(1, 0.85, 0.35); }
}
