// Pickups, enemies, procedural NPCs and combat FX.
import { G, Tex, pbr, glowMat, spriteMat, addShadowCaster, blobShadow } from './gfx.js';
import { heartMesh, makeLantern } from './world.js';
import { Audio } from './audio.js';
import { Status, installStatus, mobBuffTick } from './status.js';
import { MOB_STATUS } from './status-data.js';
import { mobMpInit, mobCast } from './mobmagic.js';   // magic mobs carry MP (owner 2026-12-12 5:42 AM PT)
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

// ---------------- FX ----------------
export const FX = {
  list: [],
  burst(pos, color = '#ff4fd8', n = 30, opts = {}) {
    const s = G.scene; const ps = new B.ParticleSystem('burst', n, s);
    ps.particleTexture = opts.tex || Tex.sparkle(s); ps.emitter = pos.clone(); ps.minEmitBox = ps.maxEmitBox = V3(0, 0, 0);
    const c = B.Color4.FromHexString(color.length === 7 ? color + 'ff' : color); ps.color1 = c; ps.color2 = new B.Color4(1, 1, 1, 1); ps.colorDead = new B.Color4(c.r, c.g, c.b, 0);
    ps.minSize = opts.min || 0.08; ps.maxSize = opts.max || 0.28; ps.minLifeTime = 0.3; ps.maxLifeTime = opts.life || 0.9; ps.manualEmitCount = n;
    ps.direction1 = V3(-1, opts.up ?? 1, -1); ps.direction2 = V3(1, (opts.up ?? 1) * 2, 1); ps.minEmitPower = opts.p0 || 1.5; ps.maxEmitPower = opts.p1 || 4; ps.gravity = V3(0, opts.g ?? -4, 0);
    ps.blendMode = B.ParticleSystem.BLENDMODE_ADD; ps.disposeOnStop = true; ps.targetStopDuration = 0.1; ps.start();
  },
  ring(pos, radius, color = '#ff4fd8', dur = 0.5, y = 0.15) {
    const s = G.scene; const r = B.MeshBuilder.CreateGround('ringfx', { width: 2, height: 2 }, s); r.position.copyFrom(pos); r.position.y += y;
    r.material = this._ringMat(color); r.isPickable = false;
    this.list.push({ t: 0, dur, upd: (k) => { r.scaling.setAll(0.2 + k * radius); r.visibility = 1 - k; }, end: () => r.dispose() });
  },
  // one material per ring colour, made once and shared (2026-12-09: FX.ring used to create a new material on every call and
  // never disposed it: every attack, bell and boss ring leaked one). Rebuilt if a level teardown disposed it or its texture.
  _rm: {},
  _ringMat(color) { const c = this._rm[color]; if (c && !c._rthDead && c.diffuseTexture && !c.diffuseTexture._rthDead && c.getScene() === G.scene) return c;
    const m = spriteMat('ringM' + color, Tex.ring(G.scene), color, 2.2); m.onDisposeObservable.addOnce(() => { m._rthDead = true; }); this._rm[color] = m; return m; },
  notes(pos, n = 6, color = '#ff4fd8') { this.burst(pos, color, n, { tex: Tex.note(G.scene), min: 0.25, max: 0.45, g: 1, up: 1, p0: 0.8, p1: 2 }); },
  floatText(text, worldPos, cls = '') {
    const cam = G.scene.activeCamera; if (!cam) return; const eng = G.engine;
    const p = B.Vector3.Project(worldPos, B.Matrix.Identity(), G.scene.getTransformMatrix(), cam.viewport.toGlobal(eng.getRenderWidth(), eng.getRenderHeight()));
    if (p.z < 0 || p.z > 1) return; const sc = eng.getHardwareScalingLevel();
    const el = document.createElement('div'); el.className = 'floater ' + cls; el.textContent = text; el.style.left = (p.x * sc) + 'px'; el.style.top = (p.y * sc) + 'px';
    document.getElementById('floaters').appendChild(el); setTimeout(() => el.remove(), 950);
  },
  update(dt) { for (let i = this.list.length - 1; i >= 0; i--) { const f = this.list[i]; f.t += dt; const k = Math.min(1, f.t / f.dur); f.upd(k, dt); if (k >= 1) { f.end && f.end(); this.list.splice(i, 1); } } },
  clear() { this.list.forEach(f => f.end && f.end()); this.list = []; },
};

// Shared hidden templates for repeated enemy parts. They live outside every level root (level teardown never disposes
// them) and are rebuilt if something did dispose them or their material.
const enTpls = {};
function enemyTpl(key, make) {
  let t = enTpls[key]; if (t && !t.isDisposed() && t.material && !t.material._rthDead) return t;
  if (t && !t.isDisposed()) t.dispose(false, false);
  t = make(); t.isVisible = false; t.isPickable = false; t.metadata = Object.assign(t.metadata || {}, { instancedTemplate: true }); enTpls[key] = t; return t;
}
// Bake child meshes (same material) into the parent mesh's geometry, in the parent's local space.
function mergeIntoParent(parent, kids) {
  const vd = B.VertexData.ExtractFromMesh(parent, true, true); const inv = parent.computeWorldMatrix(true).clone().invert();
  const parts = kids.map(k => { const v = B.VertexData.ExtractFromMesh(k, true, true); v.transform(k.computeWorldMatrix(true).multiply(inv)); return v; });
  try { vd.merge(parts, true); vd.applyToMesh(parent, false); kids.forEach(k => k.dispose()); } catch (e) { /* attribute mismatch: keep the separate meshes */ }
}

