import numpy as np, sys, trimesh
from scipy.spatial import cKDTree
from PIL import Image; Image.MAX_IMAGE_PIXELS=None
pref=sys.argv[1]
po=np.load(f'data/{pref}_posed.npz'); V=po['V']; F=po['F']; UV=po['UV']
uvV=np.zeros((len(V),2)); 
for k in range(3): uvV[F[:,k]]=UV[:,k]
used=np.zeros(len(V),bool); used[F.ravel()]=True
A=np.asarray(Image.open(f'tex/{pref}_src_albedo.png').convert('RGB')).astype(np.float32)/255
M=np.asarray(Image.open(f'tex/{pref}_src_mr.png').convert('RGB')).astype(np.float32)/255
pr=np.load(f'data/{pref}_proxy.npz'); PV=pr['V']; PF=pr['F']
m=trimesh.Trimesh(PV,PF,process=False)
if m.volume<0: PF=PF[:,::-1]; m=trimesh.Trimesh(PV,PF,process=False)
print('vol',m.volume)
N=m.vertex_normals
ids=np.where(used)[0]; tree=cKDTree(V[ids])
dist,nn=tree.query(PV,k=8)
uv=uvV[ids[nn]]
px=np.clip((uv[...,0]*4096).astype(int),0,4095); py=np.clip(((1-uv[...,1])*4096).astype(int),0,4095)
ca=np.median(A[py,px],axis=1); cm=np.median(M[py,px],axis=1)
off=PV-N*0.0015
np.savez(f'data/{pref}_proxybake.npz',V=off,F=PF,ca=ca,cm=cm,dist=dist[:,0])
print('far frac >5mm',(dist[:,0]>0.005).mean())
