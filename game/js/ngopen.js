// ROAD TO HER: NEW GAME+ SECRET OPENING (README 3.11, owner log; README 192, Hark). After a True clear (Store.codes.ngPlus) a NEW game starts differently:
//  1 LIL SYNN and the Girl are about to kiss.  2 The Purple Dragon, ridden by Shadow Man, swoops in, stops the kiss and drops her in the meadow.
//  3 CHASE: she wants to kiss him and chases him; if she reaches him it damages his health, he cannot hurt her; the only answer is throwing
//    yellow bows into her hair (attack button).  4 Enough bows: she sits on a bench by the water and screams at it (a flashback to an old
//    LIL SYNN music video), then she is calm.  5 Turning bows into mana on this path unlocks The Wish (extras1218 bowWish, already built).
//  6 (README 205) Training ends: the portal turns black, she climbs onto the Purple Dragon with Shadow Man and they go through together (ngPortal,
//    called by story.js portalScene when flags.ngOpen); LIL SYNN plays the Pink Cello and enters when it turns purple, as usual.
// Owner text is README 3.11; every line and number below is Hark design, owner may change (DESIGN_DECISIONS 2026-12-19).
import { G, pbr, grade } from './gfx.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { FX } from './entities.js';
import { Store } from './save.js';
import { Cutscene } from './story.js';
import { P as MP } from './meadow.js';
import { PROP } from './meadow-property.js';
const B = window.BABYLON; const V3 = (x, y, z) => new B.Vector3(x, y, z);
const flat = v => V3(v.x, 0, v.z);
export const NGO = { BOWS_NEEDED: 6, SUPPLY: 10, REGEN_S: 4, HIT_DMG: 0.5, HIT_CD: 1.6, RUN: 4.4, THROW_R: 11 };
export const ngOpening = g => !!(Store.codes && Store.codes.ngPlus) && !Store.rosie && g.s && !g.s.flags.prologue && !g.s.flags.ngDone;

