/* Anatomical Blender cats with a procedural fallback.
   Geometry is loaded once and batched by material in the existing orb renderer. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.JKYinCats=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 let source=null,assetStatus='waiting',assetError=null,pending=null,assetDetail=null;
 async function prepare(T,{detail='interactive'}={}){
  if(source)return true;if(pending)return pending;
  pending=(async()=>{try{
   const base=new URL('shared/',document.baseURI),{GLTFLoader}=await import(new URL('vendor/GLTFLoader.js',base));
   const filename=detail==='studio'?'sleeping-cats.glb':'sleeping-cats-lite.glb';
   let response=await fetch(new URL('assets/sleeping-cats/'+filename+'?v=2026-12-21-anatomy',base),{signal:AbortSignal.timeout(15000)});
   if(!response.ok&&detail!=='studio')response=await fetch(new URL('assets/sleeping-cats/sleeping-cats.glb?v=2026-12-21-anatomy',base),{signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw Error('Sleeping cats HTTP '+response.status);
   const gltf=await new GLTFLoader().parseAsync(await response.arrayBuffer(),base.href);
   source=gltf.scene;assetStatus='ready';assetDetail=response.url.includes('-lite.glb')?'interactive':'studio';return true;
  }catch(error){assetStatus='fallback';assetError=error.message;return false;}finally{pending=null;}})();return pending;
 }
 function modeled(T,{geometry,material,mergeParts}){
  const group=source.clone(true);group.name='Anatomical cuddling cats · Blender';
  const mats=new Map();group.traverse(o=>{if(!o.isMesh)return;o.geometry=geometry(o.geometry.clone());
   if(!mats.has(o.material)){
    const original=o.material,isFur=/fur|hair/i.test(original.name);
    const m=new T.MeshPhysicalMaterial({color:original.color,roughness:isFur?.84:.62,metalness:0,clearcoat:0,sheen:isFur?.25:0,sheenColor:original.color,sheenRoughness:.9,side:T.DoubleSide});m.name=original.name;
    if(isFur){m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 coatPosition;').replace('#include <begin_vertex>','#include <begin_vertex>\ncoatPosition=position;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 coatPosition;').replace('#include <color_fragment>',`#include <color_fragment>
      float coatGrain=fract(sin(dot(floor(coatPosition*390.0),vec3(12.9898,78.233,37.719)))*43758.5453);
      float coatDetail=1.0-smoothstep(.8,2.8,length(fwidth(coatPosition))*390.0);
      diffuseColor.rgb*=1.0+(coatGrain-.5)*.10*coatDetail;`);};m.customProgramCacheKey=()=> 'anatomical-short-coat-v2';}
    mats.set(original,material(m));
   }o.material=mats.get(o.material);
  });
  group.updateMatrixWorld(true);
  for(const cat of group.children){
   const buckets=new Map(),parts=[];cat.traverse(mesh=>{if(!mesh.isMesh)return;const g=mesh.geometry.clone();g.applyMatrix4(mesh.matrixWorld);if(!buckets.has(mesh.material))buckets.set(mesh.material,[]);buckets.get(mesh.material).push(g);parts.push(mesh);});
   cat.clear();cat.position.set(0,0,0);cat.rotation.set(0,0,0);cat.scale.set(1,1,1);
   for(const [m,geometries]of buckets)cat.add(new T.Mesh(mergeParts(geometries),m));
  }
  group.userData={design:'interlocking-sculpted-cats',source:'blender-anatomical-v2',bodies:2,relief:true};return group;
 }
 function bodyPoint(u,v){
  const phi=v*Math.PI,y=Math.cos(phi),twist=Math.sign(y)*Math.asin(Math.sqrt(Math.abs(y)/(1+Math.abs(y))));
  const theta=Math.PI+twist+.008+u*(Math.PI-.016),belt=Math.sin(phi);
  const r=.89+.035*belt*belt+.025*Math.sin(u*Math.PI)**2*belt;
  return[Math.sin(theta)*belt*r,y*r,Math.cos(theta)*belt*r];
 }
 function build(T,{geometry,material,mergeParts}){
  if(source)return modeled(T,{geometry,material,mergeParts});
  const group=new T.Group();group.name='Two curled sleeping cats';group.scale.setScalar(.95);
  const furColors=['#eee8df','#272936'];
  const makeFur=color=>material(new T.MeshPhysicalMaterial({color,roughness:.52,metalness:0,clearcoat:.10,clearcoatRoughness:.4,envMapIntensity:.3}));
  const furs=furColors.map(makeFur),features=[makeFur('#343b47'),makeFur('#e6ded0')],inner=[makeFur('#d5bcb4'),makeFur('#716773')],nose=makeFur('#ad858b');
  function body(){
   const a=[],idx=[],U=56,V=48;
   for(let j=0;j<=V;j++)for(let i=0;i<=U;i++)a.push(...bodyPoint(i/U,j/V));
   const count=a.length/3;
   for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){const p=bodyPoint(i/U,j/V);a.push(...p.map(x=>x*.82));}
   for(let j=0;j<V;j++)for(let i=0;i<U;i++){const k=j*(U+1)+i,n=k+U+1;idx.push(k,n,k+1,k+1,n,n+1);idx.push(count+k,count+k+1,count+n,count+k+1,count+n+1,count+n);}
   for(let j=0;j<V;j++)for(const i of[0,U]){const k=j*(U+1)+i,n=k+U+1;idx.push(k,count+k,n,n,count+k,count+n);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  function ear(){
   const g=new T.SphereGeometry(1,12,12),p=g.attributes.position;
   for(let i=0;i<p.count;i++){const t=(p.getY(i)+1)/2,a=Math.atan2(p.getZ(i),p.getX(i)),cap=Math.sqrt(Math.min(1,t/.08,(1-t)/.12)),r=(.13*(1-t)+.015)*cap;p.setXYZ(i,Math.cos(a)*r,t*.25,Math.sin(a)*r*.58);}
   g.computeVertexNormals();return g;
  }
  for(let cat=0;cat<2;cat++){
   const batches=new Map(),frame=new T.Matrix4().compose(new T.Vector3(.28,.45,.85).normalize().multiplyScalar(.80),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(.28,.45,.85).normalize()),new T.Vector3(1,1,1));
   const add=(g,mat,pos=[0,0,0],scale=[1,1,1],rotation=0,head=false)=>{
    const m=new T.Matrix4().compose(new T.Vector3(...pos),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),rotation),new T.Vector3(...scale));if(head)m.premultiply(frame);g.applyMatrix4(m);if(!batches.has(mat))batches.set(mat,[]);batches.get(mat).push(g);
   };
   const ball=(mat,pos,scale,head=true)=>add(new T.SphereGeometry(1,24,16),mat,pos,scale,0,head);
   add(body(),furs[cat]);
   ball(furs[cat],[0,0,.045],[.29,.25,.21]);
   for(const sign of[-1,1]){
    add(ear(),furs[cat],[sign*.17,.14,.005],[1,1,1],-sign*.28,true);
    add(ear(),inner[cat],[sign*.17,.175,.048],[.49,.56,.42],-sign*.28,true);
    ball(furs[cat],[sign*.15,-.18,.035],[.105,.125,.105]);
    ball(furs[cat],[sign*.055,-.07,.22],[.06,.041,.03]);
    const eye=new T.CatmullRomCurve3([new T.Vector3(sign*.09-.045,.045,.232),new T.Vector3(sign*.09,.024,.245),new T.Vector3(sign*.09+.045,.045,.232)]);
    add(new T.TubeGeometry(eye,12,.010,6,false),features[cat],[0,0,0],[1,1,1],0,true);
    for(const dx of[-.025,.025]){
     const toe=new T.CatmullRomCurve3([new T.Vector3(sign*.15+dx,-.23,.13),new T.Vector3(sign*.15+dx,-.20,.139),new T.Vector3(sign*.15+dx,-.18,.13)]);
     add(new T.TubeGeometry(toe,6,.004,4,false),features[cat],[0,0,0],[1,1,1],0,true);
    }
   }
   ball(nose,[0,-.045,.257],[.025,.018,.018]);
   const mouth=new T.CatmullRomCurve3([new T.Vector3(-.035,-.092,.251),new T.Vector3(0,-.11,.254),new T.Vector3(.035,-.092,.251)]);
   add(new T.TubeGeometry(mouth,10,.006,5,false),features[cat],[0,0,0],[1,1,1],0,true);
   const tailPoints=[[-.54,.42],[-.73,.18],[-.70,-.18],[-.47,-.47],[-.20,-.48],[-.13,-.31],[-.25,-.23]].map(([x,y])=>new T.Vector3(x,y,Math.sqrt(Math.max(.05,.94**2-x*x-y*y))));
   tailPoints[0].multiplyScalar(.86); // Root is buried in the haunch, never a cut-off tube.
   const curve=new T.CatmullRomCurve3(tailPoints),tail=new T.TubeGeometry(curve,48,.065,10,false),tp=tail.attributes.position;
   // Taper the final curled tip rather than leaving a cut-off tube.
   for(let j=0;j<=48;j++){const center=curve.getPointAt(j/48),t=j/48,f=1-.72*Math.max(0,(t-.6)/.4)**2;for(let i=0;i<=10;i++){const k=j*11+i;tp.setXYZ(k,center.x+(tp.getX(k)-center.x)*f,center.y+(tp.getY(k)-center.y)*f,center.z+(tp.getZ(k)-center.z)*f);}}
   tail.computeVertexNormals();add(tail,furs[cat]);ball(furs[cat],tailPoints.at(-1).toArray(),[.019,.019,.019],false);
   const catGroup=new T.Group();catGroup.name=cat?'Charcoal sleeping cat':'Ivory sleeping cat';catGroup.rotation.z=cat*Math.PI;
   for(const[mat,parts]of batches){const mesh=new T.Mesh(mergeParts(parts),mat);mesh.name='Sculpted fur and relief';catGroup.add(mesh);}
   group.add(catGroup);
  }
  group.userData={design:'interlocking-sculpted-cats',bodies:2,relief:true};return group;
 }
 function pose(group,time,still){if(group?.userData.source!=='blender-anatomical-v2')return;group.children.forEach((cat,i)=>{const breath=still?0:Math.sin(time*1.45+i*.85)*.003;cat.scale.set(1,1+breath*.5,1+breath);});}
 return{bodyPoint,build,prepare,pose,get assetStatus(){return assetStatus;},get assetDetail(){return assetDetail;},get assetError(){return assetError;}};
});
