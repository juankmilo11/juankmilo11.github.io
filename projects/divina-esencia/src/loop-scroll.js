import gsap from 'gsap';
export const cycleProgress=value=>((value%1)+1)%1;

// Keep native vertical scrolling/touch. Only the boundary crossing is relocated;
// the animation follows unbounded travel so it never scrubs backwards at a seam.
export function createLoopScroll({reduced,onTravel}) {
 let cycle=0,wraps=0,enabled=false,resetting=false,intent=0,intentAt=-Infinity,touchY=null,program=null;
 const max=()=>Math.max(1,document.documentElement.scrollHeight-innerHeight);
 const publish=()=>onTravel(cycle+scrollY/max());
 function relocate(direction,overflow=0){
  cycle+=direction;wraps+=Math.abs(direction);resetting=true;
  const range=max(),position=Math.min(range-2,Math.max(2,overflow));
  window.scrollTo({top:position,behavior:'instant'});publish();
  requestAnimationFrame(()=>{resetting=false;publish()});
 }
 function read(){
  if(!enabled)return;
  if(!program&&!resetting&&performance.now()-intentAt<1500){
   if(intent>0&&scrollY>=max()-1){relocate(1,2);return;}
   if(intent<0&&scrollY<=1){relocate(-1,max()-2);return;}
  }
  publish();
 }
 function input(direction){
  if(!enabled||!direction)return;program?.kill();program=null;intent=Math.sign(direction);intentAt=performance.now();
 }
 function wheel(event){
  if(event.ctrlKey||Math.abs(event.deltaY)<=Math.abs(event.deltaX)||!enabled)return;
  const delta=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?innerHeight:1);input(delta);
  const range=max(),next=scrollY+delta;
  if(next>=range||next<0){
   event.preventDefault();const turns=Math.floor(next/range);relocate(turns,((next%range)+range)%range);
  }
 }
 window.addEventListener('wheel',wheel,{passive:false});window.addEventListener('scroll',read,{passive:true});
 window.addEventListener('touchstart',event=>{touchY=event.touches[0]?.clientY??null;intent=0;intentAt=-Infinity;program?.kill();program=null;},{passive:true});
 window.addEventListener('touchmove',event=>{const next=event.touches[0]?.clientY;if(next===undefined||touchY===null)return;input(touchY-next);touchY=next;read();},{passive:true});
 window.addEventListener('touchend',()=>{touchY=null;},{passive:true});
 window.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||event.target.closest('input,textarea,select,[contenteditable=true]'))return;
  const direction=['ArrowDown','PageDown','End'].includes(event.key)?1:['ArrowUp','PageUp','Home'].includes(event.key)?-1:event.code==='Space'&&!event.target.closest('button,a')?(event.shiftKey?-1:1):0;
  input(direction);if(direction)read();
 });
 window.addEventListener('resize',()=>{intent=0;intentAt=-Infinity;requestAnimationFrame(publish);},{passive:true});
 return Object.freeze({
  start(){enabled=true;cycle=0;intent=0;window.scrollTo(0,0);publish();},
  refresh(){intent=0;publish();},
  goTo(progress,{duration=2.6}={}){
   program?.kill();intent=0;intentAt=-Infinity;
   const point={y:scrollY},target=Math.min(max()-2,Math.max(2,progress*max()));
   if(reduced.matches){window.scrollTo(0,target);publish();return;}
   program=gsap.to(point,{y:target,duration,ease:'power2.inOut',onUpdate:()=>{window.scrollTo(0,point.y);publish();},onComplete:()=>{program=null;publish()},onInterrupt:()=>{program=null}});
  },
  snapshot:()=>({cycle,wraps,nativeProgress:scrollY/max(),programmatic:Boolean(program),enabled})
 });
}
