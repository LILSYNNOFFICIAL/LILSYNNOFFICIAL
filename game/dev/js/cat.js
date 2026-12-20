// THE CAT: LIL SYNN's sprite (owner 2026-12-12 2:53-2:56 AM PT, README owner log 115-117, section 4.4).
// "the cat still needs to auto pick up hearts within a certain area for lil synn - the cat is his sprite similar to the faerie thing in
//  spyro" (Sparx fetch) · "cat also attacks on its own - strong psychic powers" (Psi Bolt, Mind Lift, Psychic Burst) · "also steals from
//  mob like final fantasy - picks up items and syn coin for lil synn" (Pickpaw). Plus the 2026-12-04 half-heart heal every 20 s.
// catThink() runs from CatCompanion.update (story.js) and gives the Cat a movement job (fetch / pickpaw dash) through Companion.custom;
// catAssist() runs from Game.update after the enemies moved (attacks, lift visuals, heal, Purr). Never in cutscenes, dialogue,
// play-as-Cat (g.catPlay) or before the Cat has joined (bow given / training done). Every number: CAT below (PROPOSED).
// GPU: the psychic bolts + the Cat's aura are instances of ONE hidden glowing sphere (pooled, no textures); slam / burst use FX.ring.
import { G, glowMat } from './gfx.js';
import { FX } from './entities.js';
import { Audio } from './audio.js';
import { UI, WEAPONS } from './ui.js';
import { Status } from './status.js';
import { MOB_STATUS } from './status-data.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const CAT = {
  // Sparx fetch
  FETCH_RADIUS: 8,        // m from LIL SYNN: loose drops inside this get fetched
  FETCH_RUN: 7.5,         // m/s while fetching
  CARRY: 2,               // grabs the target + one more within GRAB_PAIR m of it; the rest wait in the queue
  GRAB_PAIR: 1.4,
  FETCH_BLOCK_R: 4,       // a hostile mob this close to LIL SYNN = fight first, fetch later
  // heal (2026-12-04)
  HEAL_INTERVAL: 20, HEAL_AMOUNT: 0.5, HEAL_RANGE: 10,
  // Purr (status core): the Cat this close gives +crit
  PURR_RANGE: 3,
  // psychic kit (x LIL SYNN's basic weapon damage x his level bonus)
  ATTACK_RANGE: 10,       // m from LIL SYNN: the Cat picks a target inside this (prefers his lock-on target)
  BOLT_CD: 1.0, BOLT_MUL: 1.0, BOLT_RANGE: 16, BOLT_TIME: 0.18,
  LIFT_CD: [8, 10], LIFT_DUR: 1.6, LIFT_H: 1.6, LIFT_MUL: 3.0,
  BURST_HEARTS: 1.5, BURST_CD: 25, BURST_R: 5, BURST_MUL: 1.5, BURST_CONFUSE: 3,
  // Pickpaw (steal): one success per mob; bosses rare only
  STEAL_CD: 6, STEAL_COMMON: 0.40, STEAL_RARE: 0.08, STEAL_RARE_HELD: 0.20, STEAL_REACH: 1.0,
  DEFAULT_STEAL: { common: 'broken', rare: 'potion', syn: 1 }, BOSS_STEAL: { rare: 'card' },
  rng: Math.random,       // tests swap in a seeded RNG
};
export const CAT_HEART_RADIUS = CAT.FETCH_RADIUS;   // old export names (README 4.4)
export const CAT_HEAL_INTERVAL = CAT.HEAL_INTERVAL, CAT_HEAL_AMOUNT = CAT.HEAL_AMOUNT, CAT_HEAL_RANGE = CAT.HEAL_RANGE;
// what the Cat fetches: hearts, health, potions, SYN, mana potions, loot cards / gear / bows / quest items. Never the yellow bow,
// never items with their own story callback (onTake), never pink hearts in the "walk through the pink hearts" lesson, never the 3
// hearts of the "pick up the hearts she dropped" lesson or the health pack of the health lesson (he does those himself).
const KINDS = new Set(['broken', 'pink', 'health', 'potion', 'syn', 'mpotion', 'card', 'gear', 'xbow', 'qitem']);
const NAMES = { broken: 'a broken heart', potion: 'a Heart Potion', mpotion: 'a Mana Potion', card: 'a Forge Card', gear: 'gear', syn: 'SYN', health: 'a health pack' };

