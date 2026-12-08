/* A brief arrival sequence and a red cursor marker; no persistent animation loop. */
(() => {
  'use strict';
  const intro=document.querySelector('.jk-intro'),status=intro?.querySelector('.intro-status');
  const areas=[...document.querySelectorAll('.pagina,.redes,.footer,.ship-pad')];
  const dot=document.querySelector('.cursor-dot');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(matchMedia('(pointer:coarse)').matches){const guide=intro?.querySelector('.intro-guide');if(guide)guide.textContent='Usa las flechas táctiles para pilotar el reloj';}
  let ready=false,fontsReady=!document.fonts,done=false,poll=0,closed=false;
  const started=performance.now();
  areas.forEach(area=>{area.inert=true;});
  document.fonts?.ready.then(()=>{fontsReady=true;});
  function assetsReady(){return fontsReady&&(!window.JKOrbSurfaces||['ready','fallback'].includes(window.JKOrbSurfaces.status))&&(!window.JKDepthWallpaper||['ready','fallback','color'].includes(window.JKDepthWallpaper.status));}
  function check(){
    if(done||closed)return;
    const assets=assetsReady();
    document.body.dataset.launch=assets?'amber':'red';
    if(status)status.textContent=assets?'Todo preparado. Ajustando motores…':'Cargando el universo JK…';
    if(ready&&(assets||performance.now()-started>12000)){
      done=true;clearTimeout(poll);document.body.dataset.launch='green';
      if(status)status.textContent='Listo. Pilota el reloj con WASD o las flechas.';
      intro?.classList.add('intro-leaving');
      setTimeout(()=>{if(intro)intro.hidden=true;areas.forEach(area=>{area.inert=false;});document.body.classList.add('jk-entered');window.dispatchEvent(new CustomEvent('jk:launch'));},reduced.matches?80:520);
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
    if(!dot||event.pointerType==='touch')return;
    targetX=event.clientX;targetY=event.clientY;
    if(!visible){x=targetX;y=targetY;visible=true;dot.hidden=false;}
    if(!frame)frame=requestAnimationFrame(move);
  },{passive:true});
  function hide(){visible=false;if(dot)dot.hidden=true;cancelAnimationFrame(frame);frame=0;last=0;}
  document.addEventListener('pointerout',event=>{if(!event.relatedTarget||event.relatedTarget.tagName==='IFRAME')hide();});
  window.addEventListener('blur',hide);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)hide();});
  window.addEventListener('pagehide',()=>{closed=true;clearTimeout(poll);hide();});
  window.addEventListener('pageshow',event=>{if(event.persisted){closed=false;if(!done)check();}});
  window.JKExperience={snapshot:()=>({ready,done,entered:document.body.classList.contains('jk-entered'),stage:document.body.dataset.launch,cursor:{visible,x,y,targetX,targetY}})};
})();
