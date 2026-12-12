import {buildings,MAP_SCALE} from './data.js';
export function drawOverworld(){const base=document.createElement('canvas');base.width=960*MAP_SCALE;base.height=720*MAP_SCALE;const g=base.getContext('2d');
 let seed=94;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 g.save();g.scale(MAP_SCALE,MAP_SCALE);
 const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h);};
 const tree=(x,y,size=1)=>{g.save();g.translate(x,y);g.scale(size,size);rect('#3f6644',-19,7,38,12);rect('#725a35',-4,3,8,17);rect('#234f3a',-20,-20,40,30);rect('#2d6746',-25,-25,50,27);rect('#418653',-19,-36,38,27);rect('#59915a',-12,-39,20,9);rect('#336d46',-25,-13,12,13);rect('#80a45f',-10,-34,6,4);rect('#70a355',3,-27,8,3);rect('#295b3e',8,-14,10,4);rect('#7aaa5e',-18,-16,5,3);g.restore();};
 const bush=(x,y)=>{rect('#457545',x,y,15,9);rect('#66904d',x+3,y-4,9,6);rect('#e7ca7a',x+5,y,3,3);};
 // Hand-composed tile world, all original shapes and sprites.
 rect('#6fa34f',0,0,960,720);
 for(let y=0;y<720;y+=8)for(let x=0;x<960;x+=8){const n=rnd();if(n<.16)rect('#80b758',x,y,4,2);else if(n<.2)rect('#5c9148',x,y,2,3);}
 // Hills and forest perimeter.
 for(let i=0;i<20;i++){const x=i*54-20;rect('#526f50',x,0,70,44+rnd()*30);rect('#66835a',x+12,10,40,30);}
 for(let x=15;x<960;x+=38){tree(x,66,.9);tree(x,714,.9);}for(let y=110;y<690;y+=43){tree(20,y,.9);tree(937,y,.9);}
 // River, banks and stream stones.
 for(let y=64;y<696;y+=8){const x=580+Math.sin(y*.009)*25;rect('#b0c27e',x-8,y,85,8);rect('#4e999d',x,y,69,8);rect('#66b3af',x+8,y,8,4);if(y%24===0)rect('#8bc9bf',x+30,y+3,20,2);}
 // Paths form an accessible ring and connect each door.
 const path=(x,y,w,h)=>{rect('#b49e69',x-3,y-3,w+6,h+6);rect('#d6c18a',x,y,w,h);for(let i=0;i<w*h/700;i++)rect('#c5ad76',x+rnd()*w,y+rnd()*h,3,2);};
 path(73,260,804,30);path(80,365,800,25);path(260,260,28,390);path(665,265,28,388);path(468,230,28,390);path(95,650,715,22);
 for(const b of buildings){if(b.id==='park')continue;const door=(b.x+b.w/2)/MAP_SCALE,foot=(b.y+b.h)/MAP_SCALE,target=foot<300?275:foot<540?377:662;path(door-10,Math.min(foot,target),20,Math.abs(target-foot)+10);}
 for(const y of [258,361,640]){rect('#82633e',568,y,119,40);for(let x=570;x<685;x+=8){rect('#b89c67',x,y+3,6,32);}rect('#634f37',567,y,122,5);rect('#d5bd81',567,y+6,122,3);rect('#634f37',567,y+35,122,4);}
 // Courtyard fountain, flower garden, orchard.
 rect('#b2b889',435,306,127,75);rect('#d6cba3',448,314,100,58);rect('#9cae9d',472,324,52,41);rect('#476f77',478,330,40,28);rect('#79b3b0',482,331,32,22);rect('#cad8b4',492,317,12,27);rect('#e0e4b7',488,315,20,6);
 for(let i=0;i<55;i++){const x=302+rnd()*80,y=340+rnd()*45;rect('#4c814a',x,y,3,5);rect(['#ecc982','#e1a491','#eae6c1'][i%3],x-1,y-2,5,4);}
 for(const [x,y]of[[62,322],[218,330],[870,320],[855,520],[344,532],[335,605],[53,547],[890,606],[337,137],[687,100],[58,103]])tree(x,y,.9);
 for(let i=0;i<50;i++){const x=60+rnd()*835,y=90+rnd()*590;if(!buildings.some(b=>x*MAP_SCALE>b.x-20&&x*MAP_SCALE<b.x+b.w+20&&y*MAP_SCALE>b.y-30&&y*MAP_SCALE<b.y+b.h+35)&&Math.abs(x-620)>55&&Math.abs(y-278)>30&&Math.abs(y-378)>25)bush(x,y);}
 g.restore();
 function house(b){
  const {x,y,w,h,color,id}=b,mid=x+w/2;
  if(id==='park'){
   rect('#806b45',mid-45,y+23,90,4);rect('#5d5138',mid-40,y+27,4,27);rect('#5d5138',mid+36,y+27,4,27);
   rect('#173e36',mid-43,y+27,86,23);g.fillStyle='#f4e6b8';g.font='bold 10px monospace';g.textAlign='center';g.fillText('COMUNIDAD',mid,y+42);return;
  }
  const civic=['town','university','bank'].includes(id),roofH=civic?33:27;
  rect('#284c3866',x+9,y+h-1,w+8,13);rect('#756d53',x+3,y+roofH,w-6,h-roofH+1);
  rect(civic?'#d7d1af':'#decaa1',x+5,y+roofH,w-10,h-roofH-6);
  rect('#fff0ca33',x+6,y+roofH,4,h-roofH-6);rect('#203e3922',x+w-14,y+roofH,8,h-roofH-6);
  for(let yy=y+roofH+8;yy<y+h-7;yy+=9){rect('#7c715118',x+8,yy,w-20,1);}
  // Roofs alternate civic pediments, clay tiles and slim timber eaves.
  if(civic){
   for(let i=0;i<roofH;i+=3)rect(color,x-5+i*1.6,y+roofH-i,w+10-i*3.2,3);
   rect('#f0ddb1',x-6,y+roofH,w+12,4);rect('#485650',x-5,y+roofH+4,w+10,3);
   for(const xx of [x+10,x+w-17]){rect('#aa9f7a',xx,y+roofH+7,7,h-roofH-14);rect('#eee2bd',xx, y+roofH+7,2,h-roofH-14);}
  }else{
   for(let i=0;i<roofH;i+=4){rect(color,x-6+i*.55,y+roofH-i,w+12-i*1.1,4);rect('#ffffff26',x-6+i*.55,y+roofH-i,w+12-i*1.1,1);}
   rect('#253e36',x-7,y+roofH+3,w+14,5);
   for(let yy=6;yy<roofH;yy+=7)for(let xx=7;xx<w-6;xx+=13)rect('#152d342b',x+xx+(yy%2?4:0),y+roofH-yy,1,5);
   if(['home','library'].includes(id)){rect('#77664e',x+w-27,y-5,13,20);rect('#d7c4a1',x+w-28,y-7,15,4);}
  }
  // Recessed shop windows with shelves and lit interiors, not blank walls.
  for(const xx of [x+18,x+w-36]){
   rect('#6c6b50',xx-2,y+h-34,20,22);rect('#264d51',xx,y+h-32,16,17);
   rect('#8cb6a4',xx+2,y+h-30,12,10);rect('#decb96',xx,y+h-24,16,2);
   rect('#eff4cd66',xx+3,y+h-30,2,10);
   if(id==='pharmacy'){for(let i=0;i<3;i++){rect('#e5dba9',xx+2+i*4,y+h-20,2,4);}}
   if(id==='library'){for(let i=0;i<4;i++)rect(['#b7bd82','#c89073','#829ba9'][i%3],xx+1+i*3,y+h-22,2,7);}
  }
  rect('#4f533e',mid-10,y+h-28,20,27);rect('#25443e',mid-7,y+h-26,14,25);rect('#a8c3a6',mid-5,y+h-24,10,9);rect('#e0bf68',mid+4,y+h-12,2,2);
  // Stone arch, carved threshold and recessed door give the entrance depth.
  for(let i=0;i<6;i++){rect('#d6c49a',mid-13-i*.3,y+h-31+i*2,3,3);rect('#b2a17a',mid+10+i*.3,y+h-31+i*2,3,3);}
  rect('#ede0b0',mid-10,y+h-33,20,3);rect('#263b3444',mid-8,y+h-25,3,23);
  if(civic){rect('#ae9e73',x-1,y+h-8,w+2,5);rect('#e6d5a8',x-3,y+h-9,w+6,2);}
  else{for(const xx of [x+7,x+w-12]){rect('#665d43',xx,y+roofH+8,4,h-roofH-15);rect('#c1ab7c',xx,y+roofH+8,1,h-roofH-15);}}
  rect('#9d9271',mid-18,y+h-2,36,5);rect('#d8ceaa',mid-20,y+h+3,40,3);
  // Mounted fascia signs are part of the frontage, above the entrance.
  const signY=y+h-57,signW=Math.min(w+10,Math.max(76,b.short.length*6+18));
  rect('#071e2555',mid-signW/2+2,signY+3,signW,21);rect('#b8aa78',mid-signW/2,signY,signW,20);rect('#163f3b',mid-signW/2+2,signY+2,signW-4,16);
  g.fillStyle='#f0e7c5';g.font='bold 10px monospace';g.textAlign='center';g.fillText(b.short.toLocaleUpperCase('es'),mid,signY+14);
  // Distinct emblems make destinations recognizable without reading the label.
  const cy=y+roofH-9;rect('#ebdfb9',mid-11,cy-10,22,19);
  if(['town','pharmacy','clinic'].includes(id)){rect(id==='clinic'?'#ad5c52':'#3d796b',mid-2,cy-7,4,13);rect(id==='clinic'?'#ad5c52':'#3d796b',mid-6,cy-3,12,4);}
  else if(id==='library'||id==='university'){rect('#39616c',mid-7,cy-6,14,11);rect('#f3e4ae',mid,cy-5,1,10);rect('#aec4b0',mid-5,cy-4,3,1);}
  else if(id==='insurance'){g.fillStyle='#3c7481';g.beginPath();g.moveTo(mid-6,cy-7);g.lineTo(mid+6,cy-7);g.lineTo(mid+6,cy+1);g.lineTo(mid,cy+7);g.lineTo(mid-6,cy+1);g.closePath();g.fill();rect('#e5d89f',mid-1,cy-4,2,7);}
  else if(id==='home'){rect('#916d4a',mid-6,cy-2,12,9);g.fillStyle='#916d4a';g.beginPath();g.moveTo(mid-8,cy-2);g.lineTo(mid,cy-9);g.lineTo(mid+8,cy-2);g.fill();}
  else if(id==='gym'){rect('#578554',mid-6,cy-2,12,4);rect('#578554',mid-8,cy-5,3,10);rect('#578554',mid+5,cy-5,3,10);}
  else{rect('#8d7850',mid-7,cy-6,14,3);for(let i=-5;i<6;i+=5)rect('#8d7850',mid+i,cy-3,2,9);}
  if(id==='pharmacy'||id==='insurance'){for(let i=0;i<6;i++)rect(i%2?'#ead9b0':color,x+i*w/6,y+h-38,w/6,5);}
  if(id==='library'||id==='home'){const dx=x+10;rect('#ead7ac',dx,y+6,18,15);rect('#516769',dx+3,y+9,12,9);rect('#c2d3b3',dx+8,y+9,2,9);rect('#223d3944',dx,y+21,18,3);}
  // Small suspended lanterns and projecting brackets, distinct from ground labels.
  for(const xx of [x+10,x+w-14]){rect('#485543',xx,y+h-45,2,13);rect('#485543',xx-3,y+h-45,8,2);rect('#a18b51',xx-3,y+h-39,8,9);rect('#ecd19a',xx-1,y+h-37,4,5);}
  for(const xx of [x+3,x+w-12]){rect('#93704f',xx,y+h-4,10,7);rect('#508356',xx-2,y+h-10,14,7);rect('#dbb885',xx+3,y+h-12,3,3);}
 }
 buildings.forEach(house);
 return base;
}

