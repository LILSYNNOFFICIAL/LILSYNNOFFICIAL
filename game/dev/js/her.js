// ROAD TO HER: PLAY AS HER (README 3.10, owner log 46; README 191, Hark). Code YELLOW DRESS / ROSIE -> Store.rosie. The roles are reversed:
// the actors are already swapped in main.js (the player is the Girl model under the LIL_SYNN key, the companion "girl" is LIL SYNN's model),
// so the opening keeps its staging and only the words / props change. Owner text (README 3.10) is used where it exists; the rest is
// Hark design, owner may change (docs/DESIGN_DECISIONS_2026-12-16.md "2026-12-19 Play as Her").
//  - Opening: he gives her the silver heart locket, she says "That's why you're stupid!", he runs out dropping broken hearts and leaves
//    his pink sunglasses behind, so for the first time his strikingly beautiful BLUE EYES show. Shadow Man: "the only way to calm him is his glasses".
//  - Training: she returns his glasses (his eyes are hidden again). Finale: The Mirror is HERSELF, the reunion ends with her holding out his glasses.
//  - Mage kit: Heart Bow, Moon Staff, Star Orb + Arcane Arrow, Star Burst, Moon Heal, Musical Healing, AoE Singing Attack, Ultimate Vocal
//    (Sonic Blast = Sonic Singing Blast, Harmony Shield already exist). Unarmed move: the SHOVE.
import { G, pbr } from './gfx.js';
import { UI, CARDS, WEAPONS } from './ui.js';
import { CARD_ICON, WEAPON_ICON } from './icons.js';
import { Store } from './save.js';
import { Audio } from './audio.js';
import { FX } from './entities.js';
const B = window.BABYLON; const V3 = (x, y, z) => new B.Vector3(x, y, z);

// ---------- the mage kit (numbers PROPOSED) ----------
Object.assign(WEAPONS, {
  heartbow: { ic: '\u{1F498}', name: 'Heart Bow', dmg: 13, range: 17, cd: 0.42, kind: 'ranged', proj: 'star', price: 0, her: true },
  moonstaff: { ic: '\u{1F319}', name: 'Moon Staff', dmg: 11, range: 15, cd: 0.4, kind: 'ranged', proj: 'note', price: 0, her: true },
  starorb: { ic: '\u{1F52E}', name: 'Star Orb', dmg: 19, range: 13, cd: 0.7, kind: 'ranged', proj: 'star', price: 0, her: true },
});
Object.assign(WEAPON_ICON, { heartbow: 'bow2', moonstaff: 'wand', starorb: 'sparkle' });
const HER_CARDS = {
  arcanearrow: { ic: '\u{1F3F9}', name: 'Arcane Arrow', desc: 'Her: one piercing arrow of light \u00d73.4 at your target (6 mana)', cd: 3, atk: 'shot', mult: 3.4, mana: 6, her: true },
  starburst: { ic: '\u2B50', name: 'Star Burst', desc: 'Her: a burst of stars, area 5.5 m, \u00d72.6 (12 mana)', cd: 9, atk: 'area', r: 5.5, mult: 2.6, mana: 12, color: '#ffe36a', her: true },
  moonheal: { ic: '\u{1F319}', name: 'Moon Heal', desc: 'Her: mends 2 hearts (8 mana)', cd: 14, atk: 'heal', heal: 2, mana: 8, her: true },
  musicheal: { ic: '\u{1F3B6}', name: 'Musical Healing', desc: 'Her: mends 3 hearts and a 4 s Kind Heart shield (16 mana)', cd: 26, atk: 'heal', heal: 3, t: 4, mana: 16, her: true },
  singaoe: { ic: '\u{1F3A4}', name: 'AoE Singing Attack', desc: 'Her: a ring of song, area 7 m, \u00d73 (20 mana)', cd: 14, atk: 'area', r: 7, mult: 3, mana: 20, color: '#ff8fd0', her: true },
  ultimatevocal: { ic: '\u{1F31F}', name: 'Ultimate Vocal Ability', desc: 'Her: the note she never sang, area 10 m, \u00d77 (40 mana)', cd: 60, atk: 'area', r: 10, mult: 7, mana: 40, color: '#ffffff', her: true },
};
Object.assign(CARDS, HER_CARDS);
Object.assign(CARD_ICON, { arcanearrow: 'bow2', starburst: 'sparkle', moonheal: 'heart', musicheal: 'note', singaoe: 'sonic', ultimatevocal: 'sparkle' });
// what she has earned: [player level, weapon or card]
export const HER_KIT = [[1, 'w', 'heartbow', 'bowGiven'], [1, 'c', 'arcanearrow', 'bowGiven'], [3, 'c', 'starburst'], [5, 'c', 'moonheal'], [5, 'w', 'moonstaff'], [8, 'c', 'harmony'], [10, 'w', 'starorb'],
  [12, 'c', 'sonic'], [15, 'c', 'musicheal'], [20, 'c', 'singaoe'], [40, 'c', 'ultimatevocal']];
