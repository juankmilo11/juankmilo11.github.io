import bpy,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1] if '__file__' in globals() else Path('/workspace/juankmilo11.github.io/projects/divina-esencia');scene=bpy.context.scene
for slug in ['asad','khamrah','yara','yara-candy']:
 coll=bpy.data.collections['Perfume / '+slug]
 for o in list(coll.objects):
  # Remove the provisional plain relief: the authentic medallion is in the source photograph.
  if 'Medallon metalico'in o.name:bpy.data.objects.remove(o,do_unlink=True);continue
  if o.name.split(' / ')[-1] in ['Borde superior tapa','Borde inferior tapa','Anilla cuello','Borde metalico','Borde del cuello']:
   zs=[v.co.z for v in o.data.vertices];z0,z1=min(zs),max(zs);radius=max(math.hypot(v.co.x,v.co.y)for v in o.data.vertices);thickness=.00065
   verts=[];faces=[];n=48
   for z,r in [(z0,radius-thickness),(z0,radius),(z1,radius),(z1,radius-thickness)]:
    for i in range(n):a=i/n*math.tau;verts.append((r*math.sin(a),-r*math.cos(a),z))
   for j in range(4):
    for i in range(n):faces.append((j*n+i,j*n+(i+1)%n,((j+1)%4)*n+(i+1)%n,((j+1)%4)*n+i))
   m=bpy.data.meshes.new(o.name+' - anillo hueco');m.from_pydata(verts,[],faces);m.update();materials=list(o.data.materials);o.data=m
   for mat in materials:m.materials.append(mat)
   for p in m.polygons:p.use_smooth=True
  if o.name.endswith(' / Tapa'):
   bottom=min(v.co.z for v in o.data.vertices)
   for v in o.data.vertices:
    if abs(v.co.z-bottom)<1e-6:v.co.z-=.004
  if o.name.endswith(' / Borde inferior tapa'):
   for v in o.data.vertices:v.co.z-=.004
  if o.name.endswith(' / Anilla cuello'):
   for v in o.data.vertices:v.co.x*=.94/.66;v.co.y*=.94/.66
 # Preserve the image's aspect ratio on the photographed Khamrah label.
  if slug=='khamrah'and 'Etiqueta frontal fotografica'in o.name:
   image=next(n.image for n in o.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE');aspect=image.size[0]/image.size[1];height=.024/aspect;center=.0455-.124/2
   for v in o.data.vertices:v.co.z=center+(height/2 if v.co.z>center else -height/2)
 bpy.ops.object.select_all(action='DESELECT')
 for o in coll.objects:o.hide_set(False);o.hide_render=False;o.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(coll.objects))
 bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/models'/slug/'perfume.glb'),export_format='GLB',use_selection=True,export_apply=True,export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_materials='EXPORT')
 for o in coll.objects:o.hide_set(slug!='asad');o.hide_render=slug!='asad'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/perfume.blend'),compress=True)
print('REFINEMENT_READY')
