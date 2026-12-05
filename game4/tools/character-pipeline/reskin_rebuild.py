# Blender (headless) stage: rebuild the skinned mesh from weights.py output, re-author Walk/Run (and optionally Idle)
# with correct knee/elbow directions, keep the other clips, export GLB (Draco).
# usage: blender -b -P rebuild.py -- in.glb weights.npz out.glb cfg
import bpy, sys, math, numpy as np
from mathutils import Matrix, Vector, Quaternion, Euler
argv = sys.argv[sys.argv.index('--') + 1:]
inglb, wnpz, outglb, cfg = argv[0], argv[1], argv[2], (argv[3] if len(argv) > 3 else 'synn')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=inglb)
rig = [o for o in bpy.data.objects if o.type == 'ARMATURE'][0]
old = [o for o in bpy.data.objects if o.type == 'MESH' and o.vertex_groups][0]
d = np.load(wnpz)
co, uv, nr, F, J, W = d['co'], d['uv'], d['nr'], d['F'], d['J'], d['W']
bones = [str(b) for b in d['bones']]

# ---------- mesh
me = bpy.data.meshes.new(old.data.name)
me.from_pydata(co.tolist(), [], F.tolist())
for m in old.data.materials: me.materials.append(m)
uvl = me.uv_layers.new(name=old.data.uv_layers[0].name)
li = np.zeros(len(me.loops), np.int32); me.loops.foreach_get('vertex_index', li)
uvl.data.foreach_set('uv', uv[li].ravel())
me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), bool))
me.validate(clean_customdata=False); me.update()
me.normals_split_custom_set_from_vertices([tuple(n) for n in nr])
ob = bpy.data.objects.new(old.name, me)
bpy.context.scene.collection.objects.link(ob)
ob.parent = rig; ob.matrix_parent_inverse = old.matrix_parent_inverse.copy(); ob.matrix_basis = old.matrix_basis.copy()
for b in bones: ob.vertex_groups.new(name=b)
Wq = np.round(W * 1000).astype(int)
for k in range(4):
    for bi in np.unique(J[:, k]):
        sel = (J[:, k] == bi) & (Wq[:, k] > 0)
        if not sel.any(): continue
        idx = np.where(sel)[0]; ws = Wq[sel, k]
        for wv in np.unique(ws):
            ob.vertex_groups[bones[bi]].add(idx[ws == wv].tolist(), wv / 1000.0, 'REPLACE' if k == 0 else 'ADD')
mod = ob.modifiers.new('Armature', 'ARMATURE'); mod.object = rig
oname, dname = old.name, old.data.name
for o in list(bpy.data.objects):
    if o.type == 'MESH' and o is not ob: bpy.data.objects.remove(o, do_unlink=True)
ob.name = oname; me.name = dname
print('mesh rebuilt', len(me.vertices), len(me.polygons))

# ---------- animation authoring
def periodic(keys, p):
    """Catmull-Rom through (phase,value) keys on a periodic [0,1) domain."""
    ks = sorted(keys); n = len(ks); p %= 1.0
    for i in range(n):
        a = ks[i]; b = ks[(i + 1) % n]; pb = b[0] + (1 if i == n - 1 else 0)
        if a[0] <= p < pb or (i == n - 1 and p < ks[0][0]):
            pp = p if p >= a[0] else p + 1
            t = (pp - a[0]) / (pb - a[0])
            p0 = ks[(i - 1) % n][1]; p1 = a[1]; p2 = b[1]; p3 = ks[(i + 2) % n][1]
            return 0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t ** 3)
    return ks[0][1]

def rot(pitch=0, yaw=0, roll=0):
    """armature-space rotation: pitch about +X, yaw about +Z, roll about +Y (degrees)"""
    return (Matrix.Rotation(math.radians(yaw), 4, 'Z') @ Matrix.Rotation(math.radians(pitch), 4, 'X') @ Matrix.Rotation(math.radians(roll), 4, 'Y'))

def bake(action_name, nframes, posefn, loop=True):
    act = bpy.data.actions.get(action_name)
    if act: bpy.data.actions.remove(act)
    act = bpy.data.actions.new(action_name); act.use_fake_user = True
    rig.animation_data_create(); rig.animation_data.action = act
    order = []
    def walk(b):
        order.append(b); [walk(c) for c in b.children]
    for b in rig.data.bones:
        if b.parent is None: walk(b)
    prevq = {}
    for f in range(nframes + 1):
        p = f / nframes
        Q, off = posefn(p)
        delta = {}; posed = {}
        for b in order:
            rest = b.matrix_local
            dq = Q.get(b.name, Matrix.Identity(4))
            if b.parent:
                Dp = delta[b.parent.name]; Pp = posed[b.parent.name]
                head = Pp @ b.parent.matrix_local.inverted() @ rest.translation
            else:
                Dp = Matrix.Identity(4); head = rest.translation + Vector(off)
            Dw = Dp @ dq
            Rw = Dw.to_3x3() @ rest.to_3x3()
            M = Matrix.Translation(head) @ Rw.to_4x4()
            delta[b.name] = Dw; posed[b.name] = M
            if b.parent: basis = (b.parent.matrix_local.inverted() @ rest).inverted() @ posed[b.parent.name].inverted() @ M
            else: basis = rest.inverted() @ M
            pb = rig.pose.bones[b.name]
            loc, q, sc = basis.decompose()
            if b.name in prevq and prevq[b.name].dot(q) < 0: q.negate()
            prevq[b.name] = q.copy()
            pb.rotation_mode = 'QUATERNION'; pb.location = loc; pb.rotation_quaternion = q; pb.scale = (1, 1, 1)
            for path in ('location', 'rotation_quaternion', 'scale'): pb.keyframe_insert(path, frame=f)
    for fc in act.fcurves:
        for kp in fc.keyframe_points: kp.interpolation = 'LINEAR'
    return act

