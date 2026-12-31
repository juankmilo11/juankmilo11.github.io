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
    intro.innerHTML=`<div class="night-tag" aria-hidden="true"><img class="tag-intro-face intro-tag-main" src="${tag}" alt="" decoding="sync"><img class="intro-tag-echo cyan" src="${tag}" alt=""><img class="intro-tag-echo red" src="${tag}" alt=""></div><div class="intro-progress"><progress max="100" value="0" aria-label="Recursos de JUANKA"></progress></div>`;
    const backdrop=document.querySelector('.intro-iris-backdrop');if(backdrop)backdrop.innerHTML='<svg width="100%" height="100%" aria-hidden="true"><defs><mask id="park-iris-mask"><rect width="100%" height="100%" fill="white"/><circle class="night-iris-hole" cx="50%" cy="50%" r="0" fill="black"/></mask></defs><rect width="100%" height="100%" fill="#000" mask="url(#park-iris-mask)"/></svg>';


  }
  let enteredAt=null,interactive=false;
  function lock(){interactive=false;areas.forEach(area=>{area.inert=true;});document.body.classList.remove('jk-interactive');}
  window.addEventListener('jk:orbs-lock',lock);
  window.addEventListener('jk:orbits-ready',()=>{interactive=true;areas.forEach(area=>{area.inert=false;});document.body.classList.add('jk-interactive');});
  let ready=false,fontsReady=!document.fonts,done=false,poll=0,closed=false;
  const started=performance.now();
  const focusMilliseconds=0;
  const closingMilliseconds=reduced.matches?150:2300;
  const minimumPresentation=(reduced.matches?500:12000)+focusMilliseconds;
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
    const title=document.querySelector('.titulo'),face=intro?.querySelector('.intro-tag-main');if(title&&face&&window.JKIntroDissolve){const items=[{node:title}];if(window.JKOrbSurfaces?.status!=='ready')for(const selector of['.escenario','.pausa-orbitas']){const node=document.querySelector(selector);if(node)items.push({node,circle:true});}window.JKIntroDissolve.appear({image:face,items,reduced:reduced.matches});}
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
      intro?.classList.add('intro-dissolving');
      const face=intro?.querySelector('.intro-tag-main'),bar=intro?.querySelector('progress');
      if(face&&bar&&window.JKIntroDissolve)window.JKIntroDissolve.start({image:face,bar,reduced:reduced.matches}).then(()=>{if(!closed){document.body.classList.add('jk-revealing');revealDesktop();}});
      else closingTimer=setTimeout(revealDesktop,closingMilliseconds);
      return;
    }
    poll=setTimeout(check,160);
  }
  window.addEventListener('jk:ready',()=>{ready=true;check();});
  check();
  const trail=null;
  const shadow=document.createElement('i');shadow.className='cursor-kanji-shadow';shadow.setAttribute('aria-hidden','true');shadow.hidden=true;document.body.append(shadow);const yellow=document.createElement('i');yellow.className='cursor-kanji-shadow cursor-kanji-yellow';yellow.setAttribute('aria-hidden','true');yellow.hidden=true;document.body.append(yellow);let sx=0,sy=0,yx=0,yy=0;
  let targetX=0,targetY=0,x=0,y=0,frame=0,last=0,visible=false;
  function move(now){
    frame=0;if(!visible||document.hidden)return;
    const dt=Math.min(.5,(now-(last||now-16))/1000);last=now;
    const follow=1;
    x+=(targetX-x)*follow;y+=(targetY-y)*follow;
    dot.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;const k=reduced.matches?1:1-Math.exp(-dt*16);sx+=(x+3-sx)*k;sy+=(y+4-sy)*k;const d=Math.hypot(sx-x,sy-y);if(d>13){sx=x+(sx-x)/d*13;sy=y+(sy-y)/d*13;}shadow.style.transform=`translate3d(${sx}px,${sy}px,0) translate(-50%,-50%)`;const ky=reduced.matches?1:1-Math.exp(-dt*12);yx+=(x-3-yx)*ky;yy+=(y-4-yy)*ky;const yd=Math.hypot(yx-x,yy-y);if(yd>13){yx=x+(yx-x)/yd*13;yy=y+(yy-y)/yd*13;}yellow.style.transform=`translate3d(${yx}px,${yy}px,0) translate(-50%,-50%)`;
    if(Math.hypot(targetX-x,targetY-y)>.15||Math.hypot(sx-x-3,sy-y-4)>.15||Math.hypot(yx-x+3,yy-y+4)>.15)frame=requestAnimationFrame(move);else last=0;
  }
  document.addEventListener('pointermove',event=>{
    if(!dot)return;
    if(event.pointerType!=='mouse'||!finePointer.matches){hide();return;}
    targetX=event.clientX;targetY=event.clientY;
    if(!visible){x=targetX;y=targetY;sx=x+3;sy=y+4;yx=x-3;yy=y-4;visible=true;dot.hidden=false;shadow.hidden=false;yellow.hidden=false;dot.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;document.body.classList.add('ink-cursor-active');}
    if(!frame)frame=requestAnimationFrame(move);
  },{passive:true});
  function hide(){trail?.hide();document.body.classList.remove('ink-cursor-active');visible=false;if(dot)dot.hidden=true;shadow.hidden=true;yellow.hidden=true;cancelAnimationFrame(frame);frame=0;last=0;}
  document.addEventListener('pointerout',event=>{if(!event.relatedTarget||event.relatedTarget.tagName==='IFRAME')hide();});
  window.addEventListener('blur',hide);
  document.addEventListener('visibilitychange',()=>{intro?.classList.toggle('intro-paused',document.hidden);if(document.hidden)hide();});
  window.addEventListener('pagehide',()=>{closed=true;clearTimeout(poll);clearTimeout(closingTimer);hide();});
  window.addEventListener('pageshow',event=>{if(event.persisted){closed=false;if(!done)check();else if(!document.body.classList.contains('jk-entered'))revealDesktop();}});
  window.JKExperience={snapshot:()=>({progress,ready,done,interactive,entered:document.body.classList.contains('jk-entered'),style:'live-park-night-to-dawn',lettering:'original-juanka-tag',optics:'night-lights-particle-dissolve-dawn',focusMilliseconds,closingMilliseconds,openingMilliseconds:reduced.matches?0:9000,blackHoldMilliseconds:reduced.matches?0:2000,mapStyle:'original-live-3d-park',totalMilliseconds:minimumPresentation+closingMilliseconds+focusMilliseconds,enteredMilliseconds:enteredAt,stage:document.body.dataset.launch,trail:trail?.snapshot(),cursor:{kind:'orange-kanji-red-and-yellow-delayed-shadows',visible,x,y,targetX,targetY,shadowX:sx,shadowY:sy,yellowX:yx,yellowY:yy}})};
})();
