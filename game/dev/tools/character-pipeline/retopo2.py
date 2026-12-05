# args: proxyblend posednpz outblend qf_faces pref  -> LOW object with UVs
import bpy, sys, time, bmesh, numpy as np, json
from mathutils import kdtree, Vector
argv=sys.argv[sys.argv.index('--')+1:]; inb,npz,outb,qf,pref=argv[0],argv[1],argv[2],int(argv[3]),argv[4]
cfg=json.loads(argv[5]) if len(argv)>5 else {}
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
with bpy.data.libraries.load(inb) as (src,dst): dst.objects=[n for n in src.objects if n=='PROXY']
px=dst.objects[0]; sc.collection.objects.link(px)
t=time.time()
low=px.copy(); low.data=px.data.copy(); sc.collection.objects.link(low); low.name='LOW'; low.data.name='LOW'
bpy.context.view_layer.objects.active=low
for o in sc.objects: o.select_set(o==low)
QEM=cfg.get('mode')=='qem'
if QEM:
    import numpy as _np
    co=_np.zeros(len(low.data.vertices)*3); low.data.vertices.foreach_get('co',co); co=co.reshape(-1,3)
    w=_np.zeros(len(co))
    for (jx,jy,jz,r) in cfg['protect']:
        dd=_np.linalg.norm(co-_np.array([jx,jy,jz]),axis=1); w=_np.maximum(w,_np.clip(1-dd/r,0,1)**0.5)
    vg=low.vertex_groups.new(name='protect')
    for i in _np.nonzero(w>0.01)[0]: vg.add([int(i)],float(w[i]),'REPLACE')
    n=len(low.data.polygons); m=low.modifiers.new('d','DECIMATE'); m.ratio=qf/n; m.vertex_group='protect'; m.vertex_group_factor=cfg.get('vgf',8.0); m.invert_vertex_group=True; m.use_collapse_triangulate=True
    bpy.ops.object.modifier_apply(modifier='d')
    low.vertex_groups.clear()
else:
  n=len(low.data.polygons); m=low.modifiers.new('d','DECIMATE'); m.ratio=cfg.get('dec',250000)/n
  bpy.ops.object.modifier_apply(modifier='d')
  bpy.ops.object.quadriflow_remesh(use_mesh_symmetry=False,use_preserve_sharp=False,use_preserve_boundary=False,preserve_attributes=False,smooth_normals=False,mode='FACES',target_faces=qf,seed=cfg.get('seed',0))
print('quadriflow',len(low.data.polygons),time.time()-t,flush=True)
# region masks from posed hi
d=np.load(npz); PV=d['V']; VR=d['Vrest']; ISA=d['isarm']
step=max(1,len(PV)//400000); ids=np.arange(0,len(PV),step)
kd=kdtree.KDTree(len(ids))
for i,k in enumerate(ids): kd.insert(PV[k],i)
kd.balance()
me=low.data
def region(c):
    _,i,_=kd.find(c); k=ids[i]; r=VR[k]
    exec_=cfg.get('regions',[])
    for R in exec_:
        if eval(R,{'x':r[0],'y':r[1],'z':r[2],'arm':bool(ISA[k]),'abs':abs}): return True
    return False
bm=bmesh.new(); bm.from_mesh(me)
sel=[] if QEM else [f for f in bm.faces if region(f.calc_center_median())]
print('subdiv faces',len(sel),flush=True)
edges=set(e for f in sel for e in f.edges)
if edges: bmesh.ops.subdivide_edges(bm,edges=list(edges),cuts=1,use_grid_fill=True,smooth=0.0)
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
bm.to_mesh(me); bm.free()
if not QEM:
    sw=low.modifiers.new('sw','SHRINKWRAP'); sw.target=px; sw.wrap_method='NEAREST_SURFACEPOINT'
    bpy.ops.object.modifier_apply(modifier='sw')
for p in me.polygons: p.use_smooth=True
tris=sum(len(p.vertices)-2 for p in me.polygons)
print('LOW faces',len(me.polygons),'tris',tris,time.time()-t,flush=True)
# UV
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=1.15,island_margin=0.002,area_weight=0.0,correct_aspect=True,scale_to_bounds=False)
bpy.ops.object.mode_set(mode='OBJECT')
# texel priority: scale islands of priority region
pri=cfg.get('priority',[])
if pri:
    bm=bmesh.new(); bm.from_mesh(me); uvl=bm.loops.layers.uv.active
    bm.faces.ensure_lookup_table()
    # islands via uv connectivity
    import collections
    parent=list(range(len(bm.faces)))
    def fnd(a):
        while parent[a]!=a: parent[a]=parent[parent[a]]; a=parent[a]
        return a
    for e in bm.edges:
        if len(e.link_faces)==2:
            f1,f2=e.link_faces; ok=True
            for v in e.verts:
                u1=[l[uvl].uv for l in f1.loops if l.vert==v][0]; u2=[l[uvl].uv for l in f2.loops if l.vert==v][0]
                if (u1-u2).length>1e-6: ok=False
            if ok: parent[fnd(f1.index)]=fnd(f2.index)
    isl=collections.defaultdict(list)
    for f in bm.faces: isl[fnd(f.index)].append(f)
    for R in pri:
        expr,fac=R
        for k,fs in isl.items():
            hit=sum(1 for f in fs if region_expr(f) ) if False else None
    # scale islands whose faces' centers satisfy any priority expr (majority)
    nsc=0
    for k,fs in isl.items():
        best=1.0
        for expr,fac in pri:
            cnt=0
            for f in fs:
                _,i,_=kd.find(f.calc_center_median()); r=VR[ids[i]]
                if eval(expr,{'x':r[0],'y':r[1],'z':r[2],'arm':bool(ISA[ids[i]]),'abs':abs}): cnt+=1
            if cnt>len(fs)*0.5: best=max(best,fac)
        if best>1:
            nsc+=1; uvs=[l[uvl].uv for f in fs for l in f.loops]; c=sum((u.copy() for u in uvs),Vector((0,0)))/len(uvs)
            for f in fs:
                for l in f.loops: l[uvl].uv=c+(l[uvl].uv-c)*best
    bm.to_mesh(me); bm.free(); print('scaled islands',nsc)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.pack_islands(udim_source='CLOSEST_UDIM',rotate=True,margin_method='FRACTION',margin=0.003,shape_method='CONCAVE',scale=True)
bpy.ops.object.mode_set(mode='OBJECT')
bpy.data.objects.remove(px)
bpy.ops.wm.save_as_mainfile(filepath=outb)
print('SAVED',time.time()-t)
