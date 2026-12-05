import bpy, sys, numpy as np, json
argv=sys.argv[sys.argv.index('--')+1:]; glb,out=argv
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
ms=[o for o in bpy.context.scene.objects if o.type=='MESH']
print('OBJS',[(o.name,o.type,tuple(o.matrix_world.to_scale())) for o in bpy.context.scene.objects])
o=ms[0]; me=o.data
mw=np.array(o.matrix_world)
v=np.zeros(len(me.vertices)*3,np.float32); me.vertices.foreach_get('co',v); v=v.reshape(-1,3)
v=(np.c_[v,np.ones(len(v))]@mw.T)[:,:3]
f=np.zeros(len(me.polygons)*3,np.int32); me.polygons.foreach_get('vertices',f); f=f.reshape(-1,3)
uv=np.zeros(len(me.loops)*2,np.float32); me.uv_layers[0].data.foreach_get('uv',uv)
np.savez(out,v=v,f=f,uv=uv.reshape(-1,2))
mat=o.active_material
for n in mat.node_tree.nodes:
    if n.type=='TEX_IMAGE': print('IMG',n.image.name,n.image.size[:], [l.to_socket.name for l in n.outputs[0].links]+[l.to_socket.name for l in n.outputs[1].links])
    print('NODE',n.type,n.name)
