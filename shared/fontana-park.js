// Original 3D reconstruction. The user's photograph is a composition reference,
// never a backdrop, terrain layer, billboard or sampled texture in this scene.
export const PARK_PERIOD=40,PARK_ASPECT=1689/931;
export const parkPhase=t=>((t%PARK_PERIOD)+PARK_PERIOD)%PARK_PERIOD;
export function coverFrame(w,h,focus=.5){const a=w/h,x=Math.min(1,a/PARK_ASPECT),y=Math.min(1,PARK_ASPECT/a);return{x,y,left:(1-x)*focus,top:(1-y)*.45};}
export const PARK_ACTORS=Object.freeze([{name:'cyclist',start:26,duration:12,from:-.14,to:1.14,fps:0,frame:0}]);
export function actorAt(a,t){const age=parkPhase(t-a.start);return{visible:age<a.duration,x:a.from+(a.to-a.from)*age/a.duration,frame:0};}
const TAU=Math.PI*2;
export async function loadFontanaPark(T){
 const loader=new T.TextureLoader(),maps={},textures=[];
 const r=await Promise.allSettled(['leaf','cluster','bark','grass','sky'].map(async name=>{const tex=await loader.loadAsync(new URL(`../img/fondos/fontana/materials/${name}.webp`,import.meta.url).href);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;if(name!=='leaf'){tex.wrapS=tex.wrapT=T.RepeatWrapping;}maps[name]=tex;textures.push(tex);}));
 if(r.some(x=>x.status==='rejected')){textures.forEach(t=>t.dispose());throw Error('Park material unavailable');}
 return{textures,create:()=>createPark(T,maps,textures)};
}
function createPark(T,maps,textures){
 let seed=1179;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 const range=(a,b)=>a+(b-a)*rand(),scene=new T.Scene(),camera=new T.PerspectiveCamera(53,1,.15,250);
 scene.fog=new T.FogExp2('#aab9bd',.007);camera.position.set(0,1.3,12);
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
 function merge(parts){const p=[],n=[],uv=[];for(const original of parts){const g=original.index?original.toNonIndexed():original;p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);if(g.attributes.uv)uv.push(...g.attributes.uv.array);else for(let i=0;i<g.attributes.position.count;i++)uv.push(0,0);if(g!==original)g.dispose();original.dispose();}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));return g;}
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
 const bark=material('#9a9680',.95,{map:maps.bark}),earth=material('#4b4c35'),wood=material('#817768');
 // Cloudy Bogotá daylight, distant aerial perspective and a broad, quiet sun.
 scene.add(new T.HemisphereLight('#e4eef2','#68704b',2.0));
 const sun=new T.DirectionalLight('#fff2dc',2.0);sun.position.set(-20,35,15);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-24;sun.shadow.camera.right=24;sun.shadow.camera.top=24;sun.shadow.camera.bottom=-24;sun.shadow.camera.near=1;sun.shadow.camera.far=110;sun.shadow.bias=-.0005;sun.shadow.normalBias=.04;sun.shadow.radius=2;sun.shadow.blurSamples=4;scene.add(sun);scene.add(sun.target);sun.target.position.set(0,0,-9);
 const skyMat=new T.ShaderMaterial({depthTest:false,depthWrite:false,toneMapped:false,uniforms:{map:{value:maps.sky},phase:{value:0},ratio:{value:1}},vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,.9999,1.0);}',fragmentShader:`uniform sampler2D map;uniform float phase;uniform float ratio;varying vec2 v;void main(){vec2 q=v;float crop=min(1.0,ratio/3.0);q.x=(q.x-.5)*crop+.5+sin(phase)*.012;q.y=(q.y-.5)*.72+.5;gl_FragColor=texture2D(map,q);
