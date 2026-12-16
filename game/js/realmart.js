// ROAD TO HER · realm art passes for the Cosmic Frontier (realm 7) and the Lost Kingdom (realm 2) (2026-12-16, Hark; owner log 158 part 2,
// WORKLIST "art pass per realm to training quality (sea, cosmic, kingdom first)"). Realm-biome levels only (the realm's own look; the
// other biomes keep biomes.js). Looks from README 5.1 / the realm table:
//  Cosmic: "Deep-space purples, nebulae, ringed planets, crystal walkways"; intro "Crystal walkways over nothing, railed in light."
//  Kingdom: "Golden-hour stone, banners, ivy, purple dusk"; "towers, ruins, climbing routes, inscriptions"; "The words he said to her
//  are carved across" the kingdom.
// GPU rules: every set is merged per material (a few draw calls), glow / flat materials only, no new textures, no lights.
// Measured on LOW (verify levels): see README row 158.
import { G, Tex, pbr, glowMat } from './gfx.js';

const B = window.BABYLON;
const merge = (list, mat, parent, name) => { if (!list.length) return null; const m = B.Mesh.MergeMeshes(list, true, true); if (!m) return null; m.name = name; m.material = mat; m.parent = parent; m.isPickable = false; m.freezeWorldMatrix(); return m; };
// points every `step` metres along each path polyline, with the left-hand normal
function along(paths, step, fn) {
  for (const poly of paths) for (let k = 0; k < poly.length - 1; k++) { const [a, b] = [poly[k], poly[k + 1]]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.5) continue;
    const dx = (b[0] - a[0]) / len, dz = (b[1] - a[1]) / len; for (let t = step * 0.5; t < len; t += step) fn(a[0] + dx * t, a[1] + dz * t, -dz, dx, Math.atan2(dx, dz)); }
}

/** Crystal walkway material for the cosmic path (pale, faintly lit from inside) */
export function cosmicPathMat() { return pbr('cosmicWalkway', { tex: Tex.stone(G.scene), uv: 1, color: '#a898e0', rough: 0.3, metal: 0.15, emissive: '#5a3ab0', ei: 0.18, clear: 0.6 }); }

export function cosmicArt(w, L, P, H, clear, r) {
  const s = G.scene, root = new B.TransformNode('cosmicArt', s); root.parent = w.root; const lite = G.P.lite;
  const near = (x, z) => clear(x, z);
  // 1. "railed in light": low glowing posts + rails along both edges of every path (the walkway itself is cosmicPathMat)
  const posts = [], rails = [], step = lite ? 4.5 : 3.5;
  along(P.paths, step, (x, z, nx, nz, yaw) => { for (const sd of [-1, 1]) { const px = x + nx * sd * 1.45, pz = z + nz * sd * 1.45; if (near(px, pz)) continue; const y = H(px, pz);
    const p = B.MeshBuilder.CreateBox('cwPost', { width: 0.09, height: 0.75, depth: 0.09 }, s); p.position.set(px, y + 0.37, pz); posts.push(p);
    const rl = B.MeshBuilder.CreateBox('cwRail', { width: 0.05, height: 0.05, depth: step * 0.98 }, s); rl.position.set(px, y + 0.72, pz); rl.rotation.y = yaw; rails.push(rl); } });
  merge(posts, pbr('cwPostM', { color: '#e8e0ff', metal: 0.6, rough: 0.3, emissive: '#9a7aff', ei: 0.4 }), root, 'cosmicPosts');
  merge(rails, glowMat('cwRailM', '#d8b8ff', 1.5), root, 'cosmicRails');
  // 2. asteroid gardens: slow-turning rocks floating beside and above the walkways
  const rockM = pbr('cosmicRock', { color: '#4a3a6a', rough: 0.85, emissive: '#2a1a4a', ei: 0.3 }); const rocks = [];
  for (let k = 0, t = 0; k < (lite ? 18 : 30) && t < 400; t++) { const x = (r() - 0.5) * 150, z = -10 + r() * 200; if (near(x, z)) continue; const sz = 0.6 + r() * 2.6;
    const m = B.MeshBuilder.CreateIcoSphere('asteroid', { radius: sz, subdivisions: 1, flat: true }, s); m.scaling.set(1, 0.6 + r() * 0.5, 0.8 + r() * 0.4); m.rotation.set(r() * 3, r() * 3, r() * 3); m.position.set(x, H(x, z) + 6 + r() * 16, z); rocks.push(m); k++; }
  const rockMesh = merge(rocks, rockM, root, 'asteroids'); if (rockMesh) { rockMesh.unfreezeWorldMatrix(); w.updaters && w.updaters.push(dt => { rockMesh.rotation.y += dt * 0.01; }); }
  // 3. ringed moons nearer the horizon + a brighter main planet glow (the big planet read as a black disc on LOW)
  s.meshes.filter(m => m.name === 'planet' && m.material).forEach(m => { m.applyFog = false; if (m.material.emissiveIntensity != null) m.material.emissiveIntensity = 0.7; });
  const moons = [['#ffb8e8', 14, -90, 30, 210], ['#8ad8ff', 9, 110, 22, 190]];
  for (const [c, d, x, y, z] of moons) { const m = B.MeshBuilder.CreateSphere('cosmicMoon', { diameter: d, segments: 12 }, s); m.parent = root; m.position.set(x, y, z); m.material = glowMat('cosmicMoonM' + c, c, 0.9); m.isPickable = false;
    const ring = B.MeshBuilder.CreateTorus('cosmicMoonRing', { diameter: d * 1.9, thickness: d * 0.06, tessellation: 32 }, s); ring.parent = m; ring.rotation.x = 1.25; ring.scaling.y = 0.12; ring.material = glowMat('cosmicMoonRingM' + c, '#fff0fa', 0.7, 0.55); ring.isPickable = false; }
  // 4. nebula veils: large soft additive planes low in the sky, facing the play space
  const veilCols = ['#8a4aff', '#ff6ad8', '#4ab0ff', '#b46aff'];
  veilCols.forEach((c, k) => { const m = B.MeshBuilder.CreateDisc('nebulaVeil', { radius: 60 + k * 12, tessellation: 24 }, s); m.parent = root; m.position.set((k - 1.5) * 90, 40 + k * 8, 300 + k * 15); m.scaling.y = 0.45;
    const mt = glowMat('nebulaVeilM' + k, c, 0.55, 0.14); mt.alphaMode = B.Engine.ALPHA_ADD; mt.disableDepthWrite = true; mt.backFaceCulling = false; mt.fogEnabled = false; m.material = mt; m.isPickable = false; });
  // 5. light beacons at the hub and the exit (the realm's "Beacon" / "Observatory" places)
  const beac = []; for (const p of [P.hub, P.exit, P.rest].filter(Boolean)) { const y = H(p.x, p.z); const b = B.MeshBuilder.CreateCylinder('cosmicBeacon', { height: 14, diameterTop: 0.15, diameterBottom: 0.9, tessellation: 8 }, s); b.position.set(p.x + 3.2, y + 7, p.z + 2); beac.push(b); }
  merge(beac, glowMat('cosmicBeaconM', '#e0c8ff', 1.2, 0.6), root, 'cosmicBeacons');
  return root;
}