FW = lambda a: -a   # forward swing of a down-pointing limb = negative pitch

def gait(spec):
    def posefn(p):
        Q = {}
        for s, ph, sg in (('L', 0.0, 1), ('R', 0.5, -1)):
            q = (p + ph) % 1
            th = periodic(spec['thigh'], q); kn = periodic(spec['knee'], q); fw = periodic(spec['footw'], q)
            fp = fw + th - kn                     # local foot pitch so world foot pitch = fw
            Q['thigh' + s] = rot(pitch=FW(th), roll=-sg * spec.get('thighIn', 0))
            Q['shin' + s] = rot(pitch=kn)
            Q['foot' + s] = rot(pitch=fp)
            qa = (p + ph + 0.5) % 1               # arm opposite to same-side leg
            arm = spec['arm0'] + spec['armA'] * math.cos(2 * math.pi * qa)
            el = spec['el0'] + spec['elA'] * math.cos(2 * math.pi * qa)
            Q['upperarm' + s] = rot(pitch=FW(arm), roll=-sg * spec['abd'])
            Q['forearm' + s] = rot(pitch=-el)
            Q['hand' + s] = rot(pitch=-spec.get('wrist', 0))
        c = math.cos(2 * math.pi * p)
        Q['root'] = rot(yaw=-spec['hipYaw'] * c, roll=spec['hipRoll'] * math.sin(2 * math.pi * p))
        Q['spine'] = rot(pitch=spec['lean'] * 0.5)
        Q['chest'] = rot(pitch=spec['lean'] * 0.5, yaw=spec['chestYaw'] * c)
        Q['neck'] = rot(pitch=-spec['lean'] * 0.5)
        Q['head'] = rot(pitch=-spec['lean'] * 0.4, yaw=-spec['chestYaw'] * 0.5 * c)
        z = spec['bobZ'] * math.cos(4 * math.pi * (p - spec['bobPh'])) + spec['bobOff']
        return Q, (0, 0, z)
    return posefn

RUN = dict(
    thigh=[(0.0, 30), (0.12, 8), (0.32, -30), (0.45, -12), (0.6, 22), (0.75, 45), (0.9, 40)],
    knee=[(0.0, 15), (0.12, 38), (0.32, 18), (0.45, 75), (0.6, 105), (0.75, 75), (0.9, 25)],
    footw=[(0.0, -12), (0.12, 0), (0.25, 8), (0.36, 38), (0.5, 30), (0.7, 10), (0.9, -8)],
    arm0=0, armA=32, el0=70, elA=14, abd=9, wrist=8,
    hipYaw=7, hipRoll=2.5, chestYaw=12, lean=10,
    bobZ=0.018, bobPh=0.37, bobOff=-0.012)
WALK = dict(
    thigh=[(0.0, 22), (0.2, 8), (0.45, -15), (0.6, -12), (0.75, 10), (0.88, 25)],
    knee=[(0.0, 4), (0.12, 16), (0.35, 6), (0.55, 35), (0.7, 60), (0.85, 22), (0.95, 5)],
    footw=[(0.0, -15), (0.1, 0), (0.4, 2), (0.55, 28), (0.7, 12), (0.9, -10)],
    arm0=0, armA=18, el0=14, elA=10, abd=6, wrist=4,
    hipYaw=4, hipRoll=1.5, chestYaw=6, lean=3,
    bobZ=0.01, bobPh=0.25, bobOff=-0.006)

# map clip names: importer names actions <clip>_<armature>
acts = {a.name.split('_')[0]: a for a in bpy.data.actions}
print('actions in', list(acts))
nf = {k: int(round(a.frame_range[1])) for k, a in acts.items()}
for a in list(bpy.data.actions):
    if a.name.split('_')[0] in ('Walk', 'Run'): bpy.data.actions.remove(a)
bake('Run', nf.get('Run', 20), gait(RUN))
bake('Walk', nf.get('Walk', 32), gait(WALK))
for a in bpy.data.actions:
    base = a.name.split('_')[0]
    a.name = base; a.use_fake_user = True
# NLA: one muted track per action so the exporter (ACTIONS mode) emits every clip
ad = rig.animation_data
for t in list(ad.nla_tracks): ad.nla_tracks.remove(t)
for a in bpy.data.actions:
    t = ad.nla_tracks.new(); t.name = a.name; st = t.strips.new(a.name, int(a.frame_range[0]), a)
ad.action = None
print('actions out', [(a.name, tuple(a.frame_range)) for a in bpy.data.actions])
bpy.ops.export_scene.gltf(filepath=outglb, export_format='GLB', export_draco_mesh_compression_enable=True,
    export_draco_mesh_compression_level=6, export_draco_position_quantization=12, export_draco_normal_quantization=8, export_draco_texcoord_quantization=12, export_draco_generic_quantization=10, export_animations=True, export_animation_mode='ACTIONS',
    export_force_sampling=True, export_skins=True, export_all_influences=False, export_image_format='AUTO',
    export_yup=True, export_apply=False, export_def_bones=False, export_optimize_animation_size=True)
print('exported', outglb)
