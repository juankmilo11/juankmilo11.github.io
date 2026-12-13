// Small cached pixel vehicles and a scenic railway beyond the walkable north edge.
export const RIDE_SPECS={
 bicycle:{name:'Bicicleta',manual:156,automatic:174},
 scooter:{name:'Monopatín',manual:143,automatic:158},
 skateboard:{name:'Skateboard',manual:134,automatic:150}
};
export function rideSpeed(kind,automatic=false,running=false){return kind?RIDE_SPECS[kind][automatic?'automatic':'manual']:(automatic?126:running?145:100);}
const sprites=new Map();
// Mounted decks have a rear and front pass: a north-facing handlebar must stay
// behind the rider, whereas the south-facing stem is in front of their hands.
export function drawBoardRide(ctx,ride,time=0,direction='right',mounted=false,layer='all'){
 const vertical=direction==='up'||direction==='down',key=[ride.kind,direction,mounted,layer].join('-');let c=sprites.get(key);
 if(!c){c=document.createElement('canvas');c.width=64;c.height=64;const g=c.getContext('2d'),r=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};g.translate(32,46);if(direction==='left')g.scale(-1,1);
 const back=layer!=='front',front=layer!=='back',scooter=ride.kind==='scooter',deck=scooter?'#91aaa1':'#b8946a';
 if(back){r('#153c3538',vertical?-7:-20,vertical?-14:1,vertical?15:40,vertical?33:5);}
 if(vertical){
  if(back){r('#263d3b',-5,-15,10,30);r(deck,-4,-14,8,28);r('#eadab0',-3,-12,2,22);r(scooter?'#5f8b86':'#648884',0,-9,3,18);r('#223b3b',-6,-11,2,5);r('#223b3b',4,-11,2,5);}
  if(front){r('#263d3b',-4,10,8,5);r(deck,-3,10,6,3);r('#223b3b',-5,10,2,5);r('#223b3b',3,10,2,5);r('#abbcac',-4,11,1,2);r('#abbcac',3,11,1,2);}
  if(scooter&&((direction==='up'&&back)||(direction==='down'&&front))){const axle=direction==='up'?-14:13,bar=direction==='up'?-29:-12;r('#587c76',-1,bar,3,axle-bar+1);r('#c3d1ba',-1,bar,1,axle-bar);r('#2f5351',-9,bar-1,18,3);r('#b9ccbb',-6,bar-1,12,1);r('#304c4b',-10,bar-1,3,3);r('#304c4b',7,bar-1,3,3);r('#d4d8b1',0,axle-2,2,3);}
 }else if(front){r('#243c3a',-18,-2,35,5);r(deck,-17,-4,33,4);r('#e0d5ac',-15,-4,28,1);for(const x of[-14,9]){r('#293f40',x,1,6,5);r('#abbcac',x+1,2,3,2);}if(scooter){r('#b9c8b5',12,-25,2,22);r('#577b76',6,-27,15,3);r('#e2dbb5',12,-24,1,19);r('#304c4b',5,-27,3,3);r('#304c4b',19,-27,3,3);}else{r('#5e817e',-7,-3,10,2);r('#c8ba8a',-17,-6,4,2);r('#c8ba8a',12,-6,4,2);}}
 sprites.set(key,c);}
 ctx.drawImage(c,Math.round(ride.x)-32,Math.round(ride.y)-46);
 if(mounted&&layer!=='back'&&ride.kind==='skateboard'){ctx.fillStyle='#d9d5ad40';const phase=Math.floor(time*7)%3;if(vertical)ctx.fillRect(ride.x-1,ride.y+(direction==='up'?19+phase*3:-21-phase*3),2,3);else ctx.fillRect(ride.x+(direction==='left'?22+phase*3:-22-phase*3),ride.y+3,3,1);}
}
let rail=null,train=null;
function prepare(){if(rail)return;rail=document.createElement('canvas');rail.width=1440;rail.height=38;const r=rail.getContext('2d');r.fillStyle='#69745a';r.fillRect(0,0,1440,38);r.fillStyle='#81906c';r.fillRect(0,0,1440,3);for(let x=0;x<1440;x+=14){r.fillStyle='#6b5b44';r.fillRect(x,10,6,19);r.fillStyle='#9b8e66';r.fillRect(x,10,6,2);}for(const y of[13,25]){r.fillStyle='#334b49';r.fillRect(0,y,1440,3);r.fillStyle='#b0b59a';r.fillRect(0,y,1440,1);}r.fillStyle='#274c3b33';r.fillRect(0,34,1440,4);
 train=document.createElement('canvas');train.width=224;train.height=44;const g=train.getContext('2d'),rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};for(let car=0;car<3;car++){const x=car*69;rect('#1a373955',x+4,33,66,6);rect('#263d3c',x+3,29,64,7);rect('#5f766b',x,8,68,23);rect('#b0b99a',x+2,8,64,3);rect(car===2?'#648c80':'#78988d',x+2,12,64,16);rect('#d6c294',x+2,25,64,3);for(let j=0;j<4;j++){rect('#294e54',x+7+j*14,13,10,9);rect('#8eb6af',x+8+j*14,14,7,3);}for(const xx of[x+12,x+48]){rect('#223c3d',xx,32,10,7);rect('#a7b49c',xx+2,33,6,2);}rect('#35554e',x+65,28,7,2);}rect('#3f6a60',202,4,12,27);rect('#d2d0a2',203,4,11,3);rect('#a5c2ae',205,9,7,10);rect('#e8d49a',211,24,6,5);rect('#34574c',214,22,5,12);}
export function trainState(time){const phase=time%90;return {visible:phase<27,x:-230+phase*65,y:78};}
export function drawRailway(ctx,time,reduced=false){prepare();ctx.drawImage(rail,0,89);const s=trainState(time);if(!reduced&&s.visible)ctx.drawImage(train,Math.round(s.x),s.y);}
