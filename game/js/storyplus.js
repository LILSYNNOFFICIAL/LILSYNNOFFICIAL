// ROAD TO HER: story additions 2026-12-18 night (Hark, README 180+). Owner: "I'll let you decide... You can find lore all around
// lilsynn.com" (lore digest: docs/LORE_LILSYNN_COM_2026-12-18.md). Owner text is used wherever it exists (README 3.8 / 3.9 / 3.12,
// owner notes 2026-12-04 "The attic", DECISIONS 13 press-and-hold paper); every other line is Hark design, owner may change.
//  - Realm memories: 18 golden frames on the 9th and 27th level of each realm (README 3.12 text verbatim), kept in Journal -> Memories.
//    The Keeper's lantern reveals the 9th-level frame (faded until he has opened his lantern once); in the Shardwright's realms the
//    27th-level frame is found cracked and he restores it "a little changed". Musical memories (a separate set, 18th level of each realm).
//  - Shadow Man's hidden lore pieces: 9 black feathers (lilsynn.com sticker "Feather gift"), the 33rd level of each realm.
//  - Endings (README 3.9): Standard / True / Completionist / Secret Shadow Man lore ending ("Shadow Man, LIL SYNN, the girl in the yellow
//    dress and the cat together at sunset", lilsynn.com lore.html).
//  - The attic letters (owner notes 2026-12-04): letters about his adoption, hinted slowly; "Never Known" plays in the attic; press-and-
//    HOLD to unfold the paper (DECISIONS 13); near the end the Cat makes him read the last one, "she did love me...", and she hugs him.
import { G, glowMat, pbr } from './gfx.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { FX } from './entities.js';
import { Store } from './save.js';
import { levelSpec, TOTAL_LEVELS } from './levels-data.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------------- data ----------------
// README 3.12 (owner story text), [title, text, quote]
export const REALM_MEMORIES = {
  1: [['The First Swing', 'Two sets of initials carved into an old swing seat.', 'First date, she pushed me higher than I wanted to go.'], ['The Slide', 'A cassette in her writing.', 'songs you play when you think I\u2019m asleep.']],
  2: [['The Mural', 'A half-finished painting of a girl in a yellow dress, his tag in the corner, and in pink:', 'you\u2019re the best thing I ever painted over.'], ['The Words on the Wall', 'Someone painted flowers over a cruel word. He wonders if words can be painted over. He knows they can\u2019t.', '']],
  3: [['Sunrise', 'The two of them wrapped in one blanket at dawn. On the back:', 'this is the song.'], ['The Waiting', 'A note on the windowsill.', 'I waited for you until the sun came up. I\u2019ll wait again.']],
  4: [['The Crowd', 'A ticket stub from his first real show.', 'I was the one screaming loudest. Look for me.'], ['Golden Hour', 'A polaroid of her laughing at the sunset; he is in the corner, looking at her instead.', '']],
  5: [['The Umbrella', 'A yellow umbrella with a broken spoke. He held it over her and got soaked, and was happy.', ''], ['The Thunder', 'A voice memo, thunder and rain, and her:', 'it\u2019s okay to be angry. Just don\u2019t be angry at me.']],
  6: [['The Buried Letter', 'A letter addressed to himself.', 'I\u2019m sorry I\u2019m hard to love some days.'], ['The Small Light', 'The tiny lamp she bought for his studio because he hated working in the dark. It still turns on.', '']],
  7: [['The Pink Star', 'A star chart with one pink star circled.', 'ours. don\u2019t tell anyone.'], ['Slow Light', 'Written in the margin of the chart.', 'light from the stars takes years to arrive. Trust is like that. Be patient.']],
  8: [['The Recording', 'A tape of the fight. He can\u2019t press play. He puts it down gently.', ''], ['The Better Things', 'A list in his handwriting, \u201cthings I should have said\u201d. It is very long.', '']],
  9: [['The Mirror', 'In a cracked mirror he sees himself, tired and sorry, and for the first time doesn\u2019t look away.', ''], ['Home', 'The wooden house with every window lit.', 'come home. I\u2019ll leave the porch light on.']],
};
// the Shardwright's realms (README 176: Skybound Isles, Cosmic Frontier, Shadow Dimension): the 27th-level frame is cracked until he
// has been met in that realm; restored, it reads "a little changed" (README 3.12). Hark design.
export const SHARD_REALMS = { 3: 'The ink ran where the frame cracked. Restored, one word is different: \u201cI\u2019ll wait again. I\u2019ll come find you, too.\u201d', 7: 'The Shardwright mends the glass. Under the old line, a new one in pink: \u201cyou were worth the wait.\u201d', 8: 'Mended, the list has one more line at the bottom, in her writing: \u201cyou\u2019re saying them now.\u201d' };
// Musical memories (README 3.12: "a separate collectible set tell the origin of musical magic"). Hark design, owner may change; the
// SYN lineage follows lilsynn.com/lore.html (SYNITH = the feeling synthesizers make, frisson).
export const MUSIC_MEMORIES = {
  1: ['The First Hum', 'Before there were songs, the meadow hummed. Whoever listened long enough felt the hair on their arms rise. The old people called that shiver the first magic.'],
  2: ['The Bell Makers', 'The kings of the Lost Kingdom cast bells to keep the shiver. The bells kept the sound, but not the feeling.'],
  3: ['Wind Harps', 'On the Skybound Isles the islanders strung harps between the rocks and let the wind play. A note held long enough lifted stones.'],
  4: ['Neon Static', 'In Shadow City the shiver came back through speakers and static. The kids called it SYN: the feeling a synth gives you right before the drop.'],
  5: ['Songs Underwater', 'Whales learned it first. A song sung underwater travels for miles; the Pink Whale still carries one.'],
  6: ['The Forgotten Choir', 'A choir that forgot its words kept singing the melody. Magic does not need words. It needs someone to mean it.'],
  7: ['Star Chords', 'Every star has a pitch. Three stars in a row make a chord; three, six, nine of them open doors.'],
  8: ['The Silent Note', 'In the Shadow Dimension a note was stolen and replaced with silence. Silence is a note too. It is the one you play when you listen.'],
  9: ['The Sunrise Song', 'The last musical memory is a song he never played for her. Music is magic only when you share it.'],
};
// Shadow Man's hidden lore pieces: a black feather each (lilsynn.com sticker "Feather gift"). Hark design, owner may change.
export const SM_FEATHERS = {
  1: 'He was there the day the meadow first hummed. Nobody saw him, because nobody was looking at the shadows.',
  2: 'Kings asked him to guard their pride. He guarded it until it crumbled, then swept the stones.',
  3: 'He learned to fly from the islanders\u2019 kites. He never told them; he just held the strings when the wind dropped.',
  4: 'In the city he slept under the billboards and listened to every song played too loud through a closed window.',
  5: 'He cannot swim. He walked the sea floor for a year to find one lost note, and he found it.',
  6: 'The Keeper keeps the memories. The Shadow Man keeps the ones that hurt too much to look at, until you are ready.',
  7: 'Among the stars he wore a different coat every night. None of them fit. The patient part of someone never fits anywhere but home.',
  8: 'He was never a monster. He was the dark you need to see the porch light.',
  9: 'At sunset, when it is all over, he would like to sit with them. Just once. Just to watch.',
};
// The attic letters (owner notes 2026-12-04: "letters about his adoption; the game only hints at this slowly across the letters").
// Text = Hark design, owner may change. The last one is read only near the end, when the Cat brings it.
export const ATTIC_LETTERS = [
  ['A Birthday Card', 'A card with a cartoon lion on it, the corners soft from being handled.', 'Happy first birthday with us, little man. We waited so long for you. Love, Mom & Dad'],
  ['A Folded Form', 'Agency paper. Most of it is blacked out with a marker. One line is not.', 'Placement: final.'],
  ['A Photograph', 'A young woman on a hospital bed holding a baby wrapped in a yellow blanket. On the back, in handwriting he does not know:', 'I named you before I let you go.'],
  ['A Sealed Envelope', 'His name on the front, in the same handwriting. Never opened. He turns it over twice and puts it back in the box.', 'Not yet.'],
];
export const LAST_LETTER = ['The Letter', 'My boy. I was nineteen and I had nothing to give you but a chance. Every year on your birthday I sing to you, even though you can\u2019t hear me. Letting you go was not the opposite of loving you. It was all of it. \u2014 Mom'];
export const NEVER_KNOWN_ID = '1gkP5_puUejRdatqgUjj7PG3W3ys2IpJM';   // "Never Known" (tracklist.json; owner: the attic song)