const joined = g => { const s = g.s; return !!(s && (s.flags && s.flags.bowGiven || s.trainingDone || s.flags && s.flags.skipTraining)); };
const calmNow = g => !!(g.cut || g.catPlay || g.state !== 'play' || (UI.dialogOpen && UI.dialogOpen()) || (UI.modalOpen && UI.modalOpen()));
const lessonId = g => (g.story && g.story.lesson && g.story.lesson.id) || '';
function canFetch(g, it) {
  if (!KINDS.has(it.kind) || it.vel || it.onTake || it.catClaim) return false; const L = lessonId(g);
  if (it.kind === 'pink' && L === 'mana') return false;
  if (L === 'hearts' && it.id && String(it.id).startsWith('m0_')) return false;
  if (L === 'health' && it.kind === 'health') return false;
  return true;
}
// practice jellybeans: passive (= never targeted) until quest 7; also left to him in the two lessons where HE must defeat them
const OWN_KILLS = new Set(['rangeMobs', 'rangeBolt']);
function hostiles(g, out) { out.length = 0; const own = OWN_KILLS.has(lessonId(g)); for (const e of g.enemies) if (e.alive && !e.passive && !(own && e.rangeMob)) out.push(e);
  const bt = g.bossFight && g.bossFight.target; if (bt && bt.alive !== false && bt.active !== false && bt.pos) out.push(bt); return out; }
const _H = [];
const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
function pickTarget(g) { const pl = g.player; const lt = pl.lockTarget; const hs = hostiles(g, _H);
  if (lt && lt.alive !== false && hs.includes(lt) && d2(lt.pos, pl.pos) <= CAT.ATTACK_RANGE) return lt;
  let best = null, bd = CAT.ATTACK_RANGE; for (const e of hs) { const d = d2(e.pos, pl.pos); if (d <= bd) { bd = d; best = e; } } return best; }
const nearPlayerHostile = (g, r) => hostiles(g, _H).some(e => d2(e.pos, g.player.pos) < r);
const base = g => (WEAPONS[g.s.weapon] || WEAPONS.notes).dmg * g.dmgMul();

// ---------------- movement jobs (called from CatCompanion.update) ----------------
export function catThink(cat, dt) {
  const g = cat.g; if (!g || !g.s || !g.player) return;
  if (cat.job) { if (calmNow(g) || cat.mode !== 'job') endJob(cat); return; }
  if (cat.mode !== 'follow' || calmNow(g) || !joined(g) || !cat.a.pivot.isEnabled()) return;
  // Pickpaw dash first when it is ready and a target is near (a quick dash in and out)
  const st = cat.cat || (cat.cat = {}); st.stealCd = (st.stealCd ?? 2) - dt;
  if (st.stealCd <= 0 && g.combatEnabled) { const t = pickTarget(g); if (t && !t.stolen) { st.stealCd = CAT.STEAL_CD; return startJob(cat, { kind: 'steal', e: t }); } }
  if (nearPlayerHostile(g, CAT.FETCH_BLOCK_R)) return;   // fight first
  const pl = g.player; let best = null, bd = CAT.FETCH_RADIUS;
  for (const it of g.pickups.items) { if (!canFetch(g, it)) continue; const d = d2(it.base, pl.pos); if (d <= bd) { bd = d; best = it; } }
  if (best) startJob(cat, { kind: 'fetch', it: best });
}
function startJob(cat, job) { cat.job = job; job.t = 0; if (job.it) job.it.catClaim = true; cat.mode = 'job'; cat.custom = dt => runJob(cat, dt); }
function endJob(cat) { const j = cat.job; if (j && j.it && j.it.catClaim && !j.done) j.it.catClaim = false; cat.job = null; cat.custom = null; if (cat.mode === 'job') cat.mode = 'follow'; }
function runJob(cat, dt) {
  const g = cat.g, j = cat.job; if (!j) return 0; j.t += dt; if (j.t > 6) { endJob(cat); return 0; }
  if (j.kind === 'fetch') {
    const it = j.it; if (!g.pickups.items.includes(it)) { endJob(cat); return 0; }
    const o = cat.opts.run; cat.opts.run = CAT.FETCH_RUN; const r = cat.moveTo(it.base, dt, true, 0.15); cat.opts.run = o; const sp = r.sp;
    if (r.L < 0.55) { grab(g, cat, it); j.done = true; endJob(cat); }   // credited at the grab; the Cat trots back (follow)
    return sp;
  }
  if (j.kind === 'steal') return stealStep(cat, dt);
  return 0;
}
function grab(g, cat, it) {
  const list = g.pickups.items; const take = [it];
  for (const o of list) { if (take.length >= CAT.CARRY) break; if (o !== it && canFetch(g, o) && d2(o.base, it.base) < CAT.GRAB_PAIR) take.push(o); }
  for (const o of take) { const i = list.indexOf(o); if (i < 0) continue; list.splice(i, 1); FX.floatText('🐾', o.mesh.position.add(V3(0, 0.4, 0)), 'cyan'); g.pickups.take(o, g); g._catFetched = (g._catFetched || 0) + 1; g.emit && g.emit('catFetch', o.kind); }
  if (CAT.rng() < 0.3) Audio.sfx('meow');
}

