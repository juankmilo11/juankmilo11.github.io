import {buildings} from './data.js';
export function createCity(canvas,onEnter,onNear){
 const ctx=canvas.getContext('2d',{alpha:false}),base=document.createElement('canvas');base.width=960;base.height=720;const g=base.getContext('2d');
 const colors=['#4e8da5','#b36465','#8677af','#b79b4f','#579d75'];
 let seed=94;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);};
 const tree=(x,y,size=1)=>{g.save();g.translate(x,y);g.scale(size,size);rect('#3f6644',-19,7,38,12);rect('#725a35',-4,3,8,17);rect('#234f3a',-20,-20,40,30);rect('#2d6746',-25,-25,50,27);rect('#418653',-19,-36,38,27);rect('#59915a',-12,-39,20,9);rect('#336d46',-25,-13,12,13);rect('#80a45f',-10,-34,6,4);g.restore();};
 const bush=(x,y)=>{rect('#457545',x,y,15,9);rect('#66904d',x+3,y-4,9,6);rect('#e7ca7a',x+5,y,3,3);};
 // Hand-composed tile world, all original shapes and sprites.
 rect('#7eaa63',0,0,960,720);
 for(let y=0;y<720;y+=8)for(let x=0;x<960;x+=8){const n=rnd();if(n<.16)rect('#88b16a',x,y,4,2);else if(n<.2)rect('#709a5b',x,y,2,3);}
 // Hills and forest perimeter.
 for(let i=0;i<20;i++){const x=i*54-20;rect('#526f50',x,0,70,44+rnd()*30);rect('#66835a',x+12,10,40,30);}
 for(let x=15;x<960;x+=38){tree(x,66,.9);tree(x,714,.9);}for(let y=110;y<690;y+=43){tree(20,y,.9);tree(937,y,.9);}
 // River, banks and stream stones.
 for(let y=64;y<696;y+=8){const x=580+Math.sin(y*.009)*25;rect('#b0c27e',x-8,y,85,8);rect('#4e999d',x,y,69,8);rect('#66b3af',x+8,y,8,4);if(y%24===0)rect('#8bc9bf',x+30,y+3,20,2);}
 // Paths form an accessible ring and connect each door.
 const path=(x,y,w,h)=>{rect('#b49e69',x-3,y-3,w+6,h+6);rect('#d6c18a',x,y,w,h);for(let i=0;i<w*h/700;i++)rect('#c5ad76',x+rnd()*w,y+rnd()*h,3,2);};
 path(73,260,804,30);path(80,365,800,25);path(260,260,28,390);path(665,265,28,388);path(468,230,28,390);path(95,650,715,22);
 for(const b of buildings){if(b.id==='park')continue;const door=b.x+b.w/2,target=b.y<300?275:b.y<540?377:662;path(door-10,Math.min(b.y+b.h,target),20,Math.abs(target-b.y-b.h)+10);}
 for(const y of [258,361,640]){rect('#82633e',568,y,119,40);for(let x=570;x<685;x+=8){rect('#b89c67',x,y+3,6,32);}rect('#634f37',567,y,122,5);rect('#d5bd81',567,y+6,122,3);rect('#634f37',567,y+35,122,4);}
 // Courtyard fountain, flower garden, orchard.
 rect('#b2b889',435,306,127,75);rect('#d6cba3',448,314,100,58);rect('#9cae9d',472,324,52,41);rect('#476f77',478,330,40,28);rect('#79b3b0',482,331,32,22);rect('#cad8b4',492,317,12,27);rect('#e0e4b7',488,315,20,6);
 for(let i=0;i<55;i++){const x=302+rnd()*80,y=340+rnd()*45;rect('#4c814a',x,y,3,5);rect(['#ecc982','#e1a491','#eae6c1'][i%3],x-1,y-2,5,4);}
 for(const [x,y]of[[62,322],[218,330],[870,320],[855,520],[344,532],[335,605],[53,547],[890,606],[337,137],[687,100],[58,103]])tree(x,y,.9);
 for(let i=0;i<50;i++){const x=60+rnd()*835,y=90+rnd()*590;if(!buildings.some(b=>x>b.x-20&&x<b.x+b.w+20&&y>b.y-30&&y<b.y+b.h+35)&&Math.abs(x-620)>55&&Math.abs(y-278)>30&&Math.abs(y-378)>25)bush(x,y);}
 function house(b){if(b.id==='park')return;const {x,y,w,h,color}=b;rect('#40623c88',x+8,y+h-4,w,18);rect('#b6a778',x+5,y+38,w-10,h-35);rect('#e7d7a1',x+5,y+38,w-16,h-43);rect('#a88c63',x+5,y+h-9,w-10,9);
 const roofH=b.id==='town'?42:31;for(let i=0;i<roofH;i+=5){rect(color,x-5+i*.45,y+roofH-i,w+10-i*.9,5);rect('#ffffff18',x-5+i*.45,y+roofH-i,w+10-i*.9,1);}rect('#263e37',x-5,y+roofH+4,w+10,5);
 for(let xx=x+17;xx<x+w-17;xx+=30){rect('#527779',xx,y+50,16,22);rect('#a3c5b0',xx+3,y+53,10,15);rect('#e3d7a5',xx+7,y+50,3,22);rect('#e3d7a5',xx,y+59,16,3);}
 rect('#6c6349',x+w/2-10,y+h-29,21,26);rect('#344d44',x+w/2-7,y+h-26,14,24);rect('#c7af66',x+w/2+3,y+h-15,3,3);rect('#c5b78d',x+w/2-17,y+h-3,34,7);
 if(b.id==='town'||b.id==='clinic'||b.id==='pharmacy'){rect('#eee5bd',x+w/2-14,y+roofH-9,28,23);rect('#658e79',x+w/2-3,y+roofH-6,6,17);rect('#658e79',x+w/2-9,y+roofH,18,5);}
 if(b.id==='town'){rect('#c6b785',x+10,y+roofH+9,8,h-roofH-10);rect('#c6b785',x+w-18,y+roofH+9,8,h-roofH-10);rect('#615c40',x+w-9,y-13,3,28);rect('#e1bd67',x+w-6,y-13,22,12);rect('#a45c4c',x+w-6,y-9,22,4);}
 if(b.id==='university'){rect('#e1d6ac',x+13,y+32,w-26,9);for(let i=0;i<4;i++)rect('#c6b383',x+18+i*(w-40)/3,y+41,7,h-45);}
 }
 buildings.forEach(house);
 // Signs are drawn last and remain readable over scenery.
 g.textAlign='center';g.font='bold 10px monospace';for(const b of buildings){const yy=b.id==='park'?b.y+96:b.y+b.h+23;const width=g.measureText(b.short).width+15;rect('#204b3ee6',b.x+b.w/2-width/2,yy-10,width,18);g.fillStyle='#f2e5b9';g.fillText(b.short,b.x+b.w/2,yy+2);}
 const player={x:502,y:407,palette:0,alias:'Tú'},keys=new Set();let players=[],target=null,near=null,hover=null,active=true,frame=0,prev=0,lastDraw=0;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function sprite(p,time,local){const x=Math.round(p.x),y=Math.round(p.y),walk=target||keys.size;ctx.fillStyle='#153e3655';ctx.fillRect(x-9,y+7,20,5);ctx.fillStyle='#324a40';ctx.fillRect(x-6,y+1,5,8);ctx.fillRect(x+2,y+1+(local&&walk?Math.sin(time*10)*2:0),5,8);ctx.fillStyle=colors[p.palette]||colors[0];ctx.fillRect(x-8,y-10,16,14);ctx.fillStyle='#e9c99b';ctx.fillRect(x-6,y-23,12,12);ctx.fillStyle='#725b3c';ctx.fillRect(x-7,y-26,14,6);ctx.fillRect(x-7,y-23,4,7);ctx.fillStyle='#3c493a';ctx.fillRect(x+2,y-17,2,2);ctx.fillStyle='#f4e5b3';ctx.fillRect(x-2,y-9,4,6);ctx.font='bold 10px monospace';ctx.textAlign='center';const label=local?'Tú':p.alias;const tw=ctx.measureText(label).width+10;ctx.fillStyle='#163a30d9';ctx.fillRect(x-tw/2,y-42,tw,14);ctx.fillStyle=local?'#f0d28b':'#e5f0d8';ctx.fillText(label,x,y-32);}
 function blocked(x,y){return buildings.some(b=>b.id!=='park'&&x>b.x-6&&x<b.x+b.w+6&&y>b.y+15&&y<b.y+b.h+3)||Math.abs(x-(580+Math.sin(y*.009)*25)-35)<36&&!([278,381,660].some(v=>Math.abs(y-v)<22));}
 function animate(now){if(!active||document.hidden)return;frame=requestAnimationFrame(animate);if(now-lastDraw<33)return;const dt=Math.min((now-(prev||now))/1000,.06);prev=now;lastDraw=now;let dx=0,dy=0;if(!document.querySelector('dialog[open]')&&!document.querySelector('#intro:not([hidden])')){if(keys.has('arrowleft')||keys.has('a'))dx--;if(keys.has('arrowright')||keys.has('d'))dx++;if(keys.has('arrowup')||keys.has('w'))dy--;if(keys.has('arrowdown')||keys.has('s'))dy++;if(dx||dy)target=null;else if(target){const d=Math.hypot(target.x-player.x,target.y-player.y);if(d<4)target=null;else{dx=(target.x-player.x)/d;dy=(target.y-player.y)/d;}}const norm=Math.max(1,Math.hypot(dx,dy)),nx=Math.max(48,Math.min(912,player.x+dx/norm*95*dt)),ny=Math.max(90,Math.min(685,player.y+dy/norm*95*dt));if(!blocked(nx,player.y))player.x=nx;else if(target)target=null;if(!blocked(player.x,ny))player.y=ny;else if(target)target=null;}
 const candidate=buildings.find(b=>Math.hypot(player.x-b.x-b.w/2,player.y-b.y-b.h-13)<65);if(candidate?.id!==near?.id){near=candidate;onNear(candidate);}
 ctx.drawImage(base,0,0);if(!reduced){const t=now*.001;ctx.fillStyle='#acd5bc';for(let i=0;i<10;i++){const x=(i*83+t*9)%960,y=100+i*51+Math.sin(t+i)*6;ctx.fillRect(x,y,2,2);}for(let i=0;i<3;i++){const x=(t*20+i*15)%1200-100,y=120+i*15+Math.sin(t*.5)*25;if(x<960){ctx.strokeStyle='#e2d9ad';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x-5,y-Math.sin(t*7)*3);ctx.lineTo(x,y+2);ctx.lineTo(x+5,y-Math.sin(t*7)*3);ctx.stroke();}}ctx.fillStyle='#b7dfd0';for(let i=0;i<14;i++){const y=(t*5+i*39)%620+70,x=620+Math.sin(y*.009)*25;ctx.fillRect(x,y,10,2);}}
 const b=hover;if(b){ctx.strokeStyle='#ffe19a';ctx.lineWidth=3;ctx.strokeRect(b.x-7,b.y-6,b.w+14,b.h+13);}
 [...players.map(p=>({...p,local:false})),{...player,local:true}].sort((a,b)=>a.y-b.y).forEach(p=>sprite(p,now/1000,p.local));
 }
 const point=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*960/r.width,y:(e.clientY-r.top)*720/r.height};};
 const at=p=>buildings.find(b=>p.x>=b.x-9&&p.x<=b.x+b.w+9&&p.y>=b.y-5&&p.y<=b.y+b.h+22);
 canvas.addEventListener('pointermove',e=>{hover=at(point(e));canvas.style.cursor=hover?'pointer':'crosshair';});canvas.addEventListener('pointerleave',()=>hover=null);canvas.addEventListener('click',e=>{const p=point(e),b=at(p);if(b){player.x=b.x+b.w/2;player.y=b.y+b.h+18;onEnter(b);target=null;}else target=p;});
 window.addEventListener('keydown',e=>{if(/input|select|textarea/i.test(e.target.tagName)||document.querySelector('dialog[open]'))return;const k=e.key.toLowerCase();if(['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d'].includes(k)){e.preventDefault();keys.add(k);}if((k==='e'||k==='enter')&&near)onEnter(near);});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);prev=0;if(!document.hidden)frame=requestAnimationFrame(animate);});frame=requestAnimationFrame(animate);
 return {player,setPlayers(value){players=value;},center(){player.x=502;player.y=407;target=null;},enter(id){const b=buildings.find(b=>b.id===id);if(b){player.x=b.x+b.w/2;player.y=b.y+b.h+18;onEnter(b);}},stop(){active=false;cancelAnimationFrame(frame);}};
}
