import numpy as np
ZA=0.47; ZLO=0.035; TH=np.radians(38.0); PIV=np.array([0.205,0.035,0.47])
def ss(x,a,b): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def xr(x,z):
    side=np.sign(x)
    hi=0.197+(0.226-0.197)*ss(z,0.26,0.34)
    lo_r=np.where((z>-0.157)&(z<-0.133),0.19,0.1975); lo_l=0.210
    lo=np.where(side>0,lo_r,lo_l)
    return np.where(z>=ZLO,hi,lo)
def hR(P):
    x,y,z=P[...,0],P[...,1],P[...,2]
    return np.maximum.reduce([xr(x,z)-np.abs(x), z-ZA, -0.157-z])
def weight(P,isarm):
    x,z=P[:,0],P[:,2]; ax=np.abs(x)
    s=ss(z,ZA-0.12,ZA); g=ss(ax,0.12,0.26)*(1-ss(z,0.55,0.63))
    return np.where(z>ZA,g,np.where(isarm,(1-s)+s*g,s*g))
def deform(P,w):
    out=P.copy()
    for sd in (1,-1):
        m=np.sign(P[:,0])==sd
        pv=PIV*np.array([sd,1,1]); a=sd*TH*w[m]
        p=P[m]-pv; c,s_=np.cos(a),np.sin(a)
        # rotate in xz: (0,-1)->(sd*sin, -cos)
        x=p[:,0]*c-p[:,2]*s_; zz=p[:,0]*s_+p[:,2]*c
        out[m,0]=x+pv[0]; out[m,2]=zz+pv[2]
    return out
