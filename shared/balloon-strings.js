/* Short, damped Verlet strings. Shared with tests; no renderer or extra timer. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.JKBalloonStrings=api;
})(typeof globalThis!=='undefined'?globalThis:this,()=>{
  'use strict';
  const SEGMENTS=8,STEP=1/120;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  function create(x,y,r){
    const length=clamp(r*1.14,24,68);
    return {length,remainder:0,x,y,motion:0,points:Array.from({length:SEGMENTS+1},(_,i)=>({x,y:y+i*length/SEGMENTS,px:x,py:y+i*length/SEGMENTS}))};
  }
  function advance(rope,x,y,r,dt,vx=0,vy=0){
    const length=clamp(r*1.14,24,68);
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
  return {SEGMENTS,STEP,create,advance};
});
