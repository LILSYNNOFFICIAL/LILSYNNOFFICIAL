// Story: companions, cutscenes, the prologue, Level 0 training lessons and the portal.
import { G, glowMat, pbr, Tex, spriteMat, grade } from './gfx.js';
import { Input } from './input.js';
import { Audio } from './audio.js';
import { UI, CARDS } from './ui.js';
import { FX, Enemy, makeChest, makeHooded, makeDuck, makeKitten, makePinkCello } from './entities.js';
import { makeAutumnKid, makeLoganKid } from './kidnpcs.js';
import { P as MP } from './meadow.js';
import { PROP } from './meadow-property.js';
import { TRAIN } from './meadow-training.js';
import { lerpAngle } from './actors.js';
import { Status, installStatus } from './status.js';
import { catThink } from './cat.js';
import { TRAINING_QUESTS, questOfLesson, questTracker, trainingQuestsDone, NEW_REQUIRED } from './quests.js';
import { installCave, CAVE_NODES } from './cave.js';
import { installRange, RANGE, rangeBoardsHit } from './range.js';
import { installCatBoard } from './catquests.js';
import { gateCheck, gateMessage } from './progression.js';   // owner 2026-12-09 #7: Level 3 before the portal
import { installNpcQuests } from './npcquests.js';
import { Store } from './save.js';
import { herPrologue, herLessons, herGlasses, herEyes, HER_BOW_LINES } from './her.js';   // README 191: Play as Her (reversed opening, his glasses)   // owner 2026-12-09 #5: the Wanderer's optional quests
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
const flat = v => V3(v.x, 0, v.z);
const wait = ms => new Promise(r => setTimeout(r, ms));

// ---------------- companions ----------------
export class Companion {
  constructor(game, actor, opts = {}) { this.g = game; this.a = actor; this.mode = 'idle'; this.target = null; this.opts = opts; this.speed = 0; this.t = 0; this.say = null; }
  get pos() { return this.a.pivot.position; }
  place(p, yaw = 0) { this.a.setPos(p.x, this.g.world.groundAt(p.x, p.z, (p.y || 0) + 3), p.z); this.a.setYaw(yaw); }
  moveTo(p, dt, run = false, stopAt = 0.6) {
    const d = flat(p.subtract(this.pos)); const L = d.length(); let sp = 0;
    if (L > stopAt) { sp = run ? (this.opts.run || 5.2) : (this.opts.walk || 2.0); if (L > 8) sp *= 1.5; const step = d.scale(Math.min(L - stopAt, sp * dt) / L); this.pos.addInPlace(step); this.a.yawTarget = Math.atan2(d.x, d.z); }
    const w = this.g.world; w.collide(this.pos, 0.3, this.pos.y); this.pos.y = w.groundAt(this.pos.x, this.pos.z, this.pos.y + 0.6);
    if (this.g.cut && w.unclipStand) w.unclipStand(this.pos, this.a === (this.g.actors && this.g.actors.CAT) ? 0.2 : 0.35, this.pos.y);   // 2026-12-12: cutscene walks slide round furniture
    return { L, sp };
  }
  update(dt) {
    if (this.mode === 'boss') return; this.t += dt; let sp = 0; const pl = this.g.player; if (this.status) Status.tick(this, dt);
    if (this.mode === 'follow' && pl) {
      const off = this.opts.side || -1; const back = V3(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)), side = V3(Math.cos(pl.yaw), 0, -Math.sin(pl.yaw));
      const goal = pl.pos.add(back.scale(this.opts.dist || 2)).add(side.scale(off * (this.opts.sideDist || 1.0)));
      const dP = B.Vector3.Distance(flat(pl.pos), flat(this.pos));
      if (dP > 30) { this.place(goal, pl.yaw); }
      else if (dP > (this.opts.dist || 2) * 0.8) { const r = this.moveTo(goal, dt, dP > 4.5, 0.35); sp = r.sp; }
      else this.a.yawTarget = lerpAngle(this.a.yawTarget, pl.yaw, 0.02);
    } else if (this.mode === 'goto' && this.target) {
      const r = this.moveTo(this.target, dt, this.runGoto, 0.4); sp = r.sp; if (r.L < 0.5) { this.mode = 'idle'; this.onArrive && this.onArrive(); }
    } else if (this.mode === 'face' && pl) { this.a.faceTowards(pl.pos, 4, dt); }
    if (this.custom) sp = this.custom(dt) ?? sp;
    this.a.update(dt, Math.min(1, sp / 5.2), this.opts.anim || {});
  }
  goto(p, run = false) { return new Promise(res => { this.mode = 'goto'; this.target = p.clone(); this.runGoto = run; this.onArrive = res; }); }
}

class CatCompanion extends Companion {
  constructor(game, actor) { super(game, actor, { walk: 2.2, run: 6.5, dist: 1.3, side: 1, sideDist: 1.0 }); this.sit = 0; this.hissT = 0; this.pointAt = null; this.fetching = null; }
  onEnemyGone() {}
  update(dt) {
    if (this.g.catPlay) return; // play-as-Cat (catquests.js) drives this actor
    catThink(this, dt);   // Sparx fetch + Pickpaw dash (js/cat.js, owner 2026-12-12)
    super.update(dt); const g = this.g;
    const near = g.enemies.find(e => e.alive && !e.passive && B.Vector3.Distance(e.pos, this.pos) < 9 && e.state !== 'chase');
    if (near && this.hissT <= 0 && g.combatEnabled) { this.hissT = 6; Audio.sfx('hiss'); const d = near.pos.subtract(g.player.pos); const ang = Math.atan2(d.x, d.z) - g.cam.yaw; const arrows = ['⬆', '↗', '➡', '↘', '⬇', '↙', '⬅', '↖']; const i = ((Math.round(ang / (Math.PI / 4)) % 8) + 8) % 8; UI.toast(`🐈‍⬛ The Cat hisses ${arrows[i]}`); }
    this.hissT -= dt;
    // (2026-12-12: the old 3.5 m broken-heart fetch after training is replaced by catThink's Sparx fetch, js/cat.js)
    // sit when idle
    const moving = this.a.speedN > 0.05; this.sit += ((moving ? 0 : 1) - this.sit) * Math.min(1, dt * 3);
    this.a.body.rotation.x = -this.sit * 0.35; this.a.body.position.y = -this.sit * 0.04;
    if (this.pointAt) { this.a.faceTowards(this.pointAt, 6, dt); }
    const sc = g.cheats.MEOW ? 3 : 1; this.a.pivot.scaling.setAll(sc);
  }
}

installStatus(Companion.prototype);   // status core: the Girl, the Cat and Shadow Man can carry effects too (README 6.4)

// ---------------- cutscenes ----------------
export class Cutscene {
  constructor(game, steps) { this.g = game; this.steps = steps; this.i = -1; this.skipping = false; this.t = 0; this.adv = false; }
  run() { return new Promise(res => { this.done = res; this.g.cut = this; { const cs = this.g.cat && this.g.cat.cat; if (cs && cs.aura && !cs.aura.isDisposed()) { cs.auraK = 0; cs.aura.setEnabled(false); } } UI.letterbox(true); UI.showHud(false); this.g.player.frozen = true; Audio.setDuck(0.35); this.next(); }); }
  next() {
    this.i++; const st = this.steps[this.i];
    if (!st) return this.finish();
    if (st.act) st.act(this.skipping);
    this.g.unclipCut && this.g.unclipCut();   // owner 2026-12-10: nobody stands inside furniture in a cutscene
    if (this.skipping) return this.next();
    this.t = 0; this.adv = false; this.cur = st;
    if (st.line) UI.csLine(st.line[0], st.line[1]); else UI.csLine('', '');
    if (st.cam) this.applyCam(0);
    if (G.pipeline) { G.pipeline.depthOfFieldEnabled = !!st.dof && G.preset !== 'LOW'; if (st.dof) { G.pipeline.depthOfField.focusDistance = st.dof * 1000; G.pipeline.depthOfField.fStop = 1.6; G.pipeline.depthOfField.focalLength = 60; } }
  }
  camOf(st, k) { const c = typeof st.cam === 'function' ? st.cam() : st.cam; const p0 = V3(...c.pos), l0 = V3(...c.look); if (!c.pos2) return { pos: p0, look: l0 };
    const e = k * k * (3 - 2 * k); return { pos: B.Vector3.Lerp(p0, V3(...c.pos2), e), look: B.Vector3.Lerp(l0, V3(...(c.look2 || c.look)), e) }; }
  applyCam(k) { const st = this.cur; if (!st || !st.cam) return; this.g.cam.override = Object.assign(this.camOf(st, k), { clip: true }); this.g.cam.update(0, this.g.player, this.g.world); }
  update(dt) {
    const st = this.cur; if (!st) return; if (UI.csReviewing()) return; /* reading an earlier line: the scene holds */ this.t += dt; const dur = st.dur || (st.line ? Math.max(2.6, st.line[1].length * 0.06) : 1.5);
    this.applyCam(Math.min(1, this.t / (st.camDur || dur)));
    if (st.tick) st.tick(dt, this.t);
    this.g.unclipCut && this.g.unclipCut();
    if ((st.line && this.adv && this.t > 0.3) || (!st.hold && this.t >= dur && !(st.line && st.waitAdv)) ) { if (st.end) st.end(); this.next(); }
  }
  advance() { if (!this.cur) return; if (this.cur.line && !UI.csFinish()) return; this.adv = true; if (!this.cur.line && this.t > 0.2) this.t = 99; }
  skip() { if (this.skipping) return; this.skipping = true; if (this.cur && this.cur.end) this.cur.end(); this.next(); }
  finish() { const g = this.g; g.unclipCut && g.unclipCut(); g.cut = null; g.cam.override = null; UI.letterbox(false); UI.showHud(true); UI.csLine('', ''); g.player.frozen = false; Audio.setDuck(1); if (G.pipeline) G.pipeline.depthOfFieldEnabled = false; this.done && this.done(); }
}

