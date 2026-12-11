// ROAD TO HER · one icon set for the whole UI (HUD, touch controls, menus).
// 24×24 line glyphs, 1.9 px round strokes, drawn in currentColor so every surface tints them.
// Usage: icon('jump') -> '<svg class="ic"><use href="#i-jump"/></svg>'. The sprite is injected once on import.
const P = {
  sword: '<path d="M20.5 3.5l-.8 4.6L9.6 18.2 5.8 14.4 15.9 4.3z"/><path d="M4.2 12.8l7 7M7.6 16.4L3.5 20.5"/>',
  jump: '<path d="M4 21h16"/><path d="M12 17.5V4.5"/><path d="M6.8 9.6L12 4.4l5.2 5.2"/>',
  dash: '<path d="M2.5 12h9"/><path d="M4.5 7.5h7"/><path d="M4.5 16.5h7"/><path d="M14 5.5l6.5 6.5-6.5 6.5"/>',
  target: '<circle cx="12" cy="12" r="6.8"/><circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none"/><path d="M12 2v4.2M12 17.8V22M2 12h4.2M17.8 12H22"/>',
  hand: '<path d="M8.2 12.6V5.8a1.5 1.5 0 013 0v5"/><path d="M11.2 10.6V4.2a1.5 1.5 0 013 0v6.6"/><path d="M14.2 10.8V6.2a1.5 1.5 0 013 0v7.2c0 4.3-2.6 7.6-6.4 7.6-2.4 0-3.9-1.1-5.2-3.1l-2-3.3a1.5 1.5 0 012.5-1.6l2.1 2.6"/>',
  mic: '<rect x="9" y="2.8" width="6" height="11" rx="3"/><path d="M5.8 11.2a6.2 6.2 0 0012.4 0M12 17.5V21M8.8 21h6.4"/>',
  impact: '<path d="M12 2.8l1.9 5.3 5.3-1.4-3 4.6 4.1 3.4-5.4.4-.9 5.6-2.9-4.8-4.8 2.6 1.3-5.3L2.8 11l5.4-1.2z"/>',
  potion: '<path d="M9 3h6M10.2 3v5.8L5.4 17.2A2.6 2.6 0 007.7 21h8.6a2.6 2.6 0 002.3-3.8l-4.8-8.4V3"/><path d="M7.4 14.4h9.2"/>',
  autorun: '<path d="M6 18l6-6 6 6"/><path d="M6 11.5l6-6 6 6"/>',
  eye: '<path d="M2 12s3.6-6.8 10-6.8S22 12 22 12s-3.6 6.8-10 6.8S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  swap: '<path d="M4 8h15.5"/><path d="M15.5 4l4 4-4 4"/><path d="M20 16H4.5"/><path d="M8.5 12l-4 4 4 4"/>',
  pause: '<path d="M9 5.5v13M15 5.5v13"/>',
  map: '<path d="M9 4.2L3.2 6.6v13.2L9 17.4l6 2.4 5.8-2.4V4.2L15 6.6z"/><path d="M9 4.2v13.2M15 6.6v13.2"/>',
  book: '<path d="M4.5 5A2 2 0 016.5 3H19.5v14H6.5a2 2 0 00-2 2z"/><path d="M4.5 19a2 2 0 002 2h13v-4"/><path d="M8.5 7.5h7M8.5 10.5h5"/>',
  cards: '<rect x="3.5" y="6.5" width="11" height="14.5" rx="2"/><path d="M8 3h10.5a2 2 0 012 2v12.5"/><path d="M9 11.2l1.6 2.3L9 15.8l-1.6-2.3z"/>',
  bag: '<path d="M5 8h14l-1.1 12.5H6.1z"/><path d="M9 10.5V6.5a3 3 0 016 0v4"/>',
  gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v2.8M12 18.7v2.8M2.5 12h2.8M18.7 12h2.8M5.3 5.3l2 2M16.7 16.7l2 2M5.3 18.7l2-2M16.7 7.3l2-2"/>',
  play: '<path d="M7.5 4.8v14.4L19 12z" fill="currentColor"/>',
  prev: '<path d="M18.5 5.5v13L9 12z" fill="currentColor"/><path d="M5.5 5.5v13"/>',
  next: '<path d="M5.5 5.5v13l9.5-6.5z" fill="currentColor"/><path d="M18.5 5.5v13"/>',
  replay: '<path d="M4.5 12a7.5 7.5 0 107.5-7.5H8"/><path d="M10.5 1.8L7.8 4.5l2.7 2.7"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M4.5 12.5l4.8 4.8L19.5 7"/>',
  back: '<path d="M14.5 5l-7 7 7 7"/>',
  chev: '<path d="M9.5 5l7 7-7 7"/>',
  save: '<path d="M5 3.5h11l3.5 3.5v13.5H5z"/><path d="M8.5 3.5v5h6.5v-5M8.5 20.5v-6.5h7v6.5"/>',
  home: '<path d="M3.5 11L12 4l8.5 7"/><path d="M6 9.5v10.5h12V9.5"/>',
  sparkle: '<path d="M12 2.5l2 7.5 7.5 2-7.5 2-2 7.5-2-7.5-7.5-2 7.5-2z"/>',
  note: '<path d="M9 18V5.5l11-2.3V16"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  heart: '<path d="M12 20.3s-8.2-4.9-8.2-11a4.6 4.6 0 018.2-2.9 4.6 4.6 0 018.2 2.9c0 6.1-8.2 11-8.2 11z"/>',
  broken: '<path d="M12 20.3s-8.2-4.9-8.2-11a4.6 4.6 0 018.2-2.9 4.6 4.6 0 018.2 2.9c0 6.1-8.2 11-8.2 11z"/><path d="M12 6.4l-1.6 4.4 2.8 2-1.6 4.2"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  bolt: '<path d="M13.6 2.5L5 13.4h6.2L9.8 21.5l9.2-11.6h-6.4z"/>',
  paw: '<circle cx="6.5" cy="10" r="1.8"/><circle cx="10" cy="6.2" r="1.8"/><circle cx="14" cy="6.2" r="1.8"/><circle cx="17.5" cy="10" r="1.8"/><path d="M12 11.5c-3 0-5.5 3.6-5.5 6 0 1.6 1.3 2.5 2.8 2.5 1 0 1.8-.6 2.7-.6s1.7.6 2.7.6c1.5 0 2.8-.9 2.8-2.5 0-2.4-2.5-6-5.5-6z"/>',
  shock: '<circle cx="12" cy="12" r="2"/><path d="M7.6 7.6a6.2 6.2 0 000 8.8M16.4 7.6a6.2 6.2 0 010 8.8M4.6 4.6a10.5 10.5 0 000 14.8M19.4 4.6a10.5 10.5 0 010 14.8"/>',
  sonic: '<path d="M6 17V6.5l8-1.8V15"/><circle cx="4" cy="17" r="2"/><circle cx="12" cy="15" r="2"/><path d="M17.5 8.5a4.5 4.5 0 010 6M20 6a8 8 0 010 11"/>',
  healnote: '<path d="M8 18V6l8-1.8v11.3"/><circle cx="5.8" cy="18" r="2.2"/><circle cx="13.8" cy="15.5" r="2.2"/><path d="M19.5 3v6M16.5 6h6"/>',
  speed: '<path d="M3.5 6l7.5 6-7.5 6z"/><path d="M12 6l7.5 6L12 18z"/>',
  bass: '<path d="M3.5 9h4l5.5-4.5v15L7.5 15h-4z"/><path d="M16.3 8.6a4.8 4.8 0 010 6.8M18.9 6a8.5 8.5 0 010 12"/>',
  cello: '<path d="M12 1.8v6"/><path d="M9.8 8.6a2.6 2.6 0 114.4 0 3.4 3.4 0 011.6 3.3 2.7 2.7 0 01-1.4 2.2 3.9 3.9 0 01-2.4 6.9 3.9 3.9 0 01-2.4-6.9A2.7 2.7 0 018.2 12a3.4 3.4 0 011.6-3.4z"/><path d="M12 12.5v5M10.4 21.5L8 23"/>',
  blade: '<path d="M12 2l2 3v11h-4V5z"/><path d="M7 16h10M12 16v4.5M10.2 22h3.6"/>',
  wand: '<path d="M4 20.5L14.5 10"/><path d="M17.5 2.5l1.1 2.7 2.7 1.1-2.7 1.1-1.1 2.7-1.1-2.7-2.7-1.1 2.7-1.1z"/>',
  hammer: '<path d="M12.5 3.5l5 5-3.2 3.2-5-5z"/><path d="M13 10.3L4 19.3l1.7 1.7 9-9"/><path d="M17.5 8.5l2.5-2.5"/>',
  hoodie: '<path d="M8.4 4C8.4 6 10 7.6 12 7.6S15.6 6 15.6 4l4.4 3.2-1.6 4.3h-1.8V20H7.4v-8.5H5.6L4 7.2z"/><path d="M12 7.6V12"/>',
  bow: '<path d="M12 12L4.5 7.2v9.6zM12 12l7.5-4.8v9.6z"/><circle cx="12" cy="12" r="1.7"/>',
  flag: '<path d="M5 21.5V3.5"/><path d="M5 4h12.5l-2.4 4.2 2.4 4.3H5"/>',
  coin: '<circle cx="12" cy="12" r="8.5"/><path d="M10.5 15.5V8.3l4-1v6.5"/><circle cx="9.2" cy="15.6" r="1.4"/><circle cx="13.2" cy="13.8" r="1.4"/>',
  trade: '<path d="M7 4.5L3.5 8 7 11.5"/><path d="M3.5 8h13"/><path d="M17 12.5l3.5 3.5-3.5 3.5"/><path d="M20.5 16h-13"/>',
  shield: '<path d="M12 2.8l7.5 2.8v5.8c0 4.8-3.2 8.6-7.5 9.8-4.3-1.2-7.5-5-7.5-9.8V5.6z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><circle cx="12" cy="7.8" r=".6" fill="currentColor"/>',
  display: '<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8.5 20h7M12 16.5V20"/>',
  camera: '<path d="M4 8.5h3l1.8-2.5h6.4L17 8.5h3v10.5H4z"/><circle cx="12" cy="13.5" r="3.4"/>',
  pad: '<path d="M7.2 7h9.6a4.2 4.2 0 014.1 3.4l1 5.3a2.6 2.6 0 01-4.7 2L15.5 15h-7l-1.7 2.7a2.6 2.6 0 01-4.7-2l1-5.3A4.2 4.2 0 017.2 7z"/><path d="M7.5 10v3M6 11.5h3"/><circle cx="16" cy="10.6" r=".7" fill="currentColor"/><circle cx="17.6" cy="12.6" r=".7" fill="currentColor"/>',
  touch: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
  sound: '<path d="M3.5 9h4l5.5-4.5v15L7.5 15h-4z"/><path d="M16.5 9a4.2 4.2 0 010 6"/>',
  grid: '<path d="M3.5 3.5h17v17h-17zM9.2 3.5v17M14.8 3.5v17M3.5 9.2h17M3.5 14.8h17"/>',
  reset: '<path d="M4.5 12a7.5 7.5 0 107.5-7.5H8"/><path d="M10.5 1.8L7.8 4.5l2.7 2.7"/>',
  move: '<path d="M12 2.5v19M2.5 12h19"/><path d="M9 5.5l3-3 3 3M9 18.5l3 3 3-3M5.5 9l-3 3 3 3M18.5 9l3 3-3 3"/>',
  lockpad: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 018 0v3"/>',
  door: '<path d="M6 21V3.5h12V21"/><path d="M3.5 21h17"/><circle cx="14.6" cy="12.5" r=".8" fill="currentColor"/>',
  chat: '<path d="M4 5h16v11H10l-4.5 3.8V16H4z"/>',
  pickup: '<path d="M12 3.5v11"/><path d="M7.5 10L12 14.5 16.5 10"/><path d="M4.5 16.5v3.5h15v-3.5"/>',
  dive: '<path d="M12 3v13.5"/><path d="M7 11.5l5 5 5-5"/><path d="M3 20.5c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1"/>',
  // 2026-12-09: workbench (the Forge, HUD top), archery bow (Crystal Bow / Starbow / volley), forge card, block
  anvil: '<path d="M3 8.5h13.5c0 2.6-1.8 4.3-4.5 4.6V16h3v2.5H6.5V16h3v-2.9C6.6 12.8 4.6 11.3 3 8.5z"/><path d="M16.5 8.5h3.5l-1.3 2.3"/><path d="M15 3.2l3.8 3.8M17.2 2.5l-3.4 3.4"/>',
  bow2: '<path d="M6 3.5c6 2.5 6 14.5 0 17"/><path d="M6 3.5v17"/><path d="M4 12h15.5"/><path d="M17 9.5l2.5 2.5-2.5 2.5"/>',
  fcard: '<rect x="5" y="3" width="14" height="18" rx="2.2"/><path d="M8.5 9.5h7c0 1.6-1.1 2.6-2.8 2.8V14h1.8v1.6H9.5V14h1.8v-1.7c-1.7-.2-2.8-1.2-2.8-2.8z"/>',
  crawl: '<path d="M3 18.5h18"/><circle cx="17.5" cy="11.5" r="2"/><path d="M15 13.5l-4 2.5H5.5"/><path d="M11 16l-2-3"/>',
};
export const ICON_NAMES = Object.keys(P);
export const icon = (n, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
// semantic maps shared by the HUD and the menus
export const CARD_ICON = { lightning: 'bolt', strike: 'sword', shockwave: 'shock', potion: 'potion', sonic: 'sonic', healnote: 'healnote', speed: 'speed', bassdrop: 'bass', cello: 'cello' };
export const WEAPON_ICON = { notes: 'sonic', mic: 'mic', blade: 'blade', wand: 'wand', hammer: 'hammer' };
export function verbIcon(v) { v = String(v || '').toLowerCase();
  if (/talk|speak|ask|listen/.test(v)) return 'chat'; if (/dive|swim/.test(v)) return 'dive'; if (/crawl|duck/.test(v)) return 'crawl';
  if (/enter|go|door|portal/.test(v)) return 'door'; if (/take|pick|grab|collect/.test(v)) return 'pickup'; if (/play|ring|cello/.test(v)) return 'note';
  if (/open|chest/.test(v)) return 'sparkle'; if (/trade|shop|buy/.test(v)) return 'bag'; return 'hand'; }

(function inject() {
  if (typeof document === 'undefined' || document.getElementById('rthIcons')) return;
  const sym = Object.entries(P).map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${d}</symbol>`).join('');
  const s = `<svg id="rthIcons" xmlns="http://www.w3.org/2000/svg" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">${sym}</svg>`;
  const go = () => document.body.insertAdjacentHTML('afterbegin', s);
  if (document.body) go(); else document.addEventListener('DOMContentLoaded', go);
})();
