"""Photo-calibrated meshes and UV material baking, executed through Blender MCP.
Dimensions are visual estimates. Original scenes/images are preserved.
See docs/model-research.md for the observed pixel landmarks and limits.
"""
import bpy,math,json,numpy as np
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1] if '__file__' in globals() else Path('/workspace/juankmilo11.github.io/projects/divina-esencia')
scene=bpy.data.scenes.new('Divina Esencia - Precisión fotográfica');bpy.context.window.scene=scene
scene.unit_settings.system='METRIC';scene.world=bpy.data.worlds.new('Precisión - estudio');scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.055,.05,.04,1)
TEXTURES=ROOT/'art/textures';TEXTURES.mkdir(exist_ok=True)
current=None;coll=None;H=.14;collections={}

def mat(name,color,metal=0,rough=.3,trans=0,thickness=0,coat=.2):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.use_backface_culling=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*color,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;p.inputs['Coat Weight'].default_value=coat;p.inputs['Coat Roughness'].default_value=.17
 p.inputs['Transmission Weight'].default_value=trans;p.inputs['IOR'].default_value=1.5
 if thickness:
  group=bpy.data.node_groups.get('glTF Material Output')
  if not group:group=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree');group.interface.new_socket(name='Thickness',in_out='INPUT',socket_type='NodeSocketFloat')
  node=m.node_tree.nodes.new('ShaderNodeGroup');node.node_tree=group;node.inputs['Thickness'].default_value=thickness
 return m

gold=mat('Oro cepillado - estimado',(.64,.42,.15),1,.22);silver=mat('Cromo pulido - estimado',(.77,.79,.82),1,.18)
black=mat('Asad - laca negra satinada',(.006,.008,.009),.05,.32,coat=.12)
pink=mat('Yara - laca rosa empolvada',(.63,.42,.48),.02,.29,coat=.20)
candy=mat('Yara Candy - laca frambuesa',(.78,.035,.16),.02,.25,coat=.25)
glass=mat('Cristal tallado - pared 2 mm IOR 1.5',(.97,.99,1),0,.045,1,.002,coat=.08)
capglass=mat('Cristal de tapa - espesor óptico 12 mm',(.98,.99,1),0,.035,1,.012,coat=.06)
amber=mat('Ámbar interior - aproximación óptica WebGL',(.18,.048,.004),.04,.12,coat=.4)

def mesh(name,verts,faces,material,uv=None,smooth=True):
 data=bpy.data.meshes.new(current+' / '+name);data.from_pydata(verts,[],faces);data.update();o=bpy.data.objects.new(data.name,data);coll.objects.link(o);data.materials.append(material)
 for f in data.polygons:f.use_smooth=smooth
 if uv:
  layer=data.uv_layers.new(name='UV_fotográfica_sin_espejo')
  for f in data.polygons:
   for li in f.loop_indices:layer.data[li].uv=uv[data.loops[li].vertex_index]
 return o

def lathe(name,profile,material,n=80):
 verts=[];uv=[];faces=[]
 for j,(z,r)in enumerate(profile):
  for i in range(n+1):a=i/n*math.tau;verts.append((r*math.sin(a),-r*math.cos(a),z-H/2));uv.append((i/n,j/(len(profile)-1)))
 for j in range(len(profile)-1):
  for i in range(n):a=j*(n+1)+i;b=a+n+1;faces.append((a,a+1,b+1,b))
 faces.extend([tuple(reversed(range(n))),tuple((len(profile)-1)*(n+1)+i for i in range(n))])
 o=mesh(name,verts,faces,material,uv)
 o.data.polygons[-1].use_smooth=False;o.data.polygons[-2].use_smooth=False
 return o

def collar(name,z0,z1,r,material):
 r+=.00018
 e=min(.00035,(z1-z0)/3);inner=r-.00055
 return lathe(name,[(z0,inner),(z0,r-e),(z0+e,r),(z1-e,r),(z1,r-e),(z1,inner),(z0,inner)],material)

