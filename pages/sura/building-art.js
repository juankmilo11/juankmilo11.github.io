import {artTools,pixelTextWidth} from './pixel-art.js';
const themes={town:{roof:'#496e84',tile:'#7196a6',wall:'#dad4b7',stone:'#a7a080',trim:'#e9dba8',kind:'civic'},pharmacy:{roof:'#3d7964',tile:'#6fa58a',wall:'#d4d4af',stone:'#819781',trim:'#e6d8a1',kind:'shop'},insurance:{roof:'#325b81',tile:'#5b89ad',wall:'#d6c9ad',stone:'#87949a',trim:'#d7b56c',kind:'villa'},university:{roof:'#965d45',tile:'#c38560',wall:'#c6ae87',stone:'#977f62',trim:'#e5c998',kind:'civic'},clinic:{roof:'#a66558',tile:'#d6967d',wall:'#e0ddc3',stone:'#99b6a6',trim:'#f1e7c2',kind:'clinic'},library:{roof:'#68587e',tile:'#9885a5',wall:'#c9b79d',stone:'#998779',trim:'#e1c99f',kind:'library'},gym:{roof:'#4d7754',tile:'#83a674',wall:'#c4ab7d',stone:'#8d8964',trim:'#e4d2a2',kind:'pavilion'},home:{roof:'#b1754b',tile:'#d6a268',wall:'#dcc39a',stone:'#9c8d6b',trim:'#f2dab2',kind:'cottage'},bank:{roof:'#88734a',tile:'#baa66d',wall:'#c6c6ad',stone:'#8c9582',trim:'#d5c389',kind:'civic'}};
export function buildingShape(ctx,b,inset=0){const {x,y,w,h}=b;ctx.beginPath();if(b.id==='park'){for(const [i,p]of[[x+12-inset,y-inset],[x+w-12+inset,y-inset],[x+w+inset,y+12-inset],[x+w+inset,y+h-12+inset],[x+w-12+inset,y+h+inset],[x+12-inset,y+h+inset],[x-inset,y+h-12+inset],[x-inset,y+12-inset]].entries())i?ctx.lineTo(...p):ctx.moveTo(...p);ctx.closePath();return;}const civic=themes[b.id].kind==='civic',rh=civic?37:32;ctx.moveTo(x-7-inset,y+rh);ctx.lineTo(x+12,y+2-inset);ctx.lineTo(x+w-12,y+2-inset);ctx.lineTo(x+w+7+inset,y+rh);ctx.lineTo(x+w+7+inset,y+h+3+inset);ctx.lineTo(x-3-inset,y+h+3+inset);ctx.closePath();}
export function drawBuilding(g,b){
 const {r,poly,frame,plant,lamp}=artTools(g),{x,y,w,h,id}=b,mid=x+w/2;
 if(id==='park'){
  buildingShape(g,b);g.fillStyle='#777f67';g.fill();buildingShape(g,{...b,x:x+3,y:y+3,w:w-6,h:h-6});g.fillStyle='#d2c7a2';g.fill();
  g.save();buildingShape(g,{...b,x:x+3,y:y+3,w:w-6,h:h-6});g.clip();for(let yy=y+8;yy<y+h-6;yy+=9)for(let xx=x+8;xx<x+w-8;xx+=14){r('#b3b294',xx,yy,13,8);r('#ece0b51f',xx+1,yy,11,1);}
  g.restore();
  // One coherent civic plaza: pergola entry, benches and a central fountain.
  for(const xx of[x+28,x+w-34]){r('#4b5c47',xx+3,y+8,5,35);r('#c5b98c',xx,y+8,4,34);r('#e3d1a2',xx-3,y+38,10,4);}
  poly('#3e6a53',[[x+15,y+15],[x+36,y+2],[x+w-36,y+2],[x+w-15,y+15]]);r('#a6b780',x+15,y+14,w-30,2);r('#25483b',x+13,y+17,w-26,4);frame(mid-40,y+23,80,14,'#9e9469','#173c36');
  for(const xx of[x+14,x+w-44]){r('#6a6247',xx,y+70,29,8);r('#a68b60',xx-1,y+60,31,5);r('#ceb17c',xx-1,y+58,31,2);r('#9b8157',xx-1,y+68,31,4);r('#4a503c',xx+2,y+73,3,10);r('#4a503c',xx+24,y+73,3,10);}
  poly('#5d7b7190',[[mid-31,y+61],[mid+31,y+61],[mid+36,y+92],[mid-32,y+97]]);frame(mid-31,y+53,62,39,'#7a9989','#d9d4ae');frame(mid-26,y+57,52,29,'#537f7c','#73aea3');r('#b8d5bc',mid-21,y+61,41,2);r('#4f9094',mid-21,y+67,41,10);r('#a3ccc0',mid-16,y+79,29,1);r('#c8d5b2',mid-5,y+45,10,30);r('#e4dfba',mid-9,y+44,18,4);r('#93c7ba',mid-4,y+48,3,16);r('#dde7c0',mid-1,y+48,2,10);
  for(const xx of[x+13,x+w-14]){plant(xx,y+35,.8);plant(xx,y+h-9,.8);}lamp(x+10,y+104);lamp(x+w-11,y+104);return;
 }

 const t=themes[id],rh=t.kind==='civic'?37:32,wy=y+rh,fh=h-rh;
 // Cast shadow, projecting stone plinth and a visible right-hand wall.
 poly('#23433166',[[x+4,y+h],[x+w+7,y+h-4],[x+w+20,y+h+10],[x+15,y+h+14]]);
 poly('#6f7963',[[x+w-5,wy],[x+w+7,wy-5],[x+w+7,y+h-1],[x+w-5,y+h+5]]);
 r('#435343',x-3,wy,w+2,fh+3);r(t.wall,x,wy,w-5,fh);r(t.stone,x,wy+fh-13,w-4,13);
 r('#fff6cf44',x+1,wy+2,3,fh-3);r('#27433533',x+w-13,wy+1,8,fh-2);
 for(let yy=wy+7;yy<y+h-13;yy+=7){r('#746a4c26',x+4,yy,w-16,1);for(let xx=x+8+((yy%14)?9:0);xx<x+w-10;xx+=24)r('#746a4c18',xx,yy-5,1,5);}
 r(t.trim,x-5,y+h-4,w+9,4);r('#58614c',x-4,y+h,w+8,3);
 // Hip roofs: individual staggered tiles, illuminated ridge and deep eaves.
 for(let row=0;row<rh;row+=4){const a=row*.57;r(t.roof,x-8+a,y+rh-row,w+16-2*a,4);r(t.tile,x-7+a,y+rh-row,w+14-2*a,1);for(let xx=x+row%8;xx<x+w;xx+=11)if(xx>x-6+a&&xx<x+w+5-a)r('#192f3545',xx,y+rh-row+1,1,3);}
 r('#253b34',x-9,wy+3,w+19,5);r(t.trim,x-8,wy+2,w+17,2);r('#dfe4b72b',x+12,y+1,w-24,2);
 if(t.kind==='civic'){
  // Central pediment and fluted pilasters, not just a colour change.
  poly(t.stone,[[mid-32,wy+3],[mid,wy-18],[mid+32,wy+3]]);poly(t.trim,[[mid-28,wy+1],[mid,wy-15],[mid+28,wy+1]]);
  for(const xx of[x+7,x+w-17]){r('#6b735b',xx+2,wy+8,9,fh-15);r('#e6d8b3',xx,wy+6,7,fh-16);r('#b5ac88',xx+4,wy+8,2,fh-20);r(t.trim,xx-3,wy+6,13,4);r(t.trim,xx-3,y+h-13,13,4);}
 }
 if(['villa','cottage','library'].includes(t.kind)){
  r('#645a43',x+w-29,y-9,12,25);r('#b39a77',x+w-28,y-9,5,22);r('#e2c99c',x+w-31,y-11,16,3);
  const dx=x+14;if(h>=85){poly('#2d4138',[[dx-3,y+24],[dx+9,y+5],[dx+21,y+24]]);poly(t.trim,[[dx,y+23],[dx+9,y+9],[dx+18,y+23]]);frame(dx+3,y+18,12,12,'#4f5b4d','#9bbeb7');r('#f4e1b5',dx+8,y+19,2,10);}
 }
 if(t.kind==='pavilion'){for(const xx of[x+6,x+w-13]){r('#574f37',xx,wy+8,6,fh-10);r('#c7ab74',xx+1,wy+8,2,fh-12);}r('#8da57c',x+13,wy+10,w-31,4);}
 // Deep, mullioned shop windows and visible wares.
 const windowW=w<105?17:22,windowY=y+h-37;
 for(const xx of[x+15,x+w-windowW-21]){
  frame(xx-2,windowY-2,windowW+4,27,t.trim,'#314e4b');r('#7da59d',xx,windowY,windowW,20);r('#aed0ba',xx+2,windowY+2,windowW-4,7);r('#d8c490',xx,windowY+11,windowW,2);r('#25454155',xx+windowW-5,windowY+1,4,18);r('#eff7d355',xx+3,windowY+1,2,17);r('#4b604a',xx+windowW/2,windowY,2,20);r(t.trim,xx-4,windowY+22,windowW+8,3);
  if(id==='pharmacy'){for(let i=0;i<3;i++){r(['#e5dfb6','#87b99f','#ceae84'][i],xx+3+i*5,windowY+14,3,5);r('#e1cd9c',xx+4+i*5,windowY+13,1,1);}}
  if(['library','university'].includes(id))for(let i=0;i<4;i++)r(['#bc8662','#bdba7a','#7e979b','#9c7d8c'][i],xx+2+i*4,windowY+14,3,6);
  if(id==='clinic'){r('#e5ebcf',xx+3,windowY+14,7,5);r('#679985',xx+5,windowY+13,2,7);}
 }
 // Recessed arched doorway, brass hinges and broad shallow steps.
 frame(mid-12,y+h-31,24,30,t.trim,'#344b3f');r('#213d35',mid-8,y+h-26,16,24);r('#517b6f',mid-6,y+h-25,12,9);r('#a9c8a3',mid-5,y+h-24,4,7);r('#dfbf78',mid+5,y+h-12,2,3);r('#0f292d66',mid-8,y+h-26,3,23);r('#c4ad78',mid-12,y+h-34,24,3);r('#ded0a1',mid-9,y+h-36,18,2);
 for(let i=0;i<3;i++){r('#847e60',mid-17-i*3,y+h+2+i*3,34+i*6,3);r('#dbcc9e',mid-17-i*3,y+h+2+i*3,34+i*6,1);}
 if(['pharmacy','insurance'].includes(id)){for(let i=0;i<8;i++){const xx=x+7+i*(w-17)/8;r(i%2?t.trim:t.roof,xx,y+h-44,(w-17)/8+1,7);r('#152e3240',xx,y+h-37,(w-17)/8,2);}r(t.trim,x+5,y+h-45,w-13,2);}
 // Crisp bitmap lettering is mounted on the fascia.
 const sw=Math.min(w+6,Math.max(60,pixelTextWidth(b.short)+12)),sy=y+h-59;frame(mid-sw/2,sy,sw,17,'#8b8056','#173c36');r('#eed99f',mid-sw/2,sy,sw,1);
 const cy=y+(h<85?3:rh-14);frame(mid-10,cy-10,20,19,t.trim,t.roof);
 if(['town','pharmacy','clinic'].includes(id)){r('#f6e4b6',mid-2,cy-7,4,13);r('#f6e4b6',mid-6,cy-3,12,4);}
 else if(['library','university'].includes(id)){r('#f2d99f',mid-7,cy-5,14,10);r('#486b6c',mid,cy-4,1,8);r('#b79a66',mid-5,cy-3,3,1);}
 else if(id==='insurance'){poly('#edd99f',[[mid-6,cy-6],[mid+6,cy-6],[mid+5,cy+2],[mid,cy+7],[mid-5,cy+2]]);r('#587b88',mid-1,cy-3,2,6);}
 else if(id==='gym'){r('#e9dbb1',mid-7,cy-2,14,3);r('#e9dbb1',mid-8,cy-5,3,9);r('#e9dbb1',mid+5,cy-5,3,9);}
 else if(id==='home'){poly('#eed8a1',[[mid-7,cy-1],[mid,cy-7],[mid+7,cy-1]]);r('#eed8a1',mid-5,cy-1,10,8);r(t.roof,mid-1,cy+2,3,5);}
 else{r('#e4d09a',mid-7,cy-5,14,3);for(let j=-5;j<=5;j+=5)r('#e4d09a',mid+j,cy-1,2,8);}
 if(id==='town'){r('#a49162',mid-2,y-13,3,13);r('#e6cb76',mid+1,y-12,13,3);r('#557f9f',mid+1,y-9,13,2);r('#b97b64',mid+1,y-7,13,2);}
 if(id==='bank'){r('#d4b775',x+20,y+12,4,3);r('#d4b775',x+w-23,y+12,4,3);}
 lamp(x+8,y+h-35);lamp(x+w-10,y+h-35);
 for(const xx of[x-2,x+w-8]){plant(xx+5,y+h+1,.65);r(id==='home'?'#e9a1b2':'#d9c788',xx+5,y+h-12,2,2);}
}
export function drawBuildingLight(ctx,b,strength){
 ctx.save();ctx.globalAlpha=strength;buildingShape(ctx,b,2);ctx.strokeStyle='#f3dc7a55';ctx.lineWidth=7;ctx.stroke();buildingShape(ctx,b);ctx.strokeStyle='#fff1a6';ctx.lineWidth=2;ctx.stroke();
 ctx.globalCompositeOperation='screen';buildingShape(ctx,b);const wash=ctx.createLinearGradient(0,b.y,0,b.y+b.h);wash.addColorStop(0,'#fff7cb77');wash.addColorStop(1,'#ffcc6255');ctx.fillStyle=wash;ctx.fill();
 ctx.globalCompositeOperation='source-over';if(b.id==='park'){ctx.strokeStyle='#eff3c6';ctx.lineWidth=1;ctx.strokeRect(b.x+b.w/2-28,b.y+56,56,33);ctx.restore();return;}for(const xx of[b.x+15,b.x+b.w-35]){ctx.fillStyle='#ffefa688';ctx.fillRect(xx,b.y+b.h-35,18,18);}ctx.restore();
}

export function buildingSign(b){return {x:b.x+b.w/2,y:b.id==='park'?b.y+30:b.y+b.h-51,width:b.id==='park'?74:Math.min(b.w+6,Math.max(60,pixelTextWidth(b.short)+12))-6,text:({town:'Trámites',pharmacy:'Farmacia',insurance:'Seguros',university:'Derechos',clinic:'Citas',library:'Biblioteca',gym:'Bienestar',home:'Mi casa',park:'Plaza',bank:'Donaciones'})[b.id]};}
