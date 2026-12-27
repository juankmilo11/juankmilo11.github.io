"""Anatomical curled cats. Run in a NEW Blender scene; export meshes only."""
import bpy,math,random,json
from mathutils import Vector
from pathlib import Path
ROOT=Path('/workspace/juankmilo11.github.io');OUT=ROOT/'shared/assets/sleeping-cats';OUT.mkdir(parents=True,exist_ok=True)
scene=bpy.data.scenes.new('JUANKA · two sleeping cats · anatomical');bpy.context.window.scene=scene
random.seed(147)
def xyz(p):return (p[0],-p[2],p[1])
def mat(name,color,rough=.8):
 m=bpy.data.materials.new(name);m.diffuse_color=(*color,1);m.use_nodes=True
 n=m.node_tree.nodes.get('Principled BSDF');n.inputs['Base Color'].default_value=(*color,1);n.inputs['Roughness'].default_value=rough
 return m
ivory=mat('Ivory short fur',(.71,.65,.55));black=mat('Charcoal short fur',(.038,.041,.047))
fur=[ivory,black];fuzz=[mat('Ivory fine guard hairs',(.79,.73,.64)),mat('Charcoal fine guard hairs',(.063,.068,.075))]
inner=[mat('Ivory inner ear velvet',(.46,.28,.25)),mat('Charcoal inner ear velvet',(.15,.10,.11))]
ink=[mat('Ivory sleeping eyelid',(.075,.052,.042)),mat('Charcoal sleeping eyelid',(.022,.017,.018))]
noses=[mat('Warm rose nose',(.35,.15,.15),.5),mat('Smoked rose nose',(.16,.075,.08),.55)]
objects=[]
face_names={'Rounded feline skull','Cheek left','Cheek right','Soft relaxed ear','Inner ear fold','Closed sleeping eyelid','Soft eyelid ridge','Whisker muzzle cushion','Fine relaxed whisker','Triangular feline nose','Nose philtrum','Relaxed mouth'}
def relief(name):
 if name in face_names:return .12
 if name.startswith(('Resting foreleg','Tucked paw','Paw toe')):return .16
 if name in {'Natural tapering curled tail','Tail rounded tip','Folded hind hock'}:return .22
 return 0

def mesh(name,verts,faces,material):
 me=bpy.data.meshes.new(name);me.from_pydata([xyz((v[0],v[1],v[2]+relief(name))) for v in verts],[],faces);me.update();o=bpy.data.objects.new(name,me);scene.collection.objects.link(o);o.data.materials.append(material)
 for p in me.polygons:p.use_smooth=True
 objects.append(o);return o
def ball(name,p,s,material,segments=24):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=16,location=xyz((p[0],p[1],p[2]+relief(name))));o=bpy.context.object;o.name=name;o.scale=(s[0],s[2],s[1]);bpy.ops.object.transform_apply(location=False,rotation=False,scale=True);o.data.materials.append(material)
 for f in o.data.polygons:f.use_smooth=True
 objects.append(o);return o
def catmull(ps,t):
 a=t*(len(ps)-1);i=min(len(ps)-2,int(a));u=a-i;p0=Vector(ps[max(0,i-1)]);p1=Vector(ps[i]);p2=Vector(ps[i+1]);p3=Vector(ps[min(len(ps)-1,i+2)])
 return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u*u+(-p0+3*p1-3*p2+p3)*u*u*u)
def tube(name,ps,radii,material,steps=64,sides=12):
 vs=[];faces=[]
 for j in range(steps+1):
  t=j/steps;p=catmull(ps,t);tan=(catmull(ps,min(1,t+.002))-catmull(ps,max(0,t-.002))).normalized();a=Vector((-tan.y,tan.x,0)).normalized();b=tan.cross(a).normalized();ri=min(len(radii)-2,int(t*(len(radii)-1)));f=t*(len(radii)-1)-ri;r=radii[ri]*(1-f)+radii[ri+1]*f
  for k in range(sides):
   ang=k*2*math.pi/sides;q=p+(a*math.cos(ang)+b*math.sin(ang)*1.6)*r;vs.append(q)
 for j in range(steps):
  for k in range(sides):a=j*sides+k;b=j*sides+(k+1)%sides;faces.append((a,b,b+sides,a+sides))
 faces.extend([tuple(reversed(range(sides))),tuple(steps*sides+k for k in range(sides))]);return mesh(name,vs,faces,material)
