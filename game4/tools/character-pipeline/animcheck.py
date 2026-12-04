# args: blend outprefix json[[action,frame,[views...]],...] ; views: name,yaw,elev,(cx,cz,span) relative to bbox
import bpy, sys, json, math
from mathutils import Vector
sys.path.insert(0,'/workspace/work/rth-retopo/scripts'); import rlib
argv=sys.argv[sys.argv.index('--')+1:]; out=argv[0]; shots=json.loads(argv[1]); res=int(argv[2]) if len(argv)>2 else 700
sc=bpy.context.scene
rig=[o for o in sc.objects if o.type=='ARMATURE'][0]
meshes=[o for o in sc.objects if o.type=='MESH']
for o in meshes:
    if 'LOD1' in o.name: o.hide_render=True
ad=rig.animation_data
for t in ad.nla_tracks: t.mute=True
bb=[]
for o in meshes:
    if not o.hide_render: bb+= [o.matrix_world@Vector(c) for c in o.bound_box]
zmin=min(v.z for v in bb); zmax=max(v.z for v in bb); H=zmax-zmin
cam=rlib.setup(H=H,res=res,samples=20,zmin=zmin)
for act,fr,views in shots:
    ad.action=bpy.data.actions[act]; sc.frame_set(fr)
    for n,yaw,elev,cz,span in views:
        rlib.shoot(cam,f'{out}_{act}{fr}_{n}.png',yaw,(0,0,zmin+cz*H),span*H,elev)