// ---------------- story controller ----------------
export class Story {
  constructor(game, actors) {
    this.g = game; this.A = actors; this.lesson = null; this.timer = 0; this.listeners = [];
    const g = game;
    this.girl = new Companion(g, actors.GIRL, { walk: 1.9, run: 5.0, dist: 2.2, side: -1, sideDist: 1.2 });
    this.cat = new CatCompanion(g, actors.CAT);
    this.sm = new Companion(g, actors.SHADOW_MAN, { walk: 2.4, run: 5.8, dist: 3.2, side: 1, sideDist: 2.2 }); // escorts: follows at his side when no station (2026-12-09)
    g.cat = this.cat; g.companions = [this.girl, this.cat, this.sm];
    // Shadow Man: smoke + purple glow
    const smoke = new B.ParticleSystem('smSmoke', 120, G.scene); smoke.particleTexture = Tex.dot(G.scene); smoke.emitter = actors.SHADOW_MAN.pivot; smoke.minEmitBox = V3(-0.4, 0, -0.4); smoke.maxEmitBox = V3(0.4, 1.4, 0.4);
    smoke.color1 = new B.Color4(0.25, 0.05, 0.4, 0.5); smoke.color2 = new B.Color4(0.05, 0, 0.08, 0.6); smoke.colorDead = new B.Color4(0, 0, 0, 0); smoke.minSize = 0.3; smoke.maxSize = 0.8; smoke.minLifeTime = 0.8; smoke.maxLifeTime = 1.8;
    smoke.emitRate = 40; smoke.blendMode = B.ParticleSystem.BLENDMODE_STANDARD; smoke.direction1 = V3(-0.1, 0.3, -0.1); smoke.direction2 = V3(0.1, 0.6, 0.1); smoke.minEmitPower = 0.1; smoke.maxEmitPower = 0.3; smoke.start(); this.smoke = smoke;
    // the yellow bow (for her hair)
    const bow = B.MeshBuilder.CreateTorus('yb', { diameter: 0.1, thickness: 0.035 }, G.scene); bow.scaling.set(2, 1, 1); bow.material = pbr('bowMat', { color: '#ffd23f', rough: 0.45, sheen: 1, emissive: '#ffb000', ei: 0.25 }); bow.isPickable = false; this.yBow = bow; bow.setEnabled(false);
    this.tears = this.makeTears(actors.GIRL);
  }
  makeTears(actor) { const ps = new B.ParticleSystem('tears', 40, G.scene); ps.particleTexture = Tex.heartSprite(G.scene); ps.emitter = actor.pivot; ps.minEmitBox = V3(-0.1, 1.45, 0.05); ps.maxEmitBox = V3(0.1, 1.5, 0.12);
    ps.color1 = new B.Color4(1, 0.2, 0.5, 1); ps.color2 = new B.Color4(1, 0.5, 0.7, 1); ps.colorDead = new B.Color4(1, 0, 0.3, 0); ps.minSize = 0.06; ps.maxSize = 0.12; ps.minLifeTime = 0.8; ps.maxLifeTime = 1.3; ps.emitRate = 0; ps.gravity = V3(0, -3, 0);
    ps.direction1 = V3(-0.3, 0.5, 0.2); ps.direction2 = V3(0.3, 1, 0.5); ps.minEmitPower = 0.5; ps.maxEmitPower = 1; ps.blendMode = B.ParticleSystem.BLENDMODE_ADD; ps.start(); return ps; }
  tieBow() { if (Store.rosie) { herEyes(this.A.GIRL, false); herGlasses(this.A.GIRL, true); return; }   // Her mode: his sunglasses go back on, his blue eyes are hidden again
    const head = this.A.GIRL.bone('head'); const b = this.yBow; b.setEnabled(true); if (head) { b.parent = head; b.scaling.set(2 / this.A.GIRL.scale, 1 / this.A.GIRL.scale, 1 / this.A.GIRL.scale); b.position.set(0, 0.17 / this.A.GIRL.scale, -0.06 / this.A.GIRL.scale); }
    else { b.parent = this.A.GIRL.body; b.position.set(0, 1.62, -0.08); } }
  smSay(text, cb) { UI.say('SHADOW MAN', text, cb); }
  // owner 2026-12-09 #7: he must be player level 3 (Level 1 recommended 1, +2) before the portal; tells him where to grind
  levelReady() { const chk = gateCheck(this.g, 1); if (!chk) return true; gateMessage(this.g, 1, chk); return false; }
  smStation(p, face = true) { const cv = this.g.world && this.g.world.cave; const smUnder = !!(cv && cv.under(this.sm.pos.y)), pUnder = !!(cv && cv.active && p.y < cv.top);
    if (smUnder !== pUnder) this.sm.place(p.add(V3(1.2, 0, -1.2)));
    this.sm.goto(p, B.Vector3.Distance(flat(p), flat(this.sm.pos)) > 6).then(() => { if (face) this.sm.mode = 'face'; }); }
  smFollow() { this.sm.mode = 'follow'; }

  // ---------------- meadow props that belong to the story ----------------
  setupMeadow() {
    const g = this.g, s = g.s, W = g.world;
    this.arborChest = makeChest(V3(MP.arborChest.x, W.groundAt(MP.arborChest.x, MP.arborChest.z), MP.arborChest.z), 0); this.arborChest.root.parent = W.root;
    if (s.chestsOpened.arbor) this.arborChest.open();
    this.wandChest = makeChest(V3(MP.wandChest.x, W.groundAt(MP.wandChest.x, MP.wandChest.z), MP.wandChest.z), 0.6); this.wandChest.root.parent = W.root;
    W.rock(MP.wandChest.x - 2, MP.wandChest.z + 1.6, 1.4);
    if (s.chestsOpened.wand) this.wandChest.open();
    W.addCircle(MP.arborChest.x, MP.arborChest.z, 0.55); W.addCircle(MP.wandChest.x, MP.wandChest.z, 0.55);
    this.kitten = makeKitten('#3a2c44'); this.kitten.position.set(MP.kitten.x, W.groundAt(MP.kitten.x, MP.kitten.z), MP.kitten.z); this.kitten.parent = W.root; if (s.flags.kitten1) this.kitten.setEnabled(false);
    const wd = makeHooded('wanderer', '#5a4a3a', { staff: true, pack: true }); wd.root.position.set(MP.wanderer.x, W.groundAt(MP.wanderer.x, MP.wanderer.z), MP.wanderer.z); wd.root.rotation.y = -Math.PI * 0.6; wd.root.parent = W.root; this.wanderer = wd; W.addCircle(MP.wanderer.x, MP.wanderer.z, 0.45);
    const mc = makeAutumnKid('merchant');   /* README 221: Autumn (the meadow already has her stall) */ mc.root.position.set(MP.merchant.x, W.groundAt(MP.merchant.x, MP.merchant.z), MP.merchant.z); mc.root.rotation.y = -Math.PI * 0.75; mc.root.parent = W.root; this.merchant = mc; W.addCircle(MP.merchant.x, MP.merchant.z, 0.45);
    g.addInteract('merchant', MP.merchant, 'Trade with the Merchant', () => { g.paused = true; UI.openMerchant('trade'); }, { verb: 'Trade', r: 2.6 });
    if (s.flags.wanderer) g.addInteract('wanderer', MP.wanderer, 'Talk to the Wanderer', () => this.wandererTalk(), { verb: 'Talk' });
    this.npcq = installNpcQuests(g, { key: 'train', w: W, pos: null, mobs: ['gloomling'], levelN: 0 });   // the Wanderer's quests (after his talk lesson)
    if (s.checkpoint) W.checkpointLamp.light();
    g.addInteract('shrine', MP.shrine, 'Rest at the heart shrine', () => { if (W.shrine.used) { UI.toast('The shrine is resting. (Once per level)'); return; } W.shrine.used = true; g.heal(s.maxHearts); UI.toast('Heart shrine: every heart mended'); }, { verb: 'Rest' });
    // broken hearts she dropped (training) + more around the meadow
    const hearts = [['m0_1', 1.2, 21.5], ['m0_2', -1.4, 24.5], ['m0_3', 1.8, 27.5], ['m1_1', -8, -4], ['m1_2', 9, -6], ['m1_3', -3, 3], ['m1_4', 24, 30], ['m1_5', -19, 25], ['m1_6', 15, 44], ['m1_7', -25, 50], ['m1_8', 20, 70], ['m1_9', -14, 88], ['m1_10', 26, 94], ['m1_11', -40, 30], ['m1_12', 5, 12], ['m1_13', -6, 40], ['m1_14', 30, 20], ['m1_15', -30, 66]];
    for (const [id, x, z] of hearts) { if (s.collected[id]) continue; let y = W.groundAt(x, z) + 0.6; if (id === 'm1_4') y = MP.echoTop.y + 0.6; g.pickups.add('broken', V3(x, y, z), { id }); }
    // bows for her hair (she turns them into mana for him)
    for (const [x, z] of [[3, 10], [-3, 16], [6, 33], [-4, 46], [10, 60], [-8, 62], [4, 88], [-12, 30]]) g.pickups.add('bow', V3(x, W.groundAt(x, z) + 0.35, z));
    if (W.rooms) W.rooms.setup(g); // hidden doors + secret-room chests (meadow-rooms.js)
    if (W.rooms) import('./storyplus.js').then(m => { if (g.world === W) m.installAttic(g, W); });   // README 180: attic letters, "Never Known", the Cat's last letter
    if (W.manor) W.manor.setup(g); // Synn Manor secrets, Star Notes, rewards (mansion.js)
    // 2026-12-09: target practice range, the Underground under the pool, the Cat's side-quest bed, the sealed portal
    installRange(g, W); if (W.poolInfo) installCave(g, W, W.poolInfo); installCatBoard(g, V3(-4.2, 0, -12.2));
    if (!this._caveHook) { this._caveHook = 1; g.on('cave', () => setTimeout(() => this.escort(), 60)); }
    g.addInteract('portalSealed', MP.portal, 'The portal stones', () => { const done = this.list ? TRAINING_QUESTS.filter(q => q.lessons.every(id => { const k = this.list.findIndex(l => l.id === id); return k >= 0 && k < this.idx; })).length : 0;
      UI.say('SHADOW MAN', `Sealed. Not until every quest is done: ${done} / ${TRAINING_QUESTS.length}.`); }, { verb: 'Look', r: 5, enabled: () => !s.flags.portalBlack && !(this.lesson && this.lesson.id === 'portal') });
    g.mmPoints = [{ pos: MP.merchant, col: '#ffcf5a' }, { pos: MP.portal, col: '#c04dff', r: 5 }, { pos: MP.house, col: '#ffffff', r: 4 }];
  }

