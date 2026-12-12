/* Damped Verlet strings and elastic latex necks; no renderer or extra timer. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.JKBalloonStrings=api;
})(typeof globalThis!=='undefined'?globalThis:this,()=>{
  'use strict';
  const SEGMENTS=8,STEP=1/120;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function create(x,y,r){
    const length=.8*clamp(r*1.14,24,68);
    return {length,remainder:0,x,y,motion:0,points:Array.from({length:SEGMENTS+1},(_,i)=>({x,y:y+i*length/SEGMENTS,px:x,py:y+i*length/SEGMENTS}))};
  }
  function advance(rope,x,y,r,dt,vx=0,vy=0){
    const length=.8*clamp(r*1.14,24,68);
    if(Math.hypot(x-rope.x,y-rope.y)>Math.max(180,length*4)||Math.abs(length-rope.length)>8){Object.assign(rope,create(x,y,r));return 0;}
    const startX=rope.x,startY=rope.y,anchorMove=Math.hypot(x-startX,y-startY);
    rope.length=length;rope.remainder+=clamp(dt,0,.05);
    const steps=Math.min(6,Math.floor((rope.remainder+1e-9)/STEP));
    let motion=anchorMove;
    for(let step=0;step<steps;step++){
      const ax=startX+(x-startX)*(step+1)/steps,ay=startY+(y-startY)*(step+1)/steps;
      for(const p of rope.points){p.sx=p.x;p.sy=p.y;}
      for(let i=1;i<rope.points.length;i++){
        const p=rope.points[i],dx=(p.x-p.px)*.977,dy=(p.y-p.py)*.977;
        p.px=p.x;p.py=p.y;
        p.x+=dx+clamp(-vx*.28,-85,85)*STEP*STEP;
        p.y+=dy+(72+clamp(-vy*.1,-35,35))*STEP*STEP;
      }
      const root=rope.points[0];root.x=root.px=ax;root.y=root.py=ay;
      for(let pass=0;pass<6;pass++)for(let i=1;i<rope.points.length;i++){
        const a=rope.points[i-1],b=rope.points[i],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1;
        const error=(d-length/SEGMENTS)/d;
        if(i===1){b.x-=dx*error;b.y-=dy*error;}
        else{a.x+=dx*error*.5;a.y+=dy*error*.5;b.x-=dx*error*.5;b.y-=dy*error*.5;}
      }
      for(let i=1;i<rope.points.length;i++){const p=rope.points[i];motion=Math.max(motion,Math.hypot(p.x-p.sx,p.y-p.sy));}
      rope.remainder-=STEP;
    }
    rope.x=x;rope.y=y;rope.motion=motion;
    return motion;
  }
  function createNeck(){return {bend:0,bendV:0,stretch:0,stretchV:0,twist:0,twistV:0,vx:0,vy:0,motion:0};}
  function advanceNeck(neck,dt,vx=0,vy=0,pullX=0){
    if(!dt){Object.assign(neck,createNeck(),{vx,vy});return neck;}
    const elapsed=clamp(dt,1/240,.05),ax=clamp((vx-neck.vx)/elapsed,-2500,2500);
    const targets={bend:clamp(-vx/110-ax/3500+pullX*.42,-1.9,1.9),stretch:clamp(-vy/850+Math.abs(pullX)*.05,-.18,.32),twist:clamp(vx/460+pullX*.22,-.7,.7)};
    const steps=Math.ceil(elapsed/STEP),h=elapsed/steps;
    for(let i=0;i<steps;i++)for(const key of ['bend','stretch','twist']){
      const velocity=key+'V',stiffness=key==='stretch'?105:70,damping=key==='stretch'?16:11;
      neck[velocity]+=((targets[key]-neck[key])*stiffness-neck[velocity]*damping)*h;
      neck[key]+=neck[velocity]*h;
    }
    neck.bend=clamp(neck.bend,-2.25,2.25);neck.stretch=clamp(neck.stretch,-.24,.38);neck.twist=clamp(neck.twist,-.8,.8);
    neck.vx=vx;neck.vy=vy;
    neck.motion=Math.max(...['bend','stretch','twist'].map(k=>Math.abs(neck[k+'V'])+Math.abs(targets[k]-neck[k])*5));
    return neck;
  }
  return {SEGMENTS,STEP,create,advance,createNeck,advanceNeck};
});
