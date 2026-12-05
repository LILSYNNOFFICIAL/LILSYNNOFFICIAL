import bpy, sys, numpy as np
argv=sys.argv[sys.argv.index('--')+1:]; inb,pref,outb,vox=argv[0],argv[1],argv[2],float(argv[3])
bpy.ops.wm.open_mainfile(filepath=inb)
for n in ('PROXY','PROXYBAKE'):
    if n in bpy.data.objects: bpy.data.objects.remove(bpy.data.objects[n])
d=np.load(f'data/{pref}_proxy.npz'); V=d['V']; F=d['F']
me=bpy.data.meshes.new('PROXY'); me.from_pydata(V.tolist(),[],F.tolist()); me.update()
ob=bpy.data.objects.new('PROXY',me); bpy.context.scene.collection.objects.link(ob)
mod=ob.modifiers.new('vr','REMESH'); mod.mode='VOXEL'; mod.voxel_size=vox; mod.use_smooth_shade=True
bpy.context.view_layer.objects.active=ob; ob.select_set(True)
bpy.ops.object.modifier_apply(modifier='vr')
print('PROXY',len(ob.data.vertices),len(ob.data.polygons))
bpy.data.libraries.write(outb.replace('.blend','_proxy.blend'),{ob},fake_user=True)
bpy.data.objects.remove(ob)
d=np.load(f'data/{pref}_proxybake.npz'); V=d['V']; F=d['F']
me=bpy.data.meshes.new('PROXYBAKE'); me.from_pydata(V.tolist(),[],F.tolist()); me.update()
me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
for nm,c in (('ALB',d['ca']),('MR',d['cm'])):
    ca=me.color_attributes.new(nm,'FLOAT_COLOR','POINT')
    ca.data.foreach_set('color',np.c_[c,np.ones(len(c))].astype(np.float32).ravel())
ob2=bpy.data.objects.new('PROXYBAKE',me); bpy.context.scene.collection.objects.link(ob2)
m=bpy.data.materials.new('PBMAT'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
a=nt.nodes.new('ShaderNodeVertexColor'); a.layer_name='ALB'; a.name='ALB'
r=nt.nodes.new('ShaderNodeVertexColor'); r.layer_name='MR'; r.name='MR'
# srgb->linear for albedo (stored srgb)
g=nt.nodes.new('ShaderNodeGamma'); g.inputs[1].default_value=2.2
nt.links.new(a.outputs[0],g.inputs[0]); nt.links.new(g.outputs[0],b.inputs['Base Color'])
sep=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(r.outputs[0],sep.inputs[0])
nt.links.new(sep.outputs['Green'],b.inputs['Roughness']); nt.links.new(sep.outputs['Blue'],b.inputs['Metallic'])
me.materials.append(m)
bpy.ops.wm.save_as_mainfile(filepath=outb)
