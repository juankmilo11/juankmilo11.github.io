import {buildings,MAP_SCALE} from './data.js';
import {drawBuilding} from './building-art.js';
import {artTools} from './pixel-art.js';
export {drawBuildingLight} from './building-art.js';
export function drawOverworld(){
 const base=document.createElement('canvas');base.width=960*MAP_SCALE;base.height=720*MAP_SCALE;const g=base.getContext('2d'),{r,poly}=artTools(g);let seed=94;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 g.save();g.scale(MAP_SCALE,MAP_SCALE);r('#6d9d50',0,0,960,720);
 for(let y=0;y<720;y+=7)for(let x=0;x<960;x+=7){const n=rnd();if(n<.15)r('#82ad5b',x,y,3,1);else if(n<.22)r('#5c914b',x,y,2,2);}
 // The banks follow the same curve and bridge centres as navigation.js.
 for(let y=64;y<696;y+=3){const x=580+Math.sin(y*.009)*25;r('#526d46',x-13,y,97,3);r('#b4af79',x-9,y,88,3);r('#d2c18a',x-5,y,78,3);r('#568d8b',x,y,69,3);r('#397c83',x+9,y,50,3);r('#326f7c',x+21,y,27,3);r('#6ba89a',x+1,y,5,2);r('#8bbbae',x+64,y,3,2);if(y%9===1){r('#c4dcc3',x+4,y,9,1);r('#9bc6ba',x+47,y+1,15,1);}if(y%21===1)r('#559c9e',x+27,y,17,1);}
 // One pavement mask keeps junctions seamless rather than stacking rectangles.
 const paths=[[73,260,804,30],[80,365,800,25],[260,260,28,390],[665,265,28,388],[468,230,28,390],[95,650,715,22]];
 for(const b of buildings){if(b.id==='park')continue;const door=(b.x+b.w/2)/MAP_SCALE,foot=(b.y+b.h)/MAP_SCALE,target=foot<300?275:foot<540?377:662;paths.push([door-10,Math.min(foot,target),20,Math.abs(target-foot)+10]);}
 const mask=document.createElement('canvas');mask.width=960;mask.height=720;const m=mask.getContext('2d');m.fillStyle='#fff';for(const [x,y,w,h]of paths){m.beginPath();m.roundRect(x,y,w,h,4);m.fill();}
 const shade=document.createElement('canvas');shade.width=960;shade.height=720;const s=shade.getContext('2d');s.drawImage(mask,0,0);s.globalCompositeOperation='source-in';s.fillStyle='#586d48';s.fillRect(0,0,960,720);g.drawImage(shade,2,3);s.fillStyle='#c8c08a';s.fillRect(0,0,960,720);g.drawImage(shade,-2,-2);
 const tex=document.createElement('canvas');tex.width=960;tex.height=720;const t=tex.getContext('2d'),tr=artTools(t).r,alpha=m.getImageData(0,0,960,720).data;
 tr('#b8b193',0,0,960,720);
 for(let y=0;y<720;y+=6)for(let x=-4;x<960;x+=9){const xx=x+(y%12?4:0),cx=Math.min(959,Math.max(0,xx+4));if(!alpha[(Math.min(719,y+3)*960+cx)*4+3])continue;tr('#8c9272',xx,y,9,6);tr(['#b9b493','#c4bc98','#b0b290','#cbc29e'][Math.floor(rnd()*4)],xx+1,y+1,8,5);tr('#e0d1aa66',xx+1,y+1,7,1);if(rnd()<.15)tr('#8c98763b',xx+4,y+4,2,1);}
 t.globalCompositeOperation='destination-in';t.drawImage(mask,0,0);g.drawImage(tex,0,0);
 // Timber bridges with stone abutments, individual planks and raised handrails.
 for(const cy of[278,381,660]){const x=580+Math.sin(cy*.009)*25-19,y=cy-20,w=109;r('#25494d66',x+2,y+40,w+4,7);for(const xx of[x-7,x+w-4]){r('#64776b',xx,y-2,12,45);r('#c6c09a',xx,y-3,10,44);for(let yy=y+3;yy<y+37;yy+=9){r('#8a9379',xx,yy,10,1);r('#e0d4ad',xx+1,yy-1,8,1);}}r('#5d5940',x,y,w,40);
  for(let xx=x+2,i=0;xx<x+w-2;xx+=7,i++){r(i%3?'#aa8858':'#bd9b68',xx,y+4,6,31);r('#d5b57f',xx,y+4,1,30);r('#775e3e',xx+3,y+11,1,16);r('#4d4935',xx+2,y+8,1,1);r('#4d4935',xx+2,y+30,1,1);}
  for(const yy of[y,y+36]){r('#3d4935',x-3,yy+3,w+6,5);r('#8c704a',x-3,yy,w+6,4);r('#dfc38b',x-3,yy,w+6,1);for(let xx=x;xx<x+w;xx+=18){r('#534e34',xx,yy-5,4,12);r('#c7ad77',xx,yy-6,4,3);r('#e8d39c',xx,yy-6,2,1);}}
 }
 const tree=(x,y,type=0,size=1)=>{g.save();g.translate(x,y);g.scale(size,size);r('#294d3940',-20,7,42,12);r('#655438',-4,-2,9,23);r('#a08650',-3,1,2,15);if(type===1){for(let i=0;i<4;i++){const yy=-39+i*12,ww=9+i*6;poly('#285b43',[[-ww,yy+18],[0,yy-12],[ww,yy+18]]);poly('#427f50',[[-ww+2,yy+14],[-2,yy-8],[-2,yy+14]]);r('#81a564',-5,yy+4,3,2);}}else{
   const main=type===2?'#778f65':type===3?'#9a7e8b':'#3d794a',light=type===2?'#a5b97c':type===3?'#d1a2b0':'#73a358';
   for(const [xx,yy,ww,hh]of[[-20,-30,40,35],[-25,-20,49,24],[-14,-43,30,23],[-7,-37,30,28],[-24,-31,24,23]]){r('#274e3c',xx,yy+4,ww,hh);r(main,xx,yy,ww,hh-5);r(light,xx+4,yy+2,Math.floor(ww*.44),4);r('#bdd08b44',xx+8,yy+8,4,2);}if(type===2){r('#d5d2aa',-4,-1,7,20);r('#6c7761',-4,4,4,2);r('#6c7761',0,13,3,2);}if(type===3)for(let i=0;i<9;i++)r(i%2?'#edc1c0':'#bb8e9e',-19+i%4*11,-28+Math.floor(i/4)*10,3,3);
  }g.restore();};
 for(let i=0;i<20;i++){const x=i*54-20;r('#4c6f4f',x,0,70,40+rnd()*30);r('#668357',x+9,10,43,28);}
 for(let x=15,i=0;x<960;x+=39,i++){tree(x,66,i%4,.9);tree(x,714,(i+1)%4,.9);}for(let y=110,i=0;y<690;y+=48,i++){tree(20,y,i%3,.9);tree(937,y,(i+1)%4,.9);}
 for(const [i,[x,y]]of[[62,322],[218,330],[870,320],[855,520],[344,532],[335,605],[53,547],[890,606],[337,137],[687,100],[58,103]].entries())tree(x,y,i%4,.9);
 // Rocks, ferns, berries and flower clumps use seeded placement away from doors.
 for(let i=0;i<155;i++){const x=55+rnd()*850,y=91+rnd()*590;if(buildings.some(b=>x*MAP_SCALE>b.x-26&&x*MAP_SCALE<b.x+b.w+26&&y*MAP_SCALE>b.y-35&&y*MAP_SCALE<b.y+b.h+39)||Math.abs(x-(615+Math.sin(y*.009)*25))<62||alpha[(Math.floor(y)*960+Math.floor(x))*4+3])continue;
  if(i%5===0){poly('#536e5055',[[x-1,y+6],[x+14,y+5],[x+18,y+10],[x,y+11]]);poly('#8d9b80',[[x,y],[x+5,y-4],[x+13,y-2],[x+16,y+6],[x+2,y+7]]);r('#c3c4a0',x+3,y-1,7,2);r('#687f6e',x+10,y+3,5,3);}
  else if(i%3===0){for(let j=-2;j<3;j++){r('#3e7650',x+j*3,y-Math.abs(j)*2,2,9+Math.abs(j)*2);r('#8caf64',x+j*3-2,y-Math.abs(j)*2,5,2);}}
  else{r('#466c43',x,y,15,8);r('#65904c',x+2,y-3,11,8);r('#91af66',x+4,y-3,5,2);if(i%2)for(let j=0;j<3;j++){r(['#e3c681','#dfb7bc','#c7d4ac'][i%3],x+2+j*5,y+1,3,3);r('#b97e70',x+3+j*5,y+2,1,1);}}
 }
 // Flowers are baked into the map once; extra detail adds no per-frame work.
 for(let i=0;i<290;i++){const x=54+rnd()*852,y=99+rnd()*584;if(buildings.some(b=>x*MAP_SCALE>b.x-40&&x*MAP_SCALE<b.x+b.w+40&&y*MAP_SCALE>b.y-42&&y*MAP_SCALE<b.y+b.h+38)||Math.abs(x-(615+Math.sin(y*.009)*25))<62||alpha[(Math.floor(y)*960+Math.floor(x))*4+3])continue;
  if(i%17===0){const height=22+rnd()*9;r('#426f42',x,y-height,3,height);poly('#608e46',[[x+2,y-8],[x+14,y-15],[x+12,y-8]]);poly('#7ba653',[[x,y-14],[x-11,y-20],[x-9,y-11]]);for(let k=0;k<8;k++){const a=k*Math.PI/4;r(k%2?'#ebbe55':'#f6d16a',x+Math.cos(a)*7-3,y-height+Math.sin(a)*7-3,6,6);}r('#705332',x-4,y-height-4,9,9);r('#b58a43',x-2,y-height-3,4,2);}
  else for(let j=0;j<3;j++){const xx=x+j*4,yy=y+j%2*3;r('#518342',xx,yy-5,1,6);const color=['#f0d492','#dda5bc','#e8dfbb','#a6c2df','#d49479'][i%5];r(color,xx-2,yy-8,5,3);r(color,xx-1,yy-9,3,5);r('#bd9759',xx,yy-7,1,1);}
 }
 // Reeds and pebble shallows punctuate the banks without narrowing bridges.
 for(let y=115;y<680;y+=38){if([278,381,660].some(v=>Math.abs(y-v)<30))continue;const x=580+Math.sin(y*.009)*25;for(let j=0;j<3;j++){r('#47764f',x-13+j*3,y-7+j,1,12);r('#abac6a',x-14+j*3,y-8+j,2,4);}r('#94ac9a',x+61,y+4,5,3);r('#bed1b0',x+62,y+4,2,1);}
 g.restore();buildings.forEach(b=>drawBuilding(g,b));return base;
}
