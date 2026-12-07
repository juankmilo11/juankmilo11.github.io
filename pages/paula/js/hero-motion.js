(() => {
  'use strict';
  window.PacaMotion.mount(signal => {
    const M=window.PacaMotion,hero=document.querySelector('#inicio'),scene=hero.querySelector('.hero-scene');
    const photo=hero.querySelector('.hero-photo'),textPath=hero.querySelector('textPath'),title=hero.querySelector('h1');
    const tabs=[...hero.querySelectorAll('[data-hero]')];
    M.toggleControl(hero.querySelector('.hero-tabs'),signal);
    M.cycle(scene,3000,()=>{const active=tabs.findIndex(button=>button.getAttribute('aria-pressed')==='true');tabs[(active+1)%tabs.length].click();},signal);
    let top=0,range=1,p=0,desired=0,ribbonTime=0,clock;
    function measure(){top=hero.getBoundingClientRect().top+scrollY;range=Math.max(1,hero.offsetHeight-scene.offsetHeight);update();}
    function update(){desired=Math.max(0,Math.min(1,(scrollY-top)/range));clock?.request();}
    clock=M.section(hero,(now,dt,reduced)=>{
      p=reduced?desired:p+(desired-p)*(1-Math.exp(-Math.min(.1,dt/1000)/.14));if(Math.abs(p-desired)<.0001)p=desired;
      if(!reduced)ribbonTime+=dt/1000;
      const offset=reduced?17:17+11*Math.cos(ribbonTime*.28);
      textPath.setAttribute('startOffset',offset+'%');hero.dataset.ribbonOffset=offset.toFixed(4);
      photo.style.transform=`translateY(${-18*p}px) scale(${1.12-.08*p})`;hero.dataset.progress=p.toFixed(5);
      hero.dataset.titleReveal=title.dataset.titleReveal||'waiting';
      return !reduced;
    },signal);
    addEventListener('scroll',update,{passive:true,signal});addEventListener('resize',measure,{passive:true,signal});
    const resize=new ResizeObserver(measure);resize.observe(scene);measure();
    return ()=>{resize.disconnect();photo.style.transform='';};
  });
})();
