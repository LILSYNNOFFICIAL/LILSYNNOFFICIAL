import numpy as np, sys, time
sys.path.insert(0,'scripts'); from Lcommon import *; from voxsdf import *
from scipy import ndimage; from skimage import measure
P=0.0025
d=np.load('data/L_weld.npz'); V=d['V']; F=d['F']; arm_t=np.load('data/L_armtri.npy')
t=time.time(); occ,org=occupancy(V,F,P); print('occ',occ.shape,time.time()-t)
C=V[F].mean(1); idx=np.round((C-org)/P).astype(int); idx=np.clip(idx,0,np.array(occ.shape)-1)
acc=np.zeros(occ.shape,np.float32); cnt=np.zeros(occ.shape,np.float32)
np.add.at(acc,tuple(idx.T),arm_t.astype(np.float32)); np.add.at(cnt,tuple(idx.T),1)
known=cnt>0
_,ind=ndimage.distance_transform_edt(~known,return_indices=True)
lab=(acc/np.maximum(cnt,1))[tuple(ind)]>0.5; del ind
from Ltab import armgeo
gx=org[0]+np.arange(occ.shape[0])*P; gy=org[1]+np.arange(occ.shape[1])*P; gz=org[2]+np.arange(occ.shape[2])*P
zsel=np.where((gz>-0.2)&(gz<ZA+0.02))[0]
for k in zsel:
    X,Y=np.meshgrid(gx,gy,indexing='ij'); Zk=np.full(X.shape,gz[k])
    lab[:,:,k]&=armgeo(X.ravel(),Y.ravel(),Zk.ravel(),0.004).reshape(X.shape)
lab[:,:,(gz<=-0.2)|(gz>=ZA+0.02)]=False
armocc=occ&lab; torocc=occ&~lab
st=ndimage.generate_binary_structure(3,1)
cut0=(armocc&ndimage.binary_dilation(torocc,st))|(torocc&ndimage.binary_dilation(armocc,st))
near=ndimage.distance_transform_edt(~cut0)*P<0.045; del cut0
R=int(sys.argv[1]) if len(sys.argv)>1 else 3
a2=ndimage.binary_opening(armocc,st,iterations=R)
armocc=np.where(near,a2,armocc); del a2
cl,nc=ndimage.label(armocc); sz=np.bincount(cl.ravel()); sz[0]=0; big=np.argsort(-sz)[:2]
armocc=np.isin(cl,big); del cl
torocc=occ&~armocc
t2=ndimage.binary_opening(torocc,st,iterations=2); t2=np.where(near,t2,torocc)
cl,nc=ndimage.label(t2); sz=np.bincount(cl.ravel()); sz[0]=0; t2=cl==np.argmax(sz); del cl
lost=torocc&~t2; torocc=t2; armocc=armocc|(lost&ndimage.binary_dilation(armocc,st,iterations=3))
print('arm vox',armocc.sum(),'tor vox',torocc.sum(),time.time()-t)
cut=(armocc&ndimage.binary_dilation(torocc))|(torocc&ndimage.binary_dilation(armocc))
dcut=ndimage.distance_transform_edt(~cut).astype(np.float32)*P
def prep(o,sig_big,reach):
    s=sdf_from_occ(o,P); a=ndimage.gaussian_filter(s,0.8); b=ndimage.gaussian_filter(s,sig_big)
    bl=1-ss(dcut,reach*0.4,reach); return a*(1-bl)+b*bl
import scipy.sparse as sp
def taubin(v,f,it):
    n=len(v); r=np.concatenate([f[:,0],f[:,1],f[:,2],f[:,1],f[:,2],f[:,0]]); c=np.concatenate([f[:,1],f[:,2],f[:,0],f[:,0],f[:,1],f[:,2]])
    A=sp.csr_matrix((np.ones(len(r),np.float32),(r,c)),shape=(n,n)); A.data[:]=1
    deg=np.asarray(A.sum(1)).ravel(); Dinv=sp.diags(1/np.maximum(deg,1)); L=Dinv@A
    v=v.astype(np.float64)
    for i in range(it):
        v=v+0.5*(L@v-v); v=v-0.53*(L@v-v)
    return v
del acc,cnt,known,lab,near,t2,lost,V,F,C,idx
outs=[]
for nm,o,isA,sg in (('arm',armocc,True,3.0),('tor',torocc,False,2.0)):
    S=prep(o,sg,0.03).astype(np.float32); np.save(f'data/L_S_{nm}.npy',S.astype(np.float32))
    vv,ff,_,_=measure.marching_cubes(S,0.0,spacing=(P,P,P))
    vv=taubin(vv,ff,12)
    vv=vv+org; w=weight(vv,np.full(len(vv),isA)); vd=deform(vv,w)
    print(nm,len(vv),len(ff),time.time()-t); outs.append((vd,ff))
Vs=[];Fs=[];o=0
for vd,ff in outs: Vs.append(vd); Fs.append(ff+o); o+=len(vd)
np.savez('data/L_proxy.npz',V=np.vstack(Vs),F=np.vstack(Fs))
np.save('data/L_dcut.npy',dcut); np.save('data/L_org.npy',org)
print('done',time.time()-t)
