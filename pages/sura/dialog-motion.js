// Native dialog semantics are retained; motion never blocks reopening or Escape.
export function enhanceDialog(dialog,{reduced=matchMedia('(prefers-reduced-motion: reduce)').matches}={}){
 const nativeClose=dialog.close.bind(dialog);let revision=0,motion=null,closing=null;
 function stop(){revision++;motion?.cancel();motion=null;closing=null;dialog.classList.remove('is-closing');}
 function present(fresh){stop();if(reduced||!dialog.animate)return;const target=fresh?dialog:dialog.querySelector('#panel-body');if(!target)return;motion=target.animate(fresh?[{opacity:0,transform:'translateY(9px) scale(.98)'},{opacity:1,transform:'translateY(0) scale(1)'}]:[{opacity:.35,transform:'translateY(3px)'},{opacity:1,transform:'translateY(0)'}],{duration:fresh?190:120,easing:'cubic-bezier(.2,.8,.2,1)'});}
 function close(value){if(!dialog.open)return Promise.resolve();if(closing)return closing;const token=++revision;motion?.cancel();if(reduced||!dialog.animate){nativeClose(value);return Promise.resolve();}dialog.classList.add('is-closing');motion=dialog.animate([{opacity:1,transform:'translateY(0) scale(1)'},{opacity:0,transform:'translateY(5px) scale(.985)'}],{duration:140,easing:'ease-in',fill:'forwards'});closing=motion.finished.catch(()=>{}).then(()=>{if(token!==revision)return;nativeClose(value);motion?.cancel();motion=null;closing=null;dialog.classList.remove('is-closing');});return closing;}
 dialog.close=close;dialog.addEventListener('cancel',event=>{event.preventDefault();close();});return {present};
}
