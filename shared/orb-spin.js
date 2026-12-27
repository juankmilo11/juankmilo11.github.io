/* Bounded angular inertia for the existing spherical meshes; no extra renderer. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.JKOrbSpin=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 const finite=(v,f=0)=>Number.isFinite(v)?v:f;
 function create(seed=0){return{seed,q:[0,0,0,1],w:[.025,.07+seed*.004,.018],lastX:null,lastY:null,grabX:0,grabY:0};}
 function cap(s){const n=Math.hypot(...s.w);if(n>5)s.w=s.w.map(v=>v*5/n);}
 function drag(s,dx,dy,dt,r,mass=1){
  dt=Math.max(.008,Math.min(.05,finite(dt,.016)));r=Math.max(1,finite(r,1));
  const weight=1/Math.sqrt(Math.max(1,finite(mass,1)));
  s.w=[finite(dy)/r/dt*.8*weight,finite(dx)/r/dt*.8*weight,-(s.grabX*finite(dy)-s.grabY*finite(dx))/r/dt*.5*weight];s.inputPending=true;cap(s);
 }
 function step(s,b,dt,reduced=false){
  dt=Math.max(0,Math.min(.25,finite(dt)));const x=finite(b.x),y=finite(b.y),r=Math.max(1,finite(b.r,1));
  if(reduced){s.lastX=x;s.lastY=y;return s;}
  const weight=1/Math.sqrt(Math.max(1,finite(b.mass,1)));
  if(s.inputPending){s.inputPending=false;}
  else if(s.manual){const decay=Math.exp(-dt*1.05);s.w=s.w.map(v=>v*decay);if(Math.hypot(...s.w)<.025){s.w=[0,0,0];s.manual=false;}}
  else if(b.held&&s.lastX!==null&&dt){const dx=x-s.lastX,dy=y-s.lastY;s.w=[dy/r/dt*.8*weight,dx/r/dt*.8*weight,-(s.grabX*dy-s.grabY*dx)/r/dt*.5*weight];}
  else {const decay=Math.exp(-dt*.32),target=b.orbital?[.025,.07+(s.seed||0)*.004,.018]:[finite(b.vy)/r*.12,.07+finite(b.vx)/r*.12,.018];s.w=s.w.map((v,i)=>finite(v)*decay+target[i]*(1-decay));}
  s.lastX=x;s.lastY=y;cap(s);
  const speed=Math.hypot(...s.w),a=speed*dt/2;
  if(speed&&dt){const k=Math.sin(a)/speed,[x,y,z]=s.w.map(v=>v*k),w=Math.cos(a),[qx,qy,qz,qw]=s.q;
   s.q=[w*qx+x*qw+y*qz-z*qy,w*qy-x*qz+y*qw+z*qx,w*qz+x*qy-y*qx+z*qw,w*qw-x*qx-y*qy-z*qz];
   const length=Math.hypot(...s.q);s.q=s.q.map(v=>v/length);
  }return s;
 }
 function impact(s,b,n){const r=Math.max(1,finite(b.r,1)),vx=finite(b.vx),vy=finite(b.vy),weight=1/Math.sqrt(Math.max(1,finite(b.mass,1))),speed=Math.abs(finite(n.x)*vy-finite(n.y)*vx);
  s.w[0]+=-finite(n.y)*speed/r*.07*weight;s.w[1]+=finite(n.x)*speed/r*.07*weight;s.w[2]-=(finite(n.x)*vy-finite(n.y)*vx)/r*.14*weight;cap(s);
 }
 function rotate(s,dx,dy,dt,r){
  const previous=[...s.w];drag(s,dx,dy,dt,r,1);
  const blend=1-Math.exp(-Math.max(.008,Math.min(.05,finite(dt,.016)))/.035);
  s.w=s.w.map((v,i)=>previous[i]+(v-previous[i])*blend);s.manual=true;cap(s);
 }
 return{create,step,impact,drag,rotate};
});
