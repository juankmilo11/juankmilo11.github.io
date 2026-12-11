/* An original pixel cube, with compositor-only hops and no simulation loop. */
(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const FIRST=[10000,18000],BETWEEN=[25000,45000];
  let launched=false,appOpen=false,suspended=false,timer=0,animation=null,cube=null,runs=0,nextAt=0;
  function available(){return launched&&!appOpen&&!suspended&&!document.hidden&&!reduced.matches;}
  function plan(first=false){
    clearTimeout(timer);timer=0;if(!available())return;
    const range=first?FIRST:BETWEEN,delay=range[0]+Math.random()*(range[1]-range[0]);
    nextAt=performance.now()+delay;timer=setTimeout(cross,delay);
  }
  function cross(){
    timer=0;if(!available()||animation)return;
    cube=document.createElement('div');cube.className='pixel-runner';cube.setAttribute('aria-hidden','true');
    cube.innerHTML='<svg viewBox="0 0 24 24" shape-rendering="crispEdges"><path fill="#0a1738" d="M0 0h24v24H0z"/><path fill="#baff36" d="M2 2h20v20H2z"/><path fill="#5eda31" d="M2 17h20v5H2z"/><path fill="#142644" d="M5 5h5v6H5zm9 0h5v6h-5zM5 15h14v4H5z"/><path fill="#efffc4" d="M3 3h18v2H5v15H3z"/></svg>';
    document.body.append(cube);runs++;
    const right=Math.random()>.5,start=right?-40:innerWidth+40,end=right?innerWidth+40:-40;
    const hops=5+Math.floor(Math.random()*4),frames=[],duration=Math.max(7000,Math.min(13000,innerWidth*9));
    const transform=(t,y,angle)=>`translate3d(${start+(end-start)*t}px,${-y}px,0) rotate(${angle}deg)`;
    for(let i=0;i<hops;i++){
      const height=18+Math.random()*45,rotation=(right?1:-1)*i*90;
      const from=i/hops,to=(i+1)/hops;
      frames.push({offset:from,transform:transform(from,0,rotation),easing:'cubic-bezier(.2,.6,.4,1)'});
      frames.push({offset:from+.42/hops,transform:transform(from+.42/hops,height,rotation+(right?45:-45)),easing:'cubic-bezier(.5,0,.8,.4)'});
      frames.push({offset:from+.84/hops,transform:transform(from+.84/hops,0,rotation+(right?90:-90)),easing:'linear'});
      if(i===hops-1)frames.push({offset:to,transform:transform(to,0,rotation+(right?90:-90))});
    }
    animation=cube.animate(frames,{duration,fill:'none'});
    const own=animation;
    own.finished.then(()=>{if(animation!==own)return;cube.remove();cube=null;animation=null;plan();},()=>{});
  }
  function pause(){clearTimeout(timer);timer=0;animation?.pause();}
  function resume(){if(!available())return;if(animation)animation.play();else plan();}
  window.addEventListener('jk:launch',()=>{launched=true;plan(true);});
  window.addEventListener('jk:app-focus',event=>{appOpen=Boolean(event.detail?.open);if(appOpen)pause();else resume();});
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
  reduced.addEventListener('change',()=>{if(reduced.matches){pause();if(cube)cube.hidden=true;}else{if(cube)cube.hidden=false;resume();}});
  window.addEventListener('pagehide',()=>{suspended=true;pause();});
  window.addEventListener('pageshow',event=>{suspended=false;if(event.persisted)resume();});
  window.JKPixelRunner=Object.freeze({snapshot:()=>({active:Boolean(animation),runs,maxRunners:1,paused:animation?.playState==='paused',nextIn:timer?Math.max(0,nextAt-performance.now()):null})});
})();
