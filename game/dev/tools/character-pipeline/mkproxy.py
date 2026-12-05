import bpy, sys, numpy as np, bmesh
argv=sys.argv[sys.argv.index('--')+1:]; npz,outb=argv
bpy.ops.wm.read_factory_settings(use_empty=True)
d=np.load(npz); V=d['V']; F=d['F']
me=bpy.data.meshes.new('PROXY'); me.from_pydata(V.tolist(),[],F.tolist()); me.update()
bm=bmesh.new(); bm.from_mesh(me)
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-7)
bad=[f for e in bm.edges if len(e.link_faces)>2 for f in e.link_faces]
bmesh.ops.delete(bm,geom=list(set(bad)),context='FACES')
bmesh.ops.holes_fill(bm,edges=bm.edges,sides=12)
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
# drop small components
import collections
seen=set(); comps=[]
for f in bm.faces:
    if f.index in seen: continue
    st=[f]; comp=[]; seen.add(f.index)
    while st:
        x=st.pop(); comp.append(x)
        for e in x.edges:
            for g in e.link_faces:
                if g.index not in seen: seen.add(g.index); st.append(g)
    comps.append(comp)
bm.faces.ensure_lookup_table()
small=[f for c in comps if len(c)<2000 for f in c]
print('components',len(comps),'removing small faces',len(small))
bmesh.ops.delete(bm,geom=small,context='FACES')
nm=sum(1 for e in bm.edges if len(e.link_faces)!=2); print('nonmanifold edges left',nm)
bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
ob=bpy.data.objects.new('PROXY',me); bpy.context.scene.collection.objects.link(ob)
bpy.data.libraries.write(outb,{ob},fake_user=True); print('PROXY',len(F))
