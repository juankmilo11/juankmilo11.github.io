"""Run through official Blender MCP in a new scene. Dimensions are visual estimates in metres.
Source photos and applied texture crops: ../art/references/sources.json.
Keeps all pre-existing scenes. Meshes use centred origins, Z-up; glTF converts to Y-up.
"""
import bpy,math,json,os
from pathlib import Path
from mathutils import Vector
ROOT=Path(__file__).resolve().parents[1] if '__file__' in globals() else Path('/workspace/juankmilo11.github.io/projects/divina-esencia')
scene=bpy.data.scenes.new('Divina Esencia - Modelado');bpy.context.window.scene=scene
scene.unit_settings.system='METRIC';scene.unit_settings.scale_length=1
scene.render.engine='CYCLES';scene.cycles.samples=20
scene.world=bpy.data.worlds.new('DE Studio');scene.world.use_nodes=True;scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.13,.13,.13,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.45
scene.render.resolution_x=1600;scene.render.resolution_y=1000;scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.view_settings.view_transform='AgX'
def mat(name,color,metal=0,rough=.3,glass=0):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True;n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*color,1);n.inputs['Metallic'].default_value=metal;n.inputs['Roughness'].default_value=rough;n.inputs['Transmission Weight'].default_value=glass;n.inputs['IOR'].default_value=1.5;return m
gold=mat('Metal dorado - acabado observado',(.55,.31,.09),1,.25);silver=mat('Metal plateado - acabado observado',(.62,.65,.7),1,.22)
clear=mat('Vidrio transparente - IOR aproximado 1.5',(.94,.98,1),0,.1,1)
black=mat('Acabado negro Asad',(.008,.008,.009),.1,.28);pink=mat('Acabado rosa Yara',(.72,.40,.46),.08,.27);candy=mat('Acabado rosa Yara Candy',(.85,.025,.15),.08,.23)
amber=mat('Liquido ambar Khamrah - color de referencia',(.45,.14,.018),0,.18,.25)
variants={};current=None

def finish(obj,name,material):
 obj.name=current+' / '+name
 for c in list(obj.users_collection):c.objects.unlink(obj)
 variants[current].objects.link(obj)
 obj.data.materials.append(material)
 if obj.type=='MESH':
  for face in obj.data.polygons:face.use_smooth=True
 return obj

def lathe(name,profile,material,segments=48):
 vertices=[];uvs=[]
 for j,(z,r)in enumerate(profile):
  for i in range(segments+1):
   a=i/segments*math.tau;vertices.append((r*math.sin(a),-r*math.cos(a),z));uvs.append((i/segments,j/(len(profile)-1)))
 faces=[]
 for j in range(len(profile)-1):
  for i in range(segments):
   a=j*(segments+1)+i;b=a+segments+1;faces.append((a,a+1,b+1,b))
 # Closed ends; same strip UV seam, no mirrored text patches.
 faces+=[tuple(reversed(range(segments))),tuple((len(profile)-1)*(segments+1)+i for i in range(segments))]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update();obj=bpy.data.objects.new(name,mesh);scene.collection.objects.link(obj)
 layer=mesh.uv_layers.new(name='UV_Strip')
 for face in mesh.polygons:
  for li in face.loop_indices:layer.data[li].uv=uvs[mesh.loops[li].vertex_index]
 return finish(obj,name,material)

def box(name,location,dimensions,material,bevel=.002):
 bpy.ops.mesh.primitive_cube_add(size=1,location=location);o=bpy.context.object;o.dimensions=dimensions;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 mod=o.modifiers.new('Bisel suave de vidrio','BEVEL');mod.width=bevel;mod.segments=3
 o.modifiers.new('Normales consistentes','WEIGHTED_NORMAL');return finish(o,name,material)

def ring(name,z,radius,width,material):return lathe(name,[(z-width/2,radius),(z+width/2,radius)],material)

