// Diffuse skin weights over the mesh surface (welded by position) to remove stretched webs
// from nearest-vertex weight transfer. usage: node smooth_weights.mjs IN OUT ITER [ALPHA]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { draco } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
const [,, IN, OUT, ITER = '30', ALPHA = '0.6'] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const doc = await io.read(IN);
for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
  const JA = p.getAttribute('JOINTS_0'), WA = p.getAttribute('WEIGHTS_0'); if (!JA) continue;
  const P = p.getAttribute('POSITION').getArray(), J = JA.getArray(), W = WA.getArray(), I = p.getIndices().getArray();
  const n = P.length / 3; let nb = 0; for (const j of J) nb = Math.max(nb, j + 1);
  // weld by position so UV seams don't split the diffusion
  const map = new Map(), rep = new Int32Array(n); const q = v => Math.round(v * 1e5);
  for (let i = 0; i < n; i++) { const k = q(P[i*3]) + ',' + q(P[i*3+1]) + ',' + q(P[i*3+2]); let r = map.get(k); if (r === undefined) map.set(k, r = i); rep[i] = r; }
  const nbr = Array.from({ length: n }, () => new Set());
  for (let t = 0; t < I.length; t += 3) { const a = rep[I[t]], b = rep[I[t+1]], c = rep[I[t+2]]; nbr[a].add(b).add(c); nbr[b].add(a).add(c); nbr[c].add(a).add(b); }
  let D = new Float32Array(n * nb); for (let i = 0; i < n; i++) if (rep[i] === i) for (let k = 0; k < 4; k++) D[i*nb + J[i*4+k]] += W[i*4+k];
  const al = +ALPHA;
  for (let it = 0; it < +ITER; it++) { const E = new Float32Array(D);
    for (let i = 0; i < n; i++) { if (rep[i] !== i) continue; const S = nbr[i]; if (!S.size) continue; const inv = al / S.size;
      for (let b = 0; b < nb; b++) { let s = 0; for (const j of S) s += D[j*nb + b]; E[i*nb + b] = D[i*nb + b] * (1 - al) + s * inv; } }
    D = E; }
  for (let i = 0; i < n; i++) { const r = rep[i]; const row = []; for (let b = 0; b < nb; b++) if (D[r*nb+b] > 1e-4) row.push([D[r*nb+b], b]); row.sort((x, y) => y[0] - x[0]); const top = row.slice(0, 4); const t = top.reduce((a, x) => a + x[0], 0) || 1;
    for (let k = 0; k < 4; k++) { J[i*4+k] = top[k] ? top[k][1] : 0; W[i*4+k] = top[k] ? top[k][0] / t : 0; } }
  JA.setArray(J); WA.setArray(W);
  console.log(mesh.getName(), 'verts', n, 'bones', nb, 'iter', ITER);
}
await doc.transform(draco({ quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 14 }));
await io.write(OUT, doc); console.log('written', OUT);
