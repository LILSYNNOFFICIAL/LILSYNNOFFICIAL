// NPC QUESTS (owner 2026-12-09 #4 #5): quest givers in the land, tied to each realm's story and lesson. Optional: never needed to
// finish a level (the required level quests in quests.js are unchanged). Quest CHAINS (each step unlocks the next), FETCH quests
// that need items only certain mobs drop, and a one-per-visit BOUNTY on every level for grinding. Rewards are cards: forge cards,
// unlock cards (attacks, gear, a weapon, permanent boosts), plus XP, SYN and hearts. Added 2026-12-09 by Hark.
// Givers are the README's own people (4.10): the Wanderer in training, and each realm's traveler (Rosa, Dez, Pip, Marisol, Theo,
// Iris, Noor, Vega, the Mirror Child). Their quest lines are PROPOSED wording (no new lore): owner can rewrite CHAIN_TEXT below.
// Save: s.npcq = { step: { train: 0, r1: 0, ... }, act: { <chain>: { kind, mob, item, need, n0 } }, bounty: { <level>: visitId } }
import { G, glowMat } from './gfx.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { FX, makeHooded } from './entities.js';
import { REALMS } from './levels-data.js';
import { addItem, takeItem, itemName, ITEM_CARDS } from './cards.js';
import { rollQuestBonus, bonusText } from './logan.js';   // README 218: variable rewards (stones are occasional)
const plural = w => /(s|x|ch|sh)$/.test(String(w || '')) ? w + 'es' : w + 's';   // README 221: 'moss' -> 'mosses' (was 'mosss')
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

// rewards per chain step (PROPOSED). Each realm: 1 hunt -> 2 fetch -> 3 fetch -> 4 hunt (the realm's lesson)
const R = (cards, xp, syn) => ({ cards, xp, syn });
export const CHAINS = {
  train: { who: 'THE WANDERER', steps: [
    { kind: 'fetch', mob: 'gloomling', n: 3, item: 'q_wisp', label: 'gloom wisp', rew: R(['forge_minor', 'forge_minor'], 10, 2) },
    { kind: 'hunt', mob: 'gloomling', n: 5, rew: R(['unlock_kindword'], 12, 2) }] },
};
const REALM_REW = [
  [['forge_minor', 'forge_minor'], ['unlock_drumblast'], ['unlock_aviators'], ['forge_perfect', 'unlock_patience']],
  [['forge_minor', 'forge_minor'], ['unlock_pianostrike'], ['unlock_crystalbow'], ['forge_perfect', 'unlock_heart']],
  [['forge_minor', 'forge_major'], ['unlock_harmony'], ['unlock_mana'], ['forge_perfect', 'forge_major']],
  [['forge_major'], ['unlock_notestorm'], ['unlock_heart'], ['forge_perfect', 'unlock_mana']],
  [['forge_major'], ['unlock_energyburst'], ['forge_major', 'forge_major'], ['forge_perfect', 'unlock_heart']],
  [['forge_major', 'forge_minor'], ['unlock_mana'], ['unlock_heart'], ['forge_perfect', 'forge_perfect']],
  [['forge_major', 'forge_major'], ['unlock_heart'], ['forge_perfect'], ['forge_perfect', 'unlock_mana']],
  [['forge_major', 'forge_major'], ['forge_perfect'], ['unlock_heart'], ['forge_perfect', 'forge_perfect']],
  [['forge_perfect'], ['forge_perfect', 'forge_major'], ['unlock_heart'], ['forge_perfect', 'forge_perfect', 'forge_perfect']],
];
// realm chains are built from the realm data so the giver, the lost thing and the lesson stay the README's
function realmChain(r) { const RR = REALMS[r - 1]; const [who, what] = RR.traveler; const rw = REALM_REW[r - 1];
  return { who: who.toUpperCase(), what, realm: RR, steps: [
    { kind: 'hunt', mobIdx: 0, n: 4 + r, rew: R(rw[0], 15 * r, 2 + r) },
    { kind: 'fetch', mobIdx: 1, n: 3, item: 'q_' + r + 'a', label: what.replace(/s$/, ''), rew: R(rw[1], 20 * r, 3 + r) },
    { kind: 'fetch', mobIdx: -1, n: 4, item: 'q_' + r + 'b', label: what.replace(/s$/, ''), rew: R(rw[2], 25 * r, 4 + r) },
    { kind: 'hunt', mobIdx: -1, n: 6 + r, rew: R(rw[3], 40 * r, 6 + r) }] }; }
