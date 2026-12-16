export const TAU=Math.PI*2;
export const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
export const mix=(a,b,t)=>a+(b-a)*t;
export function wrap(v,n){return(v%n+n)%n}
export function shortestTarget(cursor,index,count){return cursor+((index-wrap(cursor,count)+count*1.5)%count-count*.5)}
export function carouselPose(d,mobile=false){
 const near=1-smooth(Math.abs(d));
 return{x:d*(mobile?1.08:1.9),y:.1+Math.sin(d*.65)*.18,z:-(Math.abs(d)**1.4)*.55,rx:-.06,ry:-.16+d*.22,rz:-.075+d*.075,s:.84+near*.34};
}
// A single foreground bottle unfolds into the regular carousel. End poses are
// exact, including the photographic fallback; this never runs at the loop seam.
export function arrivalPose(base,d,progress){
 const p=clamp(progress),near=1-smooth(Math.abs(d)/.85),settle=smooth((p-.16)/.84),reveal=smooth((p-.22-Math.min(2,Math.abs(d))*.055)/.60);
 const hero={...base,x:0,y:.02,z:.2,rx:-.025,ry:-.48,rz:-.11,s:1.22},pose={};
 for(const k of Object.keys(base))pose[k]=mix(base[k],hero[k],near*(1-settle));
 if(near<.001){pose.x*=mix(1.35,1,reveal);pose.z-=3*(1-reveal);pose.s*=reveal;}
 return{pose,visible:near>.001||reveal>.005};
}
const desktop=[
 [0,{x:0,y:.1,z:0,rx:-.06,ry:-.16,rz:-.075,s:1.18}],
 [.12,{x:0,y:.1,z:0,rx:-.06,ry:-.16,rz:-.075,s:1.18}],
 [.29,{x:-1.35,y:.05,z:.1,rx:.04,ry:-.42,rz:-.10,s:1.23}],
 [.47,{x:-1.35,y:.05,z:.1,rx:.05,ry:1.0,rz:-.07,s:1.23}],
 [.62,{x:1.35,y:.08,z:.15,rx:-.13,ry:3.2,rz:.10,s:1.18}],
 [.78,{x:1.35,y:.1,z:0,rx:-.07,ry:5.4,rz:.05,s:1.18}],
 [.86,{x:.65,y:.1,z:-.9,rx:-.04,ry:6.1,rz:.02,s:1.02}],
 [1,{x:0,y:.1,z:0,rx:-.06,ry:TAU-.16,rz:-.075,s:1.18}]
];
const mobileKeys=desktop.map(([p,v])=>[p,{...v,x:p>.12&&p<1?0:v.x,y:p>.12&&p<.86?.62:v.y,s:p>.12&&p<.86?.94:v.s,z:p>.12&&p<.86?-.2:v.z}]);
export function focusPose(progress,mobile=false,reduced=false){
 const p=clamp(progress),keys=mobile?mobileKeys:desktop;let next=keys.findIndex(([t])=>t>=p);if(next<1)next=1;
 const[a,A]=keys[next-1],[b,B]=keys[next],t=smooth((p-a)/(b-a));const pose={};for(const k of Object.keys(A))pose[k]=mix(A[k],B[k],t);
 if(reduced){pose.rx=0;pose.ry=-.12;pose.rz=0;}
 return pose;
}
export function journeyWeight(progress){return smooth((progress-.10)/.16)*(1-smooth((progress-.78)/.16))}
export function poseFor(distance,progress,mobile=false,reduced=false){
 const base=carouselPose(distance,mobile),focus=focusPose(progress,mobile,reduced),w=journeyWeight(progress),selected=1-smooth(Math.abs(distance)/.85),pose={};
 const departed={...base,x:base.x*(1+w*2.3*(1-selected)),y:base.y+w*.45*(1-selected),z:base.z-w*12*(1-selected),s:base.s*(1-w*.55*(1-selected)),ry:base.ry+w*.7};
 for(const k of Object.keys(base))pose[k]=mix(departed[k],focus[k],w*selected);
 pose.ry=mix(departed.ry,focus.ry,selected*smooth(progress/.10));
 // One complete turn is optically identical; both seam endpoints are equal.
 if(progress>=1&&selected>.999)pose.ry=base.ry;
 return pose;
}
