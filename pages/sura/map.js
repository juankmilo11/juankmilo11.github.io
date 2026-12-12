import {buildings} from './data.js';
import {WORLD,SPAWN,riverX,blocked,doorOf} from './navigation.js';
import {drawOverworld,drawBuildingLight} from './world-art.js';
import {drawCharacter,hosts,avatarLooks} from './characters.js';
import {createResidents} from './dialogues.js';
import {ROOM,roomBlocked,drawRoom} from './rooms.js';

export function createCity(canvas,onEnter,onNear,onResident=()=>{}){
 const ctx=canvas.getContext('2d',{alpha:false}),base=drawOverworld(),keys=new Set();
 const player={...SPAWN,palette:0,look:avatarLooks.male,alias:'Tú'},roomPlayer={...ROOM.spawn};
 const camera={x:0,y:0,w:600,h:400},reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const residents=createResidents(),lights=new Map(buildings.map(b=>[b.id,0]));
 let zoom=1,displayZoom=1,missionTargets=new Set(buildings.map(b=>b.id));
 try{zoom=Math.max(.6,Math.min(1.65,Number(localStorage.getItem('lbds-map-zoom'))||1));}catch{}
 displayZoom=zoom;
 let room=null,roomArt=null,players=[],remote=new Map(),near=null,hover=null,direction='down',active=true,frame=0,previous=0,lastDraw=0,fade=0,analog={x:0,y:0};
 let pointer=null,touchUntil=0,pinch=null,zoomSave;const fingers=new Map();
 const actor=()=>room?roomPlayer:player,scene=()=>room?ROOM:WORLD;
 const paused=()=>document.querySelector('dialog[open]')||!document.querySelector('#intro').hidden;
 const dispatch=(type,detail)=>canvas.dispatchEvent(new CustomEvent(type,{bubbles:true,detail}));
 const collision=(x,y)=>room?roomBlocked(x,y):blocked(x,y);
 function updateCamera(){const p=actor(),s=scene();camera.w=canvas.width/displayZoom;camera.h=canvas.height/displayZoom;camera.x=s.width>camera.w?Math.max(0,Math.min(s.width-camera.w,p.x-camera.w/2)):(s.width-camera.w)/2;camera.y=s.height>camera.h?Math.max(0,Math.min(s.height-camera.h,p.y-camera.h/2)):(s.height-camera.h)/2;}
 function resize(){const r=canvas.getBoundingClientRect(),scale=r.width<700?.95:1.6,w=Math.min(1600,Math.max(180,Math.floor(r.width/scale))),h=Math.min(1200,Math.max(160,Math.floor(r.height/scale)));if(canvas.width!==w)canvas.width=w;if(canvas.height!==h)canvas.height=h;ctx.imageSmoothingEnabled=false;updateCamera();}
 function setZoom(value){if(!Number.isFinite(value))return;zoom=Math.round(Math.max(.6,Math.min(1.65,value))*100)/100;clearTimeout(zoomSave);zoomSave=setTimeout(()=>{try{localStorage.setItem('lbds-map-zoom',String(zoom));}catch{}},250);dispatch('city:zoom',{zoom});}
 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
 function setNear(candidate){if(candidate?.key===near?.key)return;near=candidate;onNear(candidate);}
 function changeScene(b){if(b?.id==='park'){changeScene(null);const npc=residents.find(n=>n.place==='park');player.x=npc.x;player.y=npc.y+32;updateCamera();return;}
  keys.clear();analog={x:0,y:0};pointer=null;hover=null;setNear(null);fade=reduced?0:1;room=b||null;roomArt=b?drawRoom(b):null;Object.assign(roomPlayer,ROOM.spawn);direction='up';updateCamera();
  dispatch('city:scene',{id:b?.id||'world',name:b?.name||'Ciudad Salud',host:b?hosts[b.id]:null});if(b)dispatch('city:visited',{id:b.id});
 }
 function closest(){const p=actor();if(room){if(Math.hypot(p.x-ROOM.npc.x,p.y-ROOM.npc.y)<=48)return {...room,key:'host-'+room.id,name:hosts[room.id].name,action:'Hablar',type:'host'};if(p.y>382&&Math.abs(p.x-320)<45)return {key:'exit',name:'',action:'Salir',type:'exit'};return null;}
  const npc=residents.find(n=>Math.hypot(n.x-p.x,n.y-p.y)<=36);if(npc)return {key:npc.id,name:npc.alias,action:'Hablar',type:'resident',npc};
  const b=buildings.find(b=>b.id!=='park'&&Math.hypot(p.x-doorOf(b).x,p.y-doorOf(b).y)<32);return b?{...b,key:b.id,action:'Entrar',type:'door'}:null;
 }
 function canTalk(id){const n=closest();return (n?.type==='host'&&room?.id===id)||(n?.type==='resident'&&n.npc.place===id);}
 function interact(){if(paused())return;const n=closest();if(!n)return;if(n.type==='exit'){changeScene(null);return;}if(n.type==='host')onEnter(room);else if(n.type==='resident'){if(n.npc.place){dispatch('city:visited',{id:n.npc.place});onEnter(buildings.find(b=>b.id===n.npc.place));}else onResident(n.npc);}else changeScene(buildings.find(b=>b.id===n.id));}
 const worldPoint=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*camera.w/r.width+camera.x,y:(e.clientY-r.top)*camera.h/r.height+camera.y};};
 function pixelEffects(t){ctx.fillStyle='#b8dfac';for(let i=0;i<22;i++){const x=(i*83+t*8)%WORLD.width,y=150+i*39+Math.sin(t+i)*5;if(x>camera.x-5&&x<camera.x+camera.w+5)ctx.fillRect(x,y,1,1);}ctx.fillStyle='#a3d3c5';for(let i=0;i<20;i++){const y=(t*7+i*31)%(WORLD.height-150)+100;ctx.fillRect(riverX(y)+45,y,9,1);}for(let i=0;i<3;i++){const x=(t*18+i*16)%(WORLD.width+200)-100,y=100+i*12+Math.sin(t*.3)*22;ctx.strokeStyle='#f4e6b6';ctx.beginPath();ctx.moveTo(x-4,y-Math.sin(t*8)*3);ctx.lineTo(x,y+1);ctx.lineTo(x+4,y-Math.sin(t*8)*3);ctx.stroke();}}
 function render(now){
  if(!active||document.hidden)return;frame=requestAnimationFrame(render);if(now-lastDraw<1000/30)return;const dt=Math.min((now-(previous||now))/1000,.05);previous=now;lastDraw=now;const p=actor(),time=now/1000;let moving=false;
  if(!paused()){
   const dx=(keys.has('arrowright')||keys.has('d')?1:0)-(keys.has('arrowleft')||keys.has('a')?1:0)+analog.x,dy=(keys.has('arrowdown')||keys.has('s')?1:0)-(keys.has('arrowup')||keys.has('w')?1:0)+analog.y;
   const speed=keys.has('shift')?145:100,norm=Math.max(1,Math.hypot(dx,dy)),nx=p.x+dx/norm*speed*dt,ny=p.y+dy/norm*speed*dt;
   if(!collision(nx,p.y)){p.x=nx;moving||=!!dx;}if(!collision(p.x,ny)){p.y=ny;moving||=!!dy;}if(moving)direction=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up';if(room&&p.y>417&&Math.abs(p.x-320)<38)changeScene(null);
  }
  displayZoom=reduced?zoom:displayZoom+(zoom-displayZoom)*(1-Math.exp(-dt*11));if(Math.abs(zoom-displayZoom)<.0005)displayZoom=zoom;updateCamera();
  ctx.fillStyle='#0c232b';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.save();ctx.scale(displayZoom,displayZoom);ctx.translate(-camera.x,-camera.y);ctx.drawImage(room?roomArt:base,0,0);
  if(!room){
   const q=pointer&&worldPoint(pointer);hover=!paused()&&q?buildings.find(b=>q.x>b.x-6&&q.x<b.x+b.w+6&&q.y>b.y-8&&q.y<b.y+b.h+8):null;
   const next=closest(),nearDoor=next?.type==='door'?next.id:null;
   for(const b of buildings){const target=hover?.id===b.id||nearDoor===b.id?1:0,value=reduced?target:lights.get(b.id)+(target-lights.get(b.id))*(1-Math.exp(-dt*9));lights.set(b.id,value);if(value>.005)drawBuildingLight(ctx,b,value);}
   if(!reduced)pixelEffects(time);
   const draw=[...residents.map(n=>({...n,npc:true})),...players.map(v=>{const old=remote.get(v.id)||{...v};old.x+=(v.x-old.x)*Math.min(1,dt*5);old.y+=(v.y-old.y)*Math.min(1,dt*5);remote.set(v.id,old);return {...v,x:old.x,y:old.y};}),{...player,local:true,moving,direction}].sort((a,b)=>a.y-b.y);
   draw.forEach(v=>drawCharacter(ctx,v,time,{local:v.local,npc:v.npc,moving:v.moving,direction:v.direction||'down',label:!!v.alias&&!v.local}));
  }else{drawCharacter(ctx,{...ROOM.npc,y:192,palette:hosts[room.id].palette,look:hosts[room.id].look},time,{npc:true,label:false});drawCharacter(ctx,{...roomPlayer,palette:player.palette,look:player.look},time,{local:true,moving,direction,label:false});}
  ctx.restore();if(fade>0){ctx.fillStyle=`rgba(7,17,29,${Math.sin(fade*Math.PI/2)})`;ctx.fillRect(0,0,canvas.width,canvas.height);fade=Math.max(0,fade-dt*2.4);}setNear(closest());
  if(now>touchUntil&&!fingers.size&&pointer?.touch)pointer=null;
 }
 canvas.addEventListener('pointermove',e=>{if(paused())return;pointer={clientX:e.clientX,clientY:e.clientY,touch:e.pointerType==='touch'};});canvas.addEventListener('pointerleave',()=>{if(!fingers.size)pointer=null;});
 canvas.addEventListener('click',e=>{if(paused()||pinch||performance.now()-touchUntil<0)return;const n=closest(),point=worldPoint(e);if(!n)return;if(room&&n.type==='host'&&Math.hypot(point.x-ROOM.npc.x,point.y-192)<40)interact();else if(n.type==='resident'&&Math.hypot(point.x-n.npc.x,point.y-n.npc.y)<28)interact();});
 canvas.addEventListener('wheel',e=>{if(paused())return;e.preventDefault();setZoom(zoom-e.deltaY*.0007);},{passive:false});
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||paused())return;pointer={clientX:e.clientX,clientY:e.clientY,touch:true};fingers.set(e.pointerId,pointer);if(fingers.size===2){const [a,b]=[...fingers.values()];pinch={distance:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),zoom};}});
 canvas.addEventListener('pointermove',e=>{if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,{clientX:e.clientX,clientY:e.clientY});if(fingers.size===2&&pinch){const [a,b]=[...fingers.values()];setZoom(pinch.zoom*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/Math.max(1,pinch.distance));}});
 for(const event of ['pointerup','pointercancel'])canvas.addEventListener(event,e=>{fingers.delete(e.pointerId);touchUntil=performance.now()+550;if(fingers.size<2)pinch=null;});
 window.addEventListener('keydown',e=>{if(/input|textarea|select/i.test(e.target.tagName)||paused())return;const k=e.key.toLowerCase();if(['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d','shift'].includes(k)){e.preventDefault();keys.add(k);}if(k==='e'||(['enter',' '].includes(k)&&e.target.tagName!=='BUTTON')){e.preventDefault();interact();}if(k==='m')dispatch('city:menu',{page:'atlas'});if(k==='j')dispatch('city:menu',{page:'journal'});if(k==='escape'){if(room)changeScene(null);else dispatch('city:menu',{page:'menu'});}});
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();fingers.clear();pinch=null;analog={x:0,y:0};});document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);previous=0;keys.clear();if(!document.hidden)frame=requestAnimationFrame(render);});frame=requestAnimationFrame(render);
 return {player,setZoom,get zoom(){return zoom;},canTalk,setCharacter(value){player.look=avatarLooks[value]??avatarLooks.male;},setMissionTargets(ids){missionTargets=new Set(ids);},snapshot:()=>({world:WORLD,camera:{...camera},zoom,displayZoom,player:{...actor(),look:player.look},room:room?.id||null,near:closest(),highlighted:[...lights].filter(([,v])=>v>.05).map(([id])=>id),missionTargets:[...missionTargets],villagers:residents.map(n=>({...n}))}),get inside(){return room;},setPlayers(value){players=value;for(const id of remote.keys())if(!value.some(v=>v.id===id))remote.delete(id);},center(){changeScene(null);Object.assign(player,SPAWN);updateCamera();},enter(id){const b=buildings.find(b=>b.id===id);if(b){Object.assign(player,doorOf(b));changeScene(b);}},interact,approachHost:interact,exit(){changeScene(null);},setAnalog(x,y){analog={x,y};},stop(){active=false;clearTimeout(zoomSave);observer.disconnect();cancelAnimationFrame(frame);}};
}