// ---------------- Pickpaw (steal) ----------------
function stealStep(cat, dt) {
  const g = cat.g, j = cat.job, e = j.e; if (!e || e.alive === false || e.stolen) { endJob(cat); return 0; }
  if (!j.back) { const o = cat.opts.run; cat.opts.run = CAT.FETCH_RUN; const r = cat.moveTo(e.pos, dt, true, CAT.STEAL_REACH * 0.8); cat.opts.run = o; if (r.L <= CAT.STEAL_REACH + (e.r || 0.4) || j.t > 2.5) { trySteal(g, cat, e); j.back = true; } return Math.max(r.sp, 6); }
  endJob(cat); return 0;   // back: normal follow runs it home
}
export function trySteal(g, cat, e) {
  const boss = !!(e.boss || e.isBoss || e.big); const tab = boss ? CAT.BOSS_STEAL : ((MOB_STATUS[e.kind] && MOB_STATUS[e.kind].steal) || CAT.DEFAULT_STEAL);
  const held = !!(e.statMods && e.statMods.cantAct); const pos = e.pos.add(V3(0, 1.2, 0));
  g._catSteals = (g._catSteals || 0) + 1;
  if (e.stolen) return null;
  const rr = CAT.rng(); let got = null;
  if (tab.rare && rr < (held ? CAT.STEAL_RARE_HELD : CAT.STEAL_RARE)) got = { kind: tab.rare, rare: true };
  else if (!boss && tab.common && CAT.rng() < CAT.STEAL_COMMON) got = { kind: tab.common };
  if (!got) { FX.floatText('Swipe missed', pos, 'cyan'); return null; }
  e.stolen = true; g._catStolen = (g._catStolen || 0) + 1;
  // credit through the normal pickup path: SYN goes into s.syn exactly like a picked-up SYN coin, so the wallet sync sends it with rth_earn
  // (server daily cap, back-off at the cap, cheat SYN separate: js/online.js walletTick). No other credit path.
  const fake = (kind, extra) => Object.assign({ kind, value: 1, mesh: { position: pos.clone(), dispose() {} }, base: pos.clone() }, extra);
  const items = [];
  if (got.kind === 'syn') items.push(fake('syn', { value: Math.max(1, tab.syn || 1) }));
  else { items.push(fake(got.kind, got.kind === 'card' ? { item: 'forge_minor' } : got.kind === 'gear' ? { item: 'aviators' } : {}));
    if (!got.rare && tab.syn) items.push(fake('syn', { value: tab.syn })); }
  for (const it of items) g.onPickup(it);
  FX.floatText(`Swiped: ${got.kind === 'syn' ? (tab.syn || 1) + ' SYN' : (NAMES[got.kind] || got.kind)}!`, pos.add(V3(0, 0.4, 0)), 'gold big'); Audio.sfx('pickup'); if (CAT.rng() < 0.5) Audio.sfx('meow');
  g.emit && g.emit('catSteal', got.kind); return got;
}

