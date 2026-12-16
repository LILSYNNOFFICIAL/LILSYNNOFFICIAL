// ROAD TO HER · the Wardrobe: outfit looks worn over LIL SYNN (2026-12-16, Hark; owner "you can make those yup" for the outfit codes,
// README row 160). Designs are Hark's (owner said to make them). Looks only: no stats, never in combat maths.
// Owner rule: LIL SYNN's model is never lowered. A look NEVER replaces or decimates his mesh: it (1) tints his own material at grazing
// angles with PBR sheen (no texture, no extra geometry) and (2) adds a few small code-built pieces (crown, headphones, aura, wings)
// parented to his head bone or his body, merged per material. Taking a look off restores the material exactly.
// Codes (game.js CODES): GALAXY, CROWN, STAGELIGHTS, SHADOWHUNTER, LILLEGEND, JARRED (2 looks). The SYN store can sell the same
// looks: a shop_items row with stats.costume = <id> unlocks it on purchase (online-ui.js).
import { G, Tex, pbr, glowMat } from './gfx.js';

const B = window.BABYLON;
export const LOOKS = {
  galaxy:       { name: 'Galaxy', ic: '🌌', code: 'GALAXY', sheen: '#9a6aff', sheenI: 0.9, desc: 'Deep-space violet sheen, a ring of tiny planets orbiting him, star dust' },
  royalgold:    { name: 'Royal Gold', ic: '👑', code: 'CROWN', sheen: '#ffcf5a', sheenI: 0.8, desc: 'A gold crown with pink gems and a warm gold sheen' },
  stagelights:  { name: 'Stage Lights', ic: '🎤', code: 'STAGELIGHTS', sheen: '#ff4fd8', sheenI: 0.85, desc: 'Headset mic, a pink spotlight that follows him, floating notes' },
  shadowhunter: { name: 'Shadow Hunter', ic: '🗡️', code: 'SHADOWHUNTER', sheen: '#5a2a9a', sheenI: 1.0, desc: 'Violet-dark sheen, a glowing visor band, a drifting shadow aura' },
  lillegend:    { name: 'LIL Legend', ic: '✨', code: 'LILLEGEND', sheen: '#ffd890', sheenI: 1.0, desc: 'Wings of light, a crown of gold notes, a pink-gold aura' },
  studio:       { name: 'JARRED · Studio', ic: '🎧', code: 'JARRED', sheen: '#2a2a3a', sheenI: 0.5, desc: 'Studio headphones in black and pink, a soft studio glow' },
  fresno:       { name: 'JARRED · Fresno', ic: '🧢', code: 'JARRED', sheen: '#e8e0ff', sheenI: 0.45, desc: 'A backwards snapback and a gold chain' },
};
export const CODE_LOOKS = Object.entries(LOOKS).reduce((o, [id, l]) => { (o[l.code] = o[l.code] || []).push(id); return o; }, {});

const mats = {}; const M = (k, f) => mats[k] && !mats[k].isDisposed?.() ? mats[k] : (mats[k] = f());
const merge = (list, mat, parent, name) => { if (!list.length) return null; const m = B.Mesh.MergeMeshes(list, true, true); if (!m) return null; m.name = name; m.material = mat; m.parent = parent; m.isPickable = false; return m; };

