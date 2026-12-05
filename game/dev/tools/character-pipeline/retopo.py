import bpy, sys, time, bmesh
argv=sys.argv[sys.argv.index('--')+1:]; inb,outb,dec_tris,qf_faces=argv[0],argv[1],int(argv[2]),int(argv[3])
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(inb) as (src,dst): dst.objects=[n for n in src.objects if n=='PROXY']
ob=dst.objects[0]; bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob; ob.select_set(True)
t=time.time()
n=len(ob.data.polygons); m=ob.modifiers.new('d','DECIMATE'); m.ratio=dec_tris/n; m.use_collapse_triangulate=True
bpy.ops.object.modifier_apply(modifier='d'); print('decimated',len(ob.data.polygons),time.time()-t,flush=True)
bpy.ops.object.quadriflow_remesh(use_mesh_symmetry=False,use_preserve_sharp=False,use_preserve_boundary=False,preserve_attributes=False,smooth_normals=False,mode='FACES',target_faces=qf_faces,seed=0)
print('quadriflow',len(ob.data.polygons),time.time()-t,flush=True)
ob.name='LOW'; ob.data.name='LOW'
bpy.ops.wm.save_as_mainfile(filepath=outb)
