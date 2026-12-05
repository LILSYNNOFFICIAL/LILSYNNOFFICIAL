# build reposed high poly .blend: args glb npz outblend prefix
import bpy, sys, numpy as np
argv=sys.argv[sys.argv.index('--')+1:]; glb,npz,outb,pref=argv
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
src=[o for o in bpy.context.scene.objects if o.type=='MESH'][0]
mat=src.active_material; mat.name='ORIG'
for n in mat.node_tree.nodes:
    if n.type=='TEX_IMAGE':
        im=n.image; nm='albedo' if 'albedo' in im.name else 'mr'
        im.filepath_raw=f'//../tex/{pref}_src_{nm}.png'; im.file_format='PNG'
        im.save_render(bpy.path.abspath(f'/workspace/work/rth-retopo/tex/{pref}_src_{nm}.png')) if False else None
        im.filepath_raw=f'/workspace/work/rth-retopo/tex/{pref}_src_{nm}.png'; im.save()
for o in list(bpy.context.scene.objects): bpy.data.objects.remove(o)
d=np.load(npz); V=d['V']; F=d['F']; UV=d['UV']; mid=d['mat']
me=bpy.data.meshes.new(pref+'_HI')
me.vertices.add(len(V)); me.vertices.foreach_set('co',V.astype(np.float32).ravel())
me.loops.add(len(F)*3); me.loops.foreach_set('vertex_index',F.astype(np.int32).ravel())
me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,len(F)*3,3,dtype=np.int32)); me.polygons.foreach_set('loop_total',np.full(len(F),3,np.int32))
uvl=me.uv_layers.new(name='UVMap'); uvl.data.foreach_set('uv',UV.astype(np.float32).ravel())
me.polygons.foreach_set('material_index',mid.astype(np.int32))
me.update(calc_edges=True); me.validate()
me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
ob=bpy.data.objects.new(pref+'_HI',me); bpy.context.scene.collection.objects.link(ob)
me.materials.append(mat)
# fill material: mean albedo of original
alb=[n.image for n in mat.node_tree.nodes if n.type=='TEX_IMAGE' and 'albedo' in n.image.name][0]
fm=bpy.data.materials.new('FILL'); fm.use_nodes=True; b=fm.node_tree.nodes['Principled BSDF']
col=[float(x) for x in d['fillcol']] if 'fillcol' in d else [0.03,0.03,0.032]
b.inputs['Base Color'].default_value=(*col,1); b.inputs['Roughness'].default_value=float(d['fillrough']) if 'fillrough' in d else 0.85
me.materials.append(fm)
bpy.ops.wm.save_as_mainfile(filepath=outb)
print('SAVED',outb,len(V),len(F))