// ---------------- helpers ----------------
const S0 = s => { s.memories = s.memories || []; s.flags = s.flags || {}; return s; };
export const realmMemCount = s => (s.memories || []).filter(m => /^realm_\d_[12]$/.test(m)).length;
export const musicMemCount = s => (s.memories || []).filter(m => /^music_\d$/.test(m)).length;
export const featherCount = s => (s.memories || []).filter(m => /^feather_\d$/.test(m)).length;
const shardMet = (s, realm) => { const L = s.lvl || {}; const lo = (realm - 1) * 41 + 3, hi = realm * 41 + 2; return Object.keys(L).some(k => { const m = /^shard(\d+)t$/.exec(k); return m && +m[1] >= lo && +m[1] <= hi && L[k] >= 1; }); };

// gold frame (no textures: two glow materials), parented to the level root so the level frees it
function goldFrame(w, name, pos, yaw, { canvas = '#1a1024', cracked = false, faded = false } = {}) {
  const s = G.scene, n = new B.TransformNode(name, s); n.parent = w.root || null; n.position.copyFrom(pos); n.rotation.y = yaw;
  const gold = glowMat('memGold', '#ffcf5a', faded ? 0.25 : 1.1), cv = pbr('memCanvas_' + canvas, { color: canvas, rough: 0.9 });
  const bx = (nm, W, H, D, x, y, m) => { const b = B.MeshBuilder.CreateBox(nm, { width: W, height: H, depth: D }, s); b.position.set(x, y, 0); b.material = m; b.parent = n; b.isPickable = false; return b; };
  bx('memPost', 0.08, 1.1, 0.08, 0, 0.55, gold); bx('memCanvas', 0.62, 0.8, 0.03, 0, 1.5, cv);
  bx('memG', 0.78, 0.08, 0.06, 0, 1.94, gold); bx('memG', 0.78, 0.08, 0.06, 0, 1.06, gold); bx('memG', 0.08, 0.88, 0.06, -0.35, 1.5, gold); bx('memG', 0.08, 0.88, 0.06, 0.35, 1.5, gold);
  if (cracked) { const c = bx('memCrack', 0.04, 0.9, 0.035, 0.05, 1.5, glowMat('memCrackM', '#a8e8ff', 1.6)); c.rotation.z = 0.5; }
  if (faded) n.getChildMeshes().forEach(m => { m.visibility = 0.35; });
  return n;
}
function feather(w, pos) { const s = G.scene, n = new B.TransformNode('smFeather', s); n.parent = w.root || null; n.position.copyFrom(pos);
  const m = glowMat('smFeatherM', '#3a1450', 0.9); const v = B.MeshBuilder.CreateCylinder('smFeatherV', { height: 0.7, diameterTop: 0, diameterBottom: 0.18, tessellation: 4 }, s); v.scaling.z = 0.25; v.material = m; v.parent = n; v.position.y = 0.9; v.rotation.z = 0.35; v.isPickable = false;
  return n; }

