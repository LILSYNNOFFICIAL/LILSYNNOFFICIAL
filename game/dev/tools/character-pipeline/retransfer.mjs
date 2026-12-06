// Re-transfer skin weights from a clean source GLB (runtime) onto a target GLB in the same space,
// accepting only source vertices whose normal faces the same way (stops hands taking hip weights).
// usage: node retransfer.mjs SRC TGT OUT
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { draco } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
const [,, SRC, TGT, OUT] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const s = await io.read(SRC), t = await io.read(TGT);
const sp = s.getRoot().listMeshes()[0].listPrimitives()[0], tp = t.getRoot().listMeshes()[0].listPrimitives()[0];
const SP = sp.getAttribute('POSITION').getArray(), SN = sp.getAttribute('NORMAL').getArray(), SJ = sp.getAttribute('JOINTS_0').getArray(), SW = sp.getAttribute('WEIGHTS_0').getArray();
const TP = tp.getAttribute('POSITION').getArray(), TN = tp.getAttribute('NORMAL').getArray(); const TJ = tp.getAttribute('JOINTS_0').getArray(), TW = tp.getAttribute('WEIGHTS_0').getArray();
let mn = [1e9,1e9,1e9], mx = [-1e9,-1e9,-1e9]; for (let i = 0; i < SP.length; i += 3) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], SP[i+k]); mx[k] = Math.max(mx[k], SP[i+k]); }
const cell = (mx[1] - mn[1]) / 120, G = new Map(), key = (x, y, z) => x + ',' + y + ',' + z, gi = (v, k) => Math.floor((v - mn[k]) / cell);
for (let i = 0; i < SP.length / 3; i++) { const kk = key(gi(SP[i*3],0), gi(SP[i*3+1],1), gi(SP[i*3+2],2)); let a = G.get(kk); if (!a) G.set(kk, a = []); a.push(i); }
const n = TP.length / 3, acc = new Float32Array(64); let fall = 0;
for (let v = 0; v < n; v++) {
  const x = TP[v*3], y = TP[v*3+1], z = TP[v*3+2], nx = TN[v*3], ny = TN[v*3+1], nz = TN[v*3+2];
  let best = [], r = 1;
  for (; r <= 16 && best.length < 4; r *= 2) { best = []; const cx = gi(x,0), cy = gi(y,1), cz = gi(z,2);
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let c = -r; c <= r; c++) { const L = G.get(key(cx+a, cy+b, cz+c)); if (!L) continue;
      for (const i of L) { if (SN[i*3]*nx + SN[i*3+1]*ny + SN[i*3+2]*nz < 0.3) continue; const dx = SP[i*3]-x, dy = SP[i*3+1]-y, dz = SP[i*3+2]-z; best.push([dx*dx+dy*dy+dz*dz, i]); } } }
  if (best.length === 0) { fall++; continue; } // keep existing weights
  best.sort((p, q) => p[0] - q[0]); best = best.slice(0, +(process.env.K || 4)); acc.fill(0);
  for (const [d2, i] of best) { const w = 1 / (Math.sqrt(d2) + cell * 0.05); for (let k = 0; k < 4; k++) acc[SJ[i*4+k]] += SW[i*4+k] * w; }
  const idx = [...acc.keys()].filter(k => acc[k] > 0).sort((a, b) => acc[b] - acc[a]).slice(0, 4); let tt = 0; for (const k of idx) tt += acc[k];
  for (let k = 0; k < 4; k++) { TJ[v*4+k] = idx[k] ?? 0; TW[v*4+k] = idx[k] != null ? acc[idx[k]] / tt : 0; }
}
tp.getAttribute('JOINTS_0').setArray(TJ); tp.getAttribute('WEIGHTS_0').setArray(TW);
console.log('verts', n, 'kept old (no facing match)', fall);
await t.transform(draco({ quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 14 }));
await io.write(OUT, t); console.log('written', OUT);
