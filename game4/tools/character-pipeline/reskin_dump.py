import bpy, sys, numpy as np
argv=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=argv[0])
me_o=[o for o in bpy.data.objects if o.type=='MESH' and o.vertex_groups][0]
rig=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
me=me_o.data
n=len(me.vertices); names=[g.name for g in me_o.vertex_groups]
W=np.zeros((n,len(names)),np.float32)
for v in me.vertices:
    for g in v.groups: W[v.index,g.group]=g.weight
co=np.array([v.co[:] for v in me.vertices],np.float32)
F=np.array([p.vertices[:] for p in me.polygons],np.int32)
bones=[b.name for b in rig.data.bones]
heads=np.array([b.head_local[:] for b in rig.data.bones]); tails=np.array([b.tail_local[:] for b in rig.data.bones])
par=[ (bones.index(b.parent.name) if b.parent else -1) for b in rig.data.bones]
uv=np.zeros((n,2),np.float32); nr=np.zeros((n,3),np.float32)
ul=me.uv_layers[0].data
for l in me.loops:
    uv[l.vertex_index]=ul[l.index].uv; nr[l.vertex_index]=l.normal
print('uvlayers',len(me.uv_layers),'mat',[m.name for m in me.materials])
np.savez(argv[1],uv=uv,nr=nr,W=W,co=co,F=F,names=np.array(names),bones=np.array(bones),heads=heads,tails=tails,par=np.array(par),mw=np.array(me_o.matrix_world))
print('saved',n,len(F))
