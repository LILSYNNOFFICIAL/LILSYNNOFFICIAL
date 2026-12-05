import bpy, sys, json
sys.path.insert(0,'/workspace/work/rth-retopo/scripts'); import rlib
argv=sys.argv[sys.argv.index('--')+1:]; cfg=json.loads(argv[0])
for o in bpy.data.objects:
    if o.name not in bpy.context.scene.objects: bpy.context.scene.collection.objects.link(o)
ob=bpy.data.objects[cfg.get('obj','LOW')]
for o in bpy.context.scene.objects:
    if o.type=='MESH': o.hide_render = o!=ob
cm=bpy.data.materials.new('W'); cm.use_nodes=True; nt=cm.node_tree; b=nt.nodes['Principled BSDF']
w=nt.nodes.new('ShaderNodeWireframe'); w.use_pixel_size=True; w.inputs[0].default_value=0.6
mx=nt.nodes.new('ShaderNodeMixRGB'); mx.inputs[1].default_value=(0.55,0.55,0.57,1); mx.inputs[2].default_value=(0.05,0.05,0.08,1)
nt.links.new(w.outputs[0],mx.inputs[0]); nt.links.new(mx.outputs[0],b.inputs['Base Color'])
ob.data.materials.clear(); ob.data.materials.append(cm)
for p in ob.data.polygons: p.use_smooth=True
cam=rlib.setup(res=cfg.get('res',1000),samples=cfg.get('samples',12))
for v in cfg['views']:
    name,yaw,tx,ty,tz,span=v[:6]; elev=v[6] if len(v)>6 else 0.08
    rlib.shoot(cam,cfg['out']+'_'+name+'.png',yaw,(tx,ty,tz),span,elev)