export function kingdomArt(w, L, P, H, clear, r) {
  const s = G.scene, root = new B.TransformNode('kingdomArt', s); root.parent = w.root; const lite = G.P.lite;
  const stone = pbr('kgStone', { color: '#e6cfa6', rough: 0.88 }); const dark = pbr('kgStoneDark', { color: '#9a8468', rough: 0.9 });
  const banner = pbr('kgBanner', { color: '#6a1434', rough: 0.85, backface: false }); const gold = pbr('kgGold', { color: '#e0b860', metal: 0.8, rough: 0.35 });
  const ivyM = pbr('kgIvy', { color: '#4a7a3a', rough: 0.9, backface: false });
  // 1. stone kerbs along the roads (golden-hour stone): low blocks on both edges, gaps at random so it reads as old
  const kerb = []; along(P.paths, 1.6, (x, z, nx, nz, yaw) => { if (r() < 0.18) return; for (const sd of [-1, 1]) { const px = x + nx * sd * 1.35, pz = z + nz * sd * 1.35; if (clear(px, pz)) continue;
    const b = B.MeshBuilder.CreateBox('kerb', { width: 0.32, height: 0.22, depth: 1.4 }, s); b.position.set(px, H(px, pz) + 0.06, pz); b.rotation.y = yaw + (r() - 0.5) * 0.08; kerb.push(b); } });
  merge(kerb, dark, root, 'kingdomKerbs');
  // 2. gate arches over the road: at the start of the main road, at the rest stop and before the exit; banners hang from each
  const arch = [], bans = [], trim = [];
  const gateAt = (x, z, yaw) => { const y = H(x, z), c = Math.cos(yaw), sn = Math.sin(yaw); const at = (dx, dy, dz) => [x + dx * c + dz * sn, y + dy, z - dx * sn + dz * c];
    for (const sd of [-1, 1]) { const p = B.MeshBuilder.CreateBox('gatePier', { width: 1.1, height: 5.2, depth: 1.1 }, s); p.position.set(...at(sd * 2.4, 2.6, 0)); p.rotation.y = yaw; arch.push(p); w.addCircle(...[at(sd * 2.4, 0, 0)].map(q => [q[0], q[2]])[0], 0.7);
      const bn = B.MeshBuilder.CreatePlane('gateBanner', { width: 0.8, height: 2.4, sideOrientation: B.Mesh.DOUBLESIDE }, s); bn.position.set(...at(sd * 2.4, 3.2, -0.58)); bn.rotation.y = yaw; bans.push(bn);
      const cap = B.MeshBuilder.CreateBox('gateCap', { width: 1.3, height: 0.25, depth: 1.3 }, s); cap.position.set(...at(sd * 2.4, 5.3, 0)); cap.rotation.y = yaw; trim.push(cap); }
    const top = B.MeshBuilder.CreateBox('gateLintel', { width: 6.0, height: 0.9, depth: 1.2 }, s); top.position.set(...at(0, 5.6, 0)); top.rotation.y = yaw; arch.push(top);
    const crest = B.MeshBuilder.CreateBox('gateCrest', { width: 1.0, height: 0.8, depth: 0.2 }, s); crest.position.set(...at(0, 6.4, -0.5)); crest.rotation.y = yaw; crest.rotation.z = Math.PI / 4; trim.push(crest); };
  const yawOf = (poly, i) => { const a = poly[i], b = poly[i + 1] || poly[i]; return Math.atan2(b[0] - a[0], b[1] - a[1]); };
  const main = P.paths[0]; if (main && main.length > 1) gateAt(main[1][0] * 0.6 + main[0][0] * 0.4, main[1][1] * 0.6 + main[0][1] * 0.4, yawOf(main, 0));
  const p3 = P.paths[3]; if (p3 && p3.length > 2) { gateAt(p3[1][0], p3[1][1], yawOf(p3, 1)); const n = p3.length; gateAt((p3[n - 2][0] + p3[n - 1][0]) / 2, (p3[n - 2][1] + p3[n - 1][1]) / 2, yawOf(p3, n - 2)); }
  merge(arch, stone, root, 'kingdomGates'); merge(bans, banner, root, 'kingdomGateBanners'); merge(trim, gold, root, 'kingdomGateTrim');
  // 3. inscription stones beside the road: the words carved into the kingdom, lines glowing faintly
  const steles = [], runes = []; let placed = 0;
  along(P.paths, 22, (x, z, nx, nz, yaw) => { if (placed >= (lite ? 6 : 9) || r() < 0.35) return; const sd = r() < 0.5 ? -1 : 1, px = x + nx * sd * 2.6, pz = z + nz * sd * 2.6; if (clear(px, pz)) return; const y = H(px, pz);
    const st = B.MeshBuilder.CreateBox('stele', { width: 1.2, height: 2.0, depth: 0.35 }, s); st.position.set(px, y + 0.95, pz); st.rotation.y = yaw + Math.PI / 2 * sd; steles.push(st); w.addCircle(px, pz, 0.6);
    for (let k = 0; k < 4; k++) { const ln = B.MeshBuilder.CreatePlane('rune', { width: 0.55 + r() * 0.35, height: 0.06 }, s); const off = new B.Vector3(0, 0.45 - k * 0.24, -0.19 * -sd); const rot = B.Matrix.RotationY(st.rotation.y); const o = B.Vector3.TransformCoordinates(off, rot);
      ln.position.set(px + o.x, y + 0.95 + o.y, pz + o.z); ln.rotation.y = st.rotation.y + (sd > 0 ? Math.PI : 0); runes.push(ln); } placed++; });
  merge(steles, stone, root, 'kingdomSteles'); merge(runes, glowMat('kgRune', '#ffd890', 1.4), root, 'kingdomRunes');
  // 4. ivy on the ruined walls and towers kitProps built (flat climbing sheets on their faces)
  const ivy = []; s.meshes.filter(m => (m.name === 'ruinWall' || m.name === 'tower') && m.parent && m.parent.parent === w.root).slice(0, lite ? 12 : 20).forEach(m => { m.computeWorldMatrix(true); m.refreshBoundingInfo(); const bb = m.getBoundingInfo().boundingBox; const ext = bb.extendSizeWorld;
    const p = B.MeshBuilder.CreatePlane('ivy', { width: Math.min(3, ext.x * 1.6), height: Math.min(4, ext.y * 1.3), sideOrientation: B.Mesh.DOUBLESIDE }, s); p.position.copyFrom(bb.centerWorld); p.position.y -= ext.y * 0.25; p.rotation.y = m.rotation.y; p.translate(B.Axis.Z, -(m.name === 'tower' ? 1.62 : 0.42), B.Space.LOCAL); ivy.push(p); });
  merge(ivy, ivyM, root, 'kingdomIvy');
  // 5. braziers along the main road (warm points for the purple dusk)
  const braz = [], fire = []; let bk = 0; along([P.paths[3] || []], 18, (x, z, nx, nz) => { const px = x + nx * 1.9, pz = z + nz * 1.9; if (clear(px, pz) || bk++ > 10) return; const y = H(px, pz);
    const b = B.MeshBuilder.CreateCylinder('brazier', { height: 1.0, diameterTop: 0.6, diameterBottom: 0.25, tessellation: 8 }, s); b.position.set(px, y + 0.5, pz); braz.push(b);
    const f = B.MeshBuilder.CreateSphere('brazierFire', { diameter: 0.42, segments: 5 }, s); f.position.set(px, y + 1.12, pz); fire.push(f); w.addCircle(px, pz, 0.35); });
  merge(braz, pbr('kgIron', { color: '#2e2620', metal: 0.7, rough: 0.5 }), root, 'kingdomBraziers'); merge(fire, glowMat('kgFire', '#ffb04a', 1.8), root, 'kingdomFires');
  return root;
}
