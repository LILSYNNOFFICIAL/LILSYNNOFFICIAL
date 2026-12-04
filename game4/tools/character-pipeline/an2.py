import numpy as np, trimesh, sys
n=sys.argv[1]
d=np.load(f'data/{n}_weld.npz'); m=trimesh.Trimesh(d['V'],d['F'],process=False)
for z in np.arange(-0.2,0.75,0.05):
    s=m.section(plane_origin=[0,0,z],plane_normal=[0,0,1])
    if s is None: continue
    p,_=s.to_planar(to_2D=np.array([[1,0,0,0],[0,1,0,0],[0,0,1,-z],[0,0,0,1]]))
    polys=p.polygons_full
    desc=sorted([(round(pg.bounds[0],3),round(pg.bounds[2],3),round(pg.area*1e4,1)) for pg in polys])
    print(round(z,2), desc)
