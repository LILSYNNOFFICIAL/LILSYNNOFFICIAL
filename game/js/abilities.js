// ROAD TO HER · CLASS + LEVEL ABILITY TABLES, CLASS RANKS + SPECIALIZATION (README 217, OWNER DIRECTIVE 2026-12-27 D11 D12 D13;
// Grand Fantasia style, Hark design, owner may change: every name / level / number is in docs/DESIGN_DECISIONS_2026-12-27.md).
// - Before a class (Lv 1-9) everyone learns the BASE table: Lv 2, 4, 6, 8.
// - Lv 10: choose a class (js/progression.js, unchanged). Each class learns its own table: Lv 10 / 20 (progression.js), 30 / 40
//   (arsenal.js), and now 50 / 60 / 75 (here). Later abilities hit harder than earlier ones.
// - Lv 40: choose a SPECIALIZATION of your class (two per class) = Rank II; Lv 70 = Rank III (the specialization's stats doubled).
//   Ranks / specializations add real stats through the stat layer (charhooks addStatSource).
// - Unlocking NEVER removes an older card: new ones go into an empty bar slot if there is one, else wait in Gear / the backpack, and
//   the player picks what stays equipped (Gear screen, js/gearscreen.js). Data: s.cards, s.spec, s.newCards (unseen badge list).
import { UI, CARDS } from './ui.js';
import { CARD_ICON } from './icons.js';
import { Audio } from './audio.js';
import { CLASSES, CLASS_LEVEL } from './progression.js';
import { giveCard } from './cards.js';
import { addStatSource, invalidateStats } from './charhooks.js';
import { fmtStats } from './charmods.js';

const NEW = {
  // base table (no class yet)
  riffjab:   { ic: '🎸', name: 'Riff Jab', desc: 'A quick note at your target, ×1.8', cd: 4, atk: 'shot', mult: 1.8 },
  stompbeat: { ic: '🥾', name: 'Stomp Beat', desc: 'Area 3.5 m, ×1.5', cd: 7, atk: 'area', r: 3.5, mult: 1.5, color: '#ff9ad8' },
  twinnotes: { ic: '🎶', name: 'Twin Notes', desc: 'Two homing notes, ×1.4 each', cd: 6, atk: 'multi', n: 2, mult: 1.4 },
  powerchord:{ ic: '⚡', name: 'Power Chord', desc: 'A cone 4 m in front, ×2.0 (6 mana)', cd: 8, atk: 'cone', r: 4, mult: 2.0, mana: 6 },
  // class tables, Lv 50 / 60 / 75
  symphonyedge: { ic: '🗡️', name: 'Symphony Edge', desc: 'Bladesinger: a wide blade wave 5.5 m, ×3.2', cd: 9, atk: 'cone', r: 5.5, mult: 3.2, cls: 'bladesinger' },
  finaleblade:  { ic: '🌪️', name: 'Finale Blade', desc: 'Bladesinger: 360° storm 5 m, ×3.6 (15 mana)', cd: 14, atk: 'area', r: 5, mult: 3.6, mana: 15, color: '#ffd36a', cls: 'bladesinger' },
  cadenza:      { ic: '👑', name: 'Cadenza Storm', desc: 'Bladesinger: the last movement, 6.5 m, ×4.5 (20 mana)', cd: 22, atk: 'area', r: 6.5, mult: 4.5, mana: 20, color: '#fff08a', cls: 'bladesinger' },
  starfall:     { ic: '🌠', name: 'Starfall', desc: 'Starbow Ranger: stars rain on your target 6 m, ×3.2 (15 mana)', cd: 12, atk: 'area', r: 6, mult: 3.2, mana: 15, color: '#9ad8ff', atTarget: true, cls: 'ranger' },
  comettrail:   { ic: '☄️', name: 'Comet Trail', desc: 'Starbow Ranger: seven comets, ×2.2 each (20 mana)', cd: 14, atk: 'multi', n: 7, mult: 2.2, mana: 20, cls: 'ranger' },
  novashot:     { ic: '💥', name: 'Nova Shot', desc: 'Starbow Ranger: one arrow ×9 (25 mana)', cd: 18, atk: 'shot', mult: 9, mana: 25, cls: 'ranger' },
  grandfinale:  { ic: '🎆', name: 'Grand Finale', desc: 'Maestro: circle 7 m, ×3.4 (25 mana)', cd: 14, atk: 'area', r: 7, mult: 3.4, mana: 25, color: '#c86aff', cls: 'maestro' },
  timesig:      { ic: '⏸️', name: 'Time Signature', desc: 'Maestro: every foe nearby stops for 6 s (20 mana)', cd: 26, atk: 'calm', t: 6, mana: 20, cls: 'maestro' },
  opus:         { ic: '📜', name: 'Opus', desc: 'Maestro: ten homing notes, ×2 each (30 mana)', cd: 18, atk: 'multi', n: 10, mult: 2, mana: 30, cls: 'maestro' },
  wallofsound:  { ic: '🧱', name: 'Wall of Sound', desc: 'Echo Guardian: blocks every hit for 7 s', cd: 28, atk: 'shield', t: 7, cls: 'guardian' },
  subquake:     { ic: '🌋', name: 'Sub Quake', desc: 'Echo Guardian: slam 6 m, ×3, stuns 1.5 s', cd: 14, atk: 'area', r: 6, mult: 3, stun: 1.5, color: '#9a4dff', cls: 'guardian' },
  resonance:    { ic: '🔔', name: 'Resonance', desc: 'Echo Guardian: blocks every hit for 5 s, then returns it ×4.5 in 7 m', cd: 26, atk: 'counter', t: 5, r: 7, mult: 4.5, cls: 'guardian' },
};
Object.assign(CARDS, NEW);
Object.assign(CARD_ICON, { riffjab: 'note', stompbeat: 'shock', twinnotes: 'note', powerchord: 'sonic', symphonyedge: 'blade', finaleblade: 'shock', cadenza: 'blade', starfall: 'bow2', comettrail: 'bow2', novashot: 'bow2', grandfinale: 'sparkle', timesig: 'sparkle', opus: 'note', wallofsound: 'shield', subquake: 'bass', resonance: 'shield' });

