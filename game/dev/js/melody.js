// ROAD TO HER · THE MELODY PAD (README 5.5 "hidden 3-6-9-note melodies", README 6.11 "melody doors"; README 194, Hark design, owner may change).
// A small seven-note pad (C D E F G A B, keys 1-7 or tap). The pad listens to what you play: when the LAST 3, 6 or 9 notes equal a known melody
// it fires. Used by: the Dreaming Whale (sing to her: three, six and nine-note melodies carry you to the six secret worlds, js/whaledream.js)
// and the melody doors in the levels (js/levels-flow.js levelExtras -> melodyDoor). The melodies and their riddles are Hark design.
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { Input } from './input.js';
export const NOTES = [['C', 261.63, '#ff7ac8'], ['D', 293.66, '#ff9a5a'], ['E', 329.63, '#ffd23f'], ['F', 349.23, '#7affc8'], ['G', 392.0, '#7ae0ff'], ['A', 440.0, '#a98aff'], ['B', 493.88, '#ffb0e0']];
// 3 notes: Cloud Kingdom, Giant Garden. 6 notes: Crystal Symphony, Sweet Kingdom. 9 notes: Musical Dimensions, Kitten Sanctuary. (1 = C ... 7 = B)
export const MELODIES = {
  CLOUDKINGDOM: { seq: [1, 3, 5], hint: 'Morning climbs by thirds: C, E, G. Three steps up to the clouds.' },
  GIANTGARDEN: { seq: [5, 3, 1], hint: 'Rain only knows one direction: G, E, C. Three drops down to the garden.' },
  CRYSTALSYMPHONY: { seq: [1, 3, 5, 3, 1, 5], hint: 'A crystal rings up, rests, and rings again: C E G E C G. Six notes.' },
  SWEETKINGDOM: { seq: [1, 1, 5, 5, 6, 6], hint: 'The lullaby every candy shop hums: C C G G A A. Six notes.' },
  MUSICALDIMENSIONS: { seq: [1, 2, 3, 1, 1, 2, 3, 1, 3], hint: 'The round everyone knows, twice, then a step up: C D E C, C D E C, E. Nine notes.' },
  KITTENSANCTUARY: { seq: [5, 3, 5, 3, 1, 2, 3, 2, 1], hint: 'A purr is two notes swaying, then a stretch home: G E G E, C D E D C. Nine notes.' },
};
export const MELODY_LENS = [3, 6, 9];
export const playNote = (i, len = 0.5) => { try { const [, f] = NOTES[i - 1]; Audio.tone({ f, type: 'triangle', t: len, v: 0.22 }); Audio.tone({ f: f * 2, type: 'sine', t: len * 0.7, v: 0.08 }); } catch (e) {} };
export const matchMelody = (seq, table = MELODIES) => { for (const [k, m] of Object.entries(table)) if (seq.length >= m.seq.length && m.seq.every((n, i) => seq[seq.length - m.seq.length + i] === n)) return k; return null; };
export function melodyHints(s) { const F = (s && s.flags) || {}; return Object.entries(MELODIES).filter(([k]) => F['melHint_' + k]).map(([k, m]) => m.hint); }
// opts: { title, sub, table, onMatch(key) -> true to close }. Resolves with the matched key or null (closed).
export function openMelodyPad(g, opts = {}) {
  return new Promise(res => { const table = opts.table || MELODIES; let seq = []; g.paused = true; Input.uiOpen = true;
    const keys = NOTES.map(([n, f, c], i) => `<button class="mp-k" data-n="${i + 1}" style="flex:1;min-width:38px;height:92px;border-radius:10px;border:2px solid ${c};background:${c}22;color:#fff;font:700 18px system-ui">${n}<br><small style="opacity:.6">${i + 1}</small></button>`).join('');
    UI.openModal(`${UI.head(opts.title || 'The Melody Pad', 'note', opts.sub || 'Three, six or nine notes')}<p style="color:#bba7e8;margin:6px 0 10px">${opts.blurb || 'Play a melody. The pad listens to your last notes. Keys 1 to 7, or tap.'}</p>
      <div style="display:flex;gap:6px;margin:8px 0">${keys}</div><div id="mpSeq" style="min-height:30px;font:700 20px system-ui;letter-spacing:3px;color:#ffd2f0">&nbsp;</div>
      <div style="display:flex;gap:8px;margin-top:10px"><button class="btn" id="mpClear">Clear</button><button class="btn" id="mpBack">Close</button></div>`, () => close(null));
    const show = () => { const e = document.getElementById('mpSeq'); if (e) e.textContent = seq.slice(-9).map(n => NOTES[n - 1][0]).join(' ') || '\u00a0'; };
    let done = false; const close = (v) => { if (done) return; done = true; document.removeEventListener('keydown', kd, true); UI.closeModal(); g.paused = false; Input.uiOpen = false; res(v); };
    const press = n => { playNote(n); seq.push(n); if (seq.length > 24) seq.shift(); show(); const k = matchMelody(seq, table); if (k) { try { Audio.sfx('heart'); } catch (e) {} setTimeout(() => { if (!opts.onMatch || opts.onMatch(k) !== false) close(k); else { seq = []; show(); } }, 450); } };
    const kd = e => { if (/^[1-7]$/.test(e.key)) { e.preventDefault(); e.stopPropagation(); press(+e.key); } };
    document.addEventListener('keydown', kd, true);
    document.querySelectorAll('.mp-k').forEach(b => b.onclick = () => press(+b.dataset.n)); document.getElementById('mpClear').onclick = () => { seq = []; show(); }; document.getElementById('mpBack').onclick = () => close(null); show(); });
}

