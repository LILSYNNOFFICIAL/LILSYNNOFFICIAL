// ROAD TO HER: Skybound Isles (realm 3, Levels 83-123) gliding + air currents. Built 2026-12-13 by Hark (WORKLIST "NEXT (Hark pick
// 2026-12-09)" part 2; README owner log 151). Every number and name here is PROPOSED for the owner to rename / retune.
// - Glide: in the air on a Skybound level, HOLD Jump (after the jump / double jump, or while falling) and a pink sky canopy opens: he
//   sinks slowly (GLIDE.sink m/s) and travels faster (GLIDE.speed). Let go to drop. Touch: hold the JUMP button. Pad: hold A.
// - Air currents: soft glowing columns beside the paths; glide into one and it lifts you (GLIDE.lift m/s) up to its top. Two of them
//   carry you to small floating islands with a Sky Feather on top (+SYN once per save). The path never needs gliding: every goal stays
//   on the ground (README rule: not a platformer, jumps only open optional routes).
// - Code in player.js stays small: it reads w.glide (this file) and GLIDE; no second movement system. Drawn with one canopy mesh on the
//   player, one column mesh + one island mesh as thin instances (no textures, no lights).
import { G, pbr, glowMat } from './gfx.js';
import { FX } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const GLIDE = { sink: 2.2, speed: 8.5, lift: 6.5, colR: 2.6, colH: 15, islandUp: 12, featherSyn: 3 };   // PROPOSED

function thin(mesh, mats) { const buf = new Float32Array(mats.length * 16); mats.forEach((m, i) => m.copyToArray(buf, i * 16)); mesh.thinInstanceSetBuffer('matrix', buf, 16, true); mesh.isPickable = false; mesh.thinInstanceRefreshBoundingInfo(false); return mesh; }