def label(name,slug,z0,z1,radius,width=None):
 m=mat(name+' foto real',(1,1,1),.05,.42);image=bpy.data.images.load(str(ROOT/'art'/f'{slug}-label.png'));image.pack();node=m.node_tree.nodes.new('ShaderNodeTexImage');node.image=image;m.node_tree.links.new(node.outputs['Color'],m.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
 verts=[];uv=[];steps=20 if width is None else 1
 for j,z in enumerate([z0,z1]):
  for i in range(steps+1):
   u=i/steps
   if width is None:a=(u-.5)*1.18;x=math.sin(a)*(radius+.0005);y=-math.cos(a)*(radius+.0005)
   else:x=(u-.5)*width;y=-radius-.0005
   verts.append((x,y,z));uv.append((u,j))
 faces=[(i,i+1,i+steps+2,i+steps+1)for i in range(steps)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o);finish(o,name,m)
 layer=mesh.uv_layers.new(name='Label_Front_UV')
 for p in mesh.polygons:
  for li in p.loop_indices:layer.data[li].uv=uv[mesh.loops[li].vertex_index]
 return o

def ribbon(name,center,r,sign,material):
 verts=[];steps=64
 for i in range(steps+1):
  a=(i/steps-.5)*math.tau;z=center+math.sin(a)*.012*sign
  for dz in [-.003,.003]:verts.append((math.sin(a)*(r+.001),-math.cos(a)*(r+.001),z+dz))
 faces=[(2*i,2*i+1,2*i+3,2*i+2)for i in range(steps)]
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();o=bpy.data.objects.new(name,mesh);scene.collection.objects.link(o);return finish(o,name,material)

for slug,bodymat,metal in [('asad',black,gold),('khamrah',clear,gold),('yara',pink,silver),('yara-candy',candy,gold)]:
 current=slug;coll=bpy.data.collections.new('Perfume / '+slug);scene.collection.children.link(coll);variants[slug]=coll
 if slug=='khamrah':
  box('Cuerpo de vidrio',(0,0,.042),(.057,.036,.071),clear,.003)
  box('Liquido',(0,0,.037),(.048,.028,.057),amber,.002)
  box('Base gruesa',(0,0,.007),(.057,.036,.009),clear,.002)
  box('Hombro',(0,0,.079),(.052,.033,.006),clear,.002)
  ring('Borde del cuello',.084,.009,.004,metal);ring('Apertura bajo la tapa',.088,.005,.005,metal)
  box('Tapa cristal',(0,0,.105),(.05,.032,.034),clear,.002)
  # Broad transparent diagonal facets visible in the guide photograph.
  for i in range(9):
   o=box('Faceta tapa %02d'%i,((i-4)*.0054,-.017,.105),(.0013,.001,.029),clear,.0003);o.rotation_euler[1]=.35
  label('Etiqueta frontal fotografica',slug,.033,.058,.018,.024)
  height=.124
 else:
  r=.026 if slug=='asad'else .0245;height=.131
  lathe('Cuerpo UV en tira',[(.008,r*.78),(.012,r*.86),(.045,r*.94),(.091,r),(.095,r*.98)],bodymat)
  lathe('Base',[(.006,r*.77),(.009,r*.82),(.011,r*.86)],bodymat)
  lathe('Hombro',[(.094,r*.98),(.097,r*.94),(.099,r*.70)],bodymat)
  ring('Borde metalico',.097,r*.985,.002,metal);ring('Anilla cuello',.101,r*.66,.003,metal)
  lathe('Apertura bajo la tapa',[(.102,.006),(.108,.006)],metal)
  lathe('Tapa',[(.106,r*.98),(.129,r*.98)],bodymat)
  ring('Borde superior tapa',.13,r*.98,.0015,metal);ring('Borde inferior tapa',.106,r*.98,.0015,metal)
  ribbon('Banda cruzada A',.061,r*.96,1,metal);ribbon('Banda cruzada B',.061,r*.96,-1,metal)
  label('Etiqueta frontal fotografica',slug,.013,.093,r*.99)
  bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=.008,depth=.0015,location=(0,-r-.001,.061),rotation=(math.pi/2,0,0));finish(bpy.context.object,'Medallon metalico',metal)
 # Place every mesh origin at the centre of its bottle, standing along Z.
 bpy.ops.object.select_all(action='DESELECT')
 for o in coll.objects:o.location.z-=height/2;o.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(coll.objects));scene.cursor.location=(0,0,0);bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
 path=ROOT/'public/models'/slug;path.mkdir(exist_ok=True)
 bpy.ops.export_scene.gltf(filepath=str(path/'perfume.glb'),export_format='GLB',use_selection=True,export_apply=True,export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_materials='EXPORT')
 for o in coll.objects:o.hide_set(True);o.hide_render=True
# Studio is editable but never exported to GLBs.
current='studio';variants[current]=bpy.data.collections.new('Studio - no exportar');scene.collection.children.link(variants[current])
for name,loc,power,size in [('Key',(-.20,-.25,.25),45,.22),('Rim',(.2,.1,.15),55,.15),('Fill',(.2,-.2,.06),20,.16)]:
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=size;o=bpy.data.objects.new(name,data);scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector((0,0,0))-o.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('Revision - no exportar');camera=bpy.data.objects.new('Revision - no exportar',data);scene.collection.objects.link(camera);scene.camera=camera;data.type='ORTHO';data.ortho_scale=.18
for o in variants['asad'].objects:o.hide_set(False);o.hide_render=False
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/perfume.blend'),compress=True)
print('DIVINA_MODELS_READY',json.dumps({slug:str(ROOT/'public/models'/slug/'perfume.glb')for slug in variants if slug!='studio'}))
