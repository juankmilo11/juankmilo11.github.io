import gsap from 'gsap';

// A fresh, bounded entrance on each page load. The percentage follows actual
// asset attempts; a slow connection can reveal the photographic collection early.
export function createIntro({reduced,onEnter}) {
 const overlay=document.querySelector('#intro'),counter=document.querySelector('#intro-percent'),line=document.querySelector('.intro-progress i');
 const header=document.querySelector('.header'),experience=document.querySelector('#experience');
 let active=true,leaving=false,value=0,minimumTimer,watchdog,timeline;
 let fontReady=false,assetsReady=false,signatureDone=reduced.matches;
 const fontLoaded=document.fonts.load('400 100px "Allura"').then(()=>{fontReady=true;overlay.classList.add('signature-ready');});
 const started=performance.now();
 if('scrollRestoration' in history)history.scrollRestoration='manual';
 window.scrollTo(0,0);
 overlay.focus({preventScroll:true});document.body.classList.add('intro-open');header.inert=true;experience.inert=true;
 function release(){
  if(!active)return;active=false;overlay.hidden=true;document.body.classList.remove('intro-open');window.scrollTo(0,0);
  gsap.set([header,document.querySelector('.scene-shell')],{clearProps:'transform,opacity'});
  document.removeEventListener('keydown',keys,true);reduced.removeEventListener('change',motionChanged);
  if(overlay.contains(document.activeElement))document.querySelector('#stage').focus({preventScroll:true});
  onEnter?.();
 }
 function enter(){
  if(leaving)return;leaving=true;window.scrollTo(0,0);clearTimeout(watchdog);clearTimeout(minimumTimer);timeline?.kill();
  if(reduced.matches){release();return;}
  timeline=gsap.timeline({onComplete:release,defaults:{ease:'power3.inOut'}})
   .to('.intro-bottom',{opacity:0,duration:.2},0)
   .to('.intro-identity',{y:-12,opacity:0,scale:1.015,duration:.5,ease:'power2.in'},0)
   .to('.intro-halo',{opacity:0,duration:.65},0)
   .to(overlay,{opacity:0,duration:.8,ease:'sine.inOut'},.12)
   .fromTo(header,{y:-12,opacity:0},{y:0,opacity:1,duration:.7,ease:'sine.out'},.35);
 }
 function keys(event){
  if(!active)return;
  if(event.key==='Escape'||event.key==='Enter'){event.preventDefault();event.stopImmediatePropagation();enter();}
  else if(event.key==='Tab'){event.preventDefault();overlay.focus({preventScroll:true});}
 }
 function motionChanged(){if(reduced.matches)enter();}
 document.addEventListener('keydown',keys,true);reduced.addEventListener('change',motionChanged);
 function scheduleEnter(){if(!assetsReady||!signatureDone||leaving)return;clearTimeout(minimumTimer);minimumTimer=setTimeout(enter,Math.max(0,(reduced.matches?0:1000)-(performance.now()-started)));}
 function revealIdentity(){if(leaving||!active)return;
 if(!reduced.matches){timeline=gsap.timeline({onComplete:()=>{signatureDone=true;scheduleEnter()},defaults:{ease:'power3.out'}})
  .fromTo('.intro-seal',{opacity:0,scale:.94,rotationY:-9},{opacity:1,scale:1,rotationY:0,duration:.95,ease:'sine.out'},0)
  .fromTo('.intro-wordmark i',{clipPath:'inset(0 100% 0 0)'},{clipPath:'inset(0 0% 0 0)',duration:.85,stagger:.8,ease:'none'},.10)
;
 }
 }
 fontLoaded.then(revealIdentity).catch(()=>{signatureDone=true;scheduleEnter()});
 watchdog=setTimeout(enter,reduced.matches?150:3200);
 return Object.freeze({
  progress(next){value=Math.max(value,Math.min(1,next));counter.textContent=Math.round(value*100)+'%';line.style.transform='scaleX('+value+')';},
  ready(){assetsReady=true;scheduleEnter();},
  snapshot:()=>({active,leaving,progress:value,fontReady,signatureDone})
 });
}
