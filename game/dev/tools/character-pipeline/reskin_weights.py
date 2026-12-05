# Native (non-Blender) re-skinning for the auto-rigged runtime characters.
# usage: python3 weights.py in.npz out.npz cfg  (cfg = synn | girl)
# in.npz comes from dump_mesh.py (Blender). Output: new vertex list (with duplicates along arm/body cuts),
# remapped faces, uv, normals, and 4-influence weights per vertex for the existing 17-bone rig.
import numpy as np, sys, heapq
from scipy.sparse import coo_matrix, csr_matrix
from scipy.sparse.csgraph import dijkstra

inp, outp, cfg = sys.argv[1], sys.argv[2], (sys.argv[3] if len(sys.argv) > 3 else 'synn')
d = np.load(inp)
co, F, uv, nr = d['co'], d['F'], d['uv'], d['nr']
bones = list(d['bones']); heads, tails = d['heads'], d['tails']
names = list(d['names'])
assert names == bones, (names, bones)
B = {b: i for i, b in enumerate(bones)}
H = lambda b: heads[B[b]]; T = lambda b: tails[B[b]]

# ---- weld by position -> graph
q = np.round(co / 1e-5).astype(np.int64)
_, uid, wid = np.unique(q, axis=0, return_index=True, return_inverse=True); wid = wid.ravel()
P = co[uid]; nW = len(P)
Fw = wid[F]

def edges_of(Fx):
    e = np.concatenate([Fx[:, [0, 1]], Fx[:, [1, 2]], Fx[:, [2, 0]]])
    e = np.sort(e, 1); return np.unique(e, axis=0)

def seg_dist(p, a, b):
    ab = b - a; t = np.clip(((p - a) @ ab) / (ab @ ab), 0, 1)
    return np.linalg.norm(p - (a + t[:, None] * ab), axis=1), t

# ---- config: landmarks from the rig itself
zsh = H('upperarmL')[2]                     # shoulder height
zhip = H('thighL')[2]
zcut = H('forearmL')[2] - 0.0              # arm/body cut only below the elbow-ish height... refined below
CFG = dict(synn=dict(cutz=0.32, torso_hw=0.11, arm_r=0.07, crotch=-0.17),
           girl=dict(cutz=-9.0, torso_hw=0.12, arm_r=0.06, crotch=-0.2, arm_zmin=-0.25, arm_zmax=0.50, skirt_r=0.07))[cfg]
cutz = CFG['cutz']

# ---- seeds
lab_names = ['T', 'AL', 'AR', 'LL', 'LR']
seeds = {k: np.zeros(nW, bool) for k in lab_names}
seeds['T'] = (np.abs(P[:, 0]) < CFG['torso_hw']) & (P[:, 2] > -0.05)
for s, sg in (('L', 1), ('R', -1)):
    dfa, _ = seg_dist(P, H('forearm' + s), T('forearm' + s))
    dh, _ = seg_dist(P, H('hand' + s), T('hand' + s))
    du, tu = seg_dist(P, H('upperarm' + s), T('upperarm' + s))
    da = np.minimum(np.minimum(dfa, dh), np.where(tu > 0.4, du, 9))
    seeds['A' + s] = (da < CFG['arm_r']) & (P[:, 0] * sg > CFG['torso_hw'] + 0.06) & (P[:, 2] > CFG.get('arm_zmin', 0.0)) & (P[:, 2] < CFG.get('arm_zmax', cutz))
    seeds['L' + s] = (P[:, 2] < -0.3) & (P[:, 0] * sg > 0)
for k in lab_names: print('seeds', k, seeds[k].sum())

# graph with euclidean edge lengths
E = edges_of(Fw); L = np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1)
G = coo_matrix((np.r_[L, L], (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 0]])), shape=(nW, nW)).tocsr()
D = np.zeros((len(lab_names), nW))
for i, k in enumerate(lab_names):
    # multi-source: add a virtual source via min over sources is expensive; use dijkstra with min_only
    D[i] = dijkstra(G, directed=False, indices=np.where(seeds[k])[0], min_only=True)
