# args: rigged blend, pref, posed npz, ZA, out
import bpy, sys, numpy as np
from mathutils import kdtree
argv=sys.argv[sys.argv.index('--')+1:]; rb,pref,npz,ZA,outb=argv[0],argv[1],argv[2],float(argv[3]),argv[4]
bpy.ops.wm.open_mainfile(filepath=rb)
ob=bpy.data.objects[pref+'_GAME']; rig=bpy.data.objects[pref+'_RIG']; me=ob.data; nv=len(me.vertices)
d=np.load(npz); PV=d['V']; VR=d['Vrest']; ISA=d['isarm']
step=max(1,len(PV)//400000); ids=np.arange(0,len(PV),step)
kd=kdtree.KDTree(len(ids))
for i,k in enumerate(ids): kd.insert(PV[k],i)
kd.balance()
sys.path.insert(0,'/workspace/work/rth-retopo/scripts'); from Lcommon import weight as LW
a=np.zeros(nv); ks=[]
for v in me.vertices:
    _,i,_=kd.find(v.co); ks.append(ids[i])
ks=np.array(ks); a=LW(VR[ks],ISA[ks].astype(bool))
print('mask stats',(a>0.99).mean(),((a>0.01)&(a<0.99)).mean(),flush=True)
# smooth a over edges
E=np.array([e.vertices[:] for e in me.edges])
for it in range(2):
    s=np.zeros(nv); c=np.zeros(nv)
    np.add.at(s,E[:,0],a[E[:,1]]); np.add.at(s,E[:,1],a[E[:,0]]); np.add.at(c,E[:,0],1); np.add.at(c,E[:,1],1)
    a=0.5*a+0.5*s/np.maximum(c,1)
names=[g.name for g in ob.vertex_groups]
def readW(o):
    W=np.zeros((len(o.data.vertices),len(names)))
    gi={g.index:names.index(g.name) for g in o.vertex_groups if g.name in names}
    for v in o.data.vertices:
        for g in v.groups:
            if g.group in gi: W[v.index,gi[g.group]]=g.weight
    return W
Wf=readW(ob)
# torso-only weights on a duplicate
dup=ob.copy(); dup.data=ob.data.copy(); bpy.context.scene.collection.objects.link(dup)
for g in list(dup.vertex_groups): dup.vertex_groups.remove(g)
dup.modifiers.clear()
armb=[b for b in rig.data.bones if any(s in b.name for s in ('Arm','ForeArm','Hand'))]
for b in armb: b.use_deform=False
for o in bpy.context.scene.objects: o.select_set(False)
dup.select_set(True); rig.select_set(True); bpy.context.view_layer.objects.active=rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
for b in armb: b.use_deform=True
Wt=readW(dup)
bpy.data.objects.remove(dup)
W=a[:,None]*Wf+(1-a[:,None])*Wt
# prune & normalize, max 4 influences
idx=np.argsort(-W,1)[:,4:]; np.put_along_axis(W,idx,0,1)
W[W<0.01]=0; W/=np.maximum(W.sum(1,keepdims=True),1e-9)
for j,n in enumerate(names):
    g=ob.vertex_groups[n]; g.remove(list(range(nv)))
    nz=np.nonzero(W[:,j])[0]
    for i in nz: g.add([int(i)],float(W[i,j]),'REPLACE')
print('fixed weights; arm frac',(a>0.5).mean(),'zero-weight verts',(W.sum(1)==0).sum())
np.save(f'/workspace/work/rth-retopo/data/{pref}_armmask2.npy',a)
bpy.ops.wm.save_as_mainfile(filepath=outb)