for cat in range(2):
 start=len(objects);f=fur[cat]
 torso=tube('Curled ribcage and haunch',[(.02,.47,.04),(-.30,.50,.01),(-.53,.28,0),(-.58,-.05,-.035),(-.43,-.39,-.02),(-.12,-.56,.015),(.18,-.51,.06)],[.14,.24,.285,.30,.29,.23,.14],f,96,20)
 ball('Tucked soft belly',(-.25,-.005,-.03),(.42,.59,.59),f,32)
 ball('Rounded shoulder back',(.01,.43,-.025),(.21,.23,.31),f,28)
 ball('Rounded tucked thigh',(.10,-.48,-.015),(.22,.20,.32),f,28)
 ball('Rounded haunch',(-.32,-.40,.07),(.265,.26,.45),f,28)
 head=ball('Rounded feline skull',(.035,.40,.285),(.252,.229,.224),f,32)
 ball('Cheek left',(-.125,.328,.37),(.115,.12,.12),f);ball('Cheek right',(.18,.328,.37),(.105,.12,.12),f)
 tube('Resting foreleg left',[(-.14,.35,.22),(-.06,.20,.29),(.035,.16,.34)],[.083,.075,.062],f,24,10)
 tube('Resting foreleg right',[(.15,.37,.22),(.24,.26,.29),(.28,.19,.35)],[.078,.07,.065],f,24,10)
 ball('Tucked paw left',(.037,.145,.37),(.091,.079,.06),f);ball('Tucked paw right',(.28,.185,.37),(.09,.078,.06),f)
 ball('Folded hind hock',(-.04,-.54,.12),(.22,.14,.16),f)
 for sign in [-1,1]:
  x=.035+sign*.163
  vs=[(x-sign*.075,.48,.28),(x+sign*.07,.49,.28),(x+sign*.067,.69,.22),(x-sign*.04,.49,.36),(x+sign*.055,.49,.34),(x+sign*.060,.665,.26)]
  ear=mesh('Soft relaxed ear',vs,[(0,1,2),(3,5,4),(0,3,4,1),(1,4,5,2),(2,5,3,0)],f)
 # Fuse anatomical volumes. Fine creases remain separate; nothing is a painted sphere.
 parts=objects[start:].copy();bpy.ops.object.select_all(action='DESELECT')
 for o in parts:o.select_set(True)
 bpy.context.view_layer.objects.active=torso;bpy.ops.object.join();torso=bpy.context.object;torso.name=('Ivory' if cat==0 else 'Charcoal')+' continuous curled body'
 rem=torso.modifiers.new('Unified anatomical volume','REMESH');rem.mode='VOXEL';rem.voxel_size=.014;rem.use_smooth_shade=True;bpy.ops.object.modifier_apply(modifier=rem.name)
 smooth=torso.modifiers.new('Relaxed fur silhouette','SMOOTH');smooth.factor=.65;smooth.iterations=3;bpy.ops.object.modifier_apply(modifier=smooth.name)
 dec=torso.modifiers.new('Web topology','DECIMATE');dec.ratio=.48;bpy.ops.object.modifier_apply(modifier=dec.name)
 # Blend only the dorsal surface into a continuous rounded envelope. Front anatomy is unchanged.
 for v in torso.data.vertices:
  x,y,z=v.co.x,v.co.z,-v.co.y
  w=max(0.0,min(1.0,(-z-.03)/.22));w=w*w*(3-2*w)
  back=-.72*math.sqrt(max(0.0,1-(x/.93)**2-(y/.96)**2))
  v.co.y=-(z+(back-z)*.85*w)
 torso.data.update()
 polish=torso.modifiers.new('Continuous rounded back polish','SMOOTH');polish.factor=.4;polish.iterations=4;bpy.ops.object.modifier_apply(modifier=polish.name)
 for polygon in torso.data.polygons:polygon.use_smooth=True
 objects=objects[:start]+[torso]
 tail=tube('Natural tapering curled tail',[(-.30,-.55,.07),(-.04,-.66,.12),(.29,-.58,.20),(.42,-.35,.27),(.37,-.15,.28),(.26,-.12,.30)],[.085,.077,.065,.052,.037,.009],f,72,12)
 ball('Tail rounded tip',(.26,-.12,.30),(.012,.012,.012),f,12)
 for sign in [-1,1]:
  x=.035+sign*.163
  # Inner velvet follows the front of a tilted, rounded outer ear.
  inset=mesh('Inner ear fold',[(x-sign*.036,.515,.355),(x+sign*.035,.515,.337),(x+sign*.049,.632,.279)],[(0,1,2)],inner[cat]);sol=inset.modifiers.new('Velvet thickness','SOLIDIFY');sol.thickness=.007;bpy.context.view_layer.objects.active=inset;bpy.ops.object.modifier_apply(modifier=sol.name)
  x=.035+sign*.10
  ps=[(x-.052,.416,.488),(x-.027,.394,.505),(x,.390,.51),(x+.032,.398,.502),(x+.05,.414,.489)]
  tube('Closed sleeping eyelid',ps,[.0035,.006,.006,.005,.002],ink[cat],24,6)
  # Eyelid flesh just above crease, barely raised and matching the coat.
  tube('Soft eyelid ridge',[(p[0],p[1]+.009,p[2]-.002) for p in ps],[.005,.008,.007,.006,.002],f,24,6)
  ball('Whisker muzzle cushion',(.035+sign*.043,.327,.499),(.052,.037,.027),f)
  for j in range(3):
   root=(.035+sign*.075,.323-j*.012,.503);end=(.035+sign*(.18+j*.012),.337-j*.03,.49)
   tube('Fine relaxed whisker',[root,((root[0]+end[0])*.5,.33-j*.02,.51),end],[.0018,.0012,.0002],fuzz[cat],16,4)
  for dx in [-.024,.014]:tube('Paw toe crease',[(.037+dx,.092,.414),(.037+dx,.12,.428),(.037+dx,.14,.428)],[.001,.002,.001],ink[cat],10,4)
 nose=mesh('Triangular feline nose',[(.011,.351,.526),(.059,.351,.526),(.035,.323,.535),(.035,.349,.54)],[(0,1,3),(1,2,3),(2,0,3),(0,2,1)],noses[cat])
 tube('Nose philtrum',[(.035,.325,.523),(.035,.307,.525),(.035,.302,.522)],[.002,.002,.001],ink[cat],8,5)
 for sign in [-1,1]:tube('Relaxed mouth',[(.035,.303,.521),(.035+sign*.019,.296,.52),(.035+sign*.036,.302,.514)],[.002,.002,.0007],ink[cat],12,5)
 # Fine guard hairs: one batched mesh, short tapered ribbons, no expensive hair system.
 coords=[];faces=[];verts=list(torso.data.vertices);random.shuffle(verts)
 for v in verts[:2400]:
  p=v.co.copy()+torso.location;n=v.normal.normalized();length=random.uniform(.006,.014);side=n.cross(Vector((.17,.71,.39))).normalized()*.0007
  k=len(coords);a=p-side;b=p+side;c=p+n*length
  # mesh() accepts design-space coordinates; convert from Blender back to design.
  for q in [a,b,c]:coords.append((q.x,q.z,-q.y))
  faces.append((k,k+1,k+2))
 mesh('Short soft guard hairs',coords,faces,fuzz[cat])
 group=bpy.data.objects.new('Ivory sleeping cat' if cat==0 else 'Charcoal sleeping cat',None);scene.collection.objects.link(group)
 for o in objects[start:]:o.parent=group
 if cat:group.rotation_euler.y=math.pi # Blender Y is design depth axis; opposite curled pose.
 group.scale=(1.02,1.35,1.02)
# Resolve the shared dorsal volume before export, not with competing depth pixels.
exec((ROOT/'art/sleeping-cats/close-back-seam.py').read_text())
# Save editable scene; original default scene is still retained in the blend.
bpy.ops.object.select_all(action='DESELECT')
for o in scene.objects:
 if o.type=='MESH':o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(OUT/'sleeping-cats.glb'),export_format='GLB',use_selection=False,use_active_scene=True,export_yup=True,export_cameras=False,export_lights=False,export_animations=False,export_materials='EXPORT',export_apply=True)
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/sleeping-cats/sleeping-cats.blend'),compress=True)
print(json.dumps({'scene':scene.name,'meshes':sum(o.type=='MESH' for o in scene.objects),'triangles':sum(len(o.data.loop_triangles) for o in scene.objects if o.type=='MESH'),'file':str(OUT/'sleeping-cats.glb')},ensure_ascii=False))

# Derive the interactive LOD from this completed high-resolution sculpt.
exec((ROOT/'art/sleeping-cats/export-interactive-lod.py').read_text())
