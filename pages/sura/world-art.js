import {buildings,MAP_SCALE} from './data.js';
import {drawBuilding} from './building-art.js';
export {drawBuildingLight} from './building-art.js';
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
 buildings.forEach(b=>drawBuilding(g,b));
 return base;
}