// ---------------- Pickups ----------------
let heartTpl = null, pinkTpl = null, bowTpl = null;
function tplHeart() { if (!heartTpl) { heartTpl = heartMesh('bheartTpl', true); heartTpl.material = pbr('brokenHeartMat', { color: '#ff2d7a', rough: 0.25, clear: 1, emissive: '#ff1f6a', ei: 0.9 }); heartTpl.setEnabled(false); } return heartTpl; }
function tplPink() { if (!pinkTpl) { pinkTpl = heartMesh('pheartTpl', false); pinkTpl.material = glowMat('pinkHeartMat', '#ff7ad9', 1.6); pinkTpl.scaling.setAll(0.6); pinkTpl.setEnabled(false); } return pinkTpl; }
function tplBow() { if (!bowTpl) { const s = G.scene; const m = pbr('bowMat', { color: '#ffd23f', rough: 0.45, sheen: 1, emissive: '#ffb000', ei: 0.25 });
  const l = B.MeshBuilder.CreateTorus('bl', { diameter: 0.18, thickness: 0.05, tessellation: 16 }, s); l.scaling.set(1, 1, 0.55); l.position.x = -0.09; l.rotation.x = Math.PI / 2;
  const r = l.clone(); r.position.x = 0.09; const k = B.MeshBuilder.CreateSphere('bk', { diameter: 0.07 }, s);
  const t1 = B.MeshBuilder.CreateBox('bt', { width: 0.04, height: 0.16, depth: 0.02 }, s); t1.position.set(-0.04, -0.09, 0); t1.rotation.z = 0.3; const t2 = t1.clone(); t2.position.x = 0.04; t2.rotation.z = -0.3;
  bowTpl = B.Mesh.MergeMeshes([l, r, k, t1, t2], true); bowTpl.material = m; bowTpl.setEnabled(false); } return bowTpl; }

export class Pickups {
  constructor() { this.items = []; }
  add(kind, pos, opts = {}) {
    let mesh;
    if (kind === 'broken') { mesh = tplHeart().createInstance('bh'); mesh.scaling.setAll(0.55); }
    else if (kind === 'pink') { mesh = tplPink().createInstance('ph'); }
    else if (kind === 'bow') { mesh = tplBow().createInstance('bow'); mesh.scaling.setAll(1.6); }
    else if (kind === 'health') { mesh = B.MeshBuilder.CreateBox('hp', { width: 0.36, height: 0.26, depth: 0.26 }, G.scene); mesh.material = pbr('hpMat', { color: '#f4f0f4', rough: 0.4 });
      const cross = B.MeshBuilder.CreatePlane('hc', { size: 0.2 }, G.scene); cross.parent = mesh; cross.position.z = -0.135; cross.material = glowMat('hpCross', '#ff2d55', 1.4); }
    // potions and SYN coins: instances of one hidden template each (all coins on screen = 1 draw call; perf pass 2026-12-04)
    else if (kind === 'potion') { mesh = enemyTpl('pk_potion', () => { const t = B.MeshBuilder.CreateSphere('pot', { diameter: 0.24 }, G.scene); t.material = glowMat('potionMat', '#ff4fa3', 1.2); return t; }).createInstance('pot'); }
    else if (kind === 'syn') { mesh = enemyTpl('pk_coin', () => { const t = B.MeshBuilder.CreateCylinder('coin', { height: 0.04, diameter: 0.3, tessellation: 20 }, G.scene); t.material = pbr('coinMat', { color: '#ffc531', metal: 1, rough: 0.25, emissive: '#ffb000', ei: 0.3 }); return t; }).createInstance('coin'); mesh.rotation.x = Math.PI / 2; }
    // 2026-12-09 mob loot (js/loot.js): mana potion, forge/unlock card, gear, Crystal Bow, quest item. One hidden template per kind,
    // every drop an instance of it (GPU memory rule), disposed on pickup / after its life / on level teardown (Pickups.clear)
    else if (kind === 'mpotion') { mesh = enemyTpl('pk_mpotion', () => { const t = B.MeshBuilder.CreateSphere('mpot', { diameter: 0.24, segments: 8 }, G.scene); t.material = glowMat('mpotionMat', '#4fb8ff', 1.3); return t; }).createInstance('mpot'); }
    else if (kind === 'card') { mesh = enemyTpl('pk_card', () => { const t = B.MeshBuilder.CreateBox('lcard', { width: 0.26, height: 0.36, depth: 0.03 }, G.scene); t.material = glowMat('lootCardMat', '#ffd36a', 1.5); return t; }).createInstance('lcard'); }
    else if (kind === 'gear') { mesh = enemyTpl('pk_gear', () => { const t = B.MeshBuilder.CreateBox('lgear', { width: 0.34, height: 0.12, depth: 0.14 }, G.scene); t.material = glowMat('lootGearMat', '#ff6ad5', 1.3); return t; }).createInstance('lgear'); }
    else if (kind === 'xbow') { mesh = enemyTpl('pk_xbow', () => { const a = B.MeshBuilder.CreateTorus('lbowA', { diameter: 0.5, thickness: 0.04, tessellation: 14 }, G.scene); a.scaling.set(0.55, 1, 1);
      const st = B.MeshBuilder.CreateBox('lbowS', { width: 0.01, height: 0.5, depth: 0.01 }, G.scene); const t = B.Mesh.MergeMeshes([a, st], true); t.material = glowMat('lootBowMat', '#a8e8ff', 1.4); return t; }).createInstance('lbow'); }
    else if (kind === 'qitem') { mesh = enemyTpl('pk_qitem', () => { const t = B.MeshBuilder.CreatePolyhedron('lq', { type: 1, size: 0.14 }, G.scene); t.material = glowMat('lootQMat', '#7affd0', 1.8); return t; }).createInstance('lq'); }
    mesh.position.copyFrom(pos); mesh.isPickable = false;
    const it = { kind, mesh, base: pos.clone(), t: Math.random() * 6, id: opts.id, value: opts.value || 1, vel: opts.vel || null, magnet: opts.magnet || 0, onTake: opts.onTake, life: opts.life || 0, ground: opts.ground, item: opts.item, label: opts.label };
    if (it.life) it.t = 0;
    this.items.push(it); return it;
  }
  update(dt, player, world, game) {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i]; it.t += dt;
      if (it.vel) { it.base.addInPlace(it.vel.scale(dt)); it.vel.y -= 12 * dt; const g = world.groundAt(it.base.x, it.base.z, it.base.y) + 0.35; if (it.base.y < g) { it.base.y = g; it.vel.scaleInPlace(0.3); if (Math.abs(it.vel.y) < 0.5) it.vel = null; else it.vel.y = Math.abs(it.vel.y); } }
      const m = it.mesh; m.position.copyFrom(it.base); m.position.y += Math.sin(it.t * 2.5) * 0.08; if (it.kind !== 'syn') m.rotation.y += dt * 1.5; else m.rotation.z += dt * 3;
      const pp = player.pos; const d = B.Vector3.Distance(pp.add(V3(0, 0.9, 0)), m.position);
      const absorbing = it.kind === 'pink' && d < 5;   // no mic (owner 2026-12-05): hearts fly in when he is near
      if (absorbing) { const dir = pp.add(V3(0, 1.5, 0)).subtract(it.base); it.base.addInPlace(dir.scale(Math.min(1, dt * 6))); it.base.addInPlace(V3(Math.cos(it.t * 9) * 0.05, 0, Math.sin(it.t * 9) * 0.05)); }
      const auto = it.kind !== 'pink' && it.kind !== 'bow';
      // store gear pickup_radius_pct widens the pickup reach (gear.js, 2026-12-09)
      if ((auto && d < (game.pickupR ? game.pickupR() : 1.2)) || (absorbing && d < 0.9) ) { this.take(it, game); this.items.splice(i, 1); continue; }
      if ((it.kind === 'pink' && it.t > 25) || (it.life && it.t > it.life)) { m.dispose(); this.items.splice(i, 1); }
    }
  }
  take(it, game) { it.mesh.dispose(); game.onPickup(it); }
  removeById(id) { const i = this.items.findIndex(x => x.id === id); if (i >= 0) { this.items[i].mesh.dispose(); this.items.splice(i, 1); } }
  clear() { this.items.forEach(i => i.mesh.dispose()); this.items = []; }
}