  // ---------------- PROLOGUE ----------------
  async prologue() {
    const g = this.g, A = this.A; const H = MP.house; const hx = H.x, hz = H.z;
    // stage the actors inside the house
    g.player.teleport(V3(hx - 1.6, 0.37, hz), -Math.PI / 2); A.LIL_SYNN.setPos(hx - 1.5, 0.37, hz); A.LIL_SYNN.setYaw(-Math.PI / 2);
    this.girl.place(V3(hx - 4.6, 0.37, hz)); A.GIRL.setYaw(Math.PI / 2); this.girl.mode = 'idle';
    this.cat.place(V3(hx - 3, 0.37, hz + 1.6)); this.cat.mode = 'idle';
    this.sm.a.setEnabled(false); this.smoke.stop();
    const crossM = pbr('crossGold', { color: '#ffcf5a', metal: 1, rough: 0.2, emissive: '#ffae00', ei: 0.2 });
    const steps = [
      { cam: { pos: [hx + 2, 2.3, hz + 3.2], look: [hx - 3, 1.2, hz], pos2: [hx + 0.8, 1.9, hz + 2.4] }, dur: 3.2, line: ['', 'Morning. The big wooden house in the Enchanted Meadow.'], act: () => { UI.fade(false); grade({ exposure: 1.1 }); } },
      { cam: { pos: [hx - 3, 1.7, hz + 1.6], look: [hx - 4.6, 1.4, hz] }, line: ['HER', 'I got you something. Open it.'], dof: 1.8 },
      { cam: { pos: [hx - 2.6, 1.5, hz - 0.8], look: [hx - 3.3, 1.2, hz + 0.1], pos2: [hx - 2.9, 1.4, hz - 0.4] }, dur: 3, line: ['', 'A small box. Inside: a golden cross on a chain.'], act: () => { if (g.world.gift) g.world.gift.scaling.y = 0.5; } },
      { cam: { pos: [hx - 2.4, 1.9, hz + 1.2], look: [hx - 1.5, 1.5, hz] }, dur: 2.8, line: ['', 'He puts it on. Nothing needs to be said.'], dof: 1.2 },
      { cam: { pos: [hx + 2.9, 5.7, hz - 2.5], look: [hx + 6.35, 5.0, hz - 8.75] }, dur: 2.4, line: ['', 'Then he heads to his music studio to work.'], act: () => { A.LIL_SYNN.setPos(hx + 6.35, 3.97, hz - 8.75); A.LIL_SYNN.setYaw(Math.PI); g.player.teleport(V3(hx + 6.35, 3.97, hz - 8.75), Math.PI); } },
      { cam: { pos: [hx + 3.1, 5.3, hz - 6.7], look: [hx + 6.35, 4.9, hz - 8.75], pos2: [hx + 3.7, 5.2, hz - 7.1] }, dur: 3, line: ['', 'Later, she walks into the studio.'], act: () => { this.girl.place(V3(hx + 4.2, 3.97, hz - 6.5)); A.GIRL.setYaw(Math.PI * 0.8); } },
      { cam: { pos: [hx + 5.8, 5.2, hz - 7.1], look: [hx + 4.2, 5.1, hz - 6.5] }, line: ['HER', 'Can I hear the sunrise song?'], dof: 1.7 },
      { cam: { pos: [hx + 4.3, 5.2, hz - 7.7], look: [hx + 6.35, 5.1, hz - 8.75] }, line: ['LIL SYNN', 'Not now.'] },
      { cam: { pos: [hx + 5.8, 5.2, hz - 7.1], look: [hx + 4.2, 5.1, hz - 6.5] }, line: ['HER', 'I just want to be part of it.'], dof: 1.7 },
      { cam: { pos: [hx + 4.3, 5.2, hz - 7.7], look: [hx + 6.35, 5.1, hz - 8.75] }, line: ['LIL SYNN', "Part of it? You don't even get what I'm doing in here!"], act: () => { A.LIL_SYNN.setYaw(-Math.PI * 0.75); } },
      { cam: { pos: [hx + 5.8, 5.2, hz - 7.1], look: [hx + 4.2, 5.1, hz - 6.5] }, line: ['HER', "Then explain it to me. I'm trying."], dof: 1.7 },
      { cam: { pos: [hx + 4.0, 5.3, hz - 7.9], look: [hx + 6.35, 5.2, hz - 8.75], pos2: [hx + 4.5, 5.25, hz - 8.1] }, line: ['LIL SYNN', "That's why you're stupid!"], act: () => { this.g.cam.shake(0.1); Audio.sfx('hurt'); } },
      { cam: { pos: [hx + 5.2, 5.2, hz - 7.1], look: [hx + 4.2, 5.15, hz - 6.5], pos2: [hx + 4.9, 5.18, hz - 6.9] }, dur: 2.6, line: ['', '…'], dof: 1 },
      { cam: { pos: [hx + 5.2, 5.2, hz - 7.1], look: [hx + 4.2, 5.15, hz - 6.5] }, line: ['HER', '…Okay.'], dof: 1 },
      { cam: { pos: [hx - 2, 2.2, hz + 3.5], look: [hx, 1, hz + 5] }, dur: 3.2, line: ['', 'She runs off crying, down the stairs and out of the front door, dropping broken hearts with every step.'],
        act: () => { this.tears.emitRate = 20; this.girl.mode = 'goto'; this.girl.target = V3(hx, 0, hz + 8); this.girl.runGoto = true; this.girl.onArrive = null; }, tick: (dt, t) => { if (Math.random() < dt * 5) FX.burst(this.girl.pos.add(V3(0, 0.6, 0)), '#ff2d7a', 4, { g: -6 }); } },
      { cam: { pos: [hx + 4.1, 5.1, hz - 7.1], look: [hx + 6.35, 4.9, hz - 8.75], pos2: [hx + 4.7, 5.05, hz - 7.6] }, line: ['LIL SYNN', '…What did I just do?'], act: () => { this.girl.place(MP.girlGarden, Math.PI); g.world.studioLight.intensity = 0.3; g.world.interiorLight.intensity = 0.4; } },
      { cam: { pos: [hx + 3.4, 4.8, hz - 6.0], look: [hx + 4.3, 4.7, hz - 7.7] }, dur: 3.0, line: ['', 'The studio lights dim. Something rises out of the floor.'],
        act: () => { const s = this.sm; s.a.setEnabled(true); s.place(V3(hx + 4.1, 3.97, hz - 6.9)); s.a.setYaw(Math.PI * 0.85); s.a.pivot.position.y = 1.4; this.smoke.start(); Audio.sfx('portal'); },
        tick: (dt, t) => { this.sm.a.pivot.position.y = Math.min(3.97, 1.4 + t * 0.9); }, end: () => { this.sm.a.pivot.position.y = 3.97; } },
      { cam: { pos: [hx + 5.3, 5.5, hz - 7.9], look: [hx + 4.1, 5.5, hz - 6.9] }, line: ['SHADOW MAN', "There's a lesson to be learned from hurting someone."], dof: 1.6 },
      { cam: { pos: [hx + 5.5, 5.2, hz - 7.5], look: [hx + 4.1, 5.6, hz - 6.9], pos2: [hx + 5.1, 5.3, hz - 7.4] }, line: ['SHADOW MAN', 'You must become kind and patient with others, and most importantly, yourself.'] },
      { cam: { pos: [hx + 5.0, 5.4, hz - 8.3], look: [hx + 4.1, 5.5, hz - 6.9] }, line: ['SHADOW MAN', 'The fate of you two is now in jeopardy. I must train you if you want to win her heart back.'] },
      { cam: { pos: [MP.girlGarden.x + 4, 2.2, MP.girlGarden.z + 5], look: [MP.girlGarden.x, 1.1, MP.girlGarden.z] }, dur: 3, line: ['', 'Outside, she stands crying in the garden among broken hearts.'],
        act: () => { g.world.studioLight.intensity = 0.9; g.world.interiorLight.intensity = 1.2; A.LIL_SYNN.setPos(0, 0.43, hz + 6.5); g.player.teleport(V3(0, 0.43, hz + 6.6), 0); this.sm.place(V3(3, 0.43, hz + 6.3)); this.sm.a.setYaw(Math.PI * 0.1); } },
      { cam: { pos: [-1.5, 1.9, hz + 9.5], look: [0, 1.4, hz + 6.6] }, line: ['LIL SYNN', 'Wait!'] },
      { cam: { pos: [1.4, 1.8, hz + 9.2], look: [3, 1.9, hz + 6.3] }, line: ['SHADOW MAN', 'Not like that. The only way to calm her is a yellow bow.'], dof: 3 },
      { cam: { pos: [1.4, 1.8, hz + 9.2], look: [2, 1.4, hz + 6.4], pos2: [1.6, 1.6, hz + 8.4] }, line: ['SHADOW MAN', 'Take it. Go to her gently. Then we begin.'], act: () => { UI.toast('🎀 You received the yellow bow'); this.g.s.flags.hasBow = 1; } },
    ];
    if (Store.rosie) herPrologue(steps, this);   // README 3.10: she is the one who is given the locket and says the line
    await new Cutscene(g, steps).run();
    g.s.flags.prologue = 1; this.girl.mode = 'idle'; this.girl.place(MP.girlGarden, Math.PI); this.tears.emitRate = 6;
    g.player.teleport(V3(-2.5, 0, -13.2), 0.35); g.cam.recenter(0.35); this.sm.place(V3(3.5, 0, -12.5), -0.6);
    this.scatterGardenHearts(); g.save();
  }
  scatterGardenHearts() { /* the hearts she dropped are placed as level pickups by setupMeadow */ }

