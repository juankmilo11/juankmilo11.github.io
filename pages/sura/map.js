import {buildings} from './data.js';
import {WORLD,SPAWN,riverX,blocked,doorOf,findPath} from './navigation.js';
import {drawOverworld} from './world-art.js';
import {drawCharacter,hosts} from './characters.js';
import {ROOM,roomBlocked,drawRoom} from './rooms.js';

export function createCity(canvas,onEnter,onNear){
 const ctx=canvas.getContext('2d',{alpha:false}),base=drawOverworld(),keys=new Set(),player={...SPAWN,palette:0,alias:'Tú'};
 const camera={x:0,y:0,w:600,h:400},reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const roomPlayer={...ROOM.spawn,palette:0},npcWorld=buildings.filter(b=>b.id!=='home').map((b,i)=>({x:doorOf(b).x+(i%2?42:-42),y:doorOf(b).y+20,palette:hosts[b.id].palette,look:hosts[b.id].look??i%7,alias:hosts[b.id].name,place:b.id}));
 let zoom=1,missionTargets=new Set(buildings.map(b=>b.id));
 try{zoom=Math.max(.6,Math.min(1.65,Number(localStorage.getItem('lbds-map-zoom'))||1));}catch{}

 let room=null,roomArt=null,players=[],remote=new Map(),waypoints=[],destination=null,near=null,hover=null,direction='down',active=true,frame=0,previous=0,lastDraw=0,fade=0,lastPlace='',analog={x:0,y:0},moveDistance=0;
 const scene=()=>room?ROOM:WORLD,actor=()=>room?roomPlayer:player,paused=()=>document.querySelector('dialog[open]')||!document.querySelector('#intro').hidden;
 const dispatch=(type,detail)=>canvas.dispatchEvent(new CustomEvent(type,{bubbles:true,detail}));
 const collision=(x,y)=>room?roomBlocked(x,y):blocked(x,y);
 function updateCamera(){const current=actor(),bounds=scene();camera.x=bounds.width>camera.w?Math.max(0,Math.min(bounds.width-camera.w,current.x-camera.w/2)):(bounds.width-camera.w)/2;camera.y=bounds.height>camera.h?Math.max(0,Math.min(bounds.height-camera.h,current.y-camera.h/2)):(bounds.height-camera.h)/2;}
 function resize(){const r=canvas.getBoundingClientRect(),scale=(r.width<700?.95:1.6)*zoom;canvas.width=Math.min(WORLD.width+160,Math.max(180,Math.floor(r.width/scale)));canvas.height=Math.min(WORLD.height+120,Math.max(160,Math.floor(r.height/scale)));camera.w=canvas.width;camera.h=canvas.height;ctx.imageSmoothingEnabled=false;updateCamera();}
 function setZoom(value){zoom=Math.round(Math.max(.6,Math.min(1.65,value))*100)/100;resize();try{localStorage.setItem('lbds-map-zoom',String(zoom));}catch{}dispatch('city:zoom',{zoom});}

 const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
 function changeScene(b){if(b?.id==='park'){onEnter(b);return;}waypoints=[];destination=null;keys.clear();analog={x:0,y:0};fade=reduced?0:1;room=b||null;roomArt=b?drawRoom(b):null;roomPlayer.x=ROOM.spawn.x;roomPlayer.y=ROOM.spawn.y;roomPlayer.palette=player.palette;direction='up';lastPlace='';dispatch('city:scene',{id:b?.id||'world',name:b?.name||'Ciudad Salud',host:b?hosts[b.id]:null});if(b)dispatch('city:visited',{id:b.id});}
 function setNear(candidate){if(candidate?.key===near?.key)return;near=candidate;onNear(candidate);}
 function closest(){const p=actor();if(room){if(Math.hypot(p.x-ROOM.npc.x,p.y-ROOM.npc.y)<105)return {...room,key:'host',action:'Hablar con '+hosts[room.id].name,type:'host'};if(p.y>382&&Math.abs(p.x-320)<55)return {key:'exit',name:'Salir a Ciudad Salud',action:'Salir',type:'exit'};return null;}
 const b=buildings.find(b=>Math.hypot(p.x-doorOf(b).x,p.y-doorOf(b).y)<43);if(b)return {...b,key:b.id,action:b.id==='park'?'Conversar en la plaza':'Entrar',type:'door'};
 const npc=npcWorld.find(n=>Math.hypot(n.x-p.x,n.y-p.y)<52);return npc?{...buildings.find(b=>b.id===npc.place),key:npc.alias,name:npc.alias,action:'Hablar con '+npc.alias,type:'outside-host'}:null;}
 function interact(){if(paused())return;const n=closest();if(!n)return;if(n.type==='exit'){changeScene(null);return;}if(n.type==='host'||n.type==='outside-host')onEnter(room||buildings.find(b=>b.id===n.id));else changeScene(buildings.find(b=>b.id===n.id));}
 function travel(point,action=null){const p=actor(),path=findPath(p,point,collision,scene());if(!path.length){dispatch('city:notice',{text:'Busca un camino libre o usa el atlas para viajar.'});return;}waypoints=path;destination=action;}
 function approachHost(){if(room)travel({x:320,y:248},{type:'talk'});else interact();}
 function pixelEffects(t){
 ctx.fillStyle='#b8dfac';for(let i=0;i<22;i++){const x=(i*83+t*8)%WORLD.width,y=150+i*39+Math.sin(t+i)*5;if(x>camera.x-5&&x<camera.x+camera.w+5)ctx.fillRect(x,y,1,1);}
 ctx.fillStyle='#a3d3c5';for(let i=0;i<20;i++){const y=(t*7+i*31)%(WORLD.height-150)+100,x=riverX(y)+45;ctx.fillRect(x,y,9,1);}
 for(let i=0;i<3;i++){const x=(t*18+i*16)%(WORLD.width+200)-100,y=100+i*12+Math.sin(t*.3)*22;ctx.strokeStyle='#f4e6b6';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-4,y-Math.sin(t*8)*3);ctx.lineTo(x,y+1);ctx.lineTo(x+4,y-Math.sin(t*8)*3);ctx.stroke();}
 }
 function render(now){
 if(!active||document.hidden)return;frame=requestAnimationFrame(render);if(now-lastDraw<1000/30)return;const dt=Math.min((now-(previous||now))/1000,.05);previous=now;lastDraw=now;const p=actor(),time=now/1000;let dx=0,dy=0,moving=false;
 if(!paused()){
 dx=(keys.has('arrowright')||keys.has('d')?1:0)-(keys.has('arrowleft')||keys.has('a')?1:0)+analog.x;
 dy=(keys.has('arrowdown')||keys.has('s')?1:0)-(keys.has('arrowup')||keys.has('w')?1:0)+analog.y;
 if(dx||dy){waypoints=[];destination=null;}else if(waypoints.length){const target=waypoints[0],distance=Math.hypot(target.x-p.x,target.y-p.y);if(distance<3)waypoints.shift();else{dx=(target.x-p.x)/distance;dy=(target.y-p.y)/distance;}}
 const speed=keys.has('shift')?145:100,norm=Math.max(1,Math.hypot(dx,dy)),nx=p.x+dx/norm*speed*dt,ny=p.y+dy/norm*speed*dt;
 if(!collision(nx,p.y)){moveDistance+=Math.abs(p.x-nx);p.x=nx;moving||=!!dx;}if(!collision(p.x,ny)){moveDistance+=Math.abs(p.y-ny);p.y=ny;moving||=!!dy;}
 if(moving)direction=Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up';
 if(!waypoints.length&&destination){const goal=destination;destination=null;if(goal.type==='enter')changeScene(goal.building);else if(goal.type==='talk')onEnter(room);}
 if(room&&p.y>417&&Math.abs(p.x-320)<38)changeScene(null);
 }
 updateCamera();
 ctx.fillStyle='#0c232b';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.save();ctx.translate(-Math.round(camera.x),-Math.round(camera.y));ctx.drawImage(room?roomArt:base,0,0);
 if(!room){if(!reduced)pixelEffects(time);for(const b of [buildings[0],buildings[2],buildings[4]]){const yy=b.y-18+(reduced?0:Math.sin(time*2+b.x)*3);ctx.fillStyle='#775c30';ctx.fillRect(b.x+b.w/2-3,yy,7,9);ctx.fillStyle='#f2d982';ctx.fillRect(b.x+b.w/2-2,yy-2,5,8);ctx.fillStyle='#fff4c2';ctx.fillRect(b.x+b.w/2,yy-1,1,3);}
 const draw=[...npcWorld.map(n=>({...n,npc:true})),...players.map(v=>{const old=remote.get(v.id)||{...v};old.x+=(v.x-old.x)*Math.min(1,dt*5);old.y+=(v.y-old.y)*Math.min(1,dt*5);remote.set(v.id,old);return {...v,x:old.x,y:old.y};}),{...player,local:true,moving,direction}].sort((a,b)=>a.y-b.y);draw.forEach(v=>drawCharacter(ctx,v,time,{local:v.local,npc:v.npc,moving:v.moving,direction:v.direction||'down',label:!!v.alias&&!v.local}));
 if(hover){const door=doorOf(hover);ctx.strokeStyle='#edd897';ctx.lineWidth=1;ctx.strokeRect(door.x-10,door.y-7,20,9);}
 }else{drawCharacter(ctx,{...ROOM.npc,y:192,palette:hosts[room.id].palette,look:hosts[room.id].look},time,{npc:true,label:false});drawCharacter(ctx,{...roomPlayer,palette:player.palette},time,{local:true,moving,direction,label:false});if(!reduced){const glow=ctx.createRadialGradient(320,130,0,320,130,135);glow.addColorStop(0,'#f6d99913');glow.addColorStop(1,'#f6d99900');ctx.fillStyle=glow;ctx.fillRect(170,0,300,270);}}
 if(waypoints.length){const target=waypoints.at(-1);ctx.strokeStyle='#f0dc9e99';ctx.lineWidth=1;ctx.strokeRect(target.x-4,target.y-2,8,4);}
 ctx.restore();const vignette=ctx.createRadialGradient(canvas.width/2,canvas.height/2,canvas.width*.25,canvas.width/2,canvas.height/2,Math.max(canvas.width,canvas.height)*.7);vignette.addColorStop(0,'#051c2300');vignette.addColorStop(1,'#051c2366');ctx.fillStyle=vignette;ctx.fillRect(0,0,canvas.width,canvas.height);
 if(fade>0){ctx.fillStyle=`rgba(7,17,29,${Math.sin(fade*Math.PI/2)})`;ctx.fillRect(0,0,canvas.width,canvas.height);fade=Math.max(0,fade-dt*2.4);}
 setNear(closest());
 const mini=document.querySelector('#minimap');if(mini&&!room){const m=mini.getContext('2d');m.imageSmoothingEnabled=false;m.drawImage(base,0,0,120,90);const sx=120/WORLD.width,sy=90/WORLD.height;for(const b of buildings){if(!missionTargets.has(b.id))continue;const d=doorOf(b),x=Math.round(d.x*sx),y=Math.round(d.y*sy);m.fillStyle='#193b3d';m.fillRect(x-3,y-3,6,6);m.fillStyle='#ffe087';m.fillRect(x-1,y-2,2,4);m.fillRect(x-2,y-1,4,2);}m.fillStyle='#fff';m.fillRect(player.x*sx-2,player.y*sy-2,4,4);m.strokeStyle='#f4f0d388';m.strokeRect(camera.x*sx,camera.y*sy,camera.w*sx,camera.h*sy);}
 }
 const worldPoint=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width+camera.x,y:(e.clientY-r.top)*canvas.height/r.height+camera.y};};
 canvas.addEventListener('pointermove',e=>{if(room)return;const p=worldPoint(e);hover=buildings.find(b=>p.x>b.x&&p.x<b.x+b.w&&p.y>b.y&&p.y<b.y+b.h);canvas.style.cursor=hover?'pointer':'crosshair';});canvas.addEventListener('pointerleave',()=>hover=null);
 canvas.addEventListener('click',e=>{if(paused()||performance.now()-lastPinch<400)return;const p=worldPoint(e);if(room){if(Math.hypot(p.x-320,p.y-192)<75){approachHost();return;}if(p.y>410&&Math.abs(p.x-320)<50){changeScene(null);return;}travel(p);return;}const b=buildings.find(b=>p.x>b.x-5&&p.x<b.x+b.w+5&&p.y>b.y-5&&p.y<b.y+b.h+24);if(b)travel(doorOf(b),{type:'enter',building:b});else{const n=npcWorld.find(n=>Math.hypot(n.x-p.x,n.y-p.y)<23);if(n){onEnter(buildings.find(b=>b.id===n.place));return;}travel(p);}});
 let lastPinch=-Infinity,pinch=null;const fingers=new Map();
 canvas.addEventListener('wheel',e=>{if(paused())return;e.preventDefault();setZoom(zoom+(e.deltaY<0?.08:-.08));},{passive:false});
 canvas.addEventListener('pointerdown',e=>{if(e.pointerType!=='touch'||paused())return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size===2){const [a,b]=[...fingers.values()];pinch={distance:Math.hypot(a.x-b.x,a.y-b.y),zoom};lastPinch=performance.now();}});
 canvas.addEventListener('pointermove',e=>{if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size===2&&pinch){const [a,b]=[...fingers.values()];setZoom(pinch.zoom*Math.hypot(a.x-b.x,a.y-b.y)/Math.max(1,pinch.distance));lastPinch=performance.now();}});
 for(const event of ['pointerup','pointercancel'])canvas.addEventListener(event,e=>{fingers.delete(e.pointerId);if(fingers.size<2)pinch=null;});
 window.addEventListener('keydown',e=>{if(/input|textarea|select/i.test(e.target.tagName)||paused())return;const k=e.key.toLowerCase();if(['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d','shift'].includes(k)){e.preventDefault();keys.add(k);}if(k==='e'||(['enter',' '].includes(k)&&e.target.tagName!=='BUTTON')){e.preventDefault();interact();}if(k==='m')dispatch('city:menu',{page:'atlas'});if(k==='j')dispatch('city:menu',{page:'journal'});if(k==='escape'){if(room)changeScene(null);else dispatch('city:menu',{page:'menu'});}});
 window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{keys.clear();analog={x:0,y:0};});document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);previous=0;keys.clear();if(!document.hidden)frame=requestAnimationFrame(render);});frame=requestAnimationFrame(render);
 return {player,setZoom,get zoom(){return zoom;},setMissionTargets(ids){missionTargets=new Set(ids);},snapshot:()=>({world:WORLD,camera:{...camera},zoom,player:{...actor()},room:room?.id||null,missionTargets:[...missionTargets],villagers:npcWorld.map(n=>({...n}))}),get inside(){return room;},setPlayers(value){players=value;for(const id of remote.keys())if(!value.some(v=>v.id===id))remote.delete(id);},center(){changeScene(null);player.x=SPAWN.x;player.y=SPAWN.y;},enter(id){const b=buildings.find(b=>b.id===id);if(b){const door=doorOf(b);player.x=door.x;player.y=door.y;changeScene(b);}},interact,approachHost,exit(){changeScene(null);},setAnalog(x,y){analog={x,y};},stop(){active=false;observer.disconnect();cancelAnimationFrame(frame);}};
}
