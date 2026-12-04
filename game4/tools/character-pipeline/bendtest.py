import bpy, sys
sc=bpy.context.scene
for o in sc.objects:
    if o.type=='ARMATURE': o.name='X_RIG'
    if o.type=='MESH':
        if 'LOD1' in o.name: o.hide_render=True
        else: o.name='X_GAME'
    if o.type=='ARMATURE' and o.animation_data:
        o.animation_data.action=None
        for t in o.animation_data.nla_tracks: t.mute=True
exec(open('/workspace/work/rth-retopo/scripts/posetest.py').read())
