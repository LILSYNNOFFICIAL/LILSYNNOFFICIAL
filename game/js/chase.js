// ROAD TO HER · Shadow City guardian: "a chase, then a rooftop duel" (README realm table, realm 4; WORKLIST "vehicle chases still to
// build"; owner log 158 part 4, 2026-12-16 Hark). Every number here is PROPOSED for the owner to retune.
// The chase: a shade driver in a black car runs the level's roads; LIL SYNN gets the Neon Ride (shadowdrive.js / rewards.js summon force)
// and has to stay on its tail (inside CH.near m fills the meter) or ram it (each ram adds CH.ramFill) until the meter is full, inside
// CH.time s. If it gets away the chase restarts (no penalty). The rival rubber-bands so a phone player can keep up.
// The duel: then the guardian bails out and the fight is on a rooftop above the arena (walkable slab + parapet walls, removed after).
import { G, pbr, glowMat } from './gfx.js';
import { Rewards } from './rewards.js';
import { buildCar } from './mounts.js';
import { FX } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';

const B = window.BABYLON; const V3 = (x, y, z) => new B.Vector3(x, y, z);
export const CH = { time: 75, need: 6, near: 7, ramFill: 1.5, ramReach: 2.6, ramCd: 1.0, base: 10, slow: 7.5, fast: 13.5, roofH: 6, roofHalf: 10 };   // PROPOSED

// one route: the main road (rest -> hub -> exit), then back along it, as a closed loop
function route(P) { const p = (P.paths[3] || P.paths[0]).map(([x, z]) => [x, z]); const back = p.slice(0, -1).reverse(); return p.concat(back); }
function lengths(pts) { const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return L; }
function at(pts, L, d) { const tot = L[L.length - 1]; d = ((d % tot) + tot) % tot; let i = 1; while (i < L.length - 1 && L[i] < d) i++; const k = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
  const a = pts[i - 1], b = pts[i]; return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }

