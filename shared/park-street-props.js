// Authored street props. Merge static pieces by material; keep only wheels and
// lamp emissions live, so extra modelling does not mean one draw per small part.
function kit(T,merge){
 const V=(...a)=>new T.Vector3(...a);
 const mat=(color,metalness=0,roughness=.65)=>new T.MeshStandardMaterial({color,metalness,roughness});
 function mesh(g,geo,m,p=[0,0,0],s=[1,1,1],r=[0,0,0]){const o=new T.Mesh(geo,m);o.position.set(...p);o.scale.set(...s);o.rotation.set(...r);g.add(o);return o;}
 const ball=(g,m,p,s)=>mesh(g,new T.SphereGeometry(1,18,12),m,p,s);
 const box=(g,m,p,s,r)=>mesh(g,new T.BoxGeometry(1,1,1),m,p,s,r);
 function rod(g,m,a,b,r=.02){const aa=V(...a),bb=V(...b),d=bb.clone().sub(aa),o=mesh(g,new T.CylinderGeometry(r,r,d.length(),10),m,aa.add(bb).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;}
 function bake(g,keep=[]){g.updateMatrix();const buckets=new Map();for(const o of [...g.children]){if(!o.isMesh||keep.includes(o))continue;o.updateMatrix();const geo=o.geometry.clone().applyMatrix4(o.matrix);if(!buckets.has(o.material))buckets.set(o.material,[]);buckets.get(o.material).push(geo);g.remove(o);o.geometry.dispose();}for(const[m,parts]of buckets)g.add(new T.Mesh(merge(parts),m));}
 return {mat,mesh,ball,box,rod,bake};
}

export function makeStreetLamp(T,{merge,canvasTexture,glowMap,side=1}){
 const k=kit(T,merge),g=new T.Group();g.name='galvanized cobra-head street lamp';
 const zinc=k.mat('#8d9690',.62,.42),housing=k.mat('#576764',.4,.5),rim=k.mat('#b3bbb1',.55,.32),reach=side*1.25;
 // Sleeve, clamps, diagonal brace and a gently rising bent arm.
 for(const y of[-.23,.12])k.mesh(g,new T.CylinderGeometry(.16,.16,.065,16),zinc,[0,y,0]);
 const curve=new T.CatmullRomCurve3([new T.Vector3(0,-.12,0),new T.Vector3(side*.32,.06,0),new T.Vector3(side*.85,.18,0),new T.Vector3(reach,.15,0)]);
 k.mesh(g,new T.TubeGeometry(curve,18,.033,8,false),zinc);k.rod(g,zinc,[0,-.26,0],[side*.55,.13,0],.018);
 for(const z of[-.13,.13])k.ball(g,rim,[.06,0,z],[.035,.025,.025]);
 k.ball(g,housing,[reach,.15,0],[.36,.105,.21]);k.ball(g,rim,[reach,.105,0],[.335,.027,.19]);
 for(let i=0;i<6;i++)k.box(g,housing,[reach-side*.22+i*.065,.261,0],[.022,.018,.21]);
 const lensMap=canvasTexture(128,64,(c,w,h)=>{c.fillStyle='#e4e5d5';c.fillRect(0,0,w,h);for(let y=2;y<h;y+=7)for(let x=3;x<w;x+=8){c.fillStyle='#faf6dd';c.fillRect(x,y,5,4);c.fillStyle='#909f9e55';c.fillRect(x+4,y,1,4);}});
 const lens=new T.Mesh(new T.SphereGeometry(1,20,10),new T.MeshStandardMaterial({map:lensMap,color:'#dfe1d3',emissive:'#ffd59b',emissiveIntensity:0,roughness:.28,metalness:.12}));lens.scale.set(.30,.025,.16);lens.position.set(reach,.078,0);g.add(lens);k.bake(g,[lens]);
 const glow=new T.Sprite(new T.SpriteMaterial({map:glowMap,color:'#ffc46a',transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));glow.position.set(reach,.065,0);glow.scale.set(1.25,1.25,1);g.add(glow);
 const light=new T.PointLight('#ffd18b',26,15,2);light.position.set(reach,-.05,0);g.add(light);
 const pool=new T.Mesh(new T.PlaneGeometry(7,7),new T.MeshBasicMaterial({map:glowMap,color:'#ffc980',transparent:true,depthWrite:false,opacity:.35,blending:T.AdditiveBlending}));pool.rotation.x=-Math.PI/2;
 return {g,bulb:lens,glow,light,pool,reach};
}

export function makeMotorcycle(T,{merge,canvasTexture}){
 const k=kit(T,merge),g=new T.Group();g.name='articulated neighbourhood motorcycle';
 const steel=k.mat('#536064',.65,.35),chrome=k.mat('#b6c0bd',.78,.23),rubber=k.mat('#232a2d',0,.87),paint=k.mat('#496d7b',.42,.28),engine=k.mat('#76817e',.55,.57),cloth=k.mat('#4a5860',0,.91),pants=k.mat('#3a464d',0,.88),skin=k.mat('#be977b',0,.8),helmet=k.mat('#d9d7cb',.25,.3),visor=k.mat('#172c35',.48,.12),red=k.mat('#b55048',.22,.32),amber=k.mat('#cc9a4f',.2,.32);
 const wheels=[];
 for(const x of[-.65,.67]){
  const w=new T.Group();w.name='motorcycle rolling wheel';w.position.set(x,.30,0);
  k.mesh(w,new T.TorusGeometry(.275,.045,10,36),rubber);for(const z of[-.025,.025])k.mesh(w,new T.TorusGeometry(.224,.012,6,32),chrome,[0,0,z]);
  for(let i=0;i<16;i++){const a=i*Math.PI/8;k.rod(w,chrome,[0,0,.018],[Math.cos(a)*.22,Math.sin(a)*.22,-.018],.005);}
  k.mesh(w,new T.CylinderGeometry(.095,.095,.065,20),engine,[0,0,0],[1,1,1],[Math.PI/2,0,0]);k.mesh(w,new T.TorusGeometry(.15,.009,5,28),steel,[0,0,.045]);k.bake(w);g.add(w);wheels.push(w);
 }
 for(const z of[-.115,.115]){
  k.rod(g,steel,[-.65,.30,z],[.04,.54,z],.026);k.rod(g,chrome,[.67,.30,z],[.46,.97,z],.028);k.rod(g,steel,[.43,.69,z],[.37,1.06,z],.030);
  k.rod(g,chrome,[-.53,.35,z],[-.32,.71,z],.022);for(let i=0;i<8;i++)k.mesh(g,new T.TorusGeometry(.035,.008,4,9),steel,[-.50+i*.022,.40+i*.032,z],[1,1,1],[.6,0,0]);
 }
 k.rod(g,steel,[-.56,.45,0],[.24,.65,0],.04);k.rod(g,steel,[.24,.65,0],[.43,.91,0],.03);
 k.ball(g,engine,[-.02,.43,0],[.20,.18,.16]);for(let i=0;i<5;i++)k.box(g,chrome,[.06,.49+i*.025,0],[.22,.012,.32]);
 k.ball(g,paint,[.12,.76,0],[.30,.17,.205]);k.ball(g,rubber,[-.25,.79,0],[.32,.055,.185]);k.ball(g,paint,[-.52,.70,0],[.22,.07,.16]);
 for(const x of[-.65,.67])k.mesh(g,new T.TorusGeometry(.335,.023,6,28,Math.PI*.92),paint,[x,.31,0],[1,1,1],[0,0,.04]);
 k.rod(g,chrome,[-.70,.26,-.19],[.23,.28,-.19],.042);k.mesh(g,new T.CylinderGeometry(.041,.041,.025,12),rubber,[-.71,.26,-.19],[1,1,1],[0,0,Math.PI/2]);
 k.rod(g,steel,[.46,1.01,-.22],[.46,1.01,.22],.019);
 for(const side of[-1,1]){k.rod(g,chrome,[.45,1.02,side*.19],[.41,1.23,side*.27],.012);k.ball(g,steel,[.41,1.24,side*.27],[.075,.045,.018]);k.ball(g,chrome,[.415,1.245,side*.283],[.062,.033,.005]);k.ball(g,amber,[.57,.79,side*.22],[.038,.029,.035]);k.rod(g,steel,[-.10,.35,side*.12],[-.10,.35,side*.27],.017);}
 k.mesh(g,new T.CylinderGeometry(.105,.105,.12,24),chrome,[.54,.88,0],[1,1,1],[0,0,Math.PI/2]);k.mesh(g,new T.CylinderGeometry(.085,.085,.012,24),k.mat('#e3dfbc',.1,.2),[.607,.88,0],[1,1,1],[0,0,Math.PI/2]);k.ball(g,red,[-.71,.69,0],[.035,.040,.095]);k.box(g,helmet,[-.79,.56,0],[.018,.10,.16],[0,0,-.17]);
 // A seated pelvis, torso, paired bent limbs, gloved hands and full helmet.
 k.ball(g,pants,[-.23,.86,0],[.17,.11,.145]);const torso=k.ball(g,cloth,[-.14,1.075,0],[.18,.26,.145]);torso.rotation.z=-.20;k.ball(g,steel,[-.095,1.305,0],[.09,.022,.09]);
 k.ball(g,skin,[-.075,1.365,0],[.095,.10,.085]);k.ball(g,helmet,[-.09,1.43,0],[.14,.155,.132]);k.mesh(g,new T.SphereGeometry(1,24,12,Math.PI*.63,Math.PI*.74,Math.PI*.30,Math.PI*.30),visor,[-.09,1.43,0],[.144,.158,.136]);k.rod(g,steel,[-.04,1.29,-.1],[-.04,1.29,.1],.012);
 for(const side of[-1,1]){
  k.rod(g,cloth,[-.11,1.23,side*.14],[.20,1.06,side*.20],.049);k.rod(g,cloth,[.20,1.06,side*.20],[.46,1.01,side*.22],.040);k.ball(g,rubber,[.46,1.01,side*.22],[.057,.042,.045]);
  k.rod(g,pants,[-.23,.85,side*.13],[.13,.58,side*.21],.062);k.rod(g,pants,[.13,.58,side*.21],[-.10,.37,side*.23],.048);k.ball(g,rubber,[-.04,.35,side*.23],[.13,.052,.066]);
 }
 k.bake(g);return {g,wheels,radius:.32};
}
