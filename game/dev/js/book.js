// ROAD TO HER · THE MAGIC BOOK (README 5.4 / 6.9 / owner list 19, README 197, Hark design, owner may change).
// Owner text: "unlocks once all equipped gear is level 30 at the same time. Use it to raise stats or increase weapon and gear durability",
// "paid in SYN". Equipped gear = the weapon in hand (not bare Music Notes), the Neon Hoodie, and the Pink Aviators when owned (store gear has no
// levels). It lies on a lectern aboard the Pink Whale (near Logan). Hark design (PROPOSED numbers): each page costs SYN; Power pages +2% damage each
// (max 25), Ward pages -1% damage taken each (max 25), Durable pages -4% wear each (max 20). The look never changes (owner: forging changes stats only).
import { UI, WEAPONS } from './ui.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
import { DURA } from './durability.js';
const BK = { power: { name: 'Power', max: 25, base: 150, step: 50, desc: '+2% damage per page' }, ward: { name: 'Ward', max: 25, base: 150, step: 50, desc: '-1% damage taken per page' }, dura: { name: 'Durable', max: 20, base: 120, step: 40, desc: '-4% wear per page (weapon and gear)' } };
export { BK };
export const bookState = s => s.book || (s.book = { power: 0, ward: 0, dura: 0 });
export function bookGear(s) { const out = []; const w = s.weapon; if (w && w !== 'notes' && WEAPONS[w]) out.push([WEAPONS[w].name, s.weapons[w] || 1]); out.push(['Neon Hoodie', s.hoodie || 1]); const av = s.gear && s.gear.lv && s.gear.lv.aviators; if (av) out.push(['Pink Aviators', av]); return out; }
export const bookReady = s => { const w = s.weapon; return !!(w && w !== 'notes') && bookGear(s).every(([, lv]) => lv >= 30); };
export const pageCost = (s, k) => BK[k].base + BK[k].step * bookState(s)[k];
let _base = null;
export function bookApply(g) { const s = g.s; if (!s) return; const b = bookState(s); if (!_base) _base = { w: DURA.weaponPerHit, g: DURA.gearPerHit, sw: DURA.storeWeaponPerHit, sg: DURA.storeGearPerHit }; const f = 1 - 0.04 * b.dura;
  DURA.weaponPerHit = _base.w * f; DURA.gearPerHit = _base.g * f; DURA.storeWeaponPerHit = _base.sw * f; DURA.storeGearPerHit = _base.sg * f; }
let _g = null;
export function bookTick(g) { if (_g === g || !g.s) return; _g = g; const dm = g.dmgMul.bind(g); g.dmgMul = () => dm() * (1 + 0.02 * (g.s.book ? g.s.book.power : 0));
  const hu = g.hurt.bind(g); g.hurt = function (d, from, type) { const w = this.s.book ? this.s.book.ward : 0; return hu(w ? d * (1 - 0.01 * w) : d, from, type); }; bookApply(g); }
export function openMagicBook(g) {
  const s = g.s, b = bookState(s); g.paused = true; Input.uiOpen = true; const ready = bookReady(s);
  const gear = bookGear(s).map(([n, lv]) => `<div class="item"><div class="nm"><b>${lv >= 30 ? '\u2714' : '\u2022'} ${n}</b><small>Lv ${lv} / 30</small></div></div>`).join('');
  const pages = ready ? Object.entries(BK).map(([k, d]) => { const n = b[k], full = n >= d.max, c = pageCost(s, k); return `<div class="item"><div class="nm"><b>${d.name} · ${n} / ${d.max} pages</b><small>${d.desc}</small></div><button class="btn" data-bk="${k}" ${full || s.syn < c ? 'disabled' : ''}>${full ? 'Full' : 'Inscribe ' + c + ' SYN'}</button></div>`; }).join('') : `<p style="color:#bba7e8">The book stays shut. It opens only when everything you have equipped is Level 30 at the same time: the weapon in your hand, the Neon Hoodie and the Pink Aviators (forge them at Logan).</p>`;
  UI.openModal(`${UI.head('The Magic Book', 'sparkle', ready ? 'Open' : 'Closed')}${gear}${pages}<button class="btn" id="bkBack">Close</button>`, () => close());
  const close = () => { UI.closeModal(); g.paused = false; Input.uiOpen = false; }; document.getElementById('bkBack').onclick = close;
  document.querySelectorAll('[data-bk]').forEach(btn => btn.onclick = () => { const k = btn.dataset.bk, c = pageCost(s, k); if (s.syn < c || b[k] >= BK[k].max) return; s.syn -= c; b[k]++; Audio.sfx('uiOk'); bookApply(g); UI.updateHud && UI.updateHud(); g.save && g.save(); UI.toast(`\u{1F4D6} ${BK[k].name} page ${b[k]}: ${BK[k].desc}`, 2600); close(); openMagicBook(g); });
}
