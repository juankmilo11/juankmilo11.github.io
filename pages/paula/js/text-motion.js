(() => {
 'use strict';
 const M=window.PacaMotion;
 M.mount(signal=>{
  for(const title of document.querySelectorAll('#hero-title,#paca-story-title')){
    const live=document.createElement('span');live.className='hero-title-live';live.append(...title.childNodes);title.append(live);
    const canvas=document.createElement('canvas');canvas.className='hero-stipple';canvas.setAttribute('aria-hidden','true');title.append(canvas);
    const ctx=canvas.getContext('2d'),mask=document.createElement('canvas'),dots=document.createElement('canvas');
    const maskCtx=mask.getContext('2d',{willReadFrequently:true}),dotCtx=dots.getContext('2d');

    const simple=matchMedia('(pointer: coarse), (max-width: 768px)');
    let clock,repeat,ready=false,entered=false,started=false,done=false,elapsed=0,samples=[],deadline=0;
    function finishTitle(){
      done=true;clearTimeout(deadline);title.classList.remove('is-stippling');canvas.hidden=true;live.style.clipPath='';
    }
    function sample(){
      if(signal.aborted||!ctx||!maskCtx||!dotCtx)return;
      const box=title.getBoundingClientRect();
      if(box.width<1||box.height<1){title.classList.remove('is-stippling');canvas.hidden=true;live.style.clipPath='';ready=false;return;}
      canvas.width=mask.width=dots.width=Math.ceil(box.width);canvas.height=mask.height=dots.height=Math.ceil(box.height);
      const walker=document.createTreeWalker(live,NodeFilter.SHOW_TEXT);
      while(walker.nextNode()){
        const node=walker.currentNode,style=getComputedStyle(node.parentElement);
        maskCtx.font=style.fontStyle+' '+style.fontWeight+' '+style.fontSize+' '+style.fontFamily;maskCtx.fillStyle=style.color;
        for(let i=0;i<node.length;i++){
          if(!node.data[i].trim())continue;
          const glyph=document.createRange();glyph.setStart(node,i);glyph.setEnd(node,i+1);const r=glyph.getBoundingClientRect();
          const ascent=maskCtx.measureText(node.data[i]).fontBoundingBoxAscent||parseFloat(style.fontSize)*.8;
          maskCtx.fillText(node.data[i],r.left-box.left,r.top-box.top+ascent);
        }
      }
      samples=[];const data=maskCtx.getImageData(0,0,mask.width,mask.height).data;
      const step=simple.matches?5:4;
      for(let y=1;y<mask.height;y+=step)for(let x=1;x<mask.width;x+=step)if(data[(y*mask.width+x)*4+3]>32)samples.push({x,y,seed:((x*17+y*31)%101)/101});
      ready=true;clock?.request();
    }
    function reveal(dt,reduced){
      if(reduced){finishTitle();return;}
      if(done)return;
      if(!entered||document.documentElement.classList.contains('paca-intro-active'))return;
      if(!ctx||!ready){if(!ctx)finishTitle();return;}
      if(!started){deadline=setTimeout(finishTitle,2600);repeat?.reset();}
      started=true;elapsed+=dt;
      if(!samples.length){
        canvas.hidden=true;title.classList.remove('is-stippling');
        const a=Math.min(1,elapsed/700);live.style.clipPath=a>=1?'':`polygon(0 0,${a*140}% 0,${a*140-40}% 100%,0 100%)`;
        if(a>=1)finishTitle();return;
      }
      const a=Math.min(1,elapsed/1500);
      if(a>=1){finishTitle();return;}
      title.classList.add('is-stippling');canvas.hidden=false;
      ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(mask,0,0);
      dotCtx.clearRect(0,0,dots.width,dots.height);dotCtx.beginPath();dotCtx.fillStyle='#fff';
      for(const point of samples){const r=.25+Math.max(0,Math.min(1,a*1.6-point.seed*.6))*4.6;dotCtx.moveTo(point.x+r,point.y);dotCtx.arc(point.x,point.y,r,0,Math.PI*2);}
      dotCtx.fill();ctx.globalCompositeOperation='destination-in';ctx.drawImage(dots,0,0);ctx.globalCompositeOperation='source-over';
    }

    function restart(){title.dataset.textReplay=String(1+Number(title.dataset.textReplay||0));clearTimeout(deadline);done=started=false;elapsed=0;clock.request();}
    clock=M.section(title,(now,dt,reduced)=>{reveal(dt,reduced);title.dataset.titleReveal=done?'complete':started?'running':'waiting';return !reduced&&!done;},signal,.15);
    const entrance=new IntersectionObserver(records=>{if(records[0].isIntersecting){entered=true;clock.request();}},{threshold:.15});entrance.observe(title);
    repeat=M.cycle(title,4000,restart,signal,()=>!done);
    const resize=new ResizeObserver(sample);resize.observe(title);
    document.addEventListener('paca:language',sample,{signal});
    const theme=new MutationObserver(sample);theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    document.fonts.ready.then(()=>{if(!signal.aborted)sample();});canvas.hidden=true;sample();
    signal.addEventListener('abort',()=>{clearTimeout(deadline);entrance.disconnect();resize.disconnect();theme.disconnect();title.classList.remove('is-stippling');canvas.remove();live.style.clipPath='';live.replaceWith(...live.childNodes);delete title.dataset.titleReveal;},{once:true});
  }
  for(const node of document.querySelectorAll('.section-heading,.artist-copy,.faq>div:first-child')){
    M.cycle(node,4000,()=>{if(node.contains(document.activeElement))return;node.classList.remove('is-revealed');void node.offsetWidth;node.classList.add('is-revealed');node.dataset.textReplay=String(1+Number(node.dataset.textReplay||0));},signal);
  }
 });
})();
