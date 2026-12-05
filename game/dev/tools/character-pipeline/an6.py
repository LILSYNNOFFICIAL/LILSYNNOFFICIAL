import numpy as np, matplotlib, sys; matplotlib.use('Agg'); import matplotlib.pyplot as plt
d=np.load('data/L_weld.npz'); V=d['V']; F=d['F']; arm=np.load('data/L_armtri.npy'); C=V[F].mean(1)
zs=[float(a) for a in sys.argv[1].split(',')]; sd=float(sys.argv[2])
fig,ax=plt.subplots(2,len(zs)//2,figsize=(4*len(zs)//2,8)); ax=ax.ravel()
for a,z in zip(ax,zs):
    m=np.abs(C[:,2]-z)<0.002
    a.scatter(C[m,0],C[m,1],c=np.where(arm[m],'r','k'),s=1)
    a.set_aspect('equal'); a.set_title(str(z)); a.grid()
    if sd<0: a.set_xlim(-0.33,-0.1)
    else: a.set_xlim(0.1,0.33)
    a.set_ylim(-0.12,0.18)
plt.tight_layout(); plt.savefig('_lab.png',dpi=55)
