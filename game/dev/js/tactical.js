// HUD v7 TACTICAL MENU (owner approved 2026-12-11 6:03 PM PT, "Tactical hybrid", mockup tactical.png bottom half).
// Touch only. HOLD the ATTACK button ~250 ms: world time slows to 0.1 (enemies can't hurt him while it is open), the screen dims and
// desaturates, "TIME SLOWED" shows, and every attack card he OWNS fans out in a ring of 8 slots beside the button (locked cards are
// simply not there; more than 8 = 7 per page + a "More >" slot that turns the page when the thumb rests on it). Slide the thumb onto
// a slot and let go = that attack fires (at the locked target when there is one) and time returns to full speed. Let go anywhere
// else = cancel. Jump / Block / Roll are separate buttons and keep working with the other fingers. A quick tap on ATTACK never opens
// it (the tap already threw the basic attack in input.js). No meshes: one DOM overlay, built when opened, emptied when closed.
import { Input } from './input.js';
import { CARDS } from './ui.js';
import { Audio } from './audio.js';
import { icon, CARD_ICON } from './icons.js';

const HOLD_MS = 250, SLOW = 0.1, MORE_DWELL = 0.35;
const $ = s => document.querySelector(s);

export const Tactical = {
  g: null, open: false, _t: null, sel: -1, page: 0, slots: [], list: [],
  init(g) {
    this.g = g;
    Input.onAttackDown = tc => this.down(tc);
    Input.onAttackMove = tc => this.move(tc);
    Input.onAttackUp = (tc, cancel) => this.up(tc, cancel);
  },
  usable() { const g = this.g; return g && g.state === 'play' && g.s && !g.paused && !g.cut && !g.catPlay && !g.talking && !document.body.classList.contains('editing') && Input.device === 'touch'; },
  owned() { const s = this.g.s; return (s.cards || []).filter(c => CARDS[c] && c !== 'strike'); },
  down(tc) {
    clearTimeout(this._t); this._f = tc ? { x: tc.clientX, y: tc.clientY } : null;
    if (!this.usable()) return;
    this._t = setTimeout(() => { this._t = null; if (this.usable() && this.owned().length) this.show(); }, HOLD_MS);
  },
  move(tc) { if (!tc) return; this._f = { x: tc.clientX, y: tc.clientY }; if (this.open) this.track(); },
  up(tc, cancel) {
    clearTimeout(this._t); this._t = null; if (!this.open) return;
    if (tc) this._f = { x: tc.clientX, y: tc.clientY }; this.track();
    const it = !cancel && this.sel >= 0 ? this.slots[this.sel] : null;
    this.close();
    if (it && it.card) this.fire(it.card);
  },
  fire(c) { const g = this.g; if (!g || !g.s) return; if (g.blocking) return; g.useCard(c); },
  // geometry (v7b, owner 2026-12-11 7:12 PM PT "LOOK AT YOUR SCREENSHOTS"): every other button, the top icons, the music pill and the
  // quest tracker fade out while the ring is open (body.tactical-open), and the whole ring sits on screen in the right half, left of
  // ATTACK (never over it) and above the bottom band, so the thumb slides left / up from ATTACK onto a slot.
  geo() {
    const a = $('#touch .tctl[data-id=attack]').getBoundingClientRect(); const u = Math.min(innerWidth, innerHeight), k = Math.max(0.85, Math.min(1.3, u / 360));
    const R = 74 * k, d = 42 * k, outer = R + d * 0.75, pad = 6;
    const bot = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--tbot')) || 0;
    let cx = a.left - 8 - outer, cy = a.top + a.height / 2 - 40 * k;
    cx = Math.max(innerWidth / 2 + outer * 0.25, Math.min(innerWidth - outer - pad, cx));
    cy = Math.max(outer + pad, Math.min(innerHeight - bot - outer, cy));
    return { cx, cy, R, d, k, outer };
  },
  show() {
    const g = this.g; this.open = true; this.sel = -1; this.page = 0; this._dwell = 0;
    g.tactical = true; g.timeScale = SLOW;
    const c = document.getElementById('c'); this._filt = c.style.filter; c.style.filter = (this._filt ? this._filt + ' ' : '') + 'saturate(.25) brightness(.62)';
    let el = $('#tactical'); if (!el) { el = document.createElement('div'); el.id = 'tactical'; document.body.appendChild(el); }
    el.className = 'tactical'; this.el = el; document.body.classList.add('tactical-open'); this.draw(); Audio.sfx && Audio.sfx('ui'); Input.rumble && Input.rumble(0.3, 0.2, 40);
    const tick = () => { if (!this.open) return; if (!this.usable()) { this.close(); return; } this.track(1 / 60); this._raf = requestAnimationFrame(tick); };
    this._raf = requestAnimationFrame(tick);
  },
  pages() { const L = this.owned(); if (L.length <= 8) return [L]; const P = []; for (let i = 0; i < L.length; i += 7) P.push(L.slice(i, i + 7)); return P; },
  draw() {
    const G = this.geo(); this._geo = G; const P = this.pages(); this.page = this.page % P.length; const list = P[this.page];
    const s = this.g.s; this.slots = [];
    const n = P.length > 1 ? 8 : Math.max(list.length, 1); const N = 8;
    for (let i = 0; i < Math.min(n, N); i++) {
      const ang = -Math.PI / 2 + i / N * Math.PI * 2; const x = G.cx + Math.cos(ang) * G.R, y = G.cy + Math.sin(ang) * G.R;
      const more = P.length > 1 && i === 7; const card = more ? null : list[i]; if (!more && !card) continue;
      this.slots.push({ x, y, card, more });
    }
    const cd = c => this.g.cdFrac ? this.g.cdFrac(c) : 0;
    const html = this.slots.map((t, i) => { const nm = t.more ? 'More &gt;' : CARDS[t.card].name; const cool = t.card && cd(t.card) > 0;
      return `<div class="ts ${t.more ? 'more' : ''} ${cool ? 'cool' : ''} ${i === this.sel ? 'sel' : ''}" style="left:${(t.x - G.d / 2).toFixed(1)}px;top:${(t.y - G.d / 2).toFixed(1)}px;width:${G.d.toFixed(1)}px;height:${G.d.toFixed(1)}px">${t.more ? '' : icon(CARD_ICON[t.card] || 'sparkle')}<b>${nm}</b></div>`; }).join('');
    const ring = `<div class="tring" style="left:${(G.cx - G.R - G.d * 0.75).toFixed(1)}px;top:${(G.cy - G.R - G.d * 0.75).toFixed(1)}px;width:${(2 * (G.R + G.d * 0.75)).toFixed(1)}px;height:${(2 * (G.R + G.d * 0.75)).toFixed(1)}px"></div>`;
    const pg = P.length > 1 ? ` · page ${this.page + 1}/${P.length}` : '';
    // the TIME SLOWED title sits between the joystick and the ring (never over either)
    const jr = Input.joyRest || { x: 95 }, tl = jr.x + (Input.joyRadius || 50) + 8, tr = innerWidth - (G.cx - G.outer - 8);
    this.el.innerHTML = `<div class="tdim"></div><div class="ttitle" style="left:${tl.toFixed(0)}px;right:${tr.toFixed(0)}px"><b>TIME SLOWED</b><small>slide to an attack, let go to use it${pg}<br>let go anywhere else to cancel</small></div>${ring}${html}<div class="tcenter" style="left:${G.cx.toFixed(1)}px;top:${G.cy.toFixed(1)}px">${this.sel >= 0 && this.slots[this.sel] && this.slots[this.sel].card ? CARDS[this.slots[this.sel].card].name : 'slide'}</div>`;
    void s;
  },
  // which slot is under the thumb (only when the thumb is ON a slot: lifting off empty space cancels)
  track(dt = 0) {
    if (!this.open || !this._f || !this._geo) return; const G = this._geo; let best = -1, bd = G.d * 0.68;
    this.slots.forEach((t, i) => { const d = Math.hypot(this._f.x - t.x, this._f.y - t.y); if (d < bd) { bd = d; best = i; } });
    if (best !== this.sel) { this.sel = best; this._dwell = 0; if (best >= 0) { Input._buzz && Input._buzz(8); } this.draw(); return; }
    const t = this.slots[this.sel]; if (t && t.more && dt) { this._dwell += dt; if (this._dwell >= MORE_DWELL) { this._dwell = 0; this.page++; this.sel = -1; this.draw(); } }
  },
  close() {
    if (!this.open) return; this.open = false; cancelAnimationFrame(this._raf); const g = this.g;
    g.tactical = false; g.timeScale = 1; const c = document.getElementById('c'); c.style.filter = this._filt || '';
    if (this.el) { this.el.className = 'tactical hidden'; this.el.innerHTML = ''; } document.body.classList.remove('tactical-open');
  },
};
