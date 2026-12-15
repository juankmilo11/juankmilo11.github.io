import bpy,math
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1] if '__file__'in globals()else Path('/workspace/juankmilo11.github.io/projects/divina-esencia')
scene=bpy.context.scene
for slug in ['asad','khamrah','yara','yara-candy']:
 coll=bpy.data.collections['Perfume / '+slug]
 if slug!='khamrah':
  panel=next(o for o in coll.objects if 'Etiqueta frontal fotografica'in o.name);image=next(n.image for n in panel.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE')
  zs=[v.co.z for v in panel.data.vertices];z0,z1=min(zs),max(zs);base=.026 if slug=='asad'else .0245
  profile=[(.008,base*.78),(.012,base*.86),(.045,base*.94),(.091,base),(.095,base*.98)]
  def radius(z):
   original=z+.131/2
   for(a,ra),(b,rb)in zip(profile,profile[1:]):
    if a<=original<=b:return ra+(rb-ra)*(original-a)/(b-a)
   return profile[0][1]if original<profile[0][0]else profile[-1][1]
  target=(z1-z0)*image.size[0]/image.size[1]
  # Follow every profile break; two rows would bridge inside the tapered body.
  levels=sorted(set([z0+(z1-z0)*i/20 for i in range(21)]+[z-.131/2 for z,r in profile if z0<z-.131/2<z1]))
  vertices=[];uv=[];faces=[];segments=32
  for z in levels:
   r=radius(z)+.00022;width=min(target,2*r*.94)
   for i in range(segments+1):
    u=i/segments;x=(u-.5)*width;vertices.append((x,-math.sqrt(max(.0000001,r*r-x*x)),z));uv.append((u,(z-z0)/(z1-z0)))
  for j in range(len(levels)-1):
   for i in range(segments):
    a=j*(segments+1)+i;b=a+segments+1;faces.append((a,a+1,b+1,b))
  materials=list(panel.data.materials);mesh=bpy.data.meshes.new(slug+' - Etiqueta adaptada al perfil');mesh.from_pydata(vertices,[],faces);mesh.update();panel.data=mesh
  for material in materials:mesh.materials.append(material)
  layer=mesh.uv_layers.new(name='Photo_Front_UV')
  for face in mesh.polygons:
   face.use_smooth=True
   for li in face.loop_indices:layer.data[li].uv=uv[mesh.loops[li].vertex_index]
 # Keep the authentic photographed bow/medallion clear; physical ribbons continue around the sides and back.
 for obj in list(coll.objects):
  if 'Banda cruzada' in obj.name:
   old=obj.data;vertices=[tuple(v.co)for v in old.vertices];faces=[]
   for face in old.polygons:
    center=face.center
    if abs(math.atan2(center.x,-center.y))>=.97:faces.append(tuple(face.vertices))
   materials=list(old.materials);mesh=bpy.data.meshes.new(obj.name+' - lateral');mesh.from_pydata(vertices,[],faces);mesh.update();obj.data=mesh
   for m in materials:mesh.materials.append(m)
   for face in mesh.polygons:face.use_smooth=True
  if obj.name.endswith(' / Tapa'):
   mesh=obj.data;normals=[]
   for face in mesh.polygons:
    for li in face.loop_indices:
     v=mesh.vertices[mesh.loops[li].vertex_index].co
     if len(face.vertices)>4:normals.append((0,0,1 if face.normal.z>0 else -1))
     else:
      r=math.hypot(v.x,v.y);normals.append((v.x/r,v.y/r,0))
   mesh.normals_split_custom_set(normals)
 bpy.ops.object.select_all(action='DESELECT')
 for o in coll.objects:o.hide_set(False);o.hide_render=False;o.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(coll.objects))
 bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/models'/slug/'perfume.glb'),export_format='GLB',use_selection=True,export_apply=True,export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_materials='EXPORT')
 for o in coll.objects:o.hide_set(slug!='asad');o.hide_render=slug!='asad'
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/perfume.blend'),compress=True)
print('LABELS_CONFORMED; original scene:',[(o.name,o.type)for o in bpy.data.scenes['Scene'].objects])
