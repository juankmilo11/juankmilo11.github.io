import bpy,math
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1] if '__file__' in globals() else Path('/workspace/juankmilo11.github.io/projects/divina-esencia')
s=bpy.context.scene;s.cycles.samples=128;s.cycles.use_denoising=False;s.render.resolution_x=1200;s.render.resolution_y=600;s.camera.data.ortho_scale=.43;s.view_settings.exposure=-.5
for o in s.objects:
 if o.type=='LIGHT':o.data.energy={'Key':13.5,'Rim':16.5,'Fill':6}.get(o.name,6);o.data.size=.35
cols=[bpy.data.collections['Perfume / '+slug]for slug in ['asad','khamrah','yara','yara-candy']]
path=ROOT/'art/views';path.mkdir(exist_ok=True)
for view,location in [('front',(0,-.7,.015)),('side',(.7,0,.015)),('top',(0,0,.7))]:
 s.camera.location=location;s.camera.rotation_euler=(Vector((0,0,0))-s.camera.location).to_track_quat('-Z','Y').to_euler()
 for i,c in enumerate(cols):
  offset=(i-1.5)*.093
  for o in c.objects:
   o.hide_set(False);o.hide_render=False;o.location.x=offset if view!='side'else 0;o.location.y=offset if view=='side'else 0
 s.render.filepath=str(path/(view+'.png'));bpy.ops.render.render(write_still=True)
for c in cols:
 for o in c.objects:o.location.x=o.location.y=0;o.hide_set(c!=cols[0]);o.hide_render=c!=cols[0]
s.camera.location=(0,-.3,.02);s.camera.rotation_euler=(Vector((0,0,0))-s.camera.location).to_track_quat('-Z','Y').to_euler();s.camera.data.ortho_scale=.18
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/perfume.blend'),compress=True)
print('VIEWS_READY',str(path))