// ---------------- psychic attacks + heal + Purr (called from Game.update after the enemies move) ----------------
let T = null; const bolts = [], lifts = [];
function tpl() { if (T && !T.isDisposed() && T.material && !T.material._rthDead) return T;
  T = B.MeshBuilder.CreateIcoSphere('catPsiT', { radius: 0.13, subdivisions: 1 }, G.scene); T.material = glowMat('catPsiM', '#d36bff', 1.15); T.isVisible = false; T.isPickable = false;
  T.material.onDisposeObservable.addOnce(() => { T.material._rthDead = true; }); T.metadata = { instancedTemplate: true }; return T; }
function boltInst() { let b = bolts.find(x => !x.on); if (!b || b.m.isDisposed()) { if (b) bolts.splice(bolts.indexOf(b), 1); b = { m: tpl().createInstance('catPsi'), on: false }; b.m.isPickable = false; bolts.push(b); } b.on = true; b.m.setEnabled(true); return b; }
function aura(cat, k) { const st = cat.cat || (cat.cat = {}); if (!st.aura || st.aura.isDisposed()) { st.aura = tpl().createInstance('catAura'); st.aura.isPickable = false; st.aura.parent = cat.a.pivot; const sz = cat.a.size || { h: 0.62, d: 0.6 }; st.aura.position.set(0, sz.h * 0.78, (sz.d || 0.6) * 0.32); st.aura.setEnabled(false); }
  st.auraK = Math.max(st.auraK || 0, k); }

