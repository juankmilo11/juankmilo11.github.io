"""Allocate the shared back volume smoothly, preserving each closed cat mesh.
The raised front anatomy is unchanged. No coincident rear surfaces or open cuts.
"""
import bpy, math

def dorsal_limit(y, depth):
    u=max(0.,min(1.,(depth+.12)/.40));u=u*u*(3-2*u)
    return .20*math.sin(math.pi*y/.96)+2.4*u-.004

for body in [o for o in bpy.context.scene.objects if o.type=='MESH' and ('continuous curled body' in o.name or 'Short soft guard hairs' in o.name)]:
    # Local design axes are X, Blender Z (height), -Blender Y (depth).
    # A monotone soft minimum preserves topology rather than cutting holes.
    for vertex in body.data.vertices:
        limit=dorsal_limit(vertex.co.z,-vertex.co.y)
        start=limit-.025
        if vertex.co.x>start:
            vertex.co.x=limit-.025*math.exp(-(vertex.co.x-start)/.025)
    body.data.update()
    for polygon in body.data.polygons:polygon.use_smooth=True
    print('Continuous closed dorsal seam',body.name,len(body.data.polygons))
