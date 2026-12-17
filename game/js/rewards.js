// REWARD SYSTEMS (2026-12-12, owner 5:40-5:43 AM PT; README owner log, docs/STATUS_AND_MASTERY.md names table). Listens to
// g.emit('unlock', { kind: 'gear' | 'costume' | 'mount' | 'skill', id }) (js/unlocks.js) and owns what each reward does:
//  - Soul Siphon: psychic drain card. HP from any target, MP only from targets that have it (MOB_MP); he heals by part of the HP and
//    regains part of the MP as pink mana (SIPHON table). Visual: one wavy violet line target -> him that fades in 0.35 s + 6 notes.
//  - Gear: 5 stat slots (head, body, hands, feet, accessory) feeding damage / defense / move speed + a cosmetic costume layer over it.
//    Equip UI from a top-row button (only shown once something is unlocked); saved in s.rewards = { eq: { slot: id }, costume: id }.
//  - Mount (one): summon / dismiss button, faster travel, no attacking while riding, knocked off by any hit, off in cutscenes /
//    menus / indoors (g.indoors or world.indoorAt(pos), the hook the mansion sets). Low-poly hover speaker board built in code.
// Every name and number: js/rewards-data.js (PROPOSED).
import { wearLook } from './wardrobe.js';   // Wardrobe outfit looks (README 160)
import { SIPHON, SLOTS, GEAR, GEAR_CAPS, COSTUMES, MOUNTS } from './rewards-data.js';
import { markUnlocked, unlocked } from './unlocks.js';
import { mobMagicFx } from './mobmagic.js';
import { buildWolf, buildDragon, buildCar, WolfAtk, WOLF_ATK, FLY } from './mounts.js';   // DEV mounts (DEVMOUNT / DEVFLY, owner 2026-12-13)
import { G, glowMat, pbr } from './gfx.js';
import { buildStoreMount } from './mountmodels.js';   // store mounts (README 161)
import { DEX, SPECIES, ELEMENTS } from './mountdex.js';
import { equippedStoreIds, itemStats } from './gear.js';
// README 161: a store mount (mountdex DEX id) rides as MOUNTS['s_' + id], registered on first use; equipping one in the store makes it the mount the button summons
export function storeMountKey(id) { const d = DEX[id]; if (!d) return null; const k = 's_' + id; if (!MOUNTS[k]) { const S = SPECIES[d.species]; const st = itemStats(id); const E = ELEMENTS[d.element] || {};
  MOUNTS[k] = { name: d.name, ic: S.ic, speed: +st.speed_mult || d.speed, color: E.body, glow: E.glow, model: 'store', store: id, species: d.species, element: d.element, sturdy: true, attacks: !!S.attack, atk: S.attack, glide: !!S.glide,
    desc: `${S.name} · x${+st.speed_mult || d.speed} speed${S.attack === 'breath' ? ' · element breath + glide' : S.attack ? ' · bite / pounce / roar' : ''}` }; } return k; }
const equippedStoreMount = () => { try { return equippedStoreIds().find(id => DEX[id]) || null; } catch (e) { return null; } };
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

let UIref = null, FXref = null, AudioRef = null, giveCardRef = null, isAttackCardRef = null;
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// pure math (tested in tools/tests/rewards.mjs)
export function siphonCalc(target, dealt) {
  const hp = Math.max(0, dealt); const mp = target && target.mp != null ? Math.min(Math.max(0, target.mp), SIPHON.mpDrain) : 0;
  return { hp, mp, hearts: Math.min(SIPHON.maxHeal, hp * SIPHON.hpHeal / SIPHON.heartHp), mana: mp * SIPHON.mpGain };
}
export function gearTotals(s) {
  const t = { dmg: 0, def: 0, spd: 0 }; const eq = s && s.rewards && s.rewards.eq; if (!eq) return t;
  for (const sl in eq) { const it = GEAR[eq[sl]]; if (!it || it.slot !== sl || !unlocked(s, 'gear', eq[sl])) continue; for (const k in t) t[k] += it[k] || 0; }
  for (const k in t) t[k] = Math.min(GEAR_CAPS[k], t[k]); return t;
}