export function herKit(g) {
  const s = g.s; if (!s || !Store.rosie) return 0; let n = 0; s.weapons = s.weapons || {};
  for (const [lv, k, id, flag] of HER_KIT) { if ((s.level || 1) < lv || (flag && !s.flags[flag] && !s.trainingDone && !s.flags.skipTraining)) continue;
    if (k === 'w') { if (!s.weapons[id]) { s.weapons[id] = 1; n++; UI.toast(`${WEAPONS[id].ic} New weapon: ${WEAPONS[id].name}`, 3400); if (!s.herArmed) { s.herArmed = 1; s.weapon = id; g.attachWeapon && g.attachWeapon(); } } }
    else if (!s.cards.includes(id)) { s.cards.push(id); n++; UI.toast(`${CARDS[id].ic} New ability: ${CARDS[id].name}`, 3400); const hb = s.hotbar; if (hb && hb.includes(null)) hb[hb.indexOf(null)] = id; else if (hb) { const i = hb.findIndex((c, ix) => ix > 0 && !c); if (i > 0) hb[i] = id; } } }
  if (n) { s.maxMana = Math.max(s.maxMana || 0, 60); UI.updateHud(); }
  return n;
}
let _t = 0, _wrapped = null;
export function herTick(g, dt) {
  if (!Store.rosie || !g.s) return; if ((_t -= dt) > 0) return; _t = 2;
  if (_wrapped !== g) { _wrapped = g; const strike = g.strike.bind(g);   // the SHOVE: unarmed (Music Notes) she shoves instead of throwing notes
    g.strike = function () { const s = this.s; if (s.weapon && s.weapon !== 'notes') return strike(); if ((this.cool.strike || 0) > 0) return; this.cool.strike = 0.55;
      const p = this.player; this.autoFace(3); p.a.attack(1.6); this.attacking = 0.22; Audio.sfx('swing'); FX.floatText('SHOVE', p.pos.add(V3(0, 2.2, 0)), 'gold');
      setTimeout(() => this.meleeHit(2.3, 8 * this.dmgMul(), { kb: 11, tag: 'SHOVE', strike: true }), 90); this.emit && this.emit('strike'); }; }
  try { herKit(g); } catch (e) { console.warn('herKit', e); }
}

