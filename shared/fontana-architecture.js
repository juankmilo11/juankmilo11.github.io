// Original geometry, in metres. Layout follows the uncropped composition reference.
export function exitPathX(z){const t=Math.max(0,Math.min(1,(18-z)/26.45)),u=1-t;return u*u*u*-4.7+3*u*u*t*-8.6+3*u*t*t*-7.3+t*t*t*-4;}
export function lawnHeight(x,z){return z< -7?0:.025*Math.sin(x*.31+z*.17)+.018*Math.sin(z*.63-x*.13);}

export function buildParkArchitecture(T,h){
 const {box,batch,beam,curved,sphere,material,canvasTexture,layer,merge,range,rand,maps,steel,zinc,concrete,blue,yellow,rubber,bark}=h;
 const TAU=Math.PI*2;
 const stone=canvasTexture(256,256,(c,w)=>{c.fillStyle='#87887e';c.fillRect(0,0,w,w);for(let y=0;y<4;y++)for(let x=0;x<4;x++){const v=range(151,178)|0;c.fillStyle=`rgb(${v+5},${v+4},${v-2})`;c.fillRect(x*64+1,y*64+1,62,62);}for(let i=0;i<15000;i++){c.fillStyle=rand()<.5?'#ffffff12':'#252b2411';c.fillRect(rand()*w,rand()*w,1,1);}});
 stone.wrapS=stone.wrapT=T.RepeatWrapping;stone.repeat.set(62,1);
 const paving=material('#e5e0d2',.94,{map:stone,bumpMap:stone,bumpScale:.007});
 const curbMats=['#b5b5a8','#c4c2b2','#aaa99e'].map(c=>material(c));
 const roadTex=canvasTexture(256,256,(c,w)=>{c.fillStyle='#6c7070';c.fillRect(0,0,w,w);for(let i=0;i<25000;i++){const v=range(55,145)|0;c.fillStyle=`rgba(${v},${v+2},${v+2},.25)`;c.fillRect(rand()*w,rand()*w,rand()<.9?1:2,1);}});
 roadTex.wrapS=roadTex.wrapT=T.RepeatWrapping;roadTex.repeat.set(65,2.2);
 const asphalt=material('#8c9091',1,{map:roadTex,bumpMap:roadTex,bumpScale:.011});
 box('05 · textured residential asphalt',[0,-.08,-12],[110,.12,3.7],asphalt,undefined,false);
 for(const z of[-9.3,-14.75])box('06 · raised modular pavements',[0,.025,z],[110,.17,1.7],paving);
 for(const z of[-10.14,-13.86]){
  for(let i=0;i<92;i++)box('06 · raised modular pavements',[-54.4+i*1.19,.014,z],[1.18,.23,.18],curbMats[i%3]);
  box('06 · raised modular pavements',[0,-.017,z+(z>-12?-.19:.19)],[110,.035,.24],material('#98998f'));
 }
 // Grated storm drains sit in the gutter, below the kerb, rather than floating.
 for(const x of[-9,12]){box('06 · raised modular pavements',[x,.004,-10.36],[.68,.035,.23],steel);for(let j=0;j<9;j++)box('06 · raised modular pavements',[x-.28+j*.07,.024,-10.36],[.029,.012,.19],zinc);}
 const pathMap=stone.clone();pathMap.repeat.set(1,15);pathMap.needsUpdate=true;h.textures.push(pathMap);
 const pathMat=material('#e3decd',.93,{map:pathMap,bumpMap:pathMap,bumpScale:.009});
 const pv=[],pu=[],pi=[];
 for(let i=0;i<=80;i++){const t=i/80,z=18-26.45*t,x=exitPathX(z),z1=z-.05,dx=exitPathX(z1)-x,l=Math.hypot(dx,-.05),nx=.05/l,nz=dx/l;
  for(const s of[-1,1]){pv.push(x+s*nx*.83,.105,z+s*nz*.83);pu.push((s+1)/2,t);}
  if(i<80){const k=i*2;pi.push(k,k+1,k+2,k+1,k+3,k+2);}
 }
 const pg=new T.BufferGeometry();pg.setAttribute('position',new T.Float32BufferAttribute(pv,3));pg.setAttribute('uv',new T.Float32BufferAttribute(pu,2));pg.setIndex(pi);pg.computeVertexNormals();batch('25 · curved exit path',pg,pathMat);
 for(const s of[-1,1]){const points=Array.from({length:81},(_,i)=>{const z=18-26.45*i/80;return[exitPathX(z)+s*.87,.063,z];});curved('25 · curved exit path',points,.045,curbMats[1],80);}

 // Layered eastern hills: a creative geographic reference, not a surveyed view.
 const hillHeight=(x,back=0)=>34+back*4+12*Math.sin(x*.028+.7+back*.9)+5*Math.sin(x*.073+1.8+back*2)+2.4*Math.sin(x*.17+back)+32*Math.exp(-(((x+71+back*17)/20)**2));
 for(let ridge=2;ridge>=0;ridge--){
  const pos=[],col=[],idx=[],colour=new T.Color(),nx=220,nz=24;
  for(let z=0;z<=nz;z++)for(let i=0;i<=nx;i++){
   const x=-210+i*420/nx,depth=-139-ridge*32-z*27.9/nz,top=hillHeight(x,ridge),y=-2+(top+2)*Math.sin(z/nz*Math.PI*.5);
   pos.push(x,y,depth);const slope=(hillHeight(x+.2,ridge)-hillHeight(x-.2,ridge))/.4,light=.86-.13*slope/Math.sqrt(1+slope*slope)+.07*Math.sin(x*.49+z*.8)+.03*Math.sin(x*1.5-z*.53);colour.set(['#5d756d','#7a8f8b','#93a6a4'][ridge]).multiplyScalar(light);col.push(colour.r,colour.g,colour.b);
   if(z<nz&&i<nx){const a=z*(nx+1)+i;idx.push(a,a+1,a+nx+1,a+1,a+nx+2,a+nx+1);}
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();batch('32 · eastern mountains and Monserrate reference',g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}),undefined,undefined,undefined,false);
 }
 const churchX=-71,churchY=hillHeight(churchX),churchZ=-166.9,ivory=material('#dddcd0'),churchRoof=material('#7b665d');
 box('32 · eastern mountains and Monserrate reference',[churchX,churchY+.56,churchZ],[2.7,1.12,1.5],ivory);
 for(const side of[-1,1]){box('32 · eastern mountains and Monserrate reference',[churchX+side*1.16,churchY+1.12,churchZ+.58],[.44,2.24,.51],ivory);batch('32 · eastern mountains and Monserrate reference',new T.ConeGeometry(.34,.44,4),churchRoof,[churchX+side*1.16,churchY+2.44,churchZ+.58],[1,1,1],[0,Math.PI/4,0],false);}
 box('32 · eastern mountains and Monserrate reference',[churchX,churchY+.51,churchZ+.76],[.39,.85,.025],churchRoof);
 beam('32 · eastern mountains and Monserrate reference',[churchX,churchY+1.2,churchZ],[churchX,churchY+2.5,churchZ],.055,.055,ivory,false);beam('32 · eastern mountains and Monserrate reference',[churchX-.36,churchY+2.13,churchZ],[churchX+.36,churchY+2.13,churchZ],.045,.045,ivory,false);

 // Masonry in staggered courses, varied glazing and full roof/gable volumes.
 const brickTex=canvasTexture(512,512,(c,w)=>{c.fillStyle='#9b9587';c.fillRect(0,0,w,w);for(let r=0;r<32;r++)for(let col=-1;col<9;col++){c.fillStyle=`hsl(${range(19,27)} 29% ${range(39,51)}%)`;c.fillRect(col*64+(r%2)*32+1,r*16+1,62,14);}for(let i=0;i<33000;i++){c.fillStyle=rand()<.5?'#ffffff0a':'#20170e13';c.fillRect(rand()*w,rand()*w,1,1);}});
 brickTex.wrapS=brickTex.wrapT=T.RepeatWrapping;brickTex.repeat.set(4,4.5);
 const bricks=['#c6b19e','#bca58f','#cebaa6'].map(color=>material(color,.94,{map:brickTex,bumpMap:brickTex,bumpScale:.025}));
 const trim=material('#b7b9b1'),sill=material('#d2cfc1'),base=material('#736c61'),door=material('#526062',.65,{metalness:.25});
 const glassMats=Array.from({length:3},(_,k)=>{
  const tex=canvasTexture(64,128,(c,w,hh)=>{const g=c.createLinearGradient(0,0,w,hh);g.addColorStop(0,['#91a9ae','#a6b6b6','#8d9da2'][k]);g.addColorStop(.48,'#71898e');g.addColorStop(.52,'#566769');g.addColorStop(1,'#323f40');c.fillStyle=g;c.fillRect(0,0,w,hh);c.fillStyle='#d0d0bf31';c.fillRect(8+k*8,0,13,hh);c.fillStyle='#e1e9df30';c.fillRect(0,20,w,2);});
  return material('#c2d1d1',.24,{map:tex,metalness:.22});
 });
 const roofTex=canvasTexture(128,128,(c,w)=>{c.fillStyle='#777a72';c.fillRect(0,0,w,w);for(let x=0;x<w;x+=8){c.fillStyle='#acaca388';c.fillRect(x,0,2,w);c.fillStyle='#3f46484d';c.fillRect(x+3,0,1,w);}for(let y=0;y<w;y+=32){c.fillStyle='#434a444f';c.fillRect(0,y,w,1);}});roofTex.wrapS=roofTex.wrapT=T.RepeatWrapping;roofTex.repeat.set(5,4);
 const roofing=material('#aaa89c',.88,{map:roofTex,bumpMap:roofTex,bumpScale:.025});
 function house(x,z,yaw,index){
  const w=7.8,d=7.6,H=8.1+(index%3)*.12,mat=bricks[index%3];
  const frame=new T.Matrix4().makeRotationY(yaw);frame.setPosition(x,0,z);
  const add=(name,g,m,p=[0,0,0],rot=[0,0,0])=>{g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...rot)),new T.Vector3(1,1,1)));g.applyMatrix4(frame);batch(name,g,m);};
  const b=(name,p,s,m,rot)=>add(name,new T.BoxGeometry(...s),m,p,rot);
  b('07 · receding brick housing',[0,H/2,0],[w,H,d],mat);
  b('07 · receding brick housing',[0,.18,0],[w+.04,.36,d+.04],base);
  for(const s of[-1,1]){
   const g=new T.Shape();g.moveTo(-w/2,0);g.lineTo(w/2,0);g.lineTo(0,1.3);g.closePath();
   const geo=new T.ShapeGeometry(g),u=geo.attributes.uv;for(let j=0;j<u.count;j++)u.setXY(j,u.getX(j)/w,u.getY(j)/H);
   add('07 · receding brick housing',geo,mat,[0,H,s*(d/2+.005)],[0,s<0?Math.PI:0,0]);
   b('09 · pitched corrugated roofs',[s*w/4,H+.65,0],[4.3,.13,d+.65],roofing,[0,0,-s*.322]);
   b('09 · pitched corrugated roofs',[s*(w/2+.15),H-.02,0],[.15,.13,d+.7],zinc);
   b('07 · receding brick housing',[s*(w/2-.09),H/2,d/2+.06],[.18,H,.15],trim);
  }
  for(const side of[-1,1]){b('07 · receding brick housing',[side*(w/2-.16),.52,d/2+.11],[.30,.08,.16],sill);b('08 · inset glazing and architectural frames',[side*2.15,.55,d/2+.11],[1.43,.08,.22],sill);}
  b('09 · pitched corrugated roofs',[0,H+1.32,0],[.13,.1,d+.7],zinc);
  function windowAt(cx,cy,cz,angle,variant){
   const wm=new T.Matrix4().compose(new T.Vector3(cx,cy,cz),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),angle),new T.Vector3(1,1,1));
   const win=(p,s,m)=>{const g=new T.BoxGeometry(...s);g.translate(...p);g.applyMatrix4(wm);g.applyMatrix4(frame);batch('08 · inset glazing and architectural frames',g,m);};
   win([0,0,-.035],[1.48,1.55,.045],base);win([0,0,.012],[1.28,1.37,.035],glassMats[variant%3]);
   for(const xx of[-.69,.69])win([xx,0,.045],[.07,1.55,.11],trim);
   for(const yy of[-.74,.74])win([0,yy,.045],[1.45,.07,.11],trim);
   win([0,0,.08],[.035,1.42,.07],zinc);win([0,-.82,.11],[1.63,.11,.34],sill);
   win([0,.81,.05],[1.65,.1,.25],trim);
  }
  for(let f=0;f<3;f++)for(const side of[-1,1])windowAt(side*2.15,1.4+f*2.55,d/2+.045,0,index+f+(side>0?1:0));
  // Side faces stay architectural when the wings advance towards the viewer.
  for(const side of[-1,1])for(let f=0;f<3;f++)for(const dz of[-1.8,1.8])windowAt(side*(w/2+.025),1.4+f*2.55,dz,side*Math.PI/2,index+f);
  b('08 · inset glazing and architectural frames',[0,1.05,d/2+.04],[1.03,2.1,.08],base);b('08 · inset glazing and architectural frames',[0,1.03,d/2+.095],[.88,1.98,.055],door);
  b('08 · inset glazing and architectural frames',[.29,1.05,d/2+.14],[.035,.18,.04],zinc);b('07 · receding brick housing',[0,.08,d/2+.38],[1.6,.16,.65],concrete);
  for(const side of[-1,1]){b('09 · pitched corrugated roofs',[side*(w/2-.22),H/2,d/2+.16],[.07,H,.07],zinc);for(let y=1;y<H;y+=2)b('09 · pitched corrugated roofs',[side*(w/2-.22),y,d/2+.12],[.13,.045,.18],steel);}
 }
 for(let i=0;i<4;i++)house(-13.5+i*9,-62+(i%2)*.6,0,i);
 for(const side of[-1,1])for(let i=0;i<4;i++)house(side*(28-i*4),-61+i*12,-side*.63,4+i+(side>0?4:0));

 const stucco=canvasTexture(128,256,(c,w,hh)=>{c.fillStyle='#c9c7b9';c.fillRect(0,0,w,hh);for(let i=0;i<13000;i++){c.fillStyle=rand()<.6?'#ffffff13':'#45473615';c.fillRect(rand()*w,rand()*hh,1,1);}for(let i=0;i<12;i++){c.fillStyle='#5b594009';c.fillRect(rand()*w,rand()*hh,range(1,3),range(15,60));}});
 const plaster=material('#e2decc',.98,{map:stucco,bumpMap:stucco,bumpScale:.012});
 const towerZ=-72,towerH=26.5;
 box('10 · articulated distant cream building',[1.8,towerH/2,towerZ],[7.2,towerH,7.6],plaster);
 box('10 · articulated distant cream building',[5.8,8.9,towerZ-.7],[2.3,17.8,6.2],plaster);
 for(let f=0;f<11;f++){
  const y=1.2+f*2.35;
  for(const x of[-.55,1.8,4.15]){box('10 · articulated distant cream building',[x,y,towerZ+3.82],[.94,1.14,.045],base);box('10 · articulated distant cream building',[x,y,towerZ+3.87],[.8,1.0,.03],glassMats[f%3]);box('10 · articulated distant cream building',[x,y-.65,towerZ+3.93],[1.1,.1,.2],sill);}
  box('10 · articulated distant cream building',[1.8,y+1.02,towerZ+3.85],[7.25,.07,.16],trim);
  box('10 · articulated distant cream building',[7.0,y,towerZ],[.04,.85,.55],glassMats[0]);
 }
 for(const x of[-1.85,5.45])box('10 · articulated distant cream building',[x,towerH/2,towerZ+3.88],[.14,towerH,.15],trim);
 for(const x of[-1.72,5.32])box('10 · articulated distant cream building',[x,towerH/2,towerZ+3.98],[.07,towerH,.07],zinc);
 for(const x of[.2,2.3,4.4]){box('10 · articulated distant cream building',[x,towerH+.6,towerZ+2.1],[1.4,.55,.16],trim);box('10 · articulated distant cream building',[x,towerH+.6,towerZ+2.18],[1.1,.27,.025],base);}
 box('10 · articulated distant cream building',[1.8,towerH+.18,towerZ],[7.5,.36,7.9],sill);box('10 · articulated distant cream building',[2.5,towerH+.55,towerZ-.5],[2.4,.6,2.2],plaster);

 // A connected play structure: guarded deck, supported slide and inclined stairs.
 const wood=material('#938775'),surfacing=material('#95846f',1),softGreen=material('#6d7b65',1);
 box('31 · playground safety surfacing and monkey bars',[.4,.006,-24],[22.5,.055,7.5],surfacing,undefined,false);
 box('31 · playground safety surfacing and monkey bars',[2.7,.037,-24],[5.3,.01,4.6],softGreen,undefined,false);
 for(const z of[-27.8,-20.2])box('31 · playground safety surfacing and monkey bars',[.4,.026,z],[22.8,.1,.12],concrete);
 for(const x of[-10.95,11.75])box('31 · playground safety surfacing and monkey bars',[x,.026,-24],[.12,.1,7.7],concrete);
 for(const x of[-5.85,-4.15])for(const z of[-24.85,-23.15]){beam('11 · coherent play tower',[x,.04,z],[x,3.1,z],.065,.065,blue);box('11 · coherent play tower',[x,.055,z],[.22,.11,.22],concrete);}
 for(let i=0;i<8;i++)box('11 · coherent play tower',[-5,1.43,-24.77+i*.22],[1.74,.12,.20],wood);
 for(const z of[-24.85,-23.15]){beam('11 · coherent play tower',[-5.85,2.32,z],[-4.15,2.32,z],.035,.035,blue);for(let i=0;i<8;i++){const x=-5.77+i*.22;beam('11 · coherent play tower',[x,1.5,z],[x,2.3,z],.019,.019,yellow);}}
 for(const x of[-5.85,-4.15])for(const side of[-1,1]){beam('11 · coherent play tower',[x,2.32,-24+side*.39],[x,2.32,-24+side*.85],.035,.035,blue);for(const dz of[.48,.7])beam('11 · coherent play tower',[x,1.5,-24+side*dz],[x,2.3,-24+side*dz],.019,.019,yellow);}
 batch('11 · coherent play tower',new T.ConeGeometry(1.55,.85,4),yellow,[-5,3.14,-24],[1,1,1],[0,Math.PI/4,0]);
 const slide=new T.CatmullRomCurve3([[-5.87,1.51,-24],[-6.25,1.46,-24],[-7.5,.58,-24],[-8.6,.20,-24],[-9.2,.18,-24]].map(p=>new T.Vector3(...p)));
 const sp=[],su=[],si=[];for(let i=0;i<=40;i++){const p=slide.getPoint(i/40);for(const s of[-1,1]){sp.push(p.x,p.y,p.z+s*.32);su.push((s+1)/2,i/40);}if(i<40){const k=i*2;si.push(k,k+2,k+1,k+1,k+2,k+3);}}
 const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(sp,3));sg.setAttribute('uv',new T.Float32BufferAttribute(su,2));sg.setIndex(si);sg.computeVertexNormals();batch('12 · supported slide and access stairs',sg,material('#bfc4b8',.36,{metalness:.6,side:T.DoubleSide}));
 for(const s of[-1,1])curved('12 · supported slide and access stairs',Array.from({length:41},(_,i)=>{const p=slide.getPoint(i/40);return[p.x,p.y+.12,p.z+s*.35];}),.045,yellow,40);
 for(const t of[.18,.7]){const p=slide.getPoint(t);for(const s of[-1,1])beam('12 · supported slide and access stairs',[p.x,.04,-24+s*.27],[p.x,p.y-.03,-24+s*.27],.035,.035,blue);}
 for(const s of[-1,1]){
  beam('12 · supported slide and access stairs',[-2.5,.12,-24+s*.39],[-4.15,1.43,-24+s*.39],.04,.04,blue);
  beam('12 · supported slide and access stairs',[-2.5,.74,-24+s*.39],[-4.15,2.08,-24+s*.39],.029,.029,yellow);
 }
 for(let j=0;j<6;j++){const t=(j+.5)/6,x=-2.5-1.65*t,y=.12+1.31*t;box('12 · supported slide and access stairs',[x,y,-24],[.29,.06,.71],zinc);for(const s of[-1,1])beam('12 · supported slide and access stairs',[x,y,-24+s*.39],[x,y+.62,-24+s*.39],.018,.018,blue);}
 for(const x of[.5,5.0])for(const z of[-25.4,-22.6]){beam('13 · braced swing frame',[x,.04,z],[x,2.68,-24],.065,.065,blue);box('13 · braced swing frame',[x,.04,z],[.28,.08,.28],concrete);}
 beam('13 · braced swing frame',[.28,2.68,-24],[5.22,2.68,-24],.085,.085,blue);
 const swings=[];
 for(let i=0;i<2;i++){
  const g=new T.Group();g.position.set(1.5+i*2,2.64,-24);const cp=[];
  for(const x of[-.24,.24]){const rod=new T.CylinderGeometry(.009,.009,2.12,5);rod.translate(x,-1.06,0);cp.push(rod);for(let j=0;j<28;j++){const ring=new T.TorusGeometry(.018,.004,3,6);if(j%2)ring.rotateY(Math.PI/2);ring.translate(x,-.04-j*.075,0);cp.push(ring);}}
  g.add(new T.Mesh(merge(cp),zinc));const seat=new T.Mesh(new T.BoxGeometry(.59,.075,.30),rubber);seat.position.y=-2.13;g.add(seat);layer('14 · independent swing seats').add(g);swings.push(g);
 }
 for(const x of[7.1,10.5])for(const z of[-24.55,-23.45])beam('31 · playground safety surfacing and monkey bars',[x,.04,z],[x,2.1,z],.055,.055,blue);
 for(const z of[-24.55,-23.45])beam('31 · playground safety surfacing and monkey bars',[7.1,2.1,z],[10.5,2.1,z],.045,.045,blue);
 for(let x=7.1;x<10.6;x+=.34)beam('31 · playground safety surfacing and monkey bars',[x,2.1,-24.55],[x,2.1,-23.45],.024,.024,yellow);
 for(const x of[7.1,10.5])for(let y=.3;y<2;y+=.3)beam('31 · playground safety surfacing and monkey bars',[x,y,-24.55],[x,y,-23.45],.023,.023,yellow);

 // Masonry footing, capped posts and rails give the fence a coherent section.
 box('15 · framed metal perimeter fence',[0,.12,-17.5],[100,.24,.22],bricks[1]);box('15 · framed metal perimeter fence',[0,.255,-17.5],[100,.06,.28],sill);
 for(let x=-50;x<=50;x+=.24)beam('15 · framed metal perimeter fence',[x,.28,-17.5],[x,1.65,-17.5],.011,.011,steel,false);
 for(const y of[.43,1.38])beam('15 · framed metal perimeter fence',[-50,y,-17.5],[50,y,-17.5],.023,.023,steel,false);
 for(let x=-50;x<=50;x+=3){box('15 · framed metal perimeter fence',[x,.92,-17.5],[.075,1.5,.075],steel);sphere('15 · framed metal perimeter fence',[x,1.7,-17.5],[.055,.035,.055],zinc);}

 // Far pole and a much closer, independently placed foreground pole.
 const poleMat=material('#c8c8bb',.94,{map:stucco,bumpMap:stucco,bumpScale:.003});
 beam('22 · distant utility pole and fittings',[.35,0,-8.7],[.35,10,-8.7],.17,.1,poleMat);
 const utility='22 · distant utility pole and fittings',porcelain=material('#716d58',.36),label=material('#c4ba94');
 beam(utility,[.35,9.2,-8.4],[.35,9.2,-9.65],.045,.045,zinc);
 for(const side of[-1,1])beam(utility,[.35,8.85,-8.7],[.35,9.2,-8.7+side*.7],.018,.018,steel);
 for(let i=0;i<4;i++){const z=-8.7-i*.22;
  beam(utility,[.35,9.18,z],[.35,9.58,z],.013,.013,zinc);
  for(let j=0;j<4;j++)batch(utility,new T.CylinderGeometry(.068-j*.003,.078-j*.003,.036,9),porcelain,[.35,9.31+j*.062,z]);
 }
 for(const y of[7.25,8.2]){box(utility,[.35,y,-8.7],[.39,.075,.39],zinc);beam(utility,[.35,y,-8.7],[1.0,y,-8.7],.025,.025,steel);}
 batch(utility,new T.CylinderGeometry(.29,.27,.97,20),zinc,[.98,7.78,-8.65]);
 for(const y of[7.28,8.28])batch(utility,new T.CylinderGeometry(.32,.32,.055,20),zinc,[.98,y,-8.65]);
 for(const x of[.83,1.13]){for(let j=0;j<3;j++)batch(utility,new T.CylinderGeometry(.045,.055,.04,8),porcelain,[x,8.36+j*.056,-8.65]);curved(utility,[[x,8.53,-8.65],[x+.13,8.9,-8.70],[.35,9.55,x<1?-8.7:-8.92]],.013,rubber,16);}
 box(utility,[.98,7.81,-8.366],[.24,.20,.015],label);box(utility,[.35,6.75,-8.50],[.20,.34,.12],zinc);
 curved(utility,[[.35,.15,-8.51],[.35,6.5,-8.51],[.4,6.9,-8.51],[.8,7.2,-8.5]],.012,rubber,25);
 for(let j=0;j<6;j++)batch(utility,new T.TorusGeometry(.14,.013,4,12),rubber,[.35,6.3+j*.045,-8.53],[1,1,1],[Math.PI/2,0,0],false);
 const wireY=x=>9.55-.7*Math.abs(Math.sin((x-.35)/50*Math.PI)),wireMat=new T.MeshBasicMaterial({color:'#394542'});
 for(let i=0;i<4;i++)curved('23 · overhead cables',Array.from({length:51},(_,j)=>{const x=-50+j*2;return[x,wireY(x),-8.7-i*.22];}),.018,wireMat,80);
 const nearName='29 · foreground concrete pole';
 batch(nearName,new T.CylinderGeometry(.11,.18,12,16),poleMat,[-4.4,6,5.2]);beam(nearName,[-4.4,.02,5.2],[-4.4,1.7,5.2],.184,.174,material('#c5cbc0',.95));
 box(nearName,[-4.4,.018,5.2],[.46,.09,.46],concrete);
 // Graffiti is the same original tag used by the title, wrapped on the pole.
 if(maps.tag){const ink=new T.MeshBasicMaterial({color:'#304750',map:maps.tag,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,side:T.DoubleSide});
  for(const[y,angle]of[[1.15,0],[2.55,.18]])batch(nearName,new T.CylinderGeometry(.182-y*.005,.182-y*.005,.26,28,1,true,-.9+angle,1.8),ink,[-4.4,y,5.2],[1,1,1],[0,0,-.05],false);
 }
 // Proper planted beds open the pavement around the palms and tree roots.
 const soil=material('#655d45',.98),mulch=material('#807255',1);
 for(const[x,z,r]of[[-3.7,-8.1,.72],[2.5,-25,.65],[6.7,2,1.05],[-18,-25,.65],[-10,-29,.65],[-.8,-31,.65],[9,-27,.75]]){
  batch('35 · planted tree and palm beds',new T.CylinderGeometry(r,r,.12,28),soil,[x,.10,z],undefined,undefined,false);
  const rim=new T.RingGeometry(r,r+.09,32);batch('35 · planted tree and palm beds',rim,concrete,[x,.165,z],[1,1,1],[-Math.PI/2,0,0],false);
  for(let i=0;i<18;i++){const a=i*TAU/18,rr=r*(.45+.44*rand());sphere('35 · planted tree and palm beds',[x+Math.cos(a)*rr,.17,z+Math.sin(a)*rr],[.045,.018,.025],mulch);}
 }
 const connecting=[];for(let i=0;i<3;i++){const m=new T.Mesh(new T.BufferGeometry(),wireMat);layer('30 · perspective cable connections').add(m);connecting.push(m);}

 // Two supported wire baskets with rims, base plates and darker inner liners.
 const meshTex=canvasTexture(32,32,c=>{c.clearRect(0,0,32,32);c.strokeStyle='#aeb4a8';c.lineWidth=2;for(let i=-32;i<64;i+=8){c.beginPath();c.moveTo(i,0);c.lineTo(i+32,32);c.stroke();c.beginPath();c.moveTo(i,32);c.lineTo(i+32,0);c.stroke();}});meshTex.wrapS=meshTex.wrapT=T.RepeatWrapping;meshTex.repeat.set(2,3);
 const meshMat=material('#acb1a6',.78,{map:meshTex,alphaTest:.4,side:T.DoubleSide}),liner=material('#4e5a50');
 for(const x of[3.3,4.8]){beam('24 · supported litter baskets',[x,.12,-8.85],[x,1.24,-8.85],.027,.027,zinc);box('24 · supported litter baskets',[x,.125,-8.85],[.20,.025,.20],steel);for(const dx of[-.06,.06])sphere('24 · supported litter baskets',[x+dx,.145,-8.85],[.016,.008,.016],zinc);}
 beam('24 · supported litter baskets',[3.3,1.16,-8.85],[4.8,1.16,-8.85],.025,.025,zinc);
 for(const x of[3.7,4.4]){
  const y=.75,z=-8.85;box('24 · supported litter baskets',[x,.425,z],[.43,.025,.36],steel);
  for(const side of[-1,1]){batch('24 · supported litter baskets',new T.PlaneGeometry(.43,.62),meshMat,[x,y,z+side*.18],[0,side<0?Math.PI:0,0]);batch('24 · supported litter baskets',new T.PlaneGeometry(.36,.62),meshMat,[x+side*.215,y,z],[0,side*Math.PI/2,0]);for(const yy of[.44,1.07]){beam('24 · supported litter baskets',[x-.22,yy,z+side*.18],[x+.22,yy,z+side*.18],.014,.014,zinc);beam('24 · supported litter baskets',[x+side*.22,yy,z-.18],[x+side*.22,yy,z+.18],.014,.014,zinc);}}
  for(const dx of[-.215,.215])for(const dz of[-.18,.18])beam('24 · supported litter baskets',[x+dx,.44,z+dz],[x+dx,1.07,z+dz],.012,.012,zinc);
  for(const dz of[-.145,.145])box('24 · supported litter baskets',[x,.71,z+dz],[.35,.54,.012],liner);for(const dx of[-.175,.175])box('24 · supported litter baskets',[x+dx,.71,z],[.012,.54,.3],liner);
 }
 // Folded rims, drain holes, brackets and a bolted concrete mounting pad.
 for(const x of[3.7,4.4]){
  for(const side of[-1,1]){box('24 · supported litter baskets',[x,1.07,-8.85+side*.19],[.49,.045,.03],zinc);box('24 · supported litter baskets',[x+side*.23,1.07,-8.85],[.03,.045,.38],zinc);}
  box('24 · supported litter baskets',[x,.46,-8.85],[.38,.009,.30],liner);
  for(const side of[-1,1]){box('24 · supported litter baskets',[x+side*.20,.92,-8.66],[.04,.26,.05],steel);sphere('24 · supported litter baskets',[x+side*.20,1.01,-8.62],[.012,.012,.008],zinc);}
 }
 box('24 · supported litter baskets',[4.05,.115,-8.85],[1.84,.035,.69],concrete);
 let lastPortrait=null;
 return{swings,wireY,resize(portrait){
  if(lastPortrait===portrait)return false;lastPortrait=portrait;
  const shift=portrait?5.6:0;layer(nearName).position.x=shift;layer('25 · curved exit path').position.x=shift;
  connecting.forEach((m,i)=>{m.geometry.dispose();const curve=new T.CatmullRomCurve3([new T.Vector3(-4.4+shift,11.5+i*.18,5.2),new T.Vector3(-2.2+shift*.5,10.3+i*.21,-1.8),new T.Vector3(.35,9.55,-8.7-i*.22)]);m.geometry=new T.TubeGeometry(curve,60,.014,5,false);});return true;
 }};
}
