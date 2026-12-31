// ROAD TO HER · touch top stack (README 211; README 212: with the icon rail folded into the bottom bar's actions row, the right limit is the lone pause button, owner 2026-12-23 8:46 PM PT "the navigation is crowded"; Hark design, owner may change).
// On touch the top-of-screen labels used to sit on each other: the street tag (fresno.js, fixed top 64), the time / weather pill (daynight.js,
// top 52 right 12), the USE prompt (top 54) and the Offline / Guest badge under the hearts, and the music bar hung under the portrait icon rail
// where it covered the favourite-attack buttons. Owner decision (8:48 PM PT): the music bar goes at the TOP, a slim bar below the hearts row.
// This lays them out as one flow, measured from the real boxes every 300 ms (writes only on change):
//   portrait  : under the minimap + hearts block, from the left safe edge to just left of the icon rail, left-aligned;
//   landscape : in the gap between the hearts block and the top icon row, centred; when that gap is too narrow, under the hearts block.
// Order: music bar, then street tag + time pill (side by side when they fit), then the prompt. The hearts / stats row wraps before the rail.
// The quest tracker is pushed under the stack by UI.fitTracker (it reads .hstack-item boxes). Keyboard / mouse and controller: untouched.
import { UI } from './ui.js';
import { Input } from './input.js';
const IDS = ['music', 'buffBar', 'fresnoStreet', 'placeTag', 'todPill', 'prompt'];   // buffBar: README 216 thin top card bar (own line)   // placeTag: README 220 (D22) level / place name where there is no street
const GAP = 6;
let last = '';
const vis = e => { if (!e || !e.isConnected) return false; const cs = getComputedStyle(e); if (cs.display === 'none') return false; if (e.classList.contains('hidden')) return false; if (cs.visibility === 'hidden' && !e.classList.contains('hstack-hide')) return false; const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1; };
function clear() {
  document.body.classList.remove('hstack', 'hstack-narrow'); last = '';
  for (const id of IDS) { const e = document.getElementById(id); if (!e) continue; e.classList.remove('hstack-item', 'hstack-hide'); for (const p of ['position', 'left', 'top', 'right', 'bottom', 'transform', 'max-width', 'z-index']) e.style.removeProperty(p); }
  const st = document.querySelector('.hud-tl .stats'); if (st) st.style.removeProperty('max-width'); const sy = document.getElementById('rxHudSync'); if (sy) sy.style.removeProperty('margin-top');
}
export function layoutHudStack(game) {
  const on = Input.device === 'touch' && game && game.state === 'play';
  if (!on) { if (document.body.classList.contains('hstack')) clear(); return; }
  document.body.classList.add('hstack');
  const W = innerWidth, H = innerHeight; const ins = UI._insets ? UI._insets() : { t: 0, r: 0, b: 0, l: 0 };
  const tl = document.querySelector('.hud-tl'), tn = document.getElementById('topNav'), row = (document.body.classList.contains('hb212on') && ((tn && tn.offsetWidth && getComputedStyle(tn).display !== 'none') ? tn : document.getElementById('hbPause'))) || document.getElementById('iconRow'), stats = document.querySelector('.hud-tl .stats');
  if (!tl || !row) return;
  const portrait = H > W * 1.15; const rb = row.getBoundingClientRect();
  // hearts / stats never run under the icon rail (portrait) or into the landscape gap the stack needs (>= 200 px): they get smaller hearts, then wrap
  if (stats) { const sb = stats.getBoundingClientRect(); const sc = (tl.getBoundingClientRect().width / (tl.offsetWidth || 1)) || 1;
    const lim = portrait ? rb.left - 6 : rb.left - 20 - 200;
    const hn = (document.getElementById('hearts') || { children: [] }).children.length; const narrow = !portrait && hn * 24 * sc > lim - sb.left;   // 22 px heart + 2 px gap at full size if (narrow !== document.body.classList.contains('hstack-narrow')) document.body.classList.toggle('hstack-narrow', narrow);
    const mw = Math.max(portrait ? 80 : 150, Math.floor((lim - sb.left) / sc)) + 'px'; if (stats.style.maxWidth !== mw) stats.style.setProperty('max-width', mw); }
  // README 220 (owner 2026-12-27 2:14 AM PT, D22): the song bar sits right under the coins row (+ its mana line); whatever follows in the
  // hearts block (the Offline / Guest badge) moves down to make room, and the street / place + time line takes the song bar's old spot.
  const mu = document.getElementById('music'), hr = document.querySelector('.hud-tl .hud-row'), mn = document.querySelector('.hud-tl .mana'), sy = document.getElementById('rxHudSync');
  let musicTop = null;
  if (vis(mu) && hr) { const ab = (mn && mn.getBoundingClientRect().height > 0 ? mn : hr).getBoundingClientRect(); const hb = hr.getBoundingClientRect(); const left = Math.round(hb.left), top = Math.round(ab.bottom + 4);
    const lim = (portrait ? rb.left : rb.left - 10) - GAP; mu.classList.add('hstack-item'); for (const [k, v] of [['position', 'fixed'], ['right', 'auto'], ['bottom', 'auto'], ['transform', 'none'], ['z-index', '21'], ['max-width', Math.max(120, lim - left) + 'px'], ['left', left + 'px'], ['top', top + 'px']]) if (mu.style.getPropertyValue(k) !== v) mu.style.setProperty(k, v, 'important');
    const mh = Math.ceil(mu.getBoundingClientRect().height) + GAP; if (sy) { const mt = mh + 'px'; if (sy.style.marginTop !== mt) sy.style.setProperty('margin-top', mt); } musicTop = top + mh; }
  const tb0 = tl.getBoundingClientRect(); const tb = { left: tb0.left, right: tb0.right, top: tb0.top, bottom: Math.max(tb0.bottom, musicTop || 0) };
  let L, R, T, center = false;
  if (portrait) { L = ins.l + 8; R = rb.left - GAP; T = tb.bottom + GAP; }
  else { L = tb.right + 10; R = rb.left - 10; T = ins.t + 6; center = true;
    if (R - L < 200) { L = ins.l + 10; T = Math.max(tb.bottom, rb.bottom) + GAP; center = false; R = rb.left - 10;   // narrow landscape: under the hearts block, and never out over the button arc
      document.querySelectorAll('#touch .tctl:not(.joyh):not(.off)').forEach(b => { const bb = b.getBoundingClientRect(); if (bb.width > 1 && bb.top < T + 110) R = Math.min(R, bb.left - 10); }); } }
  const items = IDS.map(id => document.getElementById(id)).filter(e => vis(e) && !(e.id === 'music' && musicTop != null));
  const maxW = Math.max(60, R - L);
  // pass 1: give each item the region width, then read its natural size
  for (const e of items) { e.classList.add('hstack-item'); e.style.setProperty('position', 'fixed', 'important'); e.style.setProperty('right', 'auto', 'important'); e.style.setProperty('bottom', 'auto', 'important');
    e.style.setProperty('transform', 'none', 'important'); e.style.setProperty('max-width', maxW + 'px', 'important'); e.style.setProperty('z-index', '21', 'important'); }
  // street tag + time pill share one line: the pill keeps its size, the street name gets the rest (one line, trimmed with ...)
  const st = items.find(e => e.id === 'fresnoStreet') || items.find(e => e.id === 'placeTag'), tp = items.find(e => e.id === 'todPill');
  if (st && tp) { const room = maxW - Math.ceil(tp.getBoundingClientRect().width) - GAP; if (room >= 120) st.style.setProperty('max-width', room + 'px', 'important'); }   // < 120 px: own line
  // flow: rows of items; the song bar and the prompt each get their own line, the street tag and time pill share one
  const rows = []; let cur = null;
  for (const e of items) { const bx = e.getBoundingClientRect(); const w = Math.min(maxW, Math.ceil(bx.width)), h = Math.ceil(bx.height);
    const solo = e.id === 'music' || e.id === 'prompt' || e.id === 'buffBar';
    if (!cur || solo || cur.solo || cur.w + GAP + w > maxW + 1) { cur = { items: [], w: 0, h: 0, solo }; rows.push(cur); }
    cur.items.push([e, w, h]); cur.w += (cur.items.length > 1 ? GAP : 0) + w; cur.h = Math.max(cur.h, h); }
  // the stack never reaches down into the button arc: when it would, the prompt (the contextual USE / PET button already shows the action) steps aside
  let armTop = H; document.querySelectorAll('#touch .tctl:not(.joyh):not(.off)').forEach(b => { const bb = b.getBoundingClientRect(); if (bb.width > 1 && bb.right > L && bb.left < R) armTop = Math.min(armTop, bb.top); });
  // README 221: in a short landscape view (675x360) the stack runs under the hearts block and can reach the joystick and the bottom bar's
  // page tab too (hud212.mjs 675x360: joystick x street, joystick x prompt, barTab x prompt), so they count as the floor as well
  const hit = bb => bb && bb.width > 1 && bb.right > L && bb.left < R;
  for (const el of [document.querySelector('#joy .joy-base'), document.querySelector('#hb212 .hbtab'), document.getElementById('hb212')]) { if (!el || !vis(el)) continue; const bb = el.getBoundingClientRect(); if (hit(bb)) armTop = Math.min(armTop, bb.top); }
  // when the stack is too tall: first the prompt steps aside (the contextual USE / PET button already shows the action), then the street /
  // place + time line (the minimap and the level banner still say where you are); the song bar and the buff bar always stay
  const total = () => rows.reduce((a, r) => a + r.h + GAP, T);
  for (const ids of [['prompt'], ['fresnoStreet', 'placeTag', 'todPill']]) { const drop = total() > armTop - 4; for (let i = rows.length - 1; i >= 0; i--) { const r = rows[i]; if (!r.items.some(([e]) => ids.includes(e.id))) continue;
      r.items.forEach(([e]) => e.classList.toggle('hstack-hide', drop)); if (drop) rows.splice(i, 1); } }
  let y = T, sig = ''; const jb = (() => { const j = document.querySelector('#joy .joy-base'); return j && vis(j) ? j.getBoundingClientRect() : null; })();
  for (const r of rows) { let x = center ? L + Math.max(0, (maxW - r.w) / 2) : L;
    // README 221: a row that would sit on the joystick (the buff bar in a short landscape view) moves to the right of it when it fits
    if (jb && jb.width > 1 && x < jb.right && x + r.w > jb.left && y < jb.bottom && y + r.h > jb.top && jb.right + GAP + r.w <= R) x = jb.right + GAP;
    for (const [e, w, h] of r.items) { const lx = Math.round(x) + 'px', ty = Math.round(y + (r.h - h) / 2) + 'px';
      if (e.style.left !== lx) e.style.setProperty('left', lx, 'important'); if (e.style.top !== ty) e.style.setProperty('top', ty, 'important'); sig += e.id + lx + ty; x += w + GAP; }
    y += r.h + GAP; }
  document.documentElement.style.setProperty('--hstack-bot', Math.round(y) + 'px');
  sig += musicTop; if (sig !== last) { last = sig; try { UI.fitTracker(); } catch (e) {} }
}
export function installHudStack(game) {
  if (window.__rthHudStack) return; window.__rthHudStack = 1;
  const run = () => { try { layoutHudStack(game); } catch (e) {} };
  setInterval(run, 300); addEventListener('resize', () => requestAnimationFrame(run)); addEventListener('orientationchange', () => setTimeout(run, 300));
}