// ---------------- realm memories, musical memories, feathers (called from levels-flow setupEntities) ----------------
export function placeRealmMemories(g, L, w, P) {
  if (!L || L.secret || !L.R || !L.i || !P) return; const s = S0(g.s), r = L.R.id; if (!REALM_MEMORIES[r]) return;
  const H = (x, z) => w.groundAt(x, z); const base = P.rest || P.start;
  const put = (id, at, label, act, opts = {}) => { const p = V3(at.x, H(at.x, at.z), at.z); g.removeInteract(id); g.addInteract(id, p.add(V3(0, 1, 0)), label, act, Object.assign({ verb: 'Look', r: 2.4 }, opts)); return p; };
  if (L.i === 9 || L.i === 27) { const k = L.i === 9 ? 1 : 2, slot = `realm_${r}_${k}`, M = REALM_MEMORIES[r][k - 1];
    const at = base.add(V3(P.side ? P.side * 3.2 : 3.2, 0, 3)), cracked = k === 2 && !!SHARD_REALMS[r], faded = k === 1;
    const frame = goldFrame(w, 'memFrame_' + slot, V3(at.x, H(at.x, at.z), at.z), Math.PI, { cracked: cracked && !shardMet(s, r), faded: faded && !(s.flags.keeperMemories > 0) });
    w.memFrame = frame;
    put('rmem', at, 'Look at the memory', async () => {
      if (k === 1 && !(s.flags.keeperMemories > 0)) { UI.toast('The frame is faded, the picture only a smudge of gold. Someone with a lantern could bring it back.'); return; }
      if (cracked && !shardMet(s, r)) { UI.toast('The glass is cracked right through the picture. The Shardwright mends broken things; find him in this realm.'); return; }
      const first = !s.memories.includes(slot); if (first) { s.memories.push(slot); g.addXP && g.addXP(10); g.save && g.save(); }
      frame.getChildMeshes().forEach(m => { m.visibility = 1; }); Audio.sfx('bell');
      await UI.card(`<small>A memory \u00b7 ${L.R.name}</small><h2>${M[0].toUpperCase()}</h2><p>${M[1]}${M[2] ? `<br><i>\u201c${M[2]}\u201d</i>` : ''}${cracked ? `<br><small style="color:#a8e8ff">${SHARD_REALMS[r]}</small>` : ''}</p>${first ? `<small>Kept in your Journal \u00b7 ${realmMemCount(s)} / 18</small>` : ''}`, 4800);
      g.emit && g.emit('memory', slot); }); }
  if (L.i === 18 && MUSIC_MEMORIES[r]) { const slot = 'music_' + r, M = MUSIC_MEMORIES[r]; const at = (P.pocket || base).add(V3(0, 0, -3));
    const n = goldFrame(w, 'musMem_' + r, V3(at.x, H(at.x, at.z), at.z), 0, { canvas: '#24104a' }); n.scaling.setAll(0.8);
    put('mmem', at, 'Listen to the musical memory', async () => { const first = !s.memories.includes(slot); if (first) { s.memories.push(slot); g.addXP && g.addXP(10); g.save && g.save(); }
      try { FX.notes(g.player.pos.add(V3(0, 1.6, 0)), 10, '#c9a2ff'); Audio.sfx('mana'); } catch (e) {}
      await UI.card(`<small>Musical memory \u00b7 ${musicMemCount(s)} / 9</small><h2>${M[0].toUpperCase()}</h2><p>${M[1]}</p>`, 5200); }, { verb: 'Listen' }); }
  if (L.i === 33 && SM_FEATHERS[r]) { const slot = 'feather_' + r; if (s.memories.includes(slot)) return; const at = (P.pocket || base).add(V3(P.side ? -P.side * 4 : -4, 0, 2));
    const f = feather(w, V3(at.x, H(at.x, at.z), at.z));
    put('smfeather', at, 'Pick up the black feather', async () => { g.removeInteract('smfeather'); f.dispose(false, true); if (!s.memories.includes(slot)) s.memories.push(slot); g.addXP && g.addXP(10); g.save && g.save(); Audio.sfx('heart');
      await UI.card(`<small>Shadow Man's lore \u00b7 feather ${featherCount(s)} / 9</small><h2>A BLACK FEATHER</h2><p><i>${SM_FEATHERS[r]}</i></p>`, 5200); }, { verb: 'Pick up' }); }
}
// Journal rows (ui.js): [{ title, text, quote, kind }]
export function journalRows(s) {
  const out = []; const m = new Set(s.memories || []);
  for (let r = 1; r <= 9; r++) for (let k = 1; k <= 2; k++) if (m.has(`realm_${r}_${k}`)) { const M = REALM_MEMORIES[r][k - 1]; out.push({ kind: 'realm', title: M[0], text: M[1] + (k === 2 && SHARD_REALMS[r] ? ' ' + SHARD_REALMS[r] : ''), quote: M[2] }); }
  for (let r = 1; r <= 9; r++) if (m.has('music_' + r)) out.push({ kind: 'music', title: MUSIC_MEMORIES[r][0], text: MUSIC_MEMORIES[r][1], quote: '' });
  for (let r = 1; r <= 9; r++) if (m.has('feather_' + r)) out.push({ kind: 'feather', title: 'Black feather ' + r, text: SM_FEATHERS[r], quote: '' });
  for (let i = 0; i < ATTIC_LETTERS.length; i++) if (m.has('letter_' + i)) out.push({ kind: 'letter', title: ATTIC_LETTERS[i][0], text: ATTIC_LETTERS[i][1], quote: ATTIC_LETTERS[i][2] });
  if (m.has('letter_last')) out.push({ kind: 'letter', title: LAST_LETTER[0], text: LAST_LETTER[1], quote: '' });
  return out;
}

