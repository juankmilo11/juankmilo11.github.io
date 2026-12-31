import {makeStreetLamp,makeMotorcycle} from './park-street-props.js?v=polished-light-2';
import {ACTIVITIES,activityAt,lampAt,planForDistances,retimeActivity} from './park-timeline.js?v=polished-light-2';
import {visitAt,visitLength,groundAt,dogGait} from './fontana-ambient-life.js?v=polished-light-2';

// The authored models share one real depth buffer: no foreground sprite masks.
export function makeParkCinema(T,h){
 const {scene,camera,layer,merge,canvasTexture,sun,hemisphere,skyMat,windShaders,streetLife,ambientLife,cycle,wheels,legs,segment,birds,wireY}=h;
 const unlit=new Map();scene.traverse(o=>{for(const m of(Array.isArray(o.material)?o.material:[o.material]))if(m?.isMeshBasicMaterial&&m.color&&!unlit.has(m))unlit.set(m,m.color.clone());});
 const V=(...v)=>new T.Vector3(...v),TAU=Math.PI*2,lerp=(a,b,u)=>a+(b-a)*u;
 const schedules=[{name:'cyclist',start:4,duration:12,from:-.14,to:1.14},{name:'car-ochre',start:19,duration:20,from:-.18,to:1.18},{name:'family',start:8,duration:30,from:-.18,to:1.18}];
 const off=()=>({visible:false,x:0,frame:0});
 const glowMap=canvasTexture(96,96,(c,w,hh)=>{const g=c.createRadialGradient(w/2,hh/2,0,w/2,hh/2,w/2);g.addColorStop(0,'#fff4cfee');g.addColorStop(.12,'#ffe39eaa');g.addColorStop(.38,'#ffbd5945');g.addColorStop(1,'#f49c3000');c.fillStyle=g;c.fillRect(0,0,w,hh);});
 const lampGroup=layer('39 · warm lamps and night insects'),lamps=[];
 for(const[index,[x,y,z]]of[[-4.4,7.8,5.2],[.35,8.95,-8.7]].entries()){
  const l=makeStreetLamp(T,{merge,canvasTexture,glowMap,side:index?-1:1});l.g.position.set(x,y,z);l.pool.position.set(x+l.reach,.018,z);lampGroup.add(l.pool,l.g);lamps.push({...l,x});
 }
 const insects=new T.InstancedMesh(new T.SphereGeometry(.012,5,4),new T.MeshBasicMaterial({color:'#ffe6a7',transparent:true,opacity:.6}),18);insects.frustumCulled=false;lampGroup.add(insects);const dummy=new T.Object3D();
 // A warm interior anchored to the actual open second-floor window.
 const resident=ambientLife.resident,windowGlow=new T.Mesh(new T.PlaneGeometry(1.05,1.18),new T.MeshBasicMaterial({color:'#f3bd68',transparent:true,opacity:.8,depthWrite:false}));windowGlow.position.set(.14,-.04,-.035);resident.add(windowGlow);
 const windowLamp=new T.PointLight('#ffd99c',6,3.8,2);windowLamp.position.set(.14,.1,.38);resident.add(windowLamp);

 const mat=(color,metalness=0)=>new T.MeshStandardMaterial({color,roughness:metalness?.32:.78,metalness});
 function sphere(g,m,p,s){const o=new T.Mesh(new T.SphereGeometry(1,16,12),m);o.position.set(...p);o.scale.set(...s);g.add(o);return o;}
 function rod(g,a,b,r,m){const aa=V(...a),bb=V(...b),d=bb.clone().sub(aa),o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),10),m);o.position.copy(aa).add(bb).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());g.add(o);return o;}
 const motor=makeMotorcycle(T,{merge,canvasTexture}),moto=motor.g,motoWheels=motor.wheels;layer('40 · motorcycle with seated rider').add(moto);
 const cat=new T.Group();cat.name='walking street cat';const fur=mat('#a4957f'),cream=mat('#cfbfa2'),dark=mat('#303333'),catLegs=[];
 sphere(cat,fur,[0,.30,0],[.29,.13,.105]);const head=sphere(cat,fur,[.28,.39,0],[.115,.11,.10]);sphere(head,cream,[.69,-.20,.35],[.4,.30,.32]);
 for(const s of[-1,1]){const ear=new T.Mesh(new T.ConeGeometry(.046,.105,3),fur);ear.position.set(.28,.51,s*.065);ear.rotation.z=-.10;cat.add(ear);sphere(cat,dark,[.365,.42,s*.062],[.009,.015,.007]);}
 for(const x of[-.22,.20])for(const s of[-1,1]){const hip=new T.Group();hip.position.set(x,.235,s*.075);const shin=new T.Group();shin.position.y=-.12;hip.add(shin);rod(hip,[0,0,0],[0,-.12,0],.026,fur);rod(shin,[0,0,0],[0,-.12,0],.018,cream);const ankle=new T.Group();ankle.position.y=-.12;shin.add(ankle);sphere(ankle,cream,[.026,-.005,0],[.045,.022,.029]);cat.add(hip);catLegs.push({hip,shin,ankle,phase:(x>0?0:.5)+(s>0?.5:0)});}
 const tailSegments=[];let parent=cat;for(let i=0;i<5;i++){const joint=new T.Group();joint.position.set(i?-.095:-.27,i?.025:.35,0);rod(joint,[0,0,0],[-.10,.025,0],.021-i*.003,fur);parent.add(joint);parent=joint;tailSegments.push(joint);}layer('41 · roaming street cat').add(cat);
 const shadowMap=canvasTexture(64,64,(c,w,hh)=>{const g=c.createRadialGradient(w/2,hh/2,0,w/2,hh/2,w/2);g.addColorStop(0,'#10221788');g.addColorStop(1,'#10221700');c.fillStyle=g;c.fillRect(0,0,w,hh);});
 for(const[g,w,d]of[[moto,1.9,.7],[cat,.8,.38]]){const o=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.5}));o.rotation.x=-Math.PI/2;o.position.y=.012;g.add(o);}
 let lastAspect=0,ranges={},event=null,daylight=0,frames=0,firstDay=false,plan=ACTIVITIES,timelineOffset=0,lastActivityTime=-1;
 function edge(z,y,side){let lo=-160,hi=160;for(let i=0;i<30;i++){const m=(lo+hi)/2;if(V(m,y,z).project(camera).x<side)lo=m;else hi=m;}return(lo+hi)/2;}
 function range(z,y,pad){return[edge(z,y,-1)-pad,edge(z,y,1)+pad];}
 function refresh(){camera.updateMatrixWorld(true);ranges={road:range(-11.35,.5,2),reverseRoad:range(-12.9,.5,2),people:range(-9.12,.8,1.2),reversePeople:range(-14.7,.8,1.2),bike:range(-12.05,.8,1),cat:range(-6,.3,.85),sky:range(-100,30,6)};lastAspect=camera.aspect;}
 function trimmedVisit(kind){let lo=0,hi=1;for(let i=0;i<=160;i++){const u=i/160,s=visitAt(kind,(kind==='enter'?5:24)+u*(kind==='enter'?18:15)),p=V(s.x,.9,s.z).project(camera);if(p.x>-1.15&&p.x<1.15&&p.y>-1.2&&p.y<1.2){lo=Math.max(0,u-.02);break;}}for(let i=160;i>=0;i--){const u=i/160,s=visitAt(kind,(kind==='enter'?5:24)+u*(kind==='enter'?18:15)),p=V(s.x,.9,s.z).project(camera);if(p.x>-1.15&&p.x<1.15&&p.y>-1.2&&p.y<1.2){hi=Math.min(1,u+.02);break;}}return[lo,hi];}
 let visitRanges={};
 function animate(time,input){
  const reduced=input.reduced,day=input.daylight??1,clock=input.activityTime??-1;daylight=day;frames++;
  if(input.seek||clock<lastActivityTime)timelineOffset=0;
  if(camera.aspect!==lastAspect){refresh();visitRanges={enter:trimmedVisit('enter'),exit:trimmedVisit('exit')};const span=a=>Math.abs(a[1]-a[0]),peopleSpan=Math.max(span(ranges.people),span(ranges.reversePeople)),next=planForDistances({family:peopleSpan,couple:peopleSpan,friends:peopleSpan,car:Math.max(span(ranges.road),span(ranges.reverseRoad)),motorcycle:span(ranges.road),bicycle:span(ranges.bike),cat:span(ranges.cat),'park-enter':visitLength('enter')*(visitRanges.enter[1]-visitRanges.enter[0]),'park-exit':visitLength('exit')*(visitRanges.exit[1]-visitRanges.exit[0]),pigeon:span(range(-15,11,3)),plane:span(ranges.sky)});if(!input.seek)timelineOffset=retimeActivity(clock+timelineOffset,plan,next)-clock;plan=next;}
  lastActivityTime=clock;
  const phase=time*TAU/40;skyMat.uniforms.phase.value=phase;skyMat.uniforms.daylight.value=day;
  sun.intensity=.045+day*2.1;sun.color.set('#ffd9b0').lerp(new T.Color('#fff2dc'),day);hemisphere.intensity=.12+day*1.48;scene.fog.color.set('#111b30').lerp(new T.Color('#c6c6ad'),day);scene.environmentIntensity=.12+day*.53;
  for(const[m,base]of unlit)m.color.copy(base).multiplyScalar(.10+day*.90);
  h.swings?.forEach((g,i)=>g.rotation.x=reduced?0:Math.sin(time*(.9+i*.12)+i)*.045);
  for(const shader of windShaders)shader.uniforms.parkTime.value=reduced?0:time;
  for(let i=0;i<lamps.length;i++){const l=lamps[i],v=lampAt(time,day,i);l.light.intensity=v*26;l.glow.material.opacity=v*.8;l.glow.visible=l.pool.visible=v>.003;l.bulb.material.emissiveIntensity=v*2.2;l.light.visible=v>.003;l.pool.material.opacity=v*.22;if(i===0){l.g.position.x=l.x+(camera.aspect<.9?5.6:0);l.pool.position.x=l.g.position.x+l.reach;}}
  windowGlow.material.opacity=(1-day)*.82;windowLamp.intensity=(1-day)*5;windowLamp.visible=day<.995;
  insects.visible=!reduced&&day<.96;insects.material.opacity=(1-day)**2*.7;for(let i=0;i<18;i++){const l=lamps[i%2],a=time*(1.1+i*.03)+i*2.399;dummy.position.set(l.g.position.x+l.reach+Math.sin(a)*(.25+(i%3)*.15),l.g.position.y-.1+Math.sin(time*2.1+i)*.33+day*day*2,l.g.position.z+Math.cos(a*1.3)*.4);dummy.scale.setScalar(.7+.3*Math.sin(time*3+i));dummy.updateMatrix();insects.setMatrixAt(i,dummy.matrix);}insects.instanceMatrix.needsUpdate=true;
  event=reduced?null:activityAt(clock+timelineOffset,plan);const e=event||{kind:'none',u:0,age:0,duration:1,index:0,direction:1},direction=e.direction;
  const road=direction>0?ranges.road:[...ranges.reverseRoad].reverse(),people=direction>0?ranges.people:[...ranges.reversePeople].reverse();
  const visitKind=e.kind==='park-exit'?'exit':'enter',vr=visitRanges[visitKind]||[0,1],visitU=lerp(vr[0],vr[1],e.u),visitDuration=visitKind==='enter'?18:15;
  const frame={...e,roadX:lerp(...road,e.u),peopleX:lerp(...people,e.u),peopleSpeed:Math.abs(people[1]-people[0])/e.duration,distance:Math.abs(road[1]-road[0])*e.u,visitTime:(visitKind==='enter'?5:24)+visitU*visitDuration,visitRate:(vr[1]-vr[0])*visitDuration/e.duration};
  const skyRange=direction>0?ranges.sky:[...ranges.sky].reverse();const planePath=new T.CubicBezierCurve3(V(skyRange[0],30,-100),V(lerp(...skyRange,.34),34,-87),V(lerp(...skyRange,.67),32,-110),V(skyRange[1],36,-104));const pp=planePath.getPoint(e.u),pt=planePath.getTangent(e.u);frame.flight={x:pp.x,y:pp.y,z:pp.z,yaw:-Math.atan2(pt.z,pt.x),bank:Math.sin(e.u*Math.PI*2)*.055};
  streetLife.animate(time,schedules,off,reduced,frame);ambientLife.animate(time,reduced,frame);
  cycle.visible=e.kind==='bicycle';const bike=direction>0?ranges.bike:[...ranges.bike].reverse(),distance=Math.abs(bike[1]-bike[0])*e.u,speed=Math.abs(bike[1]-bike[0])/e.duration,pedal=-distance*TAU/3.1;cycle.position.set(lerp(...bike,e.u),0,-12.05);cycle.rotation.y=direction<0?Math.PI:0;wheels.forEach(w=>w.rotation.z=-distance/.355);
  for(const l of legs){const angle=pedal+(l.s<0?Math.PI:0),hip=V(.01,1.03,l.s*.09),foot=V(Math.cos(angle)*.165,.37+Math.sin(angle)*.165,l.s*.11),d=foot.clone().sub(hip),distance=Math.min(.859,d.length()),along=(.42*.42-.44*.44+distance*distance)/(2*distance),hh=Math.sqrt(Math.max(0,.42*.42-along*along));d.normalize();const mid=hip.clone().addScaledVector(d,along).addScaledVector(V(-d.y,d.x,0).normalize(),hh);segment(l.thigh,hip,mid);segment(l.shin,mid,foot);segment(l.crank,V(0,.37,l.s*.11),foot);l.foot.position.copy(foot);}
  for(const b of birds){b.g.visible=e.kind==='pigeon';if(!b.g.visible)continue;const perch=[-10.5,2.6,7.4,-1.3][(e.index+e.cycle)%4],land=V(perch,wireY(perch)+.145,-8.7),enter=e.u<.40,rest=e.u>=.40&&e.u<.58,q=enter?e.u/.40:(e.u-.58)/.42,flight=rest?0:enter?1-Math.max(0,Math.min(1,(e.u-.33)/.07)):Math.min(1,(e.u-.58)/.06);const a=range(-15,11,3),left=direction>0?a[0]:a[1],right=direction>0?a[1]:a[0];const path=enter?new T.CubicBezierCurve3(V(left,12,-15),V(lerp(left,perch,.35),14,-10),V(perch-direction*3,11.5,-7),land):new T.CubicBezierCurve3(land,V(perch+direction*3,11,-7),V(lerp(perch,right,.6),15,-13),V(right,12,-17));const raw=Math.max(0,Math.min(1,q)),flightU=enter?1-(1-raw)**2:raw*raw;b.g.position.copy(rest?land:path.getPoint(flightU));const tangent=path.getTangent(flightU);b.g.rotation.y=rest?Math.sin(time*1.7)*.14:-Math.atan2(tangent.z,tangent.x);b.g.rotation.z=rest?0:Math.atan2(tangent.y,Math.hypot(tangent.x,tangent.z))*.4;b.feet.scale.y=1-.62*flight;b.wings.forEach((w,i)=>{w.rotation.x=(i?1:-1)*(1.10*(1-flight)+Math.sin(time*27)*.95*flight);w.scale.z=.48+.52*flight;});}
  moto.visible=e.kind==='motorcycle';moto.position.set(lerp(...road,e.u),Math.sin(time*11)*.004,-11.7);moto.rotation.set(Math.sin(e.u*Math.PI)*.018,direction<0?Math.PI:0,Math.sin(time*9)*.004);motoWheels.forEach(w=>w.rotation.z=-frame.distance/motor.radius);
  cat.visible=e.kind==='cat';const cr=direction>0?ranges.cat:[...ranges.cat].reverse(),x=lerp(...cr,e.u),z=-6+Math.sin(e.u*Math.PI)*1.7;cat.position.set(x,groundAt(x,z)+.012,z);cat.rotation.y=-Math.atan2(Math.cos(e.u*Math.PI)*Math.PI*1.7,cr[1]-cr[0]);const catSpeed=Math.abs(cr[1]-cr[0])/e.duration;for(const l of catLegs){const paw=dogGait(e.age,catSpeed/.56,l.phase),dx=paw.x*.56,dy=paw.lift*.56+.022-.235,d=Math.min(.2399,Math.hypot(dx,dy)),axis=Math.atan2(dx,-dy),bend=Math.acos(d/.24),a=axis+bend,b=axis-bend;l.hip.rotation.z=a;l.shin.rotation.z=b-a;l.ankle.rotation.z=-b;}tailSegments.forEach((j,i)=>{j.rotation.x=Math.sin(time*2+i*.5)*.12;j.rotation.z=.14+Math.sin(time*1.1+i)*.035;});head.rotation.y=Math.sin(time*1.3)*.14;
  firstDay=firstDay||day>=.999;
 }
 function clockSafe(){return lastActivityTime+timelineOffset;}
 return{animate,get plan(){return plan;},snapshot:()=>({event:event?.kind||null,eventProgress:event?.u??0,daylight,frames,firstDay,nightLights:lamps.map(l=>l.light.intensity),insects:insects.visible,windowLight:windowLamp.intensity,smoke:ambientLife.smoke.visible,motorcycle:moto.visible,cat:cat.visible,windShaders:windShaders.length,actualDepth:true,maxQuietSeconds:.95,pace:'world-metres-per-second',plan:plan.map(e=>({kind:e.kind,duration:e.duration,gap:e.gap})),timelineTime:clockSafe()})};
}
