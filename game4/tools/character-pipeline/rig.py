# args: gameblend joints.json pref outblend
import bpy, sys, json
from mathutils import Vector
argv=sys.argv[sys.argv.index('--')+1:]; gb,jf,pref,outb=argv
bpy.ops.wm.open_mainfile(filepath=gb)
J={k:Vector(v) for k,v in json.load(open(jf)).items()}
ob=bpy.data.objects[pref+'_GAME']
arm=bpy.data.armatures.new(pref+'_RIG'); rig=bpy.data.objects.new(pref+'_RIG',arm); bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT')
P='mixamorig:'
def bone(name,head,tail,parent=None,conn=False):
    b=arm.edit_bones.new(P+name); b.head=head; b.tail=tail
    if parent: b.parent=arm.edit_bones[P+parent]; b.use_connect=conn
    return b
bone('Hips',J['Hips'],J['Spine'])
bone('Spine',J['Spine'],J['Spine1'],'Hips',True)
bone('Spine1',J['Spine1'],J['Spine2'],'Spine',True)
bone('Spine2',J['Spine2'],J['Neck'],'Spine1',True)
bone('Neck',J['Neck'],J['Head'],'Spine2',True)
bone('Head',J['Head'],J['HeadTop_End'],'Neck',True)
for s in ('Left','Right'):
    bone(s+'Shoulder',J[s+'Shoulder'],J[s+'Arm'],'Spine2')
    bone(s+'Arm',J[s+'Arm'],J[s+'ForeArm'],s+'Shoulder',True)
    bone(s+'ForeArm',J[s+'ForeArm'],J[s+'Hand'],s+'Arm',True)
    bone(s+'Hand',J[s+'Hand'],J[s+'HandEnd'],s+'ForeArm',True)
    bone(s+'UpLeg',J[s+'UpLeg'],J[s+'Leg'],'Hips')
    bone(s+'Leg',J[s+'Leg'],J[s+'Foot'],s+'UpLeg',True)
    bone(s+'Foot',J[s+'Foot'],J[s+'ToeBase'],s+'Leg',True)
    bone(s+'ToeBase',J[s+'ToeBase'],J[s+'Toe_End'],s+'Foot',True)
# rolls: z axis pointing forward(-Y) for limbs/spine -> consistent bend axis X
for b in arm.edit_bones:
    b.align_roll(Vector((0,-1,0)) if 'Arm' not in b.name and 'Hand' not in b.name and 'Shoulder' not in b.name else Vector((0,0,1)))
bpy.ops.object.mode_set(mode='OBJECT')
for o in bpy.context.scene.objects: o.select_set(False)
ob.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
vg_empty=[g.name for g in ob.vertex_groups if not any(g.index in [x.group for x in v.groups] for v in ob.data.vertices[:1])]
print('groups',len(ob.vertex_groups))
# check unweighted verts
un=sum(1 for v in ob.data.vertices if not v.groups)
print('UNWEIGHTED',un)
bpy.ops.wm.save_as_mainfile(filepath=outb)
