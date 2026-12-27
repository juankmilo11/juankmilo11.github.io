"""Derive a close-screen LOD from the finished sculpt without altering it."""
import bpy,json
from pathlib import Path
root=Path('/workspace/juankmilo11.github.io')
high=bpy.context.scene
low=bpy.data.scenes.new('JUANKA · sleeping cats · interactive LOD')
lookup={}
for original in high.objects:
 copy=original.copy()
 if original.type=='MESH':copy.data=original.data.copy()
 low.collection.objects.link(copy);lookup[original]=copy
for original,copy in lookup.items():
 if original.parent in lookup:copy.parent=lookup[original.parent]
bpy.context.window.scene=low
# Subpixel guard-hair triangles shimmer at the 60–90px interactive size.
# The studio sculpt retains them; the interactive silhouette uses smooth fur.
for obj in list(low.objects):
 if obj.type=='MESH' and 'Short soft guard hairs' in obj.name:bpy.data.objects.remove(obj,do_unlink=True)
for obj in low.objects:
 if obj.type!='MESH' or 'continuous curled body' not in obj.name:continue
 bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);bpy.context.view_layer.objects.active=obj
 modifier=obj.modifiers.new('Interactive silhouette LOD','DECIMATE');modifier.ratio=.25
 bpy.ops.object.modifier_apply(modifier=modifier.name)
 for polygon in obj.data.polygons:polygon.use_smooth=True
bpy.ops.export_scene.gltf(filepath=str(root/'shared/assets/sleeping-cats/sleeping-cats-lite.glb'),export_format='GLB',use_selection=False,use_active_scene=True,export_yup=True,export_cameras=False,export_lights=False,export_animations=False,export_materials='EXPORT',export_apply=True)
for obj in low.objects:
 if obj.type=='MESH':obj.data.calc_loop_triangles()
print('Interactive triangles',sum(len(obj.data.loop_triangles) for obj in low.objects if obj.type=='MESH'))
bpy.context.window.scene=high
bpy.ops.wm.save_as_mainfile(filepath=str(root/'art/sleeping-cats/sleeping-cats.blend'),compress=True)
print('High-resolution sculpt preserved in',high.name)
