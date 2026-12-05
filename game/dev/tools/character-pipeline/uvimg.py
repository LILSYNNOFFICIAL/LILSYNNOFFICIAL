import bpy, sys, numpy as np
argv=sys.argv[sys.argv.index('--')+1:]
ob=bpy.data.objects[argv[1] if len(argv)>1 else 'LOW']; me=ob.data
uv=np.zeros(len(me.loops)*2); me.uv_layers.active.data.foreach_get('uv',uv)
ls=np.zeros(len(me.polygons),int); me.polygons.foreach_get('loop_start',ls); lt=np.zeros(len(me.polygons),int); me.polygons.foreach_get('loop_total',lt)
co=np.zeros(len(me.vertices)*3); me.vertices.foreach_get('co',co); vi=np.zeros(len(me.loops),int); me.loops.foreach_get('vertex_index',vi)
np.savez(argv[0],uv=uv.reshape(-1,2),ls=ls,lt=lt,co=co.reshape(-1,3),vi=vi)