def box(name,center,dims,material,bevel=.001):
 bpy.ops.mesh.primitive_cube_add(size=1,location=(center[0],center[1],center[2]-H/2));o=bpy.context.object;o.name=current+' / '+name;o.dimensions=dims;bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
 for c in list(o.users_collection):c.objects.unlink(o)
 coll.objects.link(o);o.data.materials.append(material)
 b=o.modifiers.new('Biseles de fabricación','BEVEL');b.width=bevel;b.segments=3
 o.modifiers.new('Normales de superficies planas','WEIGHTED_NORMAL')
 for f in o.data.polygons:f.use_smooth=True
 return o

# These are measured photographic pixel landmarks, not claimed CAD dimensions.
configs={
 'asad':dict(file='asad.jpg',top=565,bottom=1973,cx=1239,H=.14,cap=(565,872,282),neck=(872,900,208),collar=(900,959,280),body=[(1973,212),(1966,235),(1945,237),(1850,247),(1735,258),(1600,268),(1480,275),(1360,278),(1240,280),(1100,281),(959,281),(900,280)],badge=(1300,1372,100),logo=(1130,972,1370,1180),name=(1168,1536,1323,1590),brand=(1162,1691,1317,1740)),
 'yara':dict(file='yara.jpg',top=611,bottom=2189,cx=1265,H=.145,cap=(611,953,315),neck=(953,982,236),collar=(982,1050,315),body=[(2189,240),(2180,263),(2155,267),(2050,279),(1920,291),(1770,300),(1640,307),(1500,312),(1350,315),(1150,315),(1050,315),(982,311)],badge=(1346,1529,115),logo=(1155,1090,1400,1340),name=(1160,1720,1375,1805),brand=(1165,1885,1380,1960)),
 'yara-candy':dict(file='yara-candy-highres.png',top=42,bottom=991,cx=249,H=.145,cap=(42,248,190),neck=(248,273,145),collar=(273,311,190),body=[(991,145),(986,162),(970,166),(900,174),(800,181),(700,187),(600,190),(500,190),(311,190),(273,187)],badge=(293,611,67),logo=(185,330,315,505),name=(188,715,328,785),brand=(182,815,325,882),referenceSize=(507,1024))
}

def atlas(config):
 src=bpy.data.images.load(str(ROOT/'art/references'/config['file']),check_existing=True)
 w,h=src.size;pixels=np.asarray(src.pixels[:],dtype=np.float32).reshape(h,w,4)[::-1]
 fx=fy=1
 if config.get('referenceSize'):fx=w/config['referenceSize'][0];fy=h/config['referenceSize'][1]
 canvas=np.zeros((640,1024,4),dtype=np.float32);rects={}
 bx,by,br=config['badge'];regions={'badge':(bx-br,by-br,bx+br,by+br),'logo':config['logo'],'name':config['name'],'brand':config['brand']}
 slots={'badge':(8,8,392,392),'logo':(420,8,790,392),'name':(8,430,400,565),'brand':(430,430,820,565)}
 for name,region in regions.items():
  x0,y0,x1,y1=slots[name];xs=np.linspace(region[0]*fx,region[2]*fx,x1-x0).astype(int).clip(0,w-1);ys=np.linspace(region[1]*fy,region[3]*fy,y1-y0).astype(int).clip(0,h-1);tile=pixels[ys[:,None],xs[None,:]].copy()
  if name!='badge':
   r,g,b=tile[:,:,0],tile[:,:,1],tile[:,:,2]
   if current=='asad':alpha=np.clip((np.maximum(r,np.maximum(g,b))-.14)/.16,0,1)
   elif current=='yara-candy':alpha=np.clip(((g-b)+.025)/.075,0,1)
   else:alpha=np.clip((.11-((r-g)+(r-b)*.2))/.055,0,1)
   tile[:,:,3]*=alpha
  canvas[y0:y1,x0:x1]=tile;rects[name]=(x0/1024,1-y1/640,x1/1024,1-y0/640)
 image=bpy.data.images.new(current+' - detalles auténticos UV',width=1024,height=640,alpha=True);image.pixels.foreach_set(canvas[::-1].copy().ravel());image.scale(896,560);image.filepath_raw=str(TEXTURES/(current+'-details.png'));image.file_format='PNG';image.save();image.pack()
 def textured(name,metal,rough,alpha=False):
  material=mat(current+' / '+name,(1,1,1),metal,rough,coat=.1);nodes=material.node_tree.nodes;n=nodes.new('ShaderNodeTexImage');n.image=image;p=nodes.get('Principled BSDF');material.node_tree.links.new(n.outputs['Color'],p.inputs['Base Color'])
  if alpha:material.node_tree.links.new(n.outputs['Alpha'],p.inputs['Alpha']);material.surface_render_method='DITHERED'
  return material
 return rects,textured('Inscripciones fotográficas',.85,.27,True),textured('Medallón fotográfico',.65,.28)

