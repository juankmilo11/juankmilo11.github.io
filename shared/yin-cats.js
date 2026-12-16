/* Two closed, padded cat bodies interlock around a spherical S seam.
   Geometry is built once and batched by material; no texture or extra renderer. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.JKYinCats=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 function bodyPoint(u,v){
  const phi=v*Math.PI,y=Math.cos(phi),twist=Math.sign(y)*Math.asin(Math.sqrt(Math.abs(y)/(1+Math.abs(y))));
  const theta=Math.PI+twist+.012+u*(Math.PI-.024),belt=Math.sin(phi);
  const r=.89+.035*belt*belt+.025*Math.sin(u*Math.PI)**2*belt;
  return[Math.sin(theta)*belt*r,y*r,Math.cos(theta)*belt*r];
 }
 function build(T,{geometry,material,mergeParts}){
  const group=new T.Group();group.name='Two curled sleeping cats';group.scale.setScalar(.95);
  const furColors=['#eeeae0','#202632'];
  const makeFur=color=>material(new T.MeshPhysicalMaterial({color,roughness:.46,metalness:0,clearcoat:.16,clearcoatRoughness:.4,envMapIntensity:.3}));
  const furs=furColors.map(makeFur),features=[makeFur('#343b47'),makeFur('#e6ded0')],inner=[makeFur('#d5bcb4'),makeFur('#716773')],nose=makeFur('#b99194');
  function body(){
   const a=[],idx=[],U=48,V=48;
   for(let j=0;j<=V;j++)for(let i=0;i<=U;i++)a.push(...bodyPoint(i/U,j/V));
   const count=a.length/3;
   for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){const p=bodyPoint(i/U,j/V);a.push(...p.map(x=>x*.82));}
   for(let j=0;j<V;j++)for(let i=0;i<U;i++){const k=j*(U+1)+i,n=k+U+1;idx.push(k,n,k+1,k+1,n,n+1);idx.push(count+k,count+k+1,count+n,count+k+1,count+n+1,count+n);}
   for(let j=0;j<V;j++)for(const i of[0,U]){const k=j*(U+1)+i,n=k+U+1;idx.push(k,count+k,n,n,count+k,count+n);}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(a,3));g.setIndex(idx);g.computeVertexNormals();return g;
  }
  function ear(){
   const g=new T.SphereGeometry(1,12,12),p=g.attributes.position;
   for(let i=0;i<p.count;i++){const t=(p.getY(i)+1)/2,a=Math.atan2(p.getZ(i),p.getX(i)),cap=Math.sqrt(Math.min(1,t/.08,(1-t)/.08)),r=(.125*(1-t)+.012)*cap;p.setXYZ(i,Math.cos(a)*r,t*.27,Math.sin(a)*r*.58);}
   g.computeVertexNormals();return g;
  }
  for(let cat=0;cat<2;cat++){
   const batches=new Map(),frame=new T.Matrix4().compose(new T.Vector3(.28,.45,.85).normalize().multiplyScalar(.82),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(.28,.45,.85).normalize()),new T.Vector3(1,1,1));
   const add=(g,mat,pos=[0,0,0],scale=[1,1,1],rotation=0,head=false)=>{
    const m=new T.Matrix4().compose(new T.Vector3(...pos),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),rotation),new T.Vector3(...scale));if(head)m.premultiply(frame);g.applyMatrix4(m);if(!batches.has(mat))batches.set(mat,[]);batches.get(mat).push(g);
   };
   const ball=(mat,pos,scale,head=true)=>add(new T.SphereGeometry(1,24,16),mat,pos,scale,0,head);
   add(body(),furs[cat]);
   ball(furs[cat],[0,0,.045],[.275,.235,.21]);
   for(const sign of[-1,1]){
    add(ear(),furs[cat],[sign*.16,.12,.005],[1,1,1],-sign*.28,true);
    add(ear(),inner[cat],[sign*.16,.16,.048],[.5,.61,.45],-sign*.28,true);
    ball(furs[cat],[sign*.15,-.18,.035],[.105,.125,.105]);
    ball(furs[cat],[sign*.055,-.07,.22],[.065,.047,.035]);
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
 return{bodyPoint,build};
});