lab = D.argmin(0)
print('labels', {k: int((lab == i).sum()) for i, k in enumerate(lab_names)})
isArm = (lab == 1) | (lab == 2)

# ---- face groups: 0 body, 1 arm L, 2 arm R (majority of corners)
fl = np.where(isArm[Fw], lab[Fw], 0)          # 0 body,1 AL,2 AR per corner
def maj(r):
    v, c = np.unique(r, return_counts=True); return v[c.argmax()]
fg = np.array([maj(r) for r in fl])
# welded vertices touching >1 face group, below cutz -> cut
inc = coo_matrix((np.ones(Fw.size), (Fw.ravel(), np.repeat(fg, 3))), shape=(nW, 3)).toarray() > 0
multi = inc.sum(1) > 1
cutv = multi & (P[:, 2] < cutz)
print('cut welded verts', cutv.sum(), 'multi-group verts total', multi.sum())

# nodes: (welded id, group) for cut verts, (welded id, -1) otherwise
node_of = {}
def node(w, g):
    key = (w, g if cutv[w] else -1)
    if key not in node_of: node_of[key] = len(node_of)
    return node_of[key]
# glTF vertex -> group: from faces using it
vg = np.full(len(co), -1)
newF = F.copy(); dup = {}  # (v, g) -> new index
extra_src = []
for fi in range(len(F)):
    g = fg[fi]
    for c in range(3):
        v = F[fi, c]; w = wid[v]
        if cutv[w]:
            if vg[v] == -1: vg[v] = g
            if vg[v] != g:
                if (v, g) not in dup:
                    dup[(v, g)] = len(co) + len(extra_src); extra_src.append((v, g))
                newF[fi, c] = dup[(v, g)]
        elif vg[v] == -1: vg[v] = g
src = np.r_[np.arange(len(co)), np.array([s for s, _ in extra_src], int)]
grp = np.r_[vg, np.array([g for _, g in extra_src], int)]
nV = len(src)
vnode = np.array([node(wid[src[i]], grp[i]) for i in range(nV)])
nN = len(node_of)
print('glTF verts', len(co), '->', nV, 'nodes', nN)
NP = np.zeros((nN, 3)); NG = np.zeros(nN, int); NL = np.zeros(nN, int)
NP[vnode] = co[src]; NG[vnode] = grp; NL[vnode] = lab[wid[src]]
for (w, g), n in node_of.items():
    if g != -1: NG[n] = g
# ---- hard bone assignment per node
nb = len(bones); W0 = np.zeros((nN, nb))
def nearest(idx, cands):
    ds = np.stack([seg_dist(NP[idx], H(b), T(b))[0] for b in cands], 1)
    return np.array(cands)[ds.argmin(1)]
armNode = np.where(NG > 0, True, np.where(NG == 0, False, (NL == 1) | (NL == 2)))
armSide = np.where(NG > 0, NG, NL)  # 1 L, 2 R
for s, k in (('L', 1), ('R', 2)):
    idx = np.where(armNode & (armSide == k))[0]
    bb = nearest(idx, ['upperarm' + s, 'forearm' + s, 'hand' + s, 'chest'])
    for i, b in zip(idx, bb): W0[i, B[b]] = 1
body = np.where(~armNode)[0]
x, z = NP[body, 0], NP[body, 2]
leg = (z < -0.01) & ~((np.abs(x) < 0.035) & (z > CFG['crotch']))
for s, sg in (('L', 1), ('R', -1)):
    idx = body[leg & (x * sg >= 0)]
    cands = ['thigh' + s, 'shin' + s, 'foot' + s]
    bb = nearest(idx, cands)
    if CFG.get('skirt_r'):
        dl = np.min(np.stack([seg_dist(NP[idx], H(b), T(b))[0] for b in cands], 1), 1)
        skirt = dl > CFG['skirt_r']
        for i, b, sk in zip(idx, bb, skirt):
            if sk: W0[i, B['root']] = 0.5; W0[i, B['thigh' + s]] = 0.5
            else: W0[i, B[b]] = 1
    else:
        for i, b in zip(idx, bb): W0[i, B[b]] = 1
