// QUESTS (owner 2026-12-09 1:49 AM PT: "in training have there be quests he needs to do to pass the level ... also for every level have
// there be quests you gotta do in order to pass the level"). Added 2026-12-09 by Hark.
//  - One quest tracker HUD for everything (top-left, under the minimap): quest name, a checklist, the key/button prompt for the current
//    step and the distance to the gold marker (the gold arrow at his feet + the gold beam on the objective + the minimap dot).
//  - Training (Level 0): the lessons are grouped into 12 required quests (TRAINING_QUESTS). Shadow Man opens every quest with a short
//    cutscene line and walks to every objective. The portal stays sealed until every required quest is done.
//  - Levels 3-369: each level has its goal plus 1-2 extra required objectives, picked deterministically from the level number
//    (defeat N shadows, touch the landmark obelisk, find the lost memory shard, talk to the Merchant, open the chest). The exit portal
//    opens only when all are done. Saved per level in s.lvl.q[n].
import { G, glowMat } from './gfx.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { FX } from './entities.js';
import { Store } from './save.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

// ---------------- the tracker HUD ----------------
let lastHtml = '';
export function questTracker({ head, title, steps = [], hint = '', dist = null }) {
  const el = document.getElementById('objective'); if (!el) return;
  // owner 2026-12-10: after "Clear completed" in the Journal, finished lines leave the tracker (progress is kept)
  const sv = UI.game && UI.game.s; if (sv && sv.qHideDone) steps = steps.filter(st => st.state !== 'done');
  const li = steps.map(st => `<li class="${st.state}">${st.state === 'done' ? '✔' : st.state === 'cur' ? '▸' : '○'} <span>${st.t}</span>${st.prog ? ` <em>${st.prog}</em>` : ''}${st.sub ? `<ul>${st.sub.map(x => `<li class="${x.state}">${x.state === 'done' ? '✔' : x.state === 'cur' ? '▸' : '○'} ${x.t}${x.keys && x.state === 'cur' ? ` <span class="qk">${x.keys}</span>` : ''}</li>`).join('')}</ul>` : ''}</li>`).join('');
  const html = `<b>${head}</b><div class="qt">${title}${dist != null && dist > 3 ? ` <small class="qd">◆ ${Math.round(dist)} m</small>` : ''}</div><ul class="ql">${li}</ul>${hint ? `<div class="qh">${hint}</div>` : ''}`;
  if (html !== lastHtml) { el.innerHTML = html; lastHtml = html; UI.fitTracker && UI.fitTracker(); }
  UI._obj = null; // plain objective() refresh must not overwrite the tracker
}
export function clearTracker() { lastHtml = ''; }

