import numpy as np, sys, scipy.sparse as sp, scipy.sparse.csgraph as cg
sys.path.insert(0,'scripts'); from Lcommon import *
d=np.load('data/L_weld.npz'); V=d['V']; F=d['F']; nV=len(V)
col=np.load('data/L_tricol.npy'); C=V[F].mean(1); x,y,z=C.T; ax=np.abs(x); sd=np.sign(x)
L=col.mean(1); br=col[:,2]-col[:,0]
glove=(L<0.14)&(br<0.045); blue=br>0.06
xhi=0.197+(0.226-0.197)*ss(z,0.26,0.34)
xlo=np.where(sd>0,0.1975,0.21)
arm=np.zeros(len(F),bool)
zt=np.array([0.0,0.04,0.08,0.12,0.16,0.2,0.24,0.28,0.32,0.36,0.4,0.44,0.48])
tab={1:dict(xm=[0.282,0.302,0.31,0.318,0.317,0.313,0.314,0.306,0.297,0.289,0.28,0.269,0.26],
            yc=[-0.014,0.003,0.0,0.014,0.025,0.029,0.04,0.043,0.043,0.049,0.057,0.068,0.07],
            yr=[0.043,0.047,0.057,0.062,0.066,0.065,0.064,0.066,0.058,0.049,0.04,0.04,0.04]),
     -1:dict(xm=[0.289,0.307,0.314,0.307,0.315,0.311,0.307,0.301,0.293,0.284,0.276,0.266,0.26],
            yc=[-0.011,0.006,0.017,0.03,0.041,0.047,0.058,0.057,0.053,0.061,0.075,0.081,0.083],
            yr=[0.043,0.05,0.063,0.068,0.067,0.067,0.067,0.067,0.051,0.038,0.041,0.043,0.043])}
ell=np.zeros(len(F))
for s_ in (1,-1):
    mm=sd==s_; t=tab[s_]
    xm=np.interp(z[mm],zt,t['xm']); yc=np.interp(z[mm],zt,t['yc']); yr=np.interp(z[mm],zt,t['yr'])
    xh=0.197+(0.226-0.197)*ss(z[mm],0.26,0.34)
    cx=(xm+xh)/2; axl=(xm-xh)/2+0.035; ayl=yr+0.035
    ell[mm]=((ax[mm]-cx)/axl)**2+((y[mm]-yc)/ayl)**2
inell=ell<1
m=(z>=ZLO)&(z<=ZA); arm[m]=(ax>xhi)[m]&inell[m]
m=(z>=-0.03)&(z<ZLO); arm[m]=(ax>xlo)[m]&inell[m]
m=(z>=-0.165)&(z<-0.03); arm[m]=((ax>0.155)&glove|(ax>xlo)&~blue)[m]
def comps(mask):
    ti=np.where(mask)[0]; ff=F[ti]
    rows=np.repeat(np.arange(len(ff)),3); M=sp.coo_matrix((np.ones(len(rows)),(rows,ff.ravel())),shape=(len(ff),nV)).tocsr()
    nc,cl=cg.connected_components(M@M.T,directed=False); return ti,cl
for it in range(2):
    ti,cl=comps(arm); sz=np.bincount(cl); big=np.argsort(-sz)[:2]
    print('arm comps',sz[big],len(sz)); arm[ti[~np.isin(cl,big)]]=False
    ti,cl=comps(~arm); sz=np.bincount(cl); big=np.argmax(sz)
    print('tor comps',sz.max(),len(sz)); arm[ti[cl!=big]]=True
np.save('data/L_armtri.npy',arm)
print('arm tris',arm.sum())
