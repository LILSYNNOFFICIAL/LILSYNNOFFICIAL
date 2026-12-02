// LIL SYNN: Broken Hearts — in-game 🛒 STORE overlay (README 7.10). Same catalogue, wallet, login and look as the web
// storefront /game/shop/ (shared code: /game/shop/shop-core.js). Opens from: 🛒 on the title screen (#btnShop), 🛒 in the
// pause menu (#btnShopP), 🛒 STORE inside the merchant panel (#btnShopM, re-added after every merchant redraw), and the
// O key (B stays "previous track"). Its own element #lsGameShop layers above the merchant's #shopCard (z 20) and below the
// account panel (z 40) so SIGN IN can open on top. The client never grants SYN: see shop-core.js.
// Loaded as its own module BEFORE main.js (index.html) so its key handler runs before the game's.
import { mountShop } from '/game/shop/shop-core.js?v=20261202q';

const Z = 35;
let el = null, view = null, prevState = null, opened = false;
const $ = (id) => document.getElementById(id);
const game = () => window.__LSBH || null;

function css() {
  if ($('lsGameShopCss')) return;
  const st = document.createElement('style'); st.id = 'lsGameShopCss';
  st.textContent = `
#stage #lsGameShop,#lsGameShop{position:absolute;inset:0;z-index:${Z};display:none;align-items:stretch;justify-content:center;padding:max(10px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) max(10px,env(safe-area-inset-bottom)) max(10px,env(safe-area-inset-left));background:radial-gradient(70% 50% at 20% 0%,rgba(255,0,143,.18),transparent 70%),radial-gradient(60% 50% at 90% 10%,rgba(122,43,255,.2),transparent 70%),#050209}
#stage #lsGameShop.show,#lsGameShop.show{display:flex}
#lsGameShop .gsIn{width:100%;max-width:980px;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-y;user-select:text;-webkit-user-select:text;padding:6px 4px 24px;overscroll-behavior:contain}
#lsGameShop .gsHead{display:flex;align-items:center;gap:10px;margin:4px 0 12px}
#lsGameShop .gsHead h2{margin:0;font:800 clamp(18px,4.6cqw,28px) Orbitron,system-ui,sans-serif;letter-spacing:.06em;color:#fff;text-shadow:0 0 16px rgba(255,0,143,.6)}
#lsGameShop .gsHead small{font:700 9px Orbitron,system-ui,sans-serif;letter-spacing:.24em;color:#ff4fd8;text-transform:uppercase}
#lsGameShop .gsHead a{margin-left:auto;color:#9fe8ff;font:700 11px Orbitron,system-ui,sans-serif;letter-spacing:.1em;text-decoration:none;white-space:nowrap}
#shopCard .lsShopBtn{display:block;width:100%;margin:8px 0 2px;min-height:42px;border:1px solid #ff008f;background:linear-gradient(180deg,rgba(255,0,143,.45),rgba(255,0,143,.15));color:#fff;font:800 12px system-ui;letter-spacing:.12em;border-radius:10px;cursor:pointer}
`;
  document.head.appendChild(st);
}

function build() {
  if (el) return el;
  css();
  el = document.createElement('div'); el.id = 'lsGameShop'; el.className = 'rpgCard'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Store');
  el.innerHTML = `<div class="gsIn"><div class="gsHead"><div><small>LIL SYNN Games</small><h2>🛒 STORE</h2></div><a href="/game/shop/" target="_blank" rel="noopener">lilsynn.com/game/shop ↗</a></div><div class="gsRoot"></div></div>`;
  (document.getElementById('stage') || document.body).appendChild(el);
  view = mountShop(el.querySelector('.gsRoot'), { mode: 'game', tab: 'items', onSignIn: () => { if (window.LSAuth) window.LSAuth.open(); }, onClose: close });
  // keep every scroll / tap inside the overlay (the game canvas listens on the stage)
  for (const ev of ['pointerdown', 'touchstart', 'wheel']) el.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  return el;
}

