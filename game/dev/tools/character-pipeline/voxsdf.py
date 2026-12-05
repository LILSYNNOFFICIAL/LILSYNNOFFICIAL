import numpy as np
from scipy import ndimage
def occupancy(V,F,p,pad=0.01):
    lo=V.min(0)-pad; hi=V.max(0)+pad
    n=np.ceil((hi-lo)/p).astype(int)+1
    x0=lo[0]+p*0.5013; y0=lo[1]+p*0.4987; z0=lo[2]
    T=V[F]
    xs=T[:,:,0]; ys=T[:,:,1]
    i0=np.ceil((xs.min(1)-x0)/p).astype(int); i1=np.floor((xs.max(1)-x0)/p).astype(int)
    j0=np.ceil((ys.min(1)-y0)/p).astype(int); j1=np.floor((ys.max(1)-y0)/p).astype(int)
    keep=(i1>=i0)&(j1>=j0)
    T=T[keep]; i0=i0[keep]; i1=i1[keep]; j0=j0[keep]; j1=j1[keep]
    cols=[];zs=[]
    for di in range((i1-i0).max()+1):
        for dj in range((j1-j0).max()+1):
            m=(i0+di<=i1)&(j0+dj<=j1)
            if not m.any(): continue
            t=T[m]; ci=i0[m]+di; cj=j0[m]+dj
            px=x0+ci*p; py=y0+cj*p
            a,b,c=t[:,0],t[:,1],t[:,2]
            v0=b[:,:2]-a[:,:2]; v1=c[:,:2]-a[:,:2]; v2=np.c_[px,py]-a[:,:2]
            den=v0[:,0]*v1[:,1]-v1[:,0]*v0[:,1]
            ok=np.abs(den)>1e-14
            den=np.where(ok,den,1)
            l1=(v2[:,0]*v1[:,1]-v1[:,0]*v2[:,1])/den; l2=(v0[:,0]*v2[:,1]-v2[:,0]*v0[:,1])/den; l0=1-l1-l2
            ins=ok&(l1>=0)&(l2>=0)&(l0>=0)
            z=l0*a[:,2]+l1*b[:,2]+l2*c[:,2]
            cols.append((ci*n[1]+cj)[ins]); zs.append(z[ins])
    cols=np.concatenate(cols); zs=np.concatenate(zs)
    o=np.lexsort((zs,cols)); cols=cols[o]; zs=zs[o]
    uc,st,cnt=np.unique(cols,return_index=True,return_counts=True)
    good=cnt%2==0
    print('columns',len(uc),'odd',(~good).sum())
    gm=np.repeat(good,cnt)
    cols=cols[gm]; zs=zs[gm]
    zin=zs[0::2]; zout=zs[1::2]; cc=cols[0::2]
    k0=np.ceil((zin-z0)/p).astype(int); k1=np.floor((zout-z0)/p).astype(int)
    D=np.zeros((n[0]*n[1],n[2]+1),np.int16)
    np.add.at(D,(cc,np.clip(k0,0,n[2])),1); np.add.at(D,(cc,np.clip(k1+1,0,n[2])),-1)
    occ=(np.cumsum(D,1)[:,:n[2]]>0).reshape(n[0],n[1],n[2])
    # fix odd columns by neighbor majority
    bad=np.zeros(n[0]*n[1],bool); bad[uc[~good]]=True; bad=bad.reshape(n[0],n[1])
    if bad.any():
        nb=ndimage.uniform_filter(occ.astype(np.float32),size=(3,3,1))
        occ[bad]=nb[bad]>0.5
    origin=np.array([x0,y0,z0])
    return occ,origin
def sdf_from_occ(occ,p):
    din=ndimage.distance_transform_edt(occ).astype(np.float32)
    dout=ndimage.distance_transform_edt(~occ).astype(np.float32)
    return (dout-din+np.where(occ,0.5,-0.5).astype(np.float32))*p
