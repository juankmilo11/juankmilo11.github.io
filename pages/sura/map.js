import {RIDE_SPECS,rideSpeed,drawBoardRide,drawRailway,trainState} from './world-transit.js';
import {COINS,COMPANIONS,emptyProgress,normalizeProgress,drawCoin} from './quests.js';
import {HOME_OBJECTS,drawHomeLife} from './home-room.js';
import {drawWorldWind,drawCameraAtmosphere} from './atmosphere.js';
import {libraryBooks,drawLibraryBooks,BOOK_TOUCH_PADDING} from './library-layout.js';
import {buildings} from './data.js';
import {WORLD,SPAWN,riverX,blocked,doorOf,findPath,approachPath,clearSegment} from './navigation.js';
import {drawOverworld,drawBuildingLight} from './world-art.js';
import {drawCharacter,drawCharacterLight,hosts,avatarLooks} from './characters.js';
import {buildingSign} from './building-art.js';
import {createResidents} from './dialogues.js';
import {streetFurniture,BICYCLE_START,SCOOTER_START,SKATEBOARD_START,movementSpeed} from './city-layout.js';
import {createWildlife,updateWildlife,drawAnimal,drawFixture,drawBicycle,drawFlyingBirds} from './world-life.js';
import {ROOM,roomBlocked,drawRoom,drawRoomCounter,drawRoomAtmosphere} from './rooms.js';

