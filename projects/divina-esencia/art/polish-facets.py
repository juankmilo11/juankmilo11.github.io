import bpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1] if '__file__' in globals() else Path('/workspace/juankmilo11.github.io/projects/divina-esencia');scene=bpy.context.scene
assert scene.name.startswith('Divina Esencia - Precisión fotográfica')
current='khamrah';H=.12;W=.072;D=.048;capLow=.072;capTop=.12;coll=next(c for c in scene.collection.children if any(o.name.startswith('khamrah /')for o in c.objects))
glass=next(o.data.materials[0]for o in coll.objects if 'Cuerpo de cristal' in o.name);capglass=next(o.data.materials[0]for o in coll.objects if 'Tapa maciza' in o.name)
for o in list(coll.objects):
 if 'Tallado en espiga'in o.name:bpy.data.objects.remove(o,do_unlink=True)
source=(ROOT/'art/precision-perfumes.py').read_text();exec(source[source.index('def mesh('):source.index('def lathe(')]);exec(source[source.index('def carved('):source.index('# Source-authentic square plaque')])
bpy.ops.object.select_all(action='DESELECT')
for o in coll.objects:o.hide_set(False);o.hide_render=False;o.select_set(True)
bpy.context.view_layer.objects.active=next(iter(coll.objects))
bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/models/khamrah/perfume.glb'),export_format='GLB',use_selection=True,use_active_scene=True,export_apply=True,export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_materials='EXPORT')
for o in coll.objects:o.hide_set(True);o.hide_render=True
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/perfume.blend'),compress=True);print('POLISHED_CONTINUOUS_FACETS')