export const Rewards = {
  g: null, mountMesh: null, mountId: null, mdl: null, flying: false, halo: null, fx: [], _hearts: null, _t: 0,
  init(g, { UI, FX, Audio, giveCard, isAttackCard }) {
    this.g = g; UIref = UI; FXref = FX; AudioRef = Audio; giveCardRef = giveCard; isAttackCardRef = isAttackCard;
    g.on('unlock', ev => this.onUnlock(ev));
  },
  st(s = this.g && this.g.s) { if (!s) return null; const r = s.rewards || (s.rewards = { eq: {}, costume: null }); r.eq = r.eq || {}; return r; },
  onUnlock(ev) {
    const g = this.g, s = g && g.s; if (!s || !ev) return; const { kind, id } = ev;
    const known = kind === 'gear' ? GEAR[id] : kind === 'costume' ? COSTUMES[id] : kind === 'mount' ? MOUNTS[id] : kind === 'skill' ? (id === SIPHON.id ? SIPHON : null) : null;
    if (!known) return; const first = markUnlocked(s, kind, id);
    if (kind === 'skill') { giveCardRef && giveCardRef(s, id); }
    if (kind === 'gear') { const r = this.st(); if (!r.eq[known.slot]) r.eq[known.slot] = id; }   // auto-wear into an empty slot
    if (first && UIref) { const msg = { gear: `🎁 New gear: ${known.ic} ${known.name} (${known.desc}) · 🎒 to change`, costume: `🎁 New costume: ${known.ic} ${known.name} · 🎒 to wear it`,
      mount: `🎁 New mount: ${known.ic} ${known.name} · tap 🔊 to ride`, skill: `🎁 New attack: ${known.ic} ${known.name} · drains HP, and MP from casters` }[kind];
      UIref.toast(msg, 3600); AudioRef && AudioRef.sfx('levelup'); }
    this.syncButtons(); this.syncLook(); UIref && UIref.updateHud && UIref.updateHud();
  },
  // ---------- stats (game.js multiplies these in) ----------
  dmgMul(g = this.g) { return 1 + gearTotals(g && g.s).dmg / 100; },
  takenMul(g = this.g) { return 1 - gearTotals(g && g.s).def / 100; },
  speedMul(g = this.g) { return (1 + gearTotals(g && g.s).spd / 100) * (this.mounted() ? MOUNTS[this.mountId].speed : 1); },
  // ---------- Soul Siphon ----------
  siphon(g = this.g) {
    const p = g.player, s = g.s; const t = g.autoFace(SIPHON.range);
    if (!t) { UIref && UIref.toast('No target in range'); return false; }
    const h0 = t.hp != null ? t.hp : 0; const mpBefore = t.mp;
    g.damage(t, SIPHON.power * g.dmgMul(), { kb: 0, magic: true, card: true });
    const dealt = Math.max(0, Math.min(h0, h0 - Math.max(0, t.hp != null ? t.hp : h0)));
    const r = siphonCalc({ mp: mpBefore }, dealt);
    if (r.mp && t.mp != null) t.mp = Math.max(0, t.mp - r.mp);
    if (r.hearts > 0) s.hearts = Math.min(s.maxHearts, s.hearts + r.hearts);
    if (r.mana > 0) s.mana = Math.min(s.maxMana, s.mana + r.mana);
    this.siphonFx(t.pos, p.pos, r.mp > 0); p.a && p.a.attack && p.a.attack(1.6); AudioRef && AudioRef.sfx('mana');
    if (FXref) FXref.floatText(`+${r.hearts.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}♥${r.mana ? ` +${Math.round(r.mana)}♪` : ''}`, p.pos.add(V3(0, 2.2, 0)), 'cyan');
    this.last = { target: t.kind || 'target', dealt, ...r }; g.emit('siphon', this.last); return true;
  },
  siphonFx(from, to, mp) {
    if (!G.scene) return; const pts = []; const a = from.add(V3(0, 0.6, 0)), b = to.add(V3(0, 1.2, 0)); const d = b.subtract(a);
    const side = V3(-d.z, 0, d.x); if (side.length() > 0.01) side.normalize();
    for (let i = 0; i <= 8; i++) { const k = i / 8; pts.push(a.add(d.scale(k)).add(side.scale(Math.sin(k * Math.PI * 3) * 0.25 * (1 - k)))); }
    const l = B.MeshBuilder.CreateLines('siphon', { points: pts }, G.scene); l.color = B.Color3.FromHexString(mp ? '#6ab8ff' : '#b06cff'); l.isPickable = false;
    this.fx.push({ l, t: 0.35 }); FXref && FXref.notes(to.add(V3(0, 1.3, 0)), 6, mp ? '#6ab8ff' : '#b06cff');
  },
  // ---------- mount ----------
  mounted() { return !!(this.mountMesh && this.mountId && this.mountMesh.isEnabled()); },
  indoors(g = this.g) { const w = g.world; return !!(g.indoors || (w && w.indoorAt && g.player && w.indoorAt(g.player.pos)) || (w && w.cave && w.cave.under && g.player && w.cave.under(g.player.pos.y))); },
  ownedMount(s = this.g && this.g.s) { const l = (s && s.unlocks && s.unlocks.mount) || []; const sel = s && s.rewards && s.rewards.mount; const sm = equippedStoreMount(); const sk = sm && storeMountKey(sm);
    if (sel && sk && sel === sk) return sk; if (sel && MOUNTS[sel] && l.includes(sel)) return sel; if (sk) return sk; return l.find(id => MOUNTS[id]) || null; },   /* README 161: an equipped store mount counts as owned */
  glideMount() { return this.mounted() && !!MOUNTS[this.mountId].glide; },
  // pick which owned mount the 🔊 button summons (DEVMOUNT / DEVFLY select theirs); swaps at once if he is riding another
  selectMount(id) { const s = this.g && this.g.s; if (!s || !MOUNTS[id] || (!unlocked(s, 'mount', id) && !(MOUNTS[id].store && equippedStoreMount() === MOUNTS[id].store))) return false; this.st().mount = id; if (this.mounted() && this.mountId !== id) { this.dismount(''); this.summon(); } this.syncButtons(); return true; },
  flyMount() { return this.mounted() && !!MOUNTS[this.mountId].fly; },
  toggleMount() { this.mounted() ? this.dismount('') : this.summon(); },
  summon(g = this.g, force = null) {   /* force: ride this mount without owning it (the Neon Ride parked on a Shadow City level) */
    const id = force && MOUNTS[force] ? force : this.ownedMount(); if (!id) { UIref && UIref.toast('No mount yet: it is hidden in the mansion'); return false; }
    if (g.cut || g.state !== 'play') return false;
    if (this.indoors(g)) { UIref && UIref.toast('No riding indoors'); return false; }
    if (g.bossFight) { UIref && UIref.toast('No riding in a boss fight'); return false; }
    if (!this.mountMesh || this.mountMesh.isDisposed() || this.mountId !== id) this.buildMount(id);
    this.mountMesh.setEnabled(true); this.mountId = id; g._riding = true; this._hearts = g.s.hearts; g.rideY = this.mdl ? this.mdl.rideY : 0; this.flying = false; if (g.cam && MOUNTS[id].model && g.cam.zoom != null) { this._zoom0 = g.cam.zoom; g.cam.zoom = Math.max(g.cam.zoom, MOUNTS[id].model === 'dragon' || MOUNTS[id].species === 'dragon' ? 10 : 8); }   /* pull the camera back over the big mounts */
    FXref && FXref.ring(g.player.pos, 1.6, MOUNTS[id].glow, 0.4); AudioRef && AudioRef.sfx('portal'); UIref && UIref.toast(`${MOUNTS[id].ic} ${MOUNTS[id].name}: +${Math.round((MOUNTS[id].speed - 1) * 100)}% speed`);
    this.syncButtons(); g.emit('mount', true); return true;
  },
  dismount(why, g = this.g) {
    if (!this.mounted()) return false; this.mountMesh.setEnabled(false); if (why && UIref) UIref.toast(why); if (g) { g.rideY = 0; g._riding = false; } if (g && g.cam && this._zoom0 != null) { g.cam.zoom = this._zoom0; this._zoom0 = null; }
    if (g && g.player && (this.flying || g.player.dragonAir)) this.safeLand(g); this.flying = false; this.syncFlyBtn();
    g && g.player && FXref && FXref.ring(g.player.pos, 1.2, '#ffffff', 0.3); this.syncButtons(); g && g.emit('mount', false); return true;
  },
  // forced off in the air (indoors / cutscene / boss): put him down on the ground below, or at the surface over deep water (never under the terrain)
  safeLand(g = this.g) { const p = g.player, w = g.world; if (!p || !w) return; const gy = w.groundAt(p.pos.x, p.pos.z, p.pos.y);
    const sz = w.swimAt && !(w.cave && w.cave.under(p.pos.y)) ? w.swimAt(p.pos.x, p.pos.z) : null;
    p.pos.y = sz && sz.surface > gy + 0.9 ? sz.surface - 0.9 : gy; p.vy = 0; p.dragonAir = false; p.onGround = !(sz && sz.surface > gy + 0.9); },
  onHurt(g = this.g) { if (this.mounted() && !MOUNTS[this.mountId].sturdy) this.dismount('💥 Knocked off the ' + MOUNTS[this.mountId].name + '!'); },
  // returns true (and says why) if an attack is refused because he is riding
  blockAttack(g, card) { if (!this.mounted()) return false; if (card && isAttackCardRef && !isAttackCardRef(card)) return false;
    if (MOUNTS[this.mountId].attacks) { this.mountAttack(g, card ? this.cardAtk(g, card) : 'bite'); return true; }   // the Pink Wolf attacks instead of him
    if (!this._bt || performance.now() - this._bt > 900) { this._bt = performance.now(); UIref && UIref.toast('🔊 Riding: no attacks · tap 🔊 to get off'); } return true; },
  // riding the wolf: the first attack card on the hotbar = Pounce Rush, any other attack card = Moon Howl (basic attack = Fang Snap)
  cardAtk(g, card) { const hb = (g.s.hotbar || []).filter(c => c && isAttackCardRef && isAttackCardRef(c)); return hb[0] === card ? 'pounce' : 'howl'; },
  // README 161: store dragons breathe (basic attack and first card), roar on other cards; store beasts bite / pounce / roar like the Pink Wolf
  mountAttack(g, kind) { const M = MOUNTS[this.mountId] || {}; if (M.atk === 'breath' && kind !== 'howl') kind = 'breath';
    const E = M.element ? Object.assign({ name: M.element }, ELEMENTS[M.element]) : null;
    const r = WolfAtk.use(g, kind, { FX: FXref, Audio: AudioRef, UI: UIref, element: E }); if (r === 0 && WolfAtk.cd[kind] > 0 && kind !== 'bite' && UIref) UIref.toast(`${WOLF_ATK[kind].ic} ${WOLF_ATK[kind].name}: ${WolfAtk.cd[kind].toFixed(1)} s`, 700);
    if (r && FXref && kind !== 'bite' && kind !== 'breath') FXref.floatText(kind === 'howl' && M.store ? (M.species === 'dragon' ? 'Dragon Roar' : 'Roar') : WOLF_ATK[kind].name, g.player.pos.add(V3(0, 2.6, 0)), 'gold'); return r; },
  buildMount(id) {
    const m = MOUNTS[id], s = G.scene, pivot = this.g.player.a.pivot; if (this.mountMesh) this.mountMesh.dispose(); this.mdl = null; this.cones = null;
    if (m.model === 'store') { this.mdl = buildStoreMount(pivot, m.store); if (this.mdl) { this.mountMesh = this.mdl.root; return; } }
    if (m.model === 'wolf' || m.model === 'dragon' || m.model === 'car') { this.mdl = (m.model === 'wolf' ? buildWolf : m.model === 'car' ? buildCar : buildDragon)(pivot); this.mountMesh = this.mdl.root; return; }
    const root = new B.TransformNode('mount_' + id, s); root.parent = pivot; root.position.set(0, 0.06, 0);
    const deck = B.MeshBuilder.CreateBox('mDeck', { width: 0.75, height: 0.1, depth: 1.7 }, s); deck.material = pbr('mountDeck', { color: m.color, rough: 0.4, metal: 0.5 }); deck.parent = root;
    const cones = []; for (const z of [-0.45, 0.45]) { const c = B.MeshBuilder.CreateCylinder('mCone', { height: 0.06, diameterTop: 0.5, diameterBottom: 0.28, tessellation: 12 }, s); c.position.set(0, -0.08, z); c.parent = root; c.material = glowMat('mountGlow', m.glow, 1.4); cones.push(c); }
    const rim = B.MeshBuilder.CreateBox('mRim', { width: 0.8, height: 0.03, depth: 1.75 }, s); rim.position.y = 0.065; rim.material = glowMat('mountRim', '#29e0ff', 1.1); rim.parent = root;
    for (const c of root.getChildMeshes()) c.isPickable = false; root.setEnabled(false); this.mountMesh = root; this.cones = cones;
  },
  // ---------- costume layer (cosmetic, over the stat gear) ----------
  syncLook() {
    const g = this.g, r = this.st(); if (!g || !g.player || !g.player.a || !G.scene) return; const want = r && r.costume && COSTUMES[r.costume] && unlocked(g.s, 'costume', r.costume) ? r.costume : null;
    // Wardrobe looks (js/wardrobe.js): one worn at a time; swapping disposes the old one and restores his material exactly
    const lookId = want && COSTUMES[want].look ? want : null; if (this.look && (this.look.id !== lookId || this.look.root.isDisposed() || this.look.root.parent !== g.player.a.body)) { try { this.look.dispose(); } catch (e) {} this.look = null; }
    if (lookId && !this.look) this.look = wearLook(g.player.a, lookId);
    if (!want || lookId) { if (this.halo) this.halo.setEnabled(false); return; }
    if (!this.halo || this.halo.isDisposed()) { const h = B.MeshBuilder.CreateTorus('halo', { diameter: 0.42, thickness: 0.035, tessellation: 20 }, G.scene); h.material = glowMat('haloM', COSTUMES[want].color, 1.6); h.parent = g.player.a.pivot; h.position.y = 2.05; h.isPickable = false; this.halo = h; }
    this.halo.setEnabled(true);
  },
  // ---------- per frame (game.js update) ----------
  tick(g, dt) {
    if (this._s !== g.s) { this._s = g.s; this.onLoad(); }   // new run / loaded save
    mobMagicFx(dt); for (let i = this.fx.length - 1; i >= 0; i--) { const f = this.fx[i]; f.t -= dt; f.l.alpha = Math.max(0, f.t / 0.35); if (f.t <= 0) { f.l.dispose(); this.fx.splice(i, 1); } }
    if (this.mounted()) {
      if (g.cut) this.dismount(''); else if (this.indoors(g)) this.dismount('Off the board: no riding indoors'); else if (g.bossFight) this.dismount('');
      else if (g.s && this._hearts != null && g.s.hearts < this._hearts - 1e-6 && !MOUNTS[this.mountId].sturdy) this.dismount('💥 Knocked off the ' + MOUNTS[this.mountId].name + '!');
      if (this.mounted() && this.mdl) { const p = g.player; this.flying = !!p.dragonAir; const sp = Math.min(1, Math.hypot(p.vel.x, p.vel.z) / 15.2);
        this.mdl.anim(dt, sp, G.time || 0, { flying: this.flying || !!p.mGliding, climb: this.flying && p.vy > 1, dive: this.flying && p.vy < -1, bite: WolfAtk.fx.bite, howl: WolfAtk.fx.howl, pounce: WolfAtk.fx.pounce, breath: WolfAtk.fx.breath }); }
      else if (this.mounted()) { const t = (G.time || 0); this.mountMesh.position.y = 0.06 + Math.sin(t * 6) * 0.025; if (this.cones) for (const c of this.cones) c.scaling.x = c.scaling.z = 1 + Math.sin(t * 18) * 0.06; }
    }
    WolfAtk.tick(dt); this.syncFlyBtn();
    if ((this._smT = (this._smT || 0) - dt) <= 0) { this._smT = 0.5; const sm = equippedStoreMount(); if (sm !== this._sm) { this._sm = sm; const r = this.st(); if (sm) { const k = storeMountKey(sm); if (r && r.mount !== k) { r.mount = k; if (this.mounted()) { this.dismount(''); this.summon(); } } }
        else if (r && r.mount && MOUNTS[r.mount] && MOUNTS[r.mount].store) { r.mount = null; if (this.mounted() && MOUNTS[this.mountId].store) this.dismount(''); } this.syncButtons(); } }   // README 161: follow the store's equipped mount
    if (g._devRide && g.state === 'play' && !g.cut && !g.paused && !(UIref && UIref.modalOpen && UIref.modalOpen())) { const id = g._devRide; g._devRide = null; if (!this.mounted() || this.mountId !== id) { if (this.mounted()) this.dismount(''); this.summon(); } }   // DEVMOUNT / DEVFLY ride at once
    if (g.s) this._hearts = g.s.hearts;
    if (this.halo && this.halo.isEnabled()) this.halo.rotation.y += dt * 1.5; if (this.look) this.look.tick(dt, G.time || 0);
    if ((this._t -= dt) <= 0) { this._t = 0.1; this.targetBar(g); }
  },
  // locked target: thin HP bar, and a thinner MP bar under it when the target has MP
  targetBar(g) {
    if (typeof document === 'undefined') return; let el = document.getElementById('rwTgt');
    if (!el) { const h = document.getElementById('hud'); if (!h) return; el = document.createElement('div'); el.id = 'rwTgt'; el.className = 'rwtgt hidden'; el.innerHTML = '<i class="hp"><b></b></i><i class="mp"><b></b></i>'; h.appendChild(el); }
    const t = g.player && g.player.lockTarget; if (!t || t.alive === false || !t.maxHp || !g._screenOf) { this._why = 'noTarget'; el.classList.add('hidden'); return; }
    const sp = g._screenOf(t.pos.add(V3(0, (t.d && t.d.size ? t.d.size : 1) + 0.45, 0))); if (!sp) { this._why = 'offscreen'; el.classList.add('hidden'); return; } this._why = 'shown';
    el.classList.remove('hidden'); el.style.transform = `translate3d(${sp.x.toFixed(0)}px,${sp.y.toFixed(0)}px,0)`;
    el.children[0].firstChild.style.width = Math.max(0, Math.min(100, t.hp / t.maxHp * 100)).toFixed(0) + '%';
    const hasMp = t.maxMp > 0; el.children[1].style.display = hasMp ? '' : 'none'; if (hasMp) el.children[1].firstChild.style.width = Math.max(0, Math.min(100, t.mp / t.maxMp * 100)).toFixed(0) + '%';
  },
  // ---------- top-row buttons (shown only once unlocked) + the equip panel ----------
  syncButtons() {
    if (typeof document === 'undefined') return; const row = document.getElementById('iconRow'); const s = this.g && this.g.s; if (!row || !s) return;
    const mk = (id, ic, title, fn) => { let b = document.getElementById(id); if (!b) { b = document.createElement('button'); b.id = id; b.className = 'tbtn rwbtn off'; b.title = title; b.setAttribute('aria-label', title); b.innerHTML = `<span class="ic rwic">${ic}</span>`;
      b.addEventListener('click', e => { e.stopPropagation(); AudioRef && AudioRef.sfx('ui'); fn(); }); const pz = document.getElementById('btnPause'); row.insertBefore(b, pz || null); } return b; };
    const u = s.unlocks || {}; const anyGear = (u.gear || []).length + (u.costume || []).length > 0;
    mk('btnRwGear', '🎒', 'Gear & costume', () => this.openPanel()).classList.toggle('off', !anyGear);
    const mb = mk('btnRwMount', '🔊', 'Summon / dismiss mount', () => this.toggleMount()); { const om = this.ownedMount(); const ic = om && MOUNTS[om] ? MOUNTS[om].ic : '🔊'; const sp = mb.querySelector('.rwic'); if (sp && sp.textContent !== ic) sp.textContent = ic; } mb.classList.toggle('off', !this.ownedMount()); mb.classList.toggle('on', this.mounted());
    UIref && UIref._rowW && UIref._rowW();
  },
  openPanel() {
    const g = this.g, s = g.s, r = this.st(); if (!s || !UIref) return; const u = s.unlocks || {}; const tot = gearTotals(s);
    const slotRow = sl => { const owned = (u.gear || []).filter(id => GEAR[id] && GEAR[id].slot === sl.id); const cur = r.eq[sl.id];
      return `<div class="rwslot"><span class="rwsl">${sl.ic} ${sl.name}</span>${owned.length ? owned.map(id => `<button class="rwitem${cur === id ? ' on' : ''}" data-eq="${sl.id}:${id}">${GEAR[id].ic} ${esc(GEAR[id].name)}<small>${esc(GEAR[id].desc)}</small></button>`).join('') : '<em class="rwnone">nothing yet: search the mansion</em>'}</div>`; };
    const cos = (u.costume || []).filter(id => COSTUMES[id]);
    const html = `${UIref.head('Gear & Costume', 'cards', 'Stat gear in 5 slots, a costume worn over it. Tap to wear or take off.')}
      <div class="rwsum">⚔️ +${tot.dmg}% damage · 🛡️ ${tot.def}% less damage · 👟 +${tot.spd}% speed</div>
      <div class="rwgrid">${SLOTS.map(slotRow).join('')}
      <div class="rwslot"><span class="rwsl">✨ Costume</span>${cos.length ? cos.map(id => `<button class="rwitem${r.costume === id ? ' on' : ''}" data-cos="${id}">${COSTUMES[id].ic} ${esc(COSTUMES[id].name)}<small>looks only</small></button>`).join('') : '<em class="rwnone">nothing yet</em>'}</div></div>
`;
    UIref.openModal(html, () => UIref.closeModal(), 'wide rwpanel');
    const P = document.getElementById('panel');
    P.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { const [sl, id] = b.dataset.eq.split(':'); this.equip(sl, r.eq[sl] === id ? null : id); this.openPanel(); });
    P.querySelectorAll('[data-cos]').forEach(b => b.onclick = () => { const id = b.dataset.cos; r.costume = r.costume === id ? null : id; this.syncLook(); this.openPanel(); });
    P.querySelectorAll('[data-close]').forEach(b => b.onclick = () => UIref.closeModal());
  },
  equip(slot, id) { const r = this.st(); if (!r) return false; if (id && (!GEAR[id] || GEAR[id].slot !== slot || !unlocked(this.g.s, 'gear', id))) return false;
    if (id) r.eq[slot] = id; else delete r.eq[slot]; AudioRef && AudioRef.sfx('uiOk'); this.g.emit('rewardEquip', { slot, id }); return true; },
  // touch only, only while flying: a ▼ DESCEND button left of JUMP (JUMP climbs); holds Input crouch like the C key
  syncFlyBtn() {
    if (typeof document === 'undefined') return; const want = this.flyMount() && this.flying; let b = this._flyBtn;
    if (!want) { if (b && !b.classList.contains('hidden')) { b.classList.add('hidden'); this._flyIn && this._flyIn._virt && (this._flyIn._virt.crouch = false); } return; }
    if (!b) { const host = document.getElementById('touch'); if (!host) return; b = document.createElement('div'); b.id = 'flyDown'; b.className = 'flydown hidden'; b.innerHTML = '<span>▼</span><small>DOWN</small>'; host.appendChild(b); this._flyBtn = b;
      import('./input.js').then(m => { const I = m.Input; this._flyIn = I;
        const on = e => { e.preventDefault(); e.stopPropagation(); I._virt.crouch = true; b.classList.add('pressed'); }, off = e => { e.preventDefault(); e.stopPropagation(); I._virt.crouch = false; b.classList.remove('pressed'); };
        b.addEventListener('touchstart', on, { passive: false }); b.addEventListener('touchend', off, { passive: false }); b.addEventListener('touchcancel', off, { passive: false }); }); }
    if (b.classList.contains('hidden')) { const j = document.querySelector('#touch .tctl[data-id="jump"]'); if (j) { const r = j.getBoundingClientRect(); const sz = Math.max(44, Math.round(r.width * 0.9));
        b.style.cssText = `position:fixed;left:${Math.round(r.left - sz - 10)}px;top:${Math.round(r.top + (r.height - sz) / 2)}px;width:${sz}px;height:${sz}px`; } b.classList.remove('hidden'); }
  },
  // a new run / loaded save: rebuild buttons and look, drop the mount
  onLoad() { if (this.mountMesh) { this.mountMesh.dispose(); this.mountMesh = null; } this.mountId = null; this.mdl = null; this.flying = false; if (this.g) this.g.rideY = 0; if (this.halo) { this.halo.dispose(); this.halo = null; } this._hearts = null; this.syncButtons(); this.syncLook(); },
};