  // ---------------- LESSONS (Level 0) ----------------
  lessons() { const L = this._lessons(); return Store.rosie ? herLessons(L, this) : L; }
  _lessons() {
    const g = this.g, s = g.s, W = g.world, me = this;
    const near = (a, b, r) => B.Vector3.Distance(flat(a), flat(b)) < r;
    if (W.moonPearl && !W._pearlHook) { W._pearlHook = 1; if (s.flags.moonPearl) W.moonPearl.setEnabled(false);
      W.updaters.push(() => { if (!s.flags.moonPearl && W.moonPearl.isEnabled() && B.Vector3.Distance(g.player.pos.add(V3(0, 0.6, 0)), W.moonPearl.getAbsolutePosition()) < 1.0) { s.flags.moonPearl = 1; W.moonPearl.setEnabled(false); Audio.sfx('pickup'); UI.toast('✦ The Moon Pearl'); FX.burst(W.moonPearl.getAbsolutePosition(), '#e8dcff', 24, { up: 1, g: 1 }); g.save(); } }); }
    return [
      { id: 'move', obj: 'Go to her in the garden. Slowly.', sm: 'First, go to her. Slowly. Nobody calms down because you rushed at them.', at: V3(3.5, 0, -12), marker: () => this.girl.pos,
        hint: () => Input.freeCursor() ? `${Input.glyph('move')} or <span class="glyph">Click</span> to move · <span class="glyph">Drag</span> to look` : `${Input.glyph('move')} move · ${Input.glyph('look')} look`, check: () => near(g.player.pos, this.girl.pos, 2.6) },
      { id: 'bow', obj: 'Give her the yellow bow. Gently.', sm: 'Give her the yellow bow. Gently.', at: V3(3.5, 0, -12), marker: () => this.girl.pos,
        start: () => g.addInteract('girlBow', () => this.girl.pos, 'Give the yellow bow', () => this.bowScene(), { verb: 'Give' }), check: () => s.flags.bowGiven },
      this.controlsLesson(),
      { id: 'letter', obj: 'Read the letter in the mailbox.', sm: 'She left you a letter this morning. Read it.', at: V3(6.5, 0, -1), marker: () => MP.mailbox,
        start: () => g.addInteract('mailbox', MP.mailbox, 'Read the letter', () => { g.removeInteract('mailbox'); UI.say('HER LETTER', '"Good morning, star. Breakfast is on the table. I\'ll be in the garden if you want to show me the sunrise song later. I love you. Even when you\'re grumpy."', () => { s.flags.letter = 1; }); }, { verb: 'Read' }), check: () => s.flags.letter },
      // lesson 6 (README 6.15 "Explore"), added 2026-12-05 (Hark): Shadow Man's line is the README's own; any hidden door counts (meadow-rooms.js)
      { id: 'secret', obj: 'Open a hidden door.', sm: 'This house keeps secrets, like you do. Fire, books, levers: try things.', at: V3(-2.5, 0, -13.2),
        marker: () => { const p = g.player.pos; return (Math.abs(p.x - MP.house.x) < 10.2 && p.z > MP.house.z - 10.5 && p.z < MP.house.z + 5.5) ? null : MP.door; },
        check: () => !!((W.rooms && W.rooms.names.some(n => s.flags['door_' + n])) || (W.manor && W.manor.anyOpen())) },
      { id: 'chest', obj: 'Open the chest under the garden arbor.', sm: 'Not every treasure is gold. Open one anyway.', at: V3(-5.5, 0, -6), marker: () => MP.arborChest,
        start: () => { const c = this.arborChest; g.addInteract('chestA', MP.arborChest, 'Open the chest', () => { g.removeInteract('chestA'); c.open(); Audio.sfx('chest'); s.chestsOpened.arbor = 1; s.syn += 3; s.potions += 1; g.addXP(8); UI.toast('Chest: +3 SYN · +1 Heart Potion'); UI.updateHud(); }, { verb: 'Open' }); },
        check: () => s.chestsOpened.arbor },
      { id: 'well', obj: 'Follow the gold arrow to the old well.', sm: 'Follow the light, not the noise.', at: V3(-14, 0, 19), marker: () => MP.well, check: () => near(g.player.pos, MP.well, 3.6) },
      { id: 'jump', obj: 'Clear the fallen log on the path (or walk around its end).', sm: 'Jumping is a shortcut, never the only way. Echo Rock is yours to climb if you want the view.', hint: () => `${Input.glyph('jump')} jump · again in the air to double jump`, at: V3(4, 0, 15), marker: () => MP.log,
        start: () => { this.tmp = { side: Math.sign(g.player.pos.z - MP.log.z) }; }, check: () => { const sd = Math.sign(g.player.pos.z - MP.log.z); return sd !== this.tmp.side && Math.abs(g.player.pos.z - MP.log.z) > 1 && Math.abs(g.player.pos.x) < 6; } },
      // lessons 10 + 11 (README 6.15), added 2026-12-05 (Hark): lines are the README's own instructions
      { id: 'climb', obj: 'Climb the vine wall.', sm: 'Climb the vine wall.', at: V3(19.5, 0, 21), marker: () => TRAIN.vine,
        hint: () => Input.device === 'touch' ? 'Push the stick into the vines to climb' : `Walk into the vines and keep pushing ${Input.device === 'kbm' ? 'W' : 'forward'} to climb`,
        start: () => { this.tmp = { c: g.player.climbCount || 0 }; }, check: () => (g.player.climbCount || 0) > this.tmp.c },
      { id: 'crawl', obj: 'Crawl through the low passage.', sm: 'Crawl through a low passage.', at: V3(11.5, 0, 20), marker: () => TRAIN.crawl,
        hint: () => Input.device === 'kbm' ? `Hold ${Input.glyph('crouch')} to crawl` : 'Walk in: you crouch by yourself',
        start: () => { const c = TRAIN.crawl; this.tmp = { side: Math.sign(g.player.pos.x - c.x) || -1, inside: false }; },
        check: () => { const c = TRAIN.crawl, p = g.player.pos; if (Math.abs(p.z - c.z) < 0.9 && Math.abs(p.x - c.x) < 1.2) this.tmp.inside = true; const sd = Math.sign(p.x - c.x); if (!this.tmp.inside) this.tmp.side = sd || this.tmp.side; return this.tmp.inside && sd !== this.tmp.side && Math.abs(p.x - c.x) > 2.4; } },
      // lesson 12 (README 6.15): swim the deep pool, dive for the Moon Pearl, watch the air meter, climb out. Added 2026-12-05 (Hark); Shadow Man's line is the README's instruction, no new story.
      { id: 'swim', obj: 'Swim the deep pool and dive for the Moon Pearl. Then climb out.', sm: 'Swim the deep pool. Dive for the Moon Pearl. Watch your air.', at: V3(14, 0, -18), marker: () => s.flags.moonPearl ? null : PROP.moonPearl,
        hint: () => Input.device === 'touch' ? 'Hold DODGE to dive · JUMP to rise · JUMP at the edge to climb out' : `${Input.glyph('dodge')} / ${Input.glyph('crouch')} hold to dive · ${Input.glyph('jump')} rise · ${Input.glyph('jump')} at the edge to climb out`,
        start: () => { this.tmp = { got: !!s.flags.moonPearl }; },
        check: () => s.flags.moonPearl && !g.player.swimming && !W.swimAt(g.player.pos.x, g.player.pos.z) },
      { id: 'hearts', obj: 'Pick up the broken hearts she dropped (3).', sm: 'She dropped these when she ran. Pick up the pieces, every one.', at: V3(4, 0, 24), marker: () => { const h = g.pickups.items.find(i => i.kind === 'broken' && i.id && i.id.startsWith('m0_')); return h ? h.base : MP.checkpoint; },
        start: () => { this.tmp = { n: 0 }; this.off = g.on('broken', it => { if (it.id && it.id.startsWith('m0_')) this.tmp.n++; }); }, check: () => this.tmp.n >= 3 || ['m0_1', 'm0_2', 'm0_3'].every(k => s.collected[k]), done: () => this.off() },
      { id: 'cat', obj: 'The Cat noticed something. Follow where it looks.', sm: 'The cat notices what you miss. Follow where it looks.', at: V3(8, 0, 9),
        start: () => { this.cat.mode = 'goto'; this.cat.target = MP.kitten.add(V3(-1.2, 0, 0)); this.cat.runGoto = true; this.cat.onArrive = () => { this.cat.pointAt = MP.kitten; Audio.sfx('meow'); };
          g.addInteract('kitten', MP.kitten, 'Pick up the kitten', () => { g.removeInteract('kitten'); this.kitten.setEnabled(false); s.flags.kitten1 = 1; Audio.sfx('meow'); UI.toast('🐈 You found a hidden kitten. It runs home to the house.'); g.addXP(5); this.cat.pointAt = null; this.cat.mode = 'follow'; }, { verb: 'Pick up' }); },
        marker: () => this.cat.pos, check: () => s.flags.kitten1 },
      { id: 'talk', obj: 'Talk to the Wanderer.', sm: "Strangers are only people you haven't listened to yet.", at: V3(9, 0, 15), marker: () => MP.wanderer,
        start: () => g.addInteract('wanderer', MP.wanderer, 'Talk to the Wanderer', () => this.wandererTalk(), { verb: 'Talk' }), check: () => s.flags.wanderer },
      { id: 'journal', obj: 'Open your journal.', sm: 'Patience remembers what anger forgets.', hint: () => `${Input.glyph('journal')} journal`, start: () => { this.off = g.on('journal', () => s.flags.journal = 1); }, check: () => s.flags.journal && !g.paused, done: () => this.off() },
      // lesson 17 (README 6.15), added 2026-12-05 (Hark)
      { id: 'puzzle', obj: 'Two stones and a lever: set both stones on the plates, then pull the lever.', sm: 'Two stones and a lever. No rushing.', at: V3(-13, 0, 11), marker: () => W.puzzle && W.puzzle.ready() ? TRAIN.lever : TRAIN.grove,
        hint: () => 'Walk into a stone to push it', start: () => { g.addInteract('lever', TRAIN.lever, 'Pull the lever', () => { if (W.puzzle.pull()) { g.removeInteract('lever'); Audio.sfx('bell'); UI.toast('✦ The grove lamps are lit'); s.flags.puzzle1 = 1; g.save(); } else { Audio.sfx('warn'); UI.toast('The lever won\'t move. The stones aren\'t set.'); } }, { verb: 'Pull' }); },
        check: () => W.puzzle && W.puzzle.solved },
      { id: 'checkpoint', obj: 'Light the checkpoint lamp by the heart shrine.', sm: "Even when you fall, there's a place to start again.", at: V3(8, 0, 27), marker: () => MP.checkpoint,
        start: () => g.addInteract('cp', MP.checkpoint, 'Light the checkpoint lamp', () => { g.removeInteract('cp'); W.checkpointLamp.light(); s.checkpoint = { x: MP.checkpoint.x + 1, z: MP.checkpoint.z + 1 }; Audio.sfx('bell'); UI.toast('✦ Checkpoint'); g.save(); }, { verb: 'Light' }), check: () => s.checkpoint },
      { id: 'pause', obj: 'Pause, look at the settings and the music player, then resume.', sm: 'Rest is allowed.', hint: () => `${Input.glyph('pause')} pause`, start: () => { this.tmp = { p: false }; this.off = g.on('pause', () => this.tmp.p = true); }, check: () => this.tmp.p && !g.paused, done: () => this.off() },
      { id: 'strike', obj: 'Throw music notes at the three practice drums.', sm: 'Music is how you fight here. Pick a drum and throw a note at it. Three drums.', at: V3(-6, 0, 50), marker: () => { const d = W.drums.find(d => d.hits < 1); return d ? d.pos : MP.yard; },
        hint: () => `${Input.glyph('attack')} throw a note · aim auto-picks the nearest drum`, start: () => { this.drumTargets(true); }, check: () => W.drums.every(d => d.hits >= 1) },
      { id: 'headbutt', obj: 'Walk right up to a drum and headbutt it.', sm: "Too close to throw? Then you use your head. Walk right up to it. Gently.", hint: () => Input.device === 'touch' ? `Stand next to a drum and tap ${Input.glyph('attack')}` : `${Input.glyph('headbutt')} headbutt · or ${Input.glyph('attack')} when right next to it`, at: V3(-6, 0, 50),
        start: () => { this.off = g.on('headbutt', () => s.flags.headbutt = 1); }, check: () => s.flags.headbutt, done: () => this.off() },
      { id: 'hotbar', obj: 'Put the Sonic Blast card on your attack bar.', sm: 'A card does nothing in your pocket.', hint: () => `${Input.glyph('inventory')} Cards & Gear`,
        start: () => { if (!s.cards.includes('sonic')) s.cards.push('sonic'); UI.toast('🎵 New card: Sonic Blast'); s.mana = Math.max(s.mana, 60); UI.updateHud(); if (Input.device === 'touch') { s.hotbar[3] = 'sonic'; } this.off = g.on('hotbar', c => { if (c === 'sonic') s.flags.sonicOnBar = 1; }); },
        check: () => s.hotbar.includes('sonic') && !g.paused, done: () => this.off && this.off() },
      { id: 'bells', obj: 'Ring two golden bells with Sonic Blast, then use Shockwave.', sm: 'When everything crowds in at once, answer with one clear note.', at: V3(-3, 0, 57), marker: () => { const b = W.bells.slice(0, 2).find(b => !b.rung); return b ? b.pos : null; },
        hint: () => `${Input.glyph('skill' + (s.hotbar.indexOf('sonic') + 1))} Sonic Blast · ${Input.glyph('skill2')} Shockwave`,
        start: () => { this.bellTargets(); this.tmp = { shock: false }; this.off = g.on('card', c => { if (c === 'shockwave') this.tmp.shock = true; }); s.mana = Math.max(s.mana, 40); UI.updateHud(); },
        check: () => W.bells.slice(0, 2).every(b => b.rung) && this.tmp.shock, done: () => this.off() },
      { id: 'wand', obj: 'The Cat found a chest. Open it, switch weapon, ring the last bell.', sm: 'The cat found something. A gift for the patient.', hint: () => `${Input.glyph('weapon')} switch weapon`, marker: () => s.weapons.wand ? W.bells[2].pos : MP.wandChest,
        start: () => { this.cat.mode = 'goto'; this.cat.target = MP.wandChest.add(V3(1, 0, -1)); this.cat.runGoto = true; this.cat.onArrive = () => { this.cat.pointAt = MP.wandChest; Audio.sfx('meow'); };
          g.addInteract('chestW', MP.wandChest, 'Open the chest', () => { g.removeInteract('chestW'); this.wandChest.open(); Audio.sfx('chest'); s.weapons.wand = 1; s.chestsOpened.wand = 1; g.addXP(8); UI.toast('🪄 Star Wand! Switch weapons to use it.'); this.cat.pointAt = null; this.cat.mode = 'follow'; }, { verb: 'Open' }); },
        check: () => W.bells[2].rung && W.bells[2].byWand },
      { id: 'lockdodge', obj: 'Lock on to a target, then dash twice.', sm: 'Keep your eyes on what matters. Then move out of the way of what doesn\'t.', hint: () => `${Input.glyph('lock')} lock-on · ${Input.glyph('dodge')} dodge`, at: V3(4, 0, 58),
        start: () => { this.tmp = { lock: false, d0: g.player.dashCount }; this.off = g.on('lock', () => this.tmp.lock = true); this.drumTargets(false); }, check: () => (this.tmp.lock || Input.device === 'touch') && g.player.dashCount - this.tmp.d0 >= 2, done: () => { this.off(); g.setLock(null); } },
      { id: 'combat', obj: 'Free the gloomlings and defeat the shadow blobs in the meadow.', sm: 'These shadows feed on unkind words. Clear them out of her meadow.', at: V3(0, 0, 66), marker: () => { const e = g.enemies.find(e => !e.rangeMob); return e ? e.pos : MP.field; },   // 2026-12-11: practice gloomlings (range.js) roam from quest 1; never point the combat marker at them
        start: () => { this.drumTargets(false); this.spawnField(); }, check: () => g.enemies.filter(e => !e.rangeMob).length === 0 && this.tmp && this.tmp.spawned },
      { id: 'mana', obj: 'Walk through the pink hearts to turn them into mana.', sm: 'They left something behind. Walk close. Let the music come home.', hint: () => 'Pink hearts fly to you when you are close · each is +20 mana',
        start: () => { this.tmp = { n: 0 }; this.off = g.on('mana', () => this.tmp.n++); if (!g.pickups.items.some(i => i.kind === 'pink')) for (let i = 0; i < 3; i++) g.pickups.add('pink', g.player.pos.add(V3(Math.cos(i * 2) * 3, 0.8, Math.sin(i * 2) * 3))); }, check: () => this.tmp.n >= 2 || !g.pickups.items.some(i => i.kind === 'pink'), done: () => this.off() },
      { id: 'health', obj: 'Pick up the health pack on the crate.', sm: 'Even strong hearts crack. Look after yours.', at: V3(6, 0, 55), marker: () => MP.healthPack,
        start: () => { if (!this.hp) this.hp = g.pickups.add('health', MP.healthPack.add(V3(0, 0.95, 0)), { id: 'hp1' }); this.off = g.on('health', () => s.flags.health = 1); }, check: () => s.flags.health, done: () => this.off() },
      { id: 'trade', obj: 'Visit the Merchant: trade hearts or buy something.', sm: 'Broken hearts are heavy. The merchant turns them into SYN coin.', at: V3(7, 0, 46), marker: () => MP.merchant,
        start: () => { this.tmp = { done: false }; this.off = g.on('buy', () => this.tmp.done = true); this.off2 = g.on('trade', () => this.tmp.done = true); }, check: () => this.tmp.done && !g.paused, done: () => { this.off(); this.off2(); } },
      { id: 'equip', obj: 'Equip the Melody Blade.', sm: 'A gift: the Melody Blade. Use it to protect, never to hurt.', hint: () => `${Input.glyph('weapon')} switch weapon`,
        start: () => { s.weapons.blade = s.weapons.blade || 1; UI.toast('🗡️ Received the Melody Blade'); this.off = g.on('equip', k => { if (k === 'blade') s.flags.blade = 1; }); }, check: () => s.weapon === 'blade' || s.flags.blade, done: () => this.off() },
      ...this.newLessons(),
      { id: 'cello', obj: 'Free roam: explore the meadow and find the Pink Cello.', sm: "The portal won't open for you yet. Something of yours is hidden in this meadow. Explore. The cat will help.", at: V3(2, 0, 92),
        start: () => { this.celloSetup(); }, marker: () => s.flags.celloHint ? MP.cello : null, check: () => s.flags.cello },
      { id: 'portal', obj: 'Walk her to the portal. Together.', sm: 'Walk her to the portal. Together.', at: V3(8, 0, 96), marker: () => MP.portal,
        check: () => near(g.player.pos, MP.portal, 9) && near(this.girl.pos, MP.portal, 11) && trainingQuestsDone(this) && this.levelReady(), done: () => this.portalScene() },
    ];
  }
  // ---------------- QUEST 2: Shadow Man shows every control (owner 2026-12-09: "shadow man needs to show him the controls") ----------------
  // Each step: Shadow Man says it (and shows it where he can), the tracker shows the real key / button for the device in use, the step
  // completes only when the player actually does it. Replaces the old 'look' + 'run' lessons (their saves map here).
  controlsLesson() {
    const g = this.g, me = this; const G_ = a => Input.glyph(a);
    const CTL = [
      { k: 'move', t: 'Move', keys: () => G_('move') + (Input.freeCursor() ? ' or <span class="glyph">Click</span> the ground' : ''), sm: 'Walk with me. Feel the ground under you first.', begin: c => { c.d = 0; }, tick: (c, dt) => { if (g.player.onGround) c.d += Math.hypot(g.player.vel.x, g.player.vel.z) * dt; }, ok: c => c.d > 3 },
      { k: 'look', t: 'Look around', keys: () => G_('look'), sm: 'Now look around. Turn the camera all the way.', begin: c => { c.y = g.cam.yaw; c.acc = 0; }, tick: c => { c.acc += Math.abs(Math.atan2(Math.sin(g.cam.yaw - c.y), Math.cos(g.cam.yaw - c.y))); c.y = g.cam.yaw; }, ok: c => c.acc > 2.6 },
      { k: 'jump', t: 'Jump, then jump again in the air', keys: () => G_('jump') + ' ' + G_('jump'), sm: 'Jump. Then jump again while you are in the air. Like this.', demo: 'hop', begin: c => { c.dbl = false; }, tick: c => { if (g.player.jumps === 2) c.dbl = true; }, ok: c => c.dbl },
      { k: 'sprint', t: 'Sprint', keys: () => G_('sprint') + (Input.device === 'kbm' ? ' hold while moving' : ''), sm: 'When you need to move, move. Sprint.', begin: c => { c.d = 0; }, tick: (c, dt) => { if (g.player.speedN > 0.95 && g.player.onGround) c.d += Math.hypot(g.player.vel.x, g.player.vel.z) * dt; }, ok: c => c.d > 9 },
      { k: 'dodge', t: 'Dash', keys: () => G_('dodge'), sm: 'Something coming at you? Dash out of its way.', demo: 'dash', begin: c => { c.d0 = g.player.dashCount; }, ok: c => g.player.dashCount > c.d0 },
      { k: 'crouch', t: 'Crouch', keys: () => Input.device === 'kbm' ? G_('crouch') + ' hold' : '<span class="glyph">automatic at low gaps</span>', sm: 'Get low. You will need it for tight places.', begin: c => { c.t = 0; }, tick: (c, dt) => { if (g.player.crouching) c.t += dt; }, ok: c => Input.device !== 'kbm' || c.t > 0.3 },
      { k: 'view', t: 'Change the view', keys: () => G_('view'), sm: 'You can see the world three ways. Try another view.', begin: c => { c.v = false; c.off = g.on('view', () => c.v = true); }, ok: c => c.v,
        end: c => { c.off && c.off(); if (g.cam.mode !== 'normal') { g.cam.mode = 'normal'; g.player.a.setAlpha(1); document.getElementById('reticle').classList.add('hidden'); } } },
      { k: 'interact', t: 'Talk to Shadow Man', keys: () => G_('interact'), sm: 'Come here. Talk to me. That button talks, opens, picks up and uses.', begin: c => { c.v = false; g.addInteract('smTalk', () => me.sm.pos, 'Talk to Shadow Man', () => { c.v = true; g.removeInteract('smTalk'); UI.say('SHADOW MAN', 'Good. Anything that shows a prompt, you can use with that.'); }, { verb: 'Talk', r: 2.6 }); }, ok: c => c.v, end: () => g.removeInteract('smTalk') },
      { k: 'attack', t: 'Attack: throw a music note', keys: () => G_('attack'), sm: 'Music is how you fight here. Throw a note. Anywhere.', demo: 'notes', begin: c => { c.v = false; c.off = g.on('strike', () => c.v = true); }, ok: c => c.v, end: c => c.off && c.off() },
    ];
    const st = { i: -1, c: {} };
    const next = () => { const cur = CTL[st.i]; if (cur && cur.end) cur.end(st.c); st.i++; st.c = {}; const n = CTL[st.i]; if (!n) return; n.begin && n.begin(st.c); this.smSay(n.sm); this.demo(n.demo); this.refreshObjective(); };
    return { id: 'controls', obj: 'Learn every control with Shadow Man', sm: null,
      start: () => { st.i = -1; me.sm.mode = 'follow'; next(); },
      tick: (dt) => { const n = CTL[st.i]; if (!n) return; n.tick && n.tick(st.c, dt); if (n.ok(st.c)) { Audio.sfx('uiOk'); UI.toast('✔ ' + n.t); next(); } },
      check: () => st.i >= CTL.length, done: () => { g.removeInteract('smTalk'); },
      prog: () => `${Math.min(st.i, CTL.length)} / ${CTL.length}`,
      steps: () => CTL.map((n, k) => ({ t: n.t, state: k < st.i ? 'done' : k === st.i ? 'cur' : 'todo', keys: n.keys() })),
      hint: () => { const n = CTL[st.i]; return n ? `${n.t}: ${n.keys()}` : ''; } };
  }
  // Shadow Man shows a move himself (cheap: a hop, a smoke dash, a burst of notes)
  demo(kind) { const sm = this.sm; if (!kind || !sm.a.pivot.isEnabled()) return; const p0 = sm.pos.clone();
    if (kind === 'hop') { let t = 0; sm.custom = dt => { t += dt; const k = t < 0.45 ? Math.sin(t / 0.45 * Math.PI) * 0.9 : t < 0.9 ? Math.sin((t - 0.45) / 0.45 * Math.PI) * 1.2 : 0; sm.a.body.position.y = k; if (t > 0.95) { sm.a.body.position.y = 0; sm.custom = null; } return 0; }; }
    if (kind === 'dash') { FX.burst(p0.add(V3(0, 0.8, 0)), '#5a2a8a', 20, { min: 0.05, max: 0.2 }); FX.ring(p0, 1.6, '#9a4dff', 0.4); }
    if (kind === 'notes') { FX.notes(p0.add(V3(0, 1.5, 0)), 8, '#5bbcff'); Audio.sfx('note'); } }

