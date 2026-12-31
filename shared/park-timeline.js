// Authored event sequence: one activity, a brief breath, then the next.
export const ACTIVITIES=Object.freeze([
 ['family',23],['bicycle',14],['pigeon',11],['car',15],['park-enter',20],
 ['motorcycle',12],['smoke',13],['cat',18],['plane',17],['couple',24],
 ['park-exit',20],['friends',22],['pigeon',12],['car',16]
].map(([kind,duration],i)=>Object.freeze({kind,duration,gap:.65+(i%3)*.15})));
const length=ACTIVITIES.reduce((n,e)=>n+e.duration+e.gap,0);
export const CRUISE_SPEED=Object.freeze({family:1.05,couple:.98,friends:1.10,'park-enter':.95,'park-exit':.95,bicycle:2.8,car:3.1,motorcycle:3.8,cat:.65,pigeon:7,plane:12});
// Distances come from the real camera and route, so a phone does not turn a
// cyclist into slow motion and a wide monitor does not accelerate a pedestrian.
export function planForDistances(distances){
 return Object.freeze(ACTIVITIES.map(e=>Object.freeze({...e,duration:e.kind==='smoke'?e.duration:Math.max(4.8,Math.min(100,(distances[e.kind]||e.duration*CRUISE_SPEED[e.kind])/CRUISE_SPEED[e.kind]+(e.kind==='pigeon'?2.4:0)))})));
}
export function planLength(plan=ACTIVITIES){return plan.reduce((n,e)=>n+e.duration+e.gap,0);}
export function activityAt(seconds,plan=ACTIVITIES){
 if(seconds<.55)return null;
 const length=planLength(plan),elapsed=seconds-.55,cycle=Math.floor(elapsed/length);let t=elapsed-cycle*length;
 for(let i=0;i<plan.length;i++){const e=plan[i];if(t<e.duration)return{...e,index:i,cycle,age:t,u:t/e.duration,direction:(i+cycle)%3===1?-1:1};t-=e.duration;if(t<e.gap)return null;t-=e.gap;}
 return null;
}
export function retimeActivity(seconds,previous,next){
 if(seconds<.55)return seconds;
 const oldLength=planLength(previous),cycle=Math.floor((seconds-.55)/oldLength);let t=seconds-.55-cycle*oldLength,base=.55+cycle*planLength(next);
 for(let i=0;i<previous.length;i++){const a=previous[i],b=next[i];if(t<a.duration)return base+t/a.duration*b.duration;t-=a.duration;if(t<a.gap)return base+b.duration+t/a.gap*b.gap;t-=a.gap;base+=b.duration+b.gap;}
 return base;
}
export function dawnAt(seconds,reduced=false){const u=Math.max(0,Math.min(1,seconds/(reduced?1.2:16)));return Math.max(0,Math.min(1,u*u*u*(10+u*(-15+6*u))));}
export function lampAt(time,day,index=0){
 const night=1-Math.max(0,Math.min(1,(day-.38-index*.03)/.34));
 const flicker=(t,c,w)=>Math.exp(-(((t-c)/w)**2));
 const fault=.32*flicker(time%11,2.2+index*.4,.14)+.45*flicker(time%11,6.8-index*.2,.10)+.22*flicker(time%11,7.15,.16);
 return Math.max(0,night*(.94+.035*Math.sin(time*2.1+index)-fault));
}
export const TIMELINE_SECONDS=length;
