// ROAD TO HER · DAILY CHALLENGE (README 6.14: "One level is picked each day. Best times are kept. It never changes story progress."; README 199, Hark design,
// owner may change). The level is picked from levels you have ALREADY beaten (so nothing is skipped or spoiled), by the date, the same for everyone that day
// (not bosses or guardians). You run it from the Pink Whale (the daily board near the ring) or the pause menu; finishing it records your time and
// returns you to the level you left. It never marks a level done, never adds stars, SYN or XP, and never moves your progress.
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { G } from './gfx.js';
import { levelSpec } from './levels-data.js';
const pad = n => String(n).padStart(2, '0');
export const todayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hash = str => { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const dailyState = s => s.daily || (s.daily = { best: {}, done: {}, streak: 0, last: '' });
export function dailyCandidates(s) { const D = (s.lvl && s.lvl.done) || {}; return Object.keys(D).map(Number).filter(n => D[n] && n >= 3 && n < 369 && (n - 1) % 41 + 1 !== 21 && (n - 1) % 41 + 1 !== 41).sort((a, b) => a - b); }
export function dailyLevel(s, key = todayKey()) { const c = dailyCandidates(s); return c.length ? c[hash('rth-daily-' + key) % c.length] : null; }
export const fmtTime = t => `${Math.floor(t / 60)}:${pad(Math.floor(t % 60))}`;
export function openDaily(g) {
  const s = g.s, d = dailyState(s), key = todayKey(), n = dailyLevel(s, key); g.paused = true; Input.uiOpen = true;
  const close = () => { UI.closeModal(); g.paused = false; Input.uiOpen = false; };
  if (!n) { UI.openModal(`${UI.head('Daily challenge', 'sparkle', 'Not yet')}<p style="color:#bba7e8">Finish a few levels first. The daily challenge replays one of the levels you have already beaten, against the clock.</p><button class="btn" id="dyBack">Close</button>`, close); document.getElementById('dyBack').onclick = close; return; }
  const L = levelSpec(n), best = d.best[key], rows = Object.entries(d.best).sort().slice(-5).reverse().map(([k, v]) => `<div class="item"><div class="nm"><b>${k}</b><small>Level ${v.n} \u00b7 ${fmtTime(v.t)}</small></div></div>`).join('');
  UI.openModal(`${UI.head('Daily challenge', 'sparkle', key)}<p style="color:#bba7e8;margin:6px 0 10px">Today: <b>${L.name}</b> (Level ${n}). Reach the exit as fast as you can. It never changes your story progress.${best ? ` Your best today: <b>${fmtTime(best.t)}</b>.` : ''}</p>${rows}<div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="dyGo">Start</button><button class="btn" id="dyBack">Close</button></div>`, close);
  document.getElementById('dyBack').onclick = close;
  document.getElementById('dyGo').onclick = async () => { close(); const back = (s.lvl && s.lvl.cur) || null; g._daily = { n, back, key }; if (g._whaleHub) g._whaleHub.leave(true); await g.enterLevel(n, false); UI.toast(`\u23F1\uFE0F Daily challenge: reach the exit. No rewards, no progress changes.`, 3600); };
}
// called from completeLevel (levels-flow.js): returns true when it handled a daily run
export async function dailyDone(g, L) {
  const D = g._daily; if (!D || D.n !== L.n) return false; g._daily = null; const s = g.s, d = dailyState(s); const took = Math.max(1, (G.time || 0) - (g.world._t0 || 0)); g.removeInteract('exit');
  const prev = d.best[D.key]; const better = !prev || took < prev.t; if (better) d.best[D.key] = { n: L.n, t: Math.round(took * 10) / 10 };
  if (!d.done[D.key]) { d.done[D.key] = 1; const y = new Date(); y.setDate(y.getDate() - 1); d.streak = d.last === todayKey(y) ? d.streak + 1 : 1; d.last = D.key; }
  Audio.sfx('levelup'); await UI.card(`<small>Daily challenge · ${D.key}</small><h2>${L.name.toUpperCase()}</h2><p style="font-size:1.6em;color:#ffcf5a">${fmtTime(took)}</p><p><small>${better ? (prev ? 'New best today!' : 'First run today.') : `Best today ${fmtTime(prev.t)}`} \u00b7 streak ${d.streak} day${d.streak === 1 ? '' : 's'}. Your story progress is unchanged.</small></p>`, 4200);
  g.save && g.save(); if (D.back) await g.enterLevel(D.back, false); return true;
}
