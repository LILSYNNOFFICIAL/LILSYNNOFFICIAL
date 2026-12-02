// Builds all 369 levels (and training) headlessly and checks: no platforming chunk types, no monkey bars / moving platforms,
// and that the start, the exit (or boss arena), every heart, cat item, switch, key and chest spot are connected on foot (no jumps).
import * as THREE from 'three';
const W = await import(new URL('../', import.meta.url).pathname + 'world.js');
const { THEMES, themeFor, TOTAL_LEVELS, isBossLevel } = await import(new URL('../', import.meta.url).pathname + 'themes.js');
const BANNED = ['steps', 'zigzag', 'tower', 'bars', 'movers', 'run', 'slide', 'ledges', 'switches'];
const Q = { low: true, reflections: false };
const only = process.argv[2] ? process.argv[2].split(',').map(Number) : null;
const fails = []; const stats = { chunks: {} };
function check(n) {
  const scene = new THREE.Scene(); const theme = n === 0 ? THEMES.meadow : themeFor(n);
  const L = W.buildLevel({ scene, Q, renderer: null, n, theme, TEX: {}, story: {} });
  const err = (m) => fails.push(`L${n}: ${m}`);
  for (const c of L.chunks || []) { stats.chunks[c] = (stats.chunks[c] || 0) + 1; if (BANNED.includes(c)) err('banned chunk ' + c); }
  if (L.bars.length) err('monkey bars'); if (L.movers.length) err('moving platforms');
  const void_ = theme.ground === 'void'; const G = 0.5;
  const minX = -36, maxX = 36, zMax = L.maxZ + 2, zMin = L.minZ - 2;
  const NX = Math.ceil((maxX - minX) / G), NZ = Math.ceil((zMax - zMin) / G);
  const sup = new Uint8Array(NX * NZ), blk = new Uint8Array(NX * NZ), haz = new Uint8Array(NX * NZ), raised = new Uint8Array(NX * NZ);
  const ix = (x) => Math.floor((x - minX) / G), iz = (z) => Math.floor((zMax - z) / G);
  const rect = (x0, x1, z0, z1, f) => { for (let i = Math.max(0, ix(x0)); i <= Math.min(NX - 1, ix(x1)); i++) for (let j = Math.max(0, iz(Math.max(z0, z1))); j <= Math.min(NZ - 1, iz(Math.min(z0, z1))); j++) f(j * NX + i); };
  const isArena = L.arena;
  if (!void_) sup.fill(1);
  if (isArena) { const R = L.arena.radius; rect(-R, R, L.arena.center.z - R, L.arena.center.z + R, k => { const i = k % NX, j = (k / NX) | 0; const x = minX + (i + 0.5) * G, z = zMax - (j + 0.5) * G; if (Math.hypot(x, z - L.arena.center.z) < R) sup[k] = 1; }); }
  const PR = 0.3;
  for (const c of L.colliders) {
    if (c.disabled) continue;
    const top = c.max.y;
    if (top <= 0.33 && top >= -0.1) { rect(c.min.x + 0.05, c.max.x - 0.05, c.min.z + 0.05, c.max.z - 0.05, k => { sup[k] = 1; if (top > 0.05) raised[k] = 1; }); continue; }
    if (top < -0.1) continue;
    if (c.min.y > 1.8) continue;
    if (L.gates.some(g => g.col === c)) continue; // puzzles open gates (their pieces are checked below)
    rect(c.min.x - PR, c.max.x + PR, c.min.z - PR, c.max.z + PR, k => { blk[k] = 1; });
  }
  for (const h of L.hazards) rect(h.minX + 0.1, h.maxX - 0.1, h.minZ + 0.1, h.maxZ - 0.1, k => { haz[k] = 1; });
  const ok = (k) => sup[k] && !blk[k] && (!haz[k] || raised[k]);
  // lookout ledges (ramps): reachable if their foot is
  const seen = new Uint8Array(NX * NZ); const q = [];
  const start = L.start; let s0 = iz(start.z) * NX + ix(start.x);
  if (n === 0) s0 = iz(-6) * NX + ix(0);
  if (!ok(s0)) { err('start blocked'); return; }
  seen[s0] = 1; q.push(s0);
  while (q.length) { const k = q.pop(); const i = k % NX, j = (k / NX) | 0;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const kk = b * NX + a; if (!seen[kk] && ok(kk)) { seen[kk] = 1; q.push(kk); } } }
  const reach = (x, z, rad = 1.0) => { let f = false; rect(x - rad, x + rad, z - rad, z + rad, k => { if (seen[k]) f = true; }); return f; };
  const onLookout = (p) => (L.lookouts || []).some(o => p.x > o.x0 - 0.3 && p.x < o.x1 + 0.3 && p.z > o.z0 - 0.3 && p.z < o.z1 + 0.3 && reach(o.foot[0], o.foot[1], 1.2));
  if (process.env.DBG) { let mz = 1e9; for (let k = 0; k < seen.length; k++) if (seen[k]) mz = Math.min(mz, zMax - ((k / NX) | 0) * G); console.log('farthest z', mz, 'chunks', L.chunks.join(',')); let zz = mz - 0.5; let row=''; for (let i = 0; i < NX; i++) { const k = iz(zz) * NX + i; row += !sup[k] ? ' ' : blk[k] ? '#' : haz[k] ? '~' : '.'; } console.log(row); }
  if (n !== 0) {
    if (L.exit && !reach(L.exit.pos.x, L.exit.pos.z, 1.5)) err('exit unreachable');
    if (L.arena && !reach(0, L.arena.gateZ - 4, 1.5)) err('arena unreachable');
  } else if (!reach(L.exit.pos.x, L.exit.pos.z, 1.5)) err('training portal unreachable');
  for (const h of L.hearts) { const p = h.obj.position; if (p.y > 1.95 && !onLookout(p)) err(`heart too high y=${p.y.toFixed(2)} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`); else if (!onLookout(p) && !reach(p.x, p.z, 1.05)) err(`heart unreachable ${p.x.toFixed(1)},${p.z.toFixed(1)}`); }
  for (const it of L.catItems) { const p = it.obj.position; if (!onLookout(p) && !reach(p.x, p.z, 1.15)) err(`cat item unreachable ${p.x.toFixed(1)},${p.z.toFixed(1)}`); }
  for (const s of L.switches) if (!reach(s.pos.x, s.pos.z, s.lever || s.statue ? 1.9 : 0.8)) err(`switch unreachable ${s.pos.x.toFixed(1)},${s.pos.z.toFixed(1)}`);
  for (const k of L.keys) { const p = k.obj.position; if (!reach(p.x, p.z, 1.1)) err('key unreachable'); }
  for (const pk of L.pockets) if (!reach(pk.x, pk.z, 1.9)) err(`chest spot unreachable ${pk.x.toFixed(1)},${pk.z.toFixed(1)}`);
  for (const a of L.acts) if (!(n === 0 && a.pos.z > -0.5) && !reach(a.pos.x, a.pos.z, a.r - 0.2) && a.pos.y < 1) err(`interactable unreachable ${a.label}`);
  for (const sp of L.npcSpots) if (!reach(sp.x, sp.z, 1.2)) err('npc spot unreachable');
  for (const c of L.camps) if (!reach(c.x, c.z, c.r + 1.5)) err('camp unreachable');
  L.dispose();
}
const list = only || [0, ...Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1)];
const t0 = Date.now();
for (const n of list) { try { check(n); } catch (e) { fails.push(`L${n}: EXCEPTION ${e.stack.split('\n').slice(0, 3).join(' | ')}`); } }
console.log(JSON.stringify({ levels: list.length, ms: Date.now() - t0, chunks: stats.chunks, failures: fails.length }, null, 0));
console.log(fails.slice(0, 40).join('\n'));
process.exit(fails.length ? 1 : 0);
