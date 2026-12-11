/* One original ink silhouette, six live colour slices, one shared Yin Yang action. */
(() => {
  'use strict';
  const title=document.querySelector('.titulo'),trigger=title?.querySelector('.title-trigger');
  const core=document.querySelector('.escenario');
  if(!title||!trigger||!core)return;
  const scriptUrl=document.currentScript?.src||new URL('shared/tag-title.js',document.baseURI).href;
  let status='loading';
  const image=new Image();
  title.querySelectorAll('.title-letter').forEach((letter,index)=>letter.style.setProperty('--tag-index',index));
  image.onload=()=>{status='ready';title.classList.add('title-tagged');window.dispatchEvent(new CustomEvent('jk:tag-ready'));};
  image.onerror=()=>{status='fallback';window.dispatchEvent(new CustomEvent('jk:tag-ready'));};
  image.src=new URL('assets/juanka-tag.png',scriptUrl).href;
  let touchPointer=null,touchStartedAt=0,touchStartX=0,touchStartY=0,touchMoved=false,suppressTouchClickUntil=0;
  trigger.addEventListener('click',event=>{
    if(event.detail!==0&&performance.now()<suppressTouchClickUntil){event.preventDefault();return;}
    if(core.disabled||!document.body.classList.contains('jk-entered'))return;
    (document.querySelector('.escenario:not(.orb-broken):not(.orb-decorative)')||core).click();
  });
  function aimInk(event){
    const box=trigger.getBoundingClientRect();
    const x=Math.max(0,Math.min(1,(event.clientX-box.left)/box.width));
    const y=Math.max(0,Math.min(1,(event.clientY-box.top)/box.height));
    trigger.style.setProperty('--aura-x',`${x*100}%`);trigger.style.setProperty('--aura-y',`${y*100}%`);
    trigger.style.setProperty('--ink-tilt-y',`${(x-.5)*12}deg`);trigger.style.setProperty('--ink-tilt-x',`${(.5-y)*10}deg`);
  }
  function releaseInk(event){
    if(event&&event.pointerId!==touchPointer)return;
    if(touchPointer!==null&&(touchMoved||performance.now()-touchStartedAt>=220))suppressTouchClickUntil=performance.now()+650;
    trigger.classList.remove('ink-held');touchPointer=null;
    trigger.style.setProperty('--ink-tilt-x','0deg');trigger.style.setProperty('--ink-tilt-y','0deg');
  }
  trigger.addEventListener('pointerdown',event=>{
    if(event.pointerType!=='touch'||touchPointer!==null||!document.body.classList.contains('jk-entered'))return;
    suppressTouchClickUntil=0;touchPointer=event.pointerId;aimInk(event);trigger.setPointerCapture(event.pointerId);
    touchStartedAt=performance.now();touchStartX=event.clientX;touchStartY=event.clientY;touchMoved=false;
  });
  trigger.addEventListener('pointermove',event=>{
    if(event.pointerType!=='touch')aimInk(event);
    else if(event.pointerId===touchPointer&&Math.hypot(event.clientX-touchStartX,event.clientY-touchStartY)>6)touchMoved=true;
  },{passive:true});
  window.addEventListener('jk:touch-hover',event=>{
    const point=event.detail.pointers.find(point=>point.hit===trigger);
    trigger.classList.toggle('ink-held',Boolean(point));
    if(point)aimInk({clientX:point.x,clientY:point.y});
    else{trigger.style.setProperty('--ink-tilt-x','0deg');trigger.style.setProperty('--ink-tilt-y','0deg');}
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])trigger.addEventListener(type,releaseInk);
  trigger.addEventListener('pointerleave',event=>{if(event.pointerType!=='touch'&&touchPointer===null)releaseInk();});
  trigger.addEventListener('contextmenu',event=>{if(touchPointer!==null||trigger.classList.contains('ink-held')||performance.now()<suppressTouchClickUntil)event.preventDefault();});
  window.addEventListener('blur',()=>releaseInk());
  window.addEventListener('pagehide',()=>releaseInk());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)releaseInk();});
  const touchTarget=document.createElement('span');touchTarget.className='title-touch-target';touchTarget.setAttribute('aria-hidden','true');trigger.append(touchTarget);
  trigger.setAttribute('aria-description','Pasa el dedo o mantén pulsado para iluminar JUANKA. Un toque cambia la marcha del Yin Yang.');
  const drips=document.createElement('span');drips.className='title-drips';drips.setAttribute('aria-hidden','true');
  [[22,88,17,8,-2],[48,91,24,11,-6],[79,89,15,9,-4]].forEach(([x,top,length,time,delay])=>{const drop=document.createElement('i');drop.className='paint-drip';drop.style.cssText=`--drip-x:${x}%;--drip-top:${top}%;--drip-length:${length}px;--drip-time:${time}s;--drip-delay:${delay}s`;drips.append(drop);});trigger.append(drips);
  let flash=null;
  window.addEventListener('jk:orb-impact',event=>{if(!event.detail?.obstacleId?.startsWith('title-'))return;flash?.cancel();const base=getComputedStyle(trigger).color;flash=trigger.animate([{color:base},{color:`hsl(${event.detail.hue} 100% 78%)`,offset:.25},{color:base}],{duration:650,easing:'ease-out'});});
  // Native title tooltips are removed, while accessible names remain available.
  function strip(root){for(const node of [root,...root.querySelectorAll?.('[title]')||[]]){if(!(node instanceof Element)||node.tagName==='IFRAME'||!node.hasAttribute('title'))continue;const label=node.getAttribute('title');if(label&&!node.hasAttribute('aria-label'))node.setAttribute('aria-label',label);node.removeAttribute('title');}}
  strip(document.documentElement);
  const labels=new MutationObserver(records=>{for(const record of records){if(record.type==='attributes')strip(record.target);else for(const node of record.addedNodes)if(node.nodeType===1)strip(node);}});
  labels.observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['title']});
  window.JKTagTitle=Object.freeze({get status(){return status;},snapshot:()=>({status,width:image.naturalWidth,height:image.naturalHeight,action:'yin-yang'})});
})();
