(() => {
  'use strict';
  const M=window.PacaMotion;
  M.mount(signal=>{
    const catalog=document.querySelector('#catalogo');
    const backdrop=document.createElement('div');backdrop.className='catalog-atmosphere';backdrop.setAttribute('aria-hidden','true');
    const images=[new Image(),new Image()];images.forEach(img=>{img.alt='';img.decoding='async';backdrop.append(img);});catalog.prepend(backdrop);
    let active=0,current='',request=0,clock,top=0,height=1,progress=.5,desired=.5;
    function show(entry){
      if(!entry||entry.src===current)return;current=entry.src;const revision=++request,next=1-active,img=images[next];
      img.onload=()=>{if(signal.aborted||revision!==request)return;images[active].classList.remove('is-current');img.classList.add('is-current');active=next;};
      img.src=entry.src;if(img.complete&&img.naturalWidth)img.onload();
    }
    function update(){desired=Math.max(0,Math.min(1,(innerHeight+scrollY-top)/(innerHeight+height)));clock?.request();}
    function measure(){top=catalog.getBoundingClientRect().top+scrollY;height=catalog.offsetHeight;update();}
    clock=M.section(backdrop,(now,dt,reduced)=>{
      progress=reduced?.5:progress+(desired-progress)*(1-Math.exp(-dt/180));
      backdrop.style.transform=reduced?'none':`translateY(${(progress-.5)*46}px) scale(${1.05+progress*.1})`;
      return !reduced&&Math.abs(progress-desired)>.0001;
    },signal);
    document.addEventListener('paca:catalog-current',event=>show(event.detail.entry),{signal});
    show(window.PacaCatalog?.entries[0]);
    addEventListener('scroll',update,{passive:true,signal});addEventListener('resize',measure,{passive:true,signal});
    const resize=new ResizeObserver(measure);resize.observe(catalog);measure();
    return()=>{request++;resize.disconnect();images.forEach(img=>img.onload=null);backdrop.remove();};
  });
  M.mount(signal=>{
    const faq=document.querySelector('.faq'),ns='http://www.w3.org/2000/svg';
    const sky=document.createElementNS(ns,'svg');sky.classList.add('faq-stars');sky.setAttribute('viewBox','0 0 1000 500');sky.setAttribute('preserveAspectRatio','none');sky.setAttribute('aria-hidden','true');
    const paths=['M-80 70 Q350 10 1100 100','M-60 350 C200 420 380 50 520 170 C640 280 500 420 420 280 C360 160 560 110 630 250 S850 420 1100 220','M-80 220 C180 50 420 480 610 160 S820 160 1100 320','M80 550 Q310 300 1080 210','M-80 340 C260 390 350 110 430 210 S500 360 700 240 S870 60 1100 80','M-80 130 L1100 390'];
    paths.forEach((d,index)=>{const path=document.createElementNS(ns,'path');path.setAttribute('d',d);path.style.setProperty('--star-delay',`${-index*2.9}s`);path.style.setProperty('--star-duration',`${12+index*2}s`);sky.append(path);});faq.append(sky);
    const observer=new IntersectionObserver(records=>faq.classList.toggle('is-stars-visible',records[0].isIntersecting));observer.observe(faq);
    const visibility=()=>{sky.style.visibility=document.hidden?'hidden':'visible';sky.classList.toggle('is-tab-hidden',document.hidden);};document.addEventListener('visibilitychange',visibility,{signal});
    return()=>{observer.disconnect();sky.remove();faq.classList.remove('is-stars-visible');};
  });
  M.mount(signal=>{
    const fine=matchMedia('(hover: hover) and (pointer: fine)');
    const flower=document.createElement('span');flower.className='cursor-blossom';flower.setAttribute('aria-hidden','true');
    flower.innerHTML='<svg viewBox="0 0 40 40"><g fill="none" stroke="currentColor" stroke-width="1.2"><ellipse cx="20" cy="20" rx="7" ry="17"/><ellipse cx="20" cy="20" rx="7" ry="17" transform="rotate(60 20 20)"/><ellipse cx="20" cy="20" rx="7" ry="17" transform="rotate(120 20 20)"/><circle cx="20" cy="20" r="3"/></g></svg>';document.body.append(flower);
    let frame=0,x=0,y=0,tx=0,ty=0,angle=0,seen=false;
    const cancel=()=>{cancelAnimationFrame(frame);frame=0;};
    const allowed=()=>fine.matches&&!M.reduced.matches&&!M.paused&&!document.hidden&&!document.querySelector('dialog[open]');
    function paint(){frame=0;if(!allowed()){flower.classList.remove('is-visible');return;}x+=(tx-x)*.17;y+=(ty-y)*.17;angle+=.35;flower.style.transform=`translate3d(${x+16}px,${y+16}px,0) rotate(${angle}deg)`;if(Math.abs(tx-x)+Math.abs(ty-y)>.1)frame=requestAnimationFrame(paint);}
    document.addEventListener('pointermove',event=>{
      if(event.pointerType==='touch'||!allowed())return;
      tx=event.clientX;ty=event.clientY;if(!seen){x=tx;y=ty;seen=true;}flower.classList.add('is-visible');if(!frame)frame=requestAnimationFrame(paint);
    },{passive:true,signal});
    const hide=()=>{flower.classList.remove('is-visible');cancel();};
    document.documentElement.addEventListener('pointerleave',hide,{signal});
    document.addEventListener('visibilitychange',hide,{signal});document.addEventListener('paca:motion-preference',hide,{signal});M.reduced.addEventListener('change',hide,{signal});fine.addEventListener('change',hide,{signal});
    // Native cursors and pointer events are preserved, including dialogs and links.
    const dialogs=new MutationObserver(()=>{if(document.querySelector('dialog[open]'))hide();});document.querySelectorAll('dialog').forEach(dialog=>dialogs.observe(dialog,{attributes:true,attributeFilter:['open']}));
    return()=>{cancel();dialogs.disconnect();flower.remove();};
  });
})();
