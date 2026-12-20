// Original small-scale street life. Real units, shared vertex-colour material,
// articulated limbs/wheels and off-screen entry/exit in the forty-second loop.
export function makeStreetLife(T,layer,merge){
 const coat=new T.MeshStandardMaterial({vertexColors:true,roughness:.67,metalness:.05});
 const glass=new T.MeshStandardMaterial({color:'#537481',roughness:.23,metalness:.45,side:T.DoubleSide});
 function part(parts,g,color,p=[0,0,0],s=[1,1,1],rot=[0,0,0]){g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(...s)));const c=new T.Color(color),v=[];for(let i=0;i<g.attributes.position.count;i++)v.push(c.r,c.g,c.b);g.setAttribute('color',new T.Float32BufferAttribute(v,3));parts.push(g);}
 const box=(p,c,pos,s)=>part(p,new T.BoxGeometry(1,1,1),c,pos,s);
 const ball=(p,c,pos,s)=>part(p,new T.SphereGeometry(1,14,10),c,pos,s);
 const mesh=p=>new T.Mesh(merge(p),coat);
 const cars=[];
 for(const [name,color]of[['car-ochre','#b6994e'],['car-blue','#547f91']]){
  const g=new T.Group();g.name=name;const p=[],windows=[];
  ball(p,color,[0,.61,0],[1.86,.32,.74]);box(p,color,[0,.49,0],[3.35,.32,1.42]);
  // Sloping hatchback roof and dark glazing, with solid pillars/frame.
  const roof=new T.Shape();roof.moveTo(-1.1,.83);roof.lineTo(-.80,1.28);roof.lineTo(.45,1.28);roof.lineTo(1.1,.83);roof.closePath();const roofGeometry=new T.ExtrudeGeometry(roof,{depth:1.16,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:1,steps:1});roofGeometry.translate(0,0,-.58);part(p,roofGeometry,color);
  const sideWindow=new T.Shape();sideWindow.moveTo(-.94,.89);sideWindow.lineTo(-.73,1.22);sideWindow.lineTo(.39,1.22);sideWindow.lineTo(.91,.89);sideWindow.closePath();
  for(const side of[-1,1]){
   part(windows,new T.ShapeGeometry(sideWindow),'#fff',[0,0,side*.612]);
   box(p,'#344346',[-.18,1.055,side*.618],[.08,.48,.025]);
   box(p,color,[-.14,1.25,side*.61],[1.49,.045,.045]);
   for(const x of[-.64,.45]){box(p,'#bac0b6',[x,.81,side*.739],[.16,.025,.024]);box(p,'#444b4b',[x-.05,.36,side*.74],[.16,.14,.03]);}
   ball(p,color,[.75,.94,side*.77],[.13,.06,.09]);
   box(p,'#e7d7af',[1.60,.62,side*.49],[.07,.14,.30]);box(p,'#a1453b',[-1.66,.62,side*.49],[.06,.15,.30]);
  }
  const windscreen=new T.BoxGeometry(.025,.70,1.10);part(windows,windscreen,'#fff',[.778,1.059,0],[1,1,1],[0,0,.965252]);
  part(windows,new T.BoxGeometry(.025,.47,1.06),'#fff',[-.954,1.058,0],[1,1,1],[0,0,-.588003]);
  for(const x of[-1.73,1.73]){box(p,'#3b4647',[x,.43,0],[.07,.10,1.15]);box(p,'#d7d5c1',[x,.50,0],[.025,.12,.34]);}
  box(p,'#303a3c',[1.71,.59,0],[.024,.11,.51]);
  const wheels=[];for(const x of[-1.08,1.03]){const pieces=[];for(const side of[-1,1]){part(pieces,new T.CylinderGeometry(.30,.30,.16,20),'#252d30',[0,0,side*.70],[1,1,1],[Math.PI/2,0,0]);part(pieces,new T.CylinderGeometry(.18,.18,.17,12),'#adb4b1',[0,0,side*.715],[1,1,1],[Math.PI/2,0,0]);for(let i=0;i<5;i++)part(pieces,new T.BoxGeometry(.25,.035,.018),'#69767c',[0,0,side*.81],[1,1,1],[0,0,i*Math.PI/5]);}const wheel=new T.Group();wheel.add(mesh(pieces));wheel.position.set(x,.30,0);g.add(wheel);wheels.push(wheel);}
  g.add(mesh(p));g.add(new T.Mesh(merge(windows),glass));layer('33 · modeled residential traffic').add(g);cars.push({g,wheels,name});
 }
 const people=[];
 for(const[name,color,skin]of[['walker-sage','#7b8c74','#bc9176'],['walker-terracotta','#aa7560','#a47b60']]){
  const g=new T.Group();g.name=name;const p=[];
  ball(p,color,[0,1.19,0],[.19,.30,.14]);ball(p,'#384854',[0,.90,0],[.17,.14,.135]);
  part(p,new T.CylinderGeometry(.052,.06,.12,9),skin,[0,1.49,0]);ball(p,skin,[.015,1.64,0],[.103,.135,.096]);ball(p,'#3d3933',[-.015,1.73,0],[.105,.067,.10]);
  ball(p,skin,[.105,1.64,0],[.029,.034,.025]);
  for(const side of[-1,1])ball(p,'#34332f',[.073,1.67,side*.067],[.009,.007,.006]);
  const limbs=[];
  for(const side of[-1,1]){
   const limb=(colour,r1,r2)=>{const pieces=[];part(pieces,new T.CylinderGeometry(r1,r2,1,9),colour);const m=mesh(pieces);g.add(m);return m;};
   const footParts=[];ball(footParts,'#d4cfb9',[.045,0,0],[.135,.055,.07]);const foot=mesh(footParts);g.add(foot);
   limbs.push({side,kind:'leg',thigh:limb('#42525b',.07,.062),shin:limb('#42525b',.056,.044),foot});
   const arm=new T.Group();arm.position.set(0,1.38,side*.15);const ap=[];ball(ap,color,[0,-.15,0],[.06,.19,.061]);ball(ap,color,[.028,-.39,0],[.043,.16,.045]);ball(ap,skin,[.04,-.54,0],[.039,.054,.036]);arm.add(mesh(ap));g.add(arm);limbs.push({g:arm,side,kind:'arm'});
  }
  g.add(mesh(p));layer('34 · walking neighbours').add(g);people.push({g,limbs,name});
 }
 return{animate(time,schedules,actorAt,reduced){
  for(const car of cars){const a=schedules.find(a=>a.name===car.name),state=actorAt(a,time),direction=Math.sign(a.to-a.from);car.g.visible=!reduced&&state.visible;car.g.position.set((state.x-.5)*58,0,direction>0?-11.35:-12.9);car.g.rotation.y=direction<0?Math.PI:0;for(const w of car.wheels)w.rotation.z=-time*Math.abs(a.to-a.from)*58/a.duration/.30;}
  for(const p of people){
   const a=schedules.find(a=>a.name===p.name),state=actorAt(a,time),direction=Math.sign(a.to-a.from),phase=((time-a.start+40)%40)*Math.PI*2*1.55,bob=.012*Math.cos(phase*2);
   p.g.visible=!reduced&&state.visible;p.g.position.set((state.x-.5)*46,.11+bob,direction>0?-9.12:-14.7);p.g.rotation.y=direction<0?Math.PI:0;
   for(const l of p.limbs){const step=phase+(l.side<0?Math.PI:0);if(l.kind==='arm'){l.g.rotation.z=-Math.sin(step)*.24;continue;}
    const hip=new T.Vector3(0,.91,l.side*.09),foot=new T.Vector3(Math.cos(step)*.30,.06-bob+Math.max(0,Math.sin(step))*.09,l.side*.09),d=foot.clone().sub(hip),length=Math.min(.899,d.length()),along=length*.5,height=Math.sqrt(Math.max(0,.45*.45-along*along));d.normalize();const knee=hip.clone().addScaledVector(d,along).addScaledVector(new T.Vector3(-d.y,d.x,0),height);
    for(const[m,aa,bb]of[[l.thigh,hip,knee],[l.shin,knee,foot]]){const axis=bb.clone().sub(aa);m.position.copy(aa).add(bb).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.clone().normalize());m.scale.y=axis.length();}l.foot.position.copy(foot);
   }
  }
 }};
}