// ---------------- endings (README 3.9) ----------------
export function rescueLevels() { return window.__rthRescueLevels || 0; }
export async function endingStatus(g) {
  const s = S0(g.s); const { levelSpec, TOTAL_LEVELS } = await import('./levels-data.js'); const { HOME_MEMORIES } = await import('./memories-data.js');
  let resc = 0; for (let n = 3; n <= TOTAL_LEVELS; n++) if (levelSpec(n).obj === 'rescue') resc++;
  const cheated = !!(s.cheated || (Store.codes && Store.codes.cheated));
  const home = (s.memories || []).filter(m => /^home_/.test(m) && HOME_MEMORIES[m.slice(5)]).length;
  const dreams = ['cloud', 'garden', 'crystal', 'sweet', 'music', 'kitten'].filter(k => s.flags['dw_' + k]).length;
  const secrets = [1001, 1002, 1003].filter(n => s.lvl && s.lvl.done && s.lvl.done[n]).length;
  const catq = Object.keys(s.catq || {}).filter(k => s.catq[k]).length;
  const need = { home: [home, 9], realm: [realmMemCount(s), 18], music: [musicMemCount(s), 9], feathers: [featherCount(s), 9], kittens: [Math.min(s.kittens || 0, resc), resc], dreams: [dreams, 6], secrets: [secrets, 3], catQuests: [catq, 3] };
  const complete = Object.values(need).every(([a, b]) => a >= b);
  return { cheated, true: !cheated, completionist: !cheated && complete, shadow: featherCount(s) >= 9, need };
}
// after the concert, before the credits (levels-flow reunion). Returns the endings earned this time.
export async function playEndings(g, at) {
  const s = S0(g.s); s.endings = s.endings || {}; const st = await endingStatus(g); const got = ['standard'];
  if (st.true) got.push('true'); if (st.completionist) got.push('completionist'); if (st.shadow) got.push('shadow');
  if (st.shadow && at) await shadowEnding(g, at);
  for (const e of got) s.endings[e] = 1;
  if (st.true) { s.flags.ngPlus = 1; Store.codes.ngPlus = 1; try { Store.saveCodes(); } catch (e) {} }
  g.save && g.save();
  const T = { standard: ['THE END', 'You finished ROAD TO HER.'], true: ['TRUE ENDING', 'No cheat codes. New Game+ is open: the Secret Opening and The Wish.'], completionist: ['COMPLETIONIST', 'Every memory, every kitten, every secret, every side quest.'], shadow: ['SECRET ENDING', 'Together at sunset.'] };
  const top = got[got.length - 1] === 'shadow' && got.length > 1 ? got[got.length - 2] : got[got.length - 1];
  await UI.card(`<small>${got.map(e => T[e][0]).join(' \u00b7 ')}</small><h2>${T[top][0]}</h2><p>${got.filter(e => e !== 'standard').map(e => T[e][1]).join('<br>') || T.standard[1]}</p>${!st.true ? '<small>Finish without cheat codes for the True ending.</small>' : ''}`, 5200);
  return got;
}
// Secret Shadow Man lore ending: lilsynn.com's last lore picture, "Shadow Man, LIL SYNN, the girl in the yellow dress and the cat
// together at sunset". Built from the reunion's own actors in the arena.
async function shadowEnding(g, at) {
  const { Cutscene } = await import('./story.js'); const w = g.world, A = g.actors; const y = w.groundAt(at.x, at.z);
  const girl = A.GIRL, sm = A.SHADOW_MAN, cat = g.story && g.story.cat;
  girl.setEnabled(true); sm.setEnabled(true); girl.setPos(at.x - 0.8, y, at.z); sm.setPos(at.x + 1.6, y, at.z + 0.2); g.player.teleport(V3(at.x, y, at.z), 0);
  for (const a of [girl, sm]) a.setYaw(0); if (cat && cat.place) cat.place(V3(at.x + 0.6, y, at.z - 0.4));
  try { if (w.setTime) w.setTime(18.6); } catch (e) {}
  await new Cutscene(g, [
    { cam: { pos: [at.x + 0.4, y + 1.6, at.z - 7], look: [at.x + 0.4, y + 1.2, at.z], pos2: [at.x + 0.4, y + 2.4, at.z - 10] }, dur: 4.5, line: ['', 'Later, when the stage is dark, four of them sit on the grass and watch the sun go down.'] },
    { cam: { pos: [at.x + 3, y + 1.7, at.z - 2], look: [at.x + 1.6, y + 1.5, at.z + 0.2] }, line: ['SHADOW MAN', 'Nine feathers. You found every one. I dropped them so somebody would know where I had been.'] },
    { cam: { pos: [at.x - 2, y + 1.6, at.z - 2], look: [at.x, y + 1.4, at.z] }, line: ['LIL SYNN', 'Stay. Just for the sunset.'] },
    { cam: { pos: [at.x + 0.4, y + 1.3, at.z - 6], look: [at.x + 0.4, y + 1.0, at.z] }, dur: 4.5, line: ['', 'Shadow Man, LIL SYNN, the girl in the yellow dress and the Cat, together at sunset.'] },
  ]).run();
}

