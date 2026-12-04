# Build relaxed (arms-down) animation clips on an A-pose-bound rig. A-pose stays the bind pose.
# args: mode(girl|lil) input outglb outblend [render_prefix]
import bpy, sys, math, json, os
from mathutils import Matrix, Vector, Quaternion
argv=sys.argv[sys.argv.index('--')+1:]; mode,inp,outglb,outblend=argv[:4]; rpref=argv[4] if len(argv)>4 else None
sys.path.insert(0,'/workspace/work/rth-retopo/scripts')
if mode=='girl':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=inp)
    rig=[o for o in bpy.context.scene.objects if o.type=='ARMATURE'][0]
    ad=rig.animation_data
    if ad:
        ad.action=None
        for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
    for a in list(bpy.data.actions): bpy.data.actions.remove(a)
    M=dict(hips='root',spine='spine',chest='chest',neck='neck',head='head')
    for s,S in (('L','L'),('R','R')):
        M.update({'up'+s:'upperarm'+S,'fore'+s:'forearm'+S,'hand'+s:'hand'+S,'thigh'+s:'thigh'+S,'shin'+s:'shin'+S,'foot'+s:'foot'+S})
    CFG=dict(out=13,fwd_arm=4,elbow=14,amp=0.75,leg=0.62)
else:
    bpy.ops.wm.open_mainfile(filepath=inp)
    rig=[o for o in bpy.context.scene.objects if o.type=='ARMATURE'][0]
    P='mixamorig:'
    M=dict(hips=P+'Hips',spine=P+'Spine1',chest=P+'Spine2',neck=P+'Neck',head=P+'Head')
    for s,S in (('L','Left'),('R','Right')):
        M.update({'up'+s:P+S+'Arm','fore'+s:P+S+'ForeArm','hand'+s:P+S+'Hand','thigh'+s:P+S+'UpLeg','shin'+s:P+S+'Leg','foot'+s:P+S+'Foot','sh'+s:P+S+'Shoulder'})
    CFG=dict(out=11,fwd_arm=4,elbow=16,amp=1.0,leg=1.0)
sc=bpy.context.scene; sc.render.fps=30
pb=rig.pose.bones
for b in pb: b.rotation_mode='QUATERNION'
def upd(): bpy.context.view_layer.update()
def reset():
    for b in pb: b.matrix_basis=Matrix()
    upd()
def wm(n): return rig.matrix_world@pb[M[n]].matrix
def head(n): return wm(n).translation.copy()
def bdir(n):
    m=wm(n); return (m.to_3x3()@Vector((0,1,0))).normalized()
def rotw(n,axis,deg,piv=None):
    b=pb[M[n]]; Mw=rig.matrix_world@b.matrix; h=Mw.translation.copy() if piv is None else piv
    R=Matrix.Translation(h)@Matrix.Rotation(math.radians(deg),4,Vector(axis).normalized())@Matrix.Translation(-h)
    b.matrix=rig.matrix_world.inverted()@(R@Mw); upd()
def rotq(n,q):
    b=pb[M[n]]; Mw=rig.matrix_world@b.matrix; h=Mw.translation.copy()
    R=Matrix.Translation(h)@q.to_matrix().to_4x4()@Matrix.Translation(-h)
    b.matrix=rig.matrix_world.inverted()@(R@Mw); upd()
reset()
# facing: foot direction
fv=(wm('footL').to_3x3()@Vector((0,1,0))); FWD=Vector((0,-1 if fv.y<0 else 1,0)) if abs(fv.y)>abs(fv.x) else Vector((1 if fv.x>0 else -1,0,0))
UP=Vector((0,0,1)); LAT=FWD.cross(UP).normalized()   # character's right? sign-agnostic use
H=(head('head')-head('footL')).z
sideL=1 if (head('upL')-head('hips')).dot(LAT)>0 else -1
SIDE={'L':sideL,'R':-sideL}
print('FWD',FWD,'H',round(H,3),'sideL',sideL,flush=True)
def swing(n,deg):  # rotate bone so its tail moves toward FWD (positive) — about lateral axis
    d=bdir(n); ax=d.cross(FWD)
    if ax.length<1e-4: ax=LAT
    rotw(n,ax,deg)
def roll(n,deg,piv=None): rotw(n,FWD,deg,piv)   # lean sideways
def yaw(n,deg): rotw(n,UP,deg)
def arms_down(s,out_deg,fwd_deg,elbow,swing_deg=0):
    d=bdir('up'+s); t=(LAT*SIDE[s]*math.sin(math.radians(out_deg))+FWD*math.sin(math.radians(fwd_deg))-UP*math.cos(math.radians(out_deg))).normalized()
    rotq('up'+s,d.rotation_difference(t))
    # twist so the inner elbow faces forward-ish: rotate about arm axis so forearm bends forward
    if swing_deg: swing('up'+s,swing_deg)
    swing('fore'+s,elbow)
    swing('hand'+s,6); roll('hand'+s,-SIDE[s]*4)