// ---------------- training: 12 required quests ----------------
// Shadow Man's quest lines are instructions only (PROPOSED wording, owner can change them in README "Training quests").
export const TRAINING_QUESTS = [
  { id: 'q1', title: 'Make It Right', lessons: ['move', 'bow'] },
  { id: 'q2', title: 'Shadow Man Shows You the Controls', intro: 'Before anything else, your hands have to learn what your heart wants. I will show you every control. Do each one once.', lessons: ['controls'] },
  { id: 'q3', title: 'Home Truths', intro: 'This house has things to tell you. Read. Open. Look closer.', lessons: ['letter', 'secret', 'chest', 'well'] },
  { id: 'q4', title: 'Body and Balance', intro: 'Now your body. Jump, climb, crawl, swim. Every way through is a way back to her.', lessons: ['jump', 'climb', 'crawl', 'swim'] },
  { id: 'q5', title: 'Pieces of Her', intro: 'She left pieces of herself everywhere. Pick them up. Listen to whoever you meet.', lessons: ['hearts', 'cat', 'talk', 'journal'] },
  { id: 'q6', title: 'Patience', intro: 'Some things only open slowly. Let them.', lessons: ['puzzle', 'checkpoint', 'pause'] },
  { id: 'q7', title: 'Music Is How You Fight', intro: 'Shadows feed on unkind words. Your music is the answer. Follow me to the ring.', lessons: ['strike', 'headbutt', 'hotbar', 'bells', 'wand', 'lockdodge', 'combat'] },
  { id: 'q8', title: 'Ready for the Road', intro: 'Mend yourself. Trade. Choose what you carry.', lessons: ['mana', 'health', 'trade', 'equip'] },
  { id: 'q9', title: 'Target Practice', intro: 'Out east, past the rock, there is a practice range. Small shadows gather there. Come. Learn your aim.', lessons: ['range', 'rangeMobs'] },
  { id: 'q10', title: 'What Lies Beneath', intro: 'The pool goes deeper than it looks. So do you. Dive. I will follow you down.', lessons: ['dive', 'cavern', 'bolt'] },
  { id: 'q11', title: 'Storm Practice', intro: 'Now take the storm up into the light. The range is waiting.', lessons: ['rangeBolt'] },
  { id: 'q12', title: 'The Portal', intro: "The portal won't open for you yet. Find what is yours, then walk her there.", lessons: ['cello', 'portal'] },
];
// Her mode (YELLOW DRESS, Store.rosie) quest text (README 170, Hark design, owner may change): same lessons, told from her side, spoken by
// The Keeper (README 4.6: he knows about the girl in the yellow dress). Lesson mechanics are unchanged.
export const HER_QUESTS = {
  q1: { title: 'The Bow He Kept', intro: '' },
  q2: { title: 'The Keeper Shows You the Way', intro: 'You left in a hurry, child. Before you go anywhere, let your hands learn the road. Every control, once.' },
  q3: { title: 'His House, His Truths', intro: 'This is his house. He hid what he could not say. Read it. Open it. You are allowed to look.' },
  q4: { title: 'Your Own Two Feet', intro: 'Jump, climb, crawl, swim. You were never as fragile as he made you feel.' },
  q5: { title: 'Pieces of Him', intro: 'He left pieces of himself too. Pick them up. Some of them are sorry.' },
  q6: { title: 'Patience, Again', intro: 'You have waited for him before. This time, wait for yourself.' },
  q7: { title: 'Your Magic Is Yours', intro: 'Your voice was always the stronger spell. Do not make it smaller for anyone. To the ring.' },
  q8: { title: 'Pack for the Road', intro: 'Mend yourself first. Then trade. Carry only what is kind to you.' },
  q9: { title: 'Aim True', intro: 'East, past the rock, the shadows gather to practise. So will you.' },
  q10: { title: 'Deeper Than It Looks', intro: 'The pool goes deep. So does what you feel. Dive. I will light the way.' },
  q11: { title: 'Call the Storm', intro: 'Take the storm up into the light. You were the thunder all along.' },
  q12: { title: 'The Portal, From the Other Side', intro: 'The portal pulled you once. This time you choose to walk through it.' },
};
if (Store.rosie) for (const Q of TRAINING_QUESTS) { const H = HER_QUESTS[Q.id]; if (H) { Q.title = H.title; if (Q.intro && H.intro) Q.intro = H.intro; Q.speaker = 'THE KEEPER'; } }
export function questOfLesson(id) { const i = TRAINING_QUESTS.findIndex(q => q.lessons.includes(id)); return i < 0 ? null : { q: TRAINING_QUESTS[i], i }; }
// lessons that older saves may have skipped past (inserted 2026-12-09): every one must be done before the portal
export const NEW_REQUIRED = [['range', 'rangeDone'], ['rangeMobs', 'rangeMobsDone'], ['dive', 'caveFound'], ['cavern', 'lightning'], ['bolt', 'boltDone'], ['rangeBolt', 'rangeBoltDone']];
export function trainingQuestsDone(story) {
  const list = story.list || []; const pi = list.findIndex(l => l.id === 'portal');
  const flags = story.g.s.flags; if (flags.allQuests) return true;
  return story.idx >= pi && NEW_REQUIRED.every(([, f]) => flags[f]);
}

