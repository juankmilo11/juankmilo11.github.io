/* A finite cinematic monogram reveal and a red cursor marker. */
(() => {
  'use strict';
  const intro=document.querySelector('.jk-intro');
  const areas=[...document.querySelectorAll('.pagina,.redes,.footer,.ship-joystick')];
  const dot=document.querySelector('.cursor-dot');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  if(intro){
    const monogram='M32 14H114V112C114 152 86 169 54 166L22 162V132L47 135C65 138 77 129 77 109V48H32ZM137 14H173V76L223 14H268L206 87L274 166H225L173 102V166H137Z';
    const silhouette=`<svg viewBox="0 0 296 180" aria-hidden="true"><path d="${monogram}"/></svg>`;
    const slices=Array.from({length:20},(_,i)=>`<span class="cinema-slice" style="--slice:${i}">${silhouette}</span>`).join('');
    intro.classList.add('intro-cinematic');
    intro.classList.toggle('intro-paused',document.hidden);
    const winds=Array.from({length:18},(_,i)=>`<i class="cinema-wind" style="--wind:${i}"></i>`).join('');
    const glints=Array.from({length:9},(_,i)=>`<i class="cinema-glint" style="--glint:${i}"></i>`).join('');
    intro.innerHTML=`<div class="cinema-pixel-landscape" aria-hidden="true"></div><div class="cinema-winds" aria-hidden="true">${winds}${glints}</div><div class="cinema-atmosphere" aria-hidden="true"></div><div class="cinema-letterbox letterbox-top" aria-hidden="true"></div><div class="cinema-letterbox letterbox-bottom" aria-hidden="true"></div><div class="cinema-camera" aria-hidden="true"><div class="cinema-stage"><div class="cinema-monogram">${slices}<span class="cinema-face"><svg viewBox="0 0 296 180"><defs><linearGradient id="cinema-steel" x1=".12" y1="0" x2=".8" y2="1"><stop stop-color="#222b31"/><stop offset=".18" stop-color="#aab5bd"/><stop offset=".29" stop-color="#e4ebef"/><stop offset=".32" stop-color="#88969f"/><stop offset=".51" stop-color="#303d47"/><stop offset=".72" stop-color="#abb7bf"/><stop offset=".84" stop-color="#e2e8ec"/><stop offset="1" stop-color="#46545f"/></linearGradient></defs><path class="cinema-metal" d="${monogram}" fill="url(#cinema-steel)"/><path class="cinema-scan" d="${monogram}" fill="#edf5fa"/></svg></span></div><div class="cinema-reflection">${silhouette}</div><div class="cinema-ground-light"></div></div></div><div class="cinema-lens-line" aria-hidden="true"></div>`;
  }
  let enteredAt=null;
  let ready=false,fontsReady=!document.fonts,done=false,poll=0,closed=false;
  const started=performance.now();
  areas.forEach(area=>{area.inert=true;});
  document.fonts?.ready.then(()=>{fontsReady=true;});
  function assetsReady(){return fontsReady&&(!window.JKTagTitle||window.JKTagTitle.status!=='loading')&&(!window.JKOrbSurfaces||['ready','fallback'].includes(window.JKOrbSurfaces.status))&&(!window.JKDepthWallpaper||['ready','fallback','color'].includes(window.JKDepthWallpaper.status));}
  function check(){
    if(done||closed)return;
    const assets=assetsReady();
    document.body.dataset.launch=assets?'amber':'red';
    intro?.setAttribute('aria-label',assets?'JK preparado':'Cargando JK');
    if(ready){
      done=true;clearTimeout(poll);document.body.dataset.launch='green';
      intro?.setAttribute('aria-label','JK listo');
      intro?.classList.add('intro-leaving');
      setTimeout(()=>{if(intro)intro.hidden=true;areas.forEach(area=>{area.inert=false;});document.body.classList.add('jk-entered');enteredAt=performance.now()-started;window.dispatchEvent(new CustomEvent('jk:launch'));},300);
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
  document.addEventListener('visibilitychange',()=>{intro?.classList.toggle('intro-paused',document.hidden);if(document.hidden)hide();});
  window.addEventListener('pagehide',()=>{closed=true;clearTimeout(poll);hide();});
  window.addEventListener('pageshow',event=>{if(event.persisted){closed=false;if(!done)check();}});
  window.JKExperience={snapshot:()=>({ready,done,entered:document.body.classList.contains('jk-entered'),style:'pixel-xp-3d',closingMilliseconds:300,totalMilliseconds:3000,enteredMilliseconds:enteredAt,stage:document.body.dataset.launch,cursor:{visible,x,y,targetX,targetY}})};
})();