export function catAssist(g, dt) {
  const cat = g.cat, s = g.s, pl = g.player;
  // bolts / lifts in flight keep moving even if the Cat stops (so nothing hangs in the air)
  for (const b of bolts) if (b.on) { b.t += dt; const k = Math.min(1, b.t / CAT.BOLT_TIME); const to = b.e.pos.add(V3(0, b.e.h || 0.8, 0)); B.Vector3.LerpToRef(b.from, to, k, b.m.position);
    if (k >= 1) { b.on = false; b.m.setEnabled(false); if (b.e.alive !== false) { g.damage(b.e, b.dmg, { byCat: true, psi: true, kb: 2 }); g._catHits = (g._catHits || 0) + 1; } } }
  for (let i = lifts.length - 1; i >= 0; i--) { const L = lifts[i]; L.t += dt; const e = L.e;
    if (e.alive === false) { lifts.splice(i, 1); continue; }
    const k = L.t / CAT.LIFT_DUR; const h = CAT.LIFT_H * Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.5) * (k > 0.85 ? Math.max(0, 1 - (k - 0.85) / 0.15) : 1);
    if (!L.boss && e.root) e.root.position.y += h;
    if (L.t >= CAT.LIFT_DUR) { lifts.splice(i, 1); FX.ring(e.pos, 2.4, '#d36bff', 0.4); g.cam && g.cam.shake(0.08); Audio.sfx('boom'); g.damage(e, L.dmg, { byCat: true, psi: true, kb: 4 }); g._catSlams = (g._catSlams || 0) + 1; } }
  { const st = cat && cat.cat; if (st) {
  // owner 2026-12-12 5:44 AM PT "wtf happened to the cat? is that a bag?": the aura was an instance of the bright bolt sphere that
  // never switched off (instances ignore .visibility, so the "faint 0.12" idle glow drew at full glow) and sat over the Cat's back at
  // 1.2-3.4x. Now: a small glint at the Cat's head, only for the ~0.4 s after a cast, and switched off otherwise.
    if (st.aura && !st.aura.isDisposed()) { st.auraK = Math.max(0, (st.auraK || 0) - dt * 2.5); const on = st.auraK > 0.04; if (st.aura.isEnabled() !== on) st.aura.setEnabled(on); if (on) st.aura.scaling.setAll(0.25 + st.auraK * 0.4); }
  } }
  if (!cat || !s || !pl || !cat.a.pivot.isEnabled() || calmNow(g) || !joined(g)) return;
  if (s.catx && s.catx.down > 0) return;   // README 181: knocked out (js/extras1218.js), back on his own in 12 min
  const st = cat.cat || (cat.cat = {});
  // Purr: close to him = +crit (status core)
  st.purrT = (st.purrT || 0) - dt; if (st.purrT <= 0) { st.purrT = 1; if (d2(cat.pos, pl.pos) < CAT.PURR_RANGE) Status.apply(pl, 'purr', { source: 'the Cat' }); }
  // heal
  cat._healT = (cat._healT ?? CAT.HEAL_INTERVAL) - dt;
  if (cat._healT <= 0) { cat._healT = CAT.HEAL_INTERVAL;
    if (s.hearts > 0 && s.hearts < s.maxHearts && d2(cat.pos, pl.pos) < CAT.HEAL_RANGE) { s.hearts = Math.min(s.maxHearts, s.hearts + CAT.HEAL_AMOUNT * (s.catx2 && s.catx2.groomUntil > Date.now() ? 1.5 : 1));
      FX.notes(pl.pos.add(V3(0, 1.4, 0)), 6, '#7affc8'); FX.floatText('+½ ❤ 🐾', pl.pos.add(V3(0, 2.2, 0)), ''); Audio.sfx('heart'); g.emit && g.emit('catHeal'); UI.updateHud(); } }
  if (!g.combatEnabled) return;
  st.boltCd = (st.boltCd ?? 0.6) - dt; st.liftCd = (st.liftCd ?? 4) - dt; st.burstCd = (st.burstCd ?? 0) - dt;
  // Psychic Burst: he is low and something is on him
  if (st.burstCd <= 0 && s.hearts <= CAT.BURST_HEARTS && nearPlayerHostile(g, CAT.BURST_R)) { st.burstCd = CAT.BURST_CD; aura(cat, 1);
    FX.ring(pl.pos, CAT.BURST_R, '#d36bff', 0.55); FX.ring(pl.pos, CAT.BURST_R * 0.55, '#ffffff', 0.35); Audio.sfx('shock'); g.cam && g.cam.shake(0.12); FX.floatText('PSYCHIC BURST', cat.pos.add(V3(0, 1.4, 0)), 'gold big');
    for (const e of hostiles(g, _H).slice()) if (d2(e.pos, pl.pos) < CAT.BURST_R + (e.r || 0.4)) { g.damage(e, base(g) * CAT.BURST_MUL, { byCat: true, psi: true, kb: 14 }); Status.apply(e, 'offbeat', { duration: CAT.BURST_CONFUSE, source: 'the Cat' }); }
    g._catBursts = (g._catBursts || 0) + 1; }
  const t = pickTarget(g); if (!t) return; const from = cat.pos.add(V3(0, 0.45, 0));
  if (d2(t.pos, cat.pos) > CAT.BOLT_RANGE) return;
  // Mind Lift: lift, hold, slam (hard control through the status core: immunity, diminishing, bosses half)
  if (st.liftCd <= 0 && !lifts.some(L => L.e === t)) { st.liftCd = CAT.LIFT_CD[0] + CAT.rng() * (CAT.LIFT_CD[1] - CAT.LIFT_CD[0]);
    if (Status.apply(t, 'mindlift', { duration: CAT.LIFT_DUR, source: 'the Cat' })) { const dur = t.status.mindlift.dur; lifts.push({ e: t, t: CAT.LIFT_DUR - dur, dmg: base(g) * CAT.LIFT_MUL, boss: !!(t.boss || t.isBoss || t.big) }); aura(cat, 1); FX.floatText('MIND LIFT', t.pos.add(V3(0, 2, 0)), 'gold'); Audio.sfx('portal'); g._catLifts = (g._catLifts || 0) + 1; return; } }
  // Psi Bolt
  if (st.boltCd <= 0) { st.boltCd = CAT.BOLT_CD; const b = boltInst(); b.from = from.clone(); b.e = t; b.t = 0; b.dmg = base(g) * CAT.BOLT_MUL; b.m.position.copyFrom(from); aura(cat, 0.6); cat.a.faceTowards && cat.a.faceTowards(t.pos, 12, dt); }
}
// world teardown: hide bolts, forget lifts (levels-flow / World.dispose frees meshes; the template rebuilds on demand)
export function resetCat() { for (const b of bolts) { if (!b.m.isDisposed()) b.m.dispose(); } bolts.length = 0; lifts.length = 0; }
