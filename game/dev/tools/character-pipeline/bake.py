# args: hiblend lowblend pref passes(json list) cfg
import bpy, sys, time, json
argv=sys.argv[sys.argv.index('--')+1:]; hib,lowb,pref=argv[0],argv[1],argv[2]; passes=json.loads(argv[3]); cfg=json.loads(argv[4]) if len(argv)>4 else {}
bpy.ops.wm.open_mainfile(filepath=hib)
sc=bpy.context.scene
with bpy.data.libraries.load(lowb) as (src,dst): dst.objects=['LOW']
low=dst.objects[0]; sc.collection.objects.link(low)
srcs=[bpy.data.objects[n] for n in cfg.get('srcs',[pref+'_HI','PROXYBAKE'])]
sc.render.engine='CYCLES'; sc.cycles.device='CPU'
b=sc.render.bake; b.use_selected_to_active=True; b.cage_extrusion=cfg.get('ext',0.012); b.max_ray_distance=cfg.get('ray',0.03)
b.margin=cfg.get('margin',24); b.margin_type='EXTEND'; b.use_clear=True
lm=bpy.data.materials.new('LOWMAT'); lm.use_nodes=True; low.data.materials.clear(); low.data.materials.append(lm)
tn=lm.node_tree.nodes.new('ShaderNodeTexImage')
def emis_setup(kind):
    for o in srcs:
        for m in o.data.materials:
            nt=m.node_tree; out=[n for n in nt.nodes if n.type=='OUTPUT_MATERIAL'][0]
            em=nt.nodes.get('BAKE_EM') or nt.nodes.new('ShaderNodeEmission'); em.name='BAKE_EM'
            if m.name.startswith('PBMAT'):
                a=nt.nodes['ALB'] if kind=='alb' else nt.nodes['MR']
                src=[n for n in nt.nodes if n.type=='GAMMA'][0].outputs[0] if kind=='alb' else a.outputs[0]
            elif m.name.startswith('FILL'):
                src=None
            else:
                im=[n for n in nt.nodes if n.type=='TEX_IMAGE' and (('albedo' in n.image.name) == (kind=='alb'))][0]; src=im.outputs[0]
            if src: nt.links.new(src,em.inputs[0])
            nt.links.new(em.outputs[0],out.inputs[0])
for o in sc.objects: o.select_set(False)
for o in srcs: o.select_set(True)
low.select_set(True); bpy.context.view_layer.objects.active=low
import numpy as np
me=low.data; base=me.uv_layers[0]; buv=np.zeros(len(me.loops)*2,np.float32); base.data.foreach_get('uv',buv); buv=buv.reshape(-1,2)
tmp=me.uv_layers.new(name='Q'); 
for p in passes:
    name,typ,res=p['name'],p['type'],p['res']
    Q=p.get('quads',2); qr=res//Q
    full=np.zeros((res,res,4),np.float32)
    sc.cycles.samples=p.get('samples',1)
    if typ=='EMIT': emis_setup(name)
    t=time.time()
    for qi in range(Q):
        for qj in range(Q):
            uvq=buv*Q-np.array([qi,qj],np.float32)
            tmp.data.foreach_set('uv',uvq.ravel()); me.uv_layers.active=tmp
            # use tangent space from base uv? MikkTSpace uses active render uv; keep base as render
            tmp.active_render=False; base.active_render=True
            img=bpy.data.images.new(f'{pref}_{name}_{qi}{qj}',qr,qr,alpha=False,float_buffer=True)
            img.colorspace_settings.name='Non-Color'
            tn.image=img; lm.node_tree.nodes.active=tn
            kw=dict(type=typ,uv_layer='Q')
            if typ=='NORMAL': kw.update(normal_space='TANGENT')
            bpy.ops.object.bake(**kw)
            px=np.zeros(qr*qr*4,np.float32); img.pixels.foreach_get(px)
            full[qj*qr:(qj+1)*qr,qi*qr:(qi+1)*qr]=px.reshape(qr,qr,4)
            bpy.data.images.remove(img)
            print('quad',qi,qj,round(time.time()-t,1),flush=True)
    np.save(f'/workspace/work/rth-retopo/data/{pref}_bake_{name}.npy',full[...,:3].astype(np.float16) if name!='nrm' else full[...,:3])
    del full
    print('BAKED',name,round(time.time()-t,1),flush=True)