export async function secretOpening(g) {
  const st = g.story, A = st.A, s = g.s; const gx = MP.girlGarden.x, gz = MP.girlGarden.z; const y = g.world.groundAt(gx, gz);
  const { loadActor } = await import('./actors.js'); const D = g.actors.DRAGON || (g.actors.DRAGON = await loadActor('DRAGON')); D.setEnabled(false);
  g.player.teleport(V3(gx - 0.55, y, gz), -Math.PI / 2); A.LIL_SYNN.setPos(gx - 0.55, y, gz); A.LIL_SYNN.setYaw(Math.PI / 2);
  st.girl.place(V3(gx + 0.55, y, gz), -Math.PI / 2); A.GIRL.setYaw(-Math.PI / 2); st.girl.mode = 'idle'; st.cat.place(V3(gx - 2, y, gz + 2)); st.cat.mode = 'idle';
  st.sm.a.setEnabled(false); st.smoke.stop(); const sm = st.sm; const from = V3(gx + 30, y + 26, gz - 34), to = V3(gx + 1.6, y + 1.2, gz + 1.2);
  const ride = (t) => { const k = Math.min(1, t / 3.4), e = k * k * (3 - 2 * k); D.pivot.position.copyFrom(B.Vector3.Lerp(from, to, e)); D.setYaw(Math.atan2(to.x - from.x, to.z - from.z) + Math.PI); sm.a.pivot.position.copyFrom(D.pivot.position.add(V3(0, 1.6, 0))); sm.a.setYaw(D.pivot.rotation.y); };
  await new Cutscene(g, [
    { cam: { pos: [gx - 3.2, y + 1.6, gz + 2.4], look: [gx, y + 1.5, gz], pos2: [gx - 1.8, y + 1.5, gz + 1.5] }, dur: 4, line: ['', 'Morning in the garden. LIL SYNN and the Girl in the Yellow Dress stand very close. They are about to kiss.'], act: () => { UI.fade(false); } },
    { cam: { pos: [gx + 6, y + 5, gz - 8], look: [gx + 1, y + 6, gz - 2] }, dur: 3.4, line: ['', 'A shadow crosses the sun. The Purple Dragon, with Shadow Man on its back.'], act: () => { D.setEnabled(true); sm.a.setEnabled(true); Audio.sfx('portal'); }, tick: (dt, t) => ride(t) },
    { cam: { pos: [gx - 2.8, y + 1.5, gz - 2.4], look: [gx + 1.2, y + 2.2, gz + 1.2] }, line: ['SHADOW MAN', 'Not so fast. You two have a long way to go before that.'], tick: () => ride(99) },
    { cam: { pos: [gx + 2, y + 1.7, gz - 3], look: [gx + 0.5, y + 1.3, gz] }, dur: 3, line: ['', 'The Dragon snatches her up in one claw, circles the meadow once, and sets her down in the garden. Then it flies off.'],
      act: () => { st.girl.place(V3(gx + 5, y, gz + 4), 0); st.girl.a.faceTowards(g.player.pos, 100, 1); }, tick: (dt, t) => { const k = Math.min(1, t / 3); D.pivot.position.y += dt * 8 * k; D.pivot.position.x += dt * 9 * k; }, end: () => { D.setEnabled(false); } },
    { cam: { pos: [gx - 2.5, y + 1.7, gz + 4.5], look: [gx + 4.6, y + 1.5, gz + 3.5] }, line: ['HER', 'LIL SYNN. Come here. Right now.'], dof: 2 },
    { cam: { pos: [gx - 3.5, y + 1.8, gz - 1.5], look: [gx, y + 1.4, gz], }, line: ['SHADOW MAN', 'She is not herself. If she reaches you, it will hurt, and you cannot hurt her back. Throw yellow bows into her hair. Press ATTACK when she is close.'], act: () => { sm.place(V3(gx - 4, y, gz - 2)); sm.a.setYaw(0.8); UI.toast('\u{1F380} ATTACK throws a yellow bow at her'); } },
  ]).run();
  s.flags.prologue = 1; s.flags.ngChase = 1; s.flags.ngOpen = 1; s.ngBows = NGO.SUPPLY; s.ngHits = 0; sm.mode = 'face';
  g.player.teleport(V3(gx - 3, y, gz - 6), 0); g.cam.recenter(0); UI.objective('Throw yellow bows at her (ATTACK). She is chasing you.', 'THE CHASE'); g.save();
}
let _wrap = null, _hitCd = 0, _regen = 0, _calm = false;
export function ngTick(g, dt) {
  const s = g.s; if (!s || !s.flags || !s.flags.ngChase || g.cut || g.state !== 'play') return; const st = g.story, her = st.girl;
  if (_wrap !== g) { _wrap = g; const strike = g.strike.bind(g);
    g.strike = function () { if (!this.s.flags.ngChase) return strike(); if ((this.cool.strike || 0) > 0) return; this.cool.strike = 0.45; const pl = this.player;
      const d = B.Vector3.Distance(flat(pl.pos), flat(her.pos)); pl.a.attack(2.0); Audio.sfx('swing');
      if (!(this.s.ngBows > 0)) { UI.toast('No bows left. They come back slowly.'); return; }
      if (d > NGO.THROW_R) { UI.toast('She is too far to reach'); return; } this.s.ngBows--; this.s.ngHits = (this.s.ngHits || 0) + 1; this.autoFace && this.autoFace(NGO.THROW_R);
      FX.burst(her.pos.add(V3(0, 1.6, 0)), '#ffd23f', 14); FX.floatText(`\u{1F380} ${this.s.ngHits} / ${NGO.BOWS_NEEDED}`, her.pos.add(V3(0, 2.3, 0)), 'gold'); Audio.sfx('pickup'); her.a.hit && her.a.hit(); }; }
  _regen += dt; if (_regen > NGO.REGEN_S) { _regen = 0; if (s.ngBows < NGO.SUPPLY) s.ngBows++; }
  if (s.ngHits >= NGO.BOWS_NEEDED && !_calm) { _calm = true; calmScene(g).then(() => { _calm = false; }); return; }
  // she runs at him; contact hurts him a little (never kills: below 1 heart she only hugs, which pushes him back)
  her.mode = 'idle'; const r = her.moveTo(g.player.pos, dt, true, 1.1); her.a.yawTarget = Math.atan2(g.player.pos.x - her.pos.x, g.player.pos.z - her.pos.z);
  _hitCd -= dt; if (r.L < 1.5 && _hitCd <= 0) { _hitCd = NGO.HIT_CD; if (s.hearts > 1) { g.hurt(NGO.HIT_DMG, her.pos, 'melee'); FX.floatText('\u{1F48B}', her.pos.add(V3(0, 2, 0)), 'gold'); } else FX.floatText('\u{1F917}', her.pos.add(V3(0, 2, 0)), 'gold'); g.player.vel.addInPlace(flat(g.player.pos.subtract(her.pos)).normalize().scale(7)); }
}
async function calmScene(g) {
  const s = g.s, st = g.story, her = st.girl; const bx = PROP.pool.x - 3.4, bz = PROP.pool.z, y = g.world.groundAt(bx, bz);
  let bench = g._ngBench; if (!bench) { const wood = pbr('ngBenchWood', { color: '#7a5636', rough: 0.8 }); bench = g._ngBench = B.MeshBuilder.CreateBox('ngBench', { width: 0.7, height: 0.1, depth: 2.2 }, G.scene); bench.material = wood; bench.position.set(bx, y + 0.5, bz);
    for (const o of [-0.9, 0.9]) { const f = B.MeshBuilder.CreateBox('ngBenchLeg', { width: 0.5, height: 0.5, depth: 0.1 }, G.scene); f.material = wood; f.parent = bench; f.position.set(0, -0.3, o); } }
  her.place(V3(bx, y + 0.5, bz + 0.1), Math.PI / 2); st.girl.a.setYaw(Math.PI / 2); g.player.teleport(V3(bx - 2.2, y, bz - 0.4), Math.PI / 2);
  await new Cutscene(g, [
    { cam: { pos: [bx - 5, y + 2.3, bz - 4], look: [bx, y + 1, bz] }, dur: 3.2, line: ['', 'Yellow bows fall through her hair, one after another. She stops running. She walks, very slowly, to the bench by the pool, and sits.'], act: () => { UI.fade(false); } },
    { cam: { pos: [bx - 2.6, y + 1.4, bz + 3], look: [bx + 3, y + 0.8, bz] }, line: ['HER', 'I just wanted to be close to you. It all got loud inside.'] },
    { cam: { pos: [bx - 2.2, y + 1.6, bz + 2], look: [PROP.pool.x, y + 0.6, PROP.pool.z], pos2: [bx - 1.2, y + 1.5, bz + 1.4] }, dur: 3.6, line: ['', 'She faces the water and screams at it, a long, ragged scream, like the one in his old music video. The ripples cross the pool, and then it is still.'], act: () => { Audio.sfx('hurt'); g.cam.shake(0.08); FX.ring && FX.ring(V3(PROP.pool.x, y + 0.5, PROP.pool.z), 3, '#8fe3ff', 0.8); } },
    { cam: { pos: [bx - 3, y + 1.5, bz - 1], look: [bx, y + 1.1, bz] }, line: ['HER', '\u2026Okay. I\u2019m okay now. Thank you for not running far.'], dof: 2 },
    { cam: { pos: [bx - 1, y + 2.2, bz - 5], look: [bx, y + 1.2, bz] }, dur: 3, line: ['SHADOW MAN', 'Sorry is a start, not an ending. Now, train. She\u2019ll follow you.'] },
  ]).run();
  s.flags.ngChase = 0; s.flags.ngDone = 1; s.flags.bowGiven = 1; st.tieBow(); her.mode = 'follow'; st.cat.mode = 'follow'; st.tears.emitRate = 0; g.addXP && g.addXP(5);
  try { const { bowWish } = await import('./extras1218.js'); bowWish(g); } catch (e) {}   // she turns the bows into mana on this path = The Wish
  UI.objective('Train with Shadow Man.', 'TRAINING'); g.save();
}

