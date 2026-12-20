/* A finite cinematic monogram reveal and a small yellow pixel-car cursor. */
(() => {
  'use strict';
  const intro=document.querySelector('.jk-intro');
  const areas=[...document.querySelectorAll('.pagina,.redes,.footer,.ship-joystick')];
  const dot=document.querySelector('.cursor-dot');
  const finePointer=matchMedia('(hover:hover) and (pointer:fine)');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let opticalCopy=null;
  const focusAnimations=new Set();
  function fadeFocus(node,frames,duration){
    if(!node)return null;
    if(!node.animate){node.style.opacity=String(frames.at(-1).opacity);return null;}
    // The blur radius and its static source never change during these fades.
    // An explicit compositor animation avoids CSS animation/transition handoffs
    // which can expose the sharp source for a frame on Safari and Edge.
    const animation=node.animate(frames,{duration,easing:'cubic-bezier(.35,0,.2,1)',fill:'both'});
    focusAnimations.add(animation);
    animation.finished.then(()=>focusAnimations.delete(animation),()=>focusAnimations.delete(animation));
    if(document.hidden)animation.pause();
    return animation;
  }
  function cancelFocus(node){for(const animation of node?.getAnimations()||[]){focusAnimations.delete(animation);animation.cancel();}}

  if(intro){
    // Original JK strokes inspired by brush calligraphy, cut as one glass face.
    const monogram='M38 40C75 39 118 25 158 23L143 50L127 55L113 126C110 150 96 172 68 184L39 179L21 157L25 124L46 136L49 153L66 161C81 154 86 142 90 124L102 60L49 67L28 58ZM174 29L201 19L188 94L250 35L291 24L270 57L217 101L289 150L307 181L271 174L183 119L173 176L145 189L157 113Z';
    const silhouette=`<svg viewBox="0 0 320 208" aria-hidden="true" shape-rendering="geometricPrecision"><path d="${monogram}"/></svg>`;
    const landscape=new URL('assets/xp-pixel-landscape.png',document.currentScript?.src||new URL('shared/jk-experience.js',document.baseURI)).href;
    const compact=matchMedia('(max-width:600px)').matches;
    const slices=Array.from({length:compact?10:16},(_,i)=>`<span class="cinema-slice" style="--slice:${i}">${silhouette}</span>`).join('');
    intro.classList.add('intro-cinematic','intro-glass-jk');
    intro.classList.toggle('intro-paused',document.hidden);
    const winds=Array.from({length:compact?3:5},(_,i)=>`<i class="cinema-wind" style="--wind:${i}"></i>`).join('');
    const glints=Array.from({length:compact?2:3},(_,i)=>`<i class="cinema-glint" style="--glint:${i}"></i>`).join('');
    intro.innerHTML=`<div class="cinema-pixel-landscape" aria-hidden="true"></div><div class="cinema-winds" aria-hidden="true">${winds}${glints}</div><div class="cinema-atmosphere" aria-hidden="true"></div><div class="cinema-letterbox letterbox-top" aria-hidden="true"></div><div class="cinema-letterbox letterbox-bottom" aria-hidden="true"></div><div class="cinema-camera" aria-hidden="true"><div class="cinema-stage"><div class="cinema-monogram">${slices}<span class="cinema-face"><svg viewBox="0 0 320 208" shape-rendering="geometricPrecision"><defs><linearGradient id="cinema-finish" x1="0" y1="0" x2=".7" y2="1"><stop stop-color="#f0ffff" stop-opacity=".5"/><stop offset=".17" stop-color="#99e9f3" stop-opacity=".14"/><stop offset=".39" stop-color="#e2ffff" stop-opacity=".055"/><stop offset=".47" stop-color="#fff" stop-opacity=".36"/><stop offset=".53" stop-color="#75cadf" stop-opacity=".045"/><stop offset=".79" stop-color="#97e6f2" stop-opacity=".09"/><stop offset="1" stop-color="#c2f9ff" stop-opacity=".42"/></linearGradient><linearGradient id="cinema-rim" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#fff" stop-opacity=".95"/><stop offset=".28" stop-color="#adf8ff" stop-opacity=".75"/><stop offset=".47" stop-color="#224a6f" stop-opacity=".8"/><stop offset=".55" stop-color="#e7ffff" stop-opacity=".92"/><stop offset="1" stop-color="#8ddbed" stop-opacity=".6"/></linearGradient><clipPath id="cinema-cut"><path d="${monogram}"/></clipPath></defs><image class="cinema-refraction" href="${landscape}" x="-38" y="-18" width="396" height="252" preserveAspectRatio="xMidYMid slice" clip-path="url(#cinema-cut)" opacity=".28"/><path class="cinema-glass" d="${monogram}" fill="url(#cinema-finish)" stroke="url(#cinema-rim)"/><path class="cinema-glass-bevel" d="${monogram}" fill="none" stroke="#dcffff" stroke-opacity=".26" stroke-width="3.8" clip-path="url(#cinema-cut)"/><path class="cinema-glass-ridge" d="M43 45L145 29M111 60L98 124Q91 157 68 172M180 35L164 163M264 40L202 102L288 167" fill="none" stroke="url(#cinema-rim)"/><path class="cinema-glass-shine" d="M18 90Q150 40 306 66L311 76Q146 51 18 101Z" clip-path="url(#cinema-cut)" fill="#eaffff" opacity=".14"/><path class="cinema-scan" d="${monogram}" fill="#f4ffff"/></svg></span></div><div class="cinema-reflection">${silhouette}</div><div class="cinema-ground-light"></div></div></div><div class="cinema-lens-line" aria-hidden="true"></div>`;
    if(!reduced.matches){
      // A fixed, quiet blur layer can be cached. Crossfading its opacity avoids
      // rerasterising the animated 3D SVG stack at a different blur every frame.
      opticalCopy=document.createElement('div');opticalCopy.className='cinema-optical-copy';opticalCopy.setAttribute('aria-hidden','true');
      const face=intro.querySelector('.cinema-face').outerHTML.replaceAll('cinema-','optical-');
      const softSlices=Array.from({length:compact?2:3},(_,i)=>`<span class="optical-slice" style="--slice:${i*(compact?9:15)/(compact?1:2)}">${silhouette}</span>`).join('');
      opticalCopy.innerHTML=`<div class="optical-landscape"></div><div class="optical-camera"><div class="optical-stage"><div class="optical-monogram">${softSlices}${face}</div></div></div>`;
      intro.append(opticalCopy);
      fadeFocus(opticalCopy,[{opacity:1,offset:0},{opacity:.98,offset:.12},{opacity:.5,offset:.58},{opacity:0,offset:1}],350);
    }

  }
  let enteredAt=null;
  let ready=false,fontsReady=!document.fonts,done=false,poll=0,closed=false;
  const started=performance.now();
  const focusMilliseconds=reduced.matches?0:350;
  const closingMilliseconds=reduced.matches?150:450;
  const minimumPresentation=(reduced.matches?650:1500)+focusMilliseconds;
  let veil=null,veilTimer=0,closingTimer=0;
  areas.forEach(area=>{area.inert=true;});
  document.fonts?.ready.then(()=>{fontsReady=true;});
  function assetsReady(){return fontsReady&&(!window.JKTagTitle||window.JKTagTitle.status!=='loading')&&(!window.JKOrbSurfaces||['ready','fallback'].includes(window.JKOrbSurfaces.status))&&(!window.JKDepthWallpaper||['ready','fallback','color','poster'].includes(window.JKDepthWallpaper.status));}
  function prepareVeil(){
    if(!focusMilliseconds||veil)return;
    veil=document.createElement('div');veil.className='desktop-focus-veil';veil.setAttribute('aria-hidden','true');document.body.append(veil);
  }
  function enterDesktop(){
    cancelFocus(veil);veil?.remove();veil=null;
    areas.forEach(area=>{area.inert=false;});
    document.body.classList.add('jk-entered');enteredAt=performance.now()-started;
    // Keep the underlying canvases still while the fixed blur fades. Starting
    // their animation afterwards avoids a live full-screen backdrop redraw.
    window.dispatchEvent(new CustomEvent('jk:launch'));
  }
  function revealDesktop(){
    if(closed)return;
    if(intro)intro.hidden=true;cancelFocus(opticalCopy);opticalCopy?.remove();opticalCopy=null;
    if(focusMilliseconds){
      prepareVeil();veil.classList.add('reveal');
      fadeFocus(veil,[{opacity:1,offset:0},{opacity:.94,offset:.12},{opacity:.35,offset:.65},{opacity:0,offset:1}],focusMilliseconds);
      veilTimer=setTimeout(enterDesktop,focusMilliseconds);
    }
    else enterDesktop();
  }
  function check(){
    if(done||closed)return;
    const assets=assetsReady();
    document.body.dataset.launch=assets?'amber':'red';
    intro?.setAttribute('aria-label',assets?'JK preparado':'Cargando JK');
    if(ready&&performance.now()-started>=minimumPresentation){
      done=true;clearTimeout(poll);document.body.dataset.launch='green';
      intro?.setAttribute('aria-label','JK listo');
      if(opticalCopy){
        cancelFocus(opticalCopy);
        opticalCopy.style.opacity='0';
        const monogram=opticalCopy.querySelector('.optical-monogram');
        if(monogram)monogram.style.opacity='1';
        // Prepare the static endpoint before fading it over the settled 3D logo.
        opticalCopy.classList.add('optical-outro');
        fadeFocus(opticalCopy,[{opacity:0,offset:0},{opacity:.08,offset:.2},{opacity:.62,offset:.72},{opacity:1,offset:1}],closingMilliseconds);
      }
      intro?.classList.add('intro-leaving');
      prepareVeil();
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
    if(!visible){x=targetX;y=targetY;visible=true;dot.hidden=false;dot.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;document.body.classList.add('road-cursor-active');}
    if(!frame)frame=requestAnimationFrame(move);
  },{passive:true});
  function hide(){document.body.classList.remove('road-cursor-active');visible=false;if(dot)dot.hidden=true;cancelAnimationFrame(frame);frame=0;last=0;}
  document.addEventListener('pointerout',event=>{if(!event.relatedTarget||event.relatedTarget.tagName==='IFRAME')hide();});
  window.addEventListener('blur',hide);
  document.addEventListener('visibilitychange',()=>{intro?.classList.toggle('intro-paused',document.hidden);if(document.hidden)hide();for(const animation of focusAnimations){if(document.hidden)animation.pause();else animation.play();}});
  window.addEventListener('pagehide',()=>{closed=true;clearTimeout(poll);clearTimeout(veilTimer);clearTimeout(closingTimer);cancelFocus(opticalCopy);cancelFocus(veil);veil?.remove();veil=null;hide();});
  window.addEventListener('pageshow',event=>{if(event.persisted){closed=false;if(!done)check();else if(!document.body.classList.contains('jk-entered'))revealDesktop();}});
  window.JKExperience={snapshot:()=>({ready,done,entered:document.body.classList.contains('jk-entered'),style:'calligraphic-glass-3d',lettering:'japanese-brush-jk',optics:'cached-opacity-crossfade',focusMilliseconds,closingMilliseconds,totalMilliseconds:minimumPresentation+closingMilliseconds+focusMilliseconds,enteredMilliseconds:enteredAt,stage:document.body.dataset.launch,cursor:{visible,x,y,targetX,targetY}})};
})();