// set up gliding on a Skybound level: P = layout, H = ground height, r = level rng
export function buildSkybound(game, w, L, P, H, r) {
  const s = G.scene, S = game.s; S.flags = S.flags || {};
  const cols = [];
  // air currents: every ~38 m along each path, 3.5 m to one side, alternating sides (never on the path itself)
  P.paths.forEach((poly, pi) => { let acc = 12 + pi * 7, side = pi % 2 ? 1 : -1;
    for (let k = 0; k < poly.length - 1; k++) { const a = poly[k], b = poly[k + 1]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = -(b[1] - a[1]) / (len || 1), nz = (b[0] - a[0]) / (len || 1);
      for (let t = acc; t < len; t += 38) { const x = a[0] + (b[0] - a[0]) * t / len + nx * side * 4.2, z = a[1] + (b[1] - a[1]) * t / len + nz * side * 4.2; side = -side;
        if (Math.hypot(x - P.exit.x, z - P.exit.z) < 8 || Math.hypot(x - P.rest.x, z - P.rest.z) < 9 || Math.hypot(x, z) < 6 || (L.kind !== 'level' && Math.hypot(x - P.arena.x, z - P.arena.z) < 20)) continue;
        if (cols.some(c => Math.hypot(c.x - x, c.z - z) < 20)) continue; const y0 = H(x, z); cols.push({ x, z, y0, top: y0 + GLIDE.colH, r: GLIDE.colR }); }
      acc = Math.max(0, acc - len); } });
  // two floating islands, each beside the top of an air current (the 2nd and the 2nd-to-last), a Sky Feather on each
  const islands = [];
  const pick = cols.length >= 4 ? [cols[1], cols[cols.length - 2]] : cols.slice(0, 2);
  pick.forEach((c, k) => { const dp = w._dp || (() => 99); let ang = r() * Math.PI * 2, best = -1, ba = ang;   /* the island goes on the side away from the path (an island top over the path lifted the path 12 m: levels.mjs maxPathStep) */
    for (let i = 0; i < 12; i++) { const a = ang + i * Math.PI / 6, d = dp(c.x + Math.cos(a) * 5.5, c.z + Math.sin(a) * 5.5); if (d > best) { best = d; ba = a; } } ang = ba;
    const x = c.x + Math.cos(ang) * 5.5, z = c.z + Math.sin(ang) * 5.5, top = c.y0 + GLIDE.islandUp;
    islands.push({ x, z, top, rad: 3.2, key: 'skyFeather' + L.n + '_' + k }); w.addCircle(x, z, 3.2, top); });
  // draw: column (additive, fog-free-ish soft glow), rings inside it, islands (rock cone + grass cap), feathers
  const colM = new B.StandardMaterial('skyColM', s); colM.disableLighting = true; colM.emissiveColor = B.Color3.FromHexString('#cfe8ff'); colM.alpha = 0.16; colM.alphaMode = B.Engine.ALPHA_ADD; colM.backFaceCulling = false;
  const col = B.MeshBuilder.CreateCylinder('skyCurrent', { height: 1, diameter: 1, tessellation: 12, cap: B.Mesh.NO_CAP }, s); col.material = colM; col.parent = w.root;
  thin(col, cols.map(c => B.Matrix.Compose(V3(c.r * 2, GLIDE.colH, c.r * 2), B.Quaternion.Identity(), V3(c.x, c.y0 + GLIDE.colH / 2, c.z))));
  const ring = B.MeshBuilder.CreateTorus('skyCurrentRing', { diameter: 1, thickness: 0.04, tessellation: 10 }, s); ring.material = glowMat('skyRingM', '#ffffff', 1.1); ring.parent = w.root;
  const ringMats = []; for (const c of cols) for (let k = 0; k < 4; k++) ringMats.push(B.Matrix.Compose(V3(c.r * 1.9, 1, c.r * 1.9), B.Quaternion.Identity(), V3(c.x, c.y0 + 1 + k * GLIDE.colH / 4, c.z)));
  if (ringMats.length) { const rbuf = thin(ring, ringMats); const base = ringMats.map(m => m.m[13]); let acc = 0;
    w.updaters.push(dt => { acc += dt; if (acc < 0.066) return; const t = performance.now() / 1000; acc = 0; const b = ring._thinInstanceDataStorage.matrixData;   /* rings drift up the column, 15 Hz */
      for (let i = 0; i < base.length; i++) { const c = cols[(i / 4) | 0]; b[i * 16 + 13] = c.y0 + 1 + ((base[i] - c.y0 - 1 + t * 2.4) % GLIDE.colH); } ring.thinInstanceBufferUpdated('matrix'); }); }
  else ring.dispose();
  if (islands.length) {
    const rock = B.MeshBuilder.CreateCylinder('skyIsle', { height: 1, diameterTop: 1, diameterBottom: 0.15, tessellation: 9 }, s); rock.material = pbr('lvIslandRock'); rock.parent = w.root;
    thin(rock, islands.map(i => B.Matrix.Compose(V3(i.rad * 2, 3.2, i.rad * 2), B.Quaternion.Identity(), V3(i.x, i.top - 1.6, i.z))));
    const cap = B.MeshBuilder.CreateCylinder('skyIsleTop', { height: 0.4, diameter: 1, tessellation: 9 }, s); cap.material = pbr('lvIslandTop'); cap.parent = w.root;
    thin(cap, islands.map(i => B.Matrix.Compose(V3(i.rad * 2.05, 1, i.rad * 2.05), B.Quaternion.Identity(), V3(i.x, i.top - 0.2, i.z))));
    for (const i of islands) { i.got = !!S.flags[i.key]; const f = B.MeshBuilder.CreatePlane('skyFeather', { width: 0.35, height: 0.9, sideOrientation: B.Mesh.DOUBLESIDE }, s);
      f.material = glowMat('skyFeatherM', '#ffd6f0', 1.6); f.parent = w.root; f.position.set(i.x, i.top + 1.1, i.z); f.rotation.z = 0.4; f.isPickable = false; f.metadata = { dynamic: true }; i.mesh = f; if (i.got) f.setEnabled(false); }
    w.updaters.push((dt) => { const p = game.player && game.player.pos; for (const i of islands) { if (i.got) continue; i.mesh.rotation.y += dt * 1.5;
      if (p && Math.hypot(p.x - i.x, p.z - i.z) < 1.4 && Math.abs(p.y - i.top) < 1.6) { i.got = true; S.flags[i.key] = 1; i.mesh.setEnabled(false); S.syn += GLIDE.featherSyn;
        try { Audio.sfx('coin'); FX.burst(i.mesh.position.clone(), '#ffd6f0', 16, { up: 1 }); FX.floatText('+' + GLIDE.featherSyn + ' SYN', i.mesh.position, 'gold'); } catch (e) {}
        UI.toast(`Sky Feather: +${GLIDE.featherSyn} SYN (${islands.filter(q => q.got).length}/${islands.length})`); game.save && game.save(); } } });
  }
  w.glide = { cols, islands, at(x, z, y) { for (const c of cols) if (y < c.top + 0.5 && y > c.y0 - 1 && (x - c.x) * (x - c.x) + (z - c.z) * (z - c.z) < c.r * c.r) return c; return null; } };
  let told = !!S.flags.skyGlideTip; if (!told) w.updaters.push(() => { if (told || !game.player || game.player.onGround) return; told = true; S.flags.skyGlideTip = 1; UI.toast('Skybound: hold Jump in the air to glide. Glide into a glowing air current to rise.', 4200); });
  return w.glide;
}

// the canopy over his head while gliding (one mesh, made once per player)
export function glideCanopy(player) {
  if (player._canopy) return player._canopy; const s = G.scene;
  const m = B.MeshBuilder.CreateCylinder('skyCanopy', { height: 2.6, diameter: 2.2, tessellation: 14, arc: 0.5, cap: B.Mesh.NO_CAP, sideOrientation: B.Mesh.DOUBLESIDE }, s);
  m.rotation.z = Math.PI / 2; m.rotation.y = Math.PI / 2; m.scaling.y = 0.55; m.bakeCurrentTransformIntoVertices();
  m.material = pbr('skyCanopyM', { color: '#ff7ad8', rough: 0.6, emissive: '#ff4fd8', ei: 0.35, backface: false }); m.isPickable = false; m.setEnabled(false);
  player._canopy = m; return m;
}