export const BASE_TABLE = [[2, 'riffjab'], [4, 'stompbeat'], [6, 'twinnotes'], [8, 'powerchord']];
export const CLASS_TABLE = { bladesinger: [[50, 'symphonyedge'], [60, 'finaleblade'], [75, 'cadenza']], ranger: [[50, 'starfall'], [60, 'comettrail'], [75, 'novashot']],
  maestro: [[50, 'grandfinale'], [60, 'timesig'], [75, 'opus']], guardian: [[50, 'wallofsound'], [60, 'subquake'], [75, 'resonance']] };
// the full table per class, earliest first (Lv 10/20 progression.js, 30/40 arsenal.js, 50/60/75 here)
export function classTable(cls) { const C = CLASSES[cls]; if (!C) return []; const lv = [10, 20, 30, 40]; return C.cards.slice(0, 4).map((c, i) => [lv[i], c]).concat(CLASS_TABLE[cls] || []); }
export function abilityTable(s) { return BASE_TABLE.concat(s && s.cls ? classTable(s.cls) : []); }
export const SPEC_LEVEL = 40, RANK3_LEVEL = 70;
export const SPECS = {
  bladesinger: { blademaster: { name: 'Blademaster', stats: { atk: 8, crit: 4 }, desc: 'Pure steel: harder and more critical hits' }, spellblade: { name: 'Spellblade', stats: { mag: 10, mdef: 6 }, desc: 'Sword and spell: stronger cards, resists magic' } },
  ranger: { sharpshooter: { name: 'Sharpshooter', stats: { crit: 8, atk: 4 }, desc: 'Every arrow aimed: many more critical hits' }, windrunner: { name: 'Windrunner', stats: { spd: 10, dodge: 5 }, desc: 'Faster, and hard to hit' } },
  maestro: { virtuoso: { name: 'Virtuoso', stats: { mag: 12, cdr: 6 }, desc: 'Bigger spells, back sooner' }, conductor: { name: 'Conductor', stats: { mana: 30, mdef: 8 }, desc: 'Deep mana, resists magic' } },
  guardian: { bulwark: { name: 'Bulwark', stats: { def: 14, hp: 1 }, desc: 'A wall: much tougher, +1 max heart' }, warden: { name: 'Warden', stats: { mdef: 12, regen: 0.5 }, desc: 'Shrugs off spells and mends slowly' } },
};
export function rankOf(s) { if (!s || !s.cls) return 0; return s.level >= RANK3_LEVEL && s.spec ? 3 : s.spec ? 2 : 1; }
export function rankName(s) { const C = s && s.cls && CLASSES[s.cls]; if (!C) return 'No class yet'; const sp = s.spec && SPECS[s.cls] && SPECS[s.cls][s.spec]; return `${sp ? sp.name : C.name} · Rank ${['', 'I', 'II', 'III'][rankOf(s)]}`; }
export function specStats(s) { const sp = s && s.cls && s.spec && SPECS[s.cls] && SPECS[s.cls][s.spec]; if (!sp) return {}; const m = rankOf(s) >= 3 ? 2 : 1; const o = {}; for (const k in sp.stats) o[k] = sp.stats[k] * m; return o; }

