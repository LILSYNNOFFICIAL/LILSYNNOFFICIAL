import numpy as np, sys
from PIL import Image, ImageDraw
d=np.load(sys.argv[1]); uv=d['uv']; S=1024; im=Image.new('RGB',(S,S)); dr=ImageDraw.Draw(im)
co=d['co']; vi=d['vi']; dens=[]
for s,t in zip(d['ls'],d['lt']):
    pts=[(uv[l][0]*S,(1-uv[l][1])*S) for l in range(s,s+t)]; dr.polygon(pts,outline=(200,200,200))
    if t>=3:
        a=uv[s+1]-uv[s]; b=uv[s+2]-uv[s]; A=abs(a[0]*b[1]-a[1]*b[0])/2
        p=co[vi[s:s+3]]; W=np.linalg.norm(np.cross(p[1]-p[0],p[2]-p[0]))/2
        if W>0: dens.append(np.sqrt(A/W)*4096)
im.save(sys.argv[2]); dens=np.array(dens)
print('UV used frac(approx)', 'texel density px/m pct10/50/90', np.percentile(dens,[10,50,90]).round(0))