// ---------------- press-and-hold paper (DECISIONS 13: hold to unfold; let go early and it folds back; reading completes only on a full hold) ----------------
const CSS = `#rthPaper{position:fixed;inset:0;z-index:8500;background:rgba(8,4,14,.78);display:flex;align-items:center;justify-content:center;flex-direction:column;gap:14px;font-family:inherit;user-select:none;-webkit-user-select:none;touch-action:none}
#rthPaper .pp{width:min(86vw,520px);background:#efe4cf;color:#2a1e14;border-radius:4px;box-shadow:0 10px 40px #000a;padding:18px 22px;transform-origin:50% 0;font-family:Georgia,serif;line-height:1.45;overflow:hidden}
#rthPaper .pp h3{margin:0 0 8px;font-size:18px;letter-spacing:.06em}#rthPaper .pp p{margin:6px 0;font-size:15px}#rthPaper .pp i{color:#5a2a6a}
#rthPaper .hold{background:#ff4fd8;color:#fff;border:0;border-radius:999px;padding:12px 26px;font:inherit;font-weight:700;font-size:15px;position:relative;overflow:hidden;cursor:pointer}
#rthPaper .hold b{position:absolute;left:0;top:0;bottom:0;background:#ffffff55;width:0}#rthPaper .x{background:none;border:1px solid #ffffff55;color:#fff;border-radius:999px;padding:6px 14px;font:inherit;font-size:13px;cursor:pointer}`;
export function holdRead(title, text, quote = '', { secs = 2.6, closable = true } = {}) {
  return new Promise(resolve => {
    if (!document.getElementById('rthPaperCss')) { const st = document.createElement('style'); st.id = 'rthPaperCss'; st.textContent = CSS; document.head.appendChild(st); }
    const el = document.createElement('div'); el.id = 'rthPaper'; const was = Input.uiOpen; Input.uiOpen = true;
    el.innerHTML = `<div class="pp"><h3>${title}</h3><p>${text}</p>${quote ? `<p><i>\u201c${quote}\u201d</i></p>` : ''}</div><button class="hold">Hold to unfold the paper<b></b></button>${closable ? '<button class="x">Put it back</button>' : ''}`;
    document.body.appendChild(el); const pp = el.querySelector('.pp'), bar = el.querySelector('.hold b'), btn = el.querySelector('.hold');
    let k = 0, holding = false, raf, last = performance.now(), done = false;
    const fin = ok => { if (done) return; done = true; cancelAnimationFrame(raf); window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true); el.remove(); Input.uiOpen = was; resolve(ok); };
    const step = now => { const dt = Math.min(0.1, (now - last) / 1000); last = now; k = Math.max(0, Math.min(1, k + (holding ? dt / secs : -dt / 0.8)));
      pp.style.transform = `scaleY(${0.08 + 0.92 * k})`; pp.style.opacity = String(0.5 + k * 0.5); bar.style.width = (k * 100) + '%';
      btn.firstChild.textContent = holding ? 'Unfolding\u2026' : 'Hold to unfold the paper';
      if (k >= 1) { pp.style.transform = 'none'; btn.firstChild.textContent = 'Done reading'; btn.onclick = () => fin(true); el._test.done = () => fin(true); setTimeout(() => fin(true), 4000 + text.length * 45); return; } raf = requestAnimationFrame(step); };
    const on = e => { e.preventDefault(); holding = true; }, off = () => { holding = false; };
    btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off); btn.addEventListener('pointerleave', off); btn.addEventListener('pointercancel', off);
    const kd = e => { if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); holding = true; } if (e.code === 'Escape' && closable) fin(false); };
    const ku = e => { if (e.code === 'Space' || e.code === 'KeyE' || e.code === 'Enter') holding = false; };
    window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true);
    const x = el.querySelector('.x'); if (x) x.onclick = () => fin(false);
    el._test = { hold: v => { holding = v; }, k: () => k };   // tests
    raf = requestAnimationFrame(step);
  });
}

