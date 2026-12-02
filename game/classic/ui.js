// LIL SYNN: Broken Hearts — menu navigation: every menu (title, character select, world map, pause, journal, cards & gear,
// merchant, codes) works with the keyboard (arrows + Enter / Space, Esc = back), a gamepad (D-pad / left stick, A = choose,
// B = back) and touch (big buttons). Focus moves spatially to the nearest button in the pressed direction.
export function makeUI({ stage, sfx, onBack }) {
  const vis = (el) => { if (!el || el.offsetParent === null) return false; const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  // the top-most open menu: rpg / journal panels sit above the cards
  function menu() {
    const panels = [...stage.querySelectorAll('.rpgCard.show')]; if (panels.length) return panels.sort((a, b) => (+getComputedStyle(b).zIndex || 0) - (+getComputedStyle(a).zIndex || 0))[0];
    const cards = [...stage.querySelectorAll('.card.show')]; return cards[cards.length - 1] || null;
  }
  const items = (m) => [...m.querySelectorAll('button:not([disabled]), input, a[href]')].filter(vis);
  function focusFirst() { const m = menu(); if (!m) return; const list = items(m); const first = m.querySelector('button.big:not([disabled])') || m.querySelector('.hero') || list[0]; if (first && vis(first)) first.focus({ preventScroll: false }); }
  function move(dx, dy) {
    const m = menu(); if (!m) return false; const list = items(m); if (!list.length) return false;
    const cur = document.activeElement && list.includes(document.activeElement) ? document.activeElement : null;
    if (!cur) { focusFirst(); return true; }
    const a = cur.getBoundingClientRect(); const ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, bs = Infinity;
    for (const el of list) { if (el === cur) continue; const r = el.getBoundingClientRect(); const x = r.left + r.width / 2 - ax, y = r.top + r.height / 2 - ay;
      const along = x * dx + y * dy; if (along <= 4) continue; const across = Math.abs(x * dy - y * dx); const score = along + across * 2.2; if (score < bs) { bs = score; best = el; } }
    if (!best && dy) { const i = list.indexOf(cur); best = list[(i + (dy > 0 ? 1 : list.length - 1)) % list.length]; }
    if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); sfx && sfx('orb'); } return true;
  }
  function back() { const m = menu(); if (!m) return false; const b = [...m.querySelectorAll('[data-back]')].filter(vis)[0]; if (b) { b.click(); return true; } onBack && onBack(); return true; }
  // G2: a visible focus ring for keyboard / gamepad players (body.navkeys), dropped as soon as the mouse or a finger is used
  const navOn = () => document.body.classList.add('navkeys'), navOff = () => document.body.classList.remove('navkeys');
  addEventListener('pointerdown', navOff, true);
  addEventListener('keydown', (e) => {
    if (/^(Arrow|Tab|Enter|Space|Escape)/.test(e.code)) navOn();
    const m = menu(); if (!m) return; const inInput = e.target && e.target.tagName === 'INPUT';
    const dirs = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (dirs[e.code] && !(inInput && (e.code === 'ArrowLeft' || e.code === 'ArrowRight'))) { e.preventDefault(); e.stopImmediatePropagation(); move(...dirs[e.code]); return; }
    if (e.code === 'Escape' && !inInput && m.id !== 'pause' && !m.classList.contains('rpgCard')) { const b = [...m.querySelectorAll('[data-back]')].filter(vis)[0]; if (b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); return; } }
    if ((e.code === 'Enter' || e.code === 'Space') && !inInput && document.activeElement && items(m).includes(document.activeElement)) { e.preventDefault(); e.stopImmediatePropagation(); document.activeElement.click(); }
  }, true);
  // auto-focus a menu when it opens (keyboard / gamepad players land on its main button)
  const mo = new MutationObserver((recs) => { for (const r of recs) if (r.target.classList && r.target.classList.contains('show') && (r.target.classList.contains('card') || r.target.classList.contains('rpgCard'))) { if (!document.body.classList.contains('touch')) setTimeout(focusFirst, 40); break; } });
  mo.observe(stage, { attributes: true, attributeFilter: ['class'], subtree: true });
  // gamepad: called by main.js pollPad while a menu (not gameplay) is up
  const padState = { t: 0 };
  function pad(b, edge, axes) {
    if ([0, 1, 12, 13, 14, 15].some(i => edge(i))) navOn();
    if (edge(12)) move(0, -1); if (edge(13)) move(0, 1); if (edge(14)) move(-1, 0); if (edge(15)) move(1, 0);
    if (edge(0)) { const m = menu(); const el = document.activeElement; if (m && el && items(m).includes(el)) el.click(); else focusFirst(); }
    if (edge(1)) back();
  }
  return { focusFirst, move, back, pad, menu };
}
