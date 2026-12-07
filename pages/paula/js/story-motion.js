(() => {
 'use strict';
 window.PacaMotion.mount(signal=>{
  const M=window.PacaMotion,story=document.querySelector('.paca-story'),copy=story.querySelector('.paca-story-copy');
  const image=story.querySelector('.paca-story-image'),wordmark=story.querySelector('.footer-wordmark'),shade=story.querySelector('.paca-story-shade'),layers=[...wordmark.querySelectorAll('svg')];
  const picture=document.createElement('span');picture.className='story-picture';
  const photo=image.querySelector('img');picture.append(photo,shade);image.prepend(picture);
  const signature=new Image();signature.className='paula-signature';signature.src='assets/signature-paula.svg';signature.alt='Paula Daniela';signature.width=480;signature.height=140;image.append(signature);
  M.toggleControl(copy,signal);
  let progress=0,desired=0,phase=0,top=0,height=1,clock,px=0,py=0,x=0,y=0,queue=[],current='',request=0;
  function all(){return window.PacaCatalog?.allEntries||[];}
  current=all().find(entry=>new URL(entry.src,document.baseURI).href===photo.src)?.id||'';
  function advance(){
   const entries=all();if(entries.length<2)return;
   if(!queue.length){queue=entries.map(entry=>entry.id);for(let i=queue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]];}if(queue[0]===current)[queue[0],queue[1]]=[queue[1],queue[0]];}
   const entry=entries.find(entry=>entry.id===queue.shift());if(!entry)return;
   const next=new Image(),revision=++request;next.decoding='async';
   next.onload=()=>{
    if(signal.aborted||revision!==request||M.reduced.matches||M.paused||document.hidden)return;
    const previous=photo.cloneNode();previous.alt='';previous.setAttribute('aria-hidden','true');previous.className='story-previous';
    picture.querySelectorAll('.story-previous').forEach(node=>node.remove());
    if(!M.reduced.matches&&!M.paused)picture.append(previous);
    photo.src=next.src;photo.alt=entry.alt;photo.width=entry.width;photo.height=entry.height;current=entry.id;image.dataset.entry=current;
    if(previous.isConnected){const fade=previous.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(1.025)'}],{duration:650,easing:'ease-in-out',fill:'forwards'});fade.finished.then(()=>previous.remove()).catch(()=>previous.remove());}
   };
   next.onerror=()=>M.reportAsset(next.src);next.src=entry.src;
  }
  M.cycle(image,3000,advance,signal);
  image.addEventListener('pointermove',event=>{if(event.pointerType==='touch')return;const r=image.getBoundingClientRect();px=Math.max(-1,Math.min(1,(event.clientX-r.left)/r.width*2-1));py=Math.max(-1,Math.min(1,(event.clientY-r.top)/r.height*2-1));clock.request();},{passive:true,signal});
  image.addEventListener('pointerleave',()=>{px=py=0;clock.request();},{passive:true,signal});
  document.addEventListener('paca:language',()=>{const entry=all().find(entry=>entry.id===current);if(entry)photo.alt=entry.alt;},{signal});
  function update(){desired=Math.max(0,Math.min(1,(innerHeight+scrollY-top)/(innerHeight+height)));clock?.request();}
  function measure(){top=story.getBoundingClientRect().top+scrollY;height=story.offsetHeight;update();}
  clock=M.section(story,(now,dt,reduced)=>{
   progress=reduced?desired:progress+(desired-progress)*(1-Math.exp(-dt/200));phase+=dt/1000;
   x+=(px-x)*(1-Math.exp(-dt/160));y+=(py-y)*(1-Math.exp(-dt/160));
   picture.style.transform=reduced?'none':`perspective(900px) rotateX(${-y*7}deg) rotateY(${x*9}deg)`;
   const left=1-progress;
   copy.style.transform=reduced?'none':`translateY(${left*26}px)`;
   image.style.transform=reduced?'none':`translateY(${(.5-progress)*60}px) rotate(${left*2}deg)`;
   wordmark.style.transform=reduced?'none':`translateY(${left*30}px)`;
   shade.style.opacity=String(reduced?0:.3*(1-Math.min(1,progress*2)));
   const fan=reduced?0:Math.min(1,progress*1.5)*(.94+Math.sin(phase*.8)*.06);
   layers.forEach((layer,index)=>{const back=5-index;layer.style.visibility=reduced&&index<5?'hidden':'visible';layer.style.transform=`translate(${back*-7*fan}px,${back*-13*fan}px) rotate(${back*-2.5*fan}deg) scale(${.88+back*.019*fan})`;});
   story.dataset.progress=progress.toFixed(3);return !reduced;
  },signal);
  addEventListener('scroll',update,{passive:true,signal});addEventListener('resize',measure,{passive:true,signal});
  const resize=new ResizeObserver(measure);resize.observe(story);measure();
  return ()=>{request++;resize.disconnect();picture.querySelectorAll('.story-previous').forEach(node=>node.remove());image.prepend(photo,shade);picture.remove();signature.remove();delete image.dataset.entry;for(const node of [copy,image,wordmark,...layers])node.style.transform='';shade.style.opacity='';};
 });
})();
