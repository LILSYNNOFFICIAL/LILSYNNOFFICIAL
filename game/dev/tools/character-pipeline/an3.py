import numpy as np, trimesh, sys, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
n=sys.argv[1]; zs=[float(x) for x in sys.argv[2].split(',')]
d=np.load(f'data/{n}_weld.npz'); m=trimesh.Trimesh(d['V'],d['F'],process=False)
fig,ax=plt.subplots(1,len(zs),figsize=(4*len(zs),3))
for a,z in zip(ax,zs):
    s=m.section(plane_origin=[0,0,z],plane_normal=[0,0,1])
    for e in s.discrete: a.plot(e[:,0],e[:,1],'k-',lw=0.6)
    a.set_aspect('equal'); a.set_title(str(z)); a.set_xlim(-0.35,0.35); a.set_ylim(-0.2,0.2)
plt.tight_layout(); plt.savefig(f'_sec_{n}.png',dpi=80)
