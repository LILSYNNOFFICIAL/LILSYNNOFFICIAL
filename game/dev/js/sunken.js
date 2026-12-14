// ROAD TO HER: Sunken World (realm 5, Levels 165-205) art pass + real swimming. Built 2026-12-13 by Hark (WORKLIST "NEXT (Hark pick
// 2026-12-09)"; README owner log 147). Every number and name here is PROPOSED for the owner to rename / retune.
// - The realm now reads "a storm on the surface, calm below" (README 5.2): you walk the Storm Shore and SWIM the deep lagoons beside
//   the lanes. Nothing on the main path changes, so every level goal, camp and the boss / guardian arena stay on dry ground.
// - Swimming is the lesson 12 system, not a new one: each lagoon is a world.swimZones box (player._swim, air meter, drowning,
//   UNDERWATER code, swim camera). The only additions to it: a shaped lake bed (zone.floorAt, so you wade in from a beach instead of
//   dropping into a tiled box) and a gentle current (zone.cur, metres per second). swimLook() below is the meadow pool's
//   underwater fog / water tint, moved here so both the meadow pool and the lagoons share ONE copy.
// - GPU: one water plane per lagoon, coral and kelp as thin instances of one mesh each (no new textures), the realm's old land-kelp
//   (one mesh per strand) is gone, the bubble particles moved from the whole level into the lagoons (same cap).
import { G, Tex, pbr, glowMat } from './gfx.js';
import { FX } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);
function smooth(e0, e1, x) { const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0))); return t * t * (3 - 2 * t); }

export const SUNKEN = { // PROPOSED (owner to tune)
  lakeW: 18, lakeD: 24,   // lagoon size in metres (x by z)
  depth: 5.2,             // deepest point under the surface
  shore: 4,               // beach slope width inside the lagoon edge
  bank: 3.5,              // grass-to-waterline blend outside it
  current: 0.7,           // m/s drift along the lagoon's long side while swimming
  pearlSyn: 3,            // SYN for each Sunken Pearl (one per lagoon, once per save)
  fog: 0.011,             // above-water fog on the Storm Shore (was 0.02 = the old "walk on the seabed" look)
};

// pick up to two lagoon spots, one each side of the lanes, never on a path, a camp, the rest stop, hub, pocket, start, exit or arena
export function planLagoons(L, P, H0, dpFn) {
  const keep = [[P.start, 14], [P.fork, 10], [P.rest, 16], [P.hub, 14], [P.pocket, 13], [P.exit, 12]];
  if (L.kind !== 'level') keep.push([P.arena, 28]);
  for (const ln of P.lanes) keep.push([{ x: ln[2][0], z: ln[2][1] }, 10]);
  const okPt = (x, z) => { const dp = dpFn(x, z); if (dp < 3.2 || dp > 44) return false; for (const [c, r] of keep) if (Math.hypot(x - c.x, z - c.z) < r) return false; return Math.hypot(x - 0, z - 90) < 110; };
  const find = (side, W, D) => { const hx = W / 2, hz = D / 2, pad = SUNKEN.bank + 1; let best = null;
    for (let cz = 20; cz <= 160; cz += 4) for (let ax = 12; ax <= 60; ax += 2) {
      const cx = side * ax; let ok = true;
      for (let i = 0; i <= 4 && ok; i++) for (let j = 0; j <= 4 && ok; j++) ok = okPt(cx - hx - pad + (2 * hx + 2 * pad) * i / 4, cz - hz - pad + (2 * hz + 2 * pad) * j / 4);
      if (!ok || dpFn(cx, cz) > 26) continue;
      const score = dpFn(cx, cz) + Math.abs(cz - (side < 0 ? 64 : 112)) * 0.15;   // close to a lane (seen), spread along the level
      if (!best || score < best.score) best = { cx, cz, hx, hz, score };
    }
    return best; };
  const out = [];
  for (const side of [-1, 1]) {
    const best = find(side, SUNKEN.lakeW, SUNKEN.lakeD) || find(side, SUNKEN.lakeW * 0.75, SUNKEN.lakeD * 0.7);   // a smaller pond where a full lagoon won't fit
    if (!best) continue;
    const { cx, cz, hx, hz } = best; let lo = 1e9;
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; lo = Math.min(lo, H0(cx + Math.cos(a) * (hx + SUNKEN.bank) * 1.15, cz + Math.sin(a) * (hz + SUNKEN.bank) * 1.15)); }
    const surface = lo - 0.35;
    out.push({ x0: cx - hx, x1: cx + hx, z0: cz - hz, z1: cz + hz, surface, floor: surface - SUNKEN.depth, cx, cz, cur: [0, side * SUNKEN.current], lagoon: true });
  }
  return out;
}

