import bpy, sys, json
sys.path.insert(0,'/workspace/work/rth-retopo/scripts'); import rlib
argv=sys.argv[sys.argv.index('--')+1:]; cfg=json.loads(argv[0])
cam=rlib.setup(res=cfg.get('res',1000),samples=cfg.get('samples',24))
for v in cfg['views']:
    name,yaw,tx,ty,tz,span=v[:6]; elev=v[6] if len(v)>6 else 0.08
    rlib.shoot(cam,cfg['out']+'_'+name+'.png',yaw,(tx,ty,tz),span,elev)