// ---------------- per-level required quests ----------------
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function levelQuestPlan(L, fighters) {
  if (L.secret) return [];
  if (L.kind !== 'level') return ['obelisk'];
  const r = rng(L.n * 131 + 7); const pool = ['obelisk', 'relic', 'merchant', 'chest'];
  if (fighters >= 2 && L.obj !== 'camps' && L.obj !== 'wisps') pool.push('defeat', 'defeat');
  const pick = []; const want = 1 + (L.n % 3 === 0 || L.n % 5 === 0 ? 1 : 0) + (r() < 0.35 ? 1 : 0) > 1 ? 2 : 1;
  while (pick.length < want && pool.length) { const k = pool.splice(Math.floor(r() * pool.length), 1)[0]; if (!pick.includes(k)) pick.push(k); }
  return pick;
}
export function setupLevelQuests(g, L, w, P, S) {
  const n = L.n; S.q = S.q || {}; const st = S.q[n] = S.q[n] || {}; const done = !!S.done[n];
  const fighters = g.enemies.filter(e => e.alive && !e.passive).length; const plan = levelQuestPlan(L, fighters);
  const qs = [{ id: 'goal', t: () => L.objText, done: () => !!(w.goal && w.goal.met), prog: () => (w.goal && !w.goal.met ? w.goal.progress() : '') }];
  const mark = id => { if (st[id]) return; st[id] = 1; Audio.sfx('uiOk'); UI.toast('✔ ' + qs.find(q => q.id === id).t()); g.save(); };
  const offs = [];
  for (const k of plan) {
    if (k === 'defeat') { const need = Math.max(2, Math.min(fighters, 3 + Math.floor(L.i / 12))); let c = 0; offs.push(g.on('defeat', () => { c++; if (c >= need) mark('defeat'); }));
      qs.push({ id: 'defeat', t: () => `Defeat ${need} shadows`, done: () => done || !!st.defeat, prog: () => st.defeat ? '' : `${Math.min(c, need)} / ${need}` }); }
    if (k === 'obelisk') { offs.push(g.on('obelisk', () => mark('obelisk'))); qs.push({ id: 'obelisk', t: () => 'Touch the landmark obelisk', done: () => done || !!st.obelisk, marker: () => P.obelisk }); }
    if (k === 'merchant') { offs.push(g.on('npcTalk', who => { if (who === 'merchant') mark('merchant'); })); qs.push({ id: 'merchant', t: () => 'Talk to the Merchant', done: () => done || !!st.merchant, marker: () => P.merchant }); }
    if (k === 'chest') { offs.push(g.on('levelChest', () => mark('chest'))); qs.push({ id: 'chest', t: () => 'Open the hidden chest', done: () => done || !!st.chest || !!S['chest' + n], marker: () => P.chest }); }
    if (k === 'relic') { const rr = rng(n * 977); const base = (P.pocket || P.hub).add(V3((rr() - 0.5) * 8, 0, 4 + rr() * 4)); const y = w.groundAt(base.x, base.z);
      const pos = V3(base.x, y + 0.9, base.z);
      if (!done && !st.relic) { const m = B.MeshBuilder.CreatePolyhedron('memoryShard', { type: 1, size: 0.28 }, G.scene); m.scaling.y = 1.6; m.position.copyFrom(pos); m.material = glowMat('memoryShardM', L.R && L.R.accent ? L.R.accent : '#ffd36a', 2); m.parent = w.root; m.metadata = { dynamic: true };
        w.updaters.push((dt, t) => { if (!m.isEnabled()) return; m.rotation.y += dt * 1.6; m.position.y = pos.y + Math.sin(t * 2) * 0.12; const p = g.player.pos; if (Math.hypot(p.x - pos.x, p.z - pos.z) < 1.2 && Math.abs(p.y + 0.9 - pos.y) < 2) { m.setEnabled(false); FX.burst(pos, '#ffe9a0', 26, { up: 1 }); Audio.sfx('pickup'); mark('relic'); g.addXP(4); } }); }
      qs.push({ id: 'relic', t: () => 'Find the lost memory shard', done: () => done || !!st.relic, marker: () => pos }); }
  }
  w.disposers = w.disposers || []; w.disposers.push(() => offs.forEach(f => f()));
  w.quests = qs; return qs;
}
export function levelQuestsDone(w) { return !w.quests || w.quests.every(q => q.done()); }
export function renderLevelTracker(g, L, head) {
  const w = g.world; const qs = w.quests || []; const cur = qs.find(q => !q.done());
  const steps = qs.map(q => ({ t: q.t(), state: q.done() ? 'done' : q === cur ? 'cur' : 'todo', prog: q.done() ? '' : q.prog ? q.prog() : '' }));
  const all = !cur; const title = all ? 'Every quest done: the exit portal is open' : `Required quests ${qs.filter(q => q.done()).length} / ${qs.length}`;
  questTracker({ head, title, steps, hint: all ? 'Step through the exit portal (broken hearts are optional).' : '', dist: g.markerDist });
  return cur;
}
