import numpy as np, sys
sys.path.insert(0,'scripts'); from Lcommon import *
d=np.load('data/L_hi.npz'); v=d['v']; f=d['f']; uv=d['uv']
q=np.round(v/1e-5).astype(np.int64); u,inv=np.unique(q,axis=0,return_inverse=True); inv=inv.ravel()
V=np.zeros((len(u),3)); V[inv]=v; F=inv[f]; UV=uv.reshape(-1,3,2); nV=len(V)
arm_t=np.load('data/L_armtri.npy')
from scipy import ndimage
org=np.load('data/L_org.npy'); PP=0.0025; dcut=np.load('data/L_dcut.npy')
Sa=np.load('data/L_S_arm.npy'); St=np.load('data/L_S_tor.npy')
C=V[F].mean(1); gi=((C-org)/PP).T
dc=ndimage.map_coordinates(dcut,gi,order=1); sa=ndimage.map_coordinates(Sa,gi,order=1); st=ndimage.map_coordinates(St,gi,order=1)
sv=np.where(arm_t,sa,st)
FLAP=float(sys.argv[1]) if len(sys.argv)>1 else 0.0015
rm=(dc<0.07)&(sv>FLAP)
print('flap tris removed',rm.sum())
del Sa,St,dcut
keepT=~rm
va=np.zeros(nV,bool); va[F[arm_t].ravel()]=True
vn=np.zeros(nV,bool); vn[F[~arm_t].ravel()]=True
dup=va&vn&(V[:,2]<ZA-0.003)
newid=np.full(nV,-1); newid[dup]=nV+np.arange(dup.sum())
F2=F.copy(); m=arm_t[:,None]&dup[F]; F2[m]=newid[F[m]]
V2=np.vstack([V,V[dup]])
isarm=np.zeros(len(V2),bool); isarm[F2[arm_t].ravel()]=True
isarm[:nV][dup]=False
w=weight(V2,isarm)
out=deform(V2,w)
print('dup',dup.sum(),'arm tris',arm_t.sum(), out.min(0), out.max(0))
F2=F2[keepT]; UV=UV[keepT]
np.savez('data/L_posed.npz',V=out,F=F2,UV=UV,mat=np.zeros(len(F2),int),Vrest=V2,isarm=isarm)
