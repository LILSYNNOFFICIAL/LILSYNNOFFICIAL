import bpy, sys
argv=sys.argv[sys.argv.index('--')+1:]; lowb,pref,outb=argv
bpy.ops.wm.read_factory_settings(use_empty=True)
with bpy.data.libraries.load(lowb) as (src,dst): dst.objects=['LOW']
ob=dst.objects[0]; bpy.context.scene.collection.objects.link(ob); ob.name=pref+'_GAME'; ob.data.name=pref+'_GAME'
for u in list(ob.data.uv_layers):
    if u.name=='Q': ob.data.uv_layers.remove(u)
m=bpy.data.materials.new(pref+'_MAT'); m.use_nodes=True; nt=m.node_tree; b=nt.nodes['Principled BSDF']
def tex(name,cs):
    n=nt.nodes.new('ShaderNodeTexImage'); n.image=bpy.data.images.load(f'/workspace/work/rth-retopo/tex/{pref}_game_{name}.png'); n.image.colorspace_settings.name=cs; return n
a=tex('albedo','sRGB'); nt.links.new(a.outputs[0],b.inputs['Base Color'])
o=tex('orm','Non-Color'); s=nt.nodes.new('ShaderNodeSeparateColor'); nt.links.new(o.outputs[0],s.inputs[0])
nt.links.new(s.outputs['Green'],b.inputs['Roughness']); nt.links.new(s.outputs['Blue'],b.inputs['Metallic'])
n=tex('normal','Non-Color'); nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(n.outputs[0],nm.inputs['Color']); nt.links.new(nm.outputs[0],b.inputs['Normal'])
ob.data.materials.clear(); ob.data.materials.append(m)
bpy.ops.wm.save_as_mainfile(filepath=outb)
print('GAME',len(ob.data.polygons))