// ---------- the opening, reversed (story.js prologue calls herPrologue(steps, story) when Store.rosie) ----------
const SUN = { diameter: 0.07 };
export function herGlasses(actor, on) {   // his pink sunglasses on his face (training and ever after)
  try { if (actor._hisShades && !actor._hisShades.isDisposed()) { actor._hisShades.setEnabled(on); return; } if (!on) return; const head = actor.bone('head'); const root = new B.TransformNode('hisShades', G.scene);
    const m = pbr('hisShadesMat', { color: '#ff4fa8', metal: 0.3, rough: 0.2, emissive: '#ff2d8a', ei: 0.35 });
    for (const sx of [-1, 1]) { const d = B.MeshBuilder.CreateCylinder('sh' + sx, { height: 0.012, diameter: 0.075, tessellation: 14 }, G.scene); d.rotation.x = Math.PI / 2; d.position.set(sx * 0.042, 0, 0); d.material = m; d.parent = root; d.isPickable = false; }
    const br = B.MeshBuilder.CreateBox('shb', { width: 0.03, height: 0.008, depth: 0.008 }, G.scene); br.material = m; br.parent = root; br.isPickable = false;
    const k = 1 / actor.scale; root.parent = head || actor.body; root.scaling.setAll(k); root.position.set(0, 0.07 * k, 0.1 * k); actor._hisShades = root; } catch (e) { console.warn('glasses', e); }
}
export function herEyes(actor, on) {   // his strikingly beautiful blue eyes (README 3.10): the only time they are ever shown
  try { if (actor._hisEyes && !actor._hisEyes.isDisposed()) { actor._hisEyes.setEnabled(on); return; } if (!on) return; const head = actor.bone('head'); const root = new B.TransformNode('hisEyes', G.scene);
    const iris = pbr('hisEyeMat', { color: '#2f9bff', rough: 0.05, emissive: '#1b7dff', ei: 0.7 }), wh = pbr('hisEyeWhite', { color: '#f4f8ff', rough: 0.2, emissive: '#bcd8ff', ei: 0.15 });
    for (const sx of [-1, 1]) { const w = B.MeshBuilder.CreateSphere('ew' + sx, { diameter: 0.05, segments: 8 }, G.scene); w.scaling.set(1, 0.7, 0.35); w.position.set(sx * 0.042, 0, 0); w.material = wh; w.parent = root; w.isPickable = false;
      const ir = B.MeshBuilder.CreateSphere('ei' + sx, { diameter: 0.03, segments: 8 }, G.scene); ir.scaling.set(1, 1, 0.4); ir.position.set(sx * 0.042, 0, 0.007); ir.material = iris; ir.parent = root; ir.isPickable = false; }
    const k = 1 / actor.scale; root.parent = head || actor.body; root.scaling.setAll(k); root.position.set(0, 0.07 * k, 0.1 * k); actor._hisEyes = root; } catch (e) { console.warn('eyes', e); }
}
const R = (a, b) => [a, b];
export function herPrologue(steps, st) {
  const g = st.g, A = st.A; const him = A.GIRL;   // the companion actor IS him in Her mode
  const L = (i, who, text) => { if (steps[i]) steps[i].line = [who, text]; };
  L(0, '', 'Morning. The big wooden house in the Enchanted Meadow.');
  L(1, 'LIL SYNN', 'I got you something. Open it.');
  L(2, '', 'A small box. Inside: a silver heart locket on a chain.');
  L(3, '', 'She puts it on. Nothing needs to be said.');
  L(4, '', 'Then she heads to her studio to work.');
  L(5, '', 'Later, he walks into the studio.');
  L(6, 'LIL SYNN', 'Can I play you the sunrise song?');
  L(7, 'HER', 'Not now.');
  L(8, 'LIL SYNN', 'I just want you to hear it.');
  L(9, 'HER', "Hear it? You don't even get what I'm doing in here!");
  L(10, 'LIL SYNN', "Then explain it to me. I'm trying.");
  L(11, 'HER', "That's why you're stupid!");
  L(13, 'LIL SYNN', '\u2026Okay.');
  L(14, '', 'He runs off crying, down the stairs and out of the front door, dropping broken hearts with every step. His pink sunglasses stay behind on the studio floor.');
  L(15, 'HER', '\u2026What did I just do?');
  L(16, '', 'The studio lights dim. Something rises out of the floor.');
  L(18, 'SHADOW MAN', 'You must become kind and patient with others, and most importantly, yourself.');
  L(19, 'SHADOW MAN', 'The fate of you two is now in jeopardy. I must train you if you want to win his heart back.');
  L(20, '', 'Outside, he stands crying in the garden among broken hearts.');
  L(21, 'HER', 'Wait!');
  L(22, 'SHADOW MAN', 'Not like that. The only way to calm him is his glasses.');
  L(23, 'SHADOW MAN', 'Take them. Go to him gently. Then we begin.');
  // his eyes show the moment he turns away from the studio (step 14 act runs first), his glasses become hers to carry (step 23)
  const a14 = steps[14] && steps[14].act; if (steps[14]) steps[14].act = (sk) => { if (a14) a14(sk); herEyes(him, true); };
  const a23 = steps[23] && steps[23].act; if (steps[23]) steps[23].act = (sk) => { UI.toast('\u{1F576}\uFE0F You picked up his pink sunglasses'); g.s.flags.hasBow = 1; g.s.flags.hasGlasses = 1; };
  const a4 = steps[4] && steps[4].act;
  if (steps[2]) { const a2 = steps[2].act; steps[2].act = (sk) => { if (a2) a2(sk); }; }
  const a20 = steps[20] && steps[20].act; if (steps[20]) steps[20].act = (sk) => { if (a20) a20(sk); herEyes(him, true); };
  return steps;
}
// the training scene: she gives his glasses back (replaces the yellow bow scene text)
export const HER_BOW_LINES = [
  ['', 'She walks to him and slides his pink sunglasses back onto his face. His blue eyes are hidden again.'],
  ['HER', "I'm sorry. I didn't mean it. I brought you something."],
  ['LIL SYNN', "\u2026Okay. I'll stay close. But you have to show me you mean it."],
  ['SHADOW MAN', "Sorry is a start, not an ending. Now, train. He'll follow you."],
];
export function herLessons(list, st) {
  const g = st.g, s = g.s; for (const l of list) {
    if (l.id === 'move') { l.obj = 'Go to him in the garden. Slowly.'; l.sm = 'First, go to him. Slowly. Nobody calms down because you rushed at them.'; }
    if (l.id === 'bow') { l.obj = 'Give him back his glasses. Gently.'; l.sm = 'Give him his glasses. Gently.'; l.start = () => g.addInteract('girlBow', () => st.girl.pos, 'Give back his sunglasses', () => st.bowScene(), { verb: 'Give' }); }
    if (l.id === 'letter') { l.sm = 'He left you a letter this morning. Read it.'; l.start = () => g.addInteract('mailbox', st.constructor && l.at ? l.at : g.player.pos, 'Read the letter', () => { g.removeInteract('mailbox'); UI.say('HIS LETTER', '"Good morning, my love. Breakfast is on the table. I\'ll be in the studio if you want to hear the sunrise song later. I love you. Even when you\'re grumpy."', () => { s.flags.letter = 1; }); }, { verb: 'Read' }); }
  } return list;
}
// the finale: The Mirror is HER at her worst; the reunion is mirrored; she holds out his glasses (README 3.10)
const SWAP = new Map([
  ['THE MIRROR. Him at his worst: the voice that said "That\'s why you\'re stupid".', 'THE MIRROR. Her at her worst: the voice that said "That\'s why you\'re stupid".'],
  ['Where is she?', 'Where is he?'],
  ['The castle. In its keep, a cage of crystal. She is inside.', 'The castle. In its keep, a cage of crystal. He is inside.'],
  ['You came. All this way.', 'You came. All this way.'],
  ["I'm sorry. For what I said, and for how long it took me to learn how to say this. I'm sorry.", "I'm sorry. For what I said, and for how long it took me to learn how to say this. I'm sorry."],
  ['He kneels in the grass and holds out an open hand. The duck stops. It tilts its head, then sets the bow down in his palm.', 'She kneels in the grass and holds out an open hand. The duck stops. It tilts its head, then sets his glasses down in her palm.'],
  ['He holds out the yellow bow she lost chasing the duck.', 'She holds out the pink sunglasses he lost chasing the duck.'],
  ['She takes the yellow bow from his hand and ties it back in her hair.', 'He takes his glasses from her hand and puts them back on. His eyes are hidden again.'],
  ["I forgive you. Let's go home.", "I forgive you. Let's go home."],
]);
const WHO = { HER: 'LIL SYNN', 'LIL SYNN': 'HER' };
export function herFix(steps) {
  if (!Store.rosie) return steps;
  for (const st of steps) if (st && st.line) { const [w, t] = st.line; const r = SWAP.get(t); const flip = (t === 'You came. All this way.' || t.startsWith("I'm sorry. For what I said") || t === "I forgive you. Let's go home." || t === "Hey. It's okay. I'm not going to chase you." || t === 'Where is she?');
    st.line = [flip && WHO[w] ? WHO[w] : w, r || t]; if (t === "Hey. It's okay. I'm not going to chase you.") st.line = ['HER', t]; }
  return steps;
}