// ---------------- the attic (meadow; called from story.js after the rooms are set up) ----------------
export function installAttic(g, W) {
  const R = W && W.rooms; if (!R || !R.rooms || !R.rooms.attic) return; const at = R.rooms.attic, s = S0(g.s);
  const spots = at.letterSpots || []; if (!spots.length) return;
  const [x0, x1, y0, y1, z0, z1] = at.aabb; const O = at.origin || V3(0, 0, 0);
  const inAttic = () => { const p = g.player.pos, lx = p.x - O.x, lz = p.z - O.z; return R.isOpen('attic') && lx > x0 && lx < x1 && lz > z0 && lz < z1 && p.y > y0 - 0.6 && p.y < y1 + 0.5; };
  W._inAttic = inAttic;
  ATTIC_LETTERS.forEach((Lt, i) => { const p = spots[i % spots.length]; g.removeInteract('letter' + i);
    g.addInteract('letter' + i, p, i === 3 ? 'Look at the sealed envelope' : 'Read a letter from the box', async () => {
      if (i === 3 && s.flags.finished && !s.flags.atticRead) return lastLetter(g, W);
      const ok = await holdRead(Lt[0], Lt[1], Lt[2]); if (!ok) { UI.toast('He folds it back and puts it in the box.'); return; }
      if (!s.memories.includes('letter_' + i)) { s.memories.push('letter_' + i); g.addXP && g.addXP(5); g.save && g.save(); } },
      { verb: 'Read', r: 1.7, enabled: () => inAttic() && !g.cut }); });
  // "Never Known" is the attic's area song (owner: "a fixed area song like training")
  let inside = false;
  W.updaters && W.updaters.push(() => { const now = inAttic() && g.state === 'play'; if (now === inside) return; inside = now;
    if (now) { Audio.setFixed(NEVER_KNOWN_ID); if (s.flags.finished && !s.flags.atticRead && !g.cut) setTimeout(() => { if (inAttic() && !g.cut && !s.flags.atticRead) lastLetter(g, W); }, 900); }
    else if (Audio.fixedId === NEVER_KNOWN_ID) Audio.clearFixed(); });
}
// near the end (after the reunion; owner: "Near the end of the game the Cat makes LIL SYNN read them. He says 'she did love me...' and
// cries as the Girl hugs him"). The Cat brings the sealed envelope; the reading itself is the press-and-hold paper (closable: false).
export async function lastLetter(g, W) {
  if (g._atticBusy) return; g._atticBusy = 1; const s = S0(g.s);
  try {
    const { Cutscene } = await import('./story.js'); const p = g.player.pos.clone(), y = p.y; const cat = g.story && g.story.cat; const girl = g.actors.GIRL; const yaw = g.player.yaw || 0;
    const fx = Math.sin(yaw), fz = Math.cos(yaw);
    Audio.setFixed(NEVER_KNOWN_ID);
    await new Cutscene(g, [
      { cam: { pos: [p.x - fz * 1.6 + fx * 1.4, y + 1.4, p.z + fx * 1.6 + fz * 1.4], look: [p.x, y + 0.5, p.z] }, dur: 3.2, line: ['', 'The Cat hops onto the box of letters, digs one paw in, and drags out the sealed envelope.'],
        act: () => { if (cat && cat.place) cat.place(V3(p.x + fx * 1.2, y, p.z + fz * 1.2)); } },
      { cam: { pos: [p.x + fx * 1.8, y + 1.5, p.z + fz * 1.8], look: [p.x, y + 1.3, p.z] }, line: ['LIL SYNN', "I can't. Not that one."] },
      { cam: { pos: [p.x - fz * 1.2 + fx * 0.6, y + 0.6, p.z + fx * 1.2 + fz * 0.6], look: [p.x + fx * 0.8, y + 0.2, p.z + fz * 0.8] }, dur: 3, line: ['', 'The Cat sets it on his boot and sits on his foot, so he can\u2019t walk away.'] },
    ]).run();
    let ok = false; while (!ok) ok = await holdRead(LAST_LETTER[0], LAST_LETTER[1], '', { secs: 3.4, closable: false });
    if (!s.memories.includes('letter_last')) s.memories.push('letter_last');
    girl.setEnabled(true); girl.setPos(p.x - fx * 1.4, y, p.z - fz * 1.4); girl.setYaw(yaw);
    await new Cutscene(g, [
      { cam: { pos: [p.x + fx * 1.6 - fz * 0.8, y + 1.5, p.z + fz * 1.6 + fx * 0.8], look: [p.x, y + 1.4, p.z] }, line: ['LIL SYNN', 'she did love me...'] },
      { cam: { pos: [p.x - fz * 2.2, y + 1.6, p.z + fx * 2.2], look: [p.x, y + 1.3, p.z] }, dur: 4, line: ['', 'He cries. She comes up the attic stairs without a word and wraps her arms around him.'],
        act: () => { girl.setPos(p.x - fx * 0.45, y, p.z - fz * 0.45); girl.setYaw(yaw); } },
      { cam: { pos: [p.x - fz * 1.6 + fx * 1.2, y + 1.6, p.z + fx * 1.6 + fz * 1.2], look: [p.x, y + 1.4, p.z] }, line: ['HER', "I've got you. I'm right here."] },
    ]).run();
    s.flags.atticRead = 1; g.addXP && g.addXP(50); g.save && g.save(); g.emit && g.emit('atticRead');
    UI.toast('\ud83d\udc31 The Cat\u2019s mission: the attic letters \u2714');
  } finally { g._atticBusy = 0; }
}

