"""Pack the calibrated detail atlases at native-equivalent resolution."""
import bpy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1] if '__file__' in globals() else Path('/workspace/juankmilo11.github.io/projects/divina-esencia');scene=bpy.context.scene
assert scene.name.startswith('Divina Esencia - Precisión fotográfica')
seen=set()
for o in scene.objects:
 for slot in o.material_slots:
  if not slot.material or not slot.material.use_nodes:continue
  for n in slot.material.node_tree.nodes:
   if n.type=='TEX_IMAGE' and 'detalles auténticos UV' in n.image.name and n.image not in seen:
    image=n.image;seen.add(image);image.scale(896,560);image.save();image.pack()
for coll in scene.collection.children:
 slug=next(iter(coll.objects)).name.split(' / ')[0];bpy.ops.object.select_all(action='DESELECT')
 for o in coll.objects:o.hide_set(False);o.hide_render=False;o.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(coll.objects))
 bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/models'/slug/'perfume.glb'),export_format='GLB',use_selection=True,use_active_scene=True,export_apply=True,export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_materials='EXPORT')
 for o in coll.objects:o.hide_set(slug!='asad');o.hide_render=slug!='asad'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/perfume.blend'),compress=True);print('NATIVE_DETAIL_ATLASES',len(seen))