// ---------------- Chest ----------------
export function makeChest(pos, yaw = 0) {
  const s = G.scene; const root = new B.TransformNode('chest', s); root.position.copyFrom(pos); root.rotation.y = yaw;
  const wood = pbr('chestWood', { tex: Tex.planks(s), uv: 1, color: '#9b5d3a', rough: 0.7 }); const gold = pbr('bellGold');
  const base = B.MeshBuilder.CreateBox('cb', { width: 0.9, height: 0.5, depth: 0.6 }, s); base.position.y = 0.25; base.parent = root; base.material = wood; addShadowCaster(base);
  const lidP = new B.TransformNode('lidp', s); lidP.parent = root; lidP.position.set(0, 0.5, -0.3);
  const lid = B.MeshBuilder.CreateCylinder('lid', { height: 0.9, diameter: 0.6, tessellation: 16, arc: 0.5 }, s); lid.rotation.z = Math.PI / 2; lid.rotation.y = 0; lid.position.z = 0.3; lid.parent = lidP; lid.material = wood;
  const bands = [-0.3, 0.3].map(x => { const band = B.MeshBuilder.CreateBox('band', { width: 0.06, height: 0.52, depth: 0.62 }, s); band.position.set(x, 0.25, 0); band.parent = root; band.material = gold; return band; });
  const lock = B.MeshBuilder.CreateBox('lock', { width: 0.12, height: 0.14, depth: 0.05 }, s); lock.position.set(0, 0.45, 0.31); lock.parent = root; lock.material = gold;
  mergeIntoParent(bands[0], [bands[1], lock]);   // the gold trim is one mesh (static): 2 fewer draws per chest
  const glow = new B.PointLight('chestL', V3(0, 0.8, 0), s); glow.parent = root; glow.diffuse = new B.Color3(1, 0.8, 0.4); glow.intensity = 0; glow.range = 4; glow.setEnabled(false);
  return { root, lidP, glow, opened: false, open() { this.opened = true; glow.setEnabled(true); let t = 0; const obs = s.onBeforeRenderObservable.add(() => { t += s.getEngine().getDeltaTime() / 1000; lidP.rotation.x = -Math.min(1.9, t * 4); glow.intensity = Math.max(0, 2 - t); if (t > 1) { s.onBeforeRenderObservable.remove(obs); glow.setEnabled(false); } }); } };
}