// ---------------- reunion: she ties the bow back in her hair (README 3.8) ----------------
export function tieBowStep(g, girl, kp, y) {
  return { cam: { pos: [kp.x - 1.1, y + 1.75, kp.z + 0.2], look: [kp.x, y + 1.6, kp.z + 1.5] }, dur: 3.4, line: ['', 'She takes the yellow bow from his hand and ties it back in her hair.'],
    act: () => { try { if (girl._hairBow && !girl._hairBow.isDisposed()) return; const s = G.scene; const bw = B.MeshBuilder.CreateTorus('hairBow', { diameter: 0.1, thickness: 0.035, tessellation: 10 }, s);
      bw.scaling.set(2, 1, 1); bw.material = pbr('bowMat3', { color: '#ffd23f', rough: 0.45, sheen: 1, emissive: '#ffb000', ei: 0.5 }); bw.parent = girl.pivot; bw.position.set(0, 1.6, -0.1); bw.isPickable = false; girl._hairBow = bw;
      g.s.flags.bowTied = 1; FX.burst(girl.pivot.position.add(V3(0, 1.6, 0)), '#ffd23f', 16); Audio.sfx('heart'); } catch (e) {} } };
}

// ---------------- Lost Kittens quest log (README 6.12; README 187, Hark design, owner may change) ----------------
// one kitten per "rescue" level; each has a name and a personality; all of them home = a reward (extras1218.js achTick)
const KIT_NAMES = [['Biscuit', 'brave, climbs everything'], ['Mochi', 'sleepy, purrs like a motor'], ['Pixel', 'chases light'], ['Juniper', 'shy, hides in boots'], ['Tango', 'dances when music plays'], ['Pepper', 'sneezes at flowers'], ['Nova', 'stares at the stars'], ['Olive', 'steals socks'], ['Echo', 'meows back at everything'], ['Fig', 'tiny and very loud']];
let _resc = null; export function rescueLevelList() { if (_resc) return _resc; _resc = []; for (let n = 3; n <= TOTAL_LEVELS; n++) if (levelSpec(n).obj === 'rescue') _resc.push(n); return _resc; }
export function kittenLog(s) { const D = (s.lvl && s.lvl.done) || {}; return rescueLevelList().map((n, i) => { const [nm, p] = KIT_NAMES[i % KIT_NAMES.length]; return { n, name: nm + (i >= KIT_NAMES.length ? ' ' + (Math.floor(i / KIT_NAMES.length) + 1) : ''), personality: p, home: !!D[n] }; }); }