A=CFG['amp']; TAU=2*math.pi; R=math.radians
def base(t_breath=0.0, hip=0.0):
    # weight shift onto left leg: left hip up, right knee relaxed
    if hip:
        roll('hips',hip*SIDE['L']*-1)            # tilt pelvis: left side up
        roll('thighL',hip*SIDE['L']); roll('thighR',hip*SIDE['L'])  # keep legs vertical
        swing('thighR',3.0*abs(hip)/2.5); swing('shinR',-7.0*abs(hip)/2.5)
        roll('spine',hip*SIDE['L']*0.7)          # counter
def finish_arms(br=0.0,sw=(0,0),out_extra=0):
    for s,k in (('L',0),('R',1)):
        arms_down(s,CFG['out']+out_extra+br*0.6,CFG['fwd_arm'],CFG['elbow']+br*1.0,sw[k])
def bake(name,frames,fn):
    act=bpy.data.actions.new(name); rig.animation_data_create(); rig.animation_data.action=act
    for f in range(0,frames+1,2 if frames>40 else 1):
        reset(); fn(f/frames)
        for b in pb:
            b.keyframe_insert('rotation_quaternion',frame=f)
            if b.name==M['hips']: b.keyframe_insert('location',frame=f)
    # quaternion continuity + linear interp
    for fc in act.fcurves:
        for kp in fc.keyframe_points: kp.interpolation='LINEAR'
    tr=rig.animation_data.nla_tracks.new(); tr.name=name; tr.strips.new(name,0,act)
    rig.animation_data.action=None
    print('ACTION',name,frames,flush=True)
def idle(t):
    br=math.sin(TAU*t*1); sway=math.sin(TAU*t+0.6)
    pb[M['hips']].location=(0,0,0); upd()
    base(hip=2.6+0.5*sway)
    swing('chest',-0.8*br); swing('neck',0.5*br)
    roll('chest',0.4*sway)
    yaw('head',3.0*math.sin(TAU*t)); swing('head',-1.5+0.6*br)
    finish_arms(br=0.8*br,sw=(1.2*sway,-1.2*sway))
def gait(t,sw,knee,arm_sw,lean,bobk):
    s=math.sin(TAU*t); c=math.cos(TAU*t)
    b=pb[M['hips']]
    swing('spine',-lean); yaw('chest',5*s*A)
    L_=A*CFG['leg']
    swing('thighL',sw*s*L_); swing('thighR',-sw*s*L_)
    swing('shinL',-knee*max(0,c)*L_); swing('shinR',-knee*max(0,-c)*L_)
    for s_,k in (('L',-1),('R',1)):
        arms_down(s_,CFG['out']+2,CFG['fwd_arm'],CFG['elbow']+arm_sw*0.5+(8 if arm_sw>25 else 0),k*arm_sw*s*A)
    swing('head',lean*0.6)
def walk(t): gait(t,24,38,16,-2,1.0)
def run(t):  gait(t,40,70,36,-10,2.0)
def attack(t):
    k=math.sin(min(t/0.35,1)*math.pi/2) if t<0.35 else 1-((t-0.35)/0.65)**1.5
    yaw('chest',-22*k); swing('spine',-6*k)
    swing('thighL',12*k); swing('thighR',-10*k)
    finish_arms()
    swing('upR',75*k*A); swing('foreR',25*k*A)
bake('Idle',105,idle)      # 3.5 s @30fps
bake('Walk',36,walk)
bake('Run',22,run)
bake('Attack',30,attack)
for tr in rig.animation_data.nla_tracks: tr.mute=False
reset()
sc.frame_start=0; sc.frame_end=105
if outblend!='-': bpy.ops.wm.save_as_mainfile(filepath=outblend)
meshes=[o for o in sc.objects if o.type=='MESH']
for o in sc.objects: o.select_set(o in meshes or o==rig)
bpy.ops.export_scene.gltf(filepath=outglb,export_format='GLB',use_selection=True,export_skins=True,export_animations=True,export_animation_mode='NLA_TRACKS',
    export_tangents=(mode!='girl'),export_yup=True,export_image_format='AUTO',export_def_bones=(mode!='girl'),export_all_influences=False,export_optimize_animation_size=False)
print('EXPORTED',outglb,flush=True)