/** put a look on the actor `a` (actors.js Actor). Returns { root, tick(dt, t), dispose() } */
export function wearLook(a, id) {
  const L = LOOKS[id]; if (!L || !a) return null; const s = G.scene, inv = 1 / (a.scale || 1);
  const root = new B.TransformNode('look_' + id, s); root.parent = a.body;                    // body space, metres (actor scale undone below)
  const head = a.bone && a.bone('head'); const hn = new B.TransformNode('lookHead_' + id, s);
  if (head) { hn.parent = head; hn.scaling.setAll(inv); } else { hn.parent = root; hn.position.y = 1.72; }
  // 1. sheen on his own material (kept exact for restore)
  const saved = []; for (const m of a.meshes || []) { const mt = m.material; if (!mt || !mt.sheen || saved.some(x => x.mt === mt)) continue;
    saved.push({ mt, on: mt.sheen.isEnabled, col: mt.sheen.color.clone(), i: mt.sheen.intensity, alb: mt.sheen.albedoScaling });
    mt.sheen.isEnabled = true; mt.sheen.color = B.Color3.FromHexString(L.sheen); mt.sheen.intensity = L.sheenI; mt.sheen.albedoScaling = true; }
  const spin = [], bob = []; let fx = null; const own = [];
  const gold = () => M('gold', () => pbr('lookGold', { color: '#f2c45a', metal: 0.9, rough: 0.25 }));
  const pinkGem = () => M('pinkGem', () => glowMat('lookPinkGem', '#ff5ad0', 1.4));
  const add = (mesh, parent, x, y, z) => { mesh.parent = parent; mesh.position.set(x, y, z); mesh.isPickable = false; own.push(mesh); return mesh; };
  if (id === 'galaxy') {
    const orbit = new B.TransformNode('galOrbit', s); orbit.parent = root; orbit.position.y = 1.1; own.push(orbit); const cols = ['#ffb8e8', '#8ad8ff', '#c8a0ff', '#ffe08a'];
    cols.forEach((c, k) => { const p = B.MeshBuilder.CreateSphere('galPlanet', { diameter: 0.09 + k * 0.02, segments: 6 }, s); p.material = M('gal' + k, () => glowMat('lookGal' + k, c, 1.2)); const ang = k / cols.length * Math.PI * 2; add(p, orbit, Math.cos(ang) * 0.62, Math.sin(k * 1.7) * 0.25, Math.sin(ang) * 0.62); });
    const ring = B.MeshBuilder.CreateTorus('galRing', { diameter: 1.24, thickness: 0.012, tessellation: 32 }, s); ring.material = M('galRing', () => glowMat('lookGalRing', '#d8c0ff', 0.9, 0.6)); add(ring, orbit, 0, 0, 0); ring.rotation.x = 0.25;
    spin.push([orbit, 0.8]);
    fx = 'galaxy';
  }
  if (id === 'royalgold' || id === 'lillegend') {
    const crown = new B.TransformNode('crown', s); crown.parent = hn; crown.position.y = id === 'lillegend' ? 0.27 : 0.2; own.push(crown);
    const band = B.MeshBuilder.CreateCylinder('crownBand', { height: 0.06, diameter: 0.21, tessellation: 16, cap: B.Mesh.NO_CAP, sideOrientation: B.Mesh.DOUBLESIDE }, s); const parts = [band];
    for (let k = 0; k < 6; k++) { const ang = k / 6 * Math.PI * 2; const sp = B.MeshBuilder.CreateCylinder('crownSpike', { height: 0.07, diameterTop: 0, diameterBottom: 0.035, tessellation: 4 }, s); sp.position.set(Math.cos(ang) * 0.1, 0.06, Math.sin(ang) * 0.1); parts.push(sp); }
    merge(parts, gold(), crown, 'crownGold');
    const gems = []; for (let k = 0; k < 6; k++) { const ang = (k + 0.5) / 6 * Math.PI * 2; const g = B.MeshBuilder.CreateSphere('crownGem', { diameter: 0.025, segments: 4 }, s); g.position.set(Math.cos(ang) * 0.106, 0, Math.sin(ang) * 0.106); gems.push(g); }
    merge(gems, id === 'lillegend' ? M('noteGold', () => glowMat('lookNoteGold', '#ffd890', 1.6)) : pinkGem(), crown, 'crownGems');
    if (id === 'lillegend') { spin.push([crown, 0.6]); bob.push([crown, 0.02, 2]); }
  }
  if (id === 'stagelights') {
    const mic = []; const arm = B.MeshBuilder.CreateBox('micArm', { width: 0.012, height: 0.012, depth: 0.12 }, s); arm.position.set(0.085, -0.07, 0.06); arm.rotation.y = -0.5; mic.push(arm);
    const bandH = B.MeshBuilder.CreateTorus('micBand', { diameter: 0.2, thickness: 0.012, tessellation: 18 }, s); bandH.rotation.z = Math.PI / 2; bandH.position.y = 0.02; mic.push(bandH);
    merge(mic, M('black', () => pbr('lookBlack', { color: '#16121e', rough: 0.4, metal: 0.4 })), hn, 'headsetMic');
    const tip = B.MeshBuilder.CreateSphere('micTip', { diameter: 0.025, segments: 5 }, s); tip.material = pinkGem(); add(tip, hn, 0.06, -0.08, 0.12);
    const cone = B.MeshBuilder.CreateCylinder('spot', { height: 3.2, diameterTop: 0.1, diameterBottom: 1.5, tessellation: 18, cap: B.Mesh.NO_CAP }, s);
    const cm = M('spotM', () => { const m = glowMat('lookSpot', '#ff8ae0', 0.55, 0.13); m.alphaMode = B.Engine.ALPHA_ADD; m.disableDepthWrite = true; m.backFaceCulling = false; m.metadata = {}; return m; }); cone.material = cm; add(cone, root, 0, 1.6 * 1, 0);
    fx = 'notes';
  }
  if (id === 'shadowhunter') {
    const visor = B.MeshBuilder.CreateTorus('visor', { diameter: 0.205, thickness: 0.018, tessellation: 20, arc: 0.5 }, s); visor.material = M('visorM', () => glowMat('lookVisor', '#b06cff', 1.8)); add(visor, hn, 0, 0.07, 0); visor.rotation.y = Math.PI / 2 + Math.PI;
    fx = 'shadow';
  }
  if (id === 'lillegend') {
    const wingM = M('wingM', () => { const m = glowMat('lookWing', '#ffd0ec', 0.9, 0.5); m.alphaMode = B.Engine.ALPHA_ADD; m.disableDepthWrite = true; m.backFaceCulling = false; m.metadata = {}; return m; });
    const wings = new B.TransformNode('wings', s); wings.parent = root; wings.position.set(0, 1.3, -0.18); own.push(wings);
    for (const sd of [-1, 1]) { const w = B.MeshBuilder.CreateDisc('wing', { radius: 0.55, tessellation: 14 }, s); w.scaling.set(1, 0.45, 1); w.material = wingM; add(w, wings, sd * 0.46, 0.08, 0); w.rotation.set(0, sd * 0.5, sd * 0.35); }
    bob.push([wings, 0.03, 1.4]); fx = 'legend';
  }
  if (id === 'studio') {
    const ph = []; const band = B.MeshBuilder.CreateTorus('phBand', { diameter: 0.22, thickness: 0.016, tessellation: 18, arc: 0.5 }, s); band.rotation.set(0, 0, 0); band.rotation.x = -Math.PI / 2; band.rotation.z = Math.PI / 2; band.position.y = 0.03; ph.push(band);
    merge(ph, M('black', () => pbr('lookBlack', { color: '#16121e', rough: 0.4, metal: 0.4 })), hn, 'phBand');
    const cups = []; for (const sd of [-1, 1]) { const c = B.MeshBuilder.CreateCylinder('phCup', { height: 0.04, diameter: 0.075, tessellation: 14 }, s); c.rotation.z = Math.PI / 2; c.position.set(sd * 0.105, -0.02, 0); cups.push(c); }
    merge(cups, pinkGem(), hn, 'phCups');
  }
  if (id === 'fresno') {
    const cap = []; const dome = B.MeshBuilder.CreateSphere('capDome', { diameter: 0.215, segments: 10, slice: 0.5 }, s); dome.position.y = 0.06; cap.push(dome);
    const brim = B.MeshBuilder.CreateBox('capBrim', { width: 0.16, height: 0.012, depth: 0.1 }, s); brim.position.set(0, 0.065, -0.13); cap.push(brim);   // backwards: brim at the back
    merge(cap, M('capM', () => pbr('lookCap', { color: '#1a1424', rough: 0.7 })), hn, 'snapback');
    const logo = B.MeshBuilder.CreatePlane('capLogo', { width: 0.05, height: 0.03 }, s); logo.material = pinkGem(); add(logo, hn, 0, 0.11, 0.105); logo.rotation.x = -0.6;
    const chain = B.MeshBuilder.CreateTorus('chain', { diameter: 0.26, thickness: 0.012, tessellation: 20 }, s); chain.material = gold(); add(chain, root, 0, 1.4, 0.04); chain.rotation.x = 1.25; chain.scaling.set(1, 1, 1.3);
  }
  // 3. a small particle aura (capped low; LOW halves it)
  let ps = null; if (fx && B.ParticleSystem) { const lite = G.P && G.P.lite; const cfg = { galaxy: ['#ffffffff', '#b89affff', 0.03, 0.07, 1.4], notes: ['#ff8ae0ff', '#ffe08aff', 0.04, 0.09, 1.2], shadow: ['#6a3ab0aa', '#2a1050aa', 0.12, 0.3, 1.0], legend: ['#ffe0a0ff', '#ff9ad0ff', 0.04, 0.09, 1.3] }[fx];
    ps = new B.ParticleSystem('lookFx_' + id, lite ? 40 : 90, s); ps.particleTexture = Tex.dot(s); ps.emitter = root; ps.minEmitBox = new B.Vector3(-0.35, 0.2, -0.35); ps.maxEmitBox = new B.Vector3(0.35, 1.8, 0.35);
    ps.color1 = B.Color4.FromHexString(cfg[0]); ps.color2 = B.Color4.FromHexString(cfg[1]); ps.colorDead = new B.Color4(0, 0, 0, 0); ps.minSize = cfg[2]; ps.maxSize = cfg[3]; ps.minLifeTime = 0.8; ps.maxLifeTime = cfg[4];
    ps.emitRate = lite ? 14 : 30; ps.direction1 = new B.Vector3(-0.1, 0.35, -0.1); ps.direction2 = new B.Vector3(0.1, 0.7, 0.1); ps.minEmitPower = 0.2; ps.maxEmitPower = 0.5; ps.gravity = new B.Vector3(0, 0, 0);
    ps.blendMode = fx === 'shadow' ? B.ParticleSystem.BLENDMODE_STANDARD : B.ParticleSystem.BLENDMODE_ADD; if (ps.particleTexture) ps.start(); else { ps.dispose(); ps = null; } }
  const bobBase = bob.map(([n]) => n.position.y);
  return { id, root, hn,
    tick(dt, t) { for (const [n, r] of spin) n.rotation.y += dt * r; bob.forEach(([n, a, f], k) => { n.position.y = bobBase[k] + Math.sin(t * f) * a; }); },
    setVisible(v) { root.setEnabled(v); hn.setEnabled(v); if (ps) { if (v) ps.start(); else ps.stop(); } },
    dispose() { for (const x of saved) { x.mt.sheen.isEnabled = x.on; x.mt.sheen.color = x.col; x.mt.sheen.intensity = x.i; x.mt.sheen.albedoScaling = x.alb; }
      if (ps) ps.dispose(); hn.dispose(false, false); root.dispose(false, false); } };
}
