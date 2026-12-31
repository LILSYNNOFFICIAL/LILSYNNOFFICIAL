// ROAD TO HER · quest tracker on EVERY level + minimize, and the place tag (README 220, owner 2026-12-27 2:14 AM PT queue = OWNER DIRECTIVE
// list D21 D22; Hark design, owner may change).
// D21: levels 3-369 and training already draw a checklist (quests.js questTracker). Every other place used a one-line objective
//   (Realm 1 levels 1-2, Fresno / Christmas Tree Lane, the other secret worlds, the Pink Whale, the 5.5 worlds, the Cat quests): UI.objective
//   now draws the same checklist there: the objective as the current line, then your active NPC side quests and the level bounty.
//   Tap / click the tracker's header to minimize it to one line (▸) and again to bring it back (▾). Saved (settings: questMin).
// D22: the touch top stack (js/hudstack.js) puts the song bar right under the coins row; the street + time line takes the song bar's old spot.
//   Where there is no street name (everywhere but Fresno), a place tag shows the level / place name beside the time.
import { UI } from './ui.js';
import { Store } from './save.js';
import { npcQuestLines } from './npcquests.js';
const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function extraLines(g) { const out = []; try { for (const q of npcQuestLines(g)) out.push({ t: q.t, prog: (q.d || '').split(' · ')[0], state: 'open' }); } catch (e) {}
  const b = g && g._bounty; if (b && b.taken && !b.paid) out.push({ t: 'Bounty: defeat shadows', prog: `${Math.min(b.have, b.need)} / ${b.need}`, state: b.done ? 'done' : 'open' });
  return out; }
export function checklistHtml(head, text, extra) { const li = [`<li class="cur">▸ <span>${text}</span></li>`].concat(extra.map(x => `<li class="${x.state === 'done' ? 'done' : ''}">${x.state === 'done' ? '✔' : '○'} <span>${esc(x.t)}</span>${x.prog ? ` <em>${esc(x.prog)}</em>` : ''}</li>`)).join('');
  return `<b>${head}</b><ul class="ql">${li}</ul>`; }
export function placeName(g) { const s = g && g.s; if (!s) return ''; if (g._whaleHub) return 'The Pink Whale'; const L = g.world && g.world.levelSpec;
  if (L) return L.secret ? L.name : `${L.name} · Level ${L.n}`; if (s.area === 'realm1') return `Whispering Woods · Level ${(s.realm1 && s.realm1.level) || 1}`; if (s.area === 'meadow' || !s.trainingDone) return 'The Enchanted Meadow'; return ''; }

let installed = false;
export function installHudPlus(game) { if (installed || !game) return; installed = true; const g = game;
  const ob = UI.objective.bind(UI);
  UI.objective = function (text, sub = 'OBJECTIVE') { if (!text) return ob(text, sub); const el = document.getElementById('objective'); if (!el) return ob(text, sub);
    const html = checklistHtml(sub, text, extraLines(g)); if (el._h219 !== html || el.innerHTML.length < 10) { el.innerHTML = html; el._h219 = html; } this._obj = [text, sub]; this.fitTracker && this.fitTracker(); };
  const set = Store.settings || {}; const apply = () => document.body.classList.toggle('qmin', !!(Store.settings && Store.settings.questMin));
  apply();
  const el = document.getElementById('objective');
  if (el) { const tog = e => { const hd = e.target.closest && e.target.closest('#objective > b'); if (!hd) return; e.preventDefault(); e.stopPropagation(); Store.settings.questMin = !Store.settings.questMin; try { Store.saveSettings(); } catch (x) {} apply(); try { UI.fitTracker(); } catch (x) {} };
    el.addEventListener('click', tog); el.addEventListener('touchend', tog, { passive: false }); el.addEventListener('touchstart', e => { if (e.target.closest && e.target.closest('#objective > b')) e.stopPropagation(); }, { passive: true }); el.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('#objective > b')) e.stopPropagation(); }); }
  // the place tag (D22) + keeping the NPC lines fresh on one-line trackers
  let tag = document.getElementById('placeTag'); if (!tag) { tag = document.createElement('div'); tag.id = 'placeTag'; tag.className = 'placetag hidden'; document.body.appendChild(tag); }
  const tick = () => { try { const show = g.state === 'play' && !g.cut && document.body.classList.contains('dev-touch') && !(document.getElementById('fresnoStreet') && document.getElementById('fresnoStreet').offsetWidth);
      const n = show ? placeName(g) : ''; if (tag.textContent !== (n ? '📍 ' + n : '')) tag.textContent = n ? '📍 ' + n : ''; tag.classList.toggle('hidden', !n);
      if (UI._obj && UI._obj[0]) UI.objective(...UI._obj); } catch (e) {} setTimeout(tick, 1000); }; tick();
  void set; window.__rthHudPlus = { placeName: () => placeName(g), extraLines: () => extraLines(g) };
}
