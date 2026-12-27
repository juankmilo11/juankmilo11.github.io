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
    intro.innerHTML=`<div class="retro-sky" aria-hidden="true"><div class="retro-sun"></div><svg class="retro-city" viewBox="0 0 1200 440" preserveAspectRatio="xMidYMax slice"><path fill="#466b78" d="M0 220 110 140 190 190 370 35 460 120 550 70 690 210 810 100 960 180 1080 110 1200 160V440H0Z"/><path fill="#162f4c" d="M0 300H65V220h80v80h40V260h90V180h70v120h50v-50h80v60h75v-95h85v85h75v-45h65v-90h85v135h60v-55h70v-75h85v130h90v-90h65V440H0Z"/><path fill="#f1d076" d="M363 32v-9h8v-8h5v8h8v9zm-96 175h12v12h-12zm20 0h12v12h-12zm-20 24h12v12h-12zm20 0h12v12h-12zm453-26h12v12h-12zm20 0h12v12h-12zm-20 24h12v12h-12zm20 0h12v12h-12z"/><path stroke="#b6d9d1" stroke-width="2" fill="none" d="M0 105Q600 225 1200 90M0 118Q600 238 1200 103"/></svg><i class="retro-spark a">✦</i><i class="retro-spark b">✧</i><i class="retro-spark c">+</i></div><div class="retro-ticket" aria-hidden="true"><div class="retro-ticket-top"><span>JUANKA / PARQUE 01</span><span>● ● ●</span></div><div class="retro-title-plate"></div><span class="retro-sticker">HECHO<br>EN BOGOTÁ</span><div class="retro-ticket-foot"><span>UN UNIVERSO DE BARRIO</span></div></div><img class="tag-intro-face retro-tag" src="${tag}" alt="" decoding="sync" aria-hidden="true"><div class="intro-progress"><progress max="100" value="0" aria-label="Recursos de JUANKA"></progress><span>0%</span></div>`;

  }
  let enteredAt=null,interactive=false;
  function lock(){interactive=false;areas.forEach(area=>{area.inert=true;});document.body.classList.remove('jk-interactive');}
  window.addEventListener('jk:orbs-lock',lock);
  window.addEventListener('jk:orbits-ready',()=>{interactive=true;areas.forEach(area=>{area.inert=false;});document.body.classList.add('jk-interactive');});
  let ready=false,fontsReady=!document.fonts,done=false,poll=0,closed=false;
  const started=performance.now();
  const focusMilliseconds=0;
  const closingMilliseconds=reduced.matches?150:850;
  const minimumPresentation=(reduced.matches?500:2600)+focusMilliseconds;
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
      const face=intro?.querySelector('.retro-tag'),target=document.querySelector('.titulo');
      if(face&&target){const f=face.getBoundingClientRect(),to=target.getBoundingClientRect();intro.style.setProperty('--tag-exit-x',(to.x+to.width/2-f.x-f.width/2)+'px');intro.style.setProperty('--tag-exit-y',(to.y+to.height/2-f.y-f.height/2)+'px');intro.style.setProperty('--tag-exit-scale',Math.min(to.width/f.width,to.height/f.height));}
      document.body.classList.add('jk-revealing');
      intro?.classList.add('intro-leaving');
      closingTimer=setTimeout(revealDesktop,closingMilliseconds);
      return;
    }
    poll=setTimeout(check,160);
  }
  window.addEventListener('jk:ready',()=>{ready=true;check();});
  check();
  const trail=window.JKKineticTrail?.mountLight({className:'kanji-light-trail',enabled:()=>finePointer.matches&&!reduced.matches&&!navigator.connection?.saveData&&document.body.classList.contains('jk-entered')&&!document.querySelector('.ventana')});
  let targetX=0,targetY=0,x=0,y=0,frame=0,last=0,visible=false;
  function move(now){
    frame=0;if(!visible||document.hidden)return;
    const dt=Math.min(.06,(now-(last||now-16))/1000);last=now;
    const follow=reduced.matches?1:1-Math.exp(-dt*15);
    x+=(targetX-x)*follow;y+=(targetY-y)*follow;
    dot.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;trail?.push(x,y);
    if(Math.hypot(targetX-x,targetY-y)>.15)frame=requestAnimationFrame(move);else last=0;
  }
  document.addEventListener('pointermove',event=>{
    if(!dot)return;
    if(event.pointerType!=='mouse'||!finePointer.matches){hide();return;}
    targetX=event.clientX;targetY=event.clientY;
    if(!visible){x=targetX;y=targetY;visible=true;dot.hidden=false;dot.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;document.body.classList.add('ink-cursor-active');}
    if(!frame)frame=requestAnimationFrame(move);
  },{passive:true});
  function hide(){trail?.hide();document.body.classList.remove('ink-cursor-active');visible=false;if(dot)dot.hidden=true;cancelAnimationFrame(frame);frame=0;last=0;}
  document.addEventListener('pointerout',event=>{if(!event.relatedTarget||event.relatedTarget.tagName==='IFRAME')hide();});
  window.addEventListener('blur',hide);
  document.addEventListener('visibilitychange',()=>{intro?.classList.toggle('intro-paused',document.hidden);if(document.hidden)hide();});
  window.addEventListener('pagehide',()=>{closed=true;clearTimeout(poll);clearTimeout(closingTimer);hide();});
  window.addEventListener('pageshow',event=>{if(event.persisted){closed=false;if(!done)check();else if(!document.body.classList.contains('jk-entered'))revealDesktop();}});
  window.JKExperience={snapshot:()=>({progress,ready,done,interactive,entered:document.body.classList.contains('jk-entered'),style:'parque-01-retro-graffiti',lettering:'original-juanka-tag',optics:'pixel-bogota-and-graffiti-handoff',focusMilliseconds,closingMilliseconds,openingMilliseconds:reduced.matches?0:850,mapStyle:'original-bogota-retro-cutout',totalMilliseconds:minimumPresentation+closingMilliseconds+focusMilliseconds,enteredMilliseconds:enteredAt,stage:document.body.dataset.launch,trail:trail?.snapshot(),cursor:{kind:'brush-light-kanji',visible,x,y,targetX,targetY}})};
})();
