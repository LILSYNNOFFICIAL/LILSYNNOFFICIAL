import bpy, sys
argv=sys.argv[sys.argv.index('--')+1:]; hib,outb,vox,obn=argv[0],argv[1],float(argv[2]),argv[3]
bpy.ops.wm.open_mainfile(filepath=hib)
src=bpy.data.objects[obn]
px=src.copy(); px.data=src.data.copy(); px.name='PROXY'; bpy.context.scene.collection.objects.link(px)
px.data.materials.clear()
m=px.modifiers.new('vr','REMESH'); m.mode='VOXEL'; m.voxel_size=vox
bpy.context.view_layer.objects.active=px; px.select_set(True)
bpy.ops.object.modifier_apply(modifier='vr')
print('PROXY',len(px.data.polygons))
bpy.data.libraries.write(outb,{px},fake_user=True)