export function open(tab) {
  build();
  const G = game() && game().G;
  if (!opened) { prevState = G ? G.state : null; if (G && G.state === 'play') G.state = 'shop'; }
  opened = true; el.classList.add('show'); if (tab) view.setTab(tab);
  view.refresh();
  setTimeout(() => { const b = el.querySelector('.sTabs button.on'); if (b && !document.body.classList.contains('touch')) b.focus({ preventScroll: true }); }, 40);
}
export function close() {
  if (!el || !opened) return;
  el.classList.remove('show'); opened = false;
  const G = game() && game().G;
  if (G && G.state === 'shop' && prevState === 'play' && !($('shopCard') && $('shopCard').classList.contains('show'))) G.state = 'play';
  prevState = null;
  const back = $('shopCard') && $('shopCard').classList.contains('show') ? $('btnShopM') : $('pause') && $('pause').classList.contains('show') ? $('btnShopP') : $('btnShop');
  if (back && back.offsetParent && !document.body.classList.contains('touch')) back.focus({ preventScroll: true });
}
const isOpen = () => !!(el && opened);

// O opens / closes the store from the title, play, pause or the merchant; Esc closes it. Not while typing or in cutscenes.
const OPENABLE = new Set(['title', 'play', 'paused', 'shop', 'select']);
addEventListener('keydown', (e) => {
  if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
  const acct = $('account'); if (acct && acct.classList.contains('show')) return;
  if (isOpen()) {
    if (e.code === 'Escape' || e.code === 'KeyO') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
    // the game's own hotkeys must not fire under the store (arrows / Enter / Space are menu navigation in ui.js)
    if (/^(Key[A-Z]|Digit\d|Tab|Comma|Period|Bracket(Left|Right)|Shift(Left|Right))$/.test(e.code)) e.stopImmediatePropagation();
    return;
  }
  if (e.code === 'KeyO' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const G = game() && game().G; if (!G || !OPENABLE.has(G.state)) return;
    if ($('codes') && $('codes').classList.contains('show')) return;
    e.preventDefault(); e.stopImmediatePropagation(); open();
  }
}, true);

// 🛒 buttons (title + pause live in index.html; the merchant panel redraws its innerHTML, so re-add ours each time)
function wire() {
  for (const id of ['btnShop', 'btnShopP']) { const b = $(id); if (b && !b.dataset.wired) { b.dataset.wired = '1'; b.addEventListener('click', () => open()); } }
  const sc = $('shopCard');
  if (sc && !sc.dataset.lsShop) {
    sc.dataset.lsShop = '1';
    const add = () => { if (sc.querySelector('#btnShopM')) return; const h = sc.querySelector('.in h2'); if (!h) return; const b = document.createElement('button'); b.id = 'btnShopM'; b.className = 'lsShopBtn'; b.type = 'button'; b.textContent = '🛒 STORE · SYN PACKS & PREMIUM GEAR'; b.addEventListener('click', (e) => { e.stopPropagation(); open(); }); h.insertAdjacentElement('afterend', b); };
    new MutationObserver(add).observe(sc, { childList: true }); add();
    return true;
  }
  return !!sc;
}
// the merchant panel is created by main.js after this module runs: wire as soon as it exists
if (!wire()) { let n = 0; const t = setInterval(() => { if (wire() || ++n > 600) clearInterval(t); }, 100); }
if (document.readyState === 'loading') addEventListener('DOMContentLoaded', wire);

// Stripe can return into the game with ?paid=1: open the store with a thank-you once the game has booted
if (/[?&]paid=1\b/.test(location.search)) {
  let n = 0; const t = setInterval(() => { if (game() || ++n > 300) { clearInterval(t); open('packs'); view.toast('Thank you! Your SYN is on its way. It usually lands within a minute.', 6); for (const ms of [3000, 8000, 20000]) setTimeout(() => view.refresh(), ms); } }, 100);
}

window.LSShop = { open, close, isOpen };
