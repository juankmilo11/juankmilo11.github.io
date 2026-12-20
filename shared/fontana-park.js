import {makeStreetLife} from './fontana-street-life.js?v=2026-12-26-families';
import {makePigeon} from './fontana-wildlife.js?v=2026-12-26-families';
import {buildParkArchitecture,exitPathX,lawnHeight} from './fontana-architecture.js?v=2026-12-26-families';
// Original 3D reconstruction. The user's photograph is a composition reference,
// never a backdrop, terrain layer, billboard or sampled texture in this scene.
export const PARK_PERIOD=40,PARK_ASPECT=1689/931;
export const parkPhase=t=>((t%PARK_PERIOD)+PARK_PERIOD)%PARK_PERIOD;
export function coverFrame(w,h,focus=.5){const a=w/h,x=Math.min(1,a/PARK_ASPECT),y=Math.min(1,PARK_ASPECT/a);return{x,y,left:(1-x)*focus,top:(1-y)*.45};}
export const PARK_ACTORS=Object.freeze([
 {name:'cyclist',start:26,duration:12,from:-.14,to:1.14},
 {name:'car-ochre',start:1,duration:9,from:-.18,to:1.18},
 {name:'car-blue',start:14,duration:10,from:1.18,to:-.18},
 {name:'family',start:3,duration:36,from:-.18,to:1.18},
 {name:'couple',start:24,duration:36,from:1.18,to:-.18},
 {name:'friends',start:14,duration:36,from:-.18,to:1.18},
 {name:'grandparents',start:5,duration:38,from:1.18,to:-.18}
].map(Object.freeze));
export function actorAt(a,t){const age=parkPhase(t-a.start);return{visible:age<a.duration,x:a.from+(a.to-a.from)*age/a.duration,frame:0};}
const TAU=Math.PI*2;
export function bicycleMotion(t){const time=parkPhase(t),speed=1.28*58/12;return{speed,wheelAngle:-time*speed/.33,crankAngle:-time*TAU*1.5};}
export async function loadFontanaPark(T){
 const loader=new T.TextureLoader(),maps={},textures=[];
 const r=await Promise.allSettled(['leaf','cluster','bark','grass','sky'].map(async name=>{const tex=await loader.loadAsync(new URL(`../img/fondos/fontana/materials/${name}.webp`,import.meta.url).href);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;if(name!=='leaf'){tex.wrapS=tex.wrapT=T.RepeatWrapping;}maps[name]=tex;textures.push(tex);}));
 try{maps.tag=await loader.loadAsync(new URL('assets/juanka-tag.png',import.meta.url).href);maps.tag.colorSpace=T.SRGBColorSpace;maps.tag.anisotropy=4;textures.push(maps.tag);}catch{/* Graffiti is decorative; geometry still works without it. */}
 if(r.some(x=>x.status==='rejected')){textures.forEach(t=>t.dispose());throw Error('Park material unavailable');}
 return{textures,create:()=>createPark(T,maps,textures)};
}
function createPark(T,maps,textures){
 let seed=1179;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const range=(a,b)=>a+(b-a)*rand(),scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.15,400);
 scene.fog=new T.FogExp2('#c6c6ad',.0045);camera.position.set(0,1.3,12);
 const layers=new Map(),staticBatches=new Map(),windShaders=[],swings=[],birds=[];
 let size={width:1,height:1},time=0,px=0,py=0,quality=1,baseCamera={x:0,z:12,lookX:0,lookY:3.4};
 const V=(x,y,z)=>new T.Vector3(x,y,z);
 function layer(name){if(!layers.has(name)){const g=new T.Group();g.name=name;layers.set(name,g);scene.add(g);}return layers.get(name);}
 function material(color,roughness=.85,extra={}){return roughness>=.7&&!extra.metalness&&!extra.bumpMap?new T.MeshLambertMaterial({color,...extra}):new T.MeshStandardMaterial({color,roughness,metalness:0,...extra});}
 function transform(g,pos=[0,0,0],scale=[1,1,1],rot=[0,0,0]){const m=new T.Matrix4().compose(V(...pos),new T.Quaternion().setFromEuler(new T.Euler(...rot)),V(...scale));g.applyMatrix4(m);return g;}
 function batch(name,g,mat,pos,scale,rot,shadow=true){transform(g,pos,scale,rot);const key=name+'|'+mat.uuid;if(!staticBatches.has(key))staticBatches.set(key,{name,mat,parts:[],shadow});staticBatches.get(key).parts.push(g);}
 function box(name,pos,scale,mat,rot=[0,0,0],shadow=true){batch(name,new T.BoxGeometry(1,1,1),mat,pos,scale,rot,shadow);}
 function beam(name,a,b,r1,r2,mat,shadow=true){const p=V(...a),q=V(...b),d=q.clone().sub(p),g=new T.CylinderGeometry(r2,r1,d.length(),7);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));g.translate(...p.add(q).multiplyScalar(.5).toArray());batch(name,g,mat,undefined,undefined,undefined,shadow);}
 function sphere(name,p,s,mat){batch(name,new T.SphereGeometry(1,14,10),mat,p,s);}
 function curved(name,points,r,mat,segments=28){const curve=new T.CatmullRomCurve3(points.map(p=>V(...p))),g=new T.TubeGeometry(curve,segments,r,7,false);if(name.startsWith('18')&&points[0][1]<.3){const p=g.attributes.position;for(let j=0;j<=segments;j++){const c=curve.getPointAt(j/segments),f=1-.94*(j/segments)**1.6;for(let k=0;k<=7;k++){const i=j*8+k;p.setXYZ(i,c.x+(p.getX(i)-c.x)*f,c.y+(p.getY(i)-c.y)*f,c.z+(p.getZ(i)-c.z)*f);}}g.computeVertexNormals();}if(name.startsWith('21')){const u=g.attributes.uv;for(let i=0;i<u.count;i++){const a=u.getX(i);u.setXY(i,u.getY(i),a);}}batch(name,g,mat);}
 function merge(parts){const p=[],n=[],uv=[],colors=[];for(const original of parts){const g=original.index?original.toNonIndexed():original;p.push(...g.attributes.position.array);if(g.attributes.color)colors.push(...g.attributes.color.array);else for(let i=0;i<g.attributes.position.count;i++)colors.push(1,1,1);n.push(...g.attributes.normal.array);if(g.attributes.uv)uv.push(...g.attributes.uv.array);else for(let i=0;i<g.attributes.position.count;i++)uv.push(0,0);if(g!==original)g.dispose();original.dispose();}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g;}
 function canvasTexture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;textures.push(tex);return tex;}
 function wind(mat,amplitude,kind='leaf'){
  mat.onBeforeCompile=s=>{s.uniforms.parkTime={value:0};windShaders.push(s);s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nuniform float parkTime;`);s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vec3 origin=vec3(0.0);
    #ifdef USE_INSTANCING
      origin=instanceMatrix[3].xyz;
    #endif
    float phase=parkTime*${(TAU/40).toFixed(9)};
    float gust=sin(phase*7.0+origin.x*.67+origin.z*.41)*.65+sin(phase*11.0+origin.y*1.7)*.35;
    transformed.x+=gust*${amplitude.toFixed(5)}*pow(uv.y,2.0);
    transformed.z+=sin(phase*9.0+origin.x*.5)*${(amplitude*.38).toFixed(5)}*pow(uv.y,2.0);`);};
  mat.customProgramCacheKey=()=>`fontana-wind-${kind}-${amplitude}`;return mat;
 }
 const steel=material('#3c4843',.65,{metalness:.55}),zinc=material('#8c9693',.7,{metalness:.4}),concrete=material('#a9aaa2'),blue=material('#52697a',.62,{metalness:.2}),yellow=material('#ceb04d',.5),rubber=material('#242b2a');
 maps.bark.repeat.set(1,3);
 const bark=material('#9d927c',.95,{map:maps.bark}),earth=material('#4b4c35'),wood=material('#817768');
 // Cloudy Bogotá daylight, distant aerial perspective and a broad, quiet sun.
 scene.add(new T.HemisphereLight('#e4eef2','#777850',1.6));
 const sun=new T.DirectionalLight('#fff2dc',2.0);sun.position.set(-20,35,15);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-24;sun.shadow.camera.right=24;sun.shadow.camera.top=24;sun.shadow.camera.bottom=-24;sun.shadow.camera.near=1;sun.shadow.camera.far=110;sun.shadow.bias=-.0005;sun.shadow.normalBias=.04;sun.shadow.radius=2;sun.shadow.blurSamples=4;scene.add(sun);scene.add(sun.target);sun.target.position.set(0,0,-9);
 const environment=canvasTexture(512,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#91bbd4');g.addColorStop(.43,'#d9e1dc');g.addColorStop(.52,'#9cae9c');g.addColorStop(.63,'#547044');g.addColorStop(1,'#344c31');c.fillStyle=g;c.fillRect(0,0,w,h);for(let i=0;i<18;i++){c.fillStyle='#f0f4ec44';c.beginPath();c.ellipse((i*79)%w,22+(i*29)%62,45,12,0,0,TAU);c.fill();}for(let x=0;x<w;x+=28){c.fillStyle=x%56?'#445b443f':'#876f5759';c.fillRect(x,112,18,27+(x%23));}});environment.mapping=T.EquirectangularReflectionMapping;scene.environment=environment;scene.environmentIntensity=.65;
 const skyMat=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{map:{value:maps.sky},phase:{value:0},ratio:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.9999,1.0);}',fragmentShader:`uniform sampler2D map;uniform float phase;uniform float ratio;varying vec2 v;void main(){vec2 q=v;float crop=min(1.0,ratio/3.0);q.x=(q.x-.5)*crop+.5+sin(phase)*.012;q.y=(q.y-.5)*.72+.5;gl_FragColor=texture2D(map,q);
