import bpy, math, os, time
from mathutils import Vector
def setup(H=1.8, res=1200, samples=32, zmin=-0.9):
    sc=bpy.context.scene
    world=bpy.data.worlds.new('W'); sc.world=world; world.use_nodes=True
    nt=world.node_tree; bg=nt.nodes['Background']
    env=nt.nodes.new('ShaderNodeTexEnvironment')
    env.image=bpy.data.images.load('/tmp/bl/usr/share/blender/datafiles/studiolights/world/studio.exr')
    nt.links.new(env.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=0.35
    R=H; zc=zmin+H*0.55
    def area(name,loc,energy,sizef):
        l=bpy.data.lights.new(name,'AREA'); l.energy=energy*R*R; l.size=sizef*R
        o=bpy.data.objects.new(name,l); sc.collection.objects.link(o); o.location=loc
        o.rotation_euler=(Vector((0,0,zc))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    area('Key',(-1.6*R,-2.0*R,zc+1.4*R),220,1.2)
    area('Fill',(2.0*R,-1.6*R,zc+0.3*R),70,1.6)
    area('Rim',(0.6*R,2.2*R,zc+1.2*R),180,1.0)
    cd=bpy.data.cameras.new('C'); cam=bpy.data.objects.new('C',cd); sc.collection.objects.link(cam); sc.camera=cam
    cd.lens=70; cd.sensor_width=36; cd.clip_start=0.01; cd.clip_end=100
    r=sc.render; r.engine='CYCLES'; r.resolution_x=res; r.resolution_y=res; r.film_transparent=True
    cy=sc.cycles; cy.samples=samples; cy.use_denoising=False; cy.use_adaptive_sampling=True; cy.adaptive_threshold=0.03
    cy.max_bounces=4; cy.diffuse_bounces=2; cy.glossy_bounces=2; cy.device='CPU'; cy.blur_glossy=1.0
    sc.view_settings.view_transform='AgX'
    return cam
def shoot(cam,path,yaw_deg,target,span,elev=0.08,resx=None,resy=None):
    sc=bpy.context.scene
    if resx: sc.render.resolution_x=resx; sc.render.resolution_y=resy
    fov=2*math.atan(18/70)
    if resx and resy and resy>resx: span=span*resx/resy
    yaw=math.radians(yaw_deg); dist=(span/2*1.12)/math.tan(fov/2)
    d=Vector((math.sin(yaw),-math.cos(yaw),elev)).normalized()
    cam.location=Vector(target)+d*dist
    cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    sc.render.filepath=path; t=time.time(); bpy.ops.render.render(write_still=True); print('RENDERED',path,round(time.time()-t,1),flush=True)
