import bpy, sys, json, math
from mathutils import Matrix, Vector
sys.path.insert(0,'/workspace/work/rth-retopo/scripts'); import rlib
argv=sys.argv[sys.argv.index('--')+1:]; pref,out,cfg=argv[0],argv[1],json.loads(argv[2])
rig=bpy.data.objects[pref+'_RIG']; P='mixamorig:'
def rotw(name,axis,deg):
    pb=rig.pose.bones[P+name]; bpy.context.view_layer.update()
    M=rig.matrix_world@pb.matrix; h=M.translation.copy()
    R=Matrix.Translation(h)@Matrix.Rotation(math.radians(deg),4,Vector(axis).normalized())@Matrix.Translation(-h)
    pb.matrix=rig.matrix_world.inverted()@(R@M); bpy.context.view_layer.update()
def dirb(name):
    pb=rig.pose.bones[P+name]; return (pb.tail-pb.head).normalized()
for o in bpy.context.scene.objects:
    if o.type=='MESH': o.hide_render = o.name!=pref+'_GAME'
cam=rlib.setup(res=cfg.get('res',800),samples=cfg.get('samples',16))
for pose in cfg['poses']:
    for pb in rig.pose.bones: pb.matrix_basis=Matrix()
    bpy.context.view_layer.update()
    for name,ax,deg in pose['ops']:
        if ax=='flex_arm':  # rotate so bone swings toward front (-Y)
            d=dirb(name); a=d.cross(Vector((0,-1,0))); rotw(name,a,deg)
        else: rotw(name,ax,deg)
    for v in pose['views']:
        n,yaw,tx,ty,tz,span=v[:6]; elev=v[6] if len(v)>6 else 0.08
        rlib.shoot(cam,f"{out}_{pose['name']}_{n}.png",yaw,(tx,ty,tz),span,elev)