#include <colorspace_fragment>
}`});
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),skyMat);sky.frustumCulled=false;sky.renderOrder=-10;layer('01 · sky and distinct cloud field').add(sky);
 // Textured soil and thousands of individual grass blades, not a terrain photo.
 const groundMap=maps.grass.clone();groundMap.repeat.set(66,48);groundMap.needsUpdate=true;textures.push(groundMap);
 const ground=material('#d5d5b8',1,{map:groundMap,vertexColors:true});
 const gg=new T.PlaneGeometry(120,90,70,60);gg.rotateX(-Math.PI/2);gg.translate(0,0,-10);const gp=gg.attributes.position,gc=[];
 for(let i=0;i<gp.count;i++){const x=gp.getX(i),z=gp.getZ(i);gp.setY(i,z< -7?-.055:lawnHeight(x,z)-.012);const patch=.93+.065*Math.sin(x*.31+z*.28)+.025*Math.cos(z*.64);gc.push(patch,patch,patch*.96);}gg.setAttribute('color',new T.Float32BufferAttribute(gc,3));gg.computeVertexNormals();batch('02 · contoured lawn and soil',gg,ground,undefined,undefined,undefined,false);
 const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute([-.012,0,0,.012,0,0,.006,.09,.008,-.005,.09,.008,0,.17,.024],3));blade.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,.53,0,.53,.5,1],2));blade.setIndex([0,1,2,0,2,3,3,2,4]);blade.scale(1,.42,1);blade.computeVertexNormals();
 const grassMat=wind(material('#718c4c',.96,{side:T.DoubleSide}),.055,'grass');
 const grass=new T.InstancedMesh(blade,grassMat,18000),dummy=new T.Object3D(),color=new T.Color();let bladeCount=0;
 for(let i=0;i<18000;i++){const x=i<12000?range(-13,13):range(-35,35),z=i<12000?range(3,19):range(-8,19);if((Math.abs(x-6.7)<1&&z<3&&z>-1)||(z>=-8.45&&z<=18&&(Math.abs(x-exitPathX(z))<1.0||Math.abs(x-exitPathX(z)-5.6)<1.0)))continue;dummy.position.set(x,lawnHeight(x,z),z);dummy.rotation.set(0,range(0,TAU),range(-.12,.12));const s=range(.4,1.25);dummy.scale.set(s,s,s);dummy.updateMatrix();grass.setMatrixAt(bladeCount,dummy.matrix);color.setHSL(range(.21,.26),range(.18,.35),range(.39,.52));grass.setColorAt(bladeCount++,color);}
 grass.count=bladeCount;grass.frustumCulled=false;layer('03 · individual near grass blades').add(grass);
 // Soft contact and canopy shade without a moving, full-resolution shadow pass.
 const contact=canvasTexture(128,128,(ctx,w,h)=>{const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(13,27,13,.42)');g.addColorStop(.55,'rgba(19,32,16,.17)');g.addColorStop(1,'rgba(19,32,16,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);});
 const shadeMat=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false});
 for(const[x,z,r]of[[6.7,2,4.3],[-3.5,-8,1.8],[-14,-23,3],[12,-22,4]]){const o=new T.Mesh(new T.PlaneGeometry(r*2,r*2),shadeMat);o.rotation.x=-Math.PI/2;o.position.set(x,.012,z);layer('04 · contact shade').add(o);}
 const built=buildParkArchitecture(T,{box,batch,beam,curved,sphere,material,canvasTexture,layer,merge,range,rand,textures,maps,steel,zinc,concrete,blue,yellow,rubber,bark});
 // Every tree has its own trunk, branch skeleton and leaf transforms.
 const leafG=new T.PlaneGeometry(.28,.36,1,3),lp=leafG.attributes.position;for(let i=0;i<lp.count;i++)lp.setZ(i,Math.sin(leafG.attributes.uv.getY(i)*Math.PI)*.025);leafG.translate(0,.18,0);leafG.computeVertexNormals();
 const leafMat=wind(material('#ffffff',.72,{map:maps.cluster,alphaTest:.42,side:T.DoubleSide}),.035,'leaves');
 const nearLeaves=[],farLeaves=[];
 function tree(x,z,height,radius,near=false){
  const name=near?'18 · near branching tree and buried root flare':'16 · distant tree trunks';
  const top=[x+range(-.4,.4),height*.62,z+range(-.3,.3)];if(near)sphere(name,[x,-.12,z],[.34,.16,.32],bark);beam(name,[x,-.12,z],top,height*.037,height*.016,bark);
  const tips=[];for(let b=0;b<9;b++){const angle=b*TAU/9+range(-.2,.2),end=[x+Math.cos(angle)*radius*.75,range(.7,.94)*height,z+Math.sin(angle)*radius*.65];const mid=[(top[0]+end[0])*.5,height*.68,(top[2]+end[2])*.5];beam(name,top,mid,height*.014,.04,bark);beam(name,mid,end,.04,.012,bark);tips.push(end);}
  const dest=near?nearLeaves:farLeaves,count=near?1800:380;
  for(let i=0;i<count;i++){const a=rand()*TAU,yy=range(-1,1),r=Math.sqrt(1-yy*yy),s=Math.pow(rand(),.32),tip=tips[i%tips.length];dest.push([tip[0]+Math.cos(a)*r*radius*.48*s,tip[1]+yy*height*.19*s,tip[2]+Math.sin(a)*r*radius*.43*s,range(0,TAU),range(-1.1,1.1),range(1.45,2.8)]);}

 }
 for(const p of[[-18,-25,9,3.8],[-10,-29,8.2,3],[-.8,-31,9,3.8],[9,-27,11,4.8],[19,-24,10,4.2],[29,-28,9,4],[-29,-22,8,3.3]])tree(...p);
 for(let i=0;i<15;i++)tree(-42+i*6,-42-range(0,9),range(8,12),range(3.6,5.5));
 tree(6.7,2.0,7.7,3.7,true);
 // Lower shrubs and middle clusters soften the branching silhouette, as in the full reference.
 for(let i=0;i<650;i++){const a=rand()*TAU,y=range(-1,1),r=Math.sqrt(1-y*y);nearLeaves.push([8.2+Math.cos(a)*r*1.7,2.1+y*1.5,2.3+Math.sin(a)*r*1.2,range(0,TAU),range(-1.1,1.1),range(1.3,2.4)]);}
 for(let i=0;i<180;i++){const a=rand()*TAU,y=range(-1,1),r=Math.sqrt(1-y*y);nearLeaves.push([6.7+Math.cos(a)*r*2.1,5.0+y*1.6,2+Math.sin(a)*r*1.5,range(0,TAU),range(-1,1),range(1.5,2.5)]);}
 for(let i=0;i<20;i++){const a=i*TAU/20;curved('18 · near branching tree and buried root flare',[[7.1,.5,2],[7.6+Math.cos(a)*.5,1.7,2.2+Math.sin(a)*.5],[8.2+Math.cos(a),2.7,2.3+Math.sin(a)]],.025,bark,12);}
 for(const [dx,dz]of[[-.35,.25],[.3,-.25],[.13,.36]]){curved('18 · near branching tree and buried root flare',[[6.7+dx,.05,2+dz],[6.6+dx,.9,2+dz],[6.1+dx,2.3,2.2+dz],[6.6+dx*3,4.3,2.3+dz],[6.6+dx*4,6.3,2.6+dz]],.12,bark,35);}
 function foliage(name,points){points.sort((a,b)=>b[2]-a[2]);const m=new T.InstancedMesh(leafG,leafMat,points.length);for(let i=0;i<points.length;i++){const[x,y,z,a,b,s]=points[i];dummy.position.set(x,y,z);dummy.rotation.set(b,a,range(-1.3,1.3));dummy.scale.setScalar(s);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);color.setRGB(range(.68,.94),range(.75,.95),range(.62,.85));m.setColorAt(i,color);}m.frustumCulled=false;m.castShadow=name.startsWith('19');layer(name).add(m);return m;}
 const fallenMat=wind(material('#9d9c65',1,{map:maps.leaf,alphaTest:.45,side:T.DoubleSide}),.006,'fallen');
 const fallen=new T.InstancedMesh(new T.PlaneGeometry(.08,.15,1,2),fallenMat,65);
 for(let i=0;i<65;i++){dummy.position.set(range(-9,12),.018,range(1,18));dummy.rotation.set(-Math.PI/2,0,range(0,TAU));dummy.scale.setScalar(range(.5,1));dummy.updateMatrix();fallen.setMatrixAt(i,dummy.matrix);}layer('28 · separate fallen leaves').add(fallen);
 const near=foliage('19 · near individually moving leaves',nearLeaves),far=foliage('17 · distant independently moving canopies',farLeaves);
 // Palms: segmented trunk, curved fronds and hundreds of separate leaflets.
 const palmLeaf=wind(material('#69794a',.9,{side:T.DoubleSide}),.085,'palm');
 for(const[x,z,h]of[[-3.7,-8.1,9.0],[2.5,-25,6.4]]){
  beam('20 · palm trunks',[x,0,z],[x+.1,h,z],.24,.12,bark);
  for(let y=.2;y<h;y+=.2)batch('20 · palm trunks',new T.TorusGeometry(.15+(1-y/h)*.07,.011,4,8),wood,[x+.1*y/h,y,z],[1,1,1],[Math.PI/2,0,0],false);
  for(let f=0;f<20;f++){const a=f*TAU/20,ps=[];for(let j=0;j<=34;j++){const t=j/34;ps.push([x+Math.cos(a)*t*2.65,h+.12+Math.sin(t*Math.PI)*.65-t*t*.8,z+Math.sin(a)*t*2.65]);}curved('21 · palm fronds',ps,.017,palmLeaf,18);for(let j=1;j<34;j++)for(const sign of[-1,1]){const p=ps[j],t=j/34,span=Math.sin(t*Math.PI)*.92;const leaf=new T.Shape();leaf.moveTo(0,0);leaf.quadraticCurveTo(span*.48,.07,span,0);leaf.quadraticCurveTo(span*.48,-.07,0,0);const g=new T.ShapeGeometry(leaf,3);const attr=g.attributes.position;for(let k=0;k<attr.count;k++)attr.setZ(k,Math.sin(attr.getX(k)/Math.max(.01,span)*Math.PI)*.05);const uv=g.attributes.uv;for(let k=0;k<uv.count;k++)uv.setXY(k,(attr.getY(k)/.14)+.5,attr.getX(k)/Math.max(.01,span));g.computeVertexNormals();batch('21 · palm fronds',g,palmLeaf,p,[1,1,1],[-.25*sign,a+sign*1.0,-.35],false);}}
 }
 const streetLife=makeStreetLife(T,layer,merge,{canvasTexture});
 const wireY=built.wireY;swings.push(...built.swings);
 // Bicycle/rider, modeled in real units. Wheels and pedal-linked legs animate.
 const cycle=new T.Group();layer('26 · bicycle with pedalling rider').add(cycle);
 function cm(g,mat,p=[0,0,0],s=[1,1,1]){const m=new T.Mesh(g,mat);m.position.set(...p);m.scale.set(...s);cycle.add(m);return m;}
 function cb(a,b,r,mat){const d=V(...b).sub(V(...a)),m=cm(new T.CylinderGeometry(r,r,d.length(),7),mat,V(...a).add(V(...b)).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;}
 const wheels=[];for(const x of[-.56,.59]){const g=new T.Group();g.position.set(x,.35,0);g.add(new T.Mesh(new T.TorusGeometry(.33,.025,7,32),rubber));const pieces=[new T.TorusGeometry(.305,.008,4,32)];for(let i=0;i<36;i++){const p=new T.CylinderGeometry(.002,.002,.61,3);p.rotateZ(i*TAU/36);pieces.push(p);}g.add(new T.Mesh(merge(pieces),zinc));cycle.add(g);wheels.push(g);}
 for(const[a,b]of[[[-.56,.35,0],[0,.37,0]],[[0,.37,0],[.03,.88,0]],[[.03,.88,0],[-.56,.35,0]],[[.03,.88,0],[.43,.84,0]],[[.43,.84,0],[0,.37,0]],[[.43,.84,0],[.59,.35,0]]])cb(a,b,.018,steel);
 cb([.03,.88,0],[.03,1.0,0],.015,zinc);cm(new T.BoxGeometry(.24,.045,.12),rubber,[.015,1.01,0]);cb([.43,.84,0],[.45,1.04,0],.015,zinc);cb([.45,1.04,-.18],[.45,1.04,.18],.013,steel);
 const jacket=material('#44514f'),pants=material('#34434a'),skin=material('#b79a82'),shoe=material('#8c918c');
 cm(new T.SphereGeometry(1,16,12),jacket,[.05,1.25,0],[.18,.31,.13]).rotation.z=-.43;
 cm(new T.SphereGeometry(.105,14,10),skin,[.22,1.59,0]);cm(new T.SphereGeometry(1,14,10),rubber,[.21,1.65,0],[.13,.085,.11]);
 for(const s of[-1,1]){cb([.15,1.40,s*.11],[.34,1.19,s*.17],.043,jacket);cb([.34,1.19,s*.17],[.45,1.04,s*.17],.033,jacket);}
 // Chain, crank housing, hubs, braking cables and mudguards.
 const ring=cm(new T.TorusGeometry(.105,.012,6,24),zinc,[0,.37,.085]);
 for(const x of[-.56,.59]){cm(new T.CylinderGeometry(.04,.04,.16,10),zinc,[x,.35,0]).rotation.x=Math.PI/2;const fender=cm(new T.TorusGeometry(.36,.013,5,24,Math.PI*.82),steel,[x,.35,0]);fender.rotation.z=.28;}
 for(const a of[-.03,.03])cb([-.56,.35,a],[0,.28,a+.095],.0035,rubber);
 cb([-.56,.35,.1],[.02,.46,.1],.0035,rubber);
 cb([.44,1.0,-.17],[.56,.47,-.035],.003,rubber);
 // Rounded jacket panels, trousers and a helmet with ventilation strips.
 cm(new T.SphereGeometry(1,16,10),jacket,[.02,1.18,-.08],[.13,.19,.09]).rotation.z=-.43;
 const pack=cm(new T.SphereGeometry(1,16,10),material('#5e6357'),[-.10,1.30,-.01],[.095,.19,.15]);pack.rotation.z=-.43;
 for(const side of[-1,1]){cb([.13,1.40,side*.12],[.40,1.09,side*.17],.009,material('#b0b4a7'));cm(new T.SphereGeometry(.035,10,8),skin,[.45,1.04,side*.17],[1,.7,.65]);}
 for(const z of[-.055,0,.055]){const vent=cm(new T.SphereGeometry(1,12,8),material('#62716e'),[.215,1.705,z],[.071,.014,.008]);vent.rotation.z=-.1;}
 cm(new T.SphereGeometry(1,12,8),material('#414f50'),[.29,1.605,0],[.045,.011,.09]);
 const legs=[];for(const s of[-1,1])legs.push({s,thigh:cm(new T.CylinderGeometry(.052,.046,1,8),pants),shin:cm(new T.CylinderGeometry(.04,.035,1,8),pants),foot:cm(new T.BoxGeometry(.22,.065,.085),shoe),crank:cm(new T.CylinderGeometry(.009,.009,1,5),zinc)});
 function segment(m,a,b){const d=b.clone().sub(a);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());m.scale.y=d.length();}
 // Bake static bicycle/rider parts into a few draws; wheels and pedalling stay articulated.
 const moving=new Set([...wheels,...legs.flatMap(l=>[l.thigh,l.shin,l.foot,l.crank])]),bikeBatches=new Map();cycle.updateMatrixWorld(true);
 for(const mesh of [...cycle.children]){if(!mesh.isMesh||moving.has(mesh))continue;const m=mesh.material,key=m.type+'|'+m.color.getHexString()+'|'+m.roughness+'|'+m.metalness;if(!bikeBatches.has(key))bikeBatches.set(key,{mat:m,parts:[]});const g=mesh.geometry.clone();g.applyMatrix4(mesh.matrix);bikeBatches.get(key).parts.push(g);cycle.remove(mesh);mesh.geometry.dispose();}
 for(const{mat,parts}of bikeBatches.values())cycle.add(new T.Mesh(merge(parts),mat));
 // Small birds with folded / beating wings. They land smoothly, remain, then leave.
 for(let i=0;i<3;i++){const bird=makePigeon(T);layer('27 · anatomically modeled perching pigeons').add(bird.g);birds.push({...bird,x:[-10.5,-1.3,2.6][i],direction:i===1?-1:1,delay:[0,8,20][i]});}
 // Static objects are merged by layer/material, keeping draw calls bounded.
 for(const{parts,mat,name,shadow}of staticBatches.values()){const m=new T.Mesh(merge(parts),mat);m.castShadow=shadow;m.receiveShadow=true;layer(name).add(m);}
 let activeRenderer;
 function resize(w,h){size={width:w,height:h};camera.aspect=w/h;skyMat.uniforms.ratio.value=w/h;const portrait=w/h<.9;if(built.resize(portrait)&&activeRenderer)activeRenderer.shadowMap.needsUpdate=true;camera.fov=portrait?66:53;baseCamera={x:portrait?4.5:0,z:portrait?15.5:12,lookX:portrait?.8:0,lookY:portrait?3.7:3.4};camera.position.set(baseCamera.x,1.30,baseCamera.z);camera.lookAt(baseCamera.lookX,baseCamera.lookY,-18);camera.updateProjectionMatrix();quality=portrait?.65:1;grass.count=Math.floor(bladeCount*quality);near.count=Math.floor(nearLeaves.length*(portrait?.8:1));}
 function animate(t,input={}){time=parkPhase(t);sun.intensity=input.reduced?2.15:2.12+Math.sin(time*TAU/40*2)*.06;const phase=time*TAU/40;camera.position.x=baseCamera.x;camera.lookAt(baseCamera.lookX,baseCamera.lookY,-18);for(const s of windShaders)s.uniforms.parkTime.value=input.reduced?0:time;skyMat.uniforms.phase.value=input.reduced?0:phase;swings.forEach((g,i)=>g.rotation.x=input.reduced?0:Math.sin(phase*(7+i)+i*1.3)*.065);
  streetLife.animate(time,PARK_ACTORS,actorAt,input.reduced);
  const a=actorAt(PARK_ACTORS[0],time);cycle.visible=a.visible;cycle.position.set((a.x-.5)*58,0,-12.05);const drive=bicycleMotion(time),pedal=drive.crankAngle;wheels.forEach(w=>w.rotation.z=drive.wheelAngle);for(const l of legs){const angle=pedal+(l.s<0?Math.PI:0),hip=V(.01,1.03,l.s*.09),foot=V(Math.cos(angle)*.165,.37+Math.sin(angle)*.165,l.s*.11),direction=foot.clone().sub(hip),distance=Math.min(.859,direction.length()),along=(.42*.42-.44*.44+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,.42*.42-along*along));direction.normalize();const across=V(-direction.y,direction.x,0).normalize(),mid=hip.clone().addScaledVector(direction,along).addScaledVector(across,height);segment(l.thigh,hip,mid);segment(l.shin,mid,foot);segment(l.crank,V(0,.37,l.s*.11),foot);l.foot.position.copy(foot);}
  for(const b of birds){const age=parkPhase(time-b.delay),arrive=age<4,rest=age>=4&&age<19,leave=age>=19&&age<23;let x=b.x,y=wireY(x)+.145,z=-8.7;const ease=q=>q*q*(3-2*q);if(arrive){const k=1-ease(age/4);x-=b.direction*k*42;y+=k*6+Math.sin(k*Math.PI)*2;z-=k*5;}if(leave){const k=ease((age-19)/4);x+=b.direction*k*42;y+=k*12;z-=k*8;}const unfold=arrive?Math.max(0,Math.min(1,(4-age)/.65)):leave?Math.min(1,(age-19)/.35):0,flight=unfold*unfold*(3-2*unfold);b.g.visible=!input.reduced&&(arrive||rest||leave);b.g.position.set(x,y,z);b.g.rotation.y=(b.direction<0?Math.PI:0)+(1-flight)*(b.direction<0?Math.PI/2:-Math.PI/2);b.g.rotation.z=Math.sin(age*7)*.035*flight;b.feet.scale.y=1-.62*flight;b.wings.forEach((w,i)=>{w.rotation.x=(i?1:-1)*(1.10*(1-flight)+Math.sin(age*27)*.95*flight);w.scale.z=.48+.52*flight;});}
 }
 resize(innerWidth,innerHeight);animate(0);
 return{scene,camera,resize,animate,configureRenderer(renderer){activeRenderer=renderer;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.VSMShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;},snapshot:()=>({representation:'modeled-3d',usesPhotograph:false,period:40,time,layers:layers.size,layerNames:[...layers.keys()],crop:coverFrame(size.width,size.height,size.width/size.height<.9?.405:.5),foregroundCrop:coverFrame(size.width,size.height,.5),actors:PARK_ACTORS.filter(a=>actorAt(a,time).visible).map(a=>({name:a.name,...actorAt(a,time)})),people:streetLife.count,walkingGroups:streetLife.groups,birdPerches:birds.map(b=>({x:b.x,direction:b.direction})),birds:birds.filter(b=>b.g.visible).length,resolution:{...size},parallax:{x:px,y:py},instances:{grass:grass.count,nearLeaves:near.count,distantLeaves:far.count},camera:{fov:camera.fov,aspect:camera.aspect}})};
}