idx = body[~leg]; zz = NP[idx, 2]; xx = np.abs(NP[idx, 0])
if cfg == 'synn':
    tb = np.where(zz < 0.15, 'root', np.where(zz < 0.22, 'spine', np.where(zz < 0.50, 'chest',
         np.where((zz < 0.60) & (xx < 0.12), 'neck', np.where(zz < 0.62, 'chest', 'head')))))
    # hood/head: anything above shoulder height near center line is head; shoulders stay chest
    tb = np.where((zz >= 0.60) & (xx >= 0.16) & (zz < 0.66), 'chest', tb)
else:
    hz = H('head')[2]; sz = H('spine')[2]; cz = H('chest')[2]
    tb = np.where(zz < sz, 'root', np.where(zz < cz + 0.02, 'spine', np.where(zz < hz - 0.06, 'chest',
         np.where(zz < hz, np.where(xx < 0.07, 'neck', 'chest'), 'head'))))
for i, b in zip(idx, tb): W0[i, B[b]] = 1
# ---- node graph (from faces through node mapping) and diffusion
Fn = vnode[newF]
En = edges_of(Fn)
A = coo_matrix((np.ones(2 * len(En)), (np.r_[En[:, 0], En[:, 1]], np.r_[En[:, 1], En[:, 0]])), shape=(nN, nN)).tocsr()
deg = np.asarray(A.sum(1)).ravel(); deg[deg == 0] = 1
Wt = W0.copy()
iters = int(sys.argv[4]) if len(sys.argv) > 4 else 30
for it in range(iters):
    Wt = 0.5 * Wt + 0.5 * (A @ Wt) / deg[:, None]
# keep head rigid-ish: no change needed. top-4 + normalize
order = np.argsort(-Wt, 1)[:, :4]
w4 = np.take_along_axis(Wt, order, 1); w4[w4 < 0.02] = 0
w4 /= w4.sum(1, keepdims=True)

# ---- cap the holes the cut opened (fan from loop centroid, flat UV sampled from the boundary, own normals)
from collections import defaultdict
Fn = vnode[newF]
cnt = defaultdict(list)
for fi, f in enumerate(Fn):
    for x, y in ((f[0], f[1]), (f[1], f[2]), (f[2], f[0])): cnt[(min(x, y), max(x, y))].append((fi, x, y))
bnd = []
for k, v in cnt.items():
    if len(v) == 1: bnd.append(v[0])
adj = defaultdict(list)
for fi, x, y in bnd:
    g = fg[fi]; adj[(g, x)].append((y, fi, x)); adj[(g, y)].append((x, fi, x))
usedE = set(); loops = []
from collections import Counter
print('deg hist', Counter(len(v) for v in adj.values()), 'edge face-count hist', Counter(len(v) for v in cnt.values()))
ends = {k for k, v in adj.items() if len(v) == 1}
def start_key(e):
    fi, x, y = e; g = fg[fi]
    return 0 if ((g, x) in ends or (g, y) in ends) else 1
bnd_sorted = []
for fi, x, y in sorted(bnd, key=start_key):
    g = fg[fi]
    if (g, y) in ends and (g, x) not in ends: x, y = y, x   # walk away from the chain end
    bnd_sorted.append((fi, x, y))