// the terrain with the lagoons carved in: a beach slope down to a deep bed inside each box, a short bank blend outside it
export function carveLagoons(H0, lag) {
  if (!lag.length) return H0;
  const bed = g => (x, z) => { const dIn = Math.min(x - g.x0, g.x1 - x, z - g.z0, g.z1 - z); const t = smooth(0, SUNKEN.shore, dIn);
    const wob = Math.sin(x * 0.37 + g.cx) * Math.cos(z * 0.29 + g.cz) * 0.35 * t; return (g.surface + 0.12) * (1 - t) + (g.floor + 0.25 + wob) * t; };
  for (const g of lag) g.floorAt = bed(g);
  return (x, z) => {
    for (const g of lag) {
      if (x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1) return g.floorAt(x, z);
      const dx = Math.max(g.x0 - x, 0, x - g.x1), dz = Math.max(g.z0 - z, 0, z - g.z1), d = Math.hypot(dx, dz);
      if (d < SUNKEN.bank) { const h = H0(x, z), t = smooth(0, SUNKEN.bank, d); return (g.surface + 0.12) * (1 - t) + Math.max(h, g.surface + 0.12) * t; }
    }
    return H0(x, z);
  };
}

// the shared underwater look (moved here from meadow-property.js, owner fix 2026-12-10 8:07 AM PT kept exactly): while the camera is
// inside a swim zone and below its surface, teal fog + the water's underside tint; the dry look is re-read every dry frame so
// day/night, weather and the view-distance floor stay in charge, and put back in the same frame he surfaces. w.fogBase is shared
// with cave.js. waters: the water materials to tint from below.
export function swimLook(w, waters, opt = {}) {
  const UW_FOG = opt.fog || new B.Color3(0.03, 0.24, 0.31), UW_D = opt.density || 0.11;
  const W0 = waters.map(m => ({ m, a: m.albedoColor.clone(), e: m.environmentIntensity }));
  w.fogBase = { c: G.scene.fogColor.clone(), d: G.scene.fogDensity }; let wasUnder = false;
  const camUnder = () => { const c = G.scene.activeCamera; if (!c || (w.cave && w.cave.active)) return false; const cp = c.position; const z = w.swimAt(cp.x, cp.z);
    return !!(z && cp.y < z.surface && cp.y > (z.open ? w.groundAt(cp.x, cp.z, cp.y) : z.floorAt ? z.floorAt(cp.x, cp.z) : z.floor) - 1); };
  const setWater = (under) => { for (const o of W0) { if (under) { o.m.environmentIntensity = 0.15; o.m.albedoColor.set(0.03, 0.22, 0.26); } else { o.m.environmentIntensity = o.e; o.m.albedoColor.copyFrom(o.a); } } };
  const obs = G.scene.onBeforeRenderObservable.add(() => { const sc = G.scene, under = camUnder();
    if (under) { if (!wasUnder) setWater(true); sc.fogColor = UW_FOG.clone(); sc.fogDensity = UW_D; }
    else { if (wasUnder) { setWater(false); sc.fogColor = w.fogBase.c.clone(); sc.fogDensity = w.fogBase.d; }
      else if (!(w.cave && w.cave.active)) { w.fogBase.c.copyFrom(sc.fogColor); w.fogBase.d = sc.fogDensity; } }
    wasUnder = under; });
  w.disposers = w.disposers || []; w.disposers.push(() => { G.scene.onBeforeRenderObservable.remove(obs); setWater(false); });
  return { camUnder };
}

