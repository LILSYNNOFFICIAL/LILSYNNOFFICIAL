import bpy, sys
argv=sys.argv[sys.argv.index('--')+1:]; rb,pref,name,lod1,outglb,outblend=argv[0],argv[1],argv[2],int(argv[3]),argv[4],argv[5]
bpy.ops.wm.open_mainfile(filepath=rb)
ob=bpy.data.objects[pref+'_GAME']; rig=bpy.data.objects[pref+'_RIG']
ob.name=name+'_LOD0'; ob.data.name=name+'_LOD0'; rig.name=name+'_Armature'
from mathutils import Matrix
import numpy as np
co=np.zeros(len(ob.data.vertices)*3); ob.data.vertices.foreach_get('co',co); zmin=co.reshape(-1,3)[:,2].min()
T=Matrix.Translation((0,0,-zmin)); ob.data.transform(T)
rig.data.transform(T)   # shift whole armature once (editing connected heads/tails one by one double-shifts)
for m in [m for m in ob.modifiers if m.type=='REMESH']: ob.modifiers.remove(m)
print('bones after shift',[ (b.name,tuple(round(x,3) for x in b.head_local)) for b in rig.data.bones[:8]])
for m in ob.data.materials: m.use_backface_culling=True
print('shifted feet to 0 by',-zmin)
l1=ob.copy(); l1.data=ob.data.copy(); bpy.context.scene.collection.objects.link(l1); l1.name=name+'_LOD1'; l1.data.name=name+'_LOD1'
tris=sum(len(p.vertices)-2 for p in l1.data.polygons)
dm=l1.modifiers.new('dec','DECIMATE'); dm.ratio=lod1/tris; dm.use_collapse_triangulate=True
bpy.context.view_layer.objects.active=l1
while l1.modifiers[0].name!='dec': bpy.ops.object.modifier_move_up(modifier='dec')
bpy.ops.object.modifier_apply(modifier='dec')
for o in (ob,l1): print('TRIS',o.name,sum(len(p.vertices)-2 for p in o.data.polygons),'verts',len(o.data.vertices))
for o in bpy.context.scene.objects: o.select_set(o in (ob,l1,rig))
bpy.ops.export_scene.gltf(filepath=outglb,export_format='GLB',use_selection=True,export_skins=True,export_tangents=True,export_animations=False,export_yup=True,export_image_format='AUTO',export_def_bones=True,export_all_influences=False)
bpy.ops.wm.save_as_mainfile(filepath=outblend)
print('EXPORTED')
