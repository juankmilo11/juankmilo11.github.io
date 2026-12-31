// Small, authored street details. Routes are measured in world units, not screen pixels.
import {lawnHeight,exitPathX} from './fontana-architecture.js?v=polished-light-2';
const phase=t=>((t%40)+40)%40;
const routes=new Map();
function route(kind){
 if(routes.has(kind))return routes.get(kind);
 const points=[],add=(x,z)=>points.push({x,z});
 // Grass walks stay clear of the entrance palm/bed at (-3.7,-8.1).
 const controls=kind==='enter'?[[-13,3],[-8,1],[-6,-2],[-6,-5],[-12,-6],[-23,-6]]:[[10,5],[6,5],[2,2],[0,-2],[6,-4],[15,-5]];
 // Uniform cubic B-spline, clamped at the off-screen endpoints.
 const c=[controls[0],...controls,controls.at(-1)];
 for(let i=1;i<c.length-2;i++)for(let j=0;j<=24;j++){
  if(i>1&&j===0)continue;const t=j/24,t2=t*t,t3=t2*t;
  const sample=k=>.5*((2*c[i][k])+(-c[i-1][k]+c[i+1][k])*t+(2*c[i-1][k]-5*c[i][k]+4*c[i+1][k]-c[i+2][k])*t2+(-c[i-1][k]+3*c[i][k]-3*c[i+1][k]+c[i+2][k])*t3);
  add(sample(0),sample(1));
 }
 let length=0;points.forEach((p,i)=>{if(i)length+=Math.hypot(p.x-points[i-1].x,p.z-points[i-1].z);p.distance=length;});
 const result={points,length};routes.set(kind,result);return result;
}
export function visitLength(kind){return route(kind).length;}
export function visitAt(kind,t){
 const start=kind==='enter'?5:24,duration=kind==='enter'?18:15,age=phase(t)-start,{points,length}=route(kind);
 const distance=Math.max(0,Math.min(1,age/duration))*length;
 let i=1;while(i<points.length-1&&points[i].distance<distance)i++;
 const a=points[i-1],b=points[i],u=(distance-a.distance)/(b.distance-a.distance),x=a.x+(b.x-a.x)*u,z=a.z+(b.z-a.z)*u;
 // Average the tangent across neighbouring samples so shoulders turn smoothly at the bend.
 const heading=index=>{const before=points[Math.max(0,index-2)],after=points[Math.min(points.length-1,index+2)];return -Math.atan2(after.z-before.z,after.x-before.x);};
 const first=heading(i-1),last=heading(i),yaw=first+Math.atan2(Math.sin(last-first),Math.cos(last-first))*u;
 return{visible:age>=0&&age<duration,centerX:x,centerZ:z,x:x+Math.sin(yaw)*.28,z:z+Math.cos(yaw)*.28,yaw,speed:length/duration,age:Math.max(0,age)};
}
// Raised paving blends into the grass at the curb instead of feet sinking through it.
export function groundAt(x,z){const d=Math.abs(x-exitPathX(z)),u=Math.max(0,Math.min(1,(1.05-d)/.3)),paved=z>=-8.45&&z<=18?.10*u*u*(3-2*u):0;return Math.max(lawnHeight(x,z),paved);}
export function planeAt(t){const age=phase(t)-4,u=Math.max(0,Math.min(1,age/10));return{visible:age>=0&&age<10,x:-140+280*u,y:48+Math.sin(u*Math.PI)*2,z:-102-12*u};}
export function makeAmbientLife(T,layer,merge,helpers){
 const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.84,metalness:0}),metal=new T.MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.18,side:T.DoubleSide});
 function piece(parts,g,color,p=[0,0,0],s=[1,1,1],rot=[0,0,0]){g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(...s)));const c=new T.Color(color),a=[];for(let i=0;i<g.attributes.position.count;i++)a.push(c.r,c.g,c.b);g.setAttribute('color',new T.Float32BufferAttribute(a,3));parts.push(g);}
 const ball=(p,c,pos,size)=>piece(p,new T.SphereGeometry(1,12,8),c,pos,size);
 const box=(p,c,pos,size)=>piece(p,new T.BoxGeometry(1,1,1),c,pos,size);
 const mesh=(p,mat=coat)=>new T.Mesh(merge(p),mat);
 const dogs=[];
 for(const[kind,fur,patch]of[['enter','#a58861','#d1bf9d'],['exit','#626967','#c5c5b9']]){
  const g=new T.Group();g.name='leashed dog '+kind;const parts=[];
  ball(parts,fur,[0,.44,0],[.36,.18,.125]);ball(parts,fur,[.29,.51,0],[.16,.17,.12]);ball(parts,fur,[.40,.59,0],[.135,.115,.10]);
  ball(parts,patch,[.49,.55,0],[.13,.062,.073]);ball(parts,'#252b2b',[.596,.564,0],[.028,.028,.043]);ball(parts,patch,[.22,.43,0],[.10,.13,.12]);
  for(const side of[-1,1]){ball(parts,'#171d1c',[.445,.619,side*.082],[.012,.015,.008]);ball(parts,'#e0e2d5',[.448,.624,side*.088],[.003,.004,.002]);}
  piece(parts,new T.TorusGeometry(.124,.018,5,16),'#686c57',[.31,.51,0],[1,1,1],[0,Math.PI/2,0]);
  g.add(mesh(parts));const legs=[],ears=[];
  for(const side of[-1,1])for(const front of[false,true]){
   const x=front?.24:-.26,hip=new T.Group(),knee=new T.Group(),ankle=new T.Group();hip.position.set(x,.39,side*.087);knee.position.y=-.21;ankle.position.y=-.21;hip.add(knee);knee.add(ankle);g.add(hip);
   const upper=[],lower=[],paw=[];ball(upper,fur,[0,-.10,0],[.054,.122,.044]);ball(lower,patch,[0,-.10,0],[.032,.122,.032]);ball(paw,'#8e8876',[.035,0,0],[.073,.028,.047]);hip.add(mesh(upper));knee.add(mesh(lower));ankle.add(mesh(paw));
   legs.push({hip,knee,ankle,x,phase:front?(side<0?0:.5):(side<0?.5:0)});
  }
  for(const side of[-1,1]){const p=[];ball(p,fur,[0,-.052,side*.03],[.061,.105,.034]);const m=mesh(p);m.position.set(.34,.646,side*.08);m.rotation.x=side*.25;g.add(m);ears.push(m);}
  const tailParts=[];piece(tailParts,new T.CylinderGeometry(.018,.032,.31,7),fur,[-.09,.06,0],[1,1,1],[0,0,.9]);const tail=mesh(tailParts);tail.position.set(-.30,.48,0);g.add(tail);
  const lineGeometry=new T.BufferGeometry().setFromPoints(Array.from({length:6},()=>new T.Vector3()));const leash=new T.Line(lineGeometry,new T.LineBasicMaterial({color:'#5a6558',transparent:true,opacity:.85}));
  layer('36 · dogs following the park path').add(g,leash);dogs.push({kind,g,legs,ears,tail,leash});
 }
 const planeParts=[];ball(planeParts,'#d2d7d1',[0,0,0],[2.6,.22,.24]);ball(planeParts,'#8da1a5',[2.25,.03,0],[.34,.16,.21]);
 const wing=new T.Shape();wing.moveTo(.65,0);wing.lineTo(-.6,3.05);wing.lineTo(-1.1,3.1);wing.lineTo(-.5,0);wing.lineTo(-1.1,-3.1);wing.lineTo(-.6,-3.05);wing.closePath();const wings=new T.ShapeGeometry(wing);wings.rotateX(-Math.PI/2);piece(planeParts,wings,'#bdc5c1');
 for(const side of[-1,1]){ball(planeParts,'#899a9b',[-.2,-.20,side*1.04],[.48,.13,.14]);box(planeParts,'#9daea9',[-1.95,.16,side*.58],[.72,.07,1.15]);}
 const fin=new T.Shape();fin.moveTo(-2.25,0);fin.lineTo(-2.0,.96);fin.lineTo(-1.6,.96);fin.lineTo(-1.35,0);fin.closePath();piece(planeParts,new T.ShapeGeometry(fin),'#758a8b');
 const plane=mesh(planeParts,metal);plane.name='distant airliner';layer('37 · occasional distant airliner').add(plane);
 // One adult leans on the sill of an opened leaf, anchored to the actual facade.
 const resident=new T.Group();resident.name='adult at open upstairs window';const parts=[];
 ball(parts,'#637c7a',[.30,-.30,.12],[.17,.28,.115]);ball(parts,'#bd9c82',[.31,.12,.15],[.083,.114,.081]);ball(parts,'#51463c',[.30,.19,.13],[.085,.055,.084]);
 for(const side of[-1,1])ball(parts,'#3b4441',[.31+side*.031,.14,.224],[.007,.005,.004]);
 ball(parts,'#637c7a',[.14,-.35,.22],[.12,.065,.06]);ball(parts,'#bd9c82',[.12,-.40,.30],[.08,.035,.05]);
 const torso=mesh(parts);resident.add(torso);
 const arm=new T.Group();arm.position.set(.45,-.12,.13);const ap=[];ball(ap,'#637c7a',[0,-.10,.02],[.056,.16,.052]);ball(ap,'#bd9c82',[-.015,-.19,.12],[.04,.04,.06]);piece(ap,new T.CylinderGeometry(.005,.005,.07,6),'#dedbcc',[-.023,-.18,.19],[1,1,1],[Math.PI/2,0,0]);ball(ap,'#a45c40',[-.023,-.18,.227],[.006,.006,.004]);arm.add(mesh(ap));resident.add(arm);
 resident.position.set(-16,3.95,-25);resident.rotation.y=.63;const facade=new T.Vector3(2.15,0,3.92).applyAxisAngle(new T.Vector3(0,1,0),.63);resident.position.add(facade);layer('38 · quiet upstairs resident and smoke').add(resident);
 const smokeMap=helpers.canvasTexture(64,64,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'#d8d9cc9c');g.addColorStop(.5,'#c8cbbb49');g.addColorStop(1,'#e5e6da00');c.fillStyle=g;c.fillRect(0,0,w,h);});
 const smoke=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:smokeMap,transparent:true,depthWrite:false,opacity:.38,side:T.DoubleSide}),10);smoke.frustumCulled=false;resident.add(smoke);const dummy=new T.Object3D();
 return{animate(time,reduced,frame=null){
  for(const d of dogs){const state=visitAt(d.kind,frame?frame.visitTime:time);d.g.visible=d.leash.visible=!reduced&&(frame?frame.kind==='park-'+d.kind:state.visible);const fx=Math.cos(state.yaw),fz=-Math.sin(state.yaw);d.g.position.set(state.x-fx*1.12+Math.sin(state.yaw)*.32,.105,state.z-fz*1.12+Math.cos(state.yaw)*.32);d.g.rotation.y=state.yaw;d.g.position.y=groundAt(d.g.position.x,d.g.position.z)-.007;
   for(const leg of d.legs){const f=dogGait(frame?frame.age:state.age,state.speed*(frame?.visitRate||1),leg.phase),dx=f.x,dy=f.lift+.035-.39,dist=Math.min(.4199,Math.hypot(dx,dy)),axis=Math.atan2(dx,-dy),bend=Math.acos(dist/.42),a=axis+bend,b=axis-bend;leg.hip.rotation.z=a;leg.knee.rotation.z=b-a;leg.ankle.rotation.z=-b;}
   d.tail.rotation.x=Math.sin(state.age*7)*.28;d.ears.forEach((e,i)=>e.rotation.z=Math.sin(state.age*8+i)*.06);
   const p=d.leash.geometry.attributes.position;for(let i=0;i<6;i++){const u=i/5;p.setXYZ(i,state.x+(d.g.position.x+fx*.31-state.x)*u,(.88+groundAt(state.x,state.z))*(1-u)+(.55+d.g.position.y)*u-Math.sin(u*Math.PI)*.12,state.z+(d.g.position.z+fz*.31-state.z)*u);}p.needsUpdate=true;d.leash.geometry.computeBoundingSphere();
  }
  const flight=frame?.flight||planeAt(time);plane.visible=!reduced&&(frame?frame.kind==='plane':flight.visible);plane.position.set(flight.x,flight.y,flight.z);plane.rotation.z=frame?.flight?.bank??Math.sin(time*Math.PI/20)*.025;if(frame?.flight){plane.rotation.y=frame.flight.yaw||0;}
  const q=(Math.sin(time*Math.PI*2/10)+1)/2;arm.rotation.x=reduced||time<4?0:-.63*q*q*(3-2*q);arm.rotation.z=reduced||time<4?0:.35*q;
  smoke.visible=!reduced&&(frame?frame.kind==='smoke':time>=4);smoke.material.opacity=frame?.kind==='smoke'?.84*Math.min(1,frame.age/1.5,(frame.duration-frame.age)/1.8):.38;for(let i=0;i<10;i++){const age=((time%8)+i*.8)%8,t=age/8;dummy.position.set(.43+Math.sin(age*.7+i)*.055+t*.65,-.26+t*(frame?3.6:.86),.38+t*.25);dummy.rotation.set(0,-.63,Math.sin(age)*.12);dummy.scale.setScalar((.055+t*(frame?.kind==='smoke'?.95:.10))*Math.sin(t*Math.PI));dummy.updateMatrix();smoke.setMatrixAt(i,dummy.matrix);}smoke.instanceMatrix.needsUpdate=true;
 },resident,smoke,plane,snapshot:()=>({dogs:dogs.filter(d=>d.g.visible).length,plane:plane.visible,resident:true})};
}

// Periodic foot trajectory: stance cancels forward translation, with C1 liftoff/landing.
export function dogGait(age,speed,offset=0){
 const A=.19,stance=.62,q=((age*speed*stance/(2*A)+offset)%1+1)%1;
 if(q<stance)return{x:A-2*A*q/stance,lift:0,stance:true};
 const u=(q-stance)/(1-stance),m=-2*A*(1-stance)/stance,h=u*u*(3-2*u);
 return{x:-A+2*A*h+m*(2*u*u*u-3*u*u+u),lift:.075*Math.sin(Math.PI*u)**2,stance:false};
}
