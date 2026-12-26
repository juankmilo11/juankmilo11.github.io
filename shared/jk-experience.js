/* A finite dimensional graffiti reveal and a small brush-painted light-kanji cursor. */
(() => {
  'use strict';
  const intro=document.querySelector('.jk-intro');
  const areas=[...document.querySelectorAll('.pagina,.redes,.footer,.ship-joystick')];
  const dot=document.querySelector('.cursor-dot');
  const finePointer=matchMedia('(hover:hover) and (pointer:fine)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(intro){
    const tag=new URL('assets/juanka-tag.png',document.currentScript?.src||new URL('shared/jk-experience.js',document.baseURI)).href;
    intro.classList.add('intro-cinematic','intro-graffiti');
    intro.classList.toggle('intro-paused',document.hidden);
    const layers=matchMedia('(max-width:600px)').matches?8:12;
    const chunks=Array.from({length:45},(_,i)=>{const col=i%9,row=Math.floor(i/9),height=1+Math.round(2*(Math.sin(col*.8)+Math.cos(row*1.3)+2));return `<i style="--col:${col};--row:${row};--rise:${height};--chunk-delay:${Math.hypot(col-4,row-2)*.12}s"></i>`;}).join('');
    intro.innerHTML=`<div class="intro-world" aria-hidden="true">${chunks}</div><div class="tag-intro-panorama" aria-hidden="true"></div><div class="tag-intro-halo" aria-hidden="true"></div><div class="tag-intro-perspective" aria-hidden="true"><div class="tag-intro-sculpture">${Array.from({length:layers},(_,i)=>`<span class="tag-intro-layer" style="--depth:${i}"></span>`).join('')}<img class="tag-intro-face" src="${tag}" alt="" decoding="sync"><span class="tag-intro-glass"></span><div class="tag-intro-light"></div></div><div class="tag-intro-reflection"></div><div class="tag-intro-shadow"></div></div><div class="tag-intro-dust" aria-hidden="true">${Array.from({length:7},(_,i)=>`<i style="--dust:${i}"></i>`).join('')}</div><div class="intro-progress"><progress max="100" value="0" aria-label="Recursos de JUANKA"></progress><span>0%</span></div>`;
  }
  let enteredAt=null,interactive=false;
  function lock(){interactive=false;areas.forEach(area=>{area.inert=true;});document.body.classList.remove('jk-interactive');}
  window.addEventListener('jk:orbs-lock',lock);
  window.addEventListener('jk:orbits-ready',()=>{interactive=true;areas.forEach(area=>{area.inert=false;});document.body.classList.add('jk-interactive');});
  let ready=false,fontsReady=!document.fonts,done=false,poll=0,closed=false;
  const started=performance.now();
  const focusMilliseconds=0;
  const closingMilliseconds=reduced.matches?150:900;
  const minimumPresentation=(reduced.matches?650:4600)+focusMilliseconds;
  let closingTimer=0;
  areas.forEach(area=>{area.inert=true;});
  document.fonts?.ready.then(()=>{fontsReady=true;});
  let progress=0;
  function depthReady(){const d=window.JKDepthWallpaper,m=d?.water?.media;return (!d||['ready','fallback','color','poster'].includes(d.status))&&(!m||m.format==='poster'||m.readyState>=2);}
  function assetsReady(){return fontsReady&&(!window.JKTagTitle||window.JKTagTitle.status!=='loading')&&(!window.JKOrbSurfaces||['ready','fallback'].includes(window.JKOrbSurfaces.status))&&depthReady();}
  function enterDesktop(){
    lock();
    document.body.classList.add('jk-entered');enteredAt=performance.now()-started;
    window.dispatchEvent(new CustomEvent('jk:launch'));
  }
  function revealDesktop(){
    if(closed)return;
    if(intro)intro.hidden=true;
    enterDesktop();
  }
  function check(){
    if(done||closed)return;
    const imageReady=[...intro?.querySelectorAll('img')||[]].every(i=>i.complete&&i.naturalWidth>0);
    const states=[ready,fontsReady,imageReady,!window.JKTagTitle||window.JKTagTitle.status!=='loading',!window.JKOrbSurfaces||['ready','fallback'].includes(window.JKOrbSurfaces.status),depthReady()];
    const assets=assetsReady()&&imageReady;
    if(!assets&&performance.now()-started>20000&&!intro?.querySelector('.load-retry')){const button=document.createElement('button');button.className='load-retry';button.textContent='La carga tarda más de lo esperado · Reintentar';button.onclick=()=>location.reload();intro?.append(button);}
    progress=Math.max(progress,Math.floor(states.filter(Boolean).length/states.length*100));
    const meter=intro?.querySelector('progress');if(meter)meter.value=progress;
    const label=intro?.querySelector('.intro-progress span');if(label)label.textContent=progress+'%';
    document.body.dataset.launch=assets?'amber':'red';
    intro?.setAttribute('aria-label',assets?'JUANKA preparado':'Cargando JUANKA');
    if(ready&&assets&&performance.now()-started>=minimumPresentation){
      done=true;clearTimeout(poll);document.body.dataset.launch='green';
      intro?.setAttribute('aria-label','JUANKA listo');
      document.body.classList.add('jk-revealing');
      intro?.classList.add('intro-leaving');
      closingTimer=setTimeout(revealDesktop,closingMilliseconds);
      return;
    }
    poll=setTimeout(check,160);
  }
  window.addEventListener('jk:ready',()=>{ready=true;check();});
  check();
  let targetX=0,targetY=0,x=0,y=0,frame=0,last=0,visible=false;
  function move(now){
    frame=0;if(!visible||document.hidden)return;
    const dt=Math.min(.06,(now-(last||now-16))/1000);last=now;
    const follow=reduced.matches?1:1-Math.exp(-dt*15);
    x+=(targetX-x)*follow;y+=(targetY-y)*follow;
    dot.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
    if(Math.hypot(targetX-x,targetY-y)>.15)frame=requestAnimationFrame(move);else last=0;
  }
  document.addEventListener('pointermove',event=>{
    if(!dot)return;
    if(event.pointerType!=='mouse'||!finePointer.matches){hide();return;}
    targetX=event.clientX;targetY=event.clientY;
    if(!visible){x=targetX;y=targetY;visible=true;dot.hidden=false;dot.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;document.body.classList.add('ink-cursor-active');}
    if(!frame)frame=requestAnimationFrame(move);
  },{passive:true});
  function hide(){document.body.classList.remove('ink-cursor-active');visible=false;if(dot)dot.hidden=true;cancelAnimationFrame(frame);frame=0;last=0;}
  document.addEventListener('pointerout',event=>{if(!event.relatedTarget||event.relatedTarget.tagName==='IFRAME')hide();});
  window.addEventListener('blur',hide);
  document.addEventListener('visibilitychange',()=>{intro?.classList.toggle('intro-paused',document.hidden);if(document.hidden)hide();});
  window.addEventListener('pagehide',()=>{closed=true;clearTimeout(poll);clearTimeout(closingTimer);hide();});
  window.addEventListener('pageshow',event=>{if(event.persisted){closed=false;if(!done)check();else if(!document.body.classList.contains('jk-entered'))revealDesktop();}});
  window.JKExperience={snapshot:()=>({progress,ready,done,interactive,entered:document.body.classList.contains('jk-entered'),style:'juanka-graffiti-3d',lettering:'original-juanka-tag',optics:'refracted-panorama-and-extruded-ink',focusMilliseconds,closingMilliseconds,openingMilliseconds:reduced.matches?0:1800,mapStyle:'radial-voxel-assembly',totalMilliseconds:minimumPresentation+closingMilliseconds+focusMilliseconds,enteredMilliseconds:enteredAt,stage:document.body.dataset.launch,cursor:{kind:'brush-light-kanji',visible,x,y,targetX,targetY}})};
})();