/** The chase. Resolves when the shade driver is caught. g.world must be a Shadow City level. */
export async function shadowChase(g, L) {
  const w = g.world, P = w.layout, pts = route(P), Ls = lengths(pts);
  const car = buildCar(w.root); car.root.name = 'shadeCar';
  const black = pbr('shadeCarBody', { color: '#08060c', rough: 0.3, metal: 0.7 }), red = glowMat('shadeCarNeon', '#ff2a3a', 1.6);
  car.root.getChildMeshes().forEach(m => { if (!m.material) return; if (m.material.name === 'carBody') m.material = black; else if (m.material.name === 'carNeon') m.material = red; });
  const drv = await (async () => { try { const { makeHooded } = await import('./entities.js'); const h = makeHooded('shadeDriver', '#0a0810'); if (h && h.root) { h.root.parent = car.root; h.root.position.set(0, 0.35, -0.1); h.root.scaling.setAll(0.8); } return h; } catch (e) { return null; } })();
  let tries = 0;
  for (;;) {
    tries++; let d = 0, meter = 0, t = 0, rams = 0, lastRam = -9, result = null;
    const s0 = at(pts, Ls, 0), sp = at(pts, Ls, -14); g.player.teleport(V3(sp.x, 0, sp.z), sp.yaw);
    if (!Rewards.mounted() || Rewards.mountId !== 'neonride') { if (Rewards.mounted()) Rewards.dismount(''); Rewards.summon(g, 'neonride'); }
    d = 0; car.root.position.set(s0.x, w.groundAt(s0.x, s0.z) + 0.06, s0.z); car.root.rotation.y = s0.yaw; car.root.setEnabled(true);
    UI.toast(tries === 1 ? '🚗 Catch the shade driver! Stay on its tail or ram it.' : '🚗 Again: catch the shade driver!');
    result = await new Promise(res => {
      const fn = dt => { if (g.cut || g.paused) return; t += dt; const p = g.player.pos, cp = car.root.position; const gap = Math.hypot(p.x - cp.x, p.z - cp.z);
        const v = gap > 24 ? CH.slow : gap < 8 ? CH.fast : CH.base; d += v * dt; const q = at(pts, Ls, d); cp.x = q.x; cp.z = q.z; cp.y = w.groundAt(q.x, q.z) + 0.06; car.root.rotation.y += (((q.yaw - car.root.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, dt * 8);
        if (gap < CH.near) meter += dt; if (gap < CH.ramReach && t - lastRam > CH.ramCd && Rewards.mounted()) { lastRam = t; rams++; meter += CH.ramFill; try { FX.burst(cp.add(V3(0, 0.8, 0)), '#ff4fd8', 14, { up: 0.6 }); Audio.sfx('hit'); g.cam && g.cam.shake && g.cam.shake(0.12); } catch (e) {} }
        const pct = Math.min(100, Math.round(meter / CH.need * 100)); UI.objective(`Catch the shade driver: ${pct}% · ${Math.max(0, Math.ceil(CH.time - t))} s`, 'SHADOW CITY · THE CHASE');
        if (meter >= CH.need) { done('caught'); } else if (t >= CH.time) done('lost'); };
      const done = r => { const i = w.updaters.indexOf(fn); if (i >= 0) w.updaters.splice(i, 1); res(r); };
      w.updaters.push(fn); g._chase = { car, get meter() { return meter; }, get t() { return t; }, get rams() { return rams; }, finish: done, need: CH.need };
    });
    if (result === 'caught') break;
    UI.toast('💨 It got away. Back to the start of the road.');
  }
  g._chase = null; if (Rewards.mounted()) Rewards.dismount('');
  return { car, drv };
}

/** A rooftop slab above the arena for the duel: walkable top + parapet walls (2D collision boxes) removed by the returned cleanup. */
export function buildRooftop(w, A) {
  const s = G.scene, hh = CH.roofHalf; const gy = Math.max(...[[-hh, -hh], [hh, -hh], [-hh, hh], [hh, hh], [0, 0]].map(([dx, dz]) => w.height(A.x + dx, A.z + dz))); const top = gy + CH.roofH;
  const root = new B.TransformNode('rooftop', s); root.parent = w.root;
  const roofM = pbr('roofSlab', { color: '#2a2434', rough: 0.8 }), wallM = pbr('roofWall', { color: '#3a3248', rough: 0.85 }), neon = glowMat('roofNeon', '#ff4fd8', 1.3);
  const box = (n, m, x, y, z, bw, bh, bd) => { const b = B.MeshBuilder.CreateBox(n, { width: bw, height: bh, depth: bd }, s); b.material = m; b.parent = root; b.position.set(x, y, z); b.isPickable = false; b.receiveShadows = true; return b; };
  box('roofBlock', roofM, A.x, top - (CH.roofH + 2) / 2, A.z, hh * 2, CH.roofH + 2, hh * 2);
  for (const [dx, dz, bw, bd] of [[0, -hh, hh * 2, 0.4], [0, hh, hh * 2, 0.4], [-hh, 0, 0.4, hh * 2], [hh, 0, 0.4, hh * 2]]) { box('roofParapet', wallM, A.x + dx, top + 0.45, A.z + dz, bw, 0.9, bd); box('roofEdge', neon, A.x + dx, top + 0.93, A.z + dz, bw + 0.02, 0.05, bd + 0.02); }
  for (const [dx, dz] of [[-6, -4], [5, 6], [-4, 7]]) box('roofVent', wallM, A.x + dx, top + 0.6, A.z + dz, 1.6, 1.2, 1.6);
  const over = (x, z) => (Math.abs(x - A.x) < hh && Math.abs(z - A.z) < hh) ? top : null; w.groundOverrides.push(over);
  const walls = [w.addBox(A.x, A.z - hh, hh, 0.3), w.addBox(A.x, A.z + hh, hh, 0.3), w.addBox(A.x - hh, A.z, 0.3, hh), w.addBox(A.x + hh, A.z, 0.3, hh)];
  return { top, root, openWalls() { for (const b of walls) { const i = w.boxes.indexOf(b); if (i >= 0) w.boxes.splice(i, 1); } }, dispose() { this.openWalls(); const i = w.groundOverrides.indexOf(over); if (i >= 0) w.groundOverrides.splice(i, 1); root.dispose(false, true); } };
}