export function createCity(canvas,onEnter,onNear,onResident=()=>{}){
 const ctx=canvas.getContext('2d',{alpha:false}),base=drawOverworld(),keys=new Set();
 const player={...SPAWN,palette:0,look:avatarLooks.male,alias:'Tú'},roomPlayer={...ROOM.spawn};
 const camera={x:0,y:0,w:600,h:400},reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const animals=createWildlife(blocked),bicycle={kind:'bicycle',...BICYCLE_START,riding:false},scooter={kind:'scooter',...SCOOTER_START,riding:false},skateboard={kind:'skateboard',...SKATEBOARD_START,riding:false};
 const rides=[bicycle,scooter,skateboard],rideStarts={bicycle:BICYCLE_START,scooter:SCOOTER_START,skateboard:SKATEBOARD_START},rideNow=()=>rides.find(v=>v.riding);
 function resetRides(){for(const ride of rides)Object.assign(ride,rideStarts[ride.kind],{riding:false});}
 let game=emptyProgress(),following=false,escortPath=[],escortTimer=0,cycledDistance=0;const petDog=animals.find(a=>a.id==='animal-10'),petCat=animals.find(a=>a.id==='animal-13');Object.assign(petDog,COMPANIONS.dog,{alias:'Miel',quest:true});Object.assign(petCat,COMPANIONS.cat,{alias:'Luna',quest:true});
 const residents=createResidents(),lights=new Map(buildings.map(b=>[b.id,0])),npcLights=new Map();
 let leoAvailable=true;let zoom=1,displayZoom=1,missionTargets=new Set(buildings.map(b=>b.id));
 displayZoom=zoom;let worldZoom=zoom,screenWidth=0,screenHeight=0;
 const signs=document.createElement('div');signs.className='map-signs';signs.setAttribute('aria-hidden','true');canvas.parentElement.append(signs);const signElements=buildings.map(b=>{const el=document.createElement('span');el.textContent=buildingSign(b).text;signs.append(el);return {b,el,sign:buildingSign(b)};});
 let room=null,roomArt=null,roomFront=null,players=[],remote=new Map(),near=null,hover=null,direction='down',active=true,frame=0,previous=0,lastDraw=0,fade=0,analog={x:0,y:0};
 let pointer=null,touchUntil=0,pinch=null,zoomSave,route=null,focusKey=null,touchStart=null,suppressTouch=0;const fingers=new Map();
 const actor=()=>room?roomPlayer:player,scene=()=>room?ROOM:WORLD;
 const paused=()=>document.querySelector('dialog[open]')||!document.querySelector('#intro').hidden;
 const dispatch=(type,detail)=>canvas.dispatchEvent(new CustomEvent(type,{bubbles:true,detail}));
 const collision=(x,y)=>room?roomBlocked(x,y,room.id):blocked(x,y);
 function updateCamera(){const p=actor(),s=scene();camera.w=canvas.width/displayZoom;camera.h=canvas.height/displayZoom;camera.x=s.width>camera.w?Math.max(0,Math.min(s.width-camera.w,p.x-camera.w/2)):(s.width-camera.w)/2;camera.y=s.height>camera.h?Math.max(0,Math.min(s.height-camera.h,p.y-camera.h/2)):(s.height-camera.h)/2;}
 function resize(){const r=canvas.getBoundingClientRect();screenWidth=r.width;screenHeight=r.height;const scale=r.width<700?.95:1.6,w=Math.min(1600,Math.max(180,Math.floor(r.width/scale))),h=Math.min(1200,Math.max(160,Math.floor(r.height/scale)));if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;ctx.imageSmoothingEnabled=false;updateCamera();}
 function setZoom(value){if(!Number.isFinite(value))return;zoom=Math.round(Math.max(.6,Math.min(1.65,value))*100)/100;if(!room)worldZoom=zoom;dispatch('city:zoom',{zoom});}

 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
 function setNear(candidate){if(candidate?.key===near?.key)return;near=candidate;onNear(candidate);}
 function changeScene(b){if(b?.id==='park'){changeScene(null);const npc=residents.find(n=>n.place==='park');player.x=npc.x;player.y=npc.y+32;updateCamera();return;}
  if(b||room){const ride=rideNow();if(ride)toggleRide(ride.kind,false);resetRides();}
  if(b){if(!room)worldZoom=zoom;zoom=screenHeight<540?.65:screenWidth<700?.85:1;}else if(room)zoom=worldZoom;dispatch('city:zoom',{zoom});
  keys.clear();analog={x:0,y:0};route=null;pointer=null;hover=null;setNear(null);fade=reduced?0:1;room=b||null;roomArt=b?drawRoom(b):null;roomFront=b?drawRoomCounter(b):null;Object.assign(roomPlayer,ROOM.spawn);direction='up';updateCamera();
  dispatch('city:scene',{id:b?.id||'world',name:b?.name||'Vacatá',host:b&&b.id!=='home'?hosts[b.id]:null});if(b)dispatch('city:visited',{id:b.id});
 }
 function closest(){const p=actor();if(room){if(room.id==='library'){const book=libraryBooks.filter(b=>Math.hypot(p.x-b.approach.x,p.y-b.approach.y)<23).sort((a,b)=>Math.hypot(p.x-a.approach.x,p.y-a.approach.y)-Math.hypot(p.x-b.approach.x,p.y-b.approach.y))[0];if(book)return {key:'book-'+book.id,name:book.name,action:'Leer',type:'book',book};}if(room.id==='home'){const object=HOME_OBJECTS.find(o=>Math.hypot(p.x-o.approach.x,p.y-o.approach.y)<26);if(object)return {key:'home-'+object.id,name:object.name,action:'Observar',type:'home-object',object};}if(room.id!=='home'&&Math.hypot(p.x-ROOM.npc.x,p.y-ROOM.npc.y)<=48)return {...room,key:'host-'+room.id,name:hosts[room.id].name,action:'Hablar',type:'host'};if(p.y>382&&Math.abs(p.x-320)<45)return {key:'exit',name:'',action:'Salir',type:'exit'};return null;}
  const mounted=rideNow();if(mounted)return {key:mounted.kind==='bicycle'?'bike-riding':'ride-'+mounted.kind,name:RIDE_SPECS[mounted.kind].name,action:'Bajar',type:'bike',ride:mounted};
  const pet=[petDog,petCat].find(a=>Math.hypot(p.x-a.x,p.y-a.y)<32);if(pet)return {key:pet.id,name:pet.alias,action:pet===petDog?(game.companions?'Saludar':following?'Esperar aquí':'Acompañar'):'Saludar',type:'pet',pet};
    const npc=residents.find(n=>Math.hypot(n.x-p.x,n.y-p.y)<=36);if(npc)return {key:npc.id,name:npc.alias,action:'Hablar',type:'resident',npc};
  const b=buildings.find(b=>b.id!=='park'&&Math.hypot(p.x-doorOf(b).x,p.y-doorOf(b).y)<32);if(b)return {...b,key:b.id,action:'Entrar',type:'door'};const ride=rides.find(v=>Math.hypot(p.x-v.x,p.y-v.y)<30);if(ride)return {key:ride.kind==='bicycle'?'bike':'ride-'+ride.kind,name:RIDE_SPECS[ride.kind].name,action:'Subir',type:'bike',ride};return null;
 }
 function canTalk(id){const n=closest();return (n?.type==='host'&&room?.id===id)||(n?.type==='resident'&&n.npc.place===id);}
 function toggleRide(kind,mount){const ride=rides.find(v=>v.kind===kind);if(!ride||room)return;mount??=!ride.riding;if(mount&&Math.hypot(player.x-ride.x,player.y-ride.y)>32)return;for(const v of rides)if(v.riding){v.x=player.x;v.y=player.y;v.riding=false;}ride.riding=mount;ride.x=player.x;ride.y=player.y;setNear(null);dispatch('city:ride',{riding:mount,kind,name:RIDE_SPECS[kind].name});}
 function interact(){if(paused())return;const n=closest();if(!n)return;if(n.type==='home-object'){dispatch('city:home',n.object);return;}if(n.type==='pet'){if(n.pet===petDog&&!game.companions){if(!game.accepted.includes('companions')){dispatch('city:notice',{text:'Alma tiene una misión para acompañar a Miel. Habla con ella en la Alcaldía.'});return;}following=!following;escortPath=[];dispatch('city:notice',{text:following?'Miel te sigue. Busca a Luna junto a la Biblioteca.':'Miel esperará aquí.'});}else dispatch('city:notice',{text:game.companions?'Miel y Luna ya disfrutan de su paseo juntos.':'Luna espera a su amigo Miel, cerca de la plaza.'});return;}if(n.type==='book'){dispatch('city:book',{id:n.book.id});return;}if(n.type==='bike'){toggleRide(n.ride.kind);return;}if(n.type==='exit'){changeScene(null);return;}if(n.type==='host')onEnter(room);else if(n.type==='resident'){if(n.npc.place){dispatch('city:visited',{id:n.npc.place});onEnter(buildings.find(b=>b.id===n.npc.place));}else onResident(n.npc);}else changeScene(buildings.find(b=>b.id===n.id));}
 function hitTest(p){
  if(room?.id==='library'){const book=libraryBooks.find(b=>p.x>b.x-BOOK_TOUCH_PADDING&&p.x<b.x+b.w+BOOK_TOUCH_PADDING&&p.y>b.y-BOOK_TOUCH_PADDING&&p.y<b.y+b.h+BOOK_TOUCH_PADDING);if(book)return {kind:'book',id:book.id,name:book.name,book,npc:book.approach};}
  if(room?.id==='home'){const object=HOME_OBJECTS.find(o=>Math.abs(p.x-o.x)<50&&Math.abs(p.y-o.y)<30);return object?{kind:'home-object',id:object.id,name:object.name,object,npc:object.approach}:null;}
  if(room)return p.x>ROOM.npc.x-20&&p.x<ROOM.npc.x+20&&p.y>148&&p.y<208?{kind:'host',id:room.id,name:hosts[room.id].name,npc:{...ROOM.npc,y:192,look:hosts[room.id].look,palette:hosts[room.id].palette}}:null;
  const ride=rides.find(v=>!v.riding&&Math.abs(p.x-v.x)<25&&p.y>v.y-28&&p.y<v.y+12);if(ride)return {kind:'bike',id:ride.kind,name:RIDE_SPECS[ride.kind].name,npc:ride};
  const pet=[petDog,petCat].find(a=>Math.abs(p.x-a.x)<20&&p.y>a.y-24&&p.y<a.y+10);if(pet)return {kind:'pet',id:pet.id,name:pet.alias,npc:pet};const coin=COINS.find(c=>game.accepted.includes('coins')&&!game.coins.includes(c.id)&&Math.hypot(p.x-c.x,p.y-c.y)<15);if(coin)return {kind:'coin',id:coin.id,name:'Moneda dorada',npc:coin};
  const n=residents.find(n=>Math.abs(n.x-p.x)<17&&p.y>n.y-38&&p.y<n.y+9);if(n)return {kind:'resident',id:n.id,name:n.alias,npc:n};
  const b=buildings.find(b=>p.x>b.x-8&&p.x<b.x+b.w+9&&p.y>b.y-12&&p.y<b.y+b.h+12);return b?{kind:'building',id:b.id,name:b.name,building:b}:null;
 }
 function focusTarget(target){const key=target?.kind+'-'+target?.id;if(key===focusKey)return;focusKey=key;dispatch('city:focus',{name:target?.name||'',id:target?.id||null,type:target?.kind||null});}
 function plan(target,replans=0){const from=actor();let path;
  if(['coin','home-object','quest-point'].includes(target.kind))path=findPath(from,target.object?.approach||target.npc,collision,scene());
  else if(target.kind==='book')path=findPath(from,target.book.approach,collision,scene());
  else if(target.kind==='building'&&target.id!=='park')path=findPath(from,doorOf(target.building),collision,scene());
  else{const npc=target.kind==='host'?ROOM.npc:target.kind==='building'?residents.find(n=>n.place===target.id):target.npc;path=approachPath(from,npc,target.kind==='host'?48:target.kind==='pet'?26:target.kind==='bike'?30:36,collision,scene());}
  if(!path.length){route=null;dispatch('city:notice',{text:'No encuentro un camino libre hasta allí.'});return;}
  route={target,path,index:0,stalled:0,replans,scene:room?.id||'world'};
 }
 function arrive(target){route=null;if(target.kind==='coin'||target.kind==='quest-point')return;if(target.kind==='home-object'){dispatch('city:home',target.object);return;}if(target.kind==='pet'){interact();return;}if(target.kind==='book'){if(room?.id==='library'&&Math.hypot(actor().x-target.book.approach.x,actor().y-target.book.approach.y)<10)dispatch('city:book',{id:target.id});return;}if(target.kind==='bike'){toggleRide(target.id,true);return;}if(target.kind==='building'&&target.id!=='park'){changeScene(target.building);return;}
  const mounted=rideNow();if(mounted)toggleRide(mounted.kind,false);const next=closest();if(target.kind==='building'&&target.id==='park'){if(next?.npc?.place==='park')interact();}
  else if(target.kind==='host'&&next?.type==='host')interact();else if(target.kind==='resident'&&next?.npc?.id===target.id)interact();
 }
 function followRoute(dt){if(!route)return {dx:0,dy:0,moving:false};const p=actor();let budget=rideSpeed(rideNow()?.kind,true)*dt,dx=0,dy=0,moved=0;
  while(route&&budget>0){const goal=route.path[route.index];if(!goal){const target=route.target;arrive(target);break;}const distance=Math.hypot(goal.x-p.x,goal.y-p.y);if(distance<.05){route.index++;continue;}
   const step=Math.min(distance,budget),nx=p.x+(goal.x-p.x)/distance*step,ny=p.y+(goal.y-p.y)/distance*step;
   if(!clearSegment(p,{x:nx,y:ny},collision))break;dx=nx-p.x;dy=ny-p.y;p.x=nx;p.y=ny;budget-=step;moved+=step;if(step===distance)route.index++;
  }
  if(route){route.stalled=moved<.05?route.stalled+dt:0;if(route.stalled>.3){const {target,replans}=route;if(replans<2)plan(target,replans+1);else{route=null;dispatch('city:notice',{text:'El camino está bloqueado. Prueba desde otro lado.'});}}}
  return {dx,dy,moving:moved>0};
 }
 const worldPoint=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*camera.w/r.width+camera.x,y:(e.clientY-r.top)*camera.h/r.height+camera.y};};
 function pixelEffects(t){ctx.fillStyle='#b8dfac';for(let i=0;i<22;i++){const x=(i*83+t*8)%WORLD.width,y=150+i*39+Math.sin(t+i)*5;if(x>camera.x-5&&x<camera.x+camera.w+5)ctx.fillRect(x,y,1,1);}ctx.fillStyle='#a3d3c5';for(let i=0;i<20;i++){const y=(t*7+i*31)%(WORLD.height-150)+100;if([417,571.5,990].some(c=>Math.abs(y-c)<32))continue;ctx.fillRect(riverX(y)+45,y,9,1);}}

 function changedGame(message){dispatch('city:progress',{...game,coins:[...game.coins]});if(message)dispatch('city:notice',{text:message});}
 function updateQuests(dt,moving){
  for(const c of COINS)if(game.accepted.includes('coins')&&!game.coins.includes(c.id)&&Math.hypot(player.x-c.x,player.y-c.y)<19){game.coins.push(c.id);changedGame(game.coins.length===5?'¡Encontraste las cinco monedas! Misión cumplida.':`Moneda encontrada · ${game.coins.length}/5`);}
  if(game.accepted.includes('cycled')&&bicycle.riding&&moving&&!game.cycled){cycledDistance+=movementSpeed(true)*dt;if(cycledDistance>65){game.cycled=true;changedGame('¡Tu primer paseo en bicicleta! Misión cumplida.');}}
  petDog.moving=false;if(!following||game.companions)return;escortTimer-=dt;
  if(Math.hypot(petDog.x-petCat.x,petDog.y-petCat.y)<43){following=false;game.companions=true;petDog.homeX=petDog.x;petDog.homeY=petDog.y;changedGame('¡Miel encontró a Luna! Ya pueden jugar juntos.');return;}
  if(Math.hypot(petDog.x-player.x,petDog.y-player.y)<26){escortPath=[];return;}
  if(escortTimer<=0){escortPath=findPath(petDog,player,blocked,WORLD);escortTimer=.7;}
  let budget=120*dt;while(escortPath.length&&budget>0){const goal=escortPath[0],distance=Math.hypot(goal.x-petDog.x,goal.y-petDog.y);if(distance<.1){escortPath.shift();continue;}const step=Math.min(distance,budget),next={x:petDog.x+(goal.x-petDog.x)/distance*step,y:petDog.y+(goal.y-petDog.y)/distance*step};if(!clearSegment(petDog,next,blocked)){escortPath=[];break;}petDog.direction=next.x<petDog.x?-1:1;Object.assign(petDog,next);petDog.moving=true;budget-=step;}
 }
 function setGameProgress(value){game=normalizeProgress(value);following=false;escortPath=[];cycledDistance=0;Object.assign(petDog,game.companions?{x:petCat.x+30,y:petCat.y}:COMPANIONS.dog);}
 function seekMission(id){if(room)changeScene(null);if(id==='coins'){const c=COINS.find(c=>!game.coins.includes(c.id));if(c)plan({kind:'coin',id:c.id,name:'Moneda dorada',npc:c});}if(id==='companions')plan(following?{kind:'quest-point',id:'luna',name:'Luna',npc:petCat}:{kind:'pet',id:petDog.id,name:'Miel',npc:petDog});if(id==='cycled')plan({kind:'bike',id:'bicycle',name:'Bicicleta',npc:bicycle});if(id==='explore')plan({kind:'building',id:'town',name:'Alcaldía',building:buildings.find(b=>b.id==='town')});}
 function drawReviewBadge(x,y,t){ctx.save();ctx.translate(Math.round(x),Math.round(y+(reduced?0:Math.sin(t*3)*2)));ctx.fillStyle='#183b39';ctx.fillRect(-7,-8,14,15);ctx.strokeStyle='#f3d581';ctx.lineWidth=1;ctx.strokeRect(-7,-8,14,15);ctx.fillStyle='#fff1b0';ctx.fillRect(-1,-5,2,6);ctx.fillRect(-1,3,2,2);ctx.restore();}
 function render(now){
  if(!active||document.hidden)return;frame=requestAnimationFrame(render);if(now-lastDraw<1000/30)return;const dt=Math.min((now-(previous||now))/1000,.05);previous=now;lastDraw=now;const p=actor(),time=now/1000;let moving=false;
  if(!paused()){
   const dx=(keys.has('arrowright')||keys.has('d')?1:0)-(keys.has('arrowleft')||keys.has('a')?1:0)+analog.x,dy=(keys.has('arrowdown')||keys.has('s')?1:0)-(keys.has('arrowup')||keys.has('w')?1:0)+analog.y;
   if(dx||dy){route=null;const speed=rideSpeed(rideNow()?.kind,false,keys.has('shift')),norm=Math.max(1,Math.hypot(dx,dy)),nx=p.x+dx/norm*speed*dt,ny=p.y+dy/norm*speed*dt;if(!collision(nx,p.y)){p.x=nx;moving||=!!dx;}if(!collision(p.x,ny)){p.y=ny;moving||=!!dy;}if(moving)direction=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up';}
   else if(route){const step=followRoute(dt);moving=step.moving;if(moving)direction=Math.abs(step.dx)>Math.abs(step.dy)?step.dx>0?'right':'left':step.dy>0?'down':'up';}
   const mounted=rideNow();if(!room&&mounted){mounted.x=player.x;mounted.y=player.y;}
   if(!room){if(!reduced)updateWildlife(animals.filter(a=>!a.quest),dt,blocked,clearSegment);updateQuests(dt,moving);}
   if(room&&actor().y>417&&Math.abs(actor().x-320)<38)changeScene(null);
  }
  displayZoom=reduced?zoom:displayZoom+(zoom-displayZoom)*(1-Math.exp(-dt*11));if(Math.abs(zoom-displayZoom)<.0005)displayZoom=zoom;updateCamera();
  ctx.fillStyle='#0c232b';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.save();ctx.scale(displayZoom,displayZoom);ctx.translate(-Math.round(camera.x),-Math.round(camera.y));ctx.drawImage(room?roomArt:base,0,0);if(!room)drawRailway(ctx,time,reduced);
  if(room?.id==='library')drawLibraryBooks(ctx,time,hover?.kind==='book'?hover.id:null);
  const q=pointer&&worldPoint(pointer);hover=!paused()&&q?hitTest(q):null;focusTarget(hover);
  if(!room){
   const next=closest(),nearDoor=next?.type==='door'?next.id:null;
   for(const b of buildings){const target=(hover?.kind==='building'&&hover.id===b.id)||nearDoor===b.id?1:0,value=reduced?target:lights.get(b.id)+(target-lights.get(b.id))*(1-Math.exp(-dt*12));lights.set(b.id,value);if(value>.005)drawBuildingLight(ctx,b,value);}
   if(!reduced){pixelEffects(time);drawWorldWind(ctx,time);}for(const coin of COINS)if(game.accepted.includes('coins')&&!game.coins.includes(coin.id))drawCoin(ctx,coin,reduced?0:time);
   const draw=[...streetFurniture.map(v=>({...v,fixture:true})),...animals.map(v=>({...v,animal:true})),...rides.filter(v=>!v.riding).map(v=>({...v,bike:true})),...residents.map(n=>({...n,npc:true})),...players.map(v=>{const old=remote.get(v.id)||{...v};old.x+=(v.x-old.x)*Math.min(1,dt*5);old.y+=(v.y-old.y)*Math.min(1,dt*5);remote.set(v.id,old);return {...v,x:old.x,y:old.y};}),{...player,local:true,moving,direction}].sort((a,b)=>a.y-b.y);
   draw.forEach(v=>{if(v.x<camera.x-70||v.x>camera.x+camera.w+70||v.y<camera.y-30||v.y>camera.y+camera.h+80)return;if(v.fixture){drawFixture(ctx,v);return;}if(v.animal){drawAnimal(ctx,v,time);if(v.quest){ctx.fillStyle=game.companions?'#b8ce9a':'#ffe9a1';ctx.font='9px monospace';ctx.textAlign='center';ctx.fillText(v.alias,v.x,v.y-27);if(v.id===petDog.id&&following){ctx.fillStyle='#e9d49e';ctx.fillRect(v.x-1,v.y-38,2,5);}}return;}if(v.bike){if(v.kind==='bicycle')drawBicycle(ctx,v,time);else drawBoardRide(ctx,v,time);return;}const target=v.npc&&hover?.kind==='resident'&&hover.id===v.id?1:0,value=reduced?target:(npcLights.get(v.id)||0)+(target-(npcLights.get(v.id)||0))*(1-Math.exp(-dt*12));if(v.npc)npcLights.set(v.id,value);if(value>.01)drawCharacterLight(ctx,v,value);drawCharacter(ctx,v.local&&rideNow()?{...v,y:v.y-(rideNow().kind==='bicycle'?6:3)}:v,time,{local:v.local,npc:v.npc,moving:v.local&&rideNow()?false:v.moving,direction:v.direction||'down',label:!!v.alias&&!v.local&&!v.npc});if(value>.01)drawCharacterLight(ctx,v,value,true);if(v.local&&rideNow()){if(rideNow().kind==='bicycle')drawBicycle(ctx,v,time,direction,true);else drawBoardRide(ctx,{...v,kind:rideNow().kind},time,direction,true);}});if(!reduced)drawFlyingBirds(ctx,time);
  }else{if(room.id==='home'){drawHomeLife(ctx,reduced?0:time);}else{const npc={...ROOM.npc,y:192,palette:hosts[room.id].palette,look:hosts[room.id].look},target=hover?.kind==='host'?1:0,value=reduced?target:(npcLights.get('host')||0)+(target-(npcLights.get('host')||0))*(1-Math.exp(-dt*12));npcLights.set('host',value);if(value>.01)drawCharacterLight(ctx,npc,value);drawCharacter(ctx,npc,time,{npc:true,label:false});if(value>.01)drawCharacterLight(ctx,npc,value,true);ctx.drawImage(roomFront,0,0);if(room.id==='gym'&&leoAvailable)drawReviewBadge(ROOM.npc.x,145,time);}drawCharacter(ctx,{...roomPlayer,palette:player.palette,look:player.look},time,{local:true,moving,direction,label:false});if(!reduced)drawRoomAtmosphere(ctx,room,time);}
  signs.hidden=!!room;signs.style.opacity=String(1-fade);for(const {el,sign}of signElements){if(room)break;const x=(sign.x-Math.round(camera.x))/camera.w*screenWidth,y=(sign.y-Math.round(camera.y))/camera.h*screenHeight,width=sign.width/camera.w*screenWidth;el.hidden=x<0||x>screenWidth||y<0||y>screenHeight;el.style.transform=`translate(${Math.round(x)}px,${Math.round(y)}px) translate(-50%,-50%)`;el.style.width=Math.round(width)+'px';el.style.fontSize=Math.max(8,Math.min(11,width/(sign.text.length*.63)))+'px';}
  ctx.restore();if(!room&&!reduced)drawCameraAtmosphere(ctx,time,canvas.width,canvas.height,camera);if(fade>0){ctx.fillStyle=`rgba(7,17,29,${Math.sin(fade*Math.PI/2)})`;ctx.fillRect(0,0,canvas.width,canvas.height);fade=Math.max(0,fade-dt*2.4);}setNear(closest());
  if(now>touchUntil&&!fingers.size&&pointer?.touch)pointer=null;
 }
 canvas.addEventListener('pointermove',e=>{if(paused())return;pointer={clientX:e.clientX,clientY:e.clientY,touch:e.pointerType==='touch'};});canvas.addEventListener('pointerleave',()=>{if(!fingers.size)pointer=null;});
 canvas.addEventListener('click',e=>{if(paused()||pinch||performance.now()<suppressTouch)return;const target=hitTest(worldPoint(e));if(target)plan(target);});
 canvas.addEventListener('wheel',e=>{if(paused())return;e.preventDefault();setZoom(zoom-e.deltaY*.0007);},{passive:false});
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||paused())return;pointer={clientX:e.clientX,clientY:e.clientY,touch:true};touchStart={x:e.clientX,y:e.clientY,dragged:false};fingers.set(e.pointerId,pointer);if(fingers.size===2){const [a,b]=[...fingers.values()];pinch={distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),zoom};touchStart=null;suppressTouch=performance.now()+700;}});
 canvas.addEventListener('pointermove',e=>{if(!fingers.has(e.pointerId))return;if(touchStart&&Math.hypot(e.clientX-touchStart.x,e.clientY-touchStart.y)>10)touchStart.dragged=true;fingers.set(e.pointerId,{clientX:e.clientX,clientY:e.clientY});if(fingers.size===2&&pinch){const [a,b]=[...fingers.values()];setZoom(pinch.zoom*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/Math.max(1,pinch.distance));suppressTouch=performance.now()+700;}});
 for(const event of ['pointerup','pointercancel'])canvas.addEventListener(event,e=>{if(e.pointerType!=='touch')return;const tap=event==='pointerup'&&touchStart&&!touchStart.dragged&&!pinch;fingers.delete(e.pointerId);touchUntil=performance.now()+650;if(fingers.size<2)pinch=null;if(tap){const target=hitTest(worldPoint(e));if(target&&!paused())plan(target);}touchStart=null;suppressTouch=performance.now()+500;});
 window.addEventListener('keydown',e=>{if(/input|textarea|select/i.test(e.target.tagName)||paused())return;const k=e.key.toLowerCase();if(['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d','shift'].includes(k)){e.preventDefault();keys.add(k);}if(k==='e'||(['enter',' '].includes(k)&&e.target.tagName!=='BUTTON')){e.preventDefault();interact();}if(k==='m')dispatch('city:menu',{page:'atlas'});if(k==='j')dispatch('city:menu',{page:'journal'});if(k==='escape'){if(room)changeScene(null);else dispatch('city:menu',{page:'menu'});}});
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();fingers.clear();pinch=null;touchStart=null;analog={x:0,y:0};});document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);previous=0;keys.clear();if(!document.hidden)frame=requestAnimationFrame(render);});frame=requestAnimationFrame(render);
 return {player,acceptMission(id){if(!['coins','companions','cycled','explore'].includes(id)||game.accepted.includes(id))return;game.accepted.push(id);changedGame('Misión aceptada. ¡Buen paseo!');},setGameProgress,seekMission,setLeoAvailable(value){leoAvailable=!!value;},setZoom,get zoom(){return zoom;},canTalk,setCharacter(value){player.look=avatarLooks[value]??avatarLooks.male;},setMissionTargets(ids){missionTargets=new Set(ids);},snapshot:()=>({world:WORLD,leoAvailable,game:{...game,coins:[...game.coins]},following,homePets:room?.id==='home'?['hamster','fish','fish','fish','fish','turtle','turtle']:[],hasHost:!!room&&room.id!=='home',camera:{...camera},zoom,displayZoom,player:{...actor(),look:player.look},room:room?.id||null,bicycle:{...bicycle,speed:movementSpeed(bicycle.riding)},rides:rides.map(v=>({...v,name:RIDE_SPECS[v.kind].name,speed:rideSpeed(v.kind)})),train:trainState(lastDraw/1000),animals:animals.map(a=>({id:a.id,species:a.species,alias:a.alias,x:a.x,y:a.y})),near:closest(),route:route?{target:route.target.id,remaining:route.path.length-route.index}:null,focus:hover?{id:hover.id,name:hover.name,type:hover.kind}:null,npcHighlighted:[...npcLights].filter(([,v])=>v>.05).map(([id])=>id),highlighted:[...lights].filter(([,v])=>v>.05).map(([id])=>id),missionTargets:[...missionTargets],villagers:residents.map(n=>({...n}))}),get inside(){return room;},setPlayers(value){players=value;for(const id of remote.keys())if(!value.some(v=>v.id===id))remote.delete(id);},center(){const mounted=rideNow();if(mounted)toggleRide(mounted.kind,false);resetRides();changeScene(null);Object.assign(player,SPAWN);updateCamera();},enter(id){const b=buildings.find(b=>b.id===id);if(b){Object.assign(player,doorOf(b));changeScene(b);}},interact,approachHost:interact,exit(){changeScene(null);},setAnalog(x,y){analog={x,y};},stop(){active=false;clearTimeout(zoomSave);observer.disconnect();signs.remove();cancelAnimationFrame(frame);}};
}