// ---------------- Procedural NPCs ----------------
export function makeHooded(name, robe = '#3b2a4a', opts = {}) {
  const s = G.scene; const root = new B.TransformNode(name, s);
  const cloth = pbr(name + 'Robe', { color: robe, rough: 0.95, sheen: 0.7 });
  const body = B.MeshBuilder.CreateCylinder('robe', { height: 1.5, diameterTop: 0.42, diameterBottom: 0.85, tessellation: 18 }, s); body.position.y = 0.75; body.parent = root; body.material = cloth;
  const hood = B.MeshBuilder.CreateSphere('hood', { diameter: 0.55, segments: 12 }, s); hood.position.y = 1.62; hood.scaling.set(1, 1.15, 1.05); hood.parent = root; hood.material = cloth;
  const face = B.MeshBuilder.CreateSphere('face', { diameter: 0.36 }, s); face.position.set(0, 1.58, 0.12); face.parent = root; face.material = pbr('void', { color: '#050307', rough: 1 });
  const arm = B.MeshBuilder.CreateCylinder('arm', { height: 0.7, diameter: 0.16 }, s); arm.position.set(0.32, 1.1, 0.12); arm.rotation.x = -0.9; arm.parent = root; arm.material = cloth;
  mergeIntoParent(body, [hood]);   // robe + hood share the cloth material and never move apart: one draw (arm stays separate, it is returned)
  addShadowCaster(root, true, true); blobShadow(root, 0.5); root.getChildMeshes().forEach(m => { m.isPickable = false; m.receiveShadows = true; });
  const out = { root, arm };
  if (opts.lantern) { const l = makeLantern(opts.lanternColor || '#ffb347'); l.root.parent = root; l.root.position.set(0.42, 0.95, 0.42); out.lantern = l; }
  if (opts.staff) { const st = B.MeshBuilder.CreateCylinder('staff', { height: 2, diameter: 0.06 }, s); st.position.set(-0.4, 1, 0.2); st.parent = root; st.material = pbr('houseWoodDark'); }
  if (opts.pack) { const p = B.MeshBuilder.CreateBox('pack', { width: 0.55, height: 0.7, depth: 0.35 }, s); p.position.set(0, 1.15, -0.38); p.parent = root; p.material = pbr('packMat', { color: '#6a4a2e', rough: 0.9 }); }
  return out;
}
export function makeDuck() {
  const s = G.scene; const root = new B.TransformNode('duck', s); const m = glowMat('duckGlow', '#fff2a8', 1.5);
  const body = B.MeshBuilder.CreateSphere('db', { diameter: 0.4 }, s); body.scaling.set(1, 0.8, 1.3); body.position.y = 0.22; body.parent = root; body.material = m;
  const head = B.MeshBuilder.CreateSphere('dh', { diameter: 0.24 }, s); head.position.set(0, 0.45, 0.2); head.parent = root; head.material = m;
  const beak = B.MeshBuilder.CreateBox('dk', { width: 0.1, height: 0.04, depth: 0.12 }, s); beak.position.set(0, 0.43, 0.34); beak.parent = root; beak.material = glowMat('beak', '#ff9a1f', 1.4);
  const l = new B.PointLight('duckL', V3(0, 0.5, 0), s); l.parent = root; l.diffuse = new B.Color3(1, 0.95, 0.6); l.intensity = 0.8; l.range = 5;
  return root;
}
export function makeKitten(color = '#2a2230') {
  const s = G.scene; const root = new B.TransformNode('kitten', s); const fur = pbr('kitFur' + color, { color, rough: 1, sheen: 1 });
  const b = B.MeshBuilder.CreateSphere('kb', { diameter: 0.22 }, s); b.scaling.set(0.8, 0.75, 1.2); b.position.y = 0.12; b.parent = root; b.material = fur;
  const h = B.MeshBuilder.CreateSphere('kh', { diameter: 0.16 }, s); h.position.set(0, 0.22, 0.12); h.parent = root; h.material = fur;
  for (const sx of [-0.05, 0.05]) { const e = B.MeshBuilder.CreateCylinder('ke', { height: 0.07, diameterTop: 0, diameterBottom: 0.05, tessellation: 4 }, s); e.position.set(sx, 0.3, 0.12); e.parent = root; e.material = fur;
    const ey = B.MeshBuilder.CreateSphere('ky', { diameter: 0.03 }, s); ey.position.set(sx * 0.8, 0.23, 0.19); ey.parent = root; ey.material = glowMat('kEye', '#b67bff', 2); }
  // static little figure: fur parts -> one mesh, the two eyes -> one mesh (6 draws -> 2)
  const kids = root.getChildMeshes(true); mergeIntoParent(h, kids.filter(m => m !== h && m.material === fur)); const eyes = root.getChildMeshes(true).filter(m => m.name === 'ky'); if (eyes.length > 1) mergeIntoParent(eyes[0], eyes.slice(1));
  return root;
}
export function makePinkCello() {
  const s = G.scene; const root = new B.TransformNode('cello', s); const m = pbr('celloMat', { color: '#ff5fb8', rough: 0.3, clear: 1, emissive: '#ff2f9a', ei: 0.35 });
  const lower = B.MeshBuilder.CreateSphere('cl', { diameter: 0.6 }, s); lower.scaling.set(1, 1.05, 0.35); lower.position.y = 0.42; lower.parent = root; lower.material = m;
  const upper = B.MeshBuilder.CreateSphere('cu', { diameter: 0.5 }, s); upper.scaling.set(1, 1, 0.35); upper.position.y = 0.82; upper.parent = root; upper.material = m;
  const neck = B.MeshBuilder.CreateBox('cn', { width: 0.07, height: 0.75, depth: 0.06 }, s); neck.position.y = 1.35; neck.parent = root; neck.material = pbr('studioBlack');
  const scroll = B.MeshBuilder.CreateTorus('cs', { diameter: 0.1, thickness: 0.03 }, s); scroll.position.y = 1.75; scroll.rotation.z = Math.PI / 2; scroll.parent = root; scroll.material = m;
  const pin = B.MeshBuilder.CreateCylinder('cp', { height: 0.3, diameter: 0.02 }, s); pin.position.y = 0.0; pin.parent = root; pin.material = pbr('iron');
  const strings = B.MeshBuilder.CreateBox('str', { width: 0.04, height: 1.3, depth: 0.005 }, s); strings.position.set(0, 0.95, 0.11); strings.parent = root; strings.material = glowMat('strings', '#ffe0f4', 1.5);
  const l = new B.PointLight('celloL', V3(0, 1, 0.5), s); l.parent = root; l.diffuse = new B.Color3(1, 0.4, 0.8); l.intensity = 1.2; l.range = 6;
  root.getChildMeshes().forEach(c => addShadowCaster(c));
  return root;
}
export function makeWeaponMesh(kind) {
  const s = G.scene; const root = new B.TransformNode('wpn_' + kind, s);
  if (kind === 'mic') { const h = B.MeshBuilder.CreateCylinder('mh', { height: 0.2, diameterTop: 0.045, diameterBottom: 0.03 }, s); h.material = pbr('micBody', { color: '#1a1420', metal: 0.8, rough: 0.3 }); h.parent = root;
    const g = B.MeshBuilder.CreateSphere('mg', { diameter: 0.085 }, s); g.position.y = 0.13; g.parent = root; g.material = pbr('micMat'); }
  else if (kind === 'blade') { const b = B.MeshBuilder.CreateBox('bl', { width: 0.05, height: 0.85, depth: 0.012 }, s); b.position.y = 0.5; b.parent = root; b.material = pbr('bladeMat', { color: '#e8e4ff', metal: 1, rough: 0.12, emissive: '#c08bff', ei: 0.35 });
    const gd = B.MeshBuilder.CreateBox('gd', { width: 0.2, height: 0.03, depth: 0.04 }, s); gd.position.y = 0.07; gd.parent = root; gd.material = pbr('bellGold');
    const hd = B.MeshBuilder.CreateCylinder('hd', { height: 0.14, diameter: 0.035 }, s); hd.parent = root; hd.material = pbr('studioBlack'); }
  else if (kind === 'wand') { const w = B.MeshBuilder.CreateCylinder('wd', { height: 0.45, diameterTop: 0.015, diameterBottom: 0.03 }, s); w.position.y = 0.18; w.parent = root; w.material = pbr('wandMat', { color: '#ece0ff', metal: 0.6, rough: 0.2 });
    const st = B.MeshBuilder.CreatePolyhedron('ws', { type: 1, size: 0.05 }, s); st.position.y = 0.43; st.parent = root; st.material = glowMat('wandStar', '#ffe26a', 2); }
  root.getChildMeshes().forEach(m => { m.isPickable = false; });
  return root;
}

