import {MAP_SCALE,buildings} from './data.js';
const S=MAP_SCALE;
export const streetFurniture=[
 ...[[384,264],[515,454],[99,335],[711,312],[326,560],[718,536]].map(([x,y],i)=>({id:'bench-'+i,type:'bench',x:x*S,y:y*S,w:38,h:10})),
 ...[[245,247],[540,259],[697,354],[447,394],[83,637],[806,636],[229,384],[703,649]].map(([x,y],i)=>({id:'lamp-'+i,type:'lamp',x:x*S,y:y*S,w:8,h:7})),
 {id:'notice',type:'notice',x:390*S,y:611*S,w:28,h:8},
 {id:'flower-cart',type:'flowers',x:338*S,y:196*S,w:27,h:13},
 {id:'bin-1',type:'bin',x:533*S,y:404*S,w:11,h:11},
 {id:'bin-2',type:'bin',x:720*S,y:310*S,w:11,h:11}
];
export const fixtureBlocked=(x,y)=>streetFurniture.some(p=>x>p.x-p.w/2-3&&x<p.x+p.w/2+3&&y>p.y-p.h-3&&y<p.y+4);
const plaza=buildings.find(b=>b.id==='park');
export const plazaBlocked=(x,y)=>(x>plaza.x+plaza.w/2-34&&x<plaza.x+plaza.w/2+34&&y>plaza.y+51&&y<plaza.y+95)||[plaza.x+14,plaza.x+plaza.w-44].some(xx=>x>xx-3&&x<xx+33&&y>plaza.y+65&&y<plaza.y+85);
export const BICYCLE_START={x:plaza.x+plaza.w*.72,y:plaza.y+plaza.h+24};
export const movementSpeed=(riding,automatic=false,running=false)=>riding?(automatic?174:156):(automatic?126:running?145:100);

export const SCOOTER_START={x:410,y:618};
export const SKATEBOARD_START={x:1096,y:822};
