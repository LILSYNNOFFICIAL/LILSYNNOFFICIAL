import numpy as np, sys
from PIL import Image
pref=sys.argv[1]; AOK=float(sys.argv[2]) if len(sys.argv)>2 else 0.25
def srgb(x): x=np.clip(x,0,1); return np.where(x<=0.0031308,12.92*x,1.055*np.power(x,1/2.4)-0.055)
fl=lambda a: np.flipud(a)  # blender pixels bottom-up
alb=fl(np.load(f'data/{pref}_bake_alb.npy').astype(np.float32))
ao=fl(np.load(f'data/{pref}_bake_ao.npy').astype(np.float32))[...,0]
aoI=Image.fromarray((np.clip(ao,0,1)*255).astype(np.uint8)).resize((alb.shape[1],alb.shape[0]),Image.BILINEAR)
ao4=np.asarray(aoI).astype(np.float32)/255
albAO=alb*(1-AOK*(1-ao4))[...,None]
Image.fromarray((srgb(albAO)*255+0.5).astype(np.uint8)).save(f'tex/{pref}_game_albedo.png')
mr=fl(np.load(f'data/{pref}_bake_mr.npy').astype(np.float32))
orm=np.stack([ao4,mr[...,1],mr[...,2]],-1)
Image.fromarray((np.clip(orm,0,1)*255+0.5).astype(np.uint8)).save(f'tex/{pref}_game_orm.png')
n=fl(np.load(f'data/{pref}_bake_nrm.npy').astype(np.float32))
Image.fromarray((np.clip(n,0,1)*255+0.5).astype(np.uint8)).save(f'tex/{pref}_game_normal.png')
print('ok')
