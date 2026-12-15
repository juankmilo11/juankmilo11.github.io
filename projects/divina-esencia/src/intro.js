import gsap from 'gsap';

// A fresh, bounded entrance on each page load. The percentage follows actual
// asset attempts; a slow connection can reveal the photographic collection early.
export function createIntro({reduced,onEnter}) {
 const overlay=document.querySelector('#intro'),button=document.querySelector('#intro-enter'),counter=document.querySelector('#intro-percent'),line=document.querySelector('.intro-progress i');
 const header=document.querySelector('.header'),experience=document.querySelector('#experience');
 let active=true,leaving=false,value=0,minimumTimer,watchdog,timeline;
 const started=performance.now();
 if('scrollRestoration' in history)history.scrollRestoration='manual';
 window.scrollTo(0,0);
 document.body.classList.add('intro-open');header.inert=true;experience.inert=true;
 function release(){
  if(!active)return;active=false;overlay.hidden=true;document.body.classList.remove('intro-open');header.inert=false;experience.inert=false;window.scrollTo(0,0);
  gsap.set([header,document.querySelector('.scene-shell')],{clearProps:'transform,opacity'});
  document.removeEventListener('keydown',keys,true);reduced.removeEventListener('change',motionChanged);
  if(overlay.contains(document.activeElement))document.querySelector('#stage').focus({preventScroll:true});
  onEnter?.();
 }
 function enter(){
  if(leaving)return;leaving=true;window.scrollTo(0,0);clearTimeout(watchdog);clearTimeout(minimumTimer);timeline?.kill();
  if(reduced.matches){release();return;}
  timeline=gsap.timeline({onComplete:release,defaults:{ease:'power3.inOut'}})
   .to('.intro-bottom,#intro-enter',{opacity:0,duration:.2},0)
   .to('.intro-identity',{y:-28,opacity:0,scale:1.035,duration:.45},0)
   .to(overlay,{yPercent:-100,duration:.85},.12)
   .fromTo('.scene-shell',{y:42,scale:1.025},{y:0,scale:1,duration:1,ease:'power3.out'},.16)
   .fromTo(header,{y:-40,opacity:0},{y:0,opacity:1,duration:.65,ease:'power3.out'},.35);
 }
 function keys(event){
  if(!active)return;
  if(event.key==='Escape'||event.key==='Enter'){event.preventDefault();event.stopImmediatePropagation();enter();}
  else if(event.key==='Tab'){event.preventDefault();button.focus({preventScroll:true});}
 }
 function motionChanged(){if(reduced.matches)enter();}
 button.addEventListener('click',enter);document.addEventListener('keydown',keys,true);reduced.addEventListener('change',motionChanged);
 if(!reduced.matches){timeline=gsap.timeline({defaults:{ease:'power3.out'}})
  .fromTo('.intro-seal',{opacity:0,scale:.86,rotationY:-16},{opacity:1,scale:1,rotationY:0,duration:1.05},0)
  .fromTo('.intro-wordmark i',{yPercent:110},{yPercent:0,duration:.8,stagger:.09},.16)
  .fromTo('.intro-overline,.intro-tagline',{opacity:0,y:8},{opacity:1,y:0,duration:.6,stagger:.1},.4);
 }
 watchdog=setTimeout(enter,reduced.matches?150:3200);
 return Object.freeze({
  progress(next){value=Math.max(value,Math.min(1,next));counter.textContent=Math.round(value*100)+'%';line.style.transform='scaleX('+value+')';},
  ready(){const delay=Math.max(0,(reduced.matches?0:1150)-(performance.now()-started));minimumTimer=setTimeout(enter,delay);},
  snapshot:()=>({active,leaving,progress:value})
 });
}