// README 205 (Hark design, owner may change): NG+ end of training. Same end state as story.js portalScene (flags.portalBlack, the Cello interact),
// but no duck: she keeps her bows, the Dragon lands, she climbs up behind Shadow Man and they fly through the black portal together.
export const ngPortalOn = g => !!(g.s && g.s.flags && g.s.flags.ngOpen && !Store.rosie);
export async function ngPortal(g) {
  const st = g.story, s = g.s, W = g.world, A = st.A, girl = st.girl, sm = st.sm; const c = MP.portal, cy = c.y;
  const { loadActor } = await import('./actors.js'); const D = A.DRAGON || g.actors.DRAGON || (g.actors.DRAGON = await loadActor('DRAGON'));
  girl.mode = 'idle'; girl.a.setEnabled(true); D.setEnabled(false); D.pivot.scaling.setAll(1); D.pivot.rotation.x = 0;
  const land = V3(c.x - 3.2, cy, c.z - 2.6), sky = V3(c.x - 34, cy + 30, c.z - 40), gate = V3(c.x, cy + 1.2, c.z);
  const seat = () => { sm.a.pivot.position.copyFrom(D.pivot.position.add(V3(0, 1.6, 0))); sm.a.setYaw(D.pivot.rotation.y); };
  const riderHer = () => { girl.a.pivot.position.copyFrom(D.pivot.position.add(V3(0, 1.5, 0)).add(B.Vector3.TransformNormal(V3(0, 0, 0.7), B.Matrix.RotationY(D.pivot.rotation.y)))); girl.a.setYaw(D.pivot.rotation.y); };
  const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);
  girl.place(V3(c.x + 1.4, cy, c.z - 3.4), 0); g.player.teleport(V3(c.x + 1.2, cy, c.z - 6.6), 0); st.cat.place(V3(c.x - 0.4, cy, c.z - 6.8), 0); st.cat.mode = 'idle';
  await new Cutscene(g, [
    { cam: { pos: [c.x + 3.6, cy + 1.8, c.z - 7.5], look: [c.x, cy + 1.2, c.z], pos2: [c.x + 2.6, cy + 1.6, c.z - 6.2] }, dur: 3, line: ['', 'The old portal stones hum. Yellow bows still sit in her hair.'], dof: 2, act: () => { UI.fade(false); } },
    { cam: { pos: [c.x + 1.6, cy + 1.7, c.z - 4.6], look: [c.x - 3.6, cy + 1.5, c.z - 1.8] }, dur: 2.8, line: ['', 'Shadow Man steps out of the shadows and raises a hand. The portal wakes, black.'],
      act: (sk) => { sm.a.setEnabled(true); sm.place(V3(c.x - 3.6, cy, c.z - 1.6)); sm.a.setYaw(Math.PI / 2); st.smoke && st.smoke.start(); if (sk) { W.setPortal('black'); grade({ exposure: 0.9, sat: 0 }); } },
      tick: (dt, t) => { if (t > 1.2 && !g._ngOpenB) { g._ngOpenB = 1; W.setPortal('black'); Audio.sfx('portal'); g.cam.shake(0.2); grade({ exposure: 0.9, sat: 0 }); } }, end: () => { g._ngOpenB = 0; W.setPortal('black'); } },
    { cam: { pos: [c.x + 6, cy + 3.5, c.z - 10], look: [land.x, cy + 3, land.z] }, dur: 3.4, line: ['', 'Wings over the meadow. The Purple Dragon comes down beside the stones, and Shadow Man climbs onto its back.'],
      act: () => { D.setEnabled(true); D.pivot.position.copyFrom(sky); Audio.sfx('boom'); },
      tick: (dt, t) => { const k = Math.min(1, t / 2.6), e = k * k * (3 - 2 * k); D.pivot.position.copyFrom(B.Vector3.Lerp(sky, land, e)); D.pivot.rotation.y = yawTo(sky, land); if (k >= 1) { D.pivot.rotation.y = yawTo(land, gate); seat(); } },
      end: () => { D.pivot.position.copyFrom(land); D.pivot.rotation.y = yawTo(land, gate); seat(); g.cam.shake(0.15); } },
    { cam: { pos: [c.x + 0.4, cy + 1.6, c.z - 5.4], look: [c.x + 1.4, cy + 1.5, c.z - 3.4] }, line: ['HER', 'This time I am not falling in. I am going on ahead. Follow the music, Synn. I will be at the end of it.'], dof: 2.5, act: () => { girl.a.faceTowards(g.player.pos, 100, 1); } },
    { cam: { pos: [c.x + 1.4, cy + 1.6, c.z - 7.6], look: [c.x + 1.2, cy + 1.5, c.z - 4.4] }, line: ['LIL SYNN', 'Every step. I promise.'], dof: 2 },
    { cam: { pos: [c.x + 2.4, cy + 2.6, c.z - 8], look: [land.x, cy + 1.6, land.z] }, dur: 2.6, line: ['', 'She climbs up behind Shadow Man. The Dragon lowers its head to the black stones.'],
      act: (sk) => { girl.mode = 'idle'; g._ngFrom = girl.pos.clone(); if (sk) riderHer(); },
      tick: (dt, t) => { if (t > 1.6) return riderHer(); const k = t / 1.6, to = land.add(V3(1.2, 0, 0)); girl.a.pivot.position.copyFrom(B.Vector3.Lerp(g._ngFrom, to, k)); girl.a.pivot.position.y = W.groundAt(girl.a.pivot.position.x, girl.a.pivot.position.z) + k * k * 1.5; girl.a.setYaw(yawTo(g._ngFrom, to)); }, end: () => riderHer() },
    { cam: { pos: [c.x - 7, cy + 3, c.z - 9], look: [c.x, cy + 1.4, c.z] }, dur: 3, line: ['', 'One beat of its wings, and she and the Dragon go through the black portal together.'],
      act: () => { Audio.sfx('portal'); },
      tick: (dt, t) => { const k = Math.min(1, t / 2.4); D.pivot.position.copyFrom(B.Vector3.Lerp(land, gate, k * k)); D.pivot.scaling.setAll(k > 0.8 ? Math.max(0.05, (1 - k) / 0.2) : 1); seat(); riderHer(); sm.a.pivot.scaling.setAll(D.pivot.scaling.x); girl.a.pivot.scaling.setAll(D.pivot.scaling.x); },
      end: () => { D.setEnabled(false); D.pivot.scaling.setAll(1); sm.a.setEnabled(false); sm.a.pivot.scaling.setAll(1); st.smoke && st.smoke.stop(); girl.a.setEnabled(false); girl.a.pivot.scaling.setAll(1); FX.ring && FX.ring(V3(c.x, cy, c.z), 6, '#2a0a3a', 0.8); g.cam.shake(0.3); } },
    { cam: { pos: [c.x - 5, cy + 2.5, c.z - 9], look: [c.x, cy + 1, c.z] }, dur: 2.2, line: ['', 'The portal seals, black and silent.'], act: () => { W.setPortal('black'); W.portal.power = 0.05; } },
    { cam: { pos: [c.x - 3, cy + 2.4, c.z - 9], look: [c.x, cy + 1.2, c.z], pos2: [c.x - 2, cy + 2, c.z - 7] }, line: ['SHADOW MAN (from the dark)', 'Nine worlds. Three hundred and sixty-nine steps. You know the way this time. Play the cello and come.'] },
    { cam: { pos: [c.x + 1.4, cy + 1.7, c.z - 4.4], look: [g.player.pos.x, cy + 1.55, g.player.pos.z] }, dur: 2.6, line: ['', 'He does not cry this time. He picks up the Pink Cello.'], act: () => { grade({ exposure: 1.05, sat: 10 }); } },
  ]).run();
  if (st.yBow) { st.yBow.setParent(null); st.yBow.setEnabled(false); }   // the bow went with her; the finale reunion gives it back as usual
  girl.a.setEnabled(false); sm.a.setEnabled(false); D.setEnabled(false);
  s.flags.portalBlack = 1; s.flags.ngPortal = 1; st.lesson = null; st.cat.mode = 'follow'; g.save();
  UI.objective('The portal is black. Play the Pink Cello at the stones.', 'THE PORTAL'); g.setMarker(MP.portal);
  g.addInteract('playCello', MP.portal, 'Play the Pink Cello', () => st.playCello(), { verb: 'Play', r: 7 });
}
