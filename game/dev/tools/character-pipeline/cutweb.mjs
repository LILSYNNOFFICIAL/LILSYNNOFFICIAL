// Remove triangles that bridge an arm (dominant bone) to a leg/hips (dominant bone): the fused hand-to-hip web.
// usage: node cutweb.mjs IN OUT [dry]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { draco } from '@gltf-transform/functions';
import draco3d from 'draco3dgltf';
const [,, IN, OUT, DRY] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const d = await io.read(IN); const skin = d.getRoot().listSkins()[0]; const names = skin.listJoints().map(j => j.getName());
console.log(names.join(' '));
const grp = names.map(n => /hand|arm|elbow|wrist|shoulder/i.test(n) && !/forearm_twist/i.test(n) ? (/l(eft)?\b|_l|L$/i.test(n) ? 'armL' : 'armR') : /leg|thigh|knee|shin|foot|toe|hip|pelvis|^root$/i.test(n) ? 'low' : 'mid');
console.log(names.map((n, i) => n + ':' + grp[i]).join(' '));
const p = d.getRoot().listMeshes()[0].listPrimitives()[0]; const J = p.getAttribute('JOINTS_0').getArray(), W = p.getAttribute('WEIGHTS_0').getArray(); const I = p.getIndices().getArray();
const dom = v => { let b = 0; for (let k = 1; k < 4; k++) if (W[v*4+k] > W[v*4+b]) b = k; return grp[J[v*4+b]]; };
const keep = []; let cut = 0;
for (let t = 0; t < I.length; t += 3) { const g = [dom(I[t]), dom(I[t+1]), dom(I[t+2])]; const arm = g.some(x => x === 'armL' || x === 'armR'), low = g.includes('low'); const both = g.includes('armL') && g.includes('armR');
  if ((arm && low) || both) { cut++; continue; } keep.push(I[t], I[t+1], I[t+2]); }
console.log('tris', I.length / 3, 'cut', cut);
if (!DRY) { p.getIndices().setArray(I.length / 3 > 0 && I instanceof Uint32Array ? new Uint32Array(keep) : new (I.constructor)(keep)); await d.transform(draco({ quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 14 })); await io.write(OUT, d); console.log('written', OUT); }