stats={}
for current,c in configs.items():
 H=c['H'];coll=bpy.data.collections.new('Precisión / '+current);scene.collection.children.link(coll);collections[current]=coll;scale=H/(c['bottom']-c['top']);metal=gold if current!='yara' else silver;paint={'asad':black,'yara':pink,'yara-candy':candy}[current]
 profile=[((c['bottom']-row)*scale,r*scale)for row,r in c['body']]
 def radius(z):return float(np.interp(z,[q[0] for q in profile],[q[1] for q in profile]))
 lathe('Cuerpo UV de perfil calibrado',profile,paint,n=96)
 # Recessed bottom and a gentle rolled base, rather than a glass foot on opaque bottles.
 lathe('Base cóncava',[(.0005,profile[0][1]*.5),(.0002,profile[0][1]*.91),(.0008,profile[1][1])],paint,n=80)
 captop,capbottom,capr=c['cap'];lo=(c['bottom']-capbottom)*scale;hi=H;r=capr*scale;e=.00045
 lathe('Tapa satinada biselada',[(lo,r-e),(lo+e,r),(hi-e,r),(hi,r-e)],paint,n=96)
 collar('Borde superior de tapa',hi-.0017,hi+.00005,r+.0001,metal)
 # The photos do not show a second broad trim under the cap: just its rolled lip.
 lathe('Labio inferior de tapa',[(lo-.00015,r-e),(lo+.00015,r),(lo+.0006,r)],paint,n=80)
 top,bottom,rr=c['neck'];collar('Anilla del cuello',(c['bottom']-bottom)*scale,(c['bottom']-top)*scale,rr*scale,metal)
 top,bottom,rr=c['collar'];collar('Hombro y borde metálico',(c['bottom']-bottom)*scale,(c['bottom']-top)*scale,rr*scale,metal)
 collar('Apertura bajo tapa',lo-.002,lo+.003,.005,metal)
 rects,ink,badgeMaterial=atlas(c)
 bx,by,br=c['badge'];cz=(c['bottom']-by)*scale;faceR=br*scale;angle=math.asin((bx-c['cx'])*scale/(radius(cz)+.0015));rc=radius(cz)+.0015
 # A continuous, closed metal strap with rounded edges and real thickness.
 for sign in[-1,1]:
  verts=[];faces=[];n=96;cross=6;amplitude=H*.086;half=H*.041
  for i in range(n+1):
   a=-math.pi+i/n*math.tau;z=cz+sign*math.sin(a-angle)*amplitude
   for j in range(cross):
    phi=j/cross*math.tau;zz=z+math.cos(phi)*half;rr=radius(zz)+.00055+(.00035*math.sin(phi));verts.append((math.sin(a)*rr,-math.cos(a)*rr,zz-H/2))
  for i in range(n):
   for j in range(cross):a=i*cross+j;b=i*cross+(j+1)%cross;faces.append((a,b,b+cross,a+cross))
  mesh('Banda metálica cruzada '+str(sign),verts,faces,metal)
 # The actual medallion is a shallow tilted disk, not a patch across the body.
 tangent=np.array([math.cos(angle),math.sin(angle),0]);normal=np.array([math.sin(angle),-math.cos(angle),0]);center=np.array([rc*math.sin(angle),-rc*math.cos(angle),cz-H/2])
 verts=[tuple(center+normal*.00075)];uv=[((rects['badge'][0]+rects['badge'][2])/2,(rects['badge'][1]+rects['badge'][3])/2)]
 for i in range(97):
  a=i/96*math.tau;p=center+normal*.00075+tangent*math.cos(a)*faceR+np.array([0,0,math.sin(a)*faceR]);verts.append(tuple(p));u0,v0,u1,v1=rects['badge'];uv.append((u0+(math.cos(a)+1)/2*(u1-u0),v0+(math.sin(a)+1)/2*(v1-v0)))
 mesh('Medallón frontal auténtico',verts,[(0,i+1,i+2)for i in range(96)],badgeMaterial,uv,smooth=False)
 # A pair of narrow rolled metal rims supports the photographed centre.
 verts=[];faces=[]
 for j in range(2):
  for i in range(81):
   a=i/80*math.tau
   for k in range(6):
    q=k/6*math.tau;rr=faceR*(1.02+j*.047)+.00024*math.cos(q);p=center+normal*(.0006+.00024*math.sin(q))+tangent*math.cos(a)*rr+np.array([0,0,math.sin(a)*rr]);verts.append(tuple(p))
  off=j*81*6
  for i in range(80):
   for k in range(6):a=off+i*6+k;b=off+i*6+(k+1)%6;faces.append((a+6,b+6,b,a))
 mesh('Bisel doble del medallón',verts,faces,metal)
 for name in['logo','name','brand']:
  x0,y0,x1,y1=c[name];verts=[];uv=[];faces=[];nx=16;ny=8;u0,v0,u1,v1=rects[name]
  for j in range(ny+1):
   for i in range(nx+1):
    px=x0+(x1-x0)*i/nx;py=y1-(y1-y0)*j/ny;x=(px-c['cx'])*scale;z=(c['bottom']-py)*scale;rr=radius(z)+.00012;verts.append((x,-math.sqrt(max(.00000001,rr*rr-x*x)),z-H/2));uv.append((u0+i/nx*(u1-u0),v0+j/ny*(v1-v0)))
  for j in range(ny):
   for i in range(nx):a=j*(nx+1)+i;b=a+nx+1;faces.append((a,a+1,b+1,b))
  mesh('Inscripción '+name+' de foto original',verts,faces,ink,uv)
 stats[current]={'height':H,'capFraction':(capbottom-captop)/(c['bottom']-c['top']),'photoBounds':[c['top'],c['bottom']],'meshes':len(coll.objects)}

