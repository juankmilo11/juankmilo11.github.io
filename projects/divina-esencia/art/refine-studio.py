"""Refine the existing four photographed references through Blender MCP.
Creates a separate scene, preserves all earlier objects, and exports meshes only.
Optical values are visual approximations, not manufacturing specifications.
"""
import bpy,math,json
from pathlib import Path
ROOT=Path('/workspace/juankmilo11.github.io/projects/divina-esencia')
scene=bpy.data.scenes.new('Divina Esencia - Estudio refinado')
bpy.context.window.scene=scene
scene.unit_settings.system='METRIC'
scene.world=bpy.data.worlds.new('DVE - Estudio cálido');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.035,.032,.025,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.4
copies={};material_copies={}
def optical(original):
 if original in material_copies:return material_copies[original]
 m=original.copy();m.name=original.name+' - estudio';m.use_nodes=True
 p=m.node_tree.nodes.get('Principled BSDF');name=original.name.lower()
 if 'dorado' in name:p.inputs['Base Color'].default_value=(.62,.405,.135,1);p.inputs['Metallic'].default_value=1;p.inputs['Roughness'].default_value=.19
 elif 'plateado' in name:p.inputs['Base Color'].default_value=(.80,.84,.88,1);p.inputs['Metallic'].default_value=1;p.inputs['Roughness'].default_value=.16
 elif 'vidrio' in name:
  p.inputs['Base Color'].default_value=(.985,.992,1,1);p.inputs['Transmission Weight'].default_value=1;p.inputs['IOR'].default_value=1.50;p.inputs['Roughness'].default_value=.055
  group=bpy.data.node_groups.get('glTF Material Output')
  if not group:
   group=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree');group.interface.new_socket(name='Thickness',in_out='INPUT',socket_type='NodeSocketFloat')
  meta=m.node_tree.nodes.new('ShaderNodeGroup');meta.node_tree=group;meta.inputs['Thickness'].default_value=.0025
 elif 'liquido' in name:
  # An opaque inner liquid avoids nested-transmission limitations in WebGL.
  p.inputs['Base Color'].default_value=(.52,.18,.018,1);p.inputs['Transmission Weight'].default_value=0;p.inputs['Roughness'].default_value=.17
 elif 'foto real' in name:p.inputs['Roughness'].default_value=.33;p.inputs['Metallic'].default_value=.06
 else:p.inputs['Roughness'].default_value=.24
 p.inputs['Coat Weight'].default_value=.28 if 'foto real'not in name else .12
 p.inputs['Coat Roughness'].default_value=.14
 material_copies[original]=m;return m
for slug in ['asad','khamrah','yara','yara-candy']:
 coll=bpy.data.collections.new('Estudio / '+slug);scene.collection.children.link(coll);copies[slug]=coll
 for original in bpy.data.collections['Perfume / '+slug].objects:
  o=original.copy();o.data=original.data.copy();o.name=slug+' / '+original.name.split(' / ')[-1]+' - estudio';coll.objects.link(o)
  for slot in o.material_slots:
   if slot.material:slot.material=optical(slot.material)
  if slug!='khamrah' and o.name.split(' / ')[-1].startswith('Tapa '):
   b=o.modifiers.new('Microbisel del borde de la tapa','BEVEL');b.width=.0006;b.segments=3;b.limit_method='ANGLE';b.angle_limit=.65
   b.harden_normals=True
  for face in o.data.polygons:face.use_smooth=True
bpy.context.view_layer.update()
for slug,coll in copies.items():
 for o in coll.objects:o.hide_set(False);o.hide_render=False
 if slug=='khamrah':
  glass=next(o.data.materials[0] for o in coll.objects if 'Cuerpo de vidrio' in o.name)
  strips=[]
  for side in [-1,1]:
   for j in [-4,-3,3,4]:
    bpy.ops.mesh.primitive_cube_add(size=1,location=(j*.0058,side*.0182,-.017))
    o=bpy.context.object;o.name='khamrah / Talla diagonal de vidrio';o.dimensions=(.0012,.0012,.044);o.rotation_euler[1]=side*.24
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    bevel=o.modifiers.new('Canto de cristal suave','BEVEL');bevel.width=.00045;bevel.segments=2
    for c in list(o.users_collection):c.objects.unlink(o)
    coll.objects.link(o);o.data.materials.append(glass);strips.append(o)
  # Join the new glass flutes into one draw group after baking their bevels.
  for o in strips:
   bpy.context.view_layer.objects.active=o;bpy.ops.object.modifier_apply(modifier=o.modifiers[0].name)
  bpy.ops.object.select_all(action='DESELECT')
  for o in strips:o.select_set(True)
  bpy.context.view_layer.objects.active=strips[0];bpy.ops.object.join()
  o=bpy.context.object;o.name='khamrah / Tallado de cristal';scene.cursor.location=(0,0,0);bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
 # Every mesh remains centred and the real photographic UV labels are unchanged.
 bpy.ops.object.select_all(action='DESELECT');bpy.context.view_layer.update()
 for o in coll.objects:o.hide_set(False);o.hide_render=False;o.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(coll.objects))
 bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/models'/slug/'perfume.glb'),export_format='GLB',use_selection=True,export_apply=True,export_animations=False,export_cameras=False,export_lights=False,use_active_scene=True,export_yup=True,export_materials='EXPORT')
 for o in coll.objects:o.hide_set(slug!='asad');o.hide_render=slug!='asad'
scene['refinement_notes']='Coat, optical thickness, metal bevels, glass flutes and intact photographic UVs; estimated visual values.'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/perfume.blend'),compress=True)
print('STUDIO_REFINED',json.dumps({'scene':scene.name,'preserved_scenes':[s.name for s in bpy.data.scenes if s!=scene],'meshes':sum(o.type=='MESH'for o in scene.objects)}))
