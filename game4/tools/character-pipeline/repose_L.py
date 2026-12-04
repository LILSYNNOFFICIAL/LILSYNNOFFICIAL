import numpy as np, scipy.sparse as sp, scipy.sparse.csgraph as cg, sys, json
TH=float(sys.argv[1]) if len(sys.argv)>1 else 38.0
d=np.load('data/L_hi.npz'); v=d['v']; f=d['f']; uv=d['uv']
q=np.round(v/1e-5).astype(np.int64); u,inv=np.unique(q,axis=0,return_inverse=True); inv=inv.ravel()
V=np.zeros((len(u),3)); V[inv]=v; F=inv[f]; UV=uv.reshape(-1,3,2)
nV=len(V); X,Y,Z=V.T; AX=np.abs(X); side=np.sign(X)
def ss(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
ZA=0.47; ZLO=0.035
xc=0.197+(0.226-0.197)*ss(Z,0.26,0.34)
lab=np.full(nV,-1)   # 1 arm,0 torso,-1 none
B=(Z>=ZLO)&(Z<=ZA); lab[B]=(AX[B]>xc[B]).astype(int)
# hands: components below ZLO
A=Z<ZLO
fa=F[A[F].all(1)]
G=sp.coo_matrix((np.ones(len(fa)*3),(fa[:,[0,1,2]].ravel(),fa[:,[1,2,0]].ravel())),shape=(nV,nV))
nc,cl=cg.connected_components(G,directed=False)
idx=np.where(A)[0]; cls=cl[idx]
for c in np.unique(cls):
    m=idx[cls==c]; lab[m]= 1 if (AX[m].mean()>0.2 and len(m)>50) else 0
# triangle groups
tl=lab[F]; hasl=(tl>=0)
arm_t=(tl==1).sum(1)>=2  # majority among labeled
tor_t=(tl==0).sum(1)>=2
# clean: arm triangles must be connected to hand
def comps(mask):
    ff=F[mask]; ti=np.where(mask)[0]
    # face adjacency via shared vertices
    rows=np.repeat(np.arange(len(ff)),3); M=sp.coo_matrix((np.ones(len(rows)),(rows,ff.ravel())),shape=(len(ff),nV)).tocsr()
    return ti,ff,M
ti,ff,M=comps(arm_t)
Adj=(M@M.T); nc,cl=cg.connected_components(Adj,directed=False)
sizes=np.bincount(cl); keep=np.zeros(len(ti),bool)
for c in np.argsort(-sizes)[:2]:
    print('armcomp',sizes[c], V[ff[cl==c]].reshape(-1,3).mean(0)); keep|=cl==c
arm_t[ti[~keep]]=False
print('arm tris',arm_t.sum())
# region where tearing allowed: vertices strictly in B or A
# vertex used by arm tris and non-arm tris -> duplicate (only if z<=ZA)
va=np.zeros(nV,bool); va[F[arm_t].ravel()]=True
vn=np.zeros(nV,bool); vn[F[~arm_t].ravel()]=True
dup=va&vn&(Z<=ZA-0.004)
print('dup verts',dup.sum())
newid=np.full(nV,-1); newid[dup]=nV+np.arange(dup.sum())
F2=F.copy(); m=arm_t[:,None]&dup[F]; F2[m]=newid[F[m]]
V2=np.vstack([V,V[dup]]); lab2=np.concatenate([lab,np.ones(dup.sum(),int)])
lab2[:nV][dup]=0
# vertices used only by arm tris and unlabeled near apex keep -1
vside=np.sign(V2[:,0])
# weights
z=V2[:,2]; ax=np.abs(V2[:,0])
s=ss(z,ZA-0.12,ZA); g=ss(ax,0.12,0.26)*(1-ss(z,0.55,0.63))
isarm=np.zeros(len(V2),bool); isarm[F2[arm_t].ravel()]=True
w=np.where(z>ZA, g, np.where(isarm,(1-s)+s*g, s*g))
# boundary loops & fills (rest pose)
def bnd_edges(Fs):
    e=np.sort(np.vstack([Fs[:,[0,1]],Fs[:,[1,2]],Fs[:,[2,0]]]),1)
    k=e[:,0]*10**8+e[:,1]; uq,c=np.unique(k,return_counts=True); b=uq[c==1]
    return np.c_[b//10**8,b%10**8]
fills=[]
for grp,dirsgn,bul in ((arm_t,-1,0.42),(~arm_t,+1,0.12)):
    be=bnd_edges(F2[grp]); bv=np.unique(be)
    for sd in (1,-1):
        bvs=bv[(np.sign(V2[bv,0])==sd)]
        if len(bvs)==0: continue
        P=V2[bvs]
        ymid=0.045
        zmin,zmax=P[:,2].min(),P[:,2].max()
        print('loop',sd,dirsgn,len(bvs),round(zmin,3),round(zmax,3))
        rows=[]
        for zz in np.arange(zmin,zmax+1e-9,0.003):
            near=np.abs(P[:,2]-zz)<0.003
            fr=near&(P[:,1]<ymid); bk=near&(P[:,1]>=ymid)
            if fr.sum()==0 or bk.sum()==0: continue
            i=bvs[fr][np.argmin(np.abs(V2[bvs[fr],2]-zz))]; j=bvs[bk][np.argmin(np.abs(V2[bvs[bk],2]-zz))]
            rows.append((i,j))
        fills.append((rows,sd,dirsgn,bul))
FV=[];FW=[];FF=[];base=len(V2)
NC=14
for rows,sd,dirsgn,bul in fills:
    grid=[]
    for i,j in rows:
        pf,pb=V2[i],V2[j]; L=np.linalg.norm(pf-pb)
        t=np.linspace(0,1,NC+1)
        pts=pf[None]*(1-t[:,None])+pb[None]*t[:,None]
        pts[:,0]+=dirsgn*sd*bul*L*np.sin(np.pi*t)
        ww=w[i]*(1-t)+w[j]*t
        ids=base+len(FV)+np.arange(NC+1) if False else None
        start=base+sum(len(a) for a in FV)
        FV.append(pts); FW.append(ww); grid.append(np.arange(start,start+NC+1))
    for r in range(len(grid)-1):
        a,b=grid[r],grid[r+1]
        for c in range(NC):
            FF.append([a[c],a[c+1],b[c+1]]); FF.append([a[c],b[c+1],b[c]])
FV=np.vstack(FV); FW=np.concatenate(FW); FF=np.array(FF)
V3=np.vstack([V2,FV]); W3=np.concatenate([w,FW]); F3=np.vstack([F2,FF])
mat=np.concatenate([np.zeros(len(F2),int),np.ones(len(FF),int)])
UV3=np.concatenate([UV,np.zeros((len(FF),3,2))])
# deform
th=np.radians(TH); piv=np.array([0.20,0.035,0.47])
out=V3.copy()
for sd in (1,-1):
    m=np.sign(V3[:,0])==sd
    pv=piv*np.array([sd,1,1]); a=-sd*th*W3[m]
    p=V3[m]-pv; c,s_=np.cos(a),np.sin(a)
    x=p[:,0]*c+p[:,2]*s_; zz=-p[:,0]*s_+p[:,2]*c
    out[m,0]=x+pv[0]; out[m,2]=zz+pv[2]
np.savez('data/L_posed.npz',V=out,F=F3,UV=UV3,mat=mat,W=W3,Vrest=V3)
print('done',out.shape,F3.shape, out.min(0),out.max(0))
