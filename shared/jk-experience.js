/* A finite cinematic monogram reveal and a red cursor marker. */
(() => {
  'use strict';
  const intro=document.querySelector('.jk-intro');
  const areas=[...document.querySelectorAll('.pagina,.redes,.footer,.ship-joystick')];
  const dot=document.querySelector('.cursor-dot');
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
    // Curved, machined letterforms with polished faces and actual depth slices.
    const monogram='M39 30H145V57H127V125C127 160 108 180 75 180C42 180 21 161 21 132V115H53V131C53 145 61 153 75 153C89 153 96 144 96 127V57H39ZM163 30H195V91L253 30H294L226 100L299 178H257L195 111V178H163Z';
    const silhouette=`<svg viewBox="0 0 320 208" aria-hidden="true" shape-rendering="geometricPrecision"><path d="${monogram}"/></svg>`;
    const compact=matchMedia('(max-width:600px)').matches;
    const slices=Array.from({length:compact?8:14},(_,i)=>`<span class="cinema-slice" style="--slice:${i}">${silhouette}</span>`).join('');
    intro.classList.add('intro-cinematic','intro-metal-jk');
    intro.classList.toggle('intro-paused',document.hidden);
    const winds=Array.from({length:compact?3:5},(_,i)=>`<i class="cinema-wind" style="--wind:${i}"></i>`).join('');
    const glints=Array.from({length:compact?2:3},(_,i)=>`<i class="cinema-glint" style="--glint:${i}"></i>`).join('');
    intro.innerHTML=`<div class="cinema-pixel-landscape" aria-hidden="true"></div><div class="cinema-winds" aria-hidden="true">${winds}${glints}</div><div class="cinema-atmosphere" aria-hidden="true"></div><div class="cinema-letterbox letterbox-top" aria-hidden="true"></div><div class="cinema-letterbox letterbox-bottom" aria-hidden="true"></div><div class="cinema-camera" aria-hidden="true"><div class="cinema-stage"><div class="cinema-monogram">${slices}<span class="cinema-face"><svg viewBox="0 0 320 208" shape-rendering="geometricPrecision"><defs><linearGradient id="cinema-finish" x1="0" y1="0" x2=".45" y2="1"><stop stop-color="#f1f7fc"/><stop offset=".2" stop-color="#72949e"/><stop offset=".4" stop-color="#eaf5f4"/><stop offset=".48" stop-color="#42616d"/><stop offset=".7" stop-color="#9ebbc0"/><stop offset=".9" stop-color="#e4ecea"/><stop offset="1" stop-color="#55717e"/></linearGradient><linearGradient id="cinema-rim" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#f5ffff"/><stop offset=".4" stop-color="#c0dbdf"/><stop offset=".5" stop-color="#243d4b"/><stop offset="1" stop-color="#8fa8b4"/></linearGradient><pattern id="cinema-brush" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M0 1H3" stroke="#fff" stroke-width=".35" opacity=".18"/></pattern></defs><path class="cinema-metal" d="${monogram}" fill="url(#cinema-finish)" stroke="url(#cinema-rim)"/><path d="${monogram}" fill="url(#cinema-brush)"/><path class="cinema-scan" d="${monogram}" fill="#f4ffff"/></svg></span></div><div class="cinema-reflection">${silhouette}</div><div class="cinema-ground-light"></div></div></div><div class="cinema-lens-line" aria-hidden="true"></div>`;
    if(!reduced.matches){
      // A fixed, quiet blur layer can be cached. Crossfading its opacity avoids
      // rerasterising the animated 3D SVG stack at a different blur every frame.
      opticalCopy=document.createElement('div');opticalCopy.className='cinema-optical-copy';opticalCopy.setAttribute('aria-hidden','true');
      const face=intro.querySelector('.cinema-face').outerHTML.replaceAll('cinema-','optical-');
      const softSlices=Array.from({length:compact?2:3},(_,i)=>`<span class="optical-slice" style="--slice:${i*(compact?7:13)/(compact?1:2)}">${silhouette}</span>`).join('');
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
  function assetsReady(){return fontsReady&&(!window.JKTagTitle||window.JKTagTitle.status!=='loading')&&(!window.JKOrbSurfaces||['ready','fallback'].includes(window.JKOrbSurfaces.status))&&(!window.JKDepthWallpaper||['ready','fallback','color'].includes(window.JKDepthWallpaper.status));}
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
    if(event.pointerType==='touch'){hide();return;}
    targetX=event.clientX;targetY=event.clientY;
    if(!visible){x=targetX;y=targetY;visible=true;dot.hidden=false;dot.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;document.body.classList.add('red-cursor-active');}
    if(!frame)frame=requestAnimationFrame(move);
  },{passive:true});
  function hide(){document.body.classList.remove('red-cursor-active');visible=false;if(dot)dot.hidden=true;cancelAnimationFrame(frame);frame=0;last=0;}
  document.addEventListener('pointerout',event=>{if(!event.relatedTarget||event.relatedTarget.tagName==='IFRAME')hide();});
  window.addEventListener('blur',hide);
  document.addEventListener('visibilitychange',()=>{intro?.classList.toggle('intro-paused',document.hidden);if(document.hidden)hide();for(const animation of focusAnimations){if(document.hidden)animation.pause();else animation.play();}});
  window.addEventListener('pagehide',()=>{closed=true;clearTimeout(poll);clearTimeout(veilTimer);clearTimeout(closingTimer);cancelFocus(opticalCopy);cancelFocus(veil);veil?.remove();veil=null;hide();});
  window.addEventListener('pageshow',event=>{if(event.persisted){closed=false;if(!done)check();else if(!document.body.classList.contains('jk-entered'))revealDesktop();}});
  window.JKExperience={snapshot:()=>({ready,done,entered:document.body.classList.contains('jk-entered'),style:'polished-metal-3d',lettering:'curved-machined-jk',optics:'cached-opacity-crossfade',focusMilliseconds,closingMilliseconds,totalMilliseconds:minimumPresentation+closingMilliseconds+focusMilliseconds,enteredMilliseconds:enteredAt,stage:document.body.dataset.launch,cursor:{visible,x,y,targetX,targetY}})};
})();
