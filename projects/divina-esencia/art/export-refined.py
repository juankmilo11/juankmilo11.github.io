import bpy
from pathlib import Path
ROOT=Path('/workspace/juankmilo11.github.io/projects/divina-esencia')
scene=bpy.data.scenes['Divina Esencia - Estudio refinado'];bpy.context.window.scene=scene
for slug in ['asad','khamrah','yara','yara-candy']:
 coll=bpy.data.collections['Estudio / '+slug]
 bpy.ops.object.select_all(action='DESELECT')
 for o in coll.objects:o.hide_set(False);o.hide_render=False;o.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(coll.objects))
 bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/models'/slug/'perfume.glb'),export_format='GLB',use_selection=True,use_active_scene=True,export_apply=True,export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_materials='EXPORT')
 for o in coll.objects:o.hide_set(slug!='asad');o.hide_render=slug!='asad'
 bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/perfume.blend'),compress=True)
print('CLEAN_REFINED_EXPORTS')
