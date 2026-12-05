import numpy as np, sys, time
sys.path.insert(0,'scripts'); from voxsdf import occupancy
from scipy import ndimage; from skimage import measure
pref=sys.argv[1]; P=float(sys.argv[2])
d=np.load(f'data/{pref}_posed.npz'); V=d['V']; F=d['F']; t=time.time()
occ,org=occupancy(V,F,P); print('occ',occ.shape,occ.sum(),time.time()-t,flush=True)
del V,F,d
TH=float(sys.argv[3]) if len(sys.argv)>3 else 0
if TH>0:
    dd=ndimage.distance_transform_edt(occ).astype(np.float32)
    mx=ndimage.maximum_filter(dd,size=9); thin=occ&(mx<TH); del dd,mx
    print('thin vox',thin.sum(),flush=True)
    occ=occ|ndimage.binary_dilation(thin,ndimage.generate_binary_structure(3,1),iterations=int(sys.argv[4]) if len(sys.argv)>4 else 2); del thin
g=ndimage.gaussian_filter(occ.astype(np.float32),0.9); del occ
vv,ff,_,_=measure.marching_cubes(g,0.5,spacing=(P,P,P)); del g
vv=vv+org
print('mc',len(vv),len(ff),time.time()-t)
np.savez(f'data/{pref}_proxy.npz',V=vv,F=ff[:,::-1])