export function drawBuildingLight(ctx,b,strength){
 const {x,y,w,h}=b,civic=['town','university','bank'].includes(b.id),roof=civic?33:27;
 ctx.save();ctx.globalAlpha=strength;ctx.globalCompositeOperation='screen';
 const wash=ctx.createLinearGradient(0,y,0,y+h);wash.addColorStop(0,'#fff0ba55');wash.addColorStop(.5,'#fff6ce35');wash.addColorStop(1,'#edbd6133');ctx.fillStyle=wash;
 ctx.beginPath();if(b.id==='park'){ctx.rect(x,y+23,w,34);}else{ctx.moveTo(x-7,y+roof+7);ctx.lineTo(x+(civic?w/2:10),y);ctx.lineTo(x+w-(civic?w/2:10),y);ctx.lineTo(x+w+7,y+roof+7);ctx.lineTo(x+w-3,y+h+6);ctx.lineTo(x+3,y+h+6);ctx.closePath();}ctx.fill();
 if(b.id!=='park'){ctx.fillStyle='#ffe6a2bb';for(const xx of [x+20,x+w-34])ctx.fillRect(xx,y+h-30,12,12);ctx.strokeStyle='#ffe7a280';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x-6,y+roof+4);ctx.lineTo(x+w+6,y+roof+4);ctx.stroke();}
 ctx.globalCompositeOperation='source-over';const pool=ctx.createRadialGradient(x+w/2,y+h+3,0,x+w/2,y+h+3,w*.58);pool.addColorStop(0,'#ffe7a22b');pool.addColorStop(1,'#ffe7a200');ctx.fillStyle=pool;ctx.fillRect(x-15,y+h-12,w+30,38);ctx.restore();
}