#include <colorspace_fragment>
}`});
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),skyMat);sky.frustumCulled=false;sky.renderOrder=-10;layer('01 · sky and distinct cloud field').add(sky);
 // Textured soil and thousands of individual grass blades, not a terrain photo.
 const groundMap=maps.grass.clone();groundMap.repeat.set(90,65);groundMap.needsUpdate=true;textures.push(groundMap);
 const ground=material('#e0e4d2',1,{map:groundMap});box('02 · lawn and soil',[0,-.09,-10],[120,.15,90],ground,[0,0,0],false);
 const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute([-.012,0,0,.012,0,0,.006,.09,.008,-.005,.09,.008,0,.17,.024],3));blade.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,.53,0,.53,.5,1],2));blade.setIndex([0,1,2,0,2,3,3,2,4]);blade.scale(1,.42,1);blade.computeVertexNormals();
 const grassMat=wind(material('#718c4c',.96,{side:T.DoubleSide}),.055,'grass');
 const grass=new T.InstancedMesh(blade,grassMat,18000),dummy=new T.Object3D(),color=new T.Color();let bladeCount=0;
 for(let i=0;i<18000;i++){const x=i<12000?range(-13,13):range(-35,35),z=i<12000?range(3,19):range(-8,19);if(Math.abs(x-6.7)<1&&z<3&&z>-1)continue;dummy.position.set(x,0,z);dummy.rotation.set(0,range(0,TAU),range(-.12,.12));const s=range(.4,1.25);dummy.scale.set(s,s,s);dummy.updateMatrix();grass.setMatrixAt(bladeCount,dummy.matrix);color.setHSL(range(.19,.26),range(.26,.45),range(.38,.52));grass.setColorAt(bladeCount++,color);}
 grass.count=bladeCount;grass.frustumCulled=false;layer('03 · individual near grass blades').add(grass);
 // Soft contact and canopy shade without a moving, full-resolution shadow pass.
 const contact=canvasTexture(128,128,(ctx,w,h)=>{const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(13,27,13,.42)');g.addColorStop(.55,'rgba(19,32,16,.17)');g.addColorStop(1,'rgba(19,32,16,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);});
 const shadeMat=new T.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false});
 for(const[x,z,r]of[[6.7,2,4.3],[-3.5,-8,1.8],[-14,-23,3],[12,-22,4]]){const o=new T.Mesh(new T.PlaneGeometry(r*2,r*2),shadeMat);o.rotation.x=-Math.PI/2;o.position.set(x,.012,z);layer('04 · contact shade').add(o);}
 const seamMaterial=material('#83877f');
 const roadTex=canvasTexture(256,256,(ctx,w,h)=>{ctx.fillStyle='#858887';ctx.fillRect(0,0,w,h);for(let i=0;i<14000;i++){const v=Math.floor(range(95,165));ctx.fillStyle=`rgba(${v},${v},${v},.15)`;ctx.fillRect(rand()*w,rand()*h,1,1);}});roadTex.wrapS=roadTex.wrapT=T.RepeatWrapping;roadTex.repeat.set(30,2);
 box('05 · asphalt',[0,-.035,-12],[110,.1,3.25],material('#b5b3a9',1,{map:roadTex}),undefined,false);
 for(const z of[-9.7,-14.35]){box('06 · pavements and curbs',[0,.025,z],[110,.15,1.15],concrete);for(let x=-45;x<45;x+=1.7)box('06 · pavements and curbs',[x,.103,z],[.012,.005,1.15],seamMaterial);}
 for(const z of[-10.32,-13.73])box('06 · pavements and curbs',[0,.045,z],[110,.22,.18],material('#c7c6b7'));
 // Brickwork is recreated from individual courses in a local repeatable material.
 const brickMap=canvasTexture(512,512,(ctx,w,h)=>{ctx.fillStyle='#797367';ctx.fillRect(0,0,w,h);for(let row=0;row<32;row++)for(let col=-1;col<9;col++){ctx.fillStyle=`hsl(${range(20,28)} 30% ${range(38,49)}%)`;ctx.fillRect(col*64+(row%2)*32,row*16,62,14);}for(let i=0;i<35000;i++){ctx.fillStyle=rand()<.5?'#ffffff0b':'#1b150d10';ctx.fillRect(rand()*w,rand()*h,1,1);}});brickMap.wrapS=brickMap.wrapT=T.RepeatWrapping;brickMap.repeat.set(3,5);
 const brick=material('#c4ad96',.92,{map:brickMap,bumpMap:brickMap,bumpScale:.035}),trim=material('#bbbdb1'),glass=material('#57676c',.29,{metalness:.25}),roof=material('#6b6760');
 for(let i=0;i<8;i++){const x=-29+i*5.4,z=-35-range(0,4),h=range(8.2,10.5);box('07 · brick apartment volumes',[x,h/2,z],[5.05,h,8],brick);const shape=new T.Shape();shape.moveTo(-2.525,0);shape.lineTo(2.525,0);shape.lineTo(0,1.39);shape.closePath();const gable=new T.ShapeGeometry(shape);const u=gable.attributes.uv;for(let k=0;k<u.count;k++)u.setXY(k,u.getX(k)/5,u.getY(k)/10);batch('07 · brick apartment volumes',gable,brick,[x,h,z+4.02]);for(let f=0;f<4;f++)for(const side of[-1,1]){for(const dx of[-.62,.62])box('08 · recessed windows and frames',[x+side*1.30+dx,1.3+f*2.15,z+4.09],[.07,1.48,.18],trim);for(const dy of[-.72,.72])box('08 · recessed windows and frames',[x+side*1.30,1.3+f*2.15+dy,z+4.09],[1.30,.07,.18],trim);box('08 · recessed windows and frames',[x+side*1.30,1.3+f*2.15,z+4.035],[1.16,1.36,.035],glass);box('08 · recessed windows and frames',[x+side*1.30,1.3+f*2.15,z+4.16],[.045,1.26,.04],zinc);}for(const s of[-1,1])box('09 · pitched roofs',[x+s*1.26,h+.7,z],[2.9,.18,8.5],roof,[0,0,-s*.48]);}
 const plaster=material('#ccc9ad',.98);box('10 · distant cream tower',[2,9.2,-50],[7,18.4,7],plaster);for(let i=0;i<10;i++){box('10 · distant cream tower',[5.53,.9+i*1.65,-49],[.02,.7,.45],glass);box('10 · distant cream tower',[2,1+i*1.65,-46.47],[7,.025,.02],trim);}
 // Open playground: complete pieces have real depth and changing occlusion.
 for(const x of[-4.7,-3.3])for(const z of[-22.7,-21.3])beam('11 · playground tower',[x,0,z],[x,2.65,z],.065,.065,blue);
 box('11 · playground tower',[-4,1.2,-22],[1.7,.13,1.7],wood);
 batch('11 · playground tower',new T.ConeGeometry(1.4,.95,4),yellow,[-4,3.0,-22],[1,1,1],[0,Math.PI/4,0]);
 for(const z of[-22.8,-21.2])for(let x=-4.7;x<-3.1;x+=.23)beam('11 · playground tower',[x,1.2,z],[x,2.05,z],.025,.025,yellow);
 for(let j=0;j<7;j++)beam('12 · ladder and slide',[-3.2,j*.19,-22.7],[-2.6,j*.19,-22.7],.027,.027,zinc);
 const slidePoints=Array.from({length:26},(_,i)=>{const t=i/25;return[-4-2.4*t,1.27*(1-t)**1.3+.12,-21.14]});
 for(const side of[-1,1])curved('12 · ladder and slide',slidePoints.map(p=>[p[0],p[1]+.12,p[2]+side*.36]),.055,yellow);
 for(let j=0;j<25;j++){const a=slidePoints[j],b=slidePoints[j+1],angle=Math.atan2(b[1]-a[1],b[0]-a[0]);box('12 · ladder and slide',[(a[0]+b[0])/2,(a[1]+b[1])/2,a[2]],[Math.hypot(b[0]-a[0],b[1]-a[1])+.015,.045,.68],yellow,[0,0,angle]);}
 for(const x of[.5,4.2]){beam('13 · swing frame',[x,0,-23.8],[x,2.6,-22.8],.055,.055,blue);beam('13 · swing frame',[x,0,-21.8],[x,2.6,-22.8],.055,.055,blue);}beam('13 · swing frame',[.3,2.6,-22.8],[4.4,2.6,-22.8],.06,.06,blue);
 for(let i=0;i<2;i++){const g=new T.Group();g.position.set(1.4+i*1.8,2.57,-22.8);for(const x of[-.23,.23]){const chain=new T.Mesh(new T.CylinderGeometry(.009,.009,1.93,5),zinc);chain.position.set(x,-.965,0);g.add(chain);}const seat=new T.Mesh(new T.BoxGeometry(.56,.055,.27),rubber);seat.position.y=-1.94;g.add(seat);layer('14 · independent swing seats').add(g);swings.push(g);}
 for(let x=-45;x<=45;x+=.28)beam('15 · open metal fence',[x,0,-17.5],[x,1.15,-17.5],.012,.012,steel,false);
 for(const y of[.15,.9])beam('15 · open metal fence',[-45,y,-17.5],[45,y,-17.5],.025,.025,steel,false);
 // Every tree has its own trunk, branch skeleton and leaf transforms.
 const leafG=new T.PlaneGeometry(.28,.36,1,3),lp=leafG.attributes.position;for(let i=0;i<lp.count;i++)lp.setZ(i,Math.sin(leafG.attributes.uv.getY(i)*Math.PI)*.025);leafG.translate(0,.18,0);leafG.computeVertexNormals();
 const leafMat=wind(material('#ffffff',.72,{map:maps.cluster,alphaTest:.42,side:T.DoubleSide}),.035,'leaves');
 const nearLeaves=[],farLeaves=[];
 function tree(x,z,height,radius,near=false){
  const name=near?'18 · near branching tree and exposed roots':'16 · distant tree trunks';
  const top=[x+range(-.4,.4),height*.62,z+range(-.3,.3)];beam(name,[x,0,z],top,height*.037,height*.016,bark);
  const tips=[];for(let b=0;b<9;b++){const angle=b*TAU/9+range(-.2,.2),end=[x+Math.cos(angle)*radius*.75,range(.7,.94)*height,z+Math.sin(angle)*radius*.65];const mid=[(top[0]+end[0])*.5,height*.68,(top[2]+end[2])*.5];beam(name,top,mid,height*.014,.04,bark);beam(name,mid,end,.04,.012,bark);tips.push(end);}
  const dest=near?nearLeaves:farLeaves,count=near?2500:450;
  for(let i=0;i<count;i++){const a=rand()*TAU,yy=range(-1,1),r=Math.sqrt(1-yy*yy),s=.72+.28*rand();dest.push([x+Math.cos(a)*r*radius*s,height*(near?.62:.82)+yy*height*(near?.43:.26)*s,z+Math.sin(a)*r*radius*.73*s,range(0,TAU),range(-1.1,1.1),range(1.5,3.2)]);}
  if(near)for(let i=0;i<9;i++){const a=i*TAU/9;curved(name,[[x,.25,z],[x+Math.cos(a)*.5,.22,z+Math.sin(a)*.5],[x+Math.cos(a)*1.4,.07,z+Math.sin(a)*1.4],[x+Math.cos(a)*2.1,.01,z+Math.sin(a)*2.1]],.095,bark,20);}
 }
 for(const p of[[-18,-25,9,3.8],[-10,-29,8.2,3],[-.8,-31,9,3.8],[9,-27,11,4.8],[19,-24,10,4.2],[29,-28,9,4],[-29,-22,8,3.3]])tree(...p);
 for(let i=0;i<15;i++)tree(-42+i*6,-42-range(0,9),range(8,12),range(3.6,5.5));
 tree(6.7,2.0,7.7,3.7,true);
 for(const [dx,dz]of[[-.35,.25],[.3,-.25],[.13,.36]]){curved('18 · near branching tree and exposed roots',[[6.7+dx,.05,2+dz],[6.6+dx,.9,2+dz],[6.1+dx,2.3,2.2+dz],[6.6+dx*3,4.3,2.3+dz],[6.6+dx*4,6.3,2.6+dz]],.12,bark,35);}
 function foliage(name,points){points.sort((a,b)=>b[2]-a[2]);const m=new T.InstancedMesh(leafG,leafMat,points.length);for(let i=0;i<points.length;i++){const[x,y,z,a,b,s]=points[i];dummy.position.set(x,y,z);dummy.rotation.set(b,a,range(-1.3,1.3));dummy.scale.setScalar(s);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);color.setRGB(range(.78,1),range(.87,1),range(.75,.95));m.setColorAt(i,color);}m.frustumCulled=false;m.castShadow=name.startsWith('19');layer(name).add(m);return m;}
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
 // Concrete utility pole, hardware and separate sagging cables.
 beam('22 · pole and fittings',[.35,0,-8.7],[.35,10,-8.7],.17,.10,concrete);beam('22 · pole and fittings',[-.45,9.3,-8.7],[1.1,9.3,-8.7],.04,.04,zinc);
 for(const x of[-.35,.05,.5,.95]){batch('22 · pole and fittings',new T.CylinderGeometry(.055,.055,.23,7),wood,[x,9.55,-8.7]);}
 const wireY=x=>9.55-.55*Math.sin(Math.abs(x-.35)/40*Math.PI);
 for(let i=0;i<4;i++){const points=Array.from({length:50},(_,j)=>{const x=-45+j*90/49;return[x,wireY(x)+i*.24,-8.7-i*.16];});curved('23 · utility cables',points,.009,rubber,70);}
 box('22 · pole and fittings',[.35,9.7,-8.5],[.35,.45,.25],zinc);
 for(const x of[3.6,4.1]){for(let i=0;i<8;i++){const a=i*TAU/8;beam('24 · wire bins',[x+Math.cos(a)*.2,.1,-8.6+Math.sin(a)*.2],[x+Math.cos(a)*.2,.95,-8.6+Math.sin(a)*.2],.009,.009,zinc);}for(const y of[.15,.95])batch('24 · wire bins',new T.TorusGeometry(.21,.018,4,12),zinc,[x,y,-8.6],[1,1,1],[Math.PI/2,0,0]);}
 for(const x of[-8,-7.5,7.5,8])beam('25 · yellow bollards',[x,0,-9.5],[x,.62,-9.5],.035,.03,yellow);
 // Bicycle/rider, modeled in real units. Wheels and pedal-linked legs animate.
 const cycle=new T.Group();layer('26 · bicycle with pedalling rider').add(cycle);
 function cm(g,mat,p=[0,0,0],s=[1,1,1]){const m=new T.Mesh(g,mat);m.position.set(...p);m.scale.set(...s);cycle.add(m);return m;}
 function cb(a,b,r,mat){const d=V(...b).sub(V(...a)),m=cm(new T.CylinderGeometry(r,r,d.length(),7),mat,V(...a).add(V(...b)).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;}
 const wheels=[];for(const x of[-.56,.59]){const g=new T.Group();g.position.set(x,.35,0);g.add(new T.Mesh(new T.TorusGeometry(.33,.025,7,32),rubber));const pieces=[new T.TorusGeometry(.305,.008,4,32)];for(let i=0;i<12;i++){const p=new T.CylinderGeometry(.002,.002,.61,3);p.rotateZ(i*TAU/12);pieces.push(p);}g.add(new T.Mesh(merge(pieces),zinc));cycle.add(g);wheels.push(g);}
 for(const[a,b]of[[[-.56,.35,0],[0,.37,0]],[[0,.37,0],[.03,.88,0]],[[.03,.88,0],[-.56,.35,0]],[[.03,.88,0],[.43,.84,0]],[[.43,.84,0],[0,.37,0]],[[.43,.84,0],[.59,.35,0]]])cb(a,b,.018,steel);
 cb([.03,.88,0],[.03,1.0,0],.015,zinc);cm(new T.BoxGeometry(.24,.045,.12),rubber,[.015,1.01,0]);cb([.43,.84,0],[.45,1.04,0],.015,zinc);cb([.45,1.04,-.18],[.45,1.04,.18],.013,steel);
 const jacket=material('#44514f'),pants=material('#34434a'),skin=material('#b79a82'),shoe=material('#8c918c');
 cm(new T.SphereGeometry(1,16,12),jacket,[.05,1.25,0],[.18,.31,.13]).rotation.z=-.43;
 cm(new T.SphereGeometry(.105,14,10),skin,[.22,1.59,0]);cm(new T.SphereGeometry(1,14,10),rubber,[.21,1.65,0],[.13,.085,.11]);
 for(const s of[-1,1]){cb([.15,1.40,s*.11],[.34,1.19,s*.17],.043,jacket);cb([.34,1.19,s*.17],[.45,1.04,s*.17],.033,jacket);}
 const legs=[];for(const s of[-1,1])legs.push({s,thigh:cm(new T.CylinderGeometry(.052,.046,1,8),pants),shin:cm(new T.CylinderGeometry(.04,.035,1,8),pants),foot:cm(new T.BoxGeometry(.22,.065,.085),shoe),crank:cm(new T.CylinderGeometry(.009,.009,1,5),zinc)});
 function segment(m,a,b){const d=b.clone().sub(a);m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());m.scale.y=d.length();}
 // Small birds with folded / beating wings. They land smoothly, remain, then leave.
 for(let i=0;i<3;i++){const g=new T.Group(),m=material('#343b3b');const body=new T.Mesh(new T.SphereGeometry(1,10,7),m);body.scale.set(.09,.055,.055);g.add(body);const head=new T.Mesh(new T.SphereGeometry(.038,8,6),m);head.position.set(.072,.037,0);g.add(head);const wings=[];for(const s of[-1,1]){const w=new T.Mesh(new T.SphereGeometry(1,8,5),m);w.position.z=s*.04;w.scale.set(.11,.015,.12);g.add(w);wings.push(w);}layer('27 · perching birds').add(g);birds.push({g,wings,x:-7+i*1.2,delay:i*1.1});}
 // Static objects are merged by layer/material, keeping draw calls bounded.
 for(const{parts,mat,name,shadow}of staticBatches.values()){const m=new T.Mesh(merge(parts),mat);m.castShadow=shadow;m.receiveShadow=true;layer(name).add(m);}
 function resize(w,h){size={width:w,height:h};camera.aspect=w/h;skyMat.uniforms.ratio.value=w/h;const portrait=w/h<.9;camera.fov=portrait?66:53;baseCamera={x:portrait?4.5:0,z:portrait?15.5:12,lookX:portrait?.8:0,lookY:portrait?3.7:3.4};camera.position.set(baseCamera.x,1.30,baseCamera.z);camera.lookAt(baseCamera.lookX,baseCamera.lookY,-18);camera.updateProjectionMatrix();quality=portrait?.65:1;grass.count=Math.floor(bladeCount*quality);near.count=Math.floor(nearLeaves.length*(portrait?.8:1));}
 function animate(t,input={}){time=parkPhase(t);sun.intensity=input.reduced?2:1.94+Math.sin(time*TAU/40*2)*.08;const phase=time*TAU/40,dt=input.dt??1/30,follow=1-Math.exp(-dt*2.4);px+=((input.active?(input.x-.5)*.10:0)-px)*follow;py+=((input.active?(input.y-.5)*.035:0)-py)*follow;camera.position.x=baseCamera.x+px;camera.lookAt(baseCamera.lookX+px*.35,baseCamera.lookY+py,-18);for(const s of windShaders)s.uniforms.parkTime.value=input.reduced?0:time;skyMat.uniforms.phase.value=input.reduced?0:phase;swings.forEach((g,i)=>g.rotation.x=input.reduced?0:Math.sin(phase*(7+i)+i*1.3)*.065);
  const a=actorAt(PARK_ACTORS[0],time);cycle.visible=a.visible;cycle.position.set((a.x-.5)*58,0,-12.05);const pedal=phase*60;wheels.forEach(w=>w.rotation.z=-time*((1.28*58/12)/.33));for(const l of legs){const angle=pedal+(l.s<0?Math.PI:0),hip=V(.01,1.03,l.s*.09),foot=V(Math.cos(angle)*.165,.37+Math.sin(angle)*.165,l.s*.11),direction=foot.clone().sub(hip),distance=Math.min(.859,direction.length()),along=(.42*.42-.44*.44+distance*distance)/(2*distance),height=Math.sqrt(Math.max(0,.42*.42-along*along));direction.normalize();const across=V(-direction.y,direction.x,0).normalize(),mid=hip.clone().addScaledVector(direction,along).addScaledVector(across,height);segment(l.thigh,hip,mid);segment(l.shin,mid,foot);segment(l.crank,V(0,.37,l.s*.11),foot);l.foot.position.copy(foot);}
  for(const b of birds){const age=parkPhase(time-b.delay),arrive=age<4,rest=age>=4&&age<19,leave=age>=19&&age<23;let x=b.x,y=wireY(x)+.06,z=-8.7;const ease=q=>q*q*(3-2*q);if(arrive){const k=1-ease(age/4);x-=k*28;y+=k*6+Math.sin(k*Math.PI)*2;z-=k*5;}if(leave){const k=ease((age-19)/4);x+=k*32;y+=k*12;z-=k*8;}b.g.visible=!input.reduced&&(arrive||rest||leave);b.g.position.set(x,y,z);b.wings.forEach((w,i)=>{w.rotation.x=rest?(i?-.9:.9):Math.sin(age*27+i*Math.PI)*1.1;w.scale.z=rest?.055:.12;});}
 }
 resize(innerWidth,innerHeight);animate(0);
 return{scene,camera,resize,animate,configureRenderer(renderer){renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.VSMShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;},snapshot:()=>({representation:'modeled-3d',usesPhotograph:false,period:40,time,layers:layers.size,layerNames:[...layers.keys()],crop:coverFrame(size.width,size.height,size.width/size.height<.9?.405:.5),foregroundCrop:coverFrame(size.width,size.height,.5),actors:cycle.visible?[{name:'cyclist',...actorAt(PARK_ACTORS[0],time)}]:[],birds:birds.filter(b=>b.g.visible).length,resolution:{...size},parallax:{x:px,y:py},instances:{grass:grass.count,nearLeaves:near.count,distantLeaves:far.count},camera:{fov:camera.fov,aspect:camera.aspect}})};
}
