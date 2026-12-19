// Level 0: the house's hidden doors and its 9 secret rooms (README 3.12 home list, 5.1, 6.15 lesson 6; owner decision #28
// 2026-12-05 "follow the readme. i want hidden doors as well."). Built 2026-12-05 by Hark.
//   Cellar      basement under the east half, down a stair behind a hollow panel under the main stairs
//   Hearth Room stone wing west of the house, through a passage in the chimney breast (poke the fire)
//   Library     back annex, behind the tall bookcase (pull the red book: the case slides aside)
//   Pantry      back annex, behind the fridge (pull the kitchen lever: the fridge slides aside)
//   Studio Vault upstairs, behind the studio's east partition (spin the gold record on its door)
//   Wardrobe    stone wing, loft level, through the back of the bedroom wardrobe on the loft
//   Song Room   stone wing, loft level, beside the Wardrobe (wind the music box: a panel slides)
//   Attic       over the west half of the great room, up a pull-down ladder from the loft (pull the cord)
//   Rooftop     stargazing deck on the stone wing, through a loose board in the attic's west gable
// Each room has a chest and a golden memory frame. Home memories (README 170, Hark design, owner may change): js/memories-data.js;
// 'Look at the memory' shows a card and keeps it in Journal -> Memories.
// Doors stay open (save flag s.flags.door_<name>). Interiors only render when their door is open and LIL SYNN is near.
import { G, Tex, pbr, glowMat } from './gfx.js';
import { makeChest, FX } from './entities.js';
import { Audio } from './audio.js';
import { UI } from './ui.js';
import { HOME_MEMORIES } from './memories-data.js';
import { HOUSE, OPENINGS, rectMinus, prismZY } from './meadow-house.js';
const B = window.BABYLON;
const V3 = (x, y, z) => new B.Vector3(x, y, z);