export function chainOf(key) { return CHAINS[key] || (CHAINS[key] = realmChain(+key.slice(1))); }
// PROPOSED quest lines (instructions + the realm lesson; no new lore)
function lines(C, key, k, mob, st) {
  const lesson = C.realm ? C.realm.lessons[k % C.realm.lessons.length] : 'Patience remembers what anger forgets.';
  if (key === 'train') return [
    [`Before you go: the little shadows at the practice range carry gloom wisps. Bring me ${st.n}, and I'll show you what they're good for.`, 'Thank you. These turn into luck at a forge. Take these Forge Cards.'],
    [`One more lesson. Clear ${st.n} practice shadows at the range. Calmly.`, 'Calm hands. Here: a card for kind words. You will need it.']][k];
  const M = mob.replace(/^./, c => c.toUpperCase());
  return [
    [`Oh! A kind face. The ${M.toLowerCase()}s here have been stealing from travelers. Chase off ${st.n} of them for me?`, `You did it. "${lesson}" Take these.`],
    [`The ${M.toLowerCase()}s took some of my ${C.what}. If you bring back ${st.n}, I'll give you something I've been saving.`, `You came back. People don't always come back. Thank you, truly.`],
    [`There are more. The ${M.toLowerCase()}s further in have ${st.n} of my ${C.what}. Please.`, 'All of them. I could cry. Here, this is yours now.'],
    [`Last thing. Clear ${st.n} ${M.toLowerCase()}s so nobody else gets hurt on this road. "${lesson}"`, 'The road is quiet again. You are not who you were when you came in.']][k];
}

function st8(s) { s.npcq = s.npcq || { step: {}, act: {}, bounty: {} }; s.npcq.step = s.npcq.step || {}; s.npcq.act = s.npcq.act || {}; s.npcq.bounty = s.npcq.bounty || {}; return s.npcq; }
// README 218 (OWNER DIRECTIVE D10): on top of the fixed reward, each hand-in rolls a variable bonus: 30% an equipment stone (last step of a
// chain: 60%, epic stones possible), 25% a buff card / Health Pack. Not every quest gives a stone. Hark design, owner may change.
function give(g, rew, bonusOpts) { const s = g.s; for (const c of rew.cards) addItem(s, c); if (rew.syn) s.syn += rew.syn; if (rew.xp) g.addXP(rew.xp);
  const bonus = rollQuestBonus(s, bonusOpts || {}); const bt = bonusText(bonus); g.emit && g.emit('questReward', { rew, bonus });
  Audio.sfx('chest'); FX.burst(g.player.pos.add(V3(0, 1.4, 0)), '#ffd36a', 36); UI.toast(`✦ ${rew.cards.map(itemName).join(' · ')}${rew.syn ? ` · +${rew.syn} SYN` : ''}${bt ? ' · ' + bt : ''} (forge / sockets at Logan)`, 4600); g.save(); return bonus; }
const itemLabel = {}; export function questItemName(id) { return itemLabel[id] || id; }