  // ---------------- QUESTS 9-11 (2026-12-09): target practice, the Underground + the Lightning Bolt, storm practice ----------------
  newLessons() {
    const g = this.g, s = g.s, W = g.world; const flags = s.flags;
    const pool = () => W.poolInfo; const holeM = () => pool() ? V3(pool().hole.x, pool().floor + 0.2, pool().hole.z) : null;
    const cave = () => W.cave; const under = () => !!(cave() && cave().under(g.player.pos.y));
    const nearMob = (bolt) => { const ms = g.enemies.filter(e => e.rangeMob && e.alive); let b = null, bd = 1e9; for (const e of ms) { const d = B.Vector3.Distance(e.pos, g.player.pos); if (d < bd) { bd = d; b = e; } } return b ? b.pos : RANGE.pen; };
    const F = CAVE_NODES.F;
    return [
      { id: 'range', obj: 'Target practice: hit all 5 boards', sm: 'Stand behind the rope. Hit every board once. Breathe between shots.', at: RANGE.line.add(V3(2.5, 0, -1.2)),
        hint: () => `${Input.glyph('attack')} attack · aim picks the nearest board`, marker: () => { const b = W.range && W.range.boards.find(b => !b.hits); return b ? b.pos : RANGE.line; },
        prog: () => `${rangeBoardsHit(g)} / 5`, check: () => rangeBoardsHit(g) >= 5, done: () => { flags.rangeDone = 1; } },
      { id: 'rangeMobs', obj: 'Defeat 4 practice shadows with your attack', sm: 'Now the little shadows in the pen. They are slow and weak. Do not get careless.', at: RANGE.pen.add(V3(-3, 0, -10)),
        hint: () => `${Input.glyph('attack')} attack · ${Input.glyph('lock')} lock-on · ${Input.glyph('dodge')} dodge`, marker: () => nearMob(),
        start: () => { flags.rangeOpen = 1; this.tmpR = { n: 0 }; this.offR = g.on('defeat', e => { if (e.rangeMob && e._lastBy !== 'bolt') this.tmpR.n++; }); },
        prog: () => `${Math.min(4, this.tmpR ? this.tmpR.n : 0)} / 4`, check: () => this.tmpR && this.tmpR.n >= 4, done: () => { this.offR && this.offR(); flags.rangeMobsDone = 1; } },
      { id: 'dive', obj: 'Dive to the bottom of the pool and find the hidden passage', sm: 'The pool goes deeper than it looks. Something is down there. Dive to the very bottom.', at: V3(13.6, 0, -19.5),
        hint: () => `${Input.device === 'touch' ? 'Hold DASH to dive' : `${Input.glyph('dodge')} / ${Input.glyph('crouch')} hold to dive`} · ${Input.glyph('interact')} at the dark opening`, marker: () => under() ? null : holeM(),
        check: () => !!flags.caveFound },
      { id: 'cavern', obj: 'Follow the gold stones to the Storm Sanctum and touch the Storm Crystal', sm: 'Stay close to me. Follow the gold stones. The sanctum lies under the portal hill.',
        hint: () => under() ? `${Input.glyph('interact')} at the crystal` : 'Dive back into the pool (or climb down the old well)', marker: () => under() ? V3(F.x, F.y, F.z) : holeM(),
        check: () => !!flags.lightning },
      { id: 'bolt', obj: 'Break the 3 storm shards with the Lightning Bolt', sm: 'Break the three storm shards. Aim with your eyes; the bolt finds what is in front of you.',
        hint: () => `${Input.glyph('attack2')} Lightning Bolt · auto-aims the nearest target in front`, marker: () => { if (!under()) return holeM(); const b = cave().built; const sh = b && b.shards.find(x => !flags['shard' + x.i]); return sh ? sh.pos : null; },
        prog: () => `${[0, 1, 2].filter(i => flags['shard' + i]).length} / 3`, check: () => [0, 1, 2].every(i => flags['shard' + i]), done: () => { flags.boltDone = 1; } },
      { id: 'rangeBolt', obj: 'Climb out at the range and defeat 3 practice shadows with the Lightning Bolt', sm: 'The roots by the range will take you up. Then show those shadows the storm.', at: RANGE.line.add(V3(-2, 0, 2)),
        hint: () => under() ? `${Input.glyph('interact')} at the root ladder (Range Hollow)` : `${Input.glyph('attack2')} Lightning Bolt`, marker: () => under() ? V3(CAVE_NODES.Gn.x, CAVE_NODES.Gn.y, CAVE_NODES.Gn.z + 2.5) : nearMob(),
        start: () => { flags.rangeOpen = 1; this.tmpB = { n: 0 }; this.offB = g.on('defeat', e => { if (e.rangeMob && e._lastBy === 'bolt') this.tmpB.n++; }); },
        prog: () => `${Math.min(3, this.tmpB ? this.tmpB.n : 0)} / 3`, check: () => this.tmpB && this.tmpB.n >= 3, done: () => { this.offB && this.offB(); flags.rangeBoltDone = 1; } },
    ];
  }
  startTraining(index) {
    this.list = this.lessons();
    // saves keep the lesson id too, so inserting a lesson never shifts an old save. Old saves without an id or version (pre lessonV): +1 from index 5
    // (lesson 6 'secret', 2026-12-05) on top of the older shifts (+3 from 8 for climb/crawl/swim, +1 more from 12 for puzzle). lessonV 3 saves always carry an id.
    const sv = this.g.s; let k = index || 0; if (sv.lessonId === 'look' || sv.lessonId === 'run') sv.lessonId = 'controls'; // 2026-12-09: both became the controls quest
    const byId = sv.lessonId ? this.list.findIndex(x => x.id === sv.lessonId) : -1;
    if (byId >= 0) k = byId; else if (!sv.lessonV) { if (k >= 12) k += 4; else if (k >= 8) k += 3; else if (k >= 5) k += 0; } sv.lessonV = 5;
    // saves made before the 2026-12-09 quests may sit past them: send them back to the first required one they skipped
    for (const [id, f] of NEW_REQUIRED) { const li = this.list.findIndex(x => x.id === id); if (li >= 0 && k > li && !sv.flags[f]) { k = li; break; } }
    k = Math.max(0, Math.min(this.list.length - 1, k)); this.go(k);
  }
  go(i) {
    const g = this.g; this.idx = i; g.s.lesson = i; const L = this.list[i]; if (L) g.s.lessonId = L.id; this.lesson = L; if (!L) return;
    if (L.start) L.start(); this.refreshObjective();
    const Q = questOfLesson(L.id); const intro = Q && Q.q.intro && Q.q.lessons[0] === L.id && !this._noIntro;
    const say = () => { if (L.sm && this.lesson === L) this.smSay(L.sm); };
    if (intro) this.questIntro(Q).then(say); else say();
    this.escort(); g.save();
  }
  // Shadow Man walks to every objective (or stays at his side when the step has no place); across the Underground he follows him down
  escort() { const L = this.lesson; if (!L || !this.sm.a.pivot.isEnabled()) return; const cv = this.g.world && this.g.world.cave; const under = !!(cv && cv.under(this.g.player.pos.y));
    if (L.at && !under) this.smStation(L.at); else this.smFollow(); }
  async questIntro(Q) {
    const g = this.g, sm = this.sm; if (g.cut) return; const p = g.player.pos;
    if (B.Vector3.Distance(sm.pos, p) > 12 || Math.abs(sm.pos.y - p.y) > 3) { const f = V3(Math.sin(g.player.yaw), 0, Math.cos(g.player.yaw)); sm.place(p.add(f.scale(3)), g.player.yaw + Math.PI); }
    sm.a.faceTowards(p, 100, 1); const cam = () => { const d = flat(p.subtract(sm.pos)); const L = d.length() || 1; const n = d.scale(1 / L); const sd = V3(n.z, 0, -n.x);
      const c = sm.pos.add(n.scale(2.6)).add(sd.scale(0.9)); return { pos: [c.x, sm.pos.y + 1.75, c.z], look: [sm.pos.x, sm.pos.y + 1.55, sm.pos.z] }; };
    await new Cutscene(g, [
      { cam, dur: 1.9, line: ['', `QUEST ${Q.i + 1} / ${TRAINING_QUESTS.length} · ${Q.q.title.toUpperCase()}`], act: () => Audio.sfx('bell') },
      { cam, line: [Q.q.speaker || 'SHADOW MAN', Q.q.intro], dur: Math.min(6, Math.max(3, Q.q.intro.length * 0.045)), dof: 2.6 },
    ]).run();
    this.escort();
  }
  refreshObjective() { const L = this.lesson; if (!L) return; const g = this.g; const Q = questOfLesson(L.id);
    if (!Q) { UI.objective(L.obj + (L.hint ? `<br><span style="font-size:14px;color:#e6dbff">${L.hint()}</span>` : ''), `LESSON ${this.idx + 1} / ${this.list.length}`); return; }
    const steps = Q.q.lessons.map(id => { const k = this.list.findIndex(l => l.id === id); const X = this.list[k]; const state = k < this.idx ? 'done' : k === this.idx ? 'cur' : 'todo';
      return { t: X ? X.obj.replace(/\s*\(.*?\)/g, '') : id, state, prog: state === 'cur' && X.prog ? X.prog() : '', sub: state === 'cur' && X.steps ? X.steps() : null }; });
    questTracker({ head: `TRAINING · QUEST ${Q.i + 1} / ${TRAINING_QUESTS.length}`, title: Q.q.title, steps, hint: L.hint ? L.hint() : '', dist: g.marker && g.marker.isEnabled() ? g.markerDist : null }); }
  update(dt) {
    const g = this.g; if (g.catPlay) return; if (this.lesson && (this._trT = (this._trT || 0) - dt) <= 0) { this._trT = 0.25; this.refreshObjective(); }
    if (this._lockLesson) return;
    if (this.lesson) {
      const L = this.lesson; if (L.tick) L.tick(dt);
      g.setMarker(L.marker ? L.marker() : null);
      if (L.check()) { this._lockLesson = true; if (L.done) L.done(); Audio.sfx('uiOk'); UI.toast('✔ ' + L.obj.replace(/\(.*?\)/g, '')); setTimeout(() => { this._lockLesson = false; if (this.lesson === L && !g.cut) this.go(this.idx + 1); else if (this.lesson === L) this._pendingNext = true; }, 900); }
    }
    if (this._pendingNext && !g.cut) { this._pendingNext = false; this.go(this.idx + 1); }
    // girl picks up bows -> mana for him
    if (this.girl.mode === 'follow') { for (const it of g.pickups.items) if (it.kind === 'bow' && B.Vector3.Distance(flat(it.base), flat(this.girl.pos)) < 1.3) { g.pickups.items.splice(g.pickups.items.indexOf(it), 1); it.mesh.dispose(); g.s.mana = Math.min(g.s.maxMana, g.s.mana + 15); FX.notes(g.player.pos.add(V3(0, 1.6, 0)), 6, '#ffd23f'); FX.floatText('🎀 +15 ♪', g.player.pos.add(V3(0, 2.2, 0)), 'gold'); Audio.sfx('mana'); UI.updateHud(); import('./extras1218.js').then(m => m.bowWish(g));   /* README 3.11: NG+ bows into mana unlock The Wish (README 182) */ break; }
      const bow = g.pickups.items.find(it => it.kind === 'bow' && B.Vector3.Distance(flat(it.base), flat(this.girl.pos)) < 5);
      if (bow && B.Vector3.Distance(flat(g.player.pos), flat(this.girl.pos)) < 7) { this.girl.moveTo(bow.base, dt, false, 0.2); } }
  }
  // ---------------- scenes ----------------
  async bowScene() {
    const g = this.g; g.removeInteract('girlBow'); const gp = this.girl.pos.clone(); const pp = g.player.pos.clone();
    const mid = gp.add(pp).scale(0.5); const side = V3(pp.z - gp.z, 0, gp.x - pp.x).normalize();
    this.girl.a.faceTowards(pp, 100, 1); g.player.a.faceTowards(gp, 100, 1);
    const HL = Store.rosie ? HER_BOW_LINES : null; const bs = [
      { cam: () => ({ pos: [mid.x + side.x * 2.6, 1.7, mid.z + side.z * 2.6], look: [mid.x, 1.4, mid.z] }), dur: 2.2, line: HL ? HL[0] : ['', 'He walks to her and ties the bow in her hair.'], act: () => { this.tieBow(); this.tears.emitRate = 0; Audio.sfx('pickup'); } },
      { cam: () => ({ pos: [gp.x + (pp.x - gp.x) * 0.7 + side.x * 0.5, 1.6, gp.z + (pp.z - gp.z) * 0.7 + side.z * 0.5], look: [pp.x, 1.55, pp.z] }), line: HL ? HL[1] : ['LIL SYNN', "I'm sorry. I didn't mean it. I brought you something."] },
      { cam: () => ({ pos: [pp.x + (gp.x - pp.x) * 0.65 + side.x * 0.4, 1.55, pp.z + (gp.z - pp.z) * 0.65 + side.z * 0.4], look: [gp.x, 1.5, gp.z] }), line: HL ? HL[2] : ['HER', "…Okay. I'll stay close. But you have to show me you mean it."], dof: 1.2 },
      { cam: () => ({ pos: [mid.x - side.x * 3, 2.2, mid.z - side.z * 3], look: [this.sm.pos.x, 1.8, this.sm.pos.z] }), line: HL ? HL[3] : ['SHADOW MAN', "Sorry is a start, not an ending. Now, train. She'll follow you."] },
    ]; await new Cutscene(g, bs).run();
    g.s.flags.bowGiven = 1; this.girl.mode = 'follow'; this.cat.mode = 'follow'; g.addXP(5);
  }
  async wandererTalk() {
    const g = this.g; if (g.s.flags.wanderer) { if (this.npcq && g.s.flags.rangeDone) { this.npcq.talk(); return; } UI.say('THE WANDERER', 'Help the travelers out there. Most of them just want to be heard for one minute.'); return; }
    g.removeInteract('wanderer'); const w = this.wanderer.root.position;
    await new Cutscene(g, [
      { cam: { pos: [w.x - 2.2, 1.8, w.z - 1.8], look: [w.x, 1.5, w.z] }, line: ['THE WANDERER', 'Morning. I heard shouting from the house, then crying. Then quiet. Quiet is the loudest sound.'], dof: 2.8 },
      { cam: { pos: [w.x - 1.6, 1.7, w.z - 2.4], look: [w.x, 1.5, w.z] }, line: ['THE WANDERER', 'I walk these roads talking to people. Most of them just want to be heard for one minute.'] },
      { cam: { pos: [w.x - 2.4, 1.6, w.z - 1.2], look: [w.x, 1.4, w.z] }, line: ['THE WANDERER', "You'll meet travelers like me out there. Help them. Kindness to strangers is practice for kindness at home. Here, for the road."], act: () => {} },
    ]).run();
    g.s.syn += 2; g.s.flags.wanderer = 1; Audio.sfx('coin'); UI.toast('+2 SYN from the Wanderer'); g.addXP(5); UI.updateHud();
    g.addInteract('wanderer', MP.wanderer, 'Talk to the Wanderer', () => this.wandererTalk(), { verb: 'Talk' });
  }
  drumTargets(on) {
    const g = this.g; const W = g.world; g.targets = g.targets.filter(t => !t.drum);
    if (on || true) for (const d of W.drums) g.targets.push({ drum: true, pos: d.pos, h: 0, r: 0.6, onHit: (dmg, o) => { d.hits++; Audio.sfx('drum'); FX.ring(d.pos.subtract(V3(0, 0.6, 0)), 1.5, '#ff4fd8', 0.35); d.body.scaling.y = 0.85; setTimeout(() => d.body.scaling.y = 1, 120); FX.notes(d.pos.add(V3(0, 0.5, 0)), 3); return 'ok'; } });
  }
  bellTargets() {
    const g = this.g; const W = g.world; g.targets = g.targets.filter(t => !t.bell);
    for (const b of W.bells) g.targets.push({ bell: true, pos: b.pos.subtract(V3(0, 0.8, 0)), h: 0.8, r: 0.5, onHit: (dmg, o) => {
      if (!o.ranged) { UI.toast('Too high to reach: ring it from range'); return 'block'; }
      if (b === W.bells[2] && o.ranged !== 'star') { UI.toast('This one wants the Star Wand'); Audio.sfx('warn'); return 'block'; }
      if (!b.rung) { b.rung = true; b.byWand = o.ranged === 'star'; Audio.sfx('bell'); FX.burst(b.pos, '#ffcf5a', 30); let t = 0; const obs = G.scene.onBeforeRenderObservable.add(() => { t += 0.016; b.bell.rotation.z = Math.sin(t * 14) * 0.5 * Math.max(0, 1 - t); if (t > 1) G.scene.onBeforeRenderObservable.remove(obs); }); }
      return 'ok'; } });
  }
  spawnField() {
    const g = this.g; this.tmp = { spawned: true };
    const spots = [[-6, 70], [5, 72], [-2, 78], [8, 79], [-9, 77], [2, 84]];
    spots.forEach(([x, z], i) => { const kind = i < 3 ? 'gloomling' : 'blob'; const e = new Enemy(kind, V3(x, g.world.groundAt(x, z), z), { aggro: kind === 'gloomling' ? 6 : 11, leash: 18, hpMul: kind === 'gloomling' ? 0.8 : 1 }); e.root.parent = null; g.enemies.push(e); });
  }
  celloSetup() {
    const g = this.g, s = g.s; if (s.flags.cello) return;
    if (!this.celloMesh) { const c = makePinkCello(); c.position.copyFrom(g.world.alcove); c.position.y += 0.3; c.rotation.z = 0.25; c.rotation.y = Math.PI / 2; this.celloMesh = c; g.world.updaters.push((dt, t) => { if (this.celloMesh) this.celloMesh.position.y = g.world.alcove.y + 0.3 + Math.sin(t * 1.5) * 0.05; }); }
    g.addInteract('cello', g.world.alcove, 'Take the Pink Cello', () => this.takeCello(), { verb: 'Take', r: 2.4 });
    // the cat hints after a while
    this._celloHintT = setTimeout(() => { if (s.flags.cello) return; s.flags.celloHint = 1; this.cat.mode = 'goto'; this.cat.target = MP.cello.add(V3(6, 0, 2)); this.cat.runGoto = true; this.cat.onArrive = () => { this.cat.pointAt = MP.waterfall; Audio.sfx('meow'); UI.say('THE CAT', '(He stares at the waterfall. Then at you. Then at the waterfall again.)'); }; }, 40000);
  }
  async takeCello() {
    const g = this.g, s = g.s; g.removeInteract('cello'); clearTimeout(this._celloHintT);
    const c = this.celloMesh.position;
    await new Cutscene(g, [
      { cam: { pos: [c.x + 2.2, c.y + 1.3, c.z + 1.6], look: [c.x, c.y + 0.9, c.z], pos2: [c.x + 1.6, c.y + 1.2, c.z + 1.1] }, dur: 3, line: ['', 'Behind the falling water, in the hush of the stone: the Pink Cello.'], dof: 2 },
      { cam: { pos: [c.x + 2.6, c.y + 1.5, c.z - 1.4], look: [c.x, c.y + 1, c.z] }, dur: 2.5, line: ['', 'His secondary weapon. Area damage at 30% of his attack.'], act: () => { Audio.sfx('cello'); FX.notes(c.add(V3(0, 1, 0)), 12); } },
    ]).run();
    this.celloMesh.dispose(); this.celloMesh = null; s.flags.cello = 1; if (!s.cards.includes('cello')) s.cards.push('cello'); const e = s.hotbar.indexOf(null); if (e >= 0 && !s.hotbar.includes('cello')) s.hotbar[e] = 'cello';
    this.cat.pointAt = null; this.cat.mode = 'follow'; g.addXP(10); UI.updateHud(); g.save();
  }
  // ---------------- THE PORTAL ----------------
  async portalScene() {
    if (this.g.s.flags.ngOpen && !Store.rosie) { const m = await import('./ngopen.js'); return m.ngPortal(this.g); }   // README 205: NG+ path, she and the Dragon go through the black portal
    const g = this.g, s = g.s, W = g.world, A = this.A; const c = MP.portal; const cy = c.y;
    const duck = makeDuck(); duck.position.set(c.x - 9, g.world.groundAt(c.x - 9, c.z - 6), c.z - 6); this.duck = duck;
    const girl = this.girl; girl.mode = 'idle';
    if (!W.tripRock) { const r = B.MeshBuilder.CreateIcoSphere('tripRock', { radius: 0.28, subdivisions: 2 }, G.scene); r.scaling.set(1.3, 0.6, 1); r.position.set(c.x + 0.25, W.groundAt(c.x + 0.25, c.z - 1.75) + 0.08, c.z - 1.75); r.material = pbr('rockMat'); r.isPickable = false; W.tripRock = r; } // the rock she trips on (decision 30)
    const dragon = A.DRAGON; dragon.setEnabled(false);
    await new Cutscene(g, [
      { cam: { pos: [c.x - 4, cy + 2, c.z - 14], look: [duck.position.x, duck.position.y + 0.3, duck.position.z], pos2: [c.x - 6, cy + 1.4, c.z - 11] }, dur: 3, line: ['', 'A magical, glowing duck waddles out by the old portal stones.'], act: () => { Audio.sfx('quack'); } },
      { cam: { pos: [girl.pos.x + 1.5, girl.pos.y + 1.7, girl.pos.z + 2], look: [girl.pos.x, girl.pos.y + 1.5, girl.pos.z] }, dur: 2.6, line: ['', 'She laughs, for the first time since the fight.'], dof: 2, act: () => { girl.a.faceTowards(duck.position, 100, 1); } },
      { cam: { pos: [c.x + 9, cy + 3, c.z - 8], look: [c.x, cy + 1, c.z] }, dur: 3.6, line: ['', 'She chases it. The duck hops through the stones.'],
        act: (sk) => { girl.goto(V3(c.x, cy, c.z - 1.5), true); this._duckRun = true; }, tick: (dt) => { if (this._duckRun) { const d = V3(c.x, cy, c.z).subtract(duck.position); d.y = 0; if (d.length() > 0.2) { duck.position.addInPlace(d.normalize().scale(dt * 4.5)); duck.rotation.y = Math.atan2(d.x, d.z); } duck.position.y = g.world.groundAt(duck.position.x, duck.position.z) + Math.abs(Math.sin(G.time * 12)) * 0.15; } } },
      // decisions 25 + 30 (owner 2026-12-05 1:36 PM / 4:53 PM PT): the duck takes the bow; Shadow Man activates the portal, she trips on a rock, the black portal pulls her in
      { cam: { pos: [c.x + 1.2, cy + 1.1, c.z - 5.2], look: [c.x + 0.6, cy + 0.6, c.z - 2.4] }, dur: 2.6, line: ['', 'The duck snatches the yellow bow from her hair and runs.'],
        act: (sk) => { this._duckRun = false; girl.place(V3(c.x, cy, c.z - 2.0)); duck.position.set(c.x + 0.5, g.world.groundAt(c.x + 0.5, c.z - 2.3), c.z - 2.3); FX.burst(V3(c.x + 0.4, cy + 1.6, c.z - 2.1), '#fff2a8', 24);
          const b = this.yBow; b.setParent(null); b.parent = duck; b.scaling.set(2, 1, 1); b.position.set(0, 0.5, 0.36); b.rotation.set(0, 0, 0); this._duckFlee = true; s.flags.bowDuck = 1; if (sk) { this._duckFlee = false; this.yBow.setParent(null); this.yBow.setEnabled(false); duck.dispose(); this.duck = null; } },
        tick: (dt) => { if (!this._duckFlee) return; const to = V3(c.x + 14, cy, c.z - 6); const d = to.subtract(duck.position); d.y = 0; if (d.length() > 0.3) { duck.position.addInPlace(d.normalize().scale(dt * 5.5)); duck.rotation.y = Math.atan2(d.x, d.z); } duck.position.y = g.world.groundAt(duck.position.x, duck.position.z) + Math.abs(Math.sin(G.time * 14)) * 0.18; },
        end: () => { if (duck.isDisposed()) return; this._duckFlee = false; this.yBow.setParent(null); this.yBow.setEnabled(false); duck.dispose(); this.duck = null; } },
      { cam: { pos: [c.x + 1.6, cy + 1.7, c.z - 4.6], look: [c.x + 4.4, cy + 1.5, c.z - 2.2] }, dur: 2.8, line: ['', 'Shadow Man steps out of the shadows and raises a hand. The portal wakes, black.'], dof: 3,
        act: (sk) => { this.sm.a.setEnabled(true); this.sm.place(V3(c.x + 4.4, cy, c.z - 2.2)); this.sm.a.setYaw(-Math.PI / 2); this.smoke && this.smoke.start(); if (sk) { W.setPortal('black'); grade({ exposure: 0.9, sat: 0 }); } },
        tick: (dt, t) => { if (t > 1.2 && !this._smOpen) { this._smOpen = true; W.setPortal('black'); Audio.sfx('portal'); g.cam.shake(0.2); grade({ exposure: 0.9, sat: 0 }); } }, end: () => { this._smOpen = false; } },
      { cam: { pos: [c.x + 2.2, cy + 1.3, c.z - 5.0], look: [c.x, cy + 0.6, c.z - 1.8] }, dur: 2.0, line: ['', 'She runs after the duck, trips on a rock, and falls toward the stones.'],
        act: () => { girl.a.setYaw(0); }, tick: (dt, t) => { const k = Math.min(1, t / 1.1); girl.a.pivot.position = B.Vector3.Lerp(V3(c.x, cy, c.z - 2.0), V3(c.x, cy, c.z - 1.3), k); girl.a.pivot.rotation.x = Math.min(1.1, k * 1.3); },
        end: () => { girl.a.pivot.rotation.x = 1.1; } },
      { cam: { pos: [c.x + 0.6, cy + 1.2, c.z - 4.0], look: [c.x, cy + 0.6, c.z - 1.3] }, line: ['HER', 'Synn!'], dof: 2.5 },
      { cam: { pos: [c.x - 6, cy + 2.5, c.z - 8], look: [c.x, cy + 1, c.z] }, dur: 2.2, line: ['', 'It pulls her in.'],
        act: (sk) => { if (sk) { girl.a.setEnabled(false); girl.a.pivot.scaling.setAll(1); girl.a.pivot.rotation.x = 0; } },
        tick: (dt, t) => { const k = Math.min(1, t / 2); girl.a.pivot.position = B.Vector3.Lerp(V3(c.x, cy, c.z - 1.3), V3(c.x, cy + 2.4, c.z), k); girl.a.pivot.scaling.setAll(1 - k * 0.95); }, end: () => { girl.a.setEnabled(false); girl.a.pivot.scaling.setAll(1); girl.a.pivot.rotation.x = 0; } },
      { cam: { pos: [c.x + 1.6, cy + 1.7, c.z - 4.6], look: [c.x + 4.4, cy + 1.6, c.z - 2.2] }, line: ['SHADOW MAN', 'If you want her back… follow the music.'], dof: 3, act: () => { this.sm.a.setYaw(-Math.PI / 2); } },
      { cam: { pos: [c.x - 5, cy + 2.4, c.z - 9], look: [c.x, cy + 1.4, c.z] }, dur: 2.8, line: ['', 'He walks into the black portal after her.'], act: (sk) => { if (sk) { this.sm.a.setEnabled(false); this.smoke.stop(); return; } this.sm.goto(V3(c.x, cy, c.z), false); },
        tick: (dt, t) => { if (t > 1.6) this.sm.a.pivot.scaling.setAll(Math.max(0.05, 1 - (t - 1.6))); }, end: () => { this.sm.a.setEnabled(false); this.smoke.stop(); this.sm.a.pivot.scaling.setAll(1); } },
      { cam: { pos: [c.x - 14, cy + 3, c.z - 20], look: [c.x, cy + 12, c.z] }, dur: 3.4, line: ['', 'And the Purple Dragon dives through behind them.'],
        act: () => { dragon.setEnabled(true); dragon.pivot.scaling.setAll(1); dragon.setPos(c.x + 40, cy + 40, c.z + 30); Audio.sfx('boom'); },
        tick: (dt, t) => { const k = Math.min(1, t / 3.2); const from = V3(c.x + 40, cy + 40, c.z + 30), to = V3(c.x, cy + 1, c.z); const p = B.Vector3.Lerp(from, to, k * k); dragon.pivot.position.copyFrom(p); const d = to.subtract(from); dragon.pivot.rotation.y = Math.atan2(d.x, d.z); dragon.pivot.rotation.x = 0.5; dragon.pivot.scaling.setAll(k > 0.85 ? Math.max(0.05, (1 - k) / 0.15) : 1); },
        end: () => { dragon.setEnabled(false); g.cam.shake(0.3); } },
      { cam: { pos: [c.x - 5, cy + 2.5, c.z - 9], look: [c.x, cy + 1, c.z] }, dur: 2.2, line: ['', 'The portal seals, black and silent.'], act: () => { W.setPortal('black'); W.portal.power = 0.05; } },
      { cam: { pos: [c.x - 1.2, cy + 1.5, c.z - 6.6], look: [c.x + 0.6, cy + 0.6, c.z - 3.6] }, dur: 3.2, line: ['', 'He reaches the stones too late, and starts crying all over again.'], dof: 2,
        act: () => { g.player.teleport(V3(c.x + 0.2, cy, c.z - 4.2), 0); this.tearsP = this.tearsP || this.makeTears(A.LIL_SYNN); this.tearsP.emitRate = 14; this.cat.place(V3(c.x - 1.2, cy, c.z - 4.6), 0); this.cat.mode = 'idle'; } },
      // (removed 2026-12-05 8:55 PM PT: 'He picks the yellow bow up off the grass and keeps it.' The duck took the bow (decision 25); decision 4: he recovers it from the duck in the final realm. UNRESOLVED: owner to confirm.)
      { cam: { pos: [c.x - 3, cy + 2.4, c.z - 9], look: [c.x, cy + 1.2, c.z], pos2: [c.x - 2, cy + 2, c.z - 7] }, line: ['SHADOW MAN (from the dark)', 'Nine worlds. Three hundred and sixty-nine steps. Every piece of what was broken is out there. Gather them all, or you won\'t be whole enough to face what waits at the end.'] },
      { cam: { pos: [c.x + 1.4, cy + 1.7, c.z - 2.4], look: [g.player.pos.x, cy + 1.55, g.player.pos.z] }, line: ['LIL SYNN', "I'll find you. And this time I'll be someone who deserves you."], act: () => { if (this.tearsP) this.tearsP.emitRate = 0; grade({ exposure: 1.05, sat: 10 }); } },
    ]).run();
    s.flags.portalBlack = 1; this.lesson = null; this.cat.mode = 'follow'; g.save();
    UI.objective('The portal is black. Play the Pink Cello at the stones.', 'THE PORTAL'); g.setMarker(MP.portal);
    g.addInteract('playCello', MP.portal, 'Play the Pink Cello', () => this.playCello(), { verb: 'Play', r: 7 });
  }
  async playCello() {
    const g = this.g, s = g.s, W = g.world; g.removeInteract('playCello'); const c = MP.portal; const cy = c.y;
    const cel = makePinkCello(); const pp = g.player.pos; cel.position.set(pp.x + 0.35, pp.y, pp.z + 0.2); cel.rotation.y = g.player.yaw;
    await new Cutscene(g, [
      { cam: { pos: [pp.x + 2.2, cy + 1.6, pp.z + 1.8], look: [pp.x, cy + 1.1, pp.z] }, dur: 3, line: ['', 'He plays the Pink Cello at the stones.'], act: () => { Audio.sfx('cello'); }, tick: (dt) => { if (Math.random() < dt * 6) FX.notes(cel.position.add(V3(0, 1.2, 0)), 2); } },
      { cam: { pos: [c.x - 8, cy + 3, c.z - 10], look: [c.x, cy + 1, c.z] }, dur: 3, line: ['', 'The portal turns purple.'], act: () => { W.setPortal('purple'); W.portalParticles.emitRate = 120; Audio.sfx('portal'); g.cam.shake(0.15); FX.ring(V3(c.x, cy, c.z), 9, '#c04dff', 1.2); } },
    ]).run();
    cel.dispose(); s.flags.portalPurple = 1; s.trainingDone = true; Audio.clearFixed(); g.addXP(15); g.save();
    UI.objective('Step through the purple portal with the Cat.', 'THE PORTAL');
    g.addInteract('enterPortal', MP.portal, 'Step through the portal', () => { if (this.levelReady()) this.g.enterRealm1(); }, { verb: 'Enter', r: 4.5 });
  }
  questLines() {
    const out = []; if (!this.list) return out; const g = this.g;
    TRAINING_QUESTS.forEach((Q, qi) => { const ks = Q.lessons.map(id => this.list.findIndex(l => l.id === id)); const done = ks.every(k => k >= 0 && k < this.idx); const cur = ks.includes(this.idx); if (done) out.push({ t: `Quest ${qi + 1}: ${Q.title}`, done: true }); else if (cur) out.push({ t: `Quest ${qi + 1}: ${Q.title}`, d: 'Current: ' + this.lesson.obj }); else out.push({ t: `Quest ${qi + 1}: ${Q.title}`, d: 'Required' }); });
    if (g.s.flags.portalBlack && !g.s.flags.portalPurple) out.push({ t: 'Play the Pink Cello at the black portal', d: 'Current' });
    if (g.s.trainingDone) out.push({ t: 'Level 1 · Whispering Woods: follow the broken hearts', d: g.s.realm1.cleared ? 'Done' : 'Current' });
    return out.slice(-16);
  }
}
