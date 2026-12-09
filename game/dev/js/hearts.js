// ROAD TO HER · broken-heart registry (2026-12-09 Hark, finale softlock fix).
// The Mirror's last phase needs "every broken heart" (README 3.8). Counting s.brokenTotal against a hard-coded total made the
// finale unwinnable for saves that left the Enchanted Meadow with hearts behind (no way back after Realm 1) and let loot-drop
// hearts stand in for placed ones. Now the requirement counts only hearts that are PLACED in the world (each has an id in
// s.collected) and that the player can still reach: the meadow (revisitable from the Pink Whale since this build), Realm 1
// Levels 1-2 and Levels 3-369. Keep these id lists in step with story.js setupMeadow() and realm1.js (verify `hearts` checks it).
import { levelSpec, TOTAL_LEVELS } from './levels-data.js';

export const MEADOW_HEART_IDS = ['m0_1', 'm0_2', 'm0_3', ...Array.from({ length: 15 }, (_, i) => `m1_${i + 1}`)];   // story.js setupMeadow
export const REALM1_HEART_IDS = [...Array.from({ length: 24 }, (_, i) => `r1_${i}`), ...Array.from({ length: 4 }, (_, i) => `r1_2_${i}`)];   // realm1.js

let _areas = null;
/** Every place a broken heart is placed: [{ key, label, n (level number or 0 / 1), ids }] */
export function heartAreas() {
  if (_areas) return _areas;
  _areas = [{ key: 'meadow', label: 'Enchanted Meadow (Level 0)', n: 0, ids: MEADOW_HEART_IDS }, { key: 'r1', label: 'Whispering Woods, Levels 1-2', n: 1, ids: REALM1_HEART_IDS }];
  for (let n = 3; n <= TOTAL_LEVELS; n++) { const L = levelSpec(n); if (L.secret || !(L.hearts > 0)) continue; _areas.push({ key: 'L' + n, label: `Level ${n}`, n, ids: Array.from({ length: L.hearts }, (_, k) => `L${n}_${k}`) }); }
  return _areas;
}
/** { need, have, missing: [{ key, label, n, left }] } for a save */
export function heartStatus(s) {
  const col = (s && s.collected) || {}; let need = 0, have = 0; const missing = [];
  for (const a of heartAreas()) { let got = 0; for (const id of a.ids) if (col[id]) got++; need += a.ids.length; have += got; if (got < a.ids.length) missing.push({ key: a.key, label: a.label, n: a.n, left: a.ids.length - got }); }
  return { need, have, missing };
}
/** "Enchanted Meadow (Level 0) 3 · Level 12 2 · Level 40 1 · and 6 more places" */
export function missingText(st, max = 4) {
  const m = st.missing; if (!m.length) return '';
  return m.slice(0, max).map(x => `${x.label} ${x.left}`).join(' · ') + (m.length > max ? ` · and ${m.length - max} more place${m.length - max > 1 ? 's' : ''}` : '');
}