// install the quest givers for the world that just loaded. ctx: { key: 'train' | 'r<realm>', pos, w, mobs, levelN, giverMesh }
export function installNpcQuests(g, ctx) {
  const s = g.s, Q = st8(s), key = ctx.key, C = chainOf(key), w = ctx.w; g.questItemName = questItemName;
  const mobFor = st => st.mob || (ctx.mobs.length ? ctx.mobs[(st.mobIdx < 0 ? ctx.mobs.length + st.mobIdx : st.mobIdx) % ctx.mobs.length] : 'gloomling');
  const offs = []; g.questDrops = [];
  const refreshDrops = () => { g.questDrops = []; const a = Q.act[key]; if (a && a.kind === 'fetch') { itemLabel[a.item] = a.label; g.questDrops.push({ mob: a.mob, item: a.item, label: a.label, want: () => ((s.inv && s.inv[a.item]) || 0) < a.need }); } };
  refreshDrops();
  offs.push(g.on('defeat', e => { const a = Q.act[key]; if (a && a.kind === 'hunt' && (a.mob === '*' || e.kind === a.mob) && a.have < a.need) { a.have++; if (a.have >= a.need) UI.toast(`✔ ${C.who}'s quest is ready to hand in`); }
    const b = g._bounty; if (b && !b.done) { b.have++; if (b.have >= b.need) { b.done = true; UI.toast('✔ Bounty done: talk to ' + C.who.toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase()) + ' for the reward'); } } }));
  offs.push(g.on('questItem', id => { const a = Q.act[key]; if (a && a.item === id && ((s.inv && s.inv[id]) || 0) >= a.need) UI.toast(`✔ You have all ${a.need} ${a.label}s: bring them back`); }));
  // a one-per-visit bounty on regular levels (grinding): defeat N shadows -> 5 hearts + a chance at a forge card
  if (ctx.levelN >= 3) g._bounty = { need: 4 + Math.floor(ctx.levelN / 40), have: 0, done: false, paid: false, taken: false }; else g._bounty = null;
  w.disposers = w.disposers || []; w.disposers.push(() => { offs.forEach(f => f()); g.questDrops = []; g._bounty = null; });

  const talk = () => {
    const step = Q.step[key] || 0, a = Q.act[key];
    if (a) { const st = C.steps[step]; const ok = a.kind === 'hunt' ? a.have >= a.need : ((s.inv && s.inv[a.item]) || 0) >= a.need;
      const L = lines(C, key, step, a.mob, st);
      if (ok) { if (a.kind === 'fetch') takeItem(s, a.item, a.need); delete Q.act[key]; Q.step[key] = step + 1; refreshDrops(); UI.say(C.who, L[1], () => { give(g, st.rew, step === C.steps.length - 1 ? { stoneChance: 0.6, tierMax: 3 } : {}); if (C.steps[step + 1]) UI.say(C.who, 'When you are ready, I have one more thing to ask.'); }); }
      else UI.say(C.who, a.kind === 'hunt' ? `${a.have} / ${a.need}. Take your time.` : `${(s.inv && s.inv[a.item]) || 0} / ${a.need} ${a.label}s. The ${a.mob}s carry them.`);
      return true; }
    const b = g._bounty; if (b && b.done && !b.paid) { b.paid = true; s.brokenBank += 5; if (Math.random() < 0.35) addItem(s, 'forge_minor'); { const bb = rollQuestBonus(s, { stoneChance: 0.15, itemChance: 0.1 }); const t = bonusText(bb); if (t) setTimeout(() => UI.toast('✦ Bounty bonus: ' + t, 3200), 900); } Audio.sfx('coin'); UI.say(C.who, 'You cleared the road. Here: five hearts for the forge.'); UI.toast('+5 💔 bounty' + ''); g.save(); return true; }
    if (step >= C.steps.length) { if (b && !b.taken) { b.taken = true; UI.say(C.who, `Bounty: the shadows keep coming back here. Defeat ${b.need} and I'll pay you in hearts for the forge.`); return true; }
      UI.say(C.who, C.realm ? `"${C.realm.lessons[0]}"` : 'Help the travelers out there. Most of them just want to be heard for one minute.'); return true; }
    const st = C.steps[step]; const mob = mobFor(st); const L = lines(C, key, step, mob, st);
    UI.say(C.who, L[0], () => { Q.act[key] = { kind: st.kind, mob, item: st.item, label: st.label, need: st.n, have: 0 }; if (st.item) itemLabel[st.item] = st.label; refreshDrops(); UI.toast(`Quest: ${st.kind === 'hunt' ? `defeat ${st.n} ${plural(mob)}` : `bring ${st.n} ${plural(st.label)} (the ${mob}s drop them)`}`, 3600); g.save();
      if (b && !b.taken) { b.taken = true; } });
    return true;
  };
  // the giver (training reuses the Wanderer the story already placed)
  if (ctx.pos) { const P = ctx.pos, H = w.groundAt(P.x, P.z);
    const tv = makeHooded('questgiver', '#4a3a5a', { staff: true }); tv.root.position.set(P.x, H, P.z); tv.root.rotation.y = Math.PI; tv.root.parent = w.root; w.addCircle && w.addCircle(P.x, P.z, 0.45);
    const mark = B.MeshBuilder.CreatePlane('npcqMark', { size: 0.55 }, G.scene); mark.billboardMode = 7; mark.position.set(P.x, H + 2.4, P.z); mark.parent = w.root; mark.material = glowMat('npcqMark', '#7affd0', 1.8); mark.isPickable = false;
    w.updaters.push((dt, t) => { mark.position.y = H + 2.4 + Math.sin(t * 2) * 0.08; const done = (Q.step[key] || 0) >= C.steps.length && !(g._bounty && !g._bounty.paid); if (mark.isEnabled() === done) mark.setEnabled(!done); });
    const nm = C.who.toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase());
    const ready = () => { const a = Q.act[key]; if (!a) return null; if (a.kind === 'fetch' && ((s.inv && s.inv[a.item]) || 0) >= a.need) return 'give'; if (a.kind === 'hunt' && a.have >= a.need) return 'turnin'; return null; };
    // README 218 (OWNER DIRECTIVE D19 D20): the action button reads GIVE when you carry what this NPC asked for, and hands it over
    g.addInteract('npcq', P, `Talk to ${nm}`, () => { g.emit('npcTalk', 'npcq'); const r = ready(); if (r === 'give') g.emit('handoff', { to: key, item: Q.act[key].item, n: Q.act[key].need }); talk(); }, { verb: () => ready() === 'give' ? 'Give' : ready() === 'turnin' ? 'Turn in' : 'Talk', labelFn: () => { const a = Q.act[key]; const r = ready(); return r === 'give' ? `Give ${a.need} ${a.label}s to ${nm}` : r === 'turnin' ? `Tell ${nm} it is done` : `Talk to ${nm}`; }, r: 2.6 });
    g.mmPoints = g.mmPoints || []; g.mmPoints.push({ pos: P, col: '#7affd0', r: 3.5 }); }
  return { talk };
}
// journal lines for active NPC quests
export function npcQuestLines(g) { const s = g.s; if (!s || !s.npcq) return []; const out = [];
  for (const [k, a] of Object.entries(s.npcq.act || {})) { const C = chainOf(k); const have = a.kind === 'hunt' ? a.have : ((s.inv && s.inv[a.item]) || 0);
    out.push({ t: `${C.who.toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase())}: ${a.kind === 'hunt' ? `defeat ${a.need} ${plural(a.mob)}` : `bring ${a.need} ${plural(a.label)}`}`, d: `${Math.min(have, a.need)} / ${a.need} · optional side quest (${k === 'train' ? 'training' : 'Realm ' + k.slice(1)})` }); }
  return out; }
