// Authored event sequence: one activity, a brief breath, then the next.
export const ACTIVITIES=Object.freeze([
 ['family',23],['bicycle',14],['pigeon',11],['car',15],['park-enter',20],
 ['motorcycle',12],['smoke',13],['cat',18],['plane',17],['couple',24],
 ['park-exit',20],['friends',22],['pigeon',12],['car',16]
].map(([kind,duration],i)=>Object.freeze({kind,duration,gap:.65+(i%3)*.15})));
const length=ACTIVITIES.reduce((n,e)=>n+e.duration+e.gap,0);
export function activityAt(seconds){
 if(seconds<.55)return null;
 const elapsed=seconds-.55,cycle=Math.floor(elapsed/length);let t=elapsed-cycle*length;
 for(let i=0;i<ACTIVITIES.length;i++){const e=ACTIVITIES[i];if(t<e.duration)return{...e,index:i,cycle,age:t,u:t/e.duration,direction:(i+cycle)%3===1?-1:1};t-=e.duration;if(t<e.gap)return null;t-=e.gap;}
 return null;
}
export function dawnAt(seconds,reduced=false){const u=Math.max(0,Math.min(1,seconds/(reduced?1.2:16)));return Math.max(0,Math.min(1,u*u*u*(10+u*(-15+6*u))));}
export function lampAt(time,day,index=0){
 const night=1-Math.max(0,Math.min(1,(day-.38-index*.03)/.34));
 const flicker=(t,c,w)=>Math.exp(-(((t-c)/w)**2));
 const fault=.32*flicker(time%11,2.2+index*.4,.14)+.45*flicker(time%11,6.8-index*.2,.10)+.22*flicker(time%11,7.15,.16);
 return Math.max(0,night*(.94+.035*Math.sin(time*2.1+index)-fault));
}
export const TIMELINE_SECONDS=length;
