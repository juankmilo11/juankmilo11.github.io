import {buildings,MAP_SCALE} from './data.js';
import {fixtureBlocked,plazaBlocked} from './city-layout.js';
export const WORLD={width:960*MAP_SCALE,height:720*MAP_SCALE};
export const SPAWN={x:502*MAP_SCALE,y:407*MAP_SCALE};
export const riverX=y=>580*MAP_SCALE+Math.sin(y*.009/MAP_SCALE)*25*MAP_SCALE;
export const doorOf=b=>({x:b.x+b.w/2,y:b.y+b.h+18});
export function clearSegment(a,b,isBlocked=blocked){const steps=Math.ceil(Math.hypot(a.x-b.x,a.y-b.y)/2);for(let i=1;i<=steps;i++){const t=i/steps;if(isBlocked(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t))return false;}return true;}
export function blocked(x,y){
 if(x<40*MAP_SCALE||x>920*MAP_SCALE||y<85*MAP_SCALE||y>687*MAP_SCALE)return true;
 return fixtureBlocked(x,y)||plazaBlocked(x,y)||buildings.some(b=>b.id!=='park'&&x>b.x-5&&x<b.x+b.w+5&&y>b.y+12&&y<b.y+b.h+5)||Math.abs(x-riverX(y)-35*MAP_SCALE)<38*MAP_SCALE&&!([278,381,660].some(v=>Math.abs(y-v*MAP_SCALE)<19*MAP_SCALE));
}
// Small A* grid. Only computed for a click, never on each animation frame.
export function findPath(from,to,isBlocked=blocked,{width=WORLD.width,height=WORLD.height,step=8}={}){
 const cols=Math.ceil(width/step),rows=Math.ceil(height/step),snap=p=>({x:Math.round(p.x/step),y:Math.round(p.y/step)}),end=snap(to),key=p=>p.y*cols+p.x;
 let start=snap(from);
 if(isBlocked(start.x*step,start.y*step)||!clearSegment(from,{x:start.x*step,y:start.y*step},isBlocked)){const candidates=[];for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const p={x:start.x+dx,y:start.y+dy},q={x:p.x*step,y:p.y*step};if(!isBlocked(q.x,q.y)&&clearSegment(from,q,isBlocked))candidates.push(p);}candidates.sort((a,b)=>Math.hypot(a.x*step-from.x,a.y*step-from.y)-Math.hypot(b.x*step-from.x,b.y*step-from.y));if(!candidates.length)return [];start=candidates[0];}
 if(isBlocked(end.x*step,end.y*step))return [];
 const initial=key(start),goal=key(end),open=[{...start,f:0,g:0}],cost=new Map([[initial,0]]),came=new Map(),closed=new Set();let visits=0;
 while(open.length&&visits++<30000){let best=0;for(let i=1;i<open.length;i++)if(open[i].f<open[best].f)best=i;const p=open.splice(best,1)[0],id=key(p);if(closed.has(id))continue;if(id===goal){const path=[{x:p.x*step,y:p.y*step}];let n=id;while(came.has(n)){n=came.get(n);if(n!==initial)path.unshift({x:(n%cols)*step,y:Math.floor(n/cols)*step});}path.unshift({x:start.x*step,y:start.y*step});return path;}closed.add(id);
 for(const [dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const q={x:p.x+dx,y:p.y+dy};if(q.x<0||q.y<0||q.x>=cols||q.y>=rows||isBlocked(q.x*step,q.y*step))continue;const nid=key(q),g=p.g+1;if(g>=(cost.get(nid)??Infinity))continue;cost.set(nid,g);came.set(nid,id);open.push({...q,g,f:g+Math.abs(q.x-end.x)+Math.abs(q.y-end.y)});}}
 return [];
}
export function approachPath(from,target,range=32,isBlocked=blocked,bounds=WORLD){
 const candidates=[];for(const radius of[40,32,24,16,0])for(let i=0;i<(radius?8:1);i++){const angle=i*Math.PI/4,p={x:Math.round((target.x+Math.cos(angle)*radius)/8)*8,y:Math.round((target.y+Math.sin(angle)*radius)/8)*8};if(Math.hypot(p.x-target.x,p.y-target.y)<=range-3&&!isBlocked(p.x,p.y))candidates.push(p);}
 candidates.sort((a,b)=>Math.hypot(a.x-from.x,a.y-from.y)-Math.hypot(b.x-from.x,b.y-from.y));for(const p of candidates){const path=findPath(from,p,isBlocked,bounds);if(path.length)return path;}return [];
}