for fi, x, y in bnd_sorted:
    if (min(x, y), max(x, y)) in usedE: continue
    g = fg[fi]; loop = [x]; prev = x; cur = y; usedE.add((min(x, y), max(x, y)))
    # orientation: face half-edge x->y; cap must run y->x, so we store loop in face direction
    while cur != x:
        loop.append(cur)
        nx_ = [n_ for (n_, f_, _) in adj[(g, cur)] if (min(cur, n_), max(cur, n_)) not in usedE]
        if not nx_: break
        usedE.add((min(cur, nx_[0]), max(cur, nx_[0]))); prev, cur = cur, nx_[0]
    if cur != x and len(loop)==2 and not globals().get('dbg'):
        dbg=1; inv_node={v:k for k,v in node_of.items()}
        print('DBG cur',cur,'x',x,'y',y,'loop',loop,'adj x',adj[(g,x)],'cnt',cnt.get((min(x,cur),max(x,cur))))
    loops.append(loop)
print('loop size hist', Counter(len(l) for l in loops)); print('boundary edges', len(bnd), 'loops', len(loops), 'sizes', sorted(len(l) for l in loops)[::-1][:12])
node_v = np.zeros(nN, int); node_v[vnode] = np.arange(nV)
add_co, add_uv, add_nr, add_J, add_W, add_F = [], [], [], [], [], []
base = nV
Wn = np.zeros((nN, 4), np.float32); Jn = np.zeros((nN, 4), np.uint16)
Jn[vnode] = order[vnode]; Wn[vnode] = w4[vnode]
for loop in loops:
    if len(loop) < 3: continue
    e0 = cnt[(min(loop[0], loop[1]), max(loop[0], loop[1]))][0]
    if not (e0[1] == loop[0] and e0[2] == loop[1]): loop = loop[::-1]
    pts = NP[loop]; c = pts.mean(0)
    # flat uv: median boundary uv (one texel colour for the whole cap)
    uvs = uv[src[node_v[loop]]]; cu = np.median(uvs, 0)
    # cap faces reverse the boundary half-edge (a,b) -> (b,a,centre)
    tri_n = np.zeros(3)
    for i in range(len(loop)):
        a, b = pts[i], pts[(i + 1) % len(loop)]
        tri_n += np.cross(a - b, c - b)   # triangle (b, a, c)
    nrm = tri_n / (np.linalg.norm(tri_n) + 1e-12)
    # dense weights of centre = mean over loop
    dense = np.zeros(nb)
    for n_ in loop:
        for k in range(4): dense[Jn[n_, k]] += Wn[n_, k]
    o4 = np.argsort(-dense)[:4]; wv = dense[o4] / dense[o4].sum()
    idx0 = base + len(add_co)
    for n_ in loop:
        add_co.append(NP[n_]); add_uv.append(cu); add_nr.append(nrm); add_J.append(Jn[n_]); add_W.append(Wn[n_])
    add_co.append(c); add_uv.append(cu); add_nr.append(nrm); add_J.append(o4.astype(np.uint16)); add_W.append(wv.astype(np.float32))
    ci = idx0 + len(loop)
    for i in range(len(loop)):
        add_F.append([idx0 + (i + 1) % len(loop), idx0 + i, ci])
if add_co:
    src_co = np.r_[co[src], np.array(add_co)]; src_uv = np.r_[uv[src], np.array(add_uv)]; src_nr = np.r_[nr[src], np.array(add_nr)]
    J = np.r_[order[vnode].astype(np.uint16), np.array(add_J)]; Wv = np.r_[w4[vnode].astype(np.float32), np.array(add_W, np.float32)]
    newF = np.r_[newF, np.array(add_F)]
    grp = np.r_[grp, np.full(len(add_co), 9)]
else:
    src_co, src_uv, src_nr = co[src], uv[src], nr[src]; J = order[vnode].astype(np.uint16); Wv = w4[vnode].astype(np.float32)
print('cap verts', len(add_co), 'cap faces', len(add_F))
np.savez(outp, co=src_co, uv=src_uv, nr=src_nr, F=newF, J=J, W=Wv, bones=np.array(bones), grp=grp)
print('done', len(src_co), 'verts', len(newF), 'faces')