// thin-instance helper: one mesh, many matrices (GPU rule)
function thin(mesh, mats) { if (!mats.length) { mesh.dispose(); return null; } const buf = new Float32Array(mats.length * 16); mats.forEach((m, i) => m.copyToArray(buf, i * 16)); mesh.thinInstanceSetBuffer('matrix', buf, 16, true); mesh.isPickable = false; mesh.alwaysSelectAsActiveMesh = false; mesh.thinInstanceRefreshBoundingInfo(false); return mesh; }

// build the lagoons' look + pearls + current bubbles; call after the terrain exists. R = realm look, r = level rng, game for rewards
export function buildLagoons(game, w, L, R, lag, r) {
  if (!lag.length) return;
  const s = G.scene, lite = G.P.lite, root = new B.TransformNode('sunken', s); root.parent = w.root;
  const water = pbr('sunkenWater' + L.n, { color: '#1f6f8f', metal: 0.1, rough: 0.05, alpha: 0.78, keepBump: true, bump: Tex.normalNoise(s, 'tNrmW', 20), bumpLevel: 0.35, env: 1.4, unique: true });
  water.bumpTexture.uScale = water.bumpTexture.vScale = 6; water.backFaceCulling = false;
  w.updaters.push(dt => { water.bumpTexture.uOffset += dt * 0.02; water.bumpTexture.vOffset += dt * 0.03; });
  const coralM = R.leaf.map((c, k) => pbr('lvCoral' + k, { color: c, rough: 0.7, emissive: c, ei: 0.18 }));
  const kelpM = pbr('lvKelp', { color: '#2f8a5a', rough: 0.8, backface: false });
  const coralMats = coralM.map(() => []), kelpMats = [], rockMats = [];
  const S = game.s; S.flags = S.flags || {}; w.lagoons = [];
  lag.forEach((g, k) => {
    w.swimZones.push(g);
    const wp = B.MeshBuilder.CreateGround('lagoonWater', { width: g.x1 - g.x0 + SUNKEN.bank * 0.6, height: g.z1 - g.z0 + SUNKEN.bank * 0.6 }, s);
    wp.position.set(g.cx, g.surface, g.cz); wp.material = water; wp.parent = root; wp.isPickable = false; wp.metadata = { dynamic: true };
    const nC = lite ? 22 : 40, nK = lite ? 18 : 34;
    for (let i = 0; i < nC; i++) { const x = g.x0 + 1 + r() * (g.x1 - g.x0 - 2), z = g.z0 + 1 + r() * (g.z1 - g.z0 - 2), y = g.floorAt(x, z); if (y > g.surface - 0.9) continue;
      const sc = 0.6 + r() * 1.1; coralMats[(r() * coralM.length) | 0].push(B.Matrix.Compose(V3(sc, sc * (0.8 + r()), sc), B.Quaternion.FromEulerAngles((r() - 0.5) * 0.5, r() * 6, (r() - 0.5) * 0.5), V3(x, y + 0.4 * sc, z))); }
    for (let i = 0; i < nK; i++) { const x = g.x0 + 1 + r() * (g.x1 - g.x0 - 2), z = g.z0 + 1 + r() * (g.z1 - g.z0 - 2), y = g.floorAt(x, z); const ht = Math.min(g.surface - 0.4 - y, 2.5 + r() * 3); if (ht < 1.2) continue;
      kelpMats.push(B.Matrix.Compose(V3(1, ht, 1), B.Quaternion.FromEulerAngles(0, r() * 3, 0), V3(x, y + ht / 2, z))); }
    for (let i = 0; i < 3; i++) { const x = g.x0 + 3 + r() * (g.x1 - g.x0 - 6), z = g.z0 + 3 + r() * (g.z1 - g.z0 - 6), y = g.floorAt(x, z), ht = 1.2 + r() * 2.4;   // drowned ruin columns
      rockMats.push(B.Matrix.Compose(V3(1, ht, 1), B.Quaternion.FromEulerAngles((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4), V3(x, y + ht / 2 - 0.2, z))); }
    // the Sunken Pearl, on the deepest part of the bed
    const px = g.cx + (r() - 0.5) * 4, pz = g.cz + (r() - 0.5) * 6, py = g.floorAt(px, pz); const key = 'sunkenPearl' + L.n + '_' + k;
    const pearl = B.MeshBuilder.CreateSphere('sunkenPearl', { diameter: 0.38, segments: 12 }, s); pearl.position.set(px, py + 0.3, pz); pearl.parent = root; pearl.material = pbr('moonPearlMat', { color: '#f3eefe', rough: 0.15, emissive: '#cfc2ff', ei: 1.2, unique: true }); pearl.metadata = { dynamic: true };
    const shell = B.MeshBuilder.CreateSphere('sunkenShell', { diameter: 1, segments: 10, slice: 0.5 }, s); shell.scaling.y = 0.35; shell.position.set(px, py + 0.05, pz); shell.parent = root; shell.material = pbr('shellMat', { color: '#f0c9d8', rough: 0.4 });
    const info = { zone: g, pearl, key, got: !!S.flags[key] }; w.lagoons.push(info); if (info.got) pearl.setEnabled(false);
    // current: a slow bubble stream along the long side (same particle cap the old whole-level bubbles had, split between lagoons)
    try { const ps = w.particles('lagoonBubbles', { emitter: V3(g.cx, g.floor + 1.5, g.cz), box: [g.x1 - g.x0 - 3, 2, g.z1 - g.z0 - 3], cap: lite ? 60 : 100, rate: lite ? 10 : 16, c1: '#d8f6ffcc', c2: '#a8e8ff88', minSize: 0.05, maxSize: 0.16, life: [3, 6], d1: V3(-0.1, 0.6, g.cur[1] * 0.8), d2: V3(0.1, 1.2, g.cur[1] * 1.4) }); } catch (e) {}
  });
  const coralBase = B.MeshBuilder.CreateCylinder('lagoonCoral', { height: 1, diameterTop: 0.9, diameterBottom: 0.2, tessellation: 7 }, s);
  coralM.forEach((m, k) => { const mesh = k ? coralBase.clone('lagoonCoral' + k) : coralBase; mesh.material = m; mesh.parent = root; mesh.metadata = { dynamic: true }; thin(mesh, coralMats[k]); });
  const kelp = B.MeshBuilder.CreatePlane('lagoonKelp', { width: 0.6, height: 1, sideOrientation: B.Mesh.DOUBLESIDE }, s); kelp.material = kelpM; kelp.parent = root; kelp.metadata = { dynamic: true };
  thin(kelp, kelpMats);   // still kelp: a per-strand sway would mean one mesh per strand again
  const col = B.MeshBuilder.CreateCylinder('lagoonColumn', { height: 1, diameter: 0.9, tessellation: 10 }, s); col.material = pbr('lvStone' + R.id); col.parent = root; col.metadata = { dynamic: true }; thin(col, rockMats);
  // pearls: swim down and touch one (1.3 m)
  w.updaters.push((dt, t) => { const p = game.player && game.player.pos; for (const o of w.lagoons) { if (o.got) continue; o.pearl.rotation.y += dt; o.pearl.position.y += Math.sin(t * 2) * 0.0015;
    if (p && Math.hypot(p.x - o.pearl.position.x, p.z - o.pearl.position.z) < 1.3 && Math.abs(p.y + 0.6 - o.pearl.position.y) < 1.6) { o.got = true; S.flags[o.key] = 1; o.pearl.setEnabled(false); S.syn += SUNKEN.pearlSyn;
      try { Audio.sfx('coin'); FX.burst(o.pearl.position.clone(), '#e8e0ff', 16, { up: 1, g: 0 }); FX.floatText('+' + SUNKEN.pearlSyn + ' SYN', o.pearl.position, 'gold'); } catch (e) {}
      UI.toast(`Sunken Pearl: +${SUNKEN.pearlSyn} SYN (${w.lagoons.filter(q => q.got).length}/${w.lagoons.length})`); game.save && game.save(); } } });
  swimLook(w, [water]);
  // first time he wades in on a Sunken World level: one hint line
  let told = !!S.flags.sunkenSwimTip; if (!told) w.updaters.push(() => { if (told || !game.player || !game.player.swimming) return; told = true; S.flags.sunkenSwimTip = 1; UI.toast('Deep water: hold Dodge / Crouch to dive, Jump to rise. Watch the air meter. A pearl waits on the bottom.', 4200); });
}

// Sunken World levels built on the 'lake' / 'water' biomes (js/biomes.js) already had a big water plane over sunken ground, and he
// WALKED on the bottom under it. Now the whole level is one open swim zone at that water line: wherever the ground is deeper than his
// chest he swims (same system); on the causeway, shore and docks the real ground still holds him (zone.open keeps groundAt and colliders).
export function openWater(game, w, L, biome) {
  if (w.waterY == null) return;
  const z = { x0: -230, x1: 230, z0: -150, z1: 330, surface: w.waterY, floor: w.waterY - 40, cx: 0, cz: 90, open: true };
  w.swimZones.push(z); w.openWater = z;
  const m = G.scene.getMaterialByName('bWaterM' + biome); if (m) m.backFaceCulling = false; swimLook(w, m ? [m] : []);
  const S = game.s; S.flags = S.flags || {}; let told = !!S.flags.sunkenSwimTip;
  if (!told) w.updaters.push(() => { if (told || !game.player || !game.player.swimming) return; told = true; S.flags.sunkenSwimTip = 1; UI.toast('Deep water: hold Dodge / Crouch to dive, Jump to rise. Watch the air meter.', 4200); });
}

// the Storm Shore dressing for the dry land (replaces the old seabed kelp): a beached wreck and a lighthouse on the valley wall
export function shoreProps(w, L, R, H, r, own, stone) {
  const s = G.scene, side = L.n % 2 ? 1 : -1;
  const wood = pbr('sunkenWreck', { color: '#5a4636', rough: 0.9 });
  const wx = side * (26 + r() * 6), wz = 96 + r() * 20, wy = H(wx, wz);
  const hull = own(B.MeshBuilder.CreateCylinder('wreckHull', { height: 9, diameter: 3.4, tessellation: 10, arc: 0.5 }, s), wood, wx, wy + 0.5, wz); hull.rotation.set(Math.PI / 2, 0.6 * side, Math.PI * 0.62);
  const mast = own(B.MeshBuilder.CreateCylinder('wreckMast', { height: 6, diameter: 0.25, tessellation: 6 }, s), wood, wx + 0.6, wy + 2.4, wz - 0.8); mast.rotation.z = 0.55 * side;
  w.addCircle(wx, wz, 2.4);
  const lx = -side * 44, lz = 150, ly = H(lx, lz);
  own(B.MeshBuilder.CreateCylinder('lighthouse', { height: 14, diameterTop: 2.2, diameterBottom: 3.4, tessellation: 12 }, s), pbr('lighthouseM', { color: '#e8e4dc', rough: 0.8 }), lx, ly + 7, lz);
  own(B.MeshBuilder.CreateCylinder('lighthouseBand', { height: 1.6, diameter: 3.0, tessellation: 12 }, s), pbr('lighthouseBandM', { color: '#b8323a', rough: 0.7 }), lx, ly + 9.5, lz);
  const lamp = B.MeshBuilder.CreateSphere('lighthouseLamp', { diameter: 1.6, segments: 8 }, s); lamp.position.set(lx, ly + 14.8, lz); lamp.material = glowMat('lighthouseGlow', '#fff2c0', 2.4); lamp.parent = w.root; lamp.isPickable = false; lamp.metadata = { dynamic: true };
  w.addCircle(lx, lz, 1.8);
}
