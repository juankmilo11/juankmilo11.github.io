// Botanical geometry/materials only. Fixed private RNG keeps architecture and traffic unchanged.
export const PALMS=Object.freeze([{x:-3.7,z:-8.1,height:7.1},{x:2.5,z:-25,height:6.4}].map(Object.freeze));
export function lawnMaterial(T,map,shaders=[],lite=false){
 const mat=lite?new T.MeshLambertMaterial({map,color:'#c4d0b1',vertexColors:true}):new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.003,color:'#c4d0b1',roughness:1,metalness:0,envMapIntensity:.12,vertexColors:true});
 mat.onBeforeCompile=s=>{s.uniforms.parkTime={value:0};shaders.push(s);s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 lawnWorld;').replace('#include <project_vertex>','lawnWorld=(modelMatrix*vec4(transformed,1.0)).xyz;\n#include <project_vertex>');s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 lawnWorld;uniform float parkTime;
 float lawnHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float lawnNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(lawnHash(i),lawnHash(i+vec2(1,0)),f.x),mix(lawnHash(i+vec2(0,1)),lawnHash(i+vec2(1,1)),f.x),f.y);}
 `).replace('#include <color_fragment>',`#include <color_fragment>
 float patchVariation=lawnNoise(lawnWorld.xz*.22),fine=lawnNoise(lawnWorld.xz*.9);
 float lum=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));diffuseColor.rgb=mix(vec3(lum),diffuseColor.rgb,.78);
 diffuseColor.rgb*=mix(vec3(.76,.86,.67),vec3(1.08,1.04,.88),patchVariation)*(.94+.08*fine)*(1.0+.035*sin(lawnWorld.x*.8+lawnWorld.z*.6-parkTime*1.7)*sin(lawnWorld.z*.3-parkTime*.7));`);};const before=mat.onBeforeCompile;mat.onBeforeCompile=s=>{before(s);if(lite)s.fragmentShader=s.fragmentShader.replace('lawnNoise(lawnWorld.xz*.22),fine=lawnNoise(lawnWorld.xz*.9)','0.5,fine=0.5');};mat.customProgramCacheKey=()=> 'botanical-lawn-'+lite;return mat;
}
export function createVegetation(T,h){
 const {maps,textures,canvasTexture,batch,layer,wind,exitPathX,lawnHeight}=h,TAU=Math.PI*2;
 const density=Math.max(.20,Math.min(1,h.density??1));
 let seed=871197;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;},range=(a,b)=>a+(b-a)*rand(),v=(...a)=>new T.Vector3(...a),dummy=new T.Object3D(),colour=new T.Color();
 function taper(points,r1,r2,segments=14,sides=10){
  const curve=new T.CatmullRomCurve3(points.map(p=>v(...p))),g=new T.TubeGeometry(curve,segments,1,sides,false),pos=g.attributes.position,uv=g.attributes.uv;
  for(let j=0;j<=segments;j++){const t=j/segments,c=curve.getPointAt(t),r=r1*Math.pow(1-t,1.12)+r2*t;for(let k=0;k<=sides;k++){const i=j*(sides+1)+k,f=r*(1+.035*Math.sin(k*TAU/sides*3+t*8));pos.setXYZ(i,c.x+(pos.getX(i)-c.x)*f,c.y+(pos.getY(i)-c.y)*f,c.z+(pos.getZ(i)-c.z)*f);uv.setXY(i,k/sides,t*points.at(-1)[1]*.34);}}
  g.computeVertexNormals();return g;
 }
 const barkMap=maps.bark.clone();barkMap.repeat.set(1,1);barkMap.needsUpdate=true;textures.push(barkMap);
 const bark=new T.MeshStandardMaterial({map:barkMap,bumpMap:barkMap,bumpScale:.022,color:'#a6a69b',roughness:.96,envMapIntensity:.1});
 // A folded single leaf has changing surface normals along the midrib, not a flat branch card.
 function leafGeometry(w,l,segments=1){const g=new T.PlaneGeometry(w,l,segments,2),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<p.count;i++){const x=p.getX(i)/w,t=u.getY(i);p.setZ(i,Math.sin(t*Math.PI)*l*.12+Math.abs(x)*l*.08);p.setY(i,p.getY(i)+l/2);}g.computeVertexNormals();return g;}
 function foliageMaterial(map,amp,kind){
  const params={map,color:'#d1d9bd',alphaTest:.58,side:T.DoubleSide};if(!h.lite)Object.assign(params,{roughness:.83,metalness:0,envMapIntensity:.16});
  const mat=wind(new (h.lite?T.MeshLambertMaterial:T.MeshStandardMaterial)(params),amp,kind),before=mat.onBeforeCompile;
  mat.onBeforeCompile=s=>{before(s);s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 // Reject highly saturated matte spill around the original cutout; retain real green lamina.
 if(diffuseColor.g>.38 && diffuseColor.r<.095 && diffuseColor.b<.055) discard;
 `).replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*.055*(1.0-abs(normal.z));
 #include <opaque_fragment>`);};return mat;
 }
 const nearMat=foliageMaterial(maps.leaf,.038,'individual-curved-leaf'),farMat=foliageMaterial(maps.cluster,.09,'curved-terminal-cluster');
 const nearLeaves=[],farLeaves=[];
 function scatter(dest,center,radii,count,leafScale){for(let i=0;i<Math.ceil(count*density);i++){const az=rand()*TAU,y=range(-1,1),r=Math.sqrt(1-y*y),shell=Math.pow(rand(),.43);dest.push([center[0]+Math.cos(az)*r*radii[0]*shell,center[1]+y*radii[1]*shell,center[2]+Math.sin(az)*r*radii[2]*shell,range(-Math.PI,Math.PI),range(-1.1,1.1),range(.7,1.35)*leafScale,.65+.35*shell]);}}
 function tree(x,z,height,radius,near=false){
  const name=near?'18 · near branching tree and buried root flare':'16 · distant tree trunks',leanX=range(-.38,.38),leanZ=range(-.25,.25),fork=[x+leanX,height*.47,z+leanZ];
  batch(name,taper([[x,-.14,z],[x-.09,.8,z+.04],[x+leanX*.5,height*.28,z+leanZ*.5],fork],height*.045,height*.015,near?24:12,near?16:10),bark);
  for(let b=0;b<8;b++){
   const a=b*2.399963+range(-.2,.2),length=radius*range(.65,.97),tip=[x+Math.cos(a)*length,height*range(.77,.96),z+Math.sin(a)*length*.85],bend=[fork[0]+Math.cos(a)*length*.43,height*.67,fork[2]+Math.sin(a)*length*.35];
   batch(name,taper([fork,bend,tip],height*.014,.012,near?12:7,near?9:6),bark);
   if(!near)scatter(farLeaves,bend,[radius*.44,height*.18,radius*.4],36,range(1.6,2.3));
   for(let t=0;t<3;t++){
    const aa=a+(t-1)*.8,end=[tip[0]+Math.cos(aa)*radius*.28,tip[1]+range(-.3,.45),tip[2]+Math.sin(aa)*radius*.26];
    if(near)batch(name,taper([bend,tip,end],.023,.003,6,5),bark,undefined,undefined,undefined,false);
    scatter(near?nearLeaves:farLeaves,end,[radius*.38,height*.14,radius*.34],near?800:20,near?1:range(1.6,2.3));
   }
  }
 }
 for(const p of[[-18,-25,9,3.8],[-10,-29,8.2,3],[-.8,-31,9,3.8],[9,-27,11,4.8],[19,-24,10,4.2],[29,-28,9,4],[-29,-22,8,3.3]])tree(...p);
 for(let i=0;i<15;i++)tree(-42+i*6,-42-range(0,9),range(8,12),range(3.6,5.5));
 tree(6.7,2,7.7,3.7,true);
 // The lower, interwoven growth belongs to the same tree and stays rooted below the lawn.
 for(let i=0;i<7;i++){const a=i*2.399963,end=[8.0+Math.cos(a)*1.3,range(2.1,3.5),2.4+Math.sin(a)];batch('18 · near branching tree and buried root flare',taper([[6.9,-.13,2.1],[7.3,1,2.2],end],.075,.008,10,7),bark);scatter(nearLeaves,end,[1.0,.8,.9],420,range(.75,1.1));}
 scatter(nearLeaves,[8.1,1.6,2.3],[1.8,1.35,1.4],2800,1);
 scatter(nearLeaves,[6.6,4.9,2.2],[2.0,1.5,1.6],1900,1);
 function foliage(name,points,geometry,mat){points=points.map((p,i)=>({p,key:((i*2654435761)>>>0)})).sort((a,b)=>a.key-b.key).map(v=>v.p);const mesh=new T.InstancedMesh(geometry,mat,points.length);for(let i=0;i<points.length;i++){const[x,y,z,a,b,s,shade=1]=points[i];dummy.position.set(x,y,z);dummy.rotation.set(b,a,range(-1.3,1.3));const cover=mat===farMat?1/Math.sqrt(density):density**(-.22);dummy.scale.set(s*range(.82,1.08)*cover,s*cover,s*cover);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);colour.setHSL(range(.205,.255),range(.16,.28),range(.72,.9)*shade);mesh.setColorAt(i,colour);}mesh.frustumCulled=false;mesh.castShadow=true;mesh.receiveShadow=true;layer(name).add(mesh);return mesh;}
 const near=foliage('19 · near individually moving leaves',nearLeaves,leafGeometry(.15,.27,h.lite?1:2),nearMat),far=foliage('17 · distant independently moving canopies',farLeaves,leafGeometry(.36,.43),farMat);
 // Narrow, tapered blades with a longitudinal fold. The photographic turf is a quiet underlayer.
 const blade=new T.BufferGeometry();blade.setAttribute('position',new T.Float32BufferAttribute([-.003,0,0,.003,0,0,-.002,.055,.008,.002,.055,.008,0,.11,.029],3));blade.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,.5,1,.5,.5,1],2));blade.setIndex([0,1,2,1,3,2,2,3,4]);blade.computeVertexNormals();
 const grassMat=wind(new T.MeshLambertMaterial({color:'#82956a',side:T.DoubleSide}),.028,'fine-lawn');
 const grass=new T.InstancedMesh(blade,grassMat,Math.floor(40000*density));let bladeCount=0;
 for(let i=0;i<Math.floor(40000*density);i++){
  const x=i<Math.floor(30000*density)?range(-13,13):range(-35,35),z=i<Math.floor(30000*density)?range(2,19):range(-7,19);
  if(z>=-8.45&&z<=18&&(Math.abs(x-exitPathX(z))<1.0||Math.abs(x-exitPathX(z)-5.6)<1.0))continue;
  const patch=Math.sin(x*.83+Math.sin(z*.4))*Math.cos(z*.71),s=range(.45,1.2)*(.9+patch*.13);
  dummy.position.set(x,lawnHeight(x,z)-.005,z);dummy.rotation.set(range(-.10,.10),range(0,TAU),range(-.17,.17));dummy.scale.set(range(.7,1.15),s*1.25,s);dummy.updateMatrix();grass.setMatrixAt(bladeCount,dummy.matrix);colour.setHSL(range(.205,.245),range(.15,.32),range(.39,.59));grass.setColorAt(bladeCount++,colour);
 }
 grass.count=bladeCount;grass.frustumCulled=false;grass.receiveShadow=true;layer('03 · individual near grass blades').add(grass);
 // Fibrous leaf scars on a tapered, gently leaning trunk; no floating regular torus rings.
 const palmBark=canvasTexture(256,512,(c,w,hh)=>{c.fillStyle='#807965';c.fillRect(0,0,w,hh);for(let i=0;i<6500;i++){const lum=range(55,151)|0;c.fillStyle=`rgba(${lum+8},${lum+4},${lum-8},.20)`;c.fillRect(rand()*w,rand()*hh,range(.3,1.6),range(2,14));}for(let y=10;y<hh;y+=43){c.strokeStyle='#3c40335c';c.lineWidth=3;c.beginPath();c.moveTo(0,y);c.bezierCurveTo(w*.3,y+5,w*.7,y-4,w,y+2);c.stroke();c.strokeStyle='#c7b99050';c.lineWidth=1;c.stroke();}});
 const palmTrunk=new T.MeshStandardMaterial({map:palmBark,bumpMap:palmBark,bumpScale:.012,roughness:.94,color:'#bcb7a4',envMapIntensity:.1});
 const palmTex=canvasTexture(64,256,(c,w,hh)=>{const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#54683b');g.addColorStop(.42,'#7d8d51');g.addColorStop(.5,'#9f9d60');g.addColorStop(.58,'#718549');g.addColorStop(1,'#48613a');c.fillStyle=g;c.fillRect(0,0,w,hh);for(let i=0;i<60;i++){c.strokeStyle=i%2?'#d1c98222':'#263b2322';c.beginPath();c.moveTo(rand()*w,0);c.lineTo(rand()*w,hh);c.stroke();}});
 const palmMat=wind(new T.MeshStandardMaterial({map:palmTex,bumpMap:palmTex,bumpScale:.001,roughness:.86,color:'#c1c8a8',envMapIntensity:.12,side:T.DoubleSide}),.14,'pinnate-fronds');
 const rachis=new T.MeshStandardMaterial({color:'#8c9560',roughness:.92,envMapIntensity:.08});
 const palmBounds=[];
 for(const{x,z,height:H}of PALMS){
  batch('20 · palm trunks',taper([[x,-.12,z],[x-.05,H*.25,z+.04],[x+.02,H*.7,z+.06],[x+.1,H,z]],.235,.12,32,18),palmTrunk);
  let maxY=H;
  for(let f=0;f<27;f++){
   const a=f*2.399963+range(-.08,.08),young=f<5,mid=f>=5&&f<14,L=young?range(1.3,2.1):mid?range(2.2,3.15):range(2.7,3.6),lift=young?range(.75,1.15):mid?range(.35,.7):range(.10,.38),drop=young?range(.1,.4):mid?range(.55,1.15):range(1.35,2.2);
   const point=t=>v(x+.1+Math.cos(a)*L*t,H+.07+Math.sin(t*Math.PI)*lift-t*t*drop,z+Math.sin(a)*L*t),points=Array.from({length:19},(_,i)=>point(i/18));
   const curve=new T.CatmullRomCurve3(points);batch('21 · palm fronds',new T.TubeGeometry(curve,18,.012,4,false),rachis,undefined,undefined,undefined,false);
   for(let j=2;j<29;j++)for(const side of[-1,1]){
    const t=j/30,start=point(t),span=Math.sin(t*Math.PI)**.7*(young?.32:.74)*range(.8,1.1),forward=v(Math.cos(a),0,Math.sin(a)),out=v(-Math.sin(a)*side,0,Math.cos(a)*side),end=start.clone().addScaledVector(out,span).addScaledVector(forward,-span*.27);end.y-=span*(young?.12:.55);
    const positions=[],uv=[],index=[];for(let k=0;k<4;k++){const q=k/3,p=start.clone().lerp(end,q);p.y+=Math.sin(q*Math.PI)*.07;const width=Math.sin(q*Math.PI)*range(.018,.028);for(const sign of[-1,1]){const vtx=p.clone().addScaledVector(forward,width*sign);positions.push(...vtx.toArray());uv.push((sign+1)/2,q);maxY=Math.max(maxY,vtx.y);}if(k<3){const n=k*2;index.push(n,n+1,n+2,n+1,n+3,n+2);}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();batch('21 · palm fronds',g,palmMat,undefined,undefined,undefined,true);
   }
  }
  palmBounds.push({x,z,height:H,maxY});
 }
 const fallenMat=new T.MeshStandardMaterial({map:maps.leaf,color:'#a49967',alphaTest:.6,roughness:1,side:T.DoubleSide,envMapIntensity:0});
 const fallen=new T.InstancedMesh(leafGeometry(.06,.12),fallenMat,65);for(let i=0;i<65;i++){dummy.position.set(range(-9,12),.015,range(1,18));dummy.rotation.set(-Math.PI/2,0,range(0,TAU));dummy.scale.setScalar(range(.5,1));dummy.updateMatrix();fallen.setMatrixAt(i,dummy.matrix);}layer('28 · separate fallen leaves').add(fallen);
 let detail=1,portrait=false;function applyDetail(){grass.count=Math.floor(bladeCount*(portrait?.72:1)*detail);near.count=Math.floor(nearLeaves.length*(portrait?.85:1)*detail);far.count=Math.floor(farLeaves.length*detail);}
 return{grass,near,far,bladeCount,nearLeaves,palmBounds,setDetail(value){detail=Math.max(.48,Math.min(1,value));applyDetail();},resize(value){portrait=value;applyDetail();}};
}
