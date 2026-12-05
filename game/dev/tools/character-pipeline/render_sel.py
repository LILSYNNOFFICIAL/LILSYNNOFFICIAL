# render with only listed objects visible; optional clay
import bpy, sys, json
sys.path.insert(0,'/workspace/work/rth-retopo/scripts'); import rlib
argv=sys.argv[sys.argv.index('--')+1:]; cfg=json.loads(argv[0])
for o in bpy.data.objects:
    if o.name not in bpy.context.scene.objects: bpy.context.scene.collection.objects.link(o)
for o in bpy.context.scene.objects:
    if o.type=='MESH': o.hide_render = o.name not in cfg['show']
if cfg.get('clay'):
    cm=bpy.data.materials.new('CLAY'); cm.use_nodes=True; cm.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.5,0.5,0.52,1)
    for n in cfg['show']:
        o=bpy.data.objects[n]; o.data.materials.clear(); o.data.materials.append(cm)
if cfg.get('pose'):
    for o in bpy.context.scene.objects:
        if o.type=='ARMATURE': o.data.pose_position='POSE'
cam=rlib.setup(res=cfg.get('res',1000),samples=cfg.get('samples',24))
for v in cfg['views']:
    name,yaw,tx,ty,tz,span=v[:6]; elev=v[6] if len(v)>6 else 0.08
    rlib.shoot(cam,cfg['out']+'_'+name+'.png',yaw,(tx,ty,tz),span,elev)
