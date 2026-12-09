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
  trigger.addEventListener('click',()=>{
    if(core.disabled||!document.body.classList.contains('jk-entered'))return;
    core.click();
  });
  window.JKTagTitle=Object.freeze({get status(){return status;},snapshot:()=>({status,width:image.naturalWidth,height:image.naturalHeight,action:'yin-yang'})});
})();
