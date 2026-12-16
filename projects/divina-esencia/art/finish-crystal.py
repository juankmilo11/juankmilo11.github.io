"""Clip the cap's diagonal glass flutes inside its silhouette; refine amber."""
import bpy,math
from mathutils import Vector
scene=bpy.data.scenes['Divina Esencia - Estudio refinado'];bpy.context.window.scene=scene
coll=bpy.data.collections['Estudio / khamrah']
for o in list(coll.objects):
 if 'Faceta tapa' in o.name or 'Facetas de tapa contenidas' in o.name:bpy.data.objects.remove(o,do_unlink=True)
glass=next(o.data.materials[0] for o in coll.objects if 'Cuerpo de vidrio' in o.name)
parts=[];slope=math.tan(.35)
for j in range(-4,5):
 x0=j*.0054;lo=max(-.0148,(-.024-x0)/slope);hi=min(.0148,(.024-x0)/slope)
 a=Vector((x0+slope*lo,-.01655,.043+lo));b=Vector((x0+slope*hi,-.01655,.043+hi))
 bpy.ops.mesh.primitive_cube_add(size=1,location=(a+b)/2);o=bpy.context.object;o.dimensions=(.0009,.0008,(b-a).length);o.rotation_euler=(b-a).to_track_quat('Z','Y').to_euler()
 bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 mod=o.modifiers.new('Arista suave de cristal','BEVEL');mod.width=.00026;mod.segments=2;bpy.ops.object.modifier_apply(modifier=mod.name)
 for c in list(o.users_collection):c.objects.unlink(o)
 coll.objects.link(o);o.data.materials.append(glass);parts.append(o)
bpy.ops.object.select_all(action='DESELECT')
for o in parts:o.select_set(True)
bpy.context.view_layer.objects.active=parts[0];bpy.ops.object.join();o=bpy.context.object;o.name='khamrah / Facetas de tapa contenidas';scene.cursor.location=(0,0,0);bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
for o in coll.objects:
 if 'Liquido' in o.name:
  p=o.data.materials[0].node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.20,.055,.006,1);p.inputs['Roughness'].default_value=.10;p.inputs['Coat Weight'].default_value=.45
exec(compile(open('/workspace/juankmilo11.github.io/projects/divina-esencia/art/export-refined.py').read(),'export-refined.py','exec'))
print('CRYSTAL_CAP_CLIPPED')