current='khamrah';H=.12;coll=bpy.data.collections.new('Precisión / khamrah');scene.collection.children.link(coll);collections[current]=coll
W=.072;D=.048;bodyTop=.071;capLow=.072;capTop=.12
box('Cuerpo de cristal con hombros biselados',(0,0,.036),(W,D,.070),glass,.0016)
box('Base gruesa de cristal',(0,0,.0038),(W,D,.0076),glass,.001)
box('Hombro bajo la tapa',(0,0,.0705),(W*.97,D*.97,.0025),glass,.0008)
box('Líquido ámbar interior',(0,.0003,.036),(W-.007,D-.007,.058),amber,.0025)
box('Tapa maciza de cristal',(0,0,(capLow+capTop)/2),(W*.955,D*.96,capTop-capLow),capglass,.0011)
collar('Apertura del pulverizador',.072,.100,.006,gold);collar('Anilla del borde',.071,.074,.009,gold)
# Moulded herringbone relief in actual glass surfaces, joined into two draw groups.
def carved(name,z0,z1,w,d,material,rows):
 # Exact clipped planar facets: a sampled grid creates checkerboard highlights.
 verts=[];faces=[]
 def clip(poly,A,B,C,threshold,keep):
  out=[]
  for p,q in zip(poly,poly[1:]+poly[:1]):
   dp=(A*p[0]+B*p[1]+C-threshold)*keep;dq=(A*q[0]+B*q[1]+C-threshold)*keep
   if dp>=-1e-10:out.append(p)
   if (dp>=0)!=(dq>=0):
    t=dp/(dp-dq);out.append((p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t))
  return out
 for axis,side in[(0,-1),(0,1),(1,-1),(1,1)]:
  across=w if axis==0 else d;seam=-.16*across;B=7.5/(z1-z0)
  for sign,x0,x1 in[(-1,-across/2+.0009,seam),(1,seam,across/2-.0009)]:
   A=sign*5.5/across;C=-B*z0+sign*.16*5.5
   for k in range(-3,17):
    for lowPart,highPart in[(0,.16),(.16,.84),(.84,1)]:
     low=k+lowPart;high=k+highPart;poly=[(x0,z0+.0009),(x1,z0+.0009),(x1,z1-.0009),(x0,z1-.0009)]
     poly=clip(poly,A,B,C,low,1)
     if len(poly)>2:poly=clip(poly,A,B,C,high,-1)
     if len(poly)<3:continue
     face=[]
     for x,z in poly:
      phase=A*x+B*z+C;fraction=phase-k;wave=fraction/.16 if fraction<.16 else 1 if fraction<.84 else (1-fraction)/.16;relief=.0012*max(0,min(1,wave))
      p=(x,side*(d/2+relief+.00004),z-H/2)if axis==0 else(side*(w/2+relief+.00004),x,z-H/2)
      face.append(len(verts));verts.append(p)
     faces.append(tuple(face)if(axis==0 and side==-1)or(axis==1 and side==1)else tuple(reversed(face)))
 mesh(name,verts,faces,material,smooth=False)
