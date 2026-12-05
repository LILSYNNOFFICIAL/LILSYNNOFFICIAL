import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS=None
d=np.load('data/L_hi.npz'); v=d['v']; f=d['f']; uv=d['uv'].reshape(-1,3,2)
A=np.asarray(Image.open('tex/L_src_albedo.png').convert('RGB')).astype(np.float32)/255
c=uv.mean(1); px=np.clip((c[:,0]*4096).astype(int),0,4095); py=np.clip(((1-c[:,1])*4096).astype(int),0,4095)
col=A[py,px]; cen=v[f].mean(1)
z=cen[:,2]; ax=np.abs(cen[:,0])
for nm,m in (('glove',(z>-0.12)&(z<-0.03)&(ax>0.23)),('jeans',(z>-0.12)&(z<-0.03)&(ax<0.15)&(ax>0.08)),('belt?',(z>-0.03)&(z<0.03)&(ax<0.18)&(ax>0.1))):
    cc=col[m]; L=cc.mean(1); bl=cc[:,2]-cc[:,0]
    print(nm,m.sum(),'L pct',np.percentile(L,[5,50,95]).round(3),'blue-red pct',np.percentile(bl,[5,50,95]).round(3))
np.save('data/L_tricol.npy',col)
