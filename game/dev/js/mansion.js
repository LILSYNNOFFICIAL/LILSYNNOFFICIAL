// Level 0: SYNN MANOR (name PROPOSED), the mansion half of the training house. Built 2026-12-12 by Hark.
// Owner 5:40 AM PT: "house needs to be bigger and be redesigned as an actual house in training - i want it to be as large as laura
// crofts mansion in tomb raider with hidden stuff and unlockables"; 5:41 AM rewards = "gear, mount, one attack that is psychic power
// which drains hp and mp from target"; 5:43 AM "the more grand fantasia style stuff we add in, the better".
// The farmhouse (meadow-house.js + its 9 secret rooms in meadow-rooms.js) stays exactly where the prologue cutscene and every
// lesson mark expect it; its back-right window became a doorway to a glass gallery that leads into this manor behind it.
// 44 x 38 m, two storeys + attic + basement vault, 16 rooms (all names PROPOSED):
//   ground  Grand Foyer (double stair, gallery landing) · Library · Music Salon · Training Hall · Kitchen & Dining · Indoor Pool
//   upper   Master Bedroom · Guest Bedroom · Star Bedroom · Trophy Gallery · Sun Room
//   secret  Hidden Study (pull the silver book) · Mirror Closet (shift the weight rack) · Vault (poke the salon embers: the hearth
//           floor is a lift) · Moon Grotto (press the glowing tile at the bottom of the pool) · Attic (pull the cord in the master bedroom)
// Collectibles: 10 Star Notes. Rewards go out ONLY through g.emit('unlock', { kind, id }) (js/rewards.js of the rewards worker
// owns what they do; ids match its rewards-data.js). Found secrets / notes / claimed rewards: s.manor in the save.
// Performance: every static box is written straight into per-(room, material) vertex buffers (no per-prop meshes, nothing to merge
// later), vertex colours instead of extra materials, interiors render only while LIL SYNN is inside and on that storey.
import { G, Tex, pbr, glowMat } from './gfx.js';
import { wallLight } from './lighting.js';
import { makeChest, FX } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

// world origin of the manor (front wall centre); local x = world x - O.x, local z = world z - O.z (front wall z = 0, back z = -38)
export const MANOR = { x: 6.4, z: -46, W: 44, D: 38, FL: 0.37, U: 4.57, RF: 8.77, VY: -3.6, POOL_SURF: 0.12, POOL_FLOOR: -2.6 };
const { FL, U, RF, VY } = MANOR; const X0 = -22, X1 = 22, Z0 = -38, Z1 = 0;
// footprint (world) the meadow keeps clear of trees / grass: manor + grotto + gallery
export const manorClear = (x, z) => x > MANOR.x - 26 && x < MANOR.x + 26 && z > MANOR.z - 48 && z < -33;
// rewards (ids = js/rewards-data.js, rewards worker; names PROPOSED there)
export const MANOR_REWARDS = {
  bassline: { kind: 'gear', name: 'Bassline Coat', where: 'study' },
  reverbcrown: { kind: 'gear', name: 'Reverb Crown', where: 'attic' },
  fadergloves: { kind: 'gear', name: 'Fader Gloves', where: 'closet' },
  tempokicks: { kind: 'gear', name: 'Tempo Kicks', where: 'vault' },
  soulsiphon: { kind: 'skill', name: 'Soul Siphon', where: 'vault' },
  wooferglider: { kind: 'mount', name: 'Woofer Glider', where: 'grotto' },
  encorehalo: { kind: 'costume', name: 'Encore Halo', where: '5 Star Notes' },
  metronome: { kind: 'gear', name: 'Metronome Charm', where: 'all 10 Star Notes' },
};
export const MANOR_SECRETS = ['bookcase', 'rack', 'hearth', 'poolgate', 'attic'];
export const NOTE_GOALS = { encorehalo: 5, metronome: 10 };
// Star Notes (local x, y, z); none sits on a walking line through a doorway
export const NOTES = [
  [0, U + 1.1, -14.2], [-14.5, FL + 1.3, -8], [11, FL + 1.5, -13.4], [-12, FL + 1.1, -27], [0, FL + 1.5, -36.6],
  [10.5, -1.9, -31], [-19.5, U + 1.2, -3.2], [19.5, U + 1.2, -3.2], [-20.5, U + 1.2, -35.5], [-9.5, RF + 1.0, -3],
];
const ROOM_DEF = { // [x0, x1, y0, y1, z0, z1], storeys it is seen from (b basement, g ground, u upper, a attic), secret door
  foyer: [[-7, 7, FL, RF, -16, 0], 'gu'], library: [[-22, -7, FL, U, -16, 0], 'g'], music: [[7, 22, FL, U, -16, 0], 'gb'],
  gym: [[-22, -6, FL, U, -38, -16], 'g'], dining: [[-6, 6, FL, U, -38, -16], 'g'], pool: [[6, 22, VY, RF, -38, -16], 'gu'],
  master: [[-22, -7, U, RF, -16, 0], 'ua'], guest: [[7, 22, U, RF, -16, 0], 'u'], star: [[-22, -14, U, RF, -38, -16], 'u'],
  trophy: [[-14, -6, U, RF, -38, -16], 'u'], sun: [[-6, 6, U, RF, -38, -16], 'u'],
  study: [[-22, -17, FL, U, -21.2, -16], 'g', 'bookcase'], closet: [[-22, -19, FL, U, -38, -33.8], 'g', 'rack'],
  vault: [[13.4, 22, VY, FL, -14.2, -1.8], 'gb', 'hearth'], grotto: [[16.2, 22.3, FL - 0.3, U, -44.3, -37.8], 'g', 'poolgate'],
  attic: [[-22, -7, RF, RF + 4.5, -16, 0], 'ua', 'attic'],
};
export const ROOM_TITLES = { foyer: 'the Grand Foyer', library: 'the Library', music: 'the Music Salon', gym: 'the Training Hall', dining: 'the Kitchen & Dining Room', pool: 'the Indoor Pool',
  master: 'the Master Bedroom', guest: 'the Guest Bedroom', star: 'the Star Bedroom', trophy: 'the Trophy Gallery', sun: 'the Sun Room',
  study: 'the Hidden Study', closet: 'the Mirror Closet', vault: 'the Vault', grotto: 'the Moon Grotto', attic: 'the Attic' };
// the hearth lift (salon fireplace on the east wall) and the pool / ladder geometry
const LIFT = { x0: 20.65, x1: 21.85, z0: -8.9, z1: -7.1, top: FL + 0.12, bot: VY };
const POOL = { x0: 9, x1: 19.5, z0: -35.2, z1: -19.5 }; const SWITCH = { x: 17.6, z: -33.6 };
const LADDER = { x0: -12.6, x1: -11.4, zLow: -5.0, zHigh: -9.6, hole: [-12.75, -11.25, -10.1, -7.3] };
const STAIRS = [{ x0: -6.85, x1: -5.2 }, { x0: 5.2, x1: 6.85 }]; const ST_Z0 = -1.7, ST_Z1 = -12.2; // flights rise toward -z

