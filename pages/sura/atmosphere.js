// Bounded, cached canvas layers; no extra WebGL context, large textures or blur pass.
export function drawWorldWind(g,t){g.save();for(let i=0;i<3;i++){const phase=(t+i*11)%37;if(phase>7)continue;const x=290+i*350+phase*20,y=360+i*227;g.strokeStyle='#dce8c234';g.lineWidth=1;g.beginPath();for(let j=0;j<35;j++){const a=j*.24,rr=j*.48,xx=x+Math.cos(a+phase)*rr,yy=y+Math.sin(a+phase)*rr*.45;j?g.lineTo(xx,yy):g.moveTo(xx,yy);}g.stroke();g.fillStyle='#c7d79c88';for(let k=0;k<3;k++){const a=phase*2+k*2;g.fillRect(x+Math.cos(a)*12,y+Math.sin(a)*6,3,1);}}g.restore();}
const hash=n=>{let v=Math.imul(n^0x45d9f3b,0x45d9f3b);v=Math.imul(v^(v>>>16),0x45d9f3b);return ((v^(v>>>16))>>>0)/4294967296;};
// Sequence-seeded routes vary on each crossing without changing between frames.
export function skyTraffic(t,w,h){const flights=[];
 for(let lane=0;lane<3;lane++){
  const period=[47,67,89][lane],duration=[18,22,26][lane],shift=[0,21,45][lane],clock=Math.max(0,t+shift),sequence=Math.floor(clock/period),phase=clock%period;if(phase>duration)continue;
  const seed=sequence*31+lane*83+7,direction=Math.floor(hash(seed)*8),angle=direction*Math.PI/4,dx=Math.cos(angle),dy=Math.sin(angle),u=phase/duration,spread=(hash(seed+9)-.5)*.46;
  const cx=w*(.5+(Math.abs(dy)>.1?spread:0)),cy=h*(.5+(Math.abs(dx)>.1?spread:0));
  const horizontal=Math.abs(dx)<.01?[Infinity,Infinity]:dx>0?[(cx+80)/dx,(w+80-cx)/dx]:[(w+80-cx)/-dx,(cx+80)/-dx];
  const vertical=Math.abs(dy)<.01?[Infinity,Infinity]:dy>0?[(cy+80)/dy,(h+80-cy)/dy]:[(h+80-cy)/-dy,(cy+80)/-dy];
  const from=Math.min(horizontal[0],vertical[0]),to=Math.min(horizontal[1],vertical[1]),distance=-from+(from+to)*u;
  flights.push({id:lane+'-'+sequence,kind:lane===2?'helicopter':lane===1?'propeller':'airliner',x:cx+distance*dx,y:cy+distance*dy,direction,scale:lane===1?.75:lane===2?1.15:.85,sequence});
 }return flights;}
const skySprites=new Map();
function aircraft(kind,direction,frame){const key=kind+'-'+direction+'-'+(kind==='airliner'?0:frame);let c=skySprites.get(key);if(c)return c;const base=document.createElement('canvas');base.width=72;base.height=72;const g=base.getContext('2d'),r=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};g.translate(36,36);g.rotate(direction*Math.PI/4);
 if(kind==='helicopter'){r('#344c4c',-15,-4,28,9);r('#91ada0',-12,-5,23,9);r('#c1cdb3',-7,-5,13,2);r('#3e6c76',4,-3,9,5);r('#d6dfbe',8,-2,3,1);r('#638c78',-25,-2,15,3);r('#345b4e',-27,-5,4,9);r('#afc1a4',-25,-4,1,7);r('#d2bd82',-1,-8,2,15);if(frame%2){r('#e1dfbcaa',-20,-19,3,38);r('#e1dfbcaa',-20,-2,41,3);}else{r('#d7ddbfbb',-24,-2,49,2);r('#d7ddbfbb',-1,-22,2,44);}r('#537869',-6,-4,9,7);r('#d2d4ab',-3,-3,3,2);r('#284d4d',-9,8,20,2);r('#63877a',-6,5,2,4);r('#63877a',7,5,2,4);}
 else{r('#536b6b',-21,-2,43,5);r('#b8ccc3',-20,-3,42,5);r('#e5e9d2',-15,-3,30,1);r('#d7d9bb',20,-1,4,2);r('#5c8590',12,-3,7,2);r('#567c73',-16,-9,4,17);r('#b7c9ad',-15,-8,3,15);for(let i=0;i<4;i++)r('#4c7782',-8+i*4,-3,2,1);if(kind==='airliner'){for(let y=3;y<=18;y+=3){const x=5-Math.floor(y*.6);r('#a2bbaf',x,-y,5,3);r('#a2bbaf',x,y-1,5,3);}r('#487378',2,-12,7,3);r('#487378',2,9,7,3);}else{r('#a1b69e',-2,-17,6,34);r('#e0d3a5',-1,-17,4,2);r('#e0d3a5',-1,15,4,2);r('#546f65',22,-(frame%2?7:3),2,frame%2?15:7);r('#c9c9ac',23,-(frame%2?6:2),1,frame%2?13:5);}r('#d5a36f',-15,-4,2,2);}
 c=base;skySprites.set(key,c);return c;}