// ---------------- Enemies ----------------

const EN = {
  gloomling: { hp: 22, speed: 2.2, dmg: 0.5, r: 0.45, xp: 2, color: '#2b1f3d', eye: '#c9a6ff', size: 0.55, hop: false },
  blob: { hp: 38, speed: 2.8, dmg: 0.5, r: 0.55, xp: 2, color: '#160c22', eye: '#ff4fd8', size: 0.75, hop: true, spikes: true },
  moss: { hp: 30, speed: 2.6, dmg: 0.5, r: 0.5, xp: 3, color: '#1f3b24', eye: '#a6ff9a', size: 0.65, hop: true },
  fox: { hp: 46, speed: 4.2, dmg: 0.5, r: 0.55, xp: 3, color: '#3b2318', eye: '#ffb04f', size: 0.7, hop: false, spikes: true },
  bat: { hp: 18, speed: 4.4, dmg: 0.5, r: 0.45, xp: 2, color: '#1c1030', eye: '#29e0ff', size: 0.45, fly: true },
  // realm creatures (README 7.1, 2026-12-07): gentle corrupted creatures, one family per realm. shape: squat (sy<1), tall (sy>1), box (armor/stone)
  armor: { hp: 52, speed: 2.0, dmg: 0.5, r: 0.55, xp: 3, color: '#8a8f9a', eye: '#ffcf5a', size: 0.8, sy: 1.35, box: true, metal: true },
  statue: { hp: 60, speed: 1.6, dmg: 0.5, r: 0.6, xp: 3, color: '#b8ac94', eye: '#7affd0', size: 0.85, sy: 1.25, box: true },
  brute: { hp: 90, speed: 1.9, dmg: 1, r: 0.8, xp: 5, color: '#22142e', eye: '#ff6a3a', size: 1.25, sy: 1.1, spikes: true },
  storm: { hp: 24, speed: 4.0, dmg: 0.5, r: 0.45, xp: 2, color: '#6a7aa8', eye: '#fff36a', size: 0.55, fly: true },
  gull: { hp: 26, speed: 4.8, dmg: 0.5, r: 0.45, xp: 2, color: '#d8d4e0', eye: '#2b1f3d', size: 0.5, fly: true },
  shade: { hp: 40, speed: 3.6, dmg: 0.5, r: 0.5, xp: 3, color: '#120a1e', eye: '#ff4fd8', size: 0.7, sy: 0.8 },
  graffiti: { hp: 22, speed: 3.8, dmg: 0.5, r: 0.45, xp: 2, color: '#3a1650', eye: '#3dff7a', size: 0.5, fly: true },
  jelly: { hp: 28, speed: 2.4, dmg: 0.5, r: 0.5, xp: 2, color: '#6a3aa8', eye: '#ffb0f0', size: 0.65, sy: 1.2, fly: true, glow: '#c86aff' },
  crab: { hp: 48, speed: 2.8, dmg: 0.5, r: 0.6, xp: 3, color: '#c4462a', eye: '#fff0a0', size: 0.8, sy: 0.6, spikes: true },
  sentinel: { hp: 64, speed: 2.2, dmg: 1, r: 0.6, xp: 4, color: '#2f6a5a', eye: '#ffd76a', size: 0.9, sy: 1.4, box: true },
  comet: { hp: 26, speed: 4.6, dmg: 0.5, r: 0.45, xp: 3, color: '#3a2a6a', eye: '#ffffff', size: 0.5, fly: true, glow: '#8a6aff' },
  mirror: { hp: 56, speed: 3.2, dmg: 1, r: 0.55, xp: 4, color: '#c8c0e8', eye: '#6a2aff', size: 0.75, sy: 1.3, metal: true },
  wisp: { hp: 14, speed: 3.0, dmg: 0.5, r: 0.4, xp: 1, color: '#1a0626', eye: '#b06cff', size: 0.4, fly: true, glow: '#9a4dff' },
  starfish: { hp: 20, speed: 2.0, dmg: 0.5, r: 0.45, xp: 2, color: '#ff8a5a', eye: '#2b1f3d', size: 0.55, sy: 0.4, spikes: true },
  // cryptids + folklore (owner 2026-12-07 4:19 PM PT): some you fight. Bodies get extra parts below (legs, hats).
  spider: { hp: 44, speed: 3.6, dmg: 0.5, r: 0.7, xp: 3, color: '#1a1416', eye: '#ff2a3a', size: 0.9, sy: 0.55 },
  gnome: { hp: 18, speed: 3.4, dmg: 0.5, r: 0.35, xp: 2, color: '#d8b89a', eye: '#1a0a0a', size: 0.42, sy: 1.2 },
  nightcrawler: { hp: 40, speed: 3.0, dmg: 0.5, r: 0.45, xp: 3, color: '#f2f2f6', eye: '#1a1a22', size: 0.55, sy: 1.0, glow: '#ffffff' },
  // sky mobs over Fresno, only met while flying with the Blue Elephant (605 E Yale, 2026-12-07)
  ufo: { hp: 70, speed: 5.2, dmg: 1, r: 0.9, xp: 6, color: '#b8c0d0', eye: '#6affd8', size: 1.6, sy: 0.32, fly: true, metal: true, glow: '#6affd8' },
  skycrawler: { hp: 55, speed: 4.6, dmg: 1, r: 0.55, xp: 5, color: '#f2f2f6', eye: '#1a1a22', size: 0.6, sy: 1.6, fly: true, glow: '#ffffff' },
  chupacabra: { hp: 50, speed: 4.4, dmg: 1, r: 0.6, xp: 4, color: '#4a4a3a', eye: '#ff3a2a', size: 0.75, sy: 0.85, spikes: true },
};
export const ENEMY_KINDS = Object.keys(EN);
export class Enemy {
  constructor(kind, pos, opts = {}) {
    let d = EN[kind] || EN.gloomling; this.kind = kind; this.d = d; this.hp = this.maxHp = d.hp * (opts.hpMul || 1); this.alive = true; this.home = pos.clone(); this.alt = opts.alt; this.sky = !!opts.sky;
    const s = G.scene; const root = new B.TransformNode('en_' + kind, s); root.position.copyFrom(pos); this.root = root;
    const mat = pbr('enMat' + kind, { color: d.color, rough: d.metal ? 0.3 : 0.55, metal: d.metal ? 0.7 : 0, sheen: 1, clear: 0.4, unique: true }); mat.emissiveColor = B.Color3.Black(); this.mat = mat;
    if (opts.dmgMul) { this.d = d = Object.assign({}, d, { dmg: Math.min(1.5, Math.max(0.5, Math.round(d.dmg * opts.dmgMul * 2) / 2)), speed: d.speed * Math.min(1.25, 0.9 + opts.dmgMul * 0.12) }); }
    const body = d.box ? B.MeshBuilder.CreateBox('eb', { width: d.size, height: d.size, depth: d.size * 0.8 }, s) : B.MeshBuilder.CreateIcoSphere('eb', { radius: d.size / 2, subdivisions: 3 }, s);
    if (d.sy) { body.scaling.y = d.sy; body.bakeCurrentTransformIntoVertices(); }
    if (d.glow) { mat.emissiveColor = B.Color3.FromHexString(d.glow).scale(0.35); this._glow = mat.emissiveColor.clone(); }
    if (d.spikes) { const p = body.getVerticesData('position'); for (let i = 0; i < p.length; i += 3) { const k = (i / 3) % 5 === 0 ? 1.35 : 1; p[i] *= k; p[i + 1] *= k; p[i + 2] *= k; } body.setVerticesData('position', p); body.createNormals(false); }
    body.position.y = d.fly ? 0 : d.size / 2; body.parent = root; body.material = mat; this.body = body; addShadowCaster(body, true, true); if (!d.fly) blobShadow(root, d.size * 0.55); body.isPickable = true; body.metadata = { enemy: this };
    // eyes: hardware instances of one hidden sphere per enemy kind (all eyes of a kind = 1 draw call; perf pass 2026-12-04)
    const eyeT = enemyTpl('ee_' + kind, () => { const t = B.MeshBuilder.CreateSphere('ee', { diameter: d.size * 0.16 }, s); t.material = glowMat('eye' + kind, d.eye, 2.4); return t; });
    for (const sx of [-1, 1]) { const e = eyeT.createInstance('ee'); e.position.set(sx * d.size * 0.17, d.size * 0.12, d.size * 0.42); e.parent = body; e.isPickable = false; }
    if (d.fly) { this.wings = [-1, 1].map(sg => { const w = B.MeshBuilder.CreatePlane('ew', { width: 0.5, height: 0.25, sideOrientation: B.Mesh.DOUBLESIDE }, s); w.bakeTransformIntoVertices(B.Matrix.Translation(sg * 0.25, 0, 0)); w.parent = body; w.material = glowMat('wingM', '#29e0ff', 0.9, 0.7); w.rotation.x = Math.PI / 2; return w; }); }
    if (kind === 'fox') { const ears = [-1, 1].map(sx => { const ear = B.MeshBuilder.CreateCylinder('fe', { height: 0.25, diameterTop: 0, diameterBottom: 0.15, tessellation: 4 }, s); ear.position.set(sx * 0.15, 0.32, 0.1); ear.parent = body; ear.material = mat; return ear; });
      mergeIntoParent(body, ears); body.scaling.set(0.8, 0.8, 1.3); }   // ears baked into the body mesh (same material, same flash): 2 fewer draws per fox
    if (kind === 'spider' || kind === 'nightcrawler' || kind === 'gnome') { const kids = [];
      if (kind === 'spider') for (let k = 0; k < 8; k++) { const sd = k < 4 ? -1 : 1, i = k % 4; const leg = B.MeshBuilder.CreateCylinder('sl', { height: 0.95, diameter: 0.07, tessellation: 4 }, s); leg.rotation.z = sd * 1.0; leg.rotation.y = (i - 1.5) * 0.45; leg.position.set(sd * 0.48, -0.05, (i - 1.5) * 0.22); kids.push(leg); }
      if (kind === 'nightcrawler') { for (const sx of [-1, 1]) { const leg = B.MeshBuilder.CreateCylinder('nl', { height: 1.5, diameter: 0.12, tessellation: 6 }, s); leg.position.set(sx * 0.13, -0.85, 0); kids.push(leg); } body.position.y = 1.55; }
      if (kind === 'gnome') { const hat = B.MeshBuilder.CreateCylinder('gh', { height: 0.5, diameterTop: 0, diameterBottom: 0.36, tessellation: 8 }, s); hat.position.y = 0.42; hat.material = pbr('gnomeHat', { color: '#b81a2a', rough: 0.7 }); hat.parent = body; const beard = B.MeshBuilder.CreateSphere('gb', { diameter: 0.3, segments: 6 }, s); beard.position.set(0, -0.05, 0.14); beard.material = pbr('gnomeBeard', { color: '#eeeeee', rough: 0.9 }); beard.parent = body; }
      if (kids.length) mergeIntoParent(body, kids); }
    if (kind === 'moss') { const leafT = enemyTpl('ml', () => { const t = B.MeshBuilder.CreateIcoSphere('ml', { radius: 0.2, subdivisions: 1 }, s); t.material = pbr('leafMatA'); return t; }); const leaf = leafT.createInstance('ml'); leaf.position.y = 0.35; leaf.parent = body; leaf.isPickable = false; }
    this.state = 'idle'; this.t = Math.random() * 5; this.cool = 0; this.flash = 0; this.stun = 0; this.kb = V3(0, 0, 0); this.aggro = opts.aggro ?? 12; this.leash = opts.leash ?? 22; this.lunge = 0;
    this.passive = !!opts.passive; this.hpBar = null; this.y = pos.y; mobMpInit(this);
  }
  get pos() { return this.root.position; }
  hit(dmg, from, game, opts = {}) {
    if (!this.alive) return false; this.hp -= dmg; this.flash = 0.12; this.state = 'chase';
    const dir = this.pos.subtract(from); dir.y = 0; if (dir.length() > 0.01) dir.normalize(); this.kb.copyFrom(dir.scale(opts.kb ?? 7)); if (opts.stun) Status.apply(this, 'stun', { duration: opts.stun, source: 'hit' });   // status core: hard control rules (immunity, diminishing, bosses)
    Status.onHit(this);
    game.showEnemyBar(this);
    if (this.hp <= 0) { this.die(game); return true; } return false;
  }
  die(game) {
    this.alive = false; const p = this.pos.add(V3(0, 0.4, 0));
    FX.burst(p, '#ff9ae6', 40); FX.burst(p, '#ffe9a0', 18, { min: 0.05, max: 0.15 }); Audio.sfx('heart');
    game.onEnemyDefeated(this);
    // a flower blooms where it stood
    const f = B.MeshBuilder.CreatePlane('bloom', { size: 0.6 }, G.scene); f.billboardMode = 7; f.position.copyFrom(this.pos); f.position.y += 0.3;
    f.material = spriteMat('bloomM', Tex.flower(G.scene, 'tFlowerBloom', '#ff7ac8'), '#ffffff', 1, false); f.material.useAlphaFromDiffuseTexture = true;
    game.world && f.setParent(game.world.root);
    this.root.dispose();
  }
  update(dt, game) {
    if (!this.alive) return; const d = this.d; this.t += dt; const pl = game.player; const w = game.world;
    const to = pl.pos.subtract(this.pos); to.y = 0; const dist = to.length();
    if (this.flash > 0) { this.flash -= dt; this.mat.emissiveColor = this.flash > 0 ? new B.Color3(1, 1, 1).scale(Math.max(0, this.flash * 8)) : (this._glow || B.Color3.Black()); }
    // knockback
    if (this.kb.lengthSquared() > 0.01) { this.pos.addInPlace(this.kb.scale(dt)); this.kb.scaleInPlace(Math.pow(0.002, dt)); }
    Status.tick(this, dt); if (!this.alive) return; const sm = this.statMods; const smv = sm ? sm.speed : 1;   // status core (js/status.js)
    if (!this.passive && game.combatEnabled) mobBuffTick(this, dt, MOB_STATUS[this.kind]);
    if (this.stun > 0) { this.stun -= dt; this.body.rotation.y += dt * 8; }
    else if (sm && sm.cantAct) { if (this.status.mindlift) this.body.rotation.y += dt * 3; }
    else if (game.calm > 0) { /* Patience card: frozen */ }
    else if (sm && sm.confuse && !this.passive) { this.pos.x += Math.sin(this.t * 1.7) * dt * d.speed * 0.6; this.pos.z += Math.cos(this.t * 1.3) * dt * d.speed * 0.6; this.root.rotation.y += dt * 4; }   // Off-Beat: stumbles about, no attacks
    else if (!this.passive && game.combatEnabled) {
      if (this.state === 'idle' && dist < this.aggro) { this.state = 'chase'; game.onAggro && game.onAggro(this); }
      if (this.state === 'chase') {
        if (!(sm && sm.dmg > 1.3) && (B.Vector3.Distance(this.pos, this.home) > this.leash + 6 || dist > this.leash + 8)) this.state = 'return';   // Mosh: never gives up the chase
        else if (dist > d.r + 0.6) { const sp = d.speed * smv * (d.hop ? (Math.sin(this.t * 7) > 0 ? 1.6 : 0.2) : 1); this.pos.addInPlace(to.normalize().scale(sp * dt)); }
        this.cool -= dt; mobCast(this, game, dist, dt, sm, FX);   // MP spell at range (mobmagic.js); no-op for mobs without MP
        if (dist < d.r + 0.9 && this.cool <= 0 && !(sm && sm.cantAttack) && (this.alt == null || Math.abs(pl.pos.y + 1 - this.pos.y) < 2.6)) { this.cool = 1.4 + Math.random() * 0.6; this.lunge = 0.25; game.enemyHitsPlayer(this, d.dmg); }
        this.root.rotation.y = Math.atan2(to.x, to.z);
      } else if (this.state === 'return') { const h = this.home.subtract(this.pos); h.y = 0; if (h.length() < 0.5) this.state = 'idle'; else this.pos.addInPlace(h.normalize().scale(d.speed * smv * dt)); this.root.rotation.y = Math.atan2(h.x, h.z); }
      else { this.pos.x += Math.sin(this.t * 0.5) * dt * 0.4; this.pos.z += Math.cos(this.t * 0.4) * dt * 0.4; }
    }
    if (w) { w.collide(this.pos, d.r * 0.8, this.pos.y); const gy = w.groundAt(this.pos.x, this.pos.z, this.pos.y + 0.5); if (this.sky && this.state === 'chase') { const want = Math.max(6, pl.pos.y - gy + 0.4); this.alt += (want - this.alt) * Math.min(1, dt * 0.9); } this.pos.y = d.fly ? gy + (this.alt != null ? this.alt : 1.6) + Math.sin(this.t * 2) * 0.3 : gy; }
    // bounce / squash
    const hop = d.hop ? Math.max(0, Math.sin(this.t * 7)) * 0.35 : Math.abs(Math.sin(this.t * 4)) * 0.06;
    this.body.position.y = (d.fly ? 0 : d.size / 2) + hop; const sq = 1 + Math.sin(this.t * 7) * 0.08 * (d.hop ? 1 : 0.4);
    this.body.scaling.y = (this.kind === 'fox' ? 0.8 : 1) * sq; if (this.lunge > 0) { this.lunge -= dt; this.body.position.z = Math.sin(this.lunge / 0.25 * Math.PI) * 0.4; } else this.body.position.z = 0;
    if (this.wings) { const f = Math.sin(this.t * 25) * 0.8; this.wings[0].rotation.z = f; this.wings[1].rotation.z = -f; }
  }
}
installStatus(Enemy.prototype);   // status core on every mob (jellybeans are Enemy-prototype objects too)