carved('Tallado en espiga del cuerpo',.0035,.0695,W,D,glass,22)
carved('Tallado en espiga de la tapa',capLow+.001,capTop-.001,W*.955,D*.96,capglass,18)
# Source-authentic square plaque with gently rolled metal edges.
source=bpy.data.images.load(str(ROOT/'art/references/khamrah.jpg'),check_existing=True);sw,sh=source.size;a=np.asarray(source.pixels[:],dtype=np.float32).reshape(sh,sw,4)[::-1];xs=np.linspace(1145,1440,384).astype(int);ys=np.linspace(1520,1810,384).astype(int);tile=a[ys[:,None],xs[None,:]]
image=bpy.data.images.new('Khamrah - placa original',width=384,height=384,alpha=True);image.pixels.foreach_set(tile[::-1].copy().ravel());image.filepath_raw=str(TEXTURES/'khamrah-plaque.png');image.file_format='PNG';image.save();image.pack()
plate=mat('Khamrah - etiqueta fotográfica original',(1,1,1),.5,.29,coat=.12);n=plate.node_tree.nodes.new('ShaderNodeTexImage');n.image=image;plate.node_tree.links.new(n.outputs['Color'],plate.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
pz=.033;pw=.030;ph=.0295
box('Borde metálico de placa',(0,-D/2-.0012,pz),(pw+.001, .001, ph+.001),gold,.00055)
mesh('Etiqueta frontal fotográfica', [(-pw/2,-D/2-.00176,pz-ph/2-H/2),(pw/2,-D/2-.00176,pz-ph/2-H/2),(pw/2,-D/2-.00176,pz+ph/2-H/2),(-pw/2,-D/2-.00176,pz+ph/2-H/2)],[(0,1,2,3)],plate,[(0,0),(1,0),(1,1),(0,1)],False)
stats[current]={'height':H,'widthToHeight':W/H,'capFraction':(capTop-capLow)/H,'meshes':len(coll.objects)}
# Only one active scene and its selected meshes are exported; old scenes stay intact.
for slug in['asad','khamrah','yara','yara-candy']:
 c=collections[slug];bpy.ops.object.select_all(action='DESELECT')
 for o in c.objects:o.hide_set(False);o.hide_render=False;o.select_set(True)
 bpy.context.view_layer.objects.active=next(iter(c.objects));scene.cursor.location=(0,0,0);bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
 bpy.ops.export_scene.gltf(filepath=str(ROOT/'public/models'/slug/'perfume.glb'),export_format='GLB',use_selection=True,use_active_scene=True,export_apply=True,export_animations=False,export_cameras=False,export_lights=False,export_yup=True,export_materials='EXPORT')
 for o in c.objects:o.hide_set(slug!='asad');o.hide_render=slug!='asad'
scene['photo_calibration']=json.dumps(stats);bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'art/perfume.blend'),compress=True)
(ROOT/'art/precision-measurements.json').write_text(json.dumps(stats,indent=2)+'\n');print('PHOTO_PRECISION_MODELS',json.dumps(stats))
