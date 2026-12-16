export function createCoinCursor({reduced,asset}) {
 const fine=matchMedia('(hover:hover) and (pointer:fine)'),cursor=document.createElement('div');
 cursor.className='coin-cursor';cursor.setAttribute('aria-hidden','true');cursor.hidden=true;
 cursor.innerHTML='<i class="coin-hotspot"></i><div class="coin-perspective"><div class="coin-spin">'+Array.from({length:7},(_,i)=>'<i class="coin-edge" style="--slice:'+i+'"></i>').join('')+'<img class="coin-face coin-front" alt="" src="'+asset+'"><img class="coin-face coin-back" alt="" src="'+asset+'"><i class="coin-polish coin-polish-front"><b></b></i><i class="coin-polish coin-polish-back"><b></b></i></div></div>';
 document.body.append(cursor);
 function hide(){cursor.hidden=true;document.body.classList.remove('coin-cursor-on');}
 document.addEventListener('pointermove',event=>{
  if(!fine.matches||event.pointerType!=='mouse'||event.target.closest('input,textarea,select,[contenteditable=true]')){hide();return;}
  cursor.hidden=false;document.body.classList.add('coin-cursor-on');cursor.style.transform='translate3d('+event.clientX+'px,'+event.clientY+'px,0)';
 },{passive:true});
 document.addEventListener('pointerdown',()=>cursor.classList.add('coin-pressed'),{passive:true});document.addEventListener('pointerup',()=>cursor.classList.remove('coin-pressed'),{passive:true});
 document.addEventListener('pointerout',event=>{if(!event.relatedTarget)hide()});window.addEventListener('blur',hide);document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});fine.addEventListener('change',hide);
 return{snapshot:()=>({visible:!cursor.hidden,enabled:fine.matches,rotating:!reduced.matches&&fine.matches,faces:2,slices:7})};
}