export function buildManor(w) {
  const s = G.scene; const O = V3(MANOR.x, 0, MANOR.z);
  const M = new B.TransformNode('manor', s); M.parent = w.root; M.position.copyFrom(O);
  const rnd = mulberry(1212);
  // ---------- materials: house materials reused (cached by name), few new ones ----------
  const MT = {
    plaster: pbr('manorPlaster', { color: '#ffffff', rough: 0.9 }),            // vertex-coloured walls (each room its own tint)
    vc: pbr('roomVC', { color: '#ffffff', rough: 0.75 }),                      // vertex-coloured props (same material as meadow-rooms)
    floor: pbr('floorMat'), stone: pbr('rockMat'), trim: pbr('houseTrim'), roof: pbr('roofMat'), dark: pbr('houseWoodDark'),
    marble: pbr('manorMarble', { color: '#e9e2da', rough: 0.25 }), gold: pbr('goldRec', { color: '#e6c25a', metal: 1, rough: 0.25 }),
    water: pbr('manorWater', { color: '#2a9cc0', rough: 0.05, alpha: 0.55, emissive: '#0b4a66', ei: 0.45 }),
    warm: glowMat('roomWarm', '#ffb45a', 2.2), win: glowMat('manorWindow', '#ffe2b0', 1.05), purple: glowMat('roomNeon', '#c04dff', 2.2),
    cyan: glowMat('manorCyan', '#5ef2ff', 2.0), ember: glowMat('roomEmber', '#ff7a2a', 2.4), star: glowMat('manorStar', '#ffd84d', 2.4),
  };
  // ---------- geometry buckets: group -> material -> buffers ----------
  const buckets = new Map();
  const bucket = (group, mat, cam) => { const k = group + '|' + mat.uniqueId + (cam ? '|k' : ''); let b = buckets.get(k); if (!b) { b = { group, mat, cam, p: [], n: [], u: [], c: [], i: [] }; buckets.set(k, b); } return b; };
  const hexC = {}; const col3 = (h) => hexC[h] || (hexC[h] = B.Color3.FromHexString(h));
  // axis-aligned (optionally rotated) box written into a bucket; UVs are world-scaled (tile m per repeat)
  // lighting pass 2026-12-12: soft contact shadow / bounce gradient baked into the vertex colours (lighting.js wallLight); glow + water skipped
  const NOBAKE = new Set([MT.win, MT.warm, MT.purple, MT.cyan, MT.ember, MT.star, MT.water, MT.gold]); const SH = U - FL;
  const bakeFloor = (y) => (y >= RF - 0.05 ? RF : y >= U - 0.05 ? U : y >= FL - 0.05 ? FL : VY);
  function quadFace(b, pts, nrm, uvs, c) {
    const bake = !NOBAKE.has(b.mat); const fl = bake ? bakeFloor(Math.min(pts[0][1], pts[1][1], pts[2][1], pts[3][1]) + 0.05) : 0;
    const base = b.p.length / 3; for (let k = 0; k < 4; k++) { b.p.push(pts[k][0], pts[k][1], pts[k][2]); b.n.push(nrm[0], nrm[1], nrm[2]); b.u.push(uvs[k][0], uvs[k][1]);
      if (bake) { const m = wallLight(pts[k][1] - fl, SH, nrm[1]); b.c.push(c.r * m[0], c.g * m[1], c.b * m[2], 1); } else b.c.push(c.r, c.g, c.b, 1); }
    const e1 = sub(pts[1], pts[0]), e2 = sub(pts[2], pts[0]); const cr = cross(e1, e2); const flip = dot(cr, nrm) > 0; // Babylon's front face = the opposite winding
    if (flip) b.i.push(base, base + 2, base + 1, base, base + 3, base + 2); else b.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  function box(group, mat, x0, x1, y0, y1, z0, z1, o = {}) {
    const b = bucket(group, mat, !!o.cam); const c = col3(o.col || '#ffffff'); const T = o.tile || 1.6; const lo = [x0, y0, z0], hi = [x1, y1, z1];
    const rot = o.rx || o.ry || o.rz; const ctr = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
    const tf = (q) => { if (!rot) return q; let v = [q[0] - ctr[0], q[1] - ctr[1], q[2] - ctr[2]]; if (o.rx) v = rotX(v, o.rx); if (o.rz) v = rotZ(v, o.rz); if (o.ry) v = rotY(v, o.ry); return [v[0] + ctr[0], v[1] + ctr[1], v[2] + ctr[2]]; };
    const tn = (n) => { if (!rot) return n; let v = n; if (o.rx) v = rotX(v, o.rx); if (o.rz) v = rotZ(v, o.rz); if (o.ry) v = rotY(v, o.ry); return v; };
    for (let a = 0; a < 3; a++) for (const sg of [1, -1]) { if (o.skip && o.skip.includes((sg > 0 ? '+' : '-') + 'xyz'[a])) continue;
      const bb = (a + 1) % 3, cc = (a + 2) % 3; const pts = [], uvs = [];
      for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = [0, 0, 0]; q[a] = sg > 0 ? hi[a] : lo[a]; q[bb] = i ? hi[bb] : lo[bb]; q[cc] = j ? hi[cc] : lo[cc];
        uvs.push([(a === 1 ? q[0] : bb === 1 ? q[cc] : q[bb]) / T, (a === 1 ? q[2] : q[1]) / T]); pts.push(tf(q)); }
      const nrm = [0, 0, 0]; nrm[a] = sg; quadFace(b, pts, tn(nrm), uvs, c); }
  }
  // n-gon prism along y (columns, drums, lamps)
  function cyl(group, mat, x, z, y0, y1, r, o = {}) {
    const b = bucket(group, mat, !!o.cam); const c = col3(o.col || '#ffffff'); const n = o.n || 8; const r1 = o.r1 ?? r;
    for (let k = 0; k < n; k++) { const a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, am = (a0 + a1) / 2;
      const p = [[x + Math.cos(a0) * r, y0, z + Math.sin(a0) * r], [x + Math.cos(a1) * r, y0, z + Math.sin(a1) * r], [x + Math.cos(a1) * r1, y1, z + Math.sin(a1) * r1], [x + Math.cos(a0) * r1, y1, z + Math.sin(a0) * r1]];
      quadFace(b, p, [Math.cos(am), 0, Math.sin(am)], [[k / n, 0], [(k + 1) / n, 0], [(k + 1) / n, 1], [k / n, 1]], c);
      if (!o.open) { quadFace(b, [[x, y1, z], [x, y1, z], p[2], p[3]], [0, 1, 0], [[0, 0], [0, 0], [1, 0], [1, 1]], c); quadFace(b, [[x, y0, z], [x, y0, z], p[1], p[0]], [0, -1, 0], [[0, 0], [0, 0], [1, 0], [1, 1]], c); } }
  }
  // ---------- colliders + floors (local coords -> world) ----------
  const colBox = (x0, x1, z0, z1, bottom = null, top = null) => { const c = w.addBox(O.x + (x0 + x1) / 2, O.z + (z0 + z1) / 2, Math.abs(x1 - x0) / 2, Math.abs(z1 - z0) / 2); if (bottom != null) c.bottom = bottom; if (top != null) c.top = top; return c; };
  const unbox = (b) => { const i = w.boxes.indexOf(b); if (i >= 0) w.boxes.splice(i, 1); };
  const inR = (lx, lz, r) => lx > r[0] && lx < r[1] && lz > r[2] && lz < r[3];
  // walls: along x at z (axis 'x') or along z at x (axis 'z'); ops [a0, a1, b0, b1, 'door' | 'win' | 'gap']
  function wall(group, axis, fixed, A0, A1, y0, y1, ops = [], o = {}) {
    const t = o.t || 0.3, mat = o.mat || MT.plaster; const cuts = [A0, A1]; for (const q of ops) cuts.push(q[0], q[1]); const cs = [...new Set(cuts)].sort((p, q) => p - q);
    for (let i = 0; i < cs.length - 1; i++) { const a0 = cs[i], a1 = cs[i + 1]; if (a1 - a0 < 0.01) continue; const am = (a0 + a1) / 2;
      const holes = ops.filter(q => q[0] <= am && q[1] >= am).map(q => [q[2], q[3]]).sort((p, q) => p[0] - q[0]);
      let y = y0; const spans = []; for (const [h0, h1] of holes) { if (h0 > y) spans.push([y, h0]); y = Math.max(y, h1); } if (y < y1) spans.push([y, y1]);
      for (const [b0, b1] of spans) { if (axis === 'x') box(group, mat, a0, a1, b0, b1, fixed - t / 2, fixed + t / 2, { cam: true, col: o.col, tile: o.tile }); else box(group, mat, fixed - t / 2, fixed + t / 2, b0, b1, a0, a1, { cam: true, col: o.col, tile: o.tile }); }
      const door = holes.some(([h0]) => h0 <= y0 + 0.15);
      if (!door && !o.noCol) { if (axis === 'x') colBox(a0, a1, fixed - 0.2, fixed + 0.2, o.bottom ?? y0 - 0.3, o.top ?? y1); else colBox(fixed - 0.2, fixed + 0.2, a0, a1, o.bottom ?? y0 - 0.3, o.top ?? y1); } }
    for (const q of ops) if (q[4] === 'win') { const pg = o.paneGroup || 'shell'; if (axis === 'x') box(pg, MT.win, q[0], q[1], q[2], q[3], fixed - t / 2 - 0.02, fixed + t / 2 + 0.02, { skip: ['+x', '-x', '+y', '-y'] }); else box(pg, MT.win, fixed - t / 2 - 0.02, fixed + t / 2 + 0.02, q[2], q[3], q[0], q[1], { skip: ['+z', '-z', '+y', '-y'] });
      // frame + sill
      if (axis === 'x') { box(pg, MT.trim, q[0] - 0.08, q[1] + 0.08, q[2] - 0.12, q[2], fixed - t / 2 - 0.1, fixed + t / 2 + 0.1); box(pg, MT.trim, (q[0] + q[1]) / 2 - 0.04, (q[0] + q[1]) / 2 + 0.04, q[2], q[3], fixed - t / 2 - 0.04, fixed + t / 2 + 0.04); }
      else { box(pg, MT.trim, fixed - t / 2 - 0.1, fixed + t / 2 + 0.1, q[2] - 0.12, q[2], q[0] - 0.08, q[1] + 0.08); box(pg, MT.trim, fixed - t / 2 - 0.04, fixed + t / 2 + 0.04, q[2], q[3], (q[0] + q[1]) / 2 - 0.04, (q[0] + q[1]) / 2 + 0.04); } }
  }
  const slab = (group, mat, x0, x1, z0, z1, y, th = 0.25, o = {}) => box(group, mat, x0, x1, y - th, y, z0, z1, Object.assign({ cam: true, tile: 2 }, o));
  const rectMinus = (r, holes) => { const xs = [r[0], r[1]], zs = [r[2], r[3]]; for (const h of holes) { xs.push(Math.max(r[0], Math.min(r[1], h[0])), Math.max(r[0], Math.min(r[1], h[1]))); zs.push(Math.max(r[2], Math.min(r[3], h[2])), Math.max(r[2], Math.min(r[3], h[3]))); }
    const ux = [...new Set(xs)].sort((a, b) => a - b), uz = [...new Set(zs)].sort((a, b) => a - b); const out = [];
    for (let j = 0; j < uz.length - 1; j++) for (let i = 0; i < ux.length - 1; i++) { const cx = (ux[i] + ux[i + 1]) / 2, cz = (uz[j] + uz[j + 1]) / 2; if (!holes.some(h => cx > h[0] && cx < h[1] && cz > h[2] && cz < h[3])) out.push([ux[i], ux[i + 1], uz[j], uz[j + 1]]); }
    return out; };

  // =========================================================================================
  // EXTERIOR SHELL + GALLERY (always drawn)
  // =========================================================================================
  const WALLC = '#d9cfc4', TRIMC = '#ffffff';
  box('shell', MT.stone, X0 - 0.5, X1 + 0.5, -0.5, FL - 0.02, Z0 - 0.5, Z1 + 0.5, { tile: 2.2 });              // plinth
  const winRowG = (a0, a1, step, w_ = 1.4) => { const o = []; for (let a = a0; a <= a1 + 1e-6; a += step) o.push([a - w_ / 2, a + w_ / 2, FL + 1.1, FL + 3.3, 'win']); return o; };
  const winRowU = (a0, a1, step, w_ = 1.4) => { const o = []; for (let a = a0; a <= a1 + 1e-6; a += step) o.push([a - w_ / 2, a + w_ / 2, U + 1.0, U + 3.2, 'win']); return o; };
  const exOpt = { mat: MT.stone, col: WALLC, tile: 2.2, t: 0.4 };
  // front (z = 0): door to the gallery, tall foyer windows, windows both wings
  wall('shell', 'x', Z1, X0, X1, FL, RF, [[-1.3, 1.3, FL, FL + 3.3, 'door'], [-4.6, -3.0, FL + 1.1, FL + 6.8, 'win'], [3.0, 4.6, FL + 1.1, FL + 6.8, 'win'], ...winRowG(-19.5, -9.5, 3.3), ...winRowG(9.5, 19.5, 3.3), ...winRowU(-19.5, -9.5, 3.3), ...winRowU(9.5, 19.5, 3.3)], Object.assign({ top: RF + 6 }, exOpt));
  // back (z = -38): the pool gate opening (closed by a sliding panel) and windows
  wall('shell', 'x', Z0, X0, X1, FL, RF, [[18.0, 20.4, FL, FL + 2.5, 'gap'], ...winRowG(-19, -9, 3.4), [-2.5, 2.5, FL + 1.6, FL + 3.3, 'win'], [8.5, 14.5, FL + 2.6, RF - 0.8, 'win'], ...winRowU(-19, -8, 3.6), ...winRowU(-3, 3, 3)], Object.assign({ top: RF + 6, noColOps: true }, exOpt));
  // the pool-gate gap needs its own collider (removed when the gate opens)
  // sides
  wall('shell', 'z', X0, Z0, Z1, FL, RF, [...winRowG(-35, -19, 4), ...winRowG(-13, -3, 4.5), ...winRowU(-35, -19, 4), ...winRowU(-13, -3, 4.5)], Object.assign({ top: RF + 6 }, exOpt));
  wall('shell', 'z', X1, Z0, Z1, FL, RF, [...winRowG(-35, -19, 4), [-14.5, -11.5, FL + 1.1, FL + 3.3, 'win'], [-4.5, -1.5, FL + 1.1, FL + 3.3, 'win'], [-35, -19, U + 0.6, RF - 0.6, 'win'], ...winRowU(-14, -2, 4)], Object.assign({ top: RF + 6 }, exOpt));
  // cornices, storey band, corner quoins
  for (const y of [U - 0.1, RF]) { box('shell', MT.trim, X0 - 0.35, X1 + 0.35, y - 0.12, y + 0.2, Z1 - 0.1, Z1 + 0.35, { col: TRIMC }); box('shell', MT.trim, X0 - 0.35, X1 + 0.35, y - 0.12, y + 0.2, Z0 - 0.35, Z0 + 0.1, { col: TRIMC });
    box('shell', MT.trim, X0 - 0.35, X0 + 0.1, y - 0.12, y + 0.2, Z0, Z1, { col: TRIMC }); box('shell', MT.trim, X1 - 0.1, X1 + 0.35, y - 0.12, y + 0.2, Z0, Z1, { col: TRIMC }); }
  for (const x of [X0, X1]) for (const z of [Z0, Z1]) for (let y = FL; y < RF - 0.4; y += 0.9) box('shell', MT.stone, x - 0.32, x + 0.32, y, y + 0.55, z - 0.32, z + 0.32, { col: '#efe6da', tile: 2.2 });
  // pitched roof over the front block (attic inside), flat roof + parapet + pool skylight over the back block
  { const rise = 4.2, half = 8.4, ang = Math.atan2(rise, half), len = Math.hypot(rise, half) + 0.6;
    for (const sg of [1, -1]) box('shell', MT.roof, X0 - 0.6, X1 + 0.6, RF + rise / 2 - 0.1, RF + rise / 2 + 0.1, -8 + sg * half / 2 - len / 2, -8 + sg * half / 2 + len / 2, { rx: sg * ang, tile: 2.5, cam: true });
    box('shell', MT.trim, X0 - 0.6, X1 + 0.6, RF + rise - 0.1, RF + rise + 0.18, -8.15, -7.85, { col: '#2a2228' });
    for (const x of [X0 - 0.05, X1 + 0.05]) for (let k = 0; k < 6; k++) { const hh = rise * (1 - k / 6); box('shell', MT.stone, x - 0.2, x + 0.2, RF, RF + hh, -8 - half * (1 - k / 6) + 0.0, -8 + half * (1 - k / 6), { col: WALLC, tile: 2.2, cam: true }); } }
  slab('shell', MT.roof, X0, X1, Z0, -16, RF + 0.3, 0.3, { tile: 3 });
  box('shell', MT.stone, X0 - 0.2, X1 + 0.2, RF, RF + 0.8, Z0 - 0.2, Z0 + 0.2, { col: WALLC, tile: 2.2 }); for (const x of [X0, X1]) box('shell', MT.stone, x - 0.2, x + 0.2, RF, RF + 0.8, Z0, -16, { col: WALLC, tile: 2.2 });
  box('shell', MT.win, 9, 19, RF + 0.31, RF + 0.45, -34, -20, { skip: ['-y'] });                                         // pool skylight (glows, one face)
  box('shell', MT.trim, 8.8, 19.2, RF + 0.3, RF + 0.55, -34.2, -33.9, { col: '#2a2228' }); box('shell', MT.trim, 8.8, 19.2, RF + 0.3, RF + 0.55, -20.1, -19.8, { col: '#2a2228' });
  // chimney over the salon hearth (east)
  box('shell', MT.stone, X1 + 0.2, X1 + 1.5, -0.4, RF + 5.5, -9.6, -6.4, { tile: 2.2, cam: true }); box('shell', MT.trim, X1 + 0.05, X1 + 1.65, RF + 5.5, RF + 5.8, -9.8, -6.2, { col: '#2a2228' }); colBox(X1 + 0.2, X1 + 1.5, -9.6, -6.4);
  // front: stone steps, two lanterns by the gallery door
  for (const x of [-2.2, 2.2]) { cyl('shell', MT.trim, x, 0.55, FL + 2.6, FL + 3.3, 0.18, { col: '#1e1814' }); cyl('shell', MT.warm, x, 0.55, FL + 2.7, FL + 3.15, 0.12); }
  // the glass gallery from the farmhouse back door (world x 5.4..7.4, z -34.5) to the manor's front door
  { const g0 = -1.25, g1 = 1.25, gz0 = 0, gz1 = 11.6; // local z 0..11.6 = world z -46..-34.4
    slab('shell', MT.marble, g0, g1, gz0, gz1, FL, 0.45, { col: '#d8d0c6' });
    box('shell', MT.stone, g0 - 0.15, g1 + 0.15, -0.4, FL - 0.05, gz0, gz1, { tile: 2.2 });
    for (let z = 0.6; z < gz1; z += 2.75) for (const x of [g0 + 0.08, g1 - 0.08]) cyl('shell', MT.trim, x, z, FL, FL + 3.0, 0.07, { col: '#1e1814', n: 6 });
    box('shell', MT.roof, g0 - 0.35, g1 + 0.35, FL + 3.0, FL + 3.15, gz0, gz1, { tile: 2 }); box('shell', MT.win, g0 + 0.15, g1 - 0.15, FL + 2.98, FL + 3.0, gz0 + 0.2, gz1 - 0.2, { skip: ['+y'] });
    for (const x of [g0, g1]) { box('shell', MT.trim, x - 0.04, x + 0.04, FL + 0.9, FL + 1.0, gz0, gz1, { col: '#1e1814' }); box('shell', MT.win, x - 0.015, x + 0.015, FL + 1.0, FL + 2.9, gz0 + 0.1, gz1 - 0.1, { col: '#ffffff' }); colBox(x - 0.08, x + 0.08, gz0, gz1); }
    w.groundOverrides.push((x, z) => { const lx = x - O.x, lz = z - O.z; return (lx > g0 - 0.2 && lx < g1 + 0.2 && lz > gz0 - 0.3 && lz < gz1 + 0.6) ? FL : null; }); }

  // =========================================================================================
  // CORE: floor slabs, partitions, stairs (drawn whenever LIL SYNN is at the manor; also the ceilings)
  // =========================================================================================
  const C = 'core';
  // ground floors by room (marble foyer, planks elsewhere, tiles at the pool)
  slab(C, MT.marble, -7, 7, -16, 0, FL, 0.1, { col: '#efe8df' }); for (let i = -6; i <= 6; i += 2) for (let j = -15; j <= -1; j += 2) if ((i + j) % 4 === 0) box(C, MT.marble, i - 1, i + 1, FL, FL + 0.004, j - 1, j + 1, { col: '#2a2430' }); // checker
  slab(C, MT.floor, X0, -7, -16, 0, FL, 0.1);
  for (const q of rectMinus([7, X1, -16, 0], [[LIFT.x0, LIFT.x1, LIFT.z0, LIFT.z1]])) slab(C, MT.floor, q[0], q[1], q[2], q[3], FL, 0.1, { col: '#c8a890' });
  slab(C, MT.floor, X0, 6, Z0, -16, FL, 0.1, { col: '#b8a090' });
  for (const q of rectMinus([6, X1, Z0, -16], [[POOL.x0, POOL.x1, POOL.z0, POOL.z1]])) slab(C, MT.marble, q[0], q[1], q[2], q[3], FL, 0.1, { col: '#cfe6ea' });
  // upper floor slab (= ground-floor ceilings): front wings, landing, back block west of the pool
  const UPPER = [[X0, -7, -16, 0], [7, X1, -16, 0], [-7, 7, -16, ST_Z1], [X0, 6, Z0, -16]];
  for (const r of UPPER) { slab(C, MT.floor, r[0], r[1], r[2], r[3], U, 0.35, { col: '#a88e7c' }); box(C, MT.plaster, r[0], r[1], U - 0.36, U - 0.35, r[2], r[3], { col: '#efe7dc', skip: ['+y'] }); }
  // attic floor (= upper ceilings, front block) with the ladder hatch; back block ceiling under the flat roof
  for (const q of rectMinus([X0, X1, -16, 0], [LADDER.hole])) slab(C, MT.floor, q[0], q[1], q[2], q[3], RF, 0.3, { col: '#8a7464' });
  box(C, MT.plaster, X0, X1, RF - 0.31, RF - 0.3, Z0, -16, { col: '#efe7dc', skip: ['+y'] });
  // partitions: ground storey (y FL..U)
  const PG = { col: '#e8dccd', top: U - 0.05 };
  wall(C, 'x', -16, X0, X1, FL, U, [[-20.6, -18.4, FL, FL + 2.4, 'gap'], [-1.6, 1.6, FL, FL + 3.0, 'door'], [13.0, 15.4, FL, FL + 2.8, 'door']], PG);
  wall(C, 'z', -7, -16, 0, FL, U, [[-15.2, -12.6, FL, FL + 3.0, 'door']], PG); // 2026-12-12: was lz -9.4..-6.2, hidden behind the solid stair flight (no way into the room)
  wall(C, 'z', 7, -16, 0, FL, U, [[-15.2, -12.6, FL, FL + 3.0, 'door']], PG); // 2026-12-12: was lz -9.4..-6.2, hidden behind the solid stair flight (no way into the room)
  wall(C, 'z', -6, Z0, -16, FL, U, [[-26.4, -23.4, FL, FL + 2.8, 'door']], PG);
  wall(C, 'z', 6, Z0, -16, FL, RF, [[-26.4, -23.4, FL, FL + 2.8, 'door'], [-34, -18, U + 0.9, RF - 0.7, 'win']], Object.assign({}, PG, { top: U - 0.05, paneGroup: C }));
  // the hidden study and mirror closet walls (inside the Training Hall)
  wall(C, 'z', -17, -21.2, -16, FL, U, [], PG); wall(C, 'x', -21.2, X0, -17, FL, U, [], PG);
  wall(C, 'x', -33.8, X0, -19, FL, U, [], PG); wall(C, 'z', -19, Z0, -33.8, FL, U, [[-36.9, -35.1, FL, FL + 2.4, 'gap']], PG);
  // partitions: upper storey (y U..RF)
  const PU = { col: '#e4d6ea', bottom: U - 0.1, top: RF };
  wall(C, 'x', -16, X0, 6, U, RF, [[-1.6, 1.6, U, U + 2.8, 'door'], [-11.4, -8.6, U, U + 2.8, 'door']], PU);
  wall(C, 'z', -7, -16, 0, U, RF, [[-15.5, -12.7, U, U + 2.8, 'door']], PU);
  wall(C, 'z', 7, -16, 0, U, RF, [[-15.5, -12.7, U, U + 2.8, 'door']], PU);
  wall(C, 'z', -14, Z0, -16, U, RF, [[-20.4, -17.6, U, U + 2.8, 'door']], PU);
  wall(C, 'z', -6, Z0, -16, U, RF, [[-20.4, -17.6, U, U + 2.8, 'door']], PU);
  colBox(5.8, 6.2, Z0, -16, U - 0.1, RF); // sun room glass over the pool (upper storey only)
  // foyer: landing rail, the double staircase (11 steps a side), banisters, chandelier
  box(C, MT.trim, -5.2, 5.2, U, U + 1.0, ST_Z1 - 0.06, ST_Z1 + 0.06, { col: '#2a2228' }); colBox(-5.2, 5.2, ST_Z1 - 0.08, ST_Z1 + 0.08, U - 0.2);
  for (let x = -4.8; x <= 4.81; x += 0.4) cyl(C, MT.gold, x, ST_Z1, U, U + 0.95, 0.025, { n: 4, open: true });
  box(C, MT.gold, -5.2, 5.2, U + 0.95, U + 1.03, ST_Z1 - 0.08, ST_Z1 + 0.08);
  for (const st of STAIRS) { const n = 11, run = (ST_Z0 - ST_Z1) / n, rise = (U - FL) / n;
    for (let k = 0; k < n; k++) { const zA = ST_Z0 - k * run, zB = zA - run; box(C, MT.marble, st.x0, st.x1, FL, FL + rise * (k + 1), zB, zA, { col: k % 2 ? '#e8e0d6' : '#f2ebe2', cam: false }); box(C, MT.vc, st.x0 + 0.15, st.x1 - 0.15, FL + rise * (k + 1), FL + rise * (k + 1) + 0.01, zB, zA, { col: '#5e1f2c' }); }
    const inner = st.x0 < 0 ? st.x1 : st.x0; // banister on the open side, collider blocks walking under the flight
    box(C, MT.trim, inner - 0.05, inner + 0.05, FL, U, ST_Z1, ST_Z0, { col: '#2a2228', cam: false, ry: 0 }); colBox(inner - 0.08, inner + 0.08, ST_Z1, ST_Z0 + 0.1);
    for (let k = 0; k <= 10; k += 2) { const z = ST_Z0 - k * run, y = FL + rise * k; cyl(C, MT.gold, inner, z, y, y + 1.0, 0.03, { n: 4, open: true }); }
    const ang = Math.atan2(U - FL, ST_Z0 - ST_Z1); const ln = Math.hypot(U - FL, ST_Z0 - ST_Z1);
    box(C, MT.gold, inner - 0.06, inner + 0.06, (FL + U) / 2 + 0.95 - 0.04, (FL + U) / 2 + 0.95 + 0.04, (ST_Z0 + ST_Z1) / 2 - ln / 2, (ST_Z0 + ST_Z1) / 2 + ln / 2, { rx: ang }); }
  { const cy = RF - 2.2; cyl(C, MT.gold, 0, -7, cy, cy + 0.12, 1.6, { n: 12 }); cyl(C, MT.trim, 0, -7, cy + 0.1, RF - 0.3, 0.03, { n: 4, open: true, col: '#1e1814' });
    for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; cyl(C, MT.warm, Math.cos(a) * 1.45, -7 + Math.sin(a) * 1.45, cy + 0.12, cy + 0.42, 0.07, { n: 5 }); }
    cyl(C, MT.warm, 0, -7, cy - 0.5, cy, 0.35, { n: 8, r1: 0.6 }); }
  // floors for the player: ground (everywhere inside but the lift shaft), upper, attic, the two flights
  const lift = { y: LIFT.top, target: null, wait: 0, on: false };
  const FOOT = [X0 + 0.15, X1 - 0.15, Z0 + 0.15, Z1 - 0.05];
  w.groundOverrides.push((x, z) => { const lx = x - O.x, lz = z - O.z; if (inR(lx, lz, [LIFT.x0, LIFT.x1, LIFT.z0, LIFT.z1])) return lift.on ? lift.y : LIFT.top; if (inR(lx, lz, FOOT)) return FL; if (inR(lx, lz, [16.4, 22.1, -44.1, -37.8])) return FL; return null; });
  w.groundOverrides.push((x, z) => { const lx = x - O.x, lz = z - O.z; for (const r of UPPER) if (inR(lx, lz, [r[0] - 0.02, r[1] + 0.02, r[2] - 0.02, r[3] + 0.02])) return U; /* 2026-12-12: was inset 5 cm, which left a 10 cm seam between the landing and the master wing (fell to the ground floor) */ return null; });
  w.groundOverrides.push((x, z) => { const lx = x - O.x, lz = z - O.z; for (const st of STAIRS) if (lx > st.x0 && lx < st.x1 && lz < ST_Z0 + 0.2 && lz > ST_Z1 - 0.1) { const k = Math.max(0, Math.min(1, (ST_Z0 - lz) / (ST_Z0 - ST_Z1))); return FL + k * (U - FL); } return null; });

  // =========================================================================================
  // ROOMS (props per room; each room is one group = a few draw calls)
  // =========================================================================================
  const shelf = (g, axis, x, z, len, h, y0, face, rows = 5, pal) => { // books facing +face along the wall
    const dep = 0.42; const P_ = pal || ['#7a1f2b', '#2e2a4a', '#4a3a24', '#5a2a6a', '#a07a2a', '#24463a', '#8a5a2a', '#3a2030', '#c9b48a'];
    if (axis === 'x') { box(g, MT.dark, x - len / 2, x + len / 2, y0, y0 + h, z - face * dep, z - face * (dep - 0.05)); for (const sx of [-1, 1]) box(g, MT.dark, x + sx * len / 2 - 0.03, x + sx * len / 2 + 0.03, y0, y0 + h, Math.min(z, z - face * dep), Math.max(z, z - face * dep)); }
    else { box(g, MT.dark, x - face * dep, x - face * (dep - 0.05), y0, y0 + h, z - len / 2, z + len / 2); for (const sz of [-1, 1]) box(g, MT.dark, Math.min(x, x - face * dep), Math.max(x, x - face * dep), y0, y0 + h, z + sz * len / 2 - 0.03, z + sz * len / 2 + 0.03); }
    for (let r = 0; r <= rows; r++) { const y = y0 + 0.04 + r * (h - 0.1) / rows;
      if (axis === 'x') box(g, MT.dark, x - len / 2, x + len / 2, y, y + 0.04, Math.min(z, z - face * dep), Math.max(z, z - face * dep)); else box(g, MT.dark, Math.min(x, x - face * dep), Math.max(x, x - face * dep), y, y + 0.04, z - len / 2, z + len / 2);
      if (r === rows) continue; let a = -len / 2 + 0.05;
      while (a < len / 2 - 0.25) { const bw = 0.12 + rnd() * 0.16, bh = ((h - 0.1) / rows - 0.1) * (0.65 + rnd() * 0.3), c = P_[Math.floor(rnd() * P_.length)];
        if (axis === 'x') box(g, MT.vc, x + a, x + a + bw, y + 0.04, y + 0.04 + bh, Math.min(z - face * 0.06, z - face * 0.36), Math.max(z - face * 0.06, z - face * 0.36), { col: c });
        else box(g, MT.vc, Math.min(x - face * 0.06, x - face * 0.36), Math.max(x - face * 0.06, x - face * 0.36), y + 0.04, y + 0.04 + bh, z + a, z + a + bw, { col: c });
        a += bw + 0.01 + (rnd() < 0.1 ? 0.2 : 0); } }
    if (axis === 'x') colBox(x - len / 2, x + len / 2, Math.min(z, z - face * dep), Math.max(z, z - face * dep), null, y0 + h); else colBox(Math.min(x, x - face * dep), Math.max(x, x - face * dep), z - len / 2, z + len / 2, null, y0 + h);
  };
  const rug = (g, x0, x1, z0, z1, y, c, b = '#c9a24a') => { box(g, MT.vc, x0, x1, y, y + 0.012, z0, z1, { col: b }); box(g, MT.vc, x0 + 0.2, x1 - 0.2, y + 0.012, y + 0.018, z0 + 0.2, z1 - 0.2, { col: c }); };
  const table = (g, x, z, w_, d_, y, h = 0.78, c = '#3a2a22') => { box(g, MT.vc, x - w_ / 2, x + w_ / 2, y + h - 0.06, y + h, z - d_ / 2, z + d_ / 2, { col: c }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, MT.vc, x + sx * (w_ / 2 - 0.1) - 0.04, x + sx * (w_ / 2 - 0.1) + 0.04, y, y + h - 0.06, z + sz * (d_ / 2 - 0.1) - 0.04, z + sz * (d_ / 2 - 0.1) + 0.04, { col: c }); colBox(x - w_ / 2, x + w_ / 2, z - d_ / 2, z + d_ / 2, y - 0.3, y + h); };
  const chair = (g, x, z, y, face, c = '#5e1f2c') => { box(g, MT.vc, x - 0.25, x + 0.25, y + 0.42, y + 0.5, z - 0.25, z + 0.25, { col: c }); const bz = z - face * 0.22; box(g, MT.vc, x - 0.25, x + 0.25, y + 0.5, y + 1.05, bz - 0.04, bz + 0.04, { col: '#3a2a22' }); for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, MT.vc, x + sx * 0.2 - 0.03, x + sx * 0.2 + 0.03, y, y + 0.42, z + sz * 0.2 - 0.03, z + sz * 0.2 + 0.03, { col: '#3a2a22' }); };
  const sofa = (g, x, z, y, len, face, c = '#3a1d48', axis = 'x') => { const A = axis === 'x'; const d = 0.9; const bx0 = A ? x - len / 2 : x - d / 2, bx1 = A ? x + len / 2 : x + d / 2, bz0 = A ? z - d / 2 : z - len / 2, bz1 = A ? z + d / 2 : z + len / 2;
    box(g, MT.vc, bx0, bx1, y, y + 0.45, bz0, bz1, { col: c }); if (A) box(g, MT.vc, bx0, bx1, y + 0.45, y + 0.95, face > 0 ? bz0 : bz1 - 0.22, face > 0 ? bz0 + 0.22 : bz1, { col: c }); else box(g, MT.vc, face > 0 ? bx0 : bx1 - 0.22, face > 0 ? bx0 + 0.22 : bx1, y + 0.45, y + 0.95, bz0, bz1, { col: c }); colBox(bx0, bx1, bz0, bz1, y - 0.3, y + 0.9); };
  const bed = (g, x, z, y, face, c = '#3a1d48') => { // headboard toward -face (z axis)
    box(g, MT.vc, x - 1.0, x + 1.0, y, y + 0.55, z - 1.1, z + 1.1, { col: '#3a2a22' }); box(g, MT.vc, x - 0.95, x + 0.95, y + 0.55, y + 0.75, z - 1.05, z + 1.05, { col: '#efe7dc' }); box(g, MT.vc, x - 0.97, x + 0.97, y + 0.62, y + 0.8, Math.min(z - 0.2 * face, z + 1.07 * face), Math.max(z - 0.2 * face, z + 1.07 * face), { col: c });
    const hz = z - face * 1.12; box(g, MT.vc, x - 1.05, x + 1.05, y, y + 1.4, hz - 0.06, hz + 0.06, { col: '#2a1d24' }); for (const sx of [-0.5, 0.5]) box(g, MT.vc, x + sx - 0.35, x + sx + 0.35, y + 0.75, y + 0.92, hz + face * 0.15, hz + face * 0.5, { col: '#ffffff' });
    for (const sx of [-1.45, 1.45]) { box(g, MT.vc, x + sx - 0.25, x + sx + 0.25, y, y + 0.55, hz + face * 0.05, hz + face * 0.5, { col: '#3a2a22' }); cyl(g, MT.warm, x + sx, hz + face * 0.28, y + 0.6, y + 0.85, 0.1, { n: 6 }); }
    colBox(x - 1.7, x + 1.7, Math.min(hz, z + face * 1.1), Math.max(hz, z + face * 1.1), y - 0.3, y + 0.8); };
  const plant = (g, x, z, y, h = 1.4) => { cyl(g, MT.vc, x, z, y, y + 0.45, 0.25, { n: 8, r1: 0.3, col: '#6a4a3a' }); for (let k = 0; k < 5; k++) { const a = k * 1.256; box(g, MT.vc, x + Math.cos(a) * 0.12 - 0.12, x + Math.cos(a) * 0.12 + 0.12, y + 0.45, y + h * (0.7 + 0.3 * (k % 2)), z + Math.sin(a) * 0.12 - 0.04, z + Math.sin(a) * 0.12 + 0.04, { col: '#2f6a3a', ry: a }); } colBox(x - 0.3, x + 0.3, z - 0.3, z + 0.3, y - 0.3, y + 0.5); };
  const sconce = (g, axis, fixed, a, y, face) => { if (axis === 'x') { box(g, MT.gold, a - 0.08, a + 0.08, y - 0.18, y + 0.18, fixed + face * 0.15, fixed + face * 0.22); cyl(g, MT.warm, a, fixed + face * 0.32, y + 0.05, y + 0.28, 0.08, { n: 6 }); } else { box(g, MT.gold, fixed + face * 0.15, fixed + face * 0.22, y - 0.18, y + 0.18, a - 0.08, a + 0.08); cyl(g, MT.warm, fixed + face * 0.32, a, y + 0.05, y + 0.28, 0.08, { n: 6 }); } };
  const painting = (g, axis, fixed, a, y, w_, h_, face, c) => { if (axis === 'x') { box(g, MT.gold, a - w_ / 2 - 0.08, a + w_ / 2 + 0.08, y - h_ / 2 - 0.08, y + h_ / 2 + 0.08, fixed + face * 0.15, fixed + face * 0.2); box(g, MT.vc, a - w_ / 2, a + w_ / 2, y - h_ / 2, y + h_ / 2, fixed + face * 0.2, fixed + face * 0.22, { col: c }); } else { box(g, MT.gold, fixed + face * 0.15, fixed + face * 0.2, y - h_ / 2 - 0.08, y + h_ / 2 + 0.08, a - w_ / 2 - 0.08, a + w_ / 2 + 0.08); box(g, MT.vc, fixed + face * 0.2, fixed + face * 0.22, y - h_ / 2, y + h_ / 2, a - w_ / 2, a + w_ / 2, { col: c }); } };

  // ---- Grand Foyer ----
  { const g = 'foyer'; rug(g, -2.2, 2.2, -11.5, -1.5, FL, '#4a1f3a');
    box(g, MT.vc, -1.4, 1.4, FL, FL + 0.85, -14.8, -14.0, { col: '#2a1d24' }); box(g, MT.marble, -1.5, 1.5, FL + 0.85, FL + 0.92, -14.9, -13.9); colBox(-1.5, 1.5, -14.9, -13.9, FL - 0.3, FL + 0.9); // console table
    cyl(g, MT.vc, 0, -14.4, FL + 0.92, FL + 1.3, 0.16, { n: 8, r1: 0.1, col: '#c9a24a' }); for (let k = 0; k < 5; k++) box(g, MT.vc, -0.04 + (k - 2) * 0.08, 0.04 + (k - 2) * 0.08, FL + 1.3, FL + 1.75, -14.44, -14.36, { col: '#ff4fa3' });
    painting(g, 'x', -16, 0, U + 2.3, 3.2, 1.6, 1, '#40285a'); for (const x of [-3.6, 3.6]) sconce(g, 'x', -16, x, U + 2.2, 1);
    for (const x of [-2.1, 2.1]) { plant(g, x, -0.75, FL, 1.6); } // 2026-12-12: beside the door (was x +-4.4, z -1, which walled off the stair feet) sconce(g, 'z', -7, -14, FL + 2.2, 1); sconce(g, 'z', 7, -14, FL + 2.2, -1);
    for (const x of [-6.6, 6.6]) for (const z of [-15.6]) cyl(g, MT.marble, x, z, FL, U - 0.36, 0.22, { n: 10, col: '#f3ece4' }); }
  // ---- Library ----
  { const g = 'library'; rug(g, -19, -10, -12, -3.5, FL, '#26304e');
    shelf(g, 'z', -21.4, -12.5, 6, 3.6, FL, 1, 6); shelf(g, 'z', -21.4, -4.2, 6, 3.6, FL, 1, 6);
    shelf(g, 'x', -10.4, -0.62, 5.2, 3.6, FL, -1, 6); shelf(g, 'x', -12.0, -15.43, 2.6, 3.6, FL, 1, 6);
    table(g, -14.5, -8, 2.6, 1.3, FL, 0.8, '#3a2a22'); chair(g, -15.6, -9.2, FL, -1); chair(g, -13.4, -9.2, FL, -1); chair(g, -15.6, -6.8, FL, 1); chair(g, -13.4, -6.8, FL, 1);
    for (const x of [-15.1, -13.9]) cyl(g, MT.warm, x, -8, FL + 0.8, FL + 1.05, 0.08, { n: 6 });
    sofa(g, -11.8, -12.6, FL, 2.4, -1, '#5e1f2c'); cyl(g, MT.vc, -8.6, -3, FL, FL + 0.8, 0.12, { n: 6, col: '#3a2a22' }); cyl(g, MT.vc, -8.6, -3, FL + 0.8, FL + 1.5, 0.42, { n: 10, col: '#2c5a7a' }); colBox(-9.1, -8.1, -3.5, -2.5, FL - 0.3, FL + 1.5); // globe
    for (const z of [-14.2, -2]) sconce(g, 'z', -7, z, FL + 2.4, -1); box(g, MT.vc, -20.9, -18.1, FL, FL + 0.01, -15.6, -15.3, { col: '#1a1418' }); }
  // the BOOKCASE door (slides east): dynamic, covers the gap at x -20.6..-18.4 on the z = -16 wall
  // ---- Music Salon ----
  { const g = 'music'; rug(g, 9, 18, -14.5, -3, FL, '#3a1d48');
    // grand piano (lid propped)
    box(g, MT.vc, 10.4, 13.6, FL + 0.75, FL + 1.05, -6.6, -3.6, { col: '#111014' }); box(g, MT.vc, 10.4, 13.6, FL + 1.05, FL + 1.08, -6.6, -3.6, { col: '#1c1a20' }); box(g, MT.vc, 10.6, 13.4, FL + 1.3, FL + 1.34, -6.6, -4.2, { col: '#111014', rx: -0.45 });
    box(g, MT.vc, 10.5, 13.5, FL + 0.95, FL + 1.0, -3.55, -3.35, { col: '#f4f0e8' }); for (const [x, z] of [[10.6, -6.4], [13.4, -6.4], [12, -3.8]]) box(g, MT.vc, x - 0.07, x + 0.07, FL, FL + 0.75, z - 0.07, z + 0.07, { col: '#111014' });
    colBox(10.3, 13.7, -6.7, -3.3, FL - 0.3, FL + 1.1); box(g, MT.vc, 11.3, 12.7, FL + 0.45, FL + 0.55, -2.9, -2.5, { col: '#2a1d24' }); colBox(11.3, 12.7, -2.9, -2.5, FL - 0.3, FL + 0.55);
    // stage + speakers + mic stand + records
    box(g, MT.vc, 8.0, 14.0, FL, FL + 0.3, -15.6, -12.4, { col: '#2a1d24' }); w.groundOverrides.push((x, z) => { const lx = x - O.x, lz = z - O.z; return (lx > 8.0 && lx < 14.0 && lz > -15.6 && lz < -12.4) ? FL + 0.3 : null; });
    for (const x of [8.6, 13.4]) { box(g, MT.vc, x - 0.45, x + 0.45, FL + 0.3, FL + 2.0, -15.5, -14.8, { col: '#141218' }); for (const y of [0.9, 1.6]) cyl(g, MT.purple, x, -14.78, FL + y - 0.2, FL + y + 0.2, 0.25, { n: 10 }); }
    box(g, MT.vc, 10.98, 11.02, FL + 0.3, FL + 1.8, -13.9, -13.86, { col: '#888' }); cyl(g, MT.purple, 11, -13.88, FL + 1.8, FL + 1.95, 0.06, { n: 6 });
    shelf(g, 'x', 18.5, -0.62, 5, 2.2, FL, -1, 4, ['#111', '#222', '#c04dff', '#ff4fa3', '#333', '#ffd84d']);
    // fireplace on the east wall (its hearth floor is the vault lift)
    box(g, MT.stone, 20.4, 21.85, FL, FL + 0.12, -9.6, -6.4, { col: '#b9aaa0', tile: 1.2 }); // side cheeks + mantel
    for (const [z0, z1] of [[-9.6, -8.95], [-7.05, -6.4]]) { box(g, MT.stone, 20.5, 21.85, FL, FL + 1.75, z0, z1, { col: '#b9aaa0', tile: 1.2 }); colBox(20.5, 21.85, z0, z1, FL - 0.3, FL + 1.75); }
    box(g, MT.stone, 20.4, 21.85, FL + 1.75, FL + 2.3, -9.8, -6.2, { col: '#b9aaa0', tile: 1.2 }); box(g, MT.dark, 20.2, 21.85, FL + 2.3, FL + 2.42, -10, -6, {});
    box(g, MT.vc, 21.75, 21.85, FL + 0.12, FL + 1.75, -8.95, -7.05, { col: '#120c0a' }); painting(g, 'z', 22, -8, FL + 3.2, 1.6, 0.9, -1, '#5a2a6a');
    sofa(g, 17.5, -8, FL, 2.6, 1, '#3a1d48', 'z'); table(g, 19.0, -8, 0.7, 1.2, FL, 0.45, '#2a1d24');
    for (const z of [-14, -2]) sconce(g, 'z', 22, z, FL + 2.4, -1); plant(g, 21.2, -15.2, FL); plant(g, 8, -0.9, FL); }
  // ---- Training Hall ----
  { const g = 'gym'; box(g, MT.vc, -16.5, -7, FL, FL + 0.04, -32, -18, { col: '#26406a' }); box(g, MT.vc, -16.3, -7.2, FL + 0.04, FL + 0.05, -31.8, -18.2, { col: '#2e5088' }); // sparring mat
    for (const [x, z] of [[-14, -20.5], [-9.5, -20.5], [-14, -29.5]]) { cyl(g, MT.vc, x, z, FL, FL + 0.15, 0.4, { n: 10, col: '#3a2a22' }); cyl(g, MT.vc, x, z, FL + 0.15, FL + 1.5, 0.22, { n: 10, col: '#c9a24a' }); cyl(g, MT.vc, x, z, FL + 1.5, FL + 1.8, 0.15, { n: 8, col: '#c9a24a' }); box(g, MT.vc, x - 0.45, x + 0.45, FL + 1.1, FL + 1.2, z - 0.05, z + 0.05, { col: '#3a2a22' }); colBox(x - 0.42, x + 0.42, z - 0.42, z + 0.42, FL - 0.3, FL + 1.8); } // sparring dummies
    box(g, MT.vc, -7.55, -7.45, FL + 2.6, U - 0.36, -24.95, -24.85, { col: '#888' }); cyl(g, MT.vc, -7.5, -24.9, FL + 1.0, FL + 2.6, 0.3, { n: 10, col: '#7a1f2b' }); colBox(-7.8, -7.2, -25.2, -24.6, FL - 0.3, FL + 2.6); // punching bag
    box(g, MT.vc, -21.85, -21.8, FL + 0.4, FL + 2.8, -31, -22, { col: '#a8b4c4' }); box(g, MT.gold, -21.88, -21.84, FL + 0.35, FL + 2.85, -31.05, -21.95); // mirror wall
    box(g, MT.vc, -12.2, -7.8, FL + 0.9, FL + 1.0, -35.3, -35.0, { col: '#c9a24a' }); for (const x of [-12, -8]) box(g, MT.vc, x - 0.06, x + 0.06, FL, FL + 0.9, -35.25, -35.05, { col: '#3a2a22' }); colBox(-12.2, -7.8, -35.4, -34.9, FL - 0.3, FL + 1.0); // balance beam
    for (const x of [-16.5, -15.2]) { box(g, MT.vc, x - 0.5, x + 0.5, FL, FL + 0.25, -37.7, -36.6, { col: '#2a2a30' }); }
    box(g, MT.dark, -20.5, -17.5, FL + 2.8, FL + 3.4, -16.3, -16.18, {}); for (const z of [-30, -22]) sconce(g, 'z', -22, z, FL + 3.2, 1); plant(g, -6.9, -37.1, FL); }
  // ---- Kitchen & Dining ----
  { const g = 'dining'; rug(g, -3.4, 3.4, -28.6, -19.4, FL, '#5e1f2c');
    table(g, 0, -24, 5.0, 1.5, FL, 0.8, '#3a2a22'); for (const x of [-1.8, -0.6, 0.6, 1.8]) { chair(g, x, -25.2, FL, 1); chair(g, x, -22.8, FL, -1); } chair(g, -2.9, -24, FL, 1); chair(g, 2.9, -24, FL, -1);
    for (const x of [-1.2, 0, 1.2]) { cyl(g, MT.vc, x, -24, FL + 0.8, FL + 1.0, 0.05, { n: 6, col: '#c9a24a' }); cyl(g, MT.warm, x, -24, FL + 1.0, FL + 1.12, 0.03, { n: 4 }); }
    // kitchen: back counter, range hood, fridge, island
    box(g, MT.vc, -5.7, 5.7, FL, FL + 0.92, -37.85, -37.15, { col: '#2a2228' }); box(g, MT.marble, -5.75, 5.75, FL + 0.92, FL + 0.98, -37.85, -37.05); colBox(-5.7, 5.7, -37.85, -37.05, FL - 0.3, FL + 1.0);
    box(g, MT.vc, -5.7, 5.7, FL + 2.0, FL + 2.8, -37.85, -37.45, { col: '#3a2a22' }); box(g, MT.vc, -0.8, 0.8, FL + 1.6, FL + 2.0, -37.85, -37.1, { col: '#888' });
    box(g, MT.vc, 4.4, 5.7, FL, FL + 2.3, -36.9, -36.0, { col: '#cfd4da' }); colBox(4.4, 5.7, -36.9, -36.0, FL - 0.3, FL + 2.3);
    box(g, MT.vc, -2.0, 2.0, FL, FL + 0.92, -34.2, -33.2, { col: '#3a2a22' }); box(g, MT.marble, -2.1, 2.1, FL + 0.92, FL + 0.98, -34.3, -33.1); colBox(-2.1, 2.1, -34.3, -33.1, FL - 0.3, FL + 1.0);
    for (const x of [-1, 0, 1]) cyl(g, MT.warm, x, -33.7, U - 1.2, U - 0.95, 0.12, { n: 6 });
    painting(g, 'x', -16, -3.5, FL + 2.3, 1.4, 1, -1, '#7a5a2a'); painting(g, 'x', -16, 3.5, FL + 2.3, 1.4, 1, -1, '#24463a'); plant(g, -5.3, -16.8, FL); plant(g, 5.3, -16.8, FL); }
  // ---- Indoor Pool (basin is a swim zone: the meadow pool's swimming + diving rules) ----
  { const g = 'pool'; const P0 = POOL, SF = MANOR.POOL_SURF, PF = MANOR.POOL_FLOOR;
    box(g, MT.vc, P0.x0 - 0.3, P0.x1 + 0.3, FL - 0.1, FL + 0.08, P0.z0 - 0.3, P0.z0, { col: '#f2ece4' }); box(g, MT.vc, P0.x0 - 0.3, P0.x1 + 0.3, FL - 0.1, FL + 0.08, P0.z1, P0.z1 + 0.3, { col: '#f2ece4' });
    box(g, MT.vc, P0.x0 - 0.3, P0.x0, FL - 0.1, FL + 0.08, P0.z0, P0.z1, { col: '#f2ece4' }); box(g, MT.vc, P0.x1, P0.x1 + 0.3, FL - 0.1, FL + 0.08, P0.z0, P0.z1, { col: '#f2ece4' }); // coping
    box(g, MT.vc, P0.x0, P0.x1, PF - 0.1, PF, P0.z0, P0.z1, { col: '#3aa7c4' });
    for (const [a, b_, c, d] of [[P0.x0 - 0.05, P0.x0, P0.z0, P0.z1], [P0.x1, P0.x1 + 0.05, P0.z0, P0.z1]]) box(g, MT.vc, a, b_, PF, FL - 0.1, c, d, { col: '#4ab4d0' });
    for (const [c, d] of [[P0.z0 - 0.05, P0.z0], [P0.z1, P0.z1 + 0.05]]) box(g, MT.vc, P0.x0, P0.x1, PF, FL - 0.1, c, d, { col: '#4ab4d0' });
    for (let x = P0.x0 + 1.5; x < P0.x1; x += 3) box(g, MT.vc, x - 0.1, x + 0.1, PF, PF + 0.005, P0.z0 + 0.5, P0.z1 - 0.5, { col: '#1e5a78' }); // lane lines
    const wat = B.MeshBuilder.CreateGround('manorWater', { width: P0.x1 - P0.x0, height: P0.z1 - P0.z0 }, s); wat.position.set((P0.x0 + P0.x1) / 2, SF, (P0.z0 + P0.z1) / 2); wat.material = MT.water; wat.parent = M; wat.isPickable = false; wat.metadata = { merged: true, manorGroup: g };
    w.swimZones.push({ x0: O.x + P0.x0, x1: O.x + P0.x1, z0: O.z + P0.z0, z1: O.z + P0.z1, surface: SF, floor: PF });
    for (const x of [7.2, 20.8]) for (const z of [-36.5, -29.5, -17.5]) cyl(g, MT.marble, x, z, FL, RF - 0.31, 0.3, { n: 10, col: '#f3ece4', cam: true });
    for (const [x, z] of [[7.2, -36.5], [7.2, -29.5], [7.2, -17.5], [20.8, -36.5], [20.8, -29.5], [20.8, -17.5]]) colBox(x - 0.32, x + 0.32, z - 0.32, z + 0.32, FL - 0.3, RF);
    for (const z of [-31, -28, -25]) { box(g, MT.vc, 20.9, 21.7, FL + 0.3, FL + 0.42, z - 0.4, z + 0.4, { col: '#efe7dc' }); box(g, MT.vc, 21.5, 21.7, FL + 0.42, FL + 0.95, z - 0.4, z + 0.4, { col: '#efe7dc', rz: 0.35 }); colBox(20.9, 21.7, z - 0.42, z + 0.42, FL - 0.3, FL + 0.6); } // loungers
    for (let z = P0.z0 + 1; z < P0.z1; z += 3.5) for (const x of [P0.x0 + 0.02, P0.x1 - 0.02]) cyl(g, MT.cyan, x, z, PF + 0.8, PF + 1.0, 0.12, { n: 6 }); // underwater lights
    plant(g, 21.3, -16.8, FL, 1.8); plant(g, 21.3, -37.2, FL, 1.8); plant(g, 6.8, -37.2, FL, 1.8);
    box(g, MT.vc, 18.0, 20.4, FL, FL + 0.01, -37.84, -37.8, { col: '#0b0b10' }); }
  // the POOL SWITCH: a glowing tile at the deep end (dynamic: it sinks when pressed)
  // ---- Master Bedroom ----
  { const g = 'master'; rug(g, -20, -14, -14, -9, U, '#3a1d48'); bed(g, -17, -12.6, U, 1, '#5a2a6a');
    box(g, MT.vc, -21.85, -21.2, U, U + 2.4, -6, -3, { col: '#3a2a22' }); colBox(-21.85, -21.2, -6, -3, U - 0.3, U + 2.4); // wardrobe
    table(g, -9.5, -2, 1.6, 0.7, U, 0.78, '#2a1d24'); chair(g, -9.5, -3, U, -1); box(g, MT.vc, -9.9, -9.1, U + 0.78, U + 1.3, -1.8, -1.75, { col: '#a8b4c4' });
    sofa(g, -19, -1.2, U, 2.4, -1, '#26304e'); painting(g, 'x', -16, -11, U + 2.3, 1.4, 0.9, 1, '#2e2a4a'); for (const z of [-14, -2]) sconce(g, 'z', -22, z, U + 2.3, 1); plant(g, -7.8, -15.2, U); }
  // the ATTIC cord + ladder (dynamic) hang over x -12.6..-11.4, z -5..-9.6 (kept clear)
  // ---- Guest Bedroom ----
  { const g = 'guest'; rug(g, 14, 20, -14, -9, U, '#24463a'); bed(g, 17, -12.6, U, 1, '#24463a');
    box(g, MT.vc, 21.2, 21.85, U, U + 2.4, -6, -3, { col: '#3a2a22' }); colBox(21.2, 21.85, -6, -3, U - 0.3, U + 2.4);
    sofa(g, 10, -1.2, U, 2.4, -1, '#5e1f2c'); table(g, 13, -1.2, 1.0, 0.6, U, 0.5, '#2a1d24'); painting(g, 'x', -16, 11, U + 2.3, 1.4, 0.9, 1, '#24463a'); plant(g, 7.8, -15.2, U); for (const z of [-14, -2]) sconce(g, 'z', 22, z, U + 2.3, -1); }
  // ---- Star Bedroom (telescope at the window) ----
  { const g = 'star'; rug(g, -21, -15, -26, -19, U, '#2e2a4a'); bed(g, -18, -19.4, U, -1, '#2e2a4a');
    cyl(g, MT.vc, -16.2, -34.5, U, U + 1.3, 0.05, { n: 4, col: '#3a2a22' }); box(g, MT.gold, -16.5, -15.9, U + 1.3, U + 1.5, -35.6, -34.2, { rx: 0.5 }); colBox(-16.6, -15.8, -34.9, -34.1, U - 0.3, U + 1.4);
    for (let k = 0; k < 14; k++) cyl(g, MT.star, -21 + rnd() * 6, -36 + rnd() * 18, RF - 0.33, RF - 0.31, 0.05, { n: 4 }); // ceiling stars
    sofa(g, -15.2, -30, U, 2.0, -1, '#3a1d48', 'z'); plant(g, -21.3, -37.2, U); }
  // ---- Trophy Gallery (a pedestal per manor reward: it lights when that reward is found) ----
  { const g = 'trophy'; rug(g, -12.6, -7.4, -36, -18, U, '#5e1f2c');
    for (const z of [-36, -31, -26, -21]) for (const x of [-12.9, -7.1]) { cyl(g, MT.marble, x, z, U, U + 1.0, 0.32, { n: 8, col: '#f3ece4' }); cyl(g, MT.gold, x, z, U + 1.0, U + 1.06, 0.36, { n: 8 }); colBox(x - 0.35, x + 0.35, z - 0.35, z + 0.35, U - 0.3, U + 1.1); }
    painting(g, 'x', Z0, -10, U + 2.3, 2.6, 1.3, 1, '#40285a'); for (const z of [-34, -24]) { sconce(g, 'z', -14, z, U + 2.4, 1); sconce(g, 'z', -6, z, U + 2.4, -1); } }
  // ---- Sun Room (overlooks the pool) ----
  { const g = 'sun'; rug(g, -4, 4, -33, -21, U, '#8a5a2a'); sofa(g, 0, -31.2, U, 3.2, 1, '#c9b48a'); sofa(g, -3.6, -27, U, 2.4, 1, '#c9b48a', 'z'); table(g, 0, -27.6, 1.6, 0.9, U, 0.45, '#3a2a22');
    for (const [x, z] of [[-5.2, -37.2], [5.2, -37.2], [-5.2, -16.9], [5.2, -21]]) plant(g, x, z, U, 1.9); box(g, MT.vc, 1.8, 4.8, U, U + 1.0, -37.85, -37.2, { col: '#111014' }); colBox(1.8, 4.8, -37.85, -37.2, U - 0.3, U + 1.0); }

  // =========================================================================================
  // SECRET ROOMS (drawn only once their door is open)
  // =========================================================================================
  // ---- Hidden Study (behind the library bookcase) ----
  { const g = 'study'; rug(g, -21.5, -17.5, -20.8, -16.4, FL, '#3a2030'); table(g, -20.2, -19.9, 1.8, 0.8, FL, 0.78, '#2a1d24'); chair(g, -20.2, -18.9, FL, -1, '#7a1f2b');
    cyl(g, MT.warm, -20.9, -19.9, FL + 0.78, FL + 1.05, 0.09, { n: 6 }); for (let k = 0; k < 6; k++) box(g, MT.vc, -21.8 + k * 0.12, -21.7 + k * 0.12, FL + 0.78, FL + 0.8, -20.1, -19.7, { col: '#c9b48a' });
    cyl(g, MT.vc, -17.8, -20.4, FL, FL + 0.08, 0.3, { n: 8, col: '#2a1d24' }); cyl(g, MT.vc, -17.8, -20.4, FL + 0.08, FL + 1.1, 0.05, { n: 4, col: '#2a1d24' }); }
  // ---- Mirror Closet (behind the weight rack) ----
  { const g = 'closet'; rug(g, -21.6, -19.4, -37.6, -34.2, FL, '#5a2a6a'); box(g, MT.vc, -21.86, -21.8, FL + 0.3, FL + 2.6, -37.4, -34.6, { col: '#c4cedc' }); box(g, MT.gold, -21.88, -21.84, FL + 0.25, FL + 2.65, -37.45, -34.55);
    cyl(g, MT.vc, -20.3, -36.6, FL, FL + 1.0, 0.2, { n: 8, col: '#2a1d24' }); cyl(g, MT.purple, -20.3, -36.6, FL + 2.8, FL + 3.0, 0.15, { n: 8 }); }
  // ---- Vault (under the salon; the hearth lift lands here) ----
  { const g = 'vault'; const V = ROOM_DEF.vault[0];
    slab(g, MT.stone, V[0], V[1], V[4], V[5], VY, 0.3, { tile: 1.6 }); box(g, MT.stone, V[0], V[1], FL - 0.62, FL - 0.6, V[4], V[5], { col: '#6a5a50', skip: ['+y'] });
    for (const [ax, f, a0, a1] of [['x', V[4], V[0], V[1]], ['x', V[5], V[0], V[1]], ['z', V[0], V[4], V[5]], ['z', V[1], V[4], V[5]]]) { const t = 0.3;
      if (ax === 'x') { box(g, MT.stone, a0, a1, VY, FL - 0.6, f - t / 2, f + t / 2, { cam: true, tile: 1.6 }); colBox(a0, a1, f - 0.2, f + 0.2, null, FL - 0.7); } else { box(g, MT.stone, f - t / 2, f + t / 2, VY, FL - 0.6, a0, a1, { cam: true, tile: 1.6 }); colBox(f - 0.2, f + 0.2, a0, a1, null, FL - 0.7); } }
    for (const x of [15.2, 18.2]) for (const z of [-11.5, -4.5]) { cyl(g, MT.stone, x, z, VY, FL - 0.6, 0.28, { n: 8, tile: 1.6, cam: true }); colBox(x - 0.3, x + 0.3, z - 0.3, z + 0.3, null, FL - 0.7); }
    for (let k = 0; k < 9; k++) { const x = 14.2 + (k % 3) * 0.32, z = -13.4 + Math.floor(k / 3) * 0.2; box(g, MT.gold, x, x + 0.28, VY + Math.floor(k / 3) * 0.1, VY + Math.floor(k / 3) * 0.1 + 0.1, z, z + 0.16); } colBox(14, 15.3, -13.8, -12.5, null, VY + 0.4);
    for (let k = 0; k < 4; k++) cyl(g, MT.warm, 13.75, -12 + k * 2.6, VY + 1.8, VY + 2.1, 0.07, { n: 6 });
    cyl(g, MT.stone, 16.8, -8, VY, VY + 0.95, 0.42, { n: 8, col: '#a89888' }); cyl(g, MT.purple, 16.8, -8, VY + 0.95, VY + 1.0, 0.48, { n: 12 }); colBox(16.35, 17.25, -8.45, -7.55, null, VY + 1.0);
    rug(g, 14.5, 19, -10.5, -5.5, VY, '#2e2a4a'); }
  // ---- Moon Grotto (behind the pool gate) ----
  { const g = 'grotto'; const gx0 = 16.4, gx1 = 22.1, gz0 = -44.1, gz1 = -38.2;
    slab(g, MT.stone, gx0, gx1, gz0, gz1, FL, 0.3, { col: '#6a6a80', tile: 1.6 }); box(g, MT.stone, gx0 - 0.4, gx1 + 0.4, U - 0.4, U - 0.1, gz0 - 0.4, gz1, { cam: true, col: '#5a5a70', tile: 2.2 });
    for (const [a, b_, c, d] of [[gx0 - 0.4, gx0, gz0 - 0.4, gz1], [gx1, gx1 + 0.4, gz0 - 0.4, gz1], [gx0, gx1, gz0 - 0.4, gz0]]) { box(g, MT.stone, a, b_, -0.3, U - 0.3, c, d, { cam: true, col: '#5a5a70', tile: 2.2 }); colBox(a, b_, c, d, FL - 0.4, U); }
    box('shell', MT.stone, gx0 - 0.5, gx1 + 0.5, -0.4, U + 0.1, gz0 - 0.5, gz1, { tile: 2.2, skip: ['+z'] }); // its exterior is a mossy rock outcrop
    box('shell', MT.vc, gx0 - 0.6, gx1 + 0.6, U + 0.1, U + 0.5, gz0 - 0.6, gz1 + 0.1, { col: '#3f6a3a' });
    for (let k = 0; k < 9; k++) { const x = gx0 + 0.4 + rnd() * (gx1 - gx0 - 0.8), z = gz0 + 0.3 + rnd() * 1.4; cyl(g, MT.cyan, x, z, FL, FL + 0.3 + rnd() * 0.5, 0.1, { n: 5, r1: 0.01 }); }
    cyl(g, MT.stone, 19.25, -41.6, FL, FL + 0.6, 1.0, { n: 10, col: '#8a8aa0' }); cyl(g, MT.cyan, 19.25, -41.6, FL + 0.6, FL + 0.64, 1.05, { n: 14 }); colBox(18.3, 20.2, -42.55, -40.65, FL - 0.3, FL + 0.64); }
  // ---- Attic ----
  { const g = 'attic'; for (const [x, z, w_, d_, h, c] of [[-20.5, -14.5, 1.2, 1.0, 0.9, '#7d5f42'], [-19.2, -14.6, 0.9, 0.8, 0.6, '#8a6a4a'], [-20.6, -1.5, 1.4, 0.9, 1.0, '#6a4a3a'], [-8.5, -14.6, 1.0, 1.0, 0.8, '#7d5f42'], [-15.5, -1.4, 1.6, 0.8, 0.55, '#5a3a2a']]) { box(g, MT.vc, x - w_ / 2, x + w_ / 2, RF, RF + h, z - d_ / 2, z + d_ / 2, { col: c }); colBox(x - w_ / 2, x + w_ / 2, z - d_ / 2, z + d_ / 2, RF - 0.3, RF + h); }
    for (const x of [-21.8, -7.2]) { box(g, MT.dark, x - 0.15, x + 0.15, RF, RF + 4, -16, 0, { cam: true }); colBox(x - 0.2, x + 0.2, -16, 0, RF - 0.2, RF + 5); }
    for (const z of [-15.7, -0.3]) { box(g, MT.dark, -22, -7, RF, RF + 0.9, z - 0.15, z + 0.15, { cam: true }); colBox(-22, -7, z - 0.25, z + 0.25, RF - 0.2, RF + 5); }
    for (let x = -21; x <= -8; x += 2.6) { box(g, MT.dark, x - 0.08, x + 0.08, RF + 3.9, RF + 4.05, -16, 0); } box(g, MT.dark, -22, -7, RF + 4.0, RF + 4.2, -8.1, -7.9);
    cyl(g, MT.warm, -14.5, -8, RF + 3.0, RF + 3.3, 0.12, { n: 6 }); cyl(g, MT.vc, -10.5, -4.5, RF, RF + 1.0, 0.18, { n: 8, col: '#c9b48a' }); colBox(-10.8, -10.2, -4.8, -4.2, RF - 0.3, RF + 1.0);
    rug(g, -17, -12, -6, -2, RF, '#4a2a5a'); }
  w.groundOverrides.push((x, z) => { const lx = x - O.x, lz = z - O.z; return (lx > -21.7 && lx < -7.3 && lz > -15.6 && lz < -0.4 && !inR(lx, lz, LADDER.hole)) ? RF : null; });

  // =========================================================================================
  // build the meshes: one per (group, material, cam)
  // =========================================================================================
  w.root.computeWorldMatrix(true); M.computeWorldMatrix(true);
  const groups = {}; let meshCount = 0, tris = 0;
  for (const b of buckets.values()) {
    const m = new B.Mesh('manor_' + b.group, s); const vd = new B.VertexData(); vd.positions = b.p; vd.normals = b.n; vd.uvs = b.u; vd.colors = b.c; vd.indices = b.i; vd.applyToMesh(m, false);
    m.material = b.mat; m.parent = M; m.isPickable = !!b.cam; m.receiveShadows = b.group === 'shell'; m.metadata = { merged: true, manorGroup: b.group, cam: !!b.cam };
    if (b.cam) w.cam(m); m.freezeWorldMatrix(); m.doNotSyncBoundingInfo = true;
    (groups[b.group] = groups[b.group] || []).push(m); meshCount++; tris += b.i.length / 3;
  }
  const wat = M.getChildMeshes(false).find(m => m.name === 'manorWater'); if (wat) groups.pool.push(wat);

  // =========================================================================================
  // DYNAMIC PIECES: secret doors, lift, reward pickups, Star Notes, trophy orbs
  // =========================================================================================
  const dyn = (name, group, build, pos) => { const save = new Map(buckets); buckets.clear(); build(); const out = []; for (const b of buckets.values()) { const m = new B.Mesh(name, s); const vd = new B.VertexData(); vd.positions = b.p; vd.normals = b.n; vd.uvs = b.u; vd.colors = b.c; vd.indices = b.i; vd.applyToMesh(m, true); m.material = b.mat; m.isPickable = false; out.push(m); }
    buckets.clear(); for (const [k, v] of save) buckets.set(k, v); const n = new B.TransformNode(name, s); n.parent = M; if (pos) n.position.set(...pos); out.forEach(m => { m.parent = n; m.metadata = { dynamic: true, manorGroup: group }; }); (groups[group] = groups[group] || []).push(...out); return n; };
  const doors = {};
  // bookcase (library, z = -16 wall, x -20.6..-18.4 gap behind it): slides +x by 3.0
  { const bcN = dyn('mBookcase', 'library', () => shelf('tmp', 'x', 0, 0, 2.9, 3.4, 0, 1, 6), [-19.5, FL, -15.4]); w.boxes.pop(); // shelf() added a collider at local 0,0: replaced below
    const silver = dyn('mSilverBook', 'library', () => box('tmp', MT.gold, -0.06, 0.06, 0, 0.42, -0.4, 0.02, { col: '#e8e8f0' }), [-18.3, FL + 1.75, -15.82]);
    const c = colBox(-20.95, -18.05, -16.1, -15.4, FL - 0.3, FL + 3.4); const gapC = colBox(-20.6, -18.4, -16.2, -15.8, FL - 0.3, U);
    doors.bookcase = { label: 'Pull the silver book', verb: 'Pull', at: [-18.6, FL, -14.6], y: FL, dur: 1.8, colliders: [c, gapC], after: () => colBox(-17.95, -15.05, -16.1, -15.4, FL - 0.3, FL + 3.4),
      apply: (k) => { silver.rotation.x = -0.5 * Math.min(1, k * 4); bcN.position.x = -19.5 + 3.0 * Math.max(0, (k - 0.2) / 0.8); } }; }
  // weight rack (training hall, in front of the closet's hidden panel at x = -19, z -36.9..-35.1): slides +z by 2.6
  { const rk = dyn('mRack', 'gym', () => { box('tmp', MT.vc, -0.3, 0.3, 0, 1.6, -1.2, 1.2, { col: '#2a2a30' }); for (const y of [0.45, 0.95, 1.45]) for (const z of [-0.8, 0, 0.8]) cyl('tmp', MT.vc, 0.35, z, y - 0.18, y + 0.18, 0.18, { n: 8, col: '#3a3a44' }); }, [-18.55, FL, -36.0]);
    const c = colBox(-18.9, -18.1, -37.25, -34.75, FL - 0.3, FL + 1.7); const gapC = colBox(-19.2, -18.8, -36.9, -35.1, FL - 0.3, U);
    doors.rack = { label: 'Shift the weight rack', verb: 'Shift', at: [-17.4, FL, -36.0], y: FL, dur: 1.6, colliders: [c, gapC], after: () => colBox(-18.9, -18.1, -34.65, -32.15, FL - 0.3, FL + 1.7),
      apply: (k) => { rk.position.z = -36.0 + 2.6 * k; } }; }
  // hearth: the fire goes out, the hearth floor becomes a lift to the vault
  { const fire = dyn('mHearthFire', 'music', () => { for (let k = 0; k < 5; k++) cyl('tmp', MT.ember, 21.0 + (k % 2) * 0.3, -8.6 + k * 0.3, FL + 0.12, FL + 0.5 + (k % 3) * 0.15, 0.12, { n: 5, r1: 0.02 }); box('tmp', MT.dark, 20.8, 21.7, FL + 0.12, FL + 0.25, -8.7, -7.3); });
    const plate = dyn('mLift', 'music', () => { box('tmp', MT.stone, LIFT.x0, LIFT.x1, -0.12, 0, LIFT.z0, LIFT.z1, { col: '#8a7a70', tile: 1.2 }); box('tmp', MT.purple, LIFT.x0 + 0.1, LIFT.x1 - 0.1, 0, 0.01, LIFT.z0 + 0.1, LIFT.z1 - 0.1, { skip: ['-y'] }); });
    plate.position.y = LIFT.top; groups.vault = groups.vault || []; // the plate is drawn with the salon (also visible from the vault: group 'music' covers storey b)
    const c = colBox(20.55, 21.85, -8.95, -7.05, FL - 0.3, FL + 1.75);
    doors.hearth = { label: 'Poke the embers', verb: 'Poke', at: [19.9, FL, -8.0], y: FL, dur: 1.4, colliders: [c],
      apply: (k) => { fire.scaling.y = Math.max(0.01, 1 - k); fire.setEnabled(k < 0.98); }, done: () => { lift.on = true; } };
    lift.plate = plate; }
  // pool gate (back wall panel, slides +x into the wall cavity when the floor tile is pressed)
  { const gate = dyn('mPoolGate', 'pool', () => box('tmp', MT.stone, 0, 2.4, 0, 2.5, -0.14, 0.14, { col: '#d9cfc4', tile: 2.2 }), [18.0, FL, Z0]);
    const tile = dyn('mPoolSwitch', 'pool', () => { box('tmp', MT.cyan, -0.5, 0.5, 0, 0.06, -0.5, 0.5); }, [SWITCH.x, MANOR.POOL_FLOOR, SWITCH.z]);
    const c = colBox(18.0, 20.4, Z0 - 0.2, Z0 + 0.2, FL - 0.3, RF);
    doors.poolgate = { label: null, at: [SWITCH.x, MANOR.POOL_FLOOR, SWITCH.z], y: MANOR.POOL_FLOOR, dur: 2.2, colliders: [c],
      apply: (k) => { tile.position.y = MANOR.POOL_FLOOR - 0.05 * Math.min(1, k * 5); gate.position.x = 18.0 - 2.5 * Math.max(0, (k - 0.25) / 0.75); } }; }
  // attic: pull the cord, the hatch swings down, the ladder unfolds
  { const cord = dyn('mCord', 'master', () => { box('tmp', MT.vc, -0.01, 0.01, -1.6, 0, -0.01, 0.01, { col: '#c9b48a' }); cyl('tmp', MT.gold, 0, 0, -1.75, -1.6, 0.04, { n: 6 }); }, [-12.0, RF - 0.3, -6.6]);
    const hatch = dyn('mHatch', 'master', () => box('tmp', MT.dark, -0.7, 0.7, -0.06, 0, -2.6, 0), [-12.0, RF - 0.31, -7.4]);
    const run = LADDER.zLow - LADDER.zHigh, drop = RF - 0.3 - U;
    const lad = dyn('mLadder', 'master', () => { const n = 14; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n; for (const x of [-0.55, 0.55]) box('tmp', MT.dark, x - 0.05, x + 0.05, -drop * t1, -drop * t0 + 0.05, run * t0, run * t1); if (i % 2 === 0) box('tmp', MT.dark, -0.55, 0.55, -drop * t1 + 0.02, -drop * t1 + 0.08, run * t1 - 0.05, run * t1 + 0.05); } }, [-12.0, RF - 0.3, LADDER.zHigh]);
    lad.scaling.y = 0.01; lad.setEnabled(false);
    doors.attic = { label: 'Pull the cord', verb: 'Pull', at: [-12.0, U, -5.6], y: U, dur: 2.0, colliders: [],
      apply: (k) => { cord.position.y = RF - 0.3 - 0.3 * Math.sin(Math.min(1, k * 3) * Math.PI); hatch.rotation.x = 1.4 * Math.min(1, k * 2); const u = Math.max(0, k - 0.3) / 0.7; lad.setEnabled(u > 0); lad.scaling.y = Math.max(0.01, u); lad.scaling.z = Math.max(0.01, u); },
      done: () => { ladderOn = true; } }; }
  let ladderOn = false;
  w.groundOverrides.push((x, z) => { if (!ladderOn) return null; const lx = x - O.x, lz = z - O.z; if (lx > LADDER.x0 && lx < LADDER.x1 && lz < LADDER.zLow + 0.1 && lz > LADDER.zHigh - 0.4) { const k = Math.max(0, Math.min(1, (LADDER.zLow - lz) / (LADDER.zLow - LADDER.zHigh))); return U + k * (RF - U); } return null; });
  // reward pickups: one floating item per reward, in its secret room
  const REWARD_AT = { bassline: ['study', -17.8, FL + 1.15, -20.4], reverbcrown: ['attic', -10.5, RF + 1.15, -4.5], fadergloves: ['closet', -20.3, FL + 1.1, -36.6],
    tempokicks: ['vault', 19.6, VY + 0.2, -12.6], soulsiphon: ['vault', 16.8, VY + 1.35, -8], wooferglider: ['grotto', 19.25, FL + 1.0, -41.6] };
  const REWARD_COL = { gear: '#ffd84d', skill: '#c04dff', mount: '#5ef2ff', costume: '#ff4fa3' };
  const rewardMesh = {};
  for (const [id, [room, x, y, z]] of Object.entries(REWARD_AT)) { const R = MANOR_REWARDS[id];
    const n = dyn('mReward_' + id, room, () => { if (R.kind === 'mount') { cyl('tmp', MT.vc, 0, 0, -0.1, 0.1, 0.6, { n: 14, col: '#1a1030' }); cyl('tmp', MT.purple, 0, 0, 0.1, 0.14, 0.45, { n: 14 }); cyl('tmp', MT.vc, 0, 0, 0.14, 0.3, 0.2, { n: 10, col: '#2a2040' }); }
      else if (R.kind === 'skill') { box('tmp', MT.vc, -0.3, 0.3, -0.06, 0.06, -0.22, 0.22, { col: '#2a1040' }); box('tmp', MT.purple, -0.12, 0.12, 0.06, 0.08, -0.12, 0.12); }
      else { box('tmp', MT.vc, -0.22, 0.22, -0.22, 0.22, -0.22, 0.22, { col: REWARD_COL[R.kind], ry: 0.6, rx: 0.6 }); } }, [x, y, z]);
    rewardMesh[id] = n; }
  if (groups.attic) {} // (attic group exists from the room build)
  // Star Notes: instances of one small gold note (head + stem + flag)
  const noteT = (() => { const n = dyn('mStarNote', 'shell', () => { cyl('tmp', MT.star, 0, 0, -0.08, 0.08, 0.14, { n: 8 }); box('tmp', MT.star, 0.1, 0.15, 0, 0.5, -0.025, 0.025); box('tmp', MT.star, 0.1, 0.3, 0.38, 0.5, -0.025, 0.025, { rz: -0.4 }); }); return n; })();
  const noteSrc = noteT.getChildMeshes(false); noteSrc.forEach(m => { m.isVisible = false; m.metadata = { instancedTemplate: true }; const i = groups.shell.indexOf(m); if (i >= 0) groups.shell.splice(i, 1); });
  const noteInst = NOTES.map((q, i) => { const node = new B.TransformNode('mNote' + i, s); node.parent = M; node.position.set(q[0], q[1], q[2]); for (const src of noteSrc) { const ins = src.createInstance('mNoteI' + i); ins.parent = node; ins.isPickable = false; ins.metadata = { dynamic: true }; } return node; });
  // trophy orbs: one per reward (8 pedestals), lit when found
  const PED = [[-12.9, -36], [-7.1, -36], [-12.9, -31], [-7.1, -31], [-12.9, -26], [-7.1, -26], [-12.9, -21], [-7.1, -21]];
  const orbN = dyn('mOrb', 'trophy', () => { cyl('tmp', MT.star, 0, 0, 0, 0.3, 0.16, { n: 8, r1: 0.05 }); cyl('tmp', MT.star, 0, 0, -0.3, 0, 0.05, { n: 8, r1: 0.16 }); });
  const orbSrc = orbN.getChildMeshes(false); orbSrc.forEach(m => { m.isVisible = false; });
  const orbs = Object.keys(MANOR_REWARDS).map((id, i) => { const node = new B.TransformNode('mOrb_' + id, s); node.parent = M; node.position.set(PED[i][0], U + 1.45, PED[i][1]); for (const src of orbSrc) { const ins = src.createInstance('mOrbI'); ins.parent = node; ins.metadata = { dynamic: true }; (groups.trophy = groups.trophy || []).push(ins); } node.setEnabled(false); return node; });

  // =========================================================================================
  // VISIBILITY: core when near, rooms when inside on a storey that sees them, secret rooms once open
  // =========================================================================================
  const setG = (name, on) => { const l = groups[name]; if (!l || l._on === on) return; l._on = on; for (const m of l) m.setEnabled(on); };
  for (const n of Object.keys(groups)) if (n !== 'shell') setG(n, false);
  const storey = (y) => y < FL - 1.5 ? 'b' : y < U - 1.2 ? 'g' : y < RF - 1.2 ? 'u' : 'a';
  let visT = 0, enabledRooms = [];
  function visibility(force) {
    const g = api.game; const p = g ? g.player.pos : (G.playerPos || null); if (!p) return;
    const lx = p.x - O.x, lz = p.z - O.z; const near = lx > X0 - 8 && lx < X1 + 8 && lz > -46 && lz < 14; const inside = lx > X0 - 1.5 && lx < X1 + 1.5 && lz > -44.5 && lz < 1.6;
    setG('core', near); let st = storey(p.y); if (inR(lx, lz, [POOL.x0, POOL.x1, POOL.z0, POOL.z1]) && p.y > MANOR.POOL_FLOOR - 0.5 && p.y < U - 1) st = 'g'; const on = [];
    for (const [name, [bb, sts, door]] of Object.entries(ROOM_DEF)) { if (name === 'tmp') continue;
      let vis = inside && sts.includes(st);
      if (vis && door && !(doors[door] && (doors[door].open || doors[door].opening))) vis = false;
      if (vis) { const dx = Math.max(bb[0] - lx, 0, lx - bb[1]), dz = Math.max(bb[4] - lz, 0, lz - bb[5]); if (Math.hypot(dx, dz) > 20) vis = false; }
      if (!vis && near && name === 'foyer' && lz > -3) vis = true; // seen through the front door from the gallery
      if (!vis && near && name === 'music' && door == null && st === 'b' && lx > 13) vis = true;
      setG(name, vis); if (vis) on.push(name); }
    enabledRooms = on;
  }
  w.updaters.push((dt) => { visT -= dt; if (visT <= 0) { visT = 0.2; visibility(); } });

  // SHELL CULL (2026-12-13, owner log 141): while the CAMERA is inside the manor shell, everything outside it (meadow decor, far
  // mobs, NPCs) that the solid shell hides is skipped by the renderer. The window panes are opaque glow, so the only ways out are the
  // front door (gallery) and the pool-gate gap once open. A mesh stays drawn when its bounding sphere touches the shell or the line
  // from the camera to it leaves through an opening (opening grown by 1.2 m + the sphere's size at the wall), so nothing the player
  // can see pops. Uses layerMask (renderer skip only): game logic, colliders, picking and isEnabled are untouched. Manor meshes,
  // big meshes (terrain, sky) and infinite-distance meshes are never touched. Runs every 0.1 s, only while the camera is inside.
  const CULL_BIT = 0x10000000, SHB = [X0 - 0.25, X1 + 0.25, VY - 6, RF + 4.4, Z0 - 0.25, Z1 + 0.25];
  const OPEN_F = [[-1.3, 1.3, FL, FL + 3.3]], OPEN_B = [[18.0, 20.4, FL, FL + 2.5]];
  let culled = new Map(), cullT = 0;
  // manor meshes and the story characters (anything under an actor's *_pivot: they can be teleported next to him between two cull passes) are never culled
  const underM = (m) => { for (let p = m.parent; p; p = p.parent) { if (p === M) return true; if (!p.parent && /_pivot$/.test(p.name)) return true; } return false; };
  const uncullAll = () => { if (!culled.size) return; for (const [m, lm] of culled) if (!m.isDisposed()) m.layerMask = lm; culled = new Map(); };
  function shellCull() {
    const cam = s.activeCamera; if (!cam || !w.root || !w.root.isEnabled() || api.shellCullOff) { uncullAll(); return; }
    cam.getViewMatrix(); const cp = cam.globalPosition, cx = cp.x - O.x, cy = cp.y, cz = cp.z - O.z;   /* fresh: the last render may be a frame old */
    if (!(cx > X0 + 0.2 && cx < X1 - 0.2 && cz > Z0 + 0.2 && cz < Z1 - 0.2 && cy > VY - 5 && cy < RF + 4.2)) { uncullAll(); return; }
    const gateOpen = !!(doors.poolgate && (doors.poolgate.open || doors.poolgate.opening)); const next = new Map();
    for (const m of s.meshes) {
      if (!m.isEnabled() || m.infiniteDistance || m._shellSkip) continue;
      if (m._shellSkip === undefined) { m._shellSkip = underM(m) || /^sky|^manor/i.test(m.name); if (m._shellSkip) continue; }
      m.computeWorldMatrix(); const bs = m.getBoundingInfo().boundingSphere, r = bs.radiusWorld; if (r > 30) continue;
      const px = bs.centerWorld.x - O.x, py = bs.centerWorld.y, pz = bs.centerWorld.z - O.z;
      const ddx = Math.max(SHB[0] - px, 0, px - SHB[1]), ddy = Math.max(SHB[2] - py, 0, py - SHB[3]), ddz = Math.max(SHB[4] - pz, 0, pz - SHB[5]);
      let hide = false;
      if (ddx * ddx + ddy * ddy + ddz * ddz > (r + 0.3) * (r + 0.3)) {
        const dx = px - cx, dy = py - cy, dz = pz - cz; let t = 1e9, face = '';
        if (dx > 1e-6) { const k = (SHB[1] - cx) / dx; if (k < t) { t = k; face = 'x'; } } else if (dx < -1e-6) { const k = (SHB[0] - cx) / dx; if (k < t) { t = k; face = 'x'; } }
        if (dy > 1e-6) { const k = (SHB[3] - cy) / dy; if (k < t) { t = k; face = 'y'; } } else if (dy < -1e-6) { const k = (SHB[2] - cy) / dy; if (k < t) { t = k; face = 'y'; } }
        if (dz > 1e-6) { const k = (SHB[5] - cz) / dz; if (k < t) { t = k; face = 'zf'; } } else if (dz < -1e-6) { const k = (SHB[4] - cz) / dz; if (k < t) { t = k; face = 'zb'; } }
        const ops = face === 'zf' ? OPEN_F : face === 'zb' && gateOpen ? OPEN_B : null; hide = true;
        if (ops && t < 1) { const ex = cx + dx * t, ey = cy + dy * t, mg = 1.2 + r * t;
          for (const o of ops) if (ex > o[0] - mg && ex < o[1] + mg && ey > o[2] - mg && ey < o[3] + mg) { hide = false; break; } }
        if (t >= 1) hide = false;
      }
      if (hide) { const was = culled.has(m) ? culled.get(m) : m.layerMask; next.set(m, was); m.layerMask = CULL_BIT; }
      else if (culled.has(m)) m.layerMask = culled.get(m);
    }
    for (const [m, lm] of culled) if (!next.has(m) && !m.isDisposed() && m.layerMask === CULL_BIT) m.layerMask = lm;
    culled = next;
  }
  w.updaters.push((dt) => { cullT -= dt; if (cullT <= 0) { cullT = 0.1; shellCull(); } });
  if (w.root) w.root.onDisposeObservable.add(() => { culled = new Map(); });
  // INDOORS hook (rewards.js Rewards.indoors: no mount inside, a mount is dropped at the door): the manor shell, the grotto, the glass gallery, the farmhouse
  w.indoorAt = (q) => { const lx = q.x - O.x, lz = q.z - O.z;
    if (lx > X0 && lx < X1 && lz > Z0 && lz < Z1 && q.y < RF + 4.4) return true;                                   // manor (all storeys, vault)
    const gr = ROOM_DEF.grotto[0]; if (lx > gr[0] && lx < gr[1] && lz > gr[4] && lz < gr[5] && q.y < U + 1) return true;
    if (lx > -1.3 && lx < 1.3 && lz >= Z1 && lz < 11.6 && q.y < FL + 3.2) return true;                               // glass gallery to the farmhouse
    return !!(w._houseAt && w._houseAt(q)); };

  // =========================================================================================
  // door animation, lift, pool switch, notes, room toasts
  // =========================================================================================
  const ease = t => t * t * (3 - 2 * t);
  const finish = (d) => { d.colliders.forEach(unbox); d.colliders = []; d.open = true; d.opening = false; if (d.after && !d._after) { d._after = d.after(); } d.done && d.done(); };
  let lastRoom = null, roomT = 0, spin = 0; const pendingEmit = []; let emitT = 1;
  w.updaters.push((dt) => { if (!pendingEmit.length || !api.game) return; emitT -= dt; if (emitT > 0) return; emitT = 1; const g = api.game; for (const e of pendingEmit.splice(0)) if (!hasUnlock(g.s, e.kind, e.id)) g.emit && g.emit('unlock', e); });
  w.updaters.push((dt) => {
    for (const d of Object.values(doors)) if (d.opening) { d.t = Math.min(1, d.t + dt / d.dur); d.apply(ease(d.t)); if (d.t >= 1) finish(d); }
    const g = api.game; if (!g) return; const p = g.player.pos; const lx = p.x - O.x, lz = p.z - O.z;
    // hearth lift: step on it and it rides to the other end
    if (lift.on) { const onIt = inR(lx, lz, [LIFT.x0 - 0.1, LIFT.x1 + 0.1, LIFT.z0 - 0.1, LIFT.z1 + 0.1]) && Math.abs(p.y - lift.y) < 0.7;
      // 2026-12-12: call the lift down when it sits at the top and the player waits under the shaft in the vault (else they could be stuck below)
      if (lift.target == null && !onIt && lift.y > (LIFT.top + LIFT.bot) / 2 && inR(lx, lz, [LIFT.x0 - 0.6, LIFT.x1 + 0.6, LIFT.z0 - 0.6, LIFT.z1 + 0.6]) && Math.abs(p.y - LIFT.bot) < 0.7) { lift.wait += dt; if (lift.wait > 0.7) { lift.target = LIFT.bot; lift.wait = 0; } }
      else if (lift.target == null) { if (onIt) { lift.wait += dt; if (lift.wait > 0.7) { lift.target = lift.y > (LIFT.top + LIFT.bot) / 2 ? LIFT.bot : LIFT.top; lift.wait = 0; Audio.sfx && Audio.sfx('portal'); } } else lift.wait = 0; }
      else { const dir = Math.sign(lift.target - lift.y); lift.y += dir * Math.min(Math.abs(lift.target - lift.y), dt * 1.6); if (onIt) { p.y = Math.max(p.y, lift.y); if (dir < 0) p.y = lift.y; } if (Math.abs(lift.target - lift.y) < 1e-3) { lift.y = lift.target; lift.target = null; lift.wait = -1.5; } }
      lift.plate.position.y = lift.y; }
    // pool switch: dive onto the glowing tile
    const pg = doors.poolgate; if (!pg.open && !pg.opening && Math.hypot(lx - SWITCH.x, lz - SWITCH.z) < 1.0 && p.y < MANOR.POOL_FLOOR + 1.3) api.open('poolgate');
    // Star Notes spin + pickup
    spin += dt * 1.8; const sm = g.s.manor;
    noteInst.forEach((n, i) => { if (!n.isEnabled()) return; n.rotation.y = spin + i; n.position.y = NOTES[i][1] + Math.sin(spin + i) * 0.08;
      if (Math.abs(lx - NOTES[i][0]) < 1.4 && Math.abs(lz - NOTES[i][2]) < 1.4 && Math.abs(p.y + 0.9 - NOTES[i][1]) < 1.3) api.takeNote(i); });
    for (const id in rewardMesh) { const n = rewardMesh[id]; if (n.isEnabled()) n.rotation.y = spin * 0.8; }
    // room name toast (once per room per visit)
    roomT -= dt; if (roomT <= 0) { roomT = 0.5; const st = storey(p.y); let cur = null;
      for (const [name, [bb, sts]] of Object.entries(ROOM_DEF)) if (lx > bb[0] && lx < bb[1] && lz > bb[4] && lz < bb[5] && p.y > bb[2] - 0.6 && p.y < bb[3] - 0.2 && (sts.includes(st) || name === 'foyer')) { cur = name; if (ROOM_DEF[name][2]) break; }
      if (cur && cur !== lastRoom) { if (!sm.seen[cur]) { sm.seen[cur] = 1; UI.toast('✦ ' + ROOM_TITLES[cur].replace(/^the /, 'The ')); } }
      lastRoom = cur; }
  });

  // =========================================================================================
  // public API (story.js setupMeadow calls setup; tests drive it through window.RTH.world.manor)
  // =========================================================================================
  const api = {
    groups, doors, rooms: ROOM_DEF, notes: NOTES, rewards: MANOR_REWARDS, meshCount, tris, origin: O,
    enabledRooms: () => enabledRooms.slice(), lift, isOpen: (n) => !!(doors[n] && (doors[n].open || doors[n].opening)),
    anyOpen: () => MANOR_SECRETS.some(n => api.isOpen(n)),
    toWorld: (lx, y, lz) => V3(O.x + lx, y, O.z + lz),
    visibility: () => visibility(true), shellCull: () => { shellCull(); return culled.size; }, shellCulled: () => culled.size, shellCullOff: false,
    open(name, instant = false) { const d = doors[name]; if (!d || d.open || d.opening) return false; d.t = 0;
      if (instant) { d.t = 1; d.apply(1); finish(d); } else d.opening = true;
      const g = api.game; if (g) { const sm = g.s.manor; if (!sm.secrets[name]) { sm.secrets[name] = 1; if (!instant) { UI.toast('✦ A hidden way opens'); Audio.sfx('portal'); FX.burst(V3(O.x + d.at[0], d.y + 1.2, O.z + d.at[2]), '#e8d8ff', 18, { up: 1, g: 1 }); g.emit && g.emit('secretDoor', 'manor_' + name); g.save && g.save(); } } g.removeInteract('mdoor_' + name); }
      return true; },
    claim(id, quiet = false) { const g = api.game; if (!g) return false; const R = MANOR_REWARDS[id]; if (!R) return false; const sm = g.s.manor; const first = !sm.rewards[id];
      sm.rewards[id] = 1; if (rewardMesh[id]) rewardMesh[id].setEnabled(false); g.removeInteract('mreward_' + id);
      const i = Object.keys(MANOR_REWARDS).indexOf(id); if (orbs[i]) orbs[i].setEnabled(true);
      if (first) g.emit && g.emit('unlock', { kind: R.kind, id, source: 'manor' }); // js/rewards.js (rewards worker) listens; idempotent there
      else if (!hasUnlock(g.s, R.kind, id)) pendingEmit.push({ kind: R.kind, id, source: 'manor' }); // found before rewards.js existed / its listener attaches after setup: re-sent 1 s later
      if (first && !quiet) { Audio.sfx('chest'); UI.toast(`✦ ${R.name} unlocked`); FX.burst(g.player.pos.add(V3(0, 1.2, 0)), REWARD_COL[R.kind] || '#ffd84d', 26, { up: 1, g: 1 }); g.save && g.save(); }
      return first; },
    takeNote(i) { const g = api.game; if (!g) return; const sm = g.s.manor; noteInst[i].setEnabled(false); if (sm.notes[i]) return; sm.notes[i] = 1;
      const n = Object.keys(sm.notes).length; Audio.sfx('pickup'); UI.toast(`♪ Star Note ${n} / ${NOTES.length}`); FX.burst(noteInst[i].getAbsolutePosition(), '#ffd84d', 14, { up: 1, g: 1 });
      for (const [id, need] of Object.entries(NOTE_GOALS)) if (n >= need && !sm.rewards[id]) api.claim(id); g.save && g.save(); },
    setup(g) {
      api.game = g; const s_ = g.s; s_.manor = s_.manor && typeof s_.manor === 'object' ? s_.manor : {}; const sm = s_.manor;
      for (const k of ['secrets', 'notes', 'rewards', 'seen']) sm[k] = sm[k] && typeof sm[k] === 'object' ? sm[k] : {};
      if (!w._manorHeight) { w._manorHeight = 1; const base = w.heightFn; const V = ROOM_DEF.vault[0]; w.heightFn = (x, z) => { const lx = x - O.x, lz = z - O.z; return (lx > V[0] && lx < V[1] && lz > V[4] && lz < V[5]) ? VY : base(x, z); }; }
      for (const n of MANOR_SECRETS) { const d = doors[n]; g.removeInteract('mdoor_' + n);
        if (sm.secrets[n]) { api.open(n, true); continue; }
        if (d.label) g.addInteract('mdoor_' + n, V3(O.x + d.at[0], d.y, O.z + d.at[2]), d.label, () => api.open(n), { verb: d.verb, r: 1.7, enabled: () => Math.abs(g.player.pos.y - d.y) < 1.3 }); }
      for (const [id, [room, x, y, z]] of Object.entries(REWARD_AT)) { g.removeInteract('mreward_' + id); const door = ROOM_DEF[room][2];
        if (sm.rewards[id]) { api.claim(id, true); continue; }
        g.addInteract('mreward_' + id, V3(O.x + x, y, O.z + z), 'Take the ' + MANOR_REWARDS[id].name, () => api.claim(id), { verb: 'Take', r: 1.8, enabled: () => api.isOpen(door) && Math.abs(g.player.pos.y + 0.9 - y) < 1.6 }); }
      for (const id of Object.keys(NOTE_GOALS)) if (sm.rewards[id]) api.claim(id, true);
      NOTES.forEach((q, i) => noteInst[i].setEnabled(!sm.notes[i]));
      visibility(true);
    },
  };
  w.manor = api; return api;
}
function hasUnlock(s, kind, id) { return !!(s && s.unlocks && Array.isArray(s.unlocks[kind]) && s.unlocks[kind].includes(id)); }
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const rotX = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c]; };
const rotY = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; };
const rotZ = (v, a) => { const c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]]; };
