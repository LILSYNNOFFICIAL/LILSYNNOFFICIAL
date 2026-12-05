import fs from 'fs';
// Rig an original (hi-poly, unrigged) GLB with the skeleton, weights and clips of its runtime GLB.
// usage: node rig.mjs NAME RATIO OUT   (RATIO = target tris / original tris, 1 = full)
// Env: MODELS=<assets/models dir>, TEXDIR=<dir with tex_{base,mr,nrm}_<TEX>.webp resized from the source GLB textures>
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, draco, prune, dedup, normals } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import draco3d from 'draco3dgltf';
const [,, NAME, RATIO='1', OUT, SRC, TEX='2048'] = process.argv;
const M = process.env.MODELS || new URL("../../assets/models", import.meta.url).pathname;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const hi = await io.read(SRC);
const rt = await io.read(`${M}/runtime/${NAME}.glb`);
{ const p0 = hi.getRoot().listMeshes()[0].listPrimitives()[0]; p0.setAttribute('NORMAL', null); }
await hi.transform(weld());
await MeshoptSimplifier.ready;
if (+RATIO < 1) await hi.transform(simplify({ simplifier: MeshoptSimplifier, ratio: +RATIO, error: 0.0008, lockBorder: false }));
console.log('after weld/simplify tris', hi.getRoot().listMeshes()[0].listPrimitives()[0].getIndices().getCount()/3);
const hp = hi.getRoot().listMeshes()[0].listPrimitives()[0];
const rp = rt.getRoot().listMeshes()[0].listPrimitives()[0];
const HP = hp.getAttribute('POSITION').getArray(), RP = rp.getAttribute('POSITION').getArray();
const RJ = rp.getAttribute('JOINTS_0').getArray(), RW = rp.getAttribute('WEIGHTS_0').getArray();
// similarity: uniform scale + centre from bounding boxes
const bb = (a) => { const mn=[1e9,1e9,1e9], mx=[-1e9,-1e9,-1e9]; for (let i=0;i<a.length;i+=3) for (let k=0;k<3;k++){ mn[k]=Math.min(mn[k],a[i+k]); mx[k]=Math.max(mx[k],a[i+k]); } return {mn,mx}; };
const bh = bb(HP), br = bb(RP);
const sc = [0,1,2].map(k => (br.mx[k]-br.mn[k])/(bh.mx[k]-bh.mn[k])); const s = (sc[0]+sc[1]+sc[2])/3;
console.log('scale per axis', sc.map(v=>v.toFixed(4)).join(' '), '-> s', s.toFixed(4));
const ch = [0,1,2].map(k => (bh.mn[k]+bh.mx[k])/2), cr = [0,1,2].map(k => (br.mn[k]+br.mx[k])/2);
const NP = new Float32Array(HP.length); for (let i=0;i<HP.length;i+=3) for (let k=0;k<3;k++) NP[i+k] = (HP[i+k]-ch[k])*s + cr[k];
// grid for nearest runtime vertices
const cell = (br.mx[1]-br.mn[1]) / 160; const G = new Map(); const key=(x,y,z)=>((x*73856093)^(y*19349663)^(z*83492791));
const nR = RP.length/3; const gi = (v,k)=>Math.floor((v-br.mn[k])/cell);
for (let i=0;i<nR;i++){ const kk=key(gi(RP[i*3],0),gi(RP[i*3+1],1),gi(RP[i*3+2],2)); let a=G.get(kk); if(!a)G.set(kk,a=[]); a.push(i); }
const nH = NP.length/3, J = new Uint16Array(nH*4), W = new Float32Array(nH*4); let maxd=0, sumd=0;
const acc = new Float32Array(64);
for (let v=0; v<nH; v++) {
  const x=NP[v*3], y=NP[v*3+1], z=NP[v*3+2]; const cx=gi(x,0), cy=gi(y,1), cz=gi(z,2);
  let best=[], r=1;
  while (best.length < 3 && r < 40) { best=[]; for (let a=-r;a<=r;a++) for (let b=-r;b<=r;b++) for (let c=-r;c<=r;c++){ const L=G.get(key(cx+a,cy+b,cz+c)); if(!L) continue; for (const i of L){ const dx=RP[i*3]-x, dy=RP[i*3+1]-y, dz=RP[i*3+2]-z; best.push([dx*dx+dy*dy+dz*dz,i]); } } r*=2; }
  best.sort((p,q)=>p[0]-q[0]); best = best.slice(0,3);
  const d0 = Math.sqrt(best[0][0]); maxd=Math.max(maxd,d0); sumd+=d0;
  acc.fill(0);
  for (const [d2,i] of best) { const w = 1/(Math.sqrt(d2)+cell*0.05); for (let k=0;k<4;k++) acc[RJ[i*4+k]] += RW[i*4+k]*w; }
  const idx=[...acc.keys()].filter(k=>acc[k]>0).sort((a,b)=>acc[b]-acc[a]).slice(0,4); let t=0; for(const k of idx) t+=acc[k];
  idx.forEach((k,n)=>{ J[v*4+n]=k; W[v*4+n]=acc[k]/t; });
}
console.log('hi verts', nH, 'mean/max nearest dist', (sumd/nH).toFixed(4), maxd.toFixed(4), '(model height', (br.mx[1]-br.mn[1]).toFixed(2)+')');
// write into the runtime document
const mk = (type, arr) => rt.createAccessor().setType(type).setArray(arr).setBuffer(rt.getRoot().listBuffers()[0]);
const idx0 = hp.getIndices().getArray(); const nrm = new Float32Array(NP.length);
for (let t=0;t<idx0.length;t+=3){ const a=idx0[t]*3,b=idx0[t+1]*3,c=idx0[t+2]*3; const ux=NP[b]-NP[a],uy=NP[b+1]-NP[a+1],uz=NP[b+2]-NP[a+2],vx=NP[c]-NP[a],vy=NP[c+1]-NP[a+1],vz=NP[c+2]-NP[a+2]; const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx; for(const o of [a,b,c]){nrm[o]+=nx;nrm[o+1]+=ny;nrm[o+2]+=nz;} }
// merge normals across UV seams (same position) so seams do not show
{ const m=new Map(); const q=v=>Math.round(v*1e5); for(let i=0;i<nH;i++){const k=q(NP[i*3])+','+q(NP[i*3+1])+','+q(NP[i*3+2]); let e=m.get(k); if(!e)m.set(k,e=[0,0,0,[]]); e[0]+=nrm[i*3];e[1]+=nrm[i*3+1];e[2]+=nrm[i*3+2];e[3].push(i);} for(const e of m.values()){const l=Math.hypot(e[0],e[1],e[2])||1; for(const i of e[3]){nrm[i*3]=e[0]/l;nrm[i*3+1]=e[1]/l;nrm[i*3+2]=e[2]/l;}} }
const uv = hp.getAttribute('TEXCOORD_0').getArray();
const idxA = hp.getIndices().getArray(); const I = nH > 65535 ? new Uint32Array(idxA) : new Uint16Array(idxA);
rp.setAttribute('POSITION', mk('VEC3', NP)).setAttribute('NORMAL', mk('VEC3', nrm)).setAttribute('TEXCOORD_0', mk('VEC2', new Float32Array(uv)))
  .setAttribute('JOINTS_0', mk('VEC4', J)).setAttribute('WEIGHTS_0', mk('VEC4', W)).setIndices(mk('SCALAR', I));
// new textures (pre-resized webp)
const rm = rt.getRoot().listMaterials()[0];
const rd=(k)=>fs.readFileSync(`${process.env.TEXDIR||"."}/tex_${k}_${TEX}.webp`); // pre-resized textures: tex_base_/tex_mr_/tex_nrm_<TEX>.webp
rm.getBaseColorTexture().setImage(rd('base')).setMimeType('image/webp');
rm.getMetallicRoughnessTexture().setImage(rd('mr')).setMimeType('image/webp');
const nt = rt.createTexture('normal').setImage(rd('nrm')).setMimeType('image/webp'); rm.setNormalTexture(nt);
rm.setBaseColorFactor([1,1,1,1]).setRoughnessFactor(1).setMetallicFactor(1);
await rt.transform(prune(), draco({ quantizePosition: 16, quantizeNormal: 12, quantizeTexcoord: 14 }));
await io.write(OUT, rt);
console.log('tris', I.length/3, 'written', OUT);