// ---------------- melody doors and key doors in the levels (README 6.11 "Exploration": key doors, hidden 3/6/9-note melodies that open secret doors) ----------------
// Hark design: beside the side pocket of a level, a stone door with a small treasure room behind it. n % 6 === 0: MELODY DOOR (the stone has the
// notes scratched into it; the pad opens; 3 notes, 6 on every 18th level, 9 on every 54th). n % 6 === 3: KEY DOOR (a golden key lies in the pocket's
// far corner). Reward once per level: 12 to 60 SYN + XP, and a melody hint for the Dreaming Whale's secret worlds on the first one opened.
import { G, pbr, glowMat } from './gfx.js';
import { FX } from './entities.js';
const B = window.BABYLON; const V3 = (x, y, z) => new B.Vector3(x, y, z);
export const doorKind = n => (n >= 6 && n % 6 === 0) ? 'melody' : (n >= 9 && n % 6 === 3) ? 'key' : null;
export const doorMelody = n => { const len = n % 54 === 0 ? 9 : n % 18 === 0 ? 6 : 3; const seq = []; let x = n * 7919 + 13; for (let i = 0; i < len; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; seq.push(1 + (x >> 8) % 7); } return seq; };
export function levelDoors(g, L, w, P) {
  const s = g.s; if (!s || !L || !w || !P || !P.pocket || L.secret) return; const n = L.n, kind = doorKind(n); if (!kind) return; s.flags = s.flags || {}; s.doorsOpen = s.doorsOpen || {}; const done = !!s.doorsOpen[n];
  const o = P.pocket.add(V3(kind === 'melody' ? -6 : 6, 0, -7)); const y = w.groundAt(o.x, o.z); const stone = pbr('mdStone', { color: '#b8a8c8', rough: 0.6 }), glow = glowMat('mdGlow', kind === 'melody' ? '#ff7ad8' : '#ffd27a', 1.5);
  const mk = (bw, bh, bd, m, x, yy, z) => { const b = B.MeshBuilder.CreateBox('md', { width: bw, height: bh, depth: bd }, G.scene); b.material = m; b.position.set(o.x + x, y + yy, o.z + z); b.parent = w.root || null; b.isPickable = false; return b; };
  mk(0.5, 3.2, 0.6, stone, -1.5, 1.6, 0); mk(0.5, 3.2, 0.6, stone, 1.5, 1.6, 0); mk(3.5, 0.5, 0.6, stone, 0, 3.4, 0); mk(3.2, 0.12, 0.7, glow, 0, 3.05, 0);
  mk(3.4, 0.2, 3.4, stone, 0, 0.05, -2.2); mk(0.4, 2.4, 3.2, stone, -1.6, 1.2, -2.2); mk(0.4, 2.4, 3.2, stone, 1.6, 1.2, -2.2); mk(3.4, 0.3, 3.4, stone, 0, 2.55, -2.2);
  const chest = mk(0.9, 0.55, 0.6, glowMat('mdChest', '#ffd23f', 1.2), 0, 0.4, -2.6); const door = done ? null : mk(2.5, 2.9, 0.4, pbr('mdDoor', { color: kind === 'melody' ? '#8a5aa8' : '#6a5a3a', rough: 0.5, emissive: kind === 'melody' ? '#ff4fd8' : '#ffae00', ei: 0.2 }), 0, 1.45, 0);
  const box = done ? null : w.addBox(o.x, o.z, 1.3, 0.35); const syn = kind === 'melody' ? Math.min(60, 12 + doorMelody(n).length * 4) : 18;
  const open = () => { s.doorsOpen[n] = 1; if (door) { FX.burst(door.getAbsolutePosition(), '#ffd2f0', 28, { up: 1.5 }); door.dispose(); } if (box) { const i = w.boxes.indexOf(box); if (i >= 0) w.boxes.splice(i, 1); } g.removeInteract('mdDoor'); g.removeInteract('mdKey'); try { Audio.sfx('chest'); } catch (e) {} setTimeout(() => g.addInteract('mdChest', V3(o.x, y + 0.6, o.z - 2.6), 'Open the little chest', () => { g.removeInteract('mdChest'); s.syn += syn; g.addXP && g.addXP(10 + syn); chest.dispose(); try { Audio.sfx('chest'); } catch (e) {} UI.toast(`Hidden room: +${syn} SYN`, 3000);
    if (!s.flags.melHintFirst) { s.flags.melHintFirst = 1; const k = Object.keys(MELODIES)[0]; s.flags['melHint_' + k] = 1; UI.say('A SCRATCHED NOTE', `Inside the chest, a scrap of paper in a small hand: \u201c${MELODIES[k].hint}\u201d The Dreaming Whale, inside the Pink Whale, listens for songs like this.`); } g.save && g.save(); }, { verb: 'Open', r: 1.8 }), 300); };
  if (done) { g.addInteract('mdChest', V3(o.x, y + 0.6, o.z - 2.6), 'The little chest is empty', () => UI.toast('Empty. You already took it.'), { verb: 'Look', r: 1.8 }); chest.setEnabled(false); return; }
  if (kind === 'melody') { const seq = doorMelody(n); const names = seq.map(i => NOTES[i - 1][0]).join(' ');
    g.addInteract('mdDoor', V3(o.x, y + 1.2, o.z), 'A stone door with notes scratched into it (melody pad)', () => { UI.toast(`Scratched in the stone: ${names}`, 3600); openMelodyPad(g, { title: 'The stone door', sub: `${seq.length} notes`, blurb: `Play the notes scratched in the stone: ${names}.`, table: { door: { seq } }, onMatch: () => { open(); return true; } }); }, { verb: 'Play', r: 2.4 }); }
  else { const kp = P.pocket.add(V3(-3, 0, 5)); const ky = w.groundAt(kp.x, kp.z); const key = B.MeshBuilder.CreateTorus('mdKeyM', { diameter: 0.28, thickness: 0.06, tessellation: 12 }, G.scene); key.material = glowMat('mdKeyG', '#ffd23f', 1.6); key.position.set(kp.x, ky + 0.8, kp.z); key.scaling.set(1.4, 1, 1); key.parent = w.root || null; key.isPickable = false;
    g.addInteract('mdKey', V3(kp.x, ky + 0.8, kp.z), 'Pick up the golden key', () => { g.removeInteract('mdKey'); key.dispose(); s.flags.hasKey_ = n; Audio.sfx('pickup'); UI.toast('\ud83d\udddd\ufe0f A golden key. A locked stone door stands by the pocket.', 3200); }, { verb: 'Take', r: 2 });
    g.addInteract('mdDoor', V3(o.x, y + 1.2, o.z), 'A locked stone door (needs a golden key)', () => { if (s.flags.hasKey_ !== n) { UI.toast('Locked. A golden key lies somewhere near the side pocket.', 3000); return; } s.flags.hasKey_ = 0; open(); }, { verb: 'Unlock', r: 2.4 }); }
}
