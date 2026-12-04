import bpy, sys, json
sys.path.insert(0,'/workspace/work/rth-retopo/scripts'); import rlib
argv=sys.argv[sys.argv.index('--')+1:]; glb,out,dz,views=argv[0],argv[1],float(argv[2]),json.loads(argv[3])
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
for o in bpy.context.scene.objects:
    if o.parent is None: o.location.z+=dz
for o in bpy.context.scene.objects:
    if o.type=='ARMATURE' and o.animation_data: o.animation_data.action=None
    if o.type=='ARMATURE': o.data.pose_position='REST'
cam=rlib.setup(res=900,samples=24)
for v in views:
    name,yaw,tx,ty,tz,span=v[:6]; elev=v[6] if len(v)>6 else 0.08
    rlib.shoot(cam,out+'_'+name+'.png',yaw,(tx,ty,tz),span,elev)
