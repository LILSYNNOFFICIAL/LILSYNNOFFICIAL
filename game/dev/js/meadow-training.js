// Level 0 training pieces (README 6.15 lessons 10, 11, 17; owner brief 2026-12-05 "keep going"), added 2026-12-05 by Hark:
// vine wall to climb, a low stone culvert to crawl through, and the two-stones-and-a-lever puzzle grove.
// Content only from the README lesson list; no new story.
import { G, Tex, pbr, glowMat, addShadowCaster } from './gfx.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const TRAIN = {
  vine: V3(19.5, 0, 23.5), crawl: V3(14, 0, 20), grove: V3(-13, 0, 11),
  plates: [V3(-15, 0, 12.5), V3(-11, 0, 12.5)], stones: [V3(-16.8, 0, 9.2), V3(-9.4, 0, 9.6)], lever: V3(-13, 0, 15),
};
export const TRAIN_CLEAR = [[11.5, 17.5, 23.5, 27], [-19, 6, -7, 17]];

export function buildTraining(w, H) {
  const s = G.scene; const root = new B.TransformNode('training', s); root.parent = w.root;
  const rock = pbr('trainRock', { tex: Tex.stone(s).clone(), uv: 1.5, color: '#b3a594', rough: 0.9 }); // own texture clone: uScale on a shared texture changes every user
  const moss = pbr('trainMoss', { tex: Tex.moss(s), color: '#a9b77a', rough: 0.95 });
  const vineM = pbr('vineMat', { tex: Tex.leavesN(s), color: '#5f8f34', rough: 0.85 });
  const wood = pbr('houseWoodDark');
  const box = (n, wd, h, d, m, x, y, z) => { const b = B.MeshBuilder.CreateBox(n, { width: wd, height: h, depth: d }, s); b.position.set(x, y, z); b.material = m; b.parent = root; b.receiveShadows = true; return b; };

  // ---- lesson 10: vine wall (3.4 m cliff, climbable on its south face; walkable top, jump off anywhere) ----
  const V = TRAIN.vine, vy = H(V.x, V.z), hw = 2.6, hd = 1.6, ht = 3.4;
  addShadowCaster(box('vineCliff', hw * 2, ht + 1, hd * 2, rock, V.x, vy + (ht - 1) / 2, V.z));
  box('vineTop', hw * 2 + 0.2, 0.25, hd * 2 + 0.2, moss, V.x, vy + ht, V.z);
  const face = B.MeshBuilder.CreatePlane('vineFace', { width: hw * 2 - 0.6, height: ht - 0.1, sideOrientation: B.Mesh.DOUBLESIDE }, s); face.position.set(V.x, vy + ht / 2, V.z - hd - 0.03); face.material = vineM; face.parent = root;
  for (let i = 0; i < 9; i++) { const c = B.MeshBuilder.CreateCylinder('vineRope', { height: ht + 0.2, diameter: 0.07, tessellation: 5 }, s); c.position.set(V.x - hw + 0.5 + i * 0.52, vy + ht / 2, V.z - hd - 0.07); c.rotation.z = Math.sin(i * 1.7) * 0.06; c.material = vineM; c.parent = root; }
  w.addBox(V.x, V.z, hw, hd, 0, vy + ht, true);
  w.climbFaces = w.climbFaces || []; w.climbFaces.push({ x0: V.x - hw + 0.3, x1: V.x + hw - 0.3, z: V.z - hd, dir: 1, top: vy + ht });

  // ---- lesson 11: crawl culvert (0.9 m clearance, 4 m long along x) ----
  const C = TRAIN.crawl, cy = H(C.x, C.z), len = 4;
  box('culvertFloor', len + 0.4, 0.06, 2.0, rock, C.x, cy + 0.03, C.z);
  addShadowCaster(box('culvertLintel', len + 0.4, 0.3, 2.6, rock, C.x, cy + 1.05, C.z));
  box('culvertCap', len + 0.4, 0.3, 2.4, moss, C.x, cy + 1.32, C.z); // earth bank on top so it reads as a passage, not a pipe
  for (const dz of [-1.3, 1.3]) box('culvertBank', len + 0.4, 1.4, 0.6, moss, C.x, cy + 0.6, C.z + dz);
  for (const dz of [-1.3, 1.3]) w.addBox(C.x, C.z + dz, len / 2 + 0.2, 0.3, 0, cy + 1.4, true);
  w.addBox(C.x, C.z, len / 2 + 0.2, 1.0, 0, cy + 1.4, true).crawl = true; // collides unless crouching (player.js)
  w.crawlZones = w.crawlZones || []; w.crawlZones.push({ x0: C.x - len / 2 - 0.4, x1: C.x + len / 2 + 0.4, z0: C.z - 0.9, z1: C.z + 0.9 });

  // ---- lesson 17: two stones and a lever ----
  const plates = TRAIN.plates.map((p, i) => { const y = H(p.x, p.z); const m = box('plate' + i, 1.3, 0.08, 1.3, pbr('plateMat', { tex: Tex.stone(s).clone(), uv: 1, color: '#bfb3a3', rough: 0.7 }), p.x, y + 0.04, p.z);
    const ring = B.MeshBuilder.CreateTorus('plateRing', { diameter: 1.5, thickness: 0.05, tessellation: 24 }, s); ring.position.set(p.x, y + 0.09, p.z); ring.material = glowMat('plateGlow' + i, '#ffcf6a', 0.4); ring.parent = root; return { p, y, ring, on: false }; });
  const stones = TRAIN.stones.map((p, i) => { const m = B.MeshBuilder.CreateBox('pushStone' + i, { size: 0.95 }, s); const y = H(p.x, p.z); m.position.set(p.x, y + 0.475, p.z); m.material = rock; m.parent = root; addShadowCaster(m);
    const c = w.addCircle(p.x, p.z, 0.6, y + 0.95); return { m, c, home: p.clone() }; });
  const L = TRAIN.lever, ly = H(L.x, L.z); box('leverBase', 0.6, 0.4, 0.4, wood, L.x, ly + 0.2, L.z);
  const arm = B.MeshBuilder.CreateCylinder('leverArm', { height: 1.0, diameter: 0.08 }, s); arm.setPivotPoint(V3(0, -0.5, 0)); arm.position.set(L.x, ly + 0.9, L.z); arm.rotation.x = -0.6; arm.material = pbr('chrome', { color: '#d8dde3', metal: 1, rough: 0.2 }); arm.parent = root;
  const lamps = [-1.6, 1.6].map(dx => { const y = H(L.x + dx, L.z); box('groveLampPost', 0.15, 1.4, 0.15, wood, L.x + dx, y + 0.7, L.z); const g = B.MeshBuilder.CreateSphere('groveLamp', { diameter: 0.35 }, s); g.position.set(L.x + dx, y + 1.5, L.z); g.material = glowMat('groveLampOff' + dx, '#5a4a3a', 0.2); g.parent = root; return g; });
  const puzzle = { plates, stones, solved: false,
    ready: () => plates.every(p => p.on),
    pull: () => { if (puzzle.solved) return true; if (!puzzle.ready()) return false; puzzle.solved = true; arm.rotation.x = 0.6; lamps.forEach((g, i) => g.material = glowMat('groveLampOn' + i, '#ffc96a', 2.2)); return true; },
    reset: () => { stones.forEach(st => { st.m.position.x = st.home.x; st.m.position.z = st.home.z; }); } };
  w.puzzle = puzzle;
  // pushing: walking into a stone slides it along the dominant axis of the push (slow, deliberate: "no rushing")
  w.updaters.push((dt) => {
    const pp = G.playerPos; if (!pp) return;
    for (const st of stones) {
      const dx = st.m.position.x - pp.x, dz = st.m.position.z - pp.z; const d = Math.hypot(dx, dz);
      if (d < 1.08 && d > 0.2 && Math.abs(pp.y - (st.m.position.y - 0.475)) < 0.4) {
        const ax = Math.abs(dx) > Math.abs(dz); const step = 1.4 * dt; const nx = st.m.position.x + (ax ? Math.sign(dx) * step : 0), nz = st.m.position.z + (ax ? 0 : Math.sign(dz) * step);
        if (Math.hypot(nx - TRAIN.grove.x, nz - TRAIN.grove.z) < 5.4 && !stones.some(o => o !== st && Math.hypot(o.m.position.x - nx, o.m.position.z - nz) < 1.0)) { st.m.position.x = nx; st.m.position.z = nz; st.m.position.y = H(nx, nz) + 0.475; }
      }
      st.c.x = st.m.position.x; st.c.z = st.m.position.z; st.c.top = st.m.position.y + 0.475;
    }
    for (const pl of plates) { const on = stones.some(st => Math.hypot(st.m.position.x - pl.p.x, st.m.position.z - pl.p.z) < 0.45); if (on !== pl.on) { pl.on = on; pl.ring.material = glowMat(on ? 'plateOn' : 'plateOff', on ? '#ffd27a' : '#ffcf6a', on ? 2.4 : 0.4); if (on && w.onPlate) w.onPlate(); } }
  });
  return root;
}