let cloud=null;
function cloudSprite(){if(cloud)return cloud;cloud=document.createElement('canvas');cloud.width=112;cloud.height=44;const g=cloud.getContext('2d');g.fillStyle='#dce6d7';for(const[x,y,w,h]of[[4,20,103,14],[16,12,80,24],[29,5,35,30],[58,10,32,24],[7,26,99,12]])g.fillRect(x,y,w,h);g.fillStyle='#afc7c3';g.fillRect(12,34,89,5);g.fillRect(85,27,19,7);g.fillStyle='#f0edda';g.fillRect(33,6,25,3);g.fillRect(19,14,12,2);return cloud;}
export function createSkyCollisions(){
 const removed=new Set(),previous=new Map();let bursts=[],lastTime=null,impacts=0;
 return {update(flights,time){bursts=bursts.filter(b=>time-b.time<.65);const alive=new Set(flights.map(f=>f.id));for(const id of removed)if(!alive.has(id))removed.delete(id);for(const id of previous.keys())if(!alive.has(id))previous.delete(id);const dt=lastTime===null?0:time-lastTime;
  for(let i=0;i<flights.length;i++)for(let j=i+1;j<flights.length;j++){const a=flights[i],b=flights[j];if(a.kind==='helicopter'||b.kind==='helicopter'||removed.has(a.id)||removed.has(b.id))continue;let distance=Math.hypot(a.x-b.x,a.y-b.y);const pa=previous.get(a.id),pb=previous.get(b.id);if(pa&&pb&&dt>0&&dt<.25){const x=pa.x-pb.x,y=pa.y-pb.y,dx=a.x-b.x-x,dy=a.y-b.y-y,u=Math.max(0,Math.min(1,-(x*dx+y*dy)/(dx*dx+dy*dy||1)));distance=Math.min(distance,Math.hypot(x+dx*u,y+dy*u));}
   if(distance<11*(a.scale+b.scale)){removed.add(a.id);removed.add(b.id);bursts.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,time});bursts=bursts.slice(-2);impacts++;}
  }
  flights.forEach(f=>previous.set(f.id,{x:f.x,y:f.y}));lastTime=time;return {flights:flights.filter(f=>!removed.has(f.id)),bursts:bursts.map(b=>({...b,age:Math.max(0,time-b.time)}))};},snapshot:()=>({impacts,activeBursts:bursts.length,tracked:previous.size,removed:removed.size})};
}
const defaultSkyCollisions=createSkyCollisions();
function drawPixelBurst(g,burst,camera){const x=Math.round(burst.x-camera.x*.015),y=Math.round(burst.y-camera.y*.009),phase=Math.min(5,Math.floor(burst.age/.11)),size=2;g.save();g.globalAlpha=1-burst.age/.7;for(let row=-5;row<=5;row++)for(let col=-5;col<=5;col++){const d=Math.abs(row)+Math.abs(col),ring=phase+1;if(d>ring+2||d<Math.max(0,ring-2)||Math.abs(row*col)%3===1)continue;g.fillStyle=d<2?'#fff5c1':(row+col+phase)%3?'#f0b55d':'#d66a50';g.fillRect(x+col*size,y+row*size,size,size);}g.restore();}
export function drawCameraAtmosphere(g,t,w,h,camera,night=0,collisions=defaultSkyCollisions){g.save();
 // Cloud parallax stays distant. Modest opacity leaves paths and the HUD readable.
 const c=cloudSprite();g.globalAlpha=.13-night*.035;for(let i=0;i<4;i++){const phase=(t*(.003+i*.0004)+i*.29)%1,scale=.7+i*.19,x=(phase*1.5-.25)*w-camera.x*(.014+i*.003),y=h*(.12+i*.225)-camera.y*.009;g.drawImage(c,Math.round(x),Math.round(y),Math.round(112*scale),Math.round(44*scale));}g.globalAlpha=1;
 const sky=collisions.update(skyTraffic(t,w,h),t);
 for(const flight of sky.flights){const x=flight.x-camera.x*.015,y=flight.y-camera.y*.009;if(x<-65||x>w+65||y<-65||y>h+65)continue;const sprite=aircraft(flight.kind,flight.direction,Math.floor(t*16)%2),size=72*flight.scale;g.globalAlpha=.72-night*.2;g.drawImage(sprite,Math.round(x-size/2),Math.round(y-size/2),Math.round(size),Math.round(size));if(night>.15){g.globalAlpha=night*.85;g.fillStyle=Math.floor(t*2)%2?'#f2d58f':'#d78179';g.fillRect(Math.round(x),Math.round(y),2,2);}}g.globalAlpha=1;
 for(const burst of sky.bursts)drawPixelBurst(g,burst,camera);
 for(let layer=0;layer<2;layer++){const phase=(t+layer*13)%31;if(phase>9)continue;const x=(-.18+phase/9*1.36)*w,y=h*(layer?.64:.32)+Math.sin(phase*.4)*h*.07,wing=Math.sin(t*7+layer)*5,scale=layer?1.6:.65;g.strokeStyle=layer?'#e6ead5b0':'#d1dfc76b';g.lineWidth=layer?2:1;g.beginPath();g.moveTo(x-7*scale,y-wing*scale);g.lineTo(x,y+2);g.lineTo(x+7*scale,y-wing*scale);g.stroke();}
 for(let i=0;i<3;i++){const phase=(t*.11+i*.31)%1;if(phase>.23)continue;const x=(phase/.23*1.4-.2)*w,y=h*(.25+i*.26);g.strokeStyle='#e7eac82a';g.lineWidth=i===1?1.5:.7;g.beginPath();g.moveTo(x-30,y);g.quadraticCurveTo(x,y-9,x+36,y-2);g.stroke();}g.restore();}