// grant every ability the table allows at this level; returns the new ids (never removes any)
export function grantAbilities(s, silent) { const out = []; if (!s || !Array.isArray(s.cards)) return out;
  for (const [lv, c] of abilityTable(s)) if (s.level >= lv && CARDS[c] && !s.cards.includes(c)) { giveCard(s, c); out.push(c); }
  if (out.length) { s.newCards = Array.from(new Set([...(s.newCards || []), ...out])); if (!silent) for (const c of out) UI.toast(`✦ New ability: ${CARDS[c].name} · swap it onto your bar in Gear (your other cards stay)`, 4200); }
  return out; }
export function openSpecChoice(g) { const s = g.s; const T = s.cls && SPECS[s.cls]; if (!T || s.spec || UI.modalOpen()) return false; g.paused = true; let pick = null;
  const draw = () => { UI.openModal(`${UI.head('Specialize your class', 'star', `Level ${SPEC_LEVEL}: choose how your ${CLASSES[s.cls].name} grows. Rank II now, Rank III at Lv ${RANK3_LEVEL} (doubles it).`)}
      <div class="tiles clsgrid">${Object.entries(T).map(([k, S]) => `<button class="ctile cls ${pick === k ? 'active' : ''}" data-spec="${k}"><b>${S.name}</b><small>${S.desc}</small><small class="perk">${fmtStats(S.stats)}</small></button>`).join('')}</div>
      <footer class="pf"><button class="btn sm ghost" id="spLater">Decide later</button><button class="btn sm primary" id="spGo" ${pick ? '' : 'disabled'}>${pick ? 'Become a ' + T[pick].name : 'Pick one'}</button></footer>`, () => close(), 'wide');
    document.querySelectorAll('[data-spec]').forEach(b => b.onclick = () => { pick = b.dataset.spec; Audio.sfx('ui'); draw(); });
    document.getElementById('spGo').onclick = () => { if (!pick) return; s.spec = pick; invalidateStats(); Audio.sfx('levelup'); UI.toast(`✦ You are a ${T[pick].name} (Rank II)`, 3600); close(); g.save && g.save(); };
    document.getElementById('spLater').onclick = () => { close(); UI.toast('Specialize anytime from the Gear screen.', 3000); }; };
  const close = () => { UI.closeModal(); g.resume ? g.resume() : (g.paused = false); }; draw(); return true; }

let installed = false;
export function installAbilities(game) { if (installed || !game) return; installed = true; const g = game;
  addStatSource(gg => specStats(gg.s));
  const ax = g.addXP.bind(g); g.addXP = n => { const s = g.s, lv0 = s && s.level; ax(n); if (s && s.level !== lv0) check(g); };
  const check = (gg, silent) => { const s = gg.s; if (!s) return; const got = grantAbilities(s, silent); if (got.length) { try { window.__rthHB && window.__rthHB.render && window.__rthHB.render(true); } catch (e) {} try { UI.renderHotbar(); } catch (e) {} gg.save && gg.save(); }
    if (s.cls && !s.spec && s.level >= SPEC_LEVEL && !(s.flags && s.flags.specAsked) && !silent) { s.flags.specAsked = 1; const tryOpen = () => { if (gg.cut || UI.modalOpen() || UI.dialogVisible() || gg.state !== 'play') { setTimeout(tryOpen, 1500); return; } openSpecChoice(gg); }; setTimeout(tryOpen, 1500); } };
  // a class chosen later / an old save: check now and every few seconds (cheap)
  let lastS = null; const tick = () => { try { if (g.state === 'play' && g.s) { if (g.s !== lastS) { lastS = g.s; check(g, true); } else check(g); } } catch (e) {} setTimeout(tick, 2000); }; tick();
  window.__rthAbil = { grant: () => grantAbilities(g.s), table: () => abilityTable(g.s), rankName: () => rankName(g.s), openSpecChoice: () => openSpecChoice(g), specStats: () => specStats(g.s) };
}
export { CLASS_LEVEL };
