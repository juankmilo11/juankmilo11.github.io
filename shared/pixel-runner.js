/* An original pixel cube, with compositor-only hops and no simulation loop. */
(() => {
  'use strict';
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const FIRST=[10000,18000],BETWEEN=[25000,45000];
  let tracks=[];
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
    cube.innerHTML='<span class="runner-shadow"></span><span class="runner-hop"><svg viewBox="0 0 24 24" shape-rendering="crispEdges"><path fill="#0a1738" d="M0 0h24v24H0z"/><path fill="#baff36" d="M2 2h20v20H2z"/><path fill="#5eda31" d="M2 17h20v5H2z"/><path fill="#142644" d="M5 5h5v6H5zm9 0h5v6h-5zM5 15h14v4H5z"/><path fill="#efffc4" d="M3 3h18v2H5v15H3z"/></svg></span>';
    document.body.append(cube);runs++;
    const right=Math.random()>.5,start=right?-40:innerWidth+40,end=right?innerWidth+40:-40;
    const distance=Math.abs(end-start),duration=Math.max(4500,Math.min(13000,distance/(110+Math.random()*25)*1000));
    const hops=Math.max(4,Math.min(12,Math.round(distance/120))),frames=[],shadows=[];
    let rotation=0;
    for(let i=0;i<hops;i++){
      const height=24+Math.random()*34,flight=.64+Math.random()*.14,from=i/hops;
      // Sample a ballistic arc. The independent outer track keeps X velocity
      // constant through take-off, apex and landing instead of easing X and Y together.
      for(let sample=0;sample<=24;sample++){
        const t=sample/24,offset=from+t*flight/hops;
        frames.push({offset,transform:`translate3d(0,${-4*height*t*(1-t)}px,0) rotate(${rotation+(right?90:-90)*t}deg)`});
      }
      rotation+=right?90:-90;
      frames.push({offset:(i+1)/hops,transform:`translate3d(0,0,0) rotate(${rotation}deg)`});
      shadows.push({offset:from,transform:'scaleX(1)',opacity:.35},
        {offset:from+flight*.5/hops,transform:'scaleX(.45)',opacity:.12},
        {offset:from+flight/hops,transform:'scaleX(1)',opacity:.35});
    }
    shadows.push({offset:1,transform:'scaleX(1)',opacity:.35});
    const options={duration,easing:'linear',fill:'both'};
    animation=cube.animate([{transform:`translate3d(${start}px,0,0)`},{transform:`translate3d(${end}px,0,0)`}],options);
    tracks=[animation,cube.querySelector('.runner-hop').animate(frames,options),cube.querySelector('.runner-shadow').animate(shadows,options)];
    const own=animation;
    own.finished.then(()=>{if(animation!==own)return;tracks.forEach(track=>track.cancel());tracks=[];cube.remove();cube=null;animation=null;plan();},()=>{});
  }
  function pause(){clearTimeout(timer);timer=0;tracks.forEach(track=>track.pause());}
  function resume(){if(!available())return;if(animation)tracks.forEach(track=>track.play());else plan();}
  window.addEventListener('jk:launch',()=>{launched=true;plan(true);});
  window.addEventListener('jk:app-focus',event=>{appOpen=Boolean(event.detail?.open);if(appOpen)pause();else resume();});
  document.addEventListener('visibilitychange',()=>document.hidden?pause():resume());
  reduced.addEventListener('change',()=>{if(reduced.matches){pause();if(cube)cube.hidden=true;}else{if(cube)cube.hidden=false;resume();}});
  window.addEventListener('pagehide',()=>{suspended=true;pause();});
  window.addEventListener('pageshow',event=>{suspended=false;if(event.persisted)resume();});
  window.JKPixelRunner=Object.freeze({snapshot:()=>({active:Boolean(animation),runs,maxRunners:1,motion:'linear-cruise-ballistic-hops',activeTracks:tracks.length,paused:animation?.playState==='paused',nextIn:timer?Math.max(0,nextAt-performance.now()):null})});
})();
