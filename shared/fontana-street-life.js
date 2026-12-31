import {visitAt,groundAt} from './fontana-ambient-life.js?v=polished-light-2';
// Original small-scale street life. Real units, shared vertex-colour material,
// articulated limbs/wheels and off-screen entry/exit in the forty-second loop.
export function makeStreetLife(T,layer,merge,helpers={}){
 const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.43,metalness:.18});
 const cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,metalness:0});
 const glassMap=helpers.canvasTexture?.(256,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#d4e4e6');g.addColorStop(.36,'#8da9b6');g.addColorStop(.40,'#6d8e99');g.addColorStop(1,'#243f4a');c.fillStyle=g;c.fillRect(0,0,w,h);c.fillStyle='#dff4ef44';c.beginPath();c.moveTo(0,0);c.lineTo(28,0);c.lineTo(142,h);c.lineTo(119,h);c.fill();});
 const glass=new T.MeshPhysicalMaterial({color:'#527b89',...(glassMap?{map:glassMap}:{}),roughness:.13,metalness:0,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.3,side:T.DoubleSide});
 function part(parts,g,color,p=[0,0,0],s=[1,1,1],rot=[0,0,0]){g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(...s)));const c=new T.Color(color),v=[];for(let i=0;i<g.attributes.position.count;i++)v.push(c.r,c.g,c.b);g.setAttribute('color',new T.Float32BufferAttribute(v,3));parts.push(g);}
 const box=(p,c,pos,s)=>part(p,new T.BoxGeometry(1,1,1),c,pos,s);
 const ball=(p,c,pos,s)=>part(p,new T.SphereGeometry(1,14,10),c,pos,s);
 const mesh=p=>new T.Mesh(merge(p),coat);
 const cars=[];
 for(const [name,color]of[['car-ochre','#b6994e'],['car-blue','#547f91']]){
  const g=new T.Group();g.name=name;const p=[],windows=[];
  ball(p,color,[0,.61,0],[1.86,.32,.74]);box(p,color,[0,.49,0],[3.35,.32,1.42]);
  // An open cabin frame: glazing is the surface, with no opaque roof wall behind it.
  ball(p,color,[-.175,1.28,0],[.70,.045,.62]);
  function frameRod(a,b,r,c){const aa=new T.Vector3(...a),bb=new T.Vector3(...b),d=bb.clone().sub(aa),g=new T.CylinderGeometry(r,r,d.length(),8);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));g.translate(...aa.add(bb).multiplyScalar(.5).toArray());part(p,g,c);}
  const sideWindow=new T.Shape();sideWindow.moveTo(-.94,.89);sideWindow.lineTo(-.73,1.22);sideWindow.lineTo(.39,1.22);sideWindow.lineTo(.91,.89);sideWindow.closePath();
  for(const side of[-1,1]){frameRod([-1.1,.83,side*.60],[-.80,1.28,side*.60],.029,color);frameRod([1.1,.83,side*.60],[.45,1.28,side*.60],.031,color);}
  for(const side of[-1,1]){
   part(windows,new T.ShapeGeometry(sideWindow),'#fff',[0,0,side*.612]);
   box(p,'#344346',[-.18,1.055,side*.618],[.08,.48,.025]);
   box(p,color,[-.14,1.25,side*.61],[1.49,.045,.045]);
   for(const x of[-.64,.45]){box(p,'#bac0b6',[x,.81,side*.739],[.16,.025,.024]);box(p,'#444b4b',[x-.05,.36,side*.74],[.16,.14,.03]);}
   ball(p,color,[.75,.94,side*.77],[.13,.06,.09]);
   box(p,'#e7d7af',[1.60,.62,side*.49],[.07,.14,.30]);box(p,'#a1453b',[-1.66,.62,side*.49],[.06,.15,.30]);
  }
  function pane(points){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));g.setIndex([0,1,2,2,1,3]);g.computeVertexNormals();part(windows,g,'#ffffff');}
  pane([[1.065,.87,-.55],[1.065,.87,.55],[.49,1.245,-.55],[.49,1.245,.55]]);
  pane([[-1.065,.87,.55],[-1.065,.87,-.55],[-.82,1.245,.55],[-.82,1.245,-.55]]);
  for(const z of[-.55,.55])frameRod([1.065,.885,z],[.91,.98,z+.008],.004,'#263c40');
  box(p,'#253739',[.50,.86,0],[.63,.04,1.02]);
  for(const x of[-1.73,1.73]){box(p,'#3b4647',[x,.43,0],[.07,.10,1.15]);box(p,'#d7d5c1',[x,.50,0],[.025,.12,.34]);}
  box(p,'#303a3c',[1.71,.59,0],[.024,.11,.51]);
  const wheels=[];for(const x of[-1.08,1.03]){const pieces=[];for(const side of[-1,1]){part(pieces,new T.CylinderGeometry(.30,.30,.16,20),'#252d30',[0,0,side*.70],[1,1,1],[Math.PI/2,0,0]);part(pieces,new T.CylinderGeometry(.18,.18,.17,12),'#adb4b1',[0,0,side*.715],[1,1,1],[Math.PI/2,0,0]);for(let i=0;i<5;i++)part(pieces,new T.BoxGeometry(.25,.035,.018),'#69767c',[0,0,side*.81],[1,1,1],[0,0,i*Math.PI/5]);}const wheel=new T.Group();wheel.add(mesh(pieces));wheel.position.set(x,.30,0);g.add(wheel);wheels.push(wheel);}
  g.add(mesh(p));g.add(new T.Mesh(merge(windows),glass));layer('33 · modeled residential traffic').add(g);cars.push({g,wheels,name});
 }
 const people=[];
 function avatar(spec,groupName){
  const {colour,pants,skin,hair,scale=1,offsetX=0,offsetZ=0,style='short',young=false,phase=0}=spec;
  const g=new T.Group();g.name=groupName+' · '+spec.name;
  const bones=[new T.Bone()];bones[0].name='body';const limbs=[],parts=[];
  function bone(name,parent,pos){const b=new T.Bone();b.name=name;b.position.set(...pos);bones[parent].add(b);bones.push(b);return bones.length-1;}
  function add(g,colour,pos=[0,0,0],sz=[1,1,1],rotation=[0,0,0],bind=0){part(parts,g,colour,pos,sz,rotation);parts.at(-1).userData.bind=bind;}
  const ball=(colour,pos,sz,bind=0)=>add(new T.SphereGeometry(1,12,9),colour,pos,sz,[0,0,0],bind);
  const head=bone('head',0,[0,1.54,0]),hs=young?1.18:1,lean=style==='silver'?.035:0;
  ball(colour,[lean,1.19,0],[.18,.30,.14]);ball(pants,[0,.91,0],[.165,.13,.13]);
  add(new T.CylinderGeometry(.052,.06,.12,8),skin,[lean,1.49,0]);
  ball(skin,[.015+lean,1.64,0],[.103*hs,.135*hs,.096*hs],head);ball(hair,[-.015+lean,1.73,0],[.106*hs,.068*hs,.102*hs],head);
  ball(skin,[.105*hs+lean,1.64,0],[.027,.032,.025],head);
  for(const side of[-1,1]){ball(skin,[lean,1.635,side*.095*hs],[.023,.035,.018],head);ball('#28322e',[.073*hs+lean,1.67,side*.067*hs],[.009,.007,.006],head);}
  if(style==='long')ball(hair,[-.068+lean,1.59,0],[.08,.16,.112],head);
  if(style==='cap'){ball(colour,[-.012,1.755,0],[.11,.045,.106],head);ball(colour,[.094,1.74,0],[.12,.009,.10],head);}
  if(style==='backpack'){
   ball('#4d4a5d',[-.155,1.23,0],[.085,.19,.16]);
   for(const side of[-1,1]){const curve=new T.CatmullRomCurve3([[-.18,1.37,.11],[-.04,1.445,.15],[.125,1.38,.15],[.145,1.19,.14],[-.02,1.08,.13],[-.18,1.10,.11]].map(([x,y,z])=>new T.Vector3(x,y,z*side)));add(new T.TubeGeometry(curve,24,.012,5,false),'#727c66');}
  }
  if(style==='coat')ball(colour,[-.005,1.01,0],[.20,.23,.155]);
  if(style==='silver')for(const side of[-1,1])add(new T.TorusGeometry(.022,.003,4,12),'#5e6258',[.092+lean,1.665,side*.061],[1,1,1],[0,Math.PI/2,0],head);
  // Single skinned draw per neighbour; each leg has hip/knee/ankle joints.
  for(const side of[-1,1]){
   const hip=bone('hip'+side,0,[0,.89,side*.09]),knee=bone('knee'+side,hip,[0,-.45,0]),ankle=bone('ankle'+side,knee,[0,-.45,0]);
   add(new T.CylinderGeometry(.066,.058,.45,9),pants,[0,.665,side*.09],[1,1,1],[0,0,0],hip);ball(pants,[0,.44,side*.09],[.059,.06,.058],knee);
   add(new T.CylinderGeometry(.052,.039,.45,9),pants,[0,.215,side*.09],[1,1,1],[0,0,0],knee);ball('#d4d3c7',[.045,-.01,side*.09],[.13,.055,.068],ankle);
   const shoulder=bone('shoulder'+side,0,[lean,1.38,side*.15]),elbow=bone('elbow'+side,shoulder,[0,-.26,0]),wrist=bone('wrist'+side,elbow,[.035,-.25,0]);
   ball(colour,[lean,1.25,side*.15],[.061,.15,.061],shoulder);ball(colour,[lean+.018,1.01,side*.15],[.043,.145,.045],elbow);ball(skin,[lean+.035,.85,side*.15],[.039,.055,.036],wrist);
   limbs.push({side,hip,knee,ankle,shoulder,elbow});
  }
  const arrays={position:[],normal:[],color:[],skinIndex:[],skinWeight:[]};
  for(const original of parts){const geo=original.index?original.toNonIndexed():original;for(const key of['position','normal','color'])arrays[key].push(...geo.attributes[key].array);for(let i=0;i<geo.attributes.position.count;i++){arrays.skinIndex.push(original.userData.bind||0,0,0,0);arrays.skinWeight.push(1,0,0,0);}if(geo!==original)geo.dispose();original.dispose();}
  const geometry=new T.BufferGeometry();for(const key of['position','normal','color'])geometry.setAttribute(key,new T.Float32BufferAttribute(arrays[key],3));geometry.setAttribute('skinIndex',new T.Uint16BufferAttribute(arrays.skinIndex,4));geometry.setAttribute('skinWeight',new T.Float32BufferAttribute(arrays.skinWeight,4));
  const model=new T.SkinnedMesh(geometry,cloth);model.frustumCulled=false;model.add(bones[0]);model.updateMatrixWorld(true);model.bind(new T.Skeleton(bones));g.add(model);g.scale.setScalar(scale);layer('34 · families couples and walking neighbours').add(g);people.push({g,model,bones,limbs,head,groupName,scale,offsetX,offsetZ,phase,young});
 }
 const person=(name,colour,pants,skin,hair,scale,offsetX,offsetZ,style='short',young=false,phase=0)=>({name,colour,pants,skin,hair,scale,offsetX,offsetZ,style,young,phase});
 const groups={
  family:[person('adult blue','#4b7587','#3d4852','#b48a70','#3c3430',1,.12,-.20,'backpack'),person('child amber','#d3ad54','#5c6471','#be9276','#423b30',.62,.60,.16,'cap',true,.12)],
  'park-enter':[person('park neighbour with dog','#7b8f73','#4d5861','#bc9479','#46362e',1,0,0,'backpack')],
  'park-exit':[person('returning neighbour with dog','#a88980','#53635f','#ac856d','#373230',.97,0,0,'cap')]
 };
 if(helpers.live){groups.couple=[person('couple long hair','#9d7775','#4c5f63','#bd937a','#45332a',.97,-.2,.13,'long',false,.17),person('couple coat','#687a8c','#484e58','#a9846a','#35302b',1.03,.4,-.17,'coat',false,.42)];groups.friends=[person('friend green','#718774','#58636a','#c39978','#4d392e',1,-.4,.15,'cap',false,.25),person('friend silver','#9a927f','#4e5e68','#bc9885','#a7a89e',.98,.25,-.12,'silver',false,.56),person('friend blue','#658b9b','#5f5965','#9f7d68','#33312d',.95,.92,.18,'backpack',false,.8)];}
 for(const[name,members]of Object.entries(groups))for(const spec of members)avatar(spec,name);
 let footShadows;
 if(helpers.canvasTexture){const shade=helpers.canvasTexture(64,64,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'#10221ac0');g.addColorStop(.5,'#10221a66');g.addColorStop(1,'#10221a00');c.fillStyle=g;c.fillRect(0,0,w,h);});const geo=new T.PlaneGeometry(1,1);geo.rotateX(-Math.PI/2);footShadows=new T.InstancedMesh(geo,new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity:.24}),people.length*2);footShadows.frustumCulled=false;layer('34 · families couples and walking neighbours').add(footShadows);}
 const shadowPose=new T.Object3D();
 return{count:people.length,groups:Object.keys(groups),animate(time,schedules,actorAt,reduced,frame=null){
  for(const car of cars){if(frame){const active=frame.kind==='car'&&car.name===(frame.index%2?'car-blue':'car-ochre');car.g.visible=!reduced&&active;car.g.position.set(frame.roadX,0,frame.direction>0?-11.35:-12.9);car.g.rotation.y=frame.direction<0?Math.PI:0;for(const w of car.wheels)w.rotation.z=-frame.distance/.30;continue;}const a=schedules.find(a=>a.name===car.name);if(!a){car.g.visible=false;continue;}const state=actorAt(a,time),direction=Math.sign(a.to-a.from);car.g.visible=!reduced&&state.visible;car.g.position.set((state.x-.5)*58,0,direction>0?-11.35:-12.9);car.g.rotation.y=direction<0?Math.PI:0;for(const w of car.wheels)w.rotation.z=-time*Math.abs(a.to-a.from)*58/a.duration/.30;}
  let shadowIndex=0;
  for(const p of people){
   const visiting=p.groupName.startsWith('park-'),a=schedules.find(a=>a.name===p.groupName)||schedules.find(a=>a.name==='family'),state=visiting?visitAt(p.groupName==='park-enter'?'enter':'exit',frame?frame.visitTime:time):actorAt(a,time),direction=frame?frame.direction:visiting?1:Math.sign(a.to-a.from),age=frame?frame.age:visiting?state.age:Math.max(0,time-a.start),speed=frame?(visiting?state.speed*(frame.visitRate||1):frame.peopleSpeed):visiting?state.speed:Math.abs(a.to-a.from)*42/a.duration,pose=walkingGait(age,speed,p.scale,p.phase,p.young);
   p.g.visible=!reduced&&(frame?frame.kind===p.groupName:state.visible);p.g.position.set(visiting?state.x:(frame?frame.peopleX:(state.x-.5)*42)+p.offsetX*direction,(visiting?groundAt(state.x,state.z)+.01:.11)+pose.bob*p.scale,visiting?state.z:(direction>0?-9.12:-14.7)+p.offsetZ);p.g.rotation.y=visiting?state.yaw:direction<0?Math.PI:0;
   if(!p.g.visible){if(footShadows)for(let j=0;j<2;j++){shadowPose.scale.set(0,0,0);shadowPose.updateMatrix();footShadows.setMatrixAt(shadowIndex++,shadowPose.matrix);}continue;}

   for(let i=0;i<p.limbs.length;i++){
    const l=p.limbs[i],f=pose.feet[i],hip=new T.Vector3(0,.89,l.side*.09),foot=new T.Vector3(f.x,f.y,l.side*.09),axis=foot.clone().sub(hip),distance=Math.min(.899,axis.length());axis.normalize();const knee=hip.clone().addScaledVector(axis,distance*.5).addScaledVector(new T.Vector3(-axis.y,axis.x,0),Math.sqrt(Math.max(0,.45*.45-distance*distance*.25)));
    const thighQ=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),knee.clone().sub(hip).normalize()),shinQ=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),foot.clone().sub(knee).normalize());
    p.bones[l.hip].quaternion.copy(thighQ);p.bones[l.knee].quaternion.copy(thighQ.clone().invert().multiply(shinQ));p.bones[l.ankle].quaternion.copy(shinQ.clone().invert());
    if(footShadows){const strength=p.g.visible?1-f.lift/.13:0;const yaw=p.g.rotation.y,forward=p.scale*(f.x+.045),lateral=l.side*.09*p.scale;shadowPose.position.set(p.g.position.x+Math.cos(yaw)*forward+Math.sin(yaw)*lateral,(visiting?groundAt(p.g.position.x,p.g.position.z)+.014:.113),p.g.position.z-Math.sin(yaw)*forward+Math.cos(yaw)*lateral);shadowPose.rotation.set(0,yaw,0);shadowPose.scale.set(.39*p.scale*strength,1,.23*p.scale*strength);shadowPose.updateMatrix();footShadows.setMatrixAt(shadowIndex++,shadowPose.matrix);}
    p.bones[l.shoulder].rotation.z=Math.sin(f.phase*Math.PI*2)*.27;p.bones[l.elbow].rotation.z=-.10;
   }
   p.bones[p.head].rotation.y=Math.sin(age*Math.PI*2/40+p.phase*6)*.11;
  }
  if(footShadows)footShadows.instanceMatrix.needsUpdate=true;
 }};
}

// Stance moves the foot backwards relative to the moving body; swing advances
// it while lifted. Cadence is tied to world speed, so the planted foot cannot moonwalk.
export function walkingGait(age,speed=1.5,scale=1,offset=0,young=false){
 const stride=.34,stance=young?.5:.62,cadence=speed*stance/(2*stride*scale),q=((age*cadence+offset)%1+1)%1;
 const feet=[q,(q+.5)%1].map(phase=>{const grounded=phase<stance,t=grounded?phase/stance:(phase-stance)/(1-stance),smooth=t*t*(3-2*t);return{x:grounded?stride-2*stride*t:-stride+2*stride*smooth,lift:grounded?0:Math.sin(t*Math.PI)*.11,stance:grounded,phase};});
 const maxX=Math.max(...feet.map(f=>Math.abs(f.x))),bob=Math.sqrt(.893*.893-maxX*maxX)+.055-.89;
 return{feet:feet.map(f=>({...f,y:.055-bob+f.lift})),bob,cadence};
}
