/* A bounded damped spring chain. It sleeps after the light has faded. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.JKKineticTrail=api;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 'use strict';
 function createState(x,y,count=15){return Array.from({length:count},()=>({x,y,vx:0,vy:0}));}
 function step(points,target,dt){
  const parts=Math.max(1,Math.ceil(Math.min(.08,Math.max(0,dt))*120)),h=Math.min(.08,Math.max(0,dt))/parts;
  for(let n=0;n<parts;n++)for(let i=0;i<points.length;i++){const p=points[i],head=i?points[i-1]:target,k=150/(1+i*.045),d=21;
   p.vx+=(k*(head.x-p.x)-d*p.vx)*h;p.vy+=(k*(head.y-p.y)-d*p.vy)*h;p.x+=p.vx*h;p.y+=p.vy*h;}
  return points;
 }
 function mount({className='kinetic-trail',color='#ffe078',enabled=()=>true}={}){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('class',className);svg.setAttribute('aria-hidden','true');
  Object.assign(svg.style,{position:'fixed',inset:'0',width:'100%',height:'100%',overflow:'visible',pointerEvents:'none',zIndex:'8990',opacity:'0'});
  const paths=[6,1.5].map((width,i)=>{const p=document.createElementNS(ns,'path');p.setAttribute('fill','none');p.setAttribute('stroke',i?'#fff2b1':color);p.setAttribute('stroke-width',String(width));p.setAttribute('stroke-linecap','round');p.style.opacity=i?'.78':'.2';if(!i)p.style.filter='blur(3px)';svg.append(p);return p;});document.body.append(svg);
  let points=null,target=null,last=0,frame=0,age=0,painted=0,alive=true;
  function hide(){cancelAnimationFrame(frame);frame=0;last=0;points=target=null;svg.style.opacity='0';}
  function tick(now){frame=0;if(!alive||!enabled()||document.hidden)return hide();age+=Math.min(80,now-(last||now-16));const opacity=Math.max(0,1-Math.max(0,age-100)/650);if(!opacity)return hide();
   step(points,target,Math.min(.06,(now-(last||now-16))/1000));last=now;
   let d=`M${target.x.toFixed(2)} ${target.y.toFixed(2)}`;
   for(let i=0;i<points.length-1;i++){const p=points[i],q=points[i+1];d+=` Q${p.x.toFixed(2)} ${p.y.toFixed(2)} ${((p.x+q.x)/2).toFixed(2)} ${((p.y+q.y)/2).toFixed(2)}`;}
   paths.forEach(p=>p.setAttribute('d',d));svg.style.opacity=String(opacity);painted++;frame=requestAnimationFrame(tick);
  }
  function push(x,y){if(!alive||!enabled())return hide();if(!points||Math.hypot(x-target.x,y-target.y)>innerWidth*.8)points=createState(x,y);target={x,y};age=0;if(!frame)frame=requestAnimationFrame(tick);}
  const onHide=()=>hide();document.addEventListener('visibilitychange',onHide);window.addEventListener('blur',onHide);window.addEventListener('resize',onHide);window.addEventListener('pagehide',onHide);
  return{push,hide,snapshot:()=>({active:Boolean(frame),points:points?.length||0,painted}),dispose(){alive=false;hide();svg.remove();document.removeEventListener('visibilitychange',onHide);for(const e of['blur','resize','pagehide'])window.removeEventListener(e,onHide);}};
 }
 return{createState,step,mount};
});