export const ROOM_NAMES = ['cellar', 'hearth', 'library', 'pantry', 'vault', 'wardrobe', 'song', 'attic', 'rooftop'];
export const ROOM_TITLE = { cellar: 'the Cellar', hearth: 'the Hearth Room', library: 'the Library', pantry: 'the Pantry', vault: 'the Studio Vault', wardrobe: 'the Wardrobe', song: 'the Song Room', attic: 'the Attic', rooftop: 'the Rooftop' };
const CY = -3.0, CC = -0.32;                       // cellar floor / ceiling (local y)
const WING = { x0: -15.7, x1: -10.15, z0: -5.65, z1: 0.25, ox: -16, oz0: -5.95, oz1: 0.55, mid: 3.6, deck: 6.8 }; // stone wing (inner / outer)
const CHIM = { x0: -11.8, x1: -10.1, z0: -2.5, z1: -0.5 };
const ANNEX = { x0: -3.35, x1: 4.65, z0: -15.05, z1: -10.65, ox0: -3.6, ox1: 4.9, oz0: -15.3, ceil: 3.1, part: [-0.65, -0.45] };
const VAULT = { x0: 8.07, x1: 9.85, z0: -10.35, z1: -6.07, px: [7.93, 8.07], pz: [-6.07, -5.93], door: [8.35, 9.45], ceil: 6.8 };
const ATTIC = { x0: -9.85, x1: -3.75, z0: -6.85, z1: 1.85, part: [-3.75, -3.6], kneeB: [-7.0, -6.85], kneeF: [1.85, 2.0], slab: [-9.3, 4.3], hatch: [-6.75, -4.15, -5.35, -4.45] };
const CELLAR = { x0: 3.0, x1: 9.8, z0: -4.3, z1: 5.1 };
const STAIR = { x0: 8.35, x1: 9.75, z0: -3.0, n: 8, run: 0.55 }; // cellar stair: from z0 down toward +z (FLOOR_HOLES[0])

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export function buildRooms(w, H = HOUSE, house = w.house) {
  const s = G.scene; const O = house.position; const hx = O.x, hz = O.z;
  const FL = H.floor, LF = H.loft, EV = H.eave, AT = H.attic, K = H.back, X = H.W / 2, RG = H.ridge, zc = (H.front + K) / 2, half = (H.front - K) / 2;
  const R = new B.TransformNode('rooms', s); R.parent = w.root; R.position.copyFrom(O);
  const shell = new B.TransformNode('roomShell', s); shell.parent = R; // exterior shells: plain static meshes, merged by meadow.js mergeStatic
  const rnd = mulberry(42);
  // ---------- materials (house materials are reused; textures are cloned before any re-scaling) ----------
  const M = {
    wood: pbr('houseWood'), dark: pbr('houseWoodDark'), inWood: pbr('houseWoodIn'), floor: pbr('floorMat'), trim: pbr('houseTrim'), stone: pbr('rockMat'), fire: pbr('fireStone'), roof: pbr('roofMat'),
    velvet: pbr('velvet', { color: '#3a1d48', rough: 0.9, sheen: 0.8 }), rug: pbr('rugMat', { color: '#4a2a5a', rough: 1, sheen: 0.6 }), gold: pbr('goldRec', { color: '#e6c25a', metal: 1, rough: 0.25 }), black: pbr('studioBlack', { color: '#16121c', rough: 0.4, metal: 0.2 }),
    soot: pbr('soot', { color: '#120c0a', rough: 1 }), iron: pbr('iron', { color: '#2b2433', metal: 0.8, rough: 0.4 }), brass: pbr('brass', { color: '#b08a3e', metal: 0.9, rough: 0.35 }),
    color: pbr('roomVC', { color: '#ffffff', rough: 0.75 }),                        // vertex-coloured props (books, jars, clothes, records)
    canvas: pbr('roomCanvas', { color: '#141019', rough: 0.95 }), sheet: pbr('roomSheet', { color: '#cfc6b8', rough: 1 }), box: pbr('roomCardboard', { color: '#7d5f42', rough: 1 }),
    rugRed: pbr('roomRugRed', { color: '#5e1f2c', rough: 1 }), rugBlue: pbr('roomRugBlue', { color: '#26304e', rough: 1 }), glass: pbr('roomMirror', { color: '#4a5468', metal: 0.9, rough: 0.12 }),
    warm: glowMat('roomWarm', '#ffb45a', 2.2), ember: glowMat('roomEmber', '#ff7a2a', 2.4), purple: glowMat('roomNeon', '#c04dff', 2.2), bulb: glowMat('roomBulbDim', '#ffd9a0', 1.4),
  };
  // ---------- geometry helpers (local house coords) ----------
  const colorize = (m, hex) => { const c = B.Color3.FromHexString(hex); const n = m.getTotalVertices(); const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b, 1], i * 4); m.setVerticesData(B.VertexBuffer.ColorKind, a); return m; };
  function bx(name, w_, h, d, mat, x, y, z, parent, o = {}) {
    const T = o.tile || 1.6, fw = w_ / T, fh = h / T, fd = d / T;
    const faceUV = [new B.Vector4(0, 0, fw, fh), new B.Vector4(0, 0, fw, fh), new B.Vector4(0, 0, fd, fh), new B.Vector4(0, 0, fd, fh), new B.Vector4(0, 0, fw, fd), new B.Vector4(0, 0, fw, fd)];
    const m = B.MeshBuilder.CreateBox(name, { width: w_, height: h, depth: d, faceUV, wrap: true }, s); m.position.set(x, y, z); m.material = mat; m.parent = parent; m.isPickable = false;
    if (o.rx) m.rotation.x = o.rx; if (o.ry) m.rotation.y = o.ry; if (o.rz) m.rotation.z = o.rz; if (o.cam) m.metadata = { cam: true }; if (o.col) colorize(m, o.col); if (parent === shell) m.receiveShadows = true; return m;
  }
  const bb = (name, x0, x1, y0, y1, z0, z1, mat, parent, o) => bx(name, x1 - x0, y1 - y0, z1 - z0, mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, parent, o);
  const cyl = (name, h, d, mat, x, y, z, parent, o = {}) => { const m = B.MeshBuilder.CreateCylinder(name, { height: h, diameterTop: o.dt ?? d, diameterBottom: d, tessellation: o.tess || 10 }, s); m.position.set(x, y, z); m.material = mat; m.parent = parent; m.isPickable = false; if (o.rx) m.rotation.x = o.rx; if (o.rz) m.rotation.z = o.rz; if (o.col) colorize(m, o.col); return m; };
  const sph = (name, d, mat, x, y, z, parent, sc) => { const m = B.MeshBuilder.CreateSphere(name, { diameter: d, segments: 6 }, s); m.position.set(x, y, z); m.material = mat; m.parent = parent; m.isPickable = false; if (sc) m.scaling.set(...sc); return m; };
  const disc = (name, r, mat, x, y, z, parent, sx = 1) => { const m = B.MeshBuilder.CreateDisc(name, { radius: r, tessellation: 28 }, s); m.rotation.x = Math.PI / 2; m.scaling.y = sx; m.position.set(x, y, z); m.material = mat; m.parent = parent; m.isPickable = false; return m; };
  // wall plate along 'x' (at z = fixed) or 'z' (at x = fixed) with rectangular holes [a0, a1, yLo, yHi]
  function plate(name, axis, fixed, a0, a1, y0, y1, t, holes, mat, parent, o) {
    const cuts = [a0, a1]; for (const h of holes) for (const v of [h[0], h[1]]) if (v > a0 && v < a1) cuts.push(v); const cs = [...new Set(cuts)].sort((p, q) => p - q);
    for (let i = 0; i < cs.length - 1; i++) { const c0 = cs[i], c1 = cs[i + 1]; if (c1 - c0 < 0.005) continue; const am = (c0 + c1) / 2;
      const hs = holes.filter(h => h[0] <= am && h[1] >= am).map(h => [h[2], h[3]]).sort((p, q) => p[0] - q[0]); let y = y0; const sp = [];
      for (const [yl, yh] of hs) { if (yl > y) sp.push([y, Math.min(yl, y1)]); y = Math.max(y, yh); } if (y < y1) sp.push([y, y1]);
      for (const [ya, yb] of sp) { if (yb - ya < 0.005) continue; if (axis === 'x') bb(name, c0, c1, ya, yb, fixed - t / 2, fixed + t / 2, mat, parent, o); else bb(name, fixed - t / 2, fixed + t / 2, ya, yb, c0, c1, mat, parent, o); } }
  }
  // interior lining of a box room: walls inset from the shell, floor + ceiling; holes per side: xn (x = x0 side), xp, zn, zp
  function liner(parent, r, mats, holes = {}, o = {}) {
    const t = 0.04, e = 0.04; const L = (n) => holes[n] || [];
    if (!o.skip?.includes('xn')) plate('lnW', 'z', r.x0 + e, r.z0, r.z1, r.y0, r.y1, t, L('xn'), mats.wall, parent, o);
    if (!o.skip?.includes('xp')) plate('lnE', 'z', r.x1 - e, r.z0, r.z1, r.y0, r.y1, t, L('xp'), mats.wall, parent, o);
    if (!o.skip?.includes('zn')) plate('lnS', 'x', r.z0 + e, r.x0, r.x1, r.y0, r.y1, t, L('zn'), mats.wall, parent, o);
    if (!o.skip?.includes('zp')) plate('lnN', 'x', r.z1 - e, r.x0, r.x1, r.y0, r.y1, t, L('zp'), mats.wall, parent, o);
    if (mats.floor) for (const q of rectMinus(r.x0, r.x1, r.z0, r.z1, o.floorHoles || [])) bb('lnF', q[0], q[1], r.y0 - 0.03, r.y0, q[2], q[3], mats.floor, parent, o);
    if (mats.ceil) for (const q of rectMinus(r.x0, r.x1, r.z0, r.z1, o.ceilHoles || [])) bb('lnC', q[0], q[1], r.y1 - 0.03, r.y1 - 0.005, q[2], q[3], mats.ceil, parent, o);
  }
  // ---------- physics helpers (world coords inside) ----------
  const col = (x0, x1, z0, z1, bottom = null, top = null) => { const b = w.addBox(hx + (x0 + x1) / 2, hz + (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2); if (bottom != null) b.bottom = bottom; if (top != null) b.top = top; return b; };
  const unbox = (b) => { const i = w.boxes.indexOf(b); if (i >= 0) w.boxes.splice(i, 1); };
  const ground = (x0, x1, z0, z1, y, on = () => true) => w.groundOverrides.push((x, z) => { const lx = x - hx, lz = z - hz; return (lx > x0 && lx < x1 && lz > z0 && lz < z1 && on()) ? y : null; });
  // a wall collider with walk-through windows: blocks every height except feet near each window's floor (yLo)
  function wallCol(axis, fixed, a0, a1, hw, wins) {
    const cuts = [a0, a1]; for (const o of wins) for (const v of [o[0], o[1]]) if (v > a0 && v < a1) cuts.push(v); const cs = [...new Set(cuts)].sort((p, q) => p - q);
    for (let i = 0; i < cs.length - 1; i++) { const c0 = cs[i], c1 = cs[i + 1], am = (c0 + c1) / 2; const ys = wins.filter(o => o[0] <= am && o[1] >= am).map(o => o[2]).sort((p, q) => p - q);
      const add = (bottom, top) => axis === 'x' ? col(c0, c1, fixed - hw, fixed + hw, bottom, top) : col(fixed - hw, fixed + hw, c0, c1, bottom, top);
      if (!ys.length) { add(null, null); continue; }
      add(null, ys[0]); for (let j = 0; j < ys.length - 1; j++) add(ys[j] + 2.0, ys[j + 1]); add(ys[ys.length - 1] + 2.0, null); }
  }
  // walkable stairs: along 'x' or 'z' from a0 stepping dir (+1/-1), n steps of run; cross range b0..b1; step i surface y0 + rise*(i+1).
  // Under every step sits a solid collider whose top is one riser below the step, so you can't walk under the flight from below.
  function stairs(o) { const { axis, a0, dir, n, run, b0, b1, y0, rise } = o; const on = o.on || (() => true); const steps = [];
    for (let i = 0; i < n; i++) { const p = a0 + dir * i * run, q = a0 + dir * (i + 1) * run; const lo = Math.min(p, q), hi = Math.max(p, q); steps.push({ lo, hi, y: y0 + rise * (i + 1) }); }
    const amin = Math.min(...steps.map(st => st.lo)), amax = Math.max(...steps.map(st => st.hi));
    w.groundOverrides.push((x, z) => { if (!on()) return null; const lx = x - hx, lz = z - hz; const a = axis === 'x' ? lx : lz, b = axis === 'x' ? lz : lx; if (b <= b0 || b >= b1 || a <= amin || a >= amax) return null;
      for (const st of steps) if (a >= st.lo && a < st.hi) return st.y; return null; });
    const solids = steps.map(st => { const bxx = axis === 'x' ? col(st.lo, st.hi, b0, b1, o.bottom ?? null, st.y - Math.abs(rise)) : col(b0, b1, st.lo, st.hi, o.bottom ?? null, st.y - Math.abs(rise)); bxx.under = 1; return bxx; });
    if (o.offUntil) { solids.forEach(unbox); o.offUntil.push(() => solids.forEach(b => w.boxes.push(b))); }
    return steps; }
  const rooms = {}, doors = {};
  const room = (name, aabb, lightOpts) => { const root = new B.TransformNode('room_' + name, s); root.parent = R; const r = { name, aabb, root, noHemi: !!lightOpts.noHemi, frame: null, chest: null };
    const l = new B.PointLight('roomL_' + name, V3(...lightOpts.pos), s); l.parent = R; l.diffuse = B.Color3.FromHexString(lightOpts.col || '#ffc890'); l.intensity = lightOpts.i ?? 1.1; l.range = lightOpts.range ?? 8; l.metadata = { global: true }; l.setEnabled(false); r.light = l; rooms[name] = r; return r; };
  // golden memory frame (its memory: memories-data.js HOME_MEMORIES)
  function frame(r, x, y, z, ry) { const n = new B.TransformNode('memFrame_' + r.name, s); n.parent = r.root; n.position.set(x, y, z); n.rotation.y = ry;
    bb('frameCanvas', -0.34, 0.34, -0.44, 0.44, -0.012, 0.012, M.canvas, n); bb('frameG', -0.42, 0.42, 0.44, 0.52, -0.035, 0.035, M.gold, n); bb('frameG', -0.42, 0.42, -0.52, -0.44, -0.035, 0.035, M.gold, n);
    bb('frameG', -0.42, -0.34, -0.44, 0.44, -0.035, 0.035, M.gold, n); bb('frameG', 0.34, 0.42, -0.44, 0.44, -0.035, 0.035, M.gold, n);
    r.frame = { slot: 'home_' + r.name, written: false, pos: V3(hx + x, y, hz + z) }; return n; }
  function chest(r, x, y, z, yaw) { const c = makeChest(V3(x, y, z), yaw); c.root.parent = r.root; c.root.getChildMeshes().forEach(m => { m.metadata = Object.assign(m.metadata || {}, { dynamic: true }); m.isPickable = false; });
    r.chest = { obj: c, pos: V3(hx + x, y, hz + z), y }; return c; }
  // shelf unit with vertex-coloured book rows
  const BOOKC = ['#7a1f2b', '#2e2a4a', '#4a3a24', '#5a2a6a', '#a07a2a', '#24463a', '#8a5a2a', '#3a2030', '#c9b48a'];
  function shelfUnit(parent, axis, x, z, len, h, depth, rows, faceDir, opts = {}) {
    // axis: 'x' = runs along x (backed against a z wall), 'z' = runs along z; faceDir: +1/-1 = which way the books face
    const along = axis === 'x', cx = x, cz = z; const W_ = along ? len : depth, D_ = along ? depth : len;
    bx('shelfBack', along ? len : 0.05, h, along ? 0.05 : len, M.dark, along ? cx : cx - faceDir * depth / 2, h / 2 + opts.y0, along ? cz - faceDir * depth / 2 : cz, parent);
    for (const sd of [-1, 1]) bx('shelfSide', along ? 0.05 : depth, h, along ? depth : 0.05, M.dark, along ? cx + sd * len / 2 : cx, h / 2 + opts.y0, along ? cz : cz + sd * len / 2, parent);
    for (let r = 0; r <= rows; r++) { const y = opts.y0 + 0.04 + r * (h - 0.08) / rows; bx('shelfBoard', W_, 0.04, D_, M.dark, cx, y, cz, parent);
      if (r === rows || opts.empty?.includes(r)) continue; let a = -len / 2 + 0.06;
      while (a < len / 2 - 0.12) { const bw = 0.05 + rnd() * 0.06, bh = (h / rows - 0.12) * (0.62 + rnd() * 0.32), bd = depth * (0.6 + rnd() * 0.25);
        if (rnd() < 0.08) { a += 0.12; continue; }
        const c = (opts.palette || BOOKC)[Math.floor(rnd() * (opts.palette || BOOKC).length)];
        if (along) bx('book', bw, bh, bd, M.color, cx + a + bw / 2, y + 0.02 + bh / 2, cz - faceDir * (depth - bd) / 2 + 0.01 * faceDir, parent, { col: c });
        else bx('book', bd, bh, bw, M.color, cx - faceDir * (depth - bd) / 2, y + 0.02 + bh / 2, cz + a + bw / 2, parent, { col: c });
        a += bw + 0.005; } }
  }
  const lamp = (parent, x, y, z, mat = M.warm) => { cyl('lampCord', 0.6, 0.02, M.trim, x, y + 0.3, z, parent); const g = sph('lampBulb', 0.2, mat, x, y - 0.05, z, parent); cyl('lampShade', 0.18, 0.42, M.trim, x, y + 0.08, z, parent, { dt: 0.12, tess: 12 }); return g; };
  const sconce = (parent, x, y, z) => { bb('sconcePlate', x - 0.06, x + 0.06, y - 0.15, y + 0.15, z - 0.06, z + 0.06, M.brass, parent); sph('sconceGlow', 0.14, M.warm, x, y + 0.08, z, parent); };
  const rugRect = (parent, x0, x1, z0, z1, y, mat) => bb('rug', x0, x1, y, y + 0.015, z0, z1, mat, parent);

  // ======================================================================================================
  // HOUSE SHELL CHANGES: split the left + back wall colliders around the doorways, the under-stairs panelling
  // ======================================================================================================
  unbox(w.houseWalls.left); unbox(w.houseWalls.back);
  wallCol('z', -X, K, H.front, 0.2, [[...OPENINGS.hearth, FL], [...OPENINGS.wardrobe, LF], [...OPENINGS.rooftop, AT]]);
  wallCol('x', K, -X, X, 0.2, [[...OPENINGS.pantry, FL], [...OPENINGS.library, FL], [...OPENINGS.manor, FL]]);
  // under the main stairs: a panelled wall following the stair underside (it used to be open), with the cellar door in it
  const SX = X - 0.95, SZ = 4.3, SD = 0.95, SR = 0.4; const CD = [-4.2, -3.15], CDH = 2.5; // cellar door z range, height
  { const cuts = [SZ - 9 * SD, SZ, CD[0], CD[1]]; for (let i = 0; i <= 9; i++) cuts.push(SZ - i * SD); const cs = [...new Set(cuts.map(v => +v.toFixed(3)))].sort((p, q) => p - q);
    for (let i = 0; i < cs.length - 1; i++) { const z0 = cs[i], z1 = cs[i + 1], zm = (z0 + z1) / 2; const st = Math.min(8, Math.floor((SZ - zm) / SD)); const top = FL + SR * (st + 1) - 0.16;
      const inDoor = zm > CD[0] && zm < CD[1]; bb('underStair', SX - 0.88, SX - 0.82, inDoor ? FL + CDH : FL, top, z0, z1, M.inWood, shell, { cam: true }); }
    bb('underStairBack', SX - 0.85, X - 0.15, FL, LF - 0.13, SZ - 9 * SD - 0.06, SZ - 9 * SD, M.inWood, shell, { cam: true });
    col(SX - 0.85, X - 0.15, SZ - 9 * SD - 0.08, SZ - 9 * SD + 0.02, FL, LF - 0.3); }
  unbox(w.stairRail);
  { const r1 = col(SX - 0.9, SX - 0.8, CD[1], SZ); r1.bottom = FL + 0.8; const r2 = col(SX - 0.9, SX - 0.8, SZ - 9 * SD, CD[1]); r2.bottom = FL + 2.6; } // gap at the door for ground level only
  // chimney breast passage jamb (the breast was rebuilt in meadow-house.js with a passage beside the fire)
  col(-X + 0.15, -X + 1.15, OPENINGS.hearth[0] - 0.45, OPENINGS.hearth[0], null, 3.45);

  // ======================================================================================================
  // STONE WING (west): Hearth Room (ground), Wardrobe + Song Room (loft level), Rooftop deck (attic level)
  // ======================================================================================================
  const WG = WING, ox = WG.ox, ex = WG.x1;
  bb('wingFound', ox - 0.1, ex, -0.6, 0.33, WG.oz0 - 0.1, WG.oz1 + 0.1, M.stone, shell);
  for (const [a, b_, c, d] of [[ox, WG.x0, WG.oz0, WG.oz1], [WG.x0, ex, WG.oz0, WG.z0], [WG.x0, ex, WG.z1, WG.oz1]]) bb('wingWall', a, b_, 0.3, 8.2, c, d, M.stone, shell, { cam: true, tile: 2.2 });
  bb('wingCap', ox - 0.06, WG.x0 + 0.03, 8.2, 8.3, WG.oz0 - 0.06, WG.oz1 + 0.06, M.trim, shell); for (const z of [WG.oz0, WG.oz1]) bb('wingCap', WG.x0, ex, 8.2, 8.3, z - 0.18, z + 0.18, M.trim, shell);
  const chimHole = [[CHIM.x0, CHIM.x1 + 0.2, CHIM.z0, CHIM.z1]];
  for (const q of rectMinus(WG.x0, ex, WG.z0, WG.z1, chimHole)) { bb('wingSlab', q[0], q[1], WG.mid, LF - 0.03, q[2], q[3], M.dark, shell, { cam: true }); bb('wingDeck', q[0], q[1], WG.deck, AT, q[2], q[3], M.dark, shell, { cam: true }); }
  bb('wingSill', ex - 0.06, ex + 0.25, 0.25, FL, OPENINGS.hearth[0], OPENINGS.hearth[1], M.fire, shell); // threshold under the passage
  bb('wingSill', ex - 0.06, ex + 0.25, LF - 0.2, LF, OPENINGS.wardrobe[0], OPENINGS.wardrobe[1], M.dark, shell);
  // closed shutters on the outside (the wing has no windows: from outside it reads as the chimney's stone wing)
  for (const z of [-3.9, -1.2]) for (const [y0, y1] of [[1.2, 2.8], [4.6, 6.0]]) { bb('wingRecess', ox - 0.04, ox + 0.02, y0, y1, z - 0.55, z + 0.55, M.soot, shell); for (const sd of [-1, 1]) bb('shutter', ox - 0.1, ox - 0.03, y0 + 0.02, y1 - 0.02, z + (sd < 0 ? -0.56 : 0.01), z + (sd < 0 ? -0.01 : 0.56), M.dark, shell); }
  for (const [a, b_, c, d] of [[ox, WG.x0, WG.oz0, WG.oz1], [WG.x0, ex, WG.oz0, WG.z0], [WG.x0, ex, WG.z1, WG.oz1]]) col(a, b_, c, d);
  ground(WG.x0, ex, WG.z0, WG.z1, FL); ground(WG.x0, ex, WG.z0, WG.z1, LF); ground(WG.x0, ex, WG.z0, WG.z1, AT);
  ground(ex - 0.1, -X + 1.2, OPENINGS.hearth[0], OPENINGS.hearth[1], FL); // through the passage

  // ---------- Hearth Room ----------
  { const r = room('hearth', [WG.x0, ex, FL, WG.mid, WG.z0, WG.z1], { pos: [-12.6, 1.4, -1.5], col: '#ff9a50', i: 1.3, range: 9 }); const P = r.root, y0 = FL, y1 = WG.mid;
    liner(P, { x0: WG.x0, x1: ex, z0: WG.z0, z1: WG.z1, y0, y1 }, { wall: M.fire, floor: M.floor, ceil: M.dark }, { xp: [[OPENINGS.hearth[0], OPENINGS.hearth[1], FL - 1, 2.6]] });
    // the chimney's back: a second hearth facing west
    bb('chimLine', CHIM.x0 - 0.04, CHIM.x0, y0, y1, CHIM.z0, CHIM.z1, M.fire, P); for (const z of [CHIM.z0 - 0.04, CHIM.z1]) bb('chimLine', CHIM.x0, ex - 0.05, y0, y1, z, z + 0.04, M.fire, P);
    bb('hearth2Box', CHIM.x0 - 0.06, CHIM.x0 - 0.02, y0 + 0.15, y0 + 1.15, -2.1, -0.9, M.soot, P); bb('hearth2Mantel', CHIM.x0 - 0.35, CHIM.x0, y0 + 1.45, y0 + 1.6, -2.55, -0.45, M.dark, P);
    bb('hearth2Stone', CHIM.x0 - 0.9, CHIM.x0, y0, y0 + 0.14, -2.4, -0.6, M.fire, P);
    sph('hearth2Ember', 0.5, M.ember, CHIM.x0 - 0.2, y0 + 0.32, -1.5, P, [0.6, 0.45, 1.5]); cyl('hearth2Flame', 0.55, 0.36, M.warm, CHIM.x0 - 0.22, y0 + 0.6, -1.5, P, { dt: 0, tess: 6 });
    rugRect(P, -14.6, -12.2, -2.9, -0.1, y0, M.rugRed);
    for (const z of [-2.7, -0.3]) { const yaw = z < -1.5 ? 0.5 : -0.5; const n = new B.TransformNode('armchair', s); n.parent = P; n.position.set(-13.6, y0, z); n.rotation.y = yaw;
      bb('acSeat', -0.45, 0.45, 0.2, 0.55, -0.4, 0.4, M.velvet, n); bb('acBack', -0.45, -0.25, 0.55, 1.25, -0.4, 0.4, M.velvet, n); for (const sd of [-1, 1]) bb('acArm', -0.45, 0.45, 0.2, 0.8, sd * 0.4 - 0.08, sd * 0.4 + 0.08, M.velvet, n); }
    bb('sideTable', -14.25, -13.85, y0, y0 + 0.6, -1.7, -1.3, M.dark, P); cyl('candle', 0.22, 0.08, pbr('wax', { color: '#f4ecdf', rough: 0.6 }), -14.05, y0 + 0.71, -1.5, P); sph('candleFl', 0.06, M.warm, -14.05, y0 + 0.86, -1.5, P);
    for (let i = 0; i < 9; i++) cyl('log', 0.9, 0.2, pbr('barkMat', { tex: Tex.bark(s), uv: 1, bump: Tex.normalNoise(s, 'tNrmB', 60), bumpLevel: 1, rough: 0.95 }), -11.0 + (i % 3) * 0.24, y0 + 0.1 + Math.floor(i / 3) * 0.19, -4.6 - (i % 2) * 0.05, P, { rz: Math.PI / 2, tess: 8 });
    shelfUnit(P, 'z', WG.x0 + 0.3, -3.6, 2.2, 2.4, 0.4, 4, 1, { y0 });
    for (const z of [-4.8, 0.0]) sconce(P, WG.x0 + 0.1, y0 + 2.1, z);
    for (const x of [-14.2, -12.4]) bb('ceilBeam', x - 0.12, x + 0.12, y1 - 0.25, y1 - 0.03, WG.z0, WG.z1, M.trim, P);
    chest(r, -14.9, y0, -5.0, Math.PI / 2 + 0.3); frame(r, -12.6, y0 + 2.0, WG.z0 + 0.09, Math.PI);
  }
  // fireplace door: a stone slab in the passage mouth that sinks into the floor when you poke the fire
  { const n = new B.TransformNode('door_hearth', s); n.parent = R; const [p0, p1] = OPENINGS.hearth;
    const slab = bb('hearthDoor', -X + 1.03, -X + 1.15, FL, 2.6, p0, p1, M.fire, n); slab.metadata = { dynamic: true };
    const c = col(-X + 1.0, -X + 1.17, p0, p1, null, 2.6);
    doors.hearth = { node: n, label: 'Poke the fire', verb: 'Poke', at: [-8.2, FL, -1.5], y: FL, dur: 1.8, colliders: [c],
      apply: (k) => { n.position.y = -2.45 * k; }, onStart: () => { if (w.fire) { w.fire.k = 2.4; setTimeout(() => { w.fire.k = 1; }, 1600); FX.burst(V3(hx - X + 1.15, FL + 0.8, hz - 1.5), '#ffb04a', 28, { up: 1.5, g: 2 }); } } };
  }

  // ---------- Wardrobe (loft level, wing) ----------
  const PZ = [-2.95, -2.75], SDOOR = [-14.2, -13.2]; // wardrobe | song room partition and its door (x range)
  bb('wingPart', WG.x0, SDOOR[0], LF - 0.03, WG.deck, PZ[0], PZ[1], M.inWood, shell, { cam: true }); bb('wingPart', SDOOR[1], CHIM.x0, LF - 0.03, WG.deck, PZ[0], PZ[1], M.inWood, shell, { cam: true });
  bb('wingPart', SDOOR[0], SDOOR[1], LF + 2.1, WG.deck, PZ[0], PZ[1], M.inWood, shell, { cam: true }); bb('wingPart', CHIM.x0, ex, LF - 0.03, WG.deck, PZ[0], PZ[1], M.inWood, shell, { cam: true });
  col(WG.x0, SDOOR[0], PZ[0], PZ[1], LF, WG.deck); col(SDOOR[1], ex, PZ[0], PZ[1], LF, WG.deck); col(SDOOR[0], SDOOR[1], PZ[0], PZ[1], LF + 2.0, WG.deck);
  { const r = room('wardrobe', [WG.x0, ex, LF, WG.deck, WG.z0, PZ[0]], { pos: [-12.9, LF + 2.2, -4.3], col: '#ffd2a0', i: 1.0, range: 7 }); const P = r.root, y0 = LF, y1 = WG.deck;
    liner(P, { x0: WG.x0, x1: ex, z0: WG.z0, z1: PZ[0], y0, y1 }, { wall: M.inWood, floor: M.floor, ceil: M.dark }, { xp: [[OPENINGS.wardrobe[0], OPENINGS.wardrobe[1], y0 - 1, LF + 2.1]], zp: [[SDOOR[0], SDOOR[1], y0 - 1, LF + 2.1]] });
    rugRect(P, -14.6, -11.2, -5.1, -3.5, y0, M.rugBlue);
    // clothes rails along the west wall: hanging coats and dresses (vertex-coloured), shoe rack under
    const CLO = ['#1a1418', '#5a2a6a', '#ffd23f', '#2e2a4a', '#7a1f2b', '#c9b48a', '#24463a', '#e8e0f0'];
    for (const [z0, z1] of [[-5.45, -3.25]]) { cyl('rail', z1 - z0, 0.04, M.brass, WG.x0 + 0.42, y0 + 1.9, (z0 + z1) / 2, P, { rx: Math.PI / 2 }); for (const z of [z0, z1]) bb('railPost', WG.x0 + 0.38, WG.x0 + 0.46, y0, y0 + 1.95, z - 0.04, z + 0.04, M.dark, P);
      for (let z = z0 + 0.12; z < z1 - 0.1; z += 0.13 + rnd() * 0.05) { const L = 0.8 + rnd() * 0.5; bb('cloth', WG.x0 + 0.2, WG.x0 + 0.64, y0 + 1.86 - L, y0 + 1.86, z - 0.03, z + 0.03, M.color, P, { col: CLO[Math.floor(rnd() * CLO.length)] }); } }
    bb('shoeRack', WG.x0 + 0.15, WG.x0 + 0.7, y0, y0 + 0.25, -5.45, -3.25, M.dark, P);
    for (let i = 0; i < 6; i++) bb('shoe', WG.x0 + 0.25, WG.x0 + 0.55, y0 + 0.25, y0 + 0.36, -5.3 + i * 0.35, -5.2 + i * 0.35, M.color, P, { col: CLO[i] });
    // tall mirror and the dresser with the music box (the Song Room door trigger)
    bb('mirrorFrame', -13.0, -12.0, y0 + 0.1, y0 + 2.1, WG.z0 + 0.04, WG.z0 + 0.1, M.gold, P); bb('mirror', -12.92, -12.08, y0 + 0.18, y0 + 2.02, WG.z0 + 0.1, WG.z0 + 0.12, M.glass, P);
    bb('dresser', -11.7, -10.45, y0, y0 + 0.95, -3.75, -3.05, M.dark, P); for (let i = 0; i < 3; i++) bb('drawerPull', -11.15, -11.0, y0 + 0.2 + i * 0.28, y0 + 0.24 + i * 0.28, -3.78, -3.74, M.brass, P);
    lamp(P, -12.9, y1 - 0.6, -4.3);
    chest(r, -14.0, y0, -5.15, 0); frame(r, -14.1, y0 + 1.75, WG.z0 + 0.09, Math.PI);
  }
  // music box on the dresser (always visible once the wardrobe is open; it is the Song Room trigger)
  const musicBox = new B.TransformNode('musicBox', s); musicBox.parent = rooms.wardrobe.root; musicBox.position.set(-11.05, LF + 0.95, -3.4);
  bb('mbBox', -0.16, 0.16, 0, 0.16, -0.11, 0.11, M.velvet, musicBox); bb('mbLid', -0.17, 0.17, 0.16, 0.19, -0.12, 0.12, M.gold, musicBox);
  const crank = cyl('mbCrank', 0.12, 0.02, M.brass, 0.22, 0.08, 0, musicBox, { rz: Math.PI / 2 }); crank.metadata = { dynamic: true };
  // wardrobe on the loft: its doors swing open and the back panel turns aside into the stone wing
  { const n = new B.TransformNode('door_wardrobe', s); n.parent = R; const [w0, w1] = OPENINGS.wardrobe; const Z0 = w0 - 0.15, Z1 = w1 + 0.1, XB = -X + 0.15, XF = -X + 0.8, TOP = LF + 2.35;
    const body = [bb('wdSide', XB, XF, LF, TOP, Z0, Z0 + 0.05, M.dark, n), bb('wdSide', XB, XF, LF, TOP, Z1 - 0.05, Z1, M.dark, n), bb('wdTop', XB - 0.02, XF + 0.04, TOP, TOP + 0.12, Z0 - 0.04, Z1 + 0.04, M.trim, n), bb('wdBase', XB, XF, LF, LF + 0.08, Z0, Z1, M.dark, n)];
    body.forEach(m => m.metadata = { dynamic: true });
    const leaves = [-1, 1].map(sd => { const hp = new B.TransformNode('wdHinge', s); hp.parent = n; hp.position.set(XF, LF, sd < 0 ? Z0 : Z1); const lw = (Z1 - Z0) / 2;
      const lf = bb('wdLeaf', -0.03, 0.01, 0.1, TOP - LF - 0.02, sd < 0 ? 0 : -lw, sd < 0 ? lw : 0, M.dark, hp); const kn = bb('wdKnob', 0.01, 0.05, 1.05, 1.15, sd < 0 ? lw - 0.1 : -lw + 0.05, sd < 0 ? lw - 0.05 : -lw + 0.1, M.brass, hp);
      lf.metadata = kn.metadata = { dynamic: true }; return { hp, sd }; });
    const bp = new B.TransformNode('wdBackHinge', s); bp.parent = n; bp.position.set(XB + 0.03, LF, w0); const back = bb('wdBack', -0.02, 0.02, 0.08, TOP - LF, 0, w1 - w0, M.dark, bp); back.metadata = { dynamic: true };
    const cBody = col(XB, XF, Z0, Z1, LF, TOP); const cS = [col(XB, XF, Z0, Z0 + 0.06, LF, TOP), col(XB, XF, Z1 - 0.06, Z1, LF, TOP)]; cS.forEach(unbox);
    ground(-X - 0.25, XF, w0, w1, LF);
    doors.wardrobe = { node: n, label: 'Open the wardrobe', verb: 'Open', at: [-8.75, LF, (Z0 + Z1) / 2], y: LF, dur: 1.6, colliders: [cBody],
      apply: (k) => { const a = Math.min(1, k * 1.6), b_ = Math.max(0, (k - 0.45) / 0.55); for (const l of leaves) l.hp.rotation.y = l.sd * -1.75 * a; bp.rotation.y = -1.5 * b_; },
      onDone: () => cS.forEach(b => w.boxes.push(b)) };
  }

  // ---------- Song Room (loft level, wing, beside the Wardrobe) ----------
  { const r = room('song', [WG.x0, ex, LF, WG.deck, PZ[1], WG.z1], { pos: [-13.4, LF + 2.2, -1.2], col: '#e0a0ff', i: 1.1, range: 7 }); const P = r.root, y0 = LF, y1 = WG.deck;
    liner(P, { x0: WG.x0, x1: ex, z0: PZ[1], z1: WG.z1, y0, y1 }, { wall: M.inWood, floor: M.floor, ceil: M.dark }, { zn: [[SDOOR[0], SDOOR[1], y0 - 1, LF + 2.1]] });
    bb('chimLine', CHIM.x0 - 0.04, CHIM.x0, y0, y1, CHIM.z0, CHIM.z1, M.fire, P); for (const z of [CHIM.z0 - 0.04, CHIM.z1]) bb('chimLine', CHIM.x0, ex - 0.05, y0, y1, z, z + 0.04, M.fire, P);
    disc('songRug', 1.3, M.rug, -13.4, y0 + 0.02, -1.2, P);
    // upright piano against the west wall
    { const px = WG.x0 + 0.35; bb('piano', WG.x0 + 0.05, px + 0.3, y0, y0 + 1.3, -2.2, -0.6, M.black, P); bb('pianoKeys', px + 0.3, px + 0.55, y0 + 0.72, y0 + 0.78, -2.1, -0.7, pbr('keysMat', { color: '#efeaf6', rough: 0.4 }), P);
      bb('pianoKeyBed', px + 0.3, px + 0.58, y0 + 0.62, y0 + 0.72, -2.15, -0.65, M.black, P); bb('pianoBench', px + 0.75, px + 1.15, y0, y0 + 0.5, -1.8, -1.0, M.dark, P); }
    // guitar on a stand, microphone, vinyl shelf, string of warm lights
    { const g = new B.TransformNode('guitar', s); g.parent = P; g.position.set(-12.4, y0, -2.35); g.rotation.y = 0.4; sph('gBody', 0.42, M.dark, 0, 0.32, 0, g, [1, 1.25, 0.32]); sph('gBody2', 0.32, M.dark, 0, 0.62, 0, g, [1, 1.1, 0.32]);
      bb('gNeck', -0.03, 0.03, 0.75, 1.35, -0.02, 0.02, M.trim, g); bb('gStand', -0.15, 0.15, 0, 0.18, -0.15, 0.15, M.iron, g); }
    cyl('micStand', 1.5, 0.04, M.iron, -12.6, y0 + 0.75, -0.2, P); sph('micHead', 0.14, pbr('micMat', { color: '#ff4fd8', metal: 0.8, rough: 0.25, emissive: '#ff2fb8', ei: 0.4 }), -12.6, y0 + 1.55, -0.2, P);
    shelfUnit(P, 'x', -14.3, WG.z1 - 0.25, 2.2, 1.6, 0.36, 3, -1, { y0, palette: ['#111111', '#1a1a1a', '#c04dff', '#ffd23f', '#e04060', '#2a2a2a'] });
    for (let i = 0; i < 12; i++) { const t = i / 11; sph('stringLight', 0.07, M.warm, WG.x0 + 0.15 + t * 4.2, y1 - 0.25 - Math.sin(t * Math.PI) * 0.3, -2.6, P); }
    lamp(P, -13.4, y1 - 0.6, -1.2, M.purple);
    chest(r, -11.3, y0, 0.0 - 0.15, Math.PI); frame(r, WG.x0 + 0.09, y0 + 1.9, -1.4, -Math.PI / 2);
  }
  // song door: the panel beside the dresser slides along the wardrobe-side wall
  { const n = new B.TransformNode('door_song', s); n.parent = R; const pnl = bb('songDoor', SDOOR[0], SDOOR[1], LF, LF + 2.1, PZ[0] - 0.06, PZ[0] - 0.02, M.inWood, n); pnl.metadata = { dynamic: true };
    const knob = bb('songDoorTrim', SDOOR[0] + 0.05, SDOOR[1] - 0.05, LF + 2.0, LF + 2.05, PZ[0] - 0.08, PZ[0] - 0.06, M.trim, n); knob.metadata = { dynamic: true };
    const c = col(SDOOR[0], SDOOR[1], PZ[0] - 0.08, PZ[1], LF, LF + 2.2);
    doors.song = { node: n, label: 'Wind the music box', verb: 'Wind', at: [-11.05, LF, -3.4], y: LF, dur: 2.0, colliders: [c], needs: 'wardrobe', apply: (k) => { n.position.x = -1.08 * k; crank.rotation.x = k * 12; } };
  }

  // ---------- Rooftop deck (on the wing, attic level) ----------
  { const r = room('rooftop', [WG.x0, ex, AT, AT + 3, WG.z0, WG.z1], { pos: [-13.2, AT + 1.6, -2.6], col: '#ffc890', i: 0.9, range: 8 }); const P = r.root, y0 = AT;
    rugRect(P, -15.2, -12.8, -5.2, -3.4, y0, M.rugBlue); for (const z of [-4.9, -3.7]) bb('lounger', -15.1, -13.1, y0, y0 + 0.28, z - 0.32, z + 0.32, M.velvet, P);
    const tel = new B.TransformNode('roofTelescope', s); tel.parent = P; tel.position.set(-12.2, y0, 0.0);
    for (let i = 0; i < 3; i++) { const lg = bb('tLeg', -0.02, 0.02, 0, 1.2, -0.02, 0.02, M.black, tel); lg.position.set(Math.cos(i * 2.1) * 0.25, 0.55, Math.sin(i * 2.1) * 0.25); lg.rotation.z = Math.cos(i * 2.1) * 0.25; lg.rotation.x = -Math.sin(i * 2.1) * 0.25; }
    const tube = cyl('tTube', 1.2, 0.2, pbr('telMat', { color: '#1d1a22', metal: 0.7, rough: 0.35 }), 0, 1.3, 0.2, tel, { dt: 0.14, tess: 12 }); tube.rotation.x = 1.0;
    for (const [x, z] of [[WG.x0 + 0.1, WG.z0 + 0.1], [WG.x0 + 0.1, WG.z1 - 0.1], [ex - 0.25, WG.z0 + 0.1]]) cyl('lightPost', 1.8, 0.06, M.dark, x, y0 + 0.9 + 1.0, z, P);
    const fest = (a, b_) => { for (let i = 0; i <= 10; i++) { const t = i / 10; sph('fest', 0.08, M.warm, a[0] + (b_[0] - a[0]) * t, y0 + 2.75 - Math.sin(t * Math.PI) * 0.35, a[1] + (b_[1] - a[1]) * t, P); } };
    fest([WG.x0 + 0.1, WG.z0 + 0.1], [WG.x0 + 0.1, WG.z1 - 0.1]); fest([WG.x0 + 0.1, WG.z0 + 0.1], [ex - 0.25, WG.z0 + 0.1]);
    bb('roofTable', -13.0, -12.5, y0, y0 + 0.5, -2.8, -2.3, M.dark, P); sph('roofLantern', 0.16, M.warm, -12.75, y0 + 0.62, -2.55, P);
    chest(r, -15.1, y0, -1.4, Math.PI / 2); frame(r, ex - 0.09, y0 + 1.3, -5.1, Math.PI / 2);
  }
  // gable door: a loose board in the attic's west gable swings out onto the deck
  { const n = new B.TransformNode('door_rooftop', s); n.parent = R; const [d0, d1] = OPENINGS.rooftop; n.position.set(-X - 0.1, AT, d0);
    const pnl = bb('roofDoor', -0.05, 0.05, 0, 1.85, 0, d1 - d0, M.wood, n); pnl.metadata = { dynamic: true };
    for (const y of [0.4, 1.45]) { const b_ = bb('roofDoorBatten', -0.09, -0.05, y, y + 0.1, 0.05, d1 - d0 - 0.05, M.trim, n); b_.metadata = { dynamic: true }; }
    const c = col(-X - 0.2, -X + 0.2, d0, d1, AT, AT + 1.9); ground(-X - 0.3, -X + 0.25, d0, d1, AT);
    doors.rooftop = { node: n, label: 'Push the loose board', verb: 'Push', at: [-9.2, AT, (d0 + d1) / 2], y: AT, dur: 1.4, colliders: [c], needs: 'attic', apply: (k) => { n.rotation.y = -1.9 * k; } };
  }

  // ======================================================================================================
  // BACK ANNEX: Pantry (behind the fridge) and Library (behind the bookcase)
  // ======================================================================================================
  { const A = ANNEX, top0 = 3.75, top1 = 3.35;
    bb('annexFound', A.ox0 - 0.1, A.ox1 + 0.1, -0.8, 0.33, A.oz0 - 0.1, K - 0.15, M.stone, shell);
    for (const [a, b_, c, d] of [[A.ox0, A.x0, A.oz0, K - 0.15], [A.x1, A.ox1, A.oz0, K - 0.15], [A.x0, A.x1, A.oz0, A.z0]]) { bb('annexWall', a, b_, 0.3, top1 + 0.05, c, d, M.wood, shell, { cam: true }); col(a, b_, c, d); }
    // the side walls rise with the lean-to roof
    for (const x of [A.ox0, A.ox1]) { const g = new B.Mesh('annexGable', s); const zA = A.oz0, zB = K - 0.15, t = 0.25, xs = x === A.ox0 ? [x, x + t] : [x - t, x];
      const P = [], I = []; for (const xx of xs) P.push(xx, top1 + 0.05, zA, xx, top1 + 0.05, zB, xx, top0, zB); I.push(0, 1, 2, 3, 5, 4, 0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 2, 3, 0);
      const I2 = I.concat(I.slice().reverse()); const vd = new B.VertexData(); vd.positions = P; vd.indices = I2; const nr = []; B.VertexData.ComputeNormals(P, I2, nr); vd.normals = nr; vd.uvs = P.map((v, i) => 0).slice(0, (P.length / 3) * 2); vd.applyToMesh(g); g.convertToFlatShadedMesh(); g.material = M.wood; g.parent = shell; g.isPickable = false; g.receiveShadows = true; }
    bb('annexPart', A.part[0], A.part[1], FL, A.ceil, A.z0, A.z1, M.inWood, shell, { cam: true }); col(A.part[0], A.part[1], A.z0, A.z1);
    bb('annexCeil', A.x0, A.x1, A.ceil, A.ceil + 0.1, A.z0, A.z1, M.dark, shell, { cam: true });
    const rl = Math.hypot(K - 0.1 - (A.oz0 - 0.5), top0 - top1 + 0.12), ra = Math.atan2(top0 - top1, K - 0.15 - A.oz0);
    const roofM = bb('annexRoof', A.ox0 - 0.25, A.ox1 + 0.25, -0.1, 0.1, -rl / 2, rl / 2, M.roof, shell, { cam: true }); roofM.position.y = (top0 + top1) / 2 + 0.18; roofM.position.z = (K - 0.1 + A.oz0 - 0.5) / 2; roofM.rotation.x = -ra;
    bb('annexFascia', A.ox0 - 0.25, A.ox1 + 0.25, top1 - 0.1, top1 + 0.22, A.oz0 - 0.55, A.oz0 - 0.45, M.trim, shell);
    ground(A.x0, A.x1, A.z0, K - 0.1, FL); }
  // ---------- Pantry ----------
  { const r = room('pantry', [ANNEX.x0, ANNEX.part[0], FL, ANNEX.ceil, ANNEX.z0, ANNEX.z1], { pos: [-2.0, 2.4, -12.8], col: '#ffd8a0', i: 1.0, range: 6 }); const P = r.root, y0 = FL, y1 = ANNEX.ceil;
    liner(P, { x0: ANNEX.x0, x1: ANNEX.part[0], z0: ANNEX.z0, z1: ANNEX.z1, y0, y1 }, { wall: M.inWood, floor: M.fire, ceil: M.dark }, { zp: [[OPENINGS.pantry[0], OPENINGS.pantry[1], y0 - 1, 2.65]] });
    const JAR = ['#c0392b', '#e6a23c', '#8fbf4a', '#f1e6c8', '#6a2a8a', '#d9822b', '#3a6a3a'];
    const jarShelf = (axis, fixed, a0, a1, face) => { for (let k = 0; k < 4; k++) { const y = y0 + 0.5 + k * 0.55; if (axis === 'z') bb('pShelf', fixed - (face > 0 ? 0 : 0.4), fixed + (face > 0 ? 0.4 : 0), y, y + 0.04, a0, a1, M.dark, P); else bb('pShelf', a0, a1, y, y + 0.04, fixed - (face > 0 ? 0 : 0.4), fixed + (face > 0 ? 0.4 : 0), M.dark, P);
      for (let a = a0 + 0.12; a < a1 - 0.1; a += 0.17 + rnd() * 0.08) { const h = 0.16 + rnd() * 0.12, d = 0.11 + rnd() * 0.05; const c = JAR[Math.floor(rnd() * JAR.length)]; const off = face * 0.2;
        if (axis === 'z') cyl('jar', h, d, M.color, fixed + off, y + 0.04 + h / 2, a, P, { col: c, tess: 8 }); else cyl('jar', h, d, M.color, a, y + 0.04 + h / 2, fixed + off, P, { col: c, tess: 8 }); } } };
    jarShelf('z', ANNEX.x0 + 0.05, ANNEX.z0 + 0.2, ANNEX.z1 - 0.3, 1); jarShelf('x', ANNEX.z0 + 0.05, ANNEX.x0 + 0.5, ANNEX.part[0] - 0.1, 1);
    for (let i = 0; i < 3; i++) sph('sack', 0.55, pbr('roomBurlap', { color: '#9a8058', rough: 1 }), -1.3 + i * 0.12, y0 + 0.24, -14.5 + i * 0.5, P, [1, 0.85, 0.9]);
    cyl('barrel', 0.9, 0.62, M.dark, -1.15, y0 + 0.45, -12.0, P, { tess: 12 }); for (const y of [0.15, 0.75]) cyl('hoop', 0.05, 0.64, M.iron, -1.15, y0 + y, -12.0, P, { tess: 12 });
    for (let i = 0; i < 5; i++) { const x = -3.0 + i * 0.45; cyl('herbCord', 0.4, 0.015, M.trim, x, y1 - 0.25, -11.2, P); sph('herbs', 0.22, pbr('roomHerbs', { color: '#5f7a3a', rough: 0.95 }), x, y1 - 0.55, -11.2, P, [0.8, 1.3, 0.8]); }
    lamp(P, -2.0, y1 - 0.55, -13.0);
    chest(r, -1.4, y0, -13.4, -Math.PI / 2); frame(r, ANNEX.part[0] - 0.09, y0 + 1.75, -12.5, Math.PI / 2);
  }
  // pantry door: the kitchen lever slides the fridge aside
  { const n = new B.TransformNode('door_pantry', s); n.parent = R; const LX = -3.75; const lb = bb('leverPlate', LX - 0.08, LX + 0.08, 1.55, 1.95, K + 0.15, K + 0.19, M.iron, n);
    const lp = new B.TransformNode('leverPivot', s); lp.parent = n; lp.position.set(LX, 1.75, K + 0.2); const lh = cyl('leverHandle', 0.36, 0.035, M.brass, 0, 0.18, 0.02, lp); const lk = sph('leverKnob', 0.08, pbr('redBookMat'), 0, 0.37, 0.02, lp);
    lp.rotation.x = 0.35; [lb, lh, lk].forEach(m => m.metadata = { dynamic: true });
    const fr = w.fridge; fr.mesh.metadata = Object.assign(fr.mesh.metadata || {}, { dynamic: true }); const fx0 = fr.mesh.position.x, bx0 = fr.box.x;
    doors.pantry = { node: n, label: 'Pull the lever', verb: 'Pull', at: [LX, FL, -9.35], y: FL, dur: 1.7, colliders: [],
      apply: (k) => { lp.rotation.x = 0.35 - Math.min(1, k * 3) * 1.2; const f = Math.max(0, (k - 0.25) / 0.75); fr.mesh.position.x = fx0 + 1.05 * f; fr.box.x = bx0 + 1.05 * f; } };
  }
  // ---------- Library ----------
  { const r = room('library', [ANNEX.part[1], ANNEX.x1, FL, ANNEX.ceil, ANNEX.z0, ANNEX.z1], { pos: [2.1, 2.5, -12.9], col: '#ffcf96', i: 1.2, range: 7 }); const P = r.root, y0 = FL, y1 = ANNEX.ceil;
    liner(P, { x0: ANNEX.part[1], x1: ANNEX.x1, z0: ANNEX.z0, z1: ANNEX.z1, y0, y1 }, { wall: M.dark, floor: M.floor, ceil: M.dark }, { zp: [[OPENINGS.library[0], OPENINGS.library[1], y0 - 1, 3.0]] });
    shelfUnit(P, 'x', 2.1, ANNEX.z0 + 0.25, 4.8, 2.6, 0.4, 5, 1, { y0 });
    shelfUnit(P, 'z', ANNEX.x1 - 0.25, -12.85, 3.6, 2.6, 0.4, 5, -1, { y0 });
    shelfUnit(P, 'z', ANNEX.part[1] + 0.25, -13.2, 2.8, 2.6, 0.4, 5, 1, { y0 });
    rugRect(P, 0.6, 3.6, -14.3, -11.6, y0, M.rugRed);
    { const n = new B.TransformNode('readChair', s); n.parent = P; n.position.set(3.4, y0, -11.6); n.rotation.y = -2.4; bb('rcSeat', -0.45, 0.45, 0.2, 0.55, -0.4, 0.4, M.velvet, n); bb('rcBack', -0.45, -0.25, 0.55, 1.3, -0.4, 0.4, M.velvet, n); for (const sd of [-1, 1]) bb('rcArm', -0.45, 0.45, 0.2, 0.8, sd * 0.4 - 0.08, sd * 0.4 + 0.08, M.velvet, n); }
    bb('libDesk', 0.9, 2.4, y0 + 0.74, y0 + 0.8, -13.75, -13.15, M.dark, P); for (const [dx, dz] of [[0.95, -13.7], [2.35, -13.7], [0.95, -13.2], [2.35, -13.2]]) bb('libDeskLeg', dx - 0.03, dx + 0.03, y0, y0 + 0.74, dz - 0.03, dz + 0.03, M.dark, P);
    cyl('deskLampPole', 0.4, 0.03, M.brass, 2.1, y0 + 1.0, -13.5, P); sph('deskLampGlow', 0.14, M.warm, 2.1, y0 + 1.22, -13.5, P);
    sph('globe', 0.4, pbr('roomGlobe', { color: '#3a5a7a', rough: 0.5 }), 1.2, y0 + 1.0, -13.45, P); cyl('globeStand', 0.2, 0.06, M.brass, 1.2, y0 + 0.88, -13.45, P);
    { const ld = bb('libLadder', 3.55, 3.62, y0, y0 + 2.7, ANNEX.z0 + 0.5, ANNEX.z0 + 0.95, M.trim, P); ld.rotation.x = -0.18; }
    lamp(P, 2.1, y1 - 0.5, -12.9);
    chest(r, 4.1, y0, -11.4, -Math.PI / 2); frame(r, 3.7, y0 + 1.75, ANNEX.z1 - 0.12, 0);
  }
  // library door: pull the red book, the bookcase slides aside
  { const n = new B.TransformNode('door_library', s); n.parent = R; const bc = w.bookcase; const parts = [bc.shelf, ...bc.books];
    const merged = B.Mesh.MergeMeshes(parts, true, true, undefined, false, true); merged.name = 'bookcaseDoor'; merged.metadata = { dynamic: true, merged: true }; merged.setParent(n); merged.isPickable = false;
    const red = w.redBook; red.metadata = { dynamic: true }; red.setParent(n); const rr0 = red.rotation.x; const bx0 = bc.box.x;
    doors.library = { node: n, label: 'Pull the red book', verb: 'Pull', at: [2.45, FL, -9.45], y: FL, dur: 2.2, colliders: [],
      apply: (k) => { red.rotation.x = rr0 - Math.min(1, k * 4) * 0.45; const f = Math.max(0, (k - 0.2) / 0.8); n.position.x = 2.5 * f; bc.box.x = bx0 + 2.5 * f; } };
  }

  // ======================================================================================================
  // CELLAR: under the east half of the house, down the stair behind the panel under the main stairs
  // ======================================================================================================
  { const C = CELLAR, r = room('cellar', [C.x0, C.x1, CY, CC, C.z0, C.z1], { pos: [5.6, CY + 2.2, 0.6], col: '#ffb070', i: 1.3, range: 10 }); const P = r.root, y0 = CY, y1 = CC;
    const hole = [[STAIR.x0, STAIR.x1, STAIR.z0, STAIR.z0 + STAIR.n * STAIR.run]];
    liner(P, { x0: C.x0, x1: C.x1, z0: C.z0, z1: C.z1, y0, y1 }, { wall: M.stone, floor: M.fire, ceil: M.dark }, {}, { cam: true, ceilHoles: hole, tile: 2.2 });
    for (let z = C.z0 + 1.0; z < C.z1; z += 1.6) bb('cellarBeam', C.x0, STAIR.x0 - 0.05, y1 - 0.22, y1 - 0.03, z - 0.1, z + 0.1, M.trim, P);
    // the stair: treads, risers and a solid stringer wall on its open (west) side
    const rise = (CY - FL) / STAIR.n; const steps = stairs({ axis: 'z', a0: STAIR.z0, dir: 1, n: STAIR.n, run: STAIR.run, b0: STAIR.x0, b1: STAIR.x1, y0: FL, rise, bottom: CY });
    steps.forEach((st, i) => { bb('cStep', STAIR.x0, STAIR.x1, st.y - 0.08, st.y, st.lo, st.hi, M.dark, P); bb('cRiser', STAIR.x0, STAIR.x1, st.y, st.y - rise, st.lo - 0.03, st.lo + 0.01, M.trim, P);
      bb('cStringer', STAIR.x0 - 0.1, STAIR.x0, y0, st.y - 0.08, st.lo, st.hi, M.stone, P, { cam: true }); });
    col(STAIR.x0 - 0.12, STAIR.x0 - 0.02, STAIR.z0 - 1.3, STAIR.z0 + (STAIR.n - 1) * STAIR.run, null, FL);
    for (const [a, b_, c, d] of [[C.x0 - 0.3, C.x0, C.z0, C.z1], [C.x0, C.x1, C.z0 - 0.3, C.z0], [C.x0, C.x1, C.z1, C.z1 + 0.3]]) col(a, b_, c, d, null, FL - 0.4);
    // wine racks, barrels, a workbench, crates
    const BOT = ['#2a4a2a', '#4a1a22', '#203820', '#5a2a1a', '#1e2a1e'];
    const rack = (x0, z, len, face) => { bb('rackBack', x0, x0 + len, y0, y0 + 2.0, z - face * 0.32, z - face * 0.3, M.dark, P);
      for (let k = 0; k <= 5; k++) bb('rackShelf', x0, x0 + len, y0 + 0.05 + k * 0.38, y0 + 0.08 + k * 0.38, z - face * 0.32, z, M.dark, P);
      for (let k = 0; k < 5; k++) for (let a = x0 + 0.12; a < x0 + len - 0.08; a += 0.16) cyl('bottle', 0.3, 0.08, M.color, a, y0 + 0.16 + k * 0.38, z - face * 0.15, P, { rx: Math.PI / 2, col: BOT[Math.floor(rnd() * BOT.length)], tess: 6 }); };
    rack(C.x0 + 0.2, C.z0 + 0.35, 3.0, -1); rack(C.x0 + 3.4, C.z0 + 0.35, 1.6, -1); rack(C.x0 + 0.2, C.z1 - 0.35, 3.2, 1);
    for (const [x, z] of [[3.6, 1.0], [3.6, 2.0], [4.5, 1.5]]) { cyl('barrel', 0.95, 0.75, M.dark, x, y0 + 0.48, z, P, { tess: 12 }); for (const y of [0.18, 0.78]) cyl('hoop', 0.05, 0.77, M.iron, x, y0 + y, z, P, { tess: 12 }); }
    bb('workbench', 6.0, 7.8, y0 + 0.85, y0 + 0.92, C.z1 - 0.95, C.z1 - 0.25, M.dark, P); for (const x of [6.05, 7.75]) bb('wbLeg', x - 0.04, x + 0.04, y0, y0 + 0.85, C.z1 - 0.9, C.z1 - 0.3, M.dark, P);
    for (const [x, z, sz] of [[7.6, -3.6, 0.6], [6.95, -3.7, 0.5], [7.4, -3.55, 0.45]]) bb('crate', x - sz / 2, x + sz / 2, y0 + (x === 7.4 ? 0.6 : 0), y0 + (x === 7.4 ? 0.6 : 0) + sz, z - sz / 2, z + sz / 2, pbr('houseWood'), P);
    for (const [x, z] of [[5.0, -2.0], [5.4, 2.6], [8.0, 3.6]]) lamp(P, x, y1 - 0.45, z);
    rugRect(P, 4.4, 7.4, -1.4, 1.0, y0, M.rugRed);
    chest(r, 6.9, y0, -3.6 + 1.25, 0); frame(r, C.x0 + 0.09, y0 + 1.6, -0.6, -Math.PI / 2);
  }
  // cellar door: a hollow panel under the main stairs swings in
  { const n = new B.TransformNode('door_cellar', s); n.parent = R; n.position.set(SX - 0.85, FL, CD[0]);
    const pnl = bb('cellarDoor', -0.03, 0.03, 0, CDH, 0, CD[1] - CD[0], M.inWood, n); pnl.metadata = { dynamic: true };
    const c = col(SX - 0.9, SX - 0.8, CD[0], CD[1], null, CDH);
    doors.cellar = { node: n, label: 'Knock on the panel under the stairs', verb: 'Knock', at: [SX - 1.5, FL, (CD[0] + CD[1]) / 2], y: FL, dur: 1.5, colliders: [c], apply: (k) => { n.rotation.y = 1.6 * k; } };
  }

  // ======================================================================================================
  // ATTIC: over the west half of the great room; pull-down ladder from the loft
  // ======================================================================================================
  const A2 = ATTIC, hatch = A2.hatch;
  // the attic floor is the great room's new ceiling over its west half (shell), with the hatch cut out
  for (const q of rectMinus(-X + 0.15, A2.part[1], A2.slab[0], A2.slab[1], [[hatch[0], hatch[1], hatch[2], hatch[3]]])) bb('atticSlab', q[0], q[1], EV + 0.01, AT - 0.03, q[2], q[3], M.dark, shell, { cam: true });
  for (const z of [A2.slab[0], A2.slab[1]]) bb('atticSlabEdge', -X + 0.15, A2.part[1], EV - 0.18, AT - 0.03, z - 0.08, z + 0.08, M.trim, shell);
  const roofY = (z) => EV + RG * (1 - Math.abs(z - zc) / half) - 0.16; // underside of the main roof
  { const pts = [[A2.kneeB[0], AT - 0.03], [A2.kneeF[1], AT - 0.03], [A2.kneeF[1], roofY(A2.kneeF[1])], [zc, roofY(zc)], [A2.kneeB[0], roofY(A2.kneeB[0])]];
    // partition (east wall of the attic) as a 5-sided plate under the roof
    const g = new B.Mesh('atticPart', s); const P = [], I = [], x0 = A2.part[0], x1 = A2.part[1]; for (const x of [x0, x1]) for (const [a, y] of pts) P.push(x, y, a);
    const n = pts.length; for (let i = 1; i < n - 1; i++) I.push(0, i, i + 1, n, n + i + 1, n + i); for (let i = 0; i < n; i++) { const j = (i + 1) % n; I.push(i, n + i, n + j, i, n + j, j); }
    const I2 = I.concat(I.slice().reverse()); const vd = new B.VertexData(); vd.positions = P; vd.indices = I2; const nr = []; B.VertexData.ComputeNormals(P, I2, nr); vd.normals = nr; vd.uvs = P.flatMap((v, i) => []).concat(new Array(P.length / 3 * 2).fill(0)); vd.applyToMesh(g);
    { const uv = []; for (let i = 0; i < P.length; i += 3) uv.push(P[i + 2] / 1.6, P[i + 1] / 1.6); g.setVerticesData('uv', uv); }
    g.convertToFlatShadedMesh(); g.material = M.inWood; g.parent = shell; g.isPickable = false; g.receiveShadows = true; g.metadata = { cam: true };
    for (const kz of [A2.kneeB, A2.kneeF]) bb('atticKnee', -X + 0.15, A2.part[0], AT - 0.03, roofY(kz[0] < 0 ? kz[1] : kz[0]) + 0.05, kz[0], kz[1], M.inWood, shell, { cam: true }); }
  col(A2.part[0], A2.part[1] + 0.05, A2.kneeB[0], A2.kneeF[1], AT, AT + 4); for (const kz of [A2.kneeB, A2.kneeF]) col(-X + 0.15, A2.part[0], kz[0], kz[1], AT, AT + 4);
  const inHatch = (lx, lz) => lx > hatch[0] && lx < hatch[1] && lz > hatch[2] && lz < hatch[3];
  w.groundOverrides.push((x, z) => { const lx = x - hx, lz = z - hz; return (lx > -X + 0.15 && lx < A2.part[0] && lz > A2.kneeB[1] && lz < A2.kneeF[0] && !inHatch(lx, lz)) ? AT : null; });
  { const r = room('attic', [A2.x0, A2.x1, AT, AT + 3, A2.z0, A2.z1], { pos: [-6.8, AT + 1.9, -1.2], col: '#ffcf8a', i: G.preset === 'LOW' ? 1.15 : 0.9, range: 9, noHemi: true }   /* README 174: was 0.75 / 7 m, too dark on LOW */); const P = r.root, y0 = AT;
    liner(P, { x0: A2.x0, x1: A2.x1, z0: A2.z0, z1: A2.z1, y0, y1: AT + 2 }, { floor: M.dark }, {}, { floorHoles: [[hatch[0], hatch[1], hatch[2], hatch[3]]], skip: ['xn', 'xp', 'zn', 'zp'] });
    // lining for the gable (the sun would light it otherwise), shaped under the roof, with the rooftop door cut out; front knee wall lining
    { const [d0, d1] = OPENINGS.rooftop, gx = -X + 0.19, z0 = A2.z0, z1 = A2.z1, ry = (z) => roofY(z) - 0.02;
      prismZY('atticGableLn', [[z0, AT], [d0, AT], [d0, ry(d0)], [z0, ry(z0)]], gx, 0.03, M.dark, P);
      prismZY('atticGableLn', [[d0, AT + 1.85], [d1, AT + 1.85], [d1, ry(d1)], [d0, ry(d0)]], gx, 0.03, M.dark, P);
      prismZY('atticGableLn', [[d1, AT], [z1, AT], [z1, ry(z1)], [zc, ry(zc)], [d1, ry(d1)]], gx, 0.03, M.dark, P);
      bb('atticKneeLn', A2.x0, A2.x1, AT, roofY(A2.z1) - 0.02, A2.z1 - 0.04, A2.z1 - 0.01, M.dark, P); }
    for (const sz of [1, -1]) { const zA = zc, zB = sz > 0 ? A2.z1 + 0.15 : A2.z0 - 0.15; const zm = (zA + zB) / 2; const ang = Math.atan2(RG, half); const len = Math.abs(zB - zA) / Math.cos(ang);
      const lnr = bx('atticRoofLine', A2.x1 + X - 0.2, 0.03, len, M.inWood, (A2.x1 - X + 0.15) / 2, roofY(zm) - 0.02, zm, P); lnr.rotation.x = sz * ang;
      for (let x = -9.4; x < A2.x1; x += 1.2) { const rf = bx('rafter', 0.12, 0.16, len, M.trim, x, roofY(zm) - 0.12, zm, P); rf.rotation.x = sz * ang; } }
    // boxes of letters (README 180: the letters are read in js/storyplus.js installAttic, press-and-hold), dust sheets, a rocking chair, a trunk, a dusty mirror, one bulb
    r.origin = V3(hx, 0, hz); r.letterSpots = [[-9.2, -6.2], [-8.5, -6.3], [-9.25, 1.2], [-4.5, 1.2]].map(([x, z]) => V3(hx + x, y0 + 0.5, hz + z));
    for (const [x, z, s_, h] of [[-9.2, -6.2, 0.6, 0.45], [-9.2, -6.2, 0.5, 0.4], [-8.5, -6.3, 0.55, 0.5], [-9.25, 1.2, 0.6, 0.5], [-8.6, 1.3, 0.5, 0.45], [-9.2, 0.55, 0.45, 0.4], [-4.5, 1.2, 0.6, 0.5]]) {
      const stackY = (x === -9.2 && z === -6.2 && s_ === 0.5) ? 0.45 : 0; const m = bb('letterBox', x - s_ / 2, x + s_ / 2, y0 + stackY, y0 + stackY + h, z - s_ / 2, z + s_ / 2, M.box, P); m.rotation.y = rnd() * 0.4 - 0.2; }
    { const n = new B.TransformNode('sheetChair', s); n.parent = P; n.position.set(-5.0, y0, -0.2); bb('sheetBody', -0.5, 0.5, 0, 0.75, -0.45, 0.45, M.sheet, n); bb('sheetBack', -0.5, 0.5, 0.75, 1.35, 0.25, 0.45, M.sheet, n); n.rotation.y = 0.5; }
    { const n = new B.TransformNode('rocker', s); n.parent = P; n.position.set(-7.6, y0, -4.0); n.rotation.y = 0.9; bb('rkSeat', -0.3, 0.3, 0.42, 0.48, -0.3, 0.3, M.dark, n); bb('rkBack', -0.3, 0.3, 0.48, 1.25, 0.26, 0.31, M.dark, n);
      for (const sd of [-1, 1]) { const rk = cyl('rkRocker', 0.9, 0.05, M.dark, sd * 0.28, 0.06, 0, n, { rx: Math.PI / 2, tess: 6 }); rk.scaling.z = 1; } }
    bb('trunk', -7.6, -6.6, y0, y0 + 0.55, 0.9, 1.5, pbr('chestWood', { tex: Tex.planks(s), uv: 1, color: '#9b5d3a', rough: 0.7 }), P); bb('trunkBand', -7.62, -6.58, y0 + 0.2, y0 + 0.28, 0.88, 1.52, M.iron, P);
    bb('oldMirrorFrame', -9.75, -9.68, y0 + 0.2, y0 + 1.7, -1.3, -0.5, M.gold, P); bb('oldMirror', -9.68, -9.66, y0 + 0.28, y0 + 1.62, -1.22, -0.58, M.glass, P);
    cyl('bulbCord', 0.9, 0.015, M.trim, -6.8, y0 + 2.35, -1.2, P); sph('attBulb', 0.14, M.bulb, -6.8, y0 + 1.85, -1.2, P);
    chest(r, -8.9, y0, -2.6, Math.PI / 2); frame(r, A2.x1 - 0.09, y0 + 1.25, -2.4, Math.PI / 2);
  }
  // hatch + pull-down ladder from the loft (7 steps, 0.46 m each, rising toward -x)
  const ladderOn = []; let ladderLive = false;
  { const n = new B.TransformNode('door_attic', s); n.parent = R; const hp = new B.TransformNode('hatchHinge', s); hp.parent = n; hp.position.set(0, EV, hatch[3]);
    const hl = bb('hatchLid', hatch[0], hatch[1], -0.05, 0.0, hatch[2] - hatch[3], 0, M.dark, hp); hl.metadata = { dynamic: true };
    const cord = cyl('pullCord', 1.6, 0.02, M.trim, -4.6, EV - 0.8, -4.9, n); const knob = sph('pullKnob', 0.07, M.brass, -4.6, EV - 1.62, -4.9, n); cord.metadata = knob.metadata = { dynamic: true };
    const lad = new B.TransformNode('ladder', s); lad.parent = n; const LX0 = -4.2, RUN = 0.36, NST = 7, rise = (AT - LF) / NST; const LZ0 = -5.3, LZ1 = -4.5;
    for (let i = 0; i < NST; i++) { const a = LX0 - (i + 1) * RUN; const t = bb('ladTread', a, a + RUN, LF + rise * (i + 1) - 0.06, LF + rise * (i + 1), LZ0 + 0.05, LZ1 - 0.05, M.dark, lad); t.metadata = { dynamic: true }; }
    for (const z of [LZ0, LZ1 - 0.06]) { const st = bx('ladRail', Math.hypot(NST * RUN, AT - LF) + 0.3, 0.12, 0.06, M.trim, LX0 - NST * RUN / 2, (LF + AT) / 2, z + 0.03, lad); st.rotation.z = -Math.atan2(AT - LF, NST * RUN); st.metadata = { dynamic: true }; }
    lad.setEnabled(false);
    stairs({ axis: 'x', a0: LX0, dir: -1, n: NST, run: RUN, b0: LZ0, b1: LZ1, y0: LF, rise, on: () => ladderLive, offUntil: ladderOn, bottom: LF });
    doors.attic = { node: n, label: 'Pull the cord', verb: 'Pull', at: [-4.6, LF, -4.9], y: LF, dur: 1.8, colliders: [],
      apply: (k) => { hp.rotation.x = -1.55 * Math.min(1, k * 1.5); lad.setEnabled(k > 0.2); const f = Math.max(0, (k - 0.35) / 0.65); lad.position.y = (1 - f) * 2.4; cord.setEnabled(k < 0.5); knob.setEnabled(k < 0.5); },
      onDone: () => { ladderLive = true; ladderOn.forEach(f => f()); } };
  }

  // ======================================================================================================
  // STUDIO VAULT: east end of the loft studio, behind a partition
  // ======================================================================================================
  { const V = VAULT; bb('vaultWallX', V.px[0], V.px[1], LF, V.ceil + 0.12, V.z0, V.pz[1], M.inWood, shell, { cam: true });
    bb('vaultWallZ', V.px[1], V.door[0], LF, V.ceil + 0.12, V.pz[0], V.pz[1], M.inWood, shell, { cam: true }); bb('vaultWallZ', V.door[1], V.x1, LF, V.ceil + 0.12, V.pz[0], V.pz[1], M.inWood, shell, { cam: true });
    bb('vaultWallZ', V.door[0], V.door[1], LF + 2.2, V.ceil + 0.12, V.pz[0], V.pz[1], M.inWood, shell, { cam: true }); bb('vaultCeil', V.px[0], V.x1, V.ceil, V.ceil + 0.12, V.z0, V.pz[1], M.dark, shell, { cam: true });
    bb('vaultTrim', V.px[0] - 0.03, V.x1, V.ceil + 0.12, V.ceil + 0.2, V.pz[0] - 0.03, V.pz[1] + 0.03, M.trim, shell);
    col(V.px[0], V.px[1], V.z0, V.pz[1], LF, V.ceil); col(V.px[1], V.door[0], V.pz[0], V.pz[1], LF, V.ceil); col(V.door[1], V.x1, V.pz[0], V.pz[1], LF, V.ceil); col(V.door[0], V.door[1], V.pz[0], V.pz[1], LF + 2.1, V.ceil); }
  { const V = VAULT, r = room('vault', [V.x0, V.x1, LF, V.ceil, V.z0, V.z1], { pos: [9.0, LF + 2.2, -8.2], col: '#ffd27a', i: 1.1, range: 6 }); const P = r.root, y0 = LF;
    plate('vaultLnX', 'z', V.px[1] + 0.02, V.z0, V.z1, y0, V.ceil, 0.03, [], M.black, P); plate('vaultLnZ', 'x', V.pz[0] - 0.02, V.px[1], V.x1, y0, V.ceil, 0.03, [[V.door[0], V.door[1], y0 - 1, LF + 2.2]], M.black, P);
    rugRect(P, 8.3, 9.6, -9.9, -6.6, y0, M.rugBlue);
    // shelves of master tapes (vertex-coloured boxes), a safe cabinet, more gold records
    shelfUnit(P, 'z', V.px[1] + 0.22, -8.75, 2.6, 2.4, 0.34, 5, 1, { y0, palette: ['#e6c25a', '#16121c', '#c04dff', '#f4ecdf', '#2a2228'] });
    bb('vaultSafe', 8.9, 9.8, y0, y0 + 1.1, -10.3, -9.7, M.black, P); cyl('safeDial', 0.04, 0.22, M.gold, 9.35, y0 + 0.7, -9.68, P, { rx: Math.PI / 2, tess: 16 }); bb('safeHandle', 9.05, 9.2, y0 + 0.45, y0 + 0.6, -9.7, -9.66, M.gold, P);
    lamp(P, 9.0, V.ceil - 0.5, -8.2);
    chest(r, 9.35, y0, -7.9, Math.PI); frame(r, V.px[1] + 0.07, y0 + 1.75, -7.0, Math.PI / 2);
  }
  // vault door: swings into the vault; the gold record on it is the trigger
  { const V = VAULT, n = new B.TransformNode('door_vault', s); n.parent = R; n.position.set(V.door[1], LF, (V.pz[0] + V.pz[1]) / 2);
    const pnl = bb('vaultDoor', -(V.door[1] - V.door[0]), 0, 0, 2.2, -0.05, 0.05, M.inWood, n); pnl.metadata = { dynamic: true };
    const rec = cyl('vaultDoorRecord', 0.02, 0.5, M.gold, -(V.door[1] - V.door[0]) / 2, 1.45, 0.07, n, { rx: Math.PI / 2, tess: 24 }); rec.metadata = { dynamic: true };
    const fr = bb('vaultDoorRecFrame', -(V.door[1] - V.door[0]) / 2 - 0.34, -(V.door[1] - V.door[0]) / 2 + 0.34, 1.05, 1.85, 0.05, 0.06, M.trim, n); fr.metadata = { dynamic: true };
    const c = col(V.door[0], V.door[1], V.pz[0] - 0.02, V.pz[1] + 0.02, LF, LF + 2.2);
    doors.vault = { node: n, label: 'Spin the gold record', verb: 'Spin', at: [(V.door[0] + V.door[1]) / 2, LF, V.pz[1] + 0.5], y: LF, dur: 1.8, colliders: [c],
      apply: (k) => { rec.position.z = 0.07 + Math.sin(Math.min(1, k * 3) * Math.PI) * 0.05; n.rotation.y = -1.65 * Math.max(0, (k - 0.3) / 0.7); } };
  }
  ground(VAULT.x0, VAULT.x1, VAULT.z0, VAULT.z1, LF);

  // ======================================================================================================
  // finish: merge each room's static interior by material, keep them out of the sun, wire activation
  // ======================================================================================================
  const sunX = G.sun ? G.sun.excludedMeshes : null, hemiX = G.hemi ? G.hemi.excludedMeshes : null; let drawn = 0;
  for (const r of Object.values(rooms)) {
    const groups = new Map();
    for (const m of r.root.getChildMeshes(false)) { if (m instanceof B.InstancedMesh || !m.material || (m.metadata && (m.metadata.dynamic || m.metadata.merged)) || m.getChildren().length) continue;
      const k = m.material.uniqueId + (m.isVerticesDataPresent(B.VertexBuffer.ColorKind) ? 'c' : '') + (m.metadata && m.metadata.cam ? 'k' : ''); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); }
    const out = [];
    for (const [k, list] of groups) { const cam = k.endsWith('k'); const mm = list.length > 1 ? B.Mesh.MergeMeshes(list, true, true) : list[0]; if (!mm) continue; if (list.length > 1) mm.setParent(r.root);
      mm.metadata = { merged: true, room: r.name }; mm.isPickable = cam; if (cam) w.cam(mm); mm.receiveShadows = false; mm.freezeWorldMatrix(); out.push(mm); }
    for (const m of r.root.getChildMeshes(false)) { if (sunX) sunX.push(m); if (r.noHemi && hemiX) hemiX.push(m); }
    r.meshes = out; drawn += out.length; r.root.setEnabled(false);
  }
  w.camMeshes = w.camMeshes.filter(m => !m.isDisposed());
  // shell pieces flagged cam go to the camera blockers (meadow.js mergeStatic keeps the flag when it merges them)
  for (const m of shell.getChildMeshes(false)) if (m.metadata && m.metadata.cam) w.cam(m);
  // doors: animate when opened; interiors render only while their door is open and LIL SYNN is close
  const ease = t => t * t * (3 - 2 * t);
  w.updaters.push((dt) => { for (const d of Object.values(doors)) if (d.opening) { d.t = Math.min(1, d.t + dt / d.dur); d.apply(ease(d.t)); if (d.t >= 1) { d.opening = false; finish(d); } } });
  const finish = (d) => { d.colliders.forEach(unbox); d.colliders = []; d.open = true; d.onDone && d.onDone(); };
  let actT = 0; const ROOM_DOOR = { cellar: 'cellar', hearth: 'hearth', library: 'library', pantry: 'pantry', vault: 'vault', wardrobe: 'wardrobe', song: 'song', attic: 'attic', rooftop: 'rooftop' };
  w.updaters.push((dt) => { actT -= dt; if (actT > 0) return; actT = 0.25; const p = G.playerPos; if (!p) return; const lx = p.x - hx, lz = p.z - hz;
    for (const r of Object.values(rooms)) { const d = doors[ROOM_DOOR[r.name]]; const [x0, x1, y0, y1, z0, z1] = r.aabb; const m = 12;
      const on = !!(d && (d.open || d.opening)) && lx > x0 - m && lx < x1 + m && lz > z0 - m && lz < z1 + m && p.y > y0 - 4 && p.y < y1 + 4;
      // the room light lights only its own room (never the characters: one more light on their shaders exceeds mobile uniform limits)
      if (on !== r.root.isEnabled()) { r.root.setEnabled(on); if (on) r.light.includedOnlyMeshes = r.root.getChildMeshes(false); r.light.setEnabled(on); } } });
  // ---------- public API (story.js calls setup from setupMeadow) ----------
  const api = {
    names: ROOM_NAMES, rooms, doors, drawCalls: drawn,
    frames: () => ROOM_NAMES.map(n => rooms[n].frame),
    isOpen: (n) => !!(doors[n] && (doors[n].open || doors[n].opening)),
    open(name, instant = false) { const d = doors[name]; if (!d || d.open || d.opening) return false; d.t = 0; d.onStart && !instant && d.onStart();
      if (instant) { d.t = 1; d.apply(1); finish(d); } else { d.opening = true; } if (api.game) { const g = api.game; g.s.flags['door_' + name] = 1; g.removeInteract('rdoor_' + name); } return true; },
    setup(g) {
      api.game = g; const s_ = g.s; s_.flags = s_.flags || {}; s_.chestsOpened = s_.chestsOpened || {};
      if (!w._roomsHeight) { w._roomsHeight = 1; const base = w.heightFn; const C = CELLAR; w.heightFn = (x, z) => { const lx = x - hx, lz = z - hz; return (lx > C.x0 && lx < C.x1 && lz > C.z0 && lz < C.z1) ? CY : base(x, z); }; }
      const lvl = (y) => () => Math.abs(g.player.pos.y - y) < 1.3;
      for (const n of ROOM_NAMES) { const d = doors[n];
        if (s_.flags['door_' + n]) { api.open(n, true); continue; }
        g.removeInteract('rdoor_' + n);
        g.addInteract('rdoor_' + n, V3(hx + d.at[0], d.at[1], hz + d.at[2]), d.label, () => { if (d.needs && !api.isOpen(d.needs)) return; if (api.open(n)) { Audio.sfx('portal'); FX.burst(V3(hx + d.at[0], d.y + 1.2, hz + d.at[2]), '#e8d8ff', 18, { up: 1, g: 1 }); g.emit && g.emit('secretDoor', n); g.save && g.save(); } }, { verb: d.verb, r: 1.9, enabled: () => lvl(d.y)() && (!d.needs || api.isOpen(d.needs)) }); }
      // home memories (README 170): look at the frame -> card + Journal -> Memories (first look +5 XP)
      s_.memories = s_.memories || [];
      for (const n of ROOM_NAMES) { const r = rooms[n], f = r.frame, M_ = HOME_MEMORIES[n]; if (!f || !M_) continue; g.removeInteract('rframe_' + n);
        g.addInteract('rframe_' + n, f.pos, 'Look at the memory', async () => { const first = !s_.memories.includes(f.slot); if (first) { s_.memories.push(f.slot); g.addXP && g.addXP(5); g.save && g.save(); }
          Audio.sfx('bell'); await UI.card(`<small>A memory \u00b7 ${ROOM_TITLE[n]}</small><h2>${M_[0].toUpperCase()}</h2><p>${M_[1]}${M_[2] ? `<br><i>\u201c${M_[2]}\u201d</i>` : ''}</p>${first ? '<small>Kept in your Journal</small>' : ''}`, 4200); },
          { verb: 'Look', r: 1.6, enabled: () => api.isOpen(n) && Math.abs(g.player.pos.y - f.pos.y) < 2.2 }); }
      for (const n of ROOM_NAMES) { const r = rooms[n], c = r.chest; if (!c) continue; const key = 'room_' + n;
        if (s_.chestsOpened[key]) { if (!c.obj.opened) { c.obj.opened = true; c.obj.lidP.rotation.x = -1.9; } continue; }
        g.removeInteract('rchest_' + n);
        g.addInteract('rchest_' + n, c.pos, 'Open the chest', () => { g.removeInteract('rchest_' + n); c.obj.open(); Audio.sfx('chest'); s_.chestsOpened[key] = 1; s_.syn = (s_.syn || 0) + 2; g.addXP && g.addXP(5); UI.toast('Chest: +2 SYN'); UI.updateHud && UI.updateHud(); g.save && g.save(); },
          { verb: 'Open', r: 1.6, enabled: () => api.isOpen(n) && Math.abs(g.player.pos.y - c.y) < 1.3 }); }
    },
  };
  w.rooms = api; return api;
}
