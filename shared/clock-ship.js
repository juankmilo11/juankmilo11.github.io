/* One lightweight DOM ship, sharing the clock's existing collision surface. */
(() => {
  'use strict';
  const node = document.querySelector('#reloj');
  if (!node) return;
  const keys = new Set();
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const directions = {ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0],ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1]};
  let launched=false, appOpen=false, suspended=false, frame=0, last=0, hue=195, hits=0;
  let x=0,y=0,vx=0,vy=0,width=0,height=0,angle=0,heading=0,blocks=[];
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  function available(){return launched&&!appOpen&&!document.hidden&&!suspended;}
  function shape(){
    const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
    const w=Math.max(width*.82,width*c+height*s),h=Math.max(height*.65,width*s+height*c);
    return {x:x+(width-w)/2,y:y+(height-h)/2,width:w,height:h,radius:13};
  }
  function publish(){
    node.style.left=`${x.toFixed(2)}px`;node.style.top=`${y.toFixed(2)}px`;node.style.right='auto';
    node.style.setProperty('--ship-hue',hue);
    node.style.setProperty('--ship-angle',`${angle}rad`);
    node.style.setProperty('--thrust-angle',`${heading-angle}rad`);
    node.classList.toggle('ship-moving',Math.hypot(vx,vy)>12);
    window.dispatchEvent(new CustomEvent('jk:ship-move',{detail:{...shape(),vx,vy}}));
  }
  function measure(){
    width=node.offsetWidth;height=node.offsetHeight;
    if(!launched){x=innerWidth-width-(innerWidth<600?16:26);y=innerWidth<600?18:23;}
    x=clamp(x,0,Math.max(0,innerWidth-width));y=clamp(y,0,Math.max(0,innerHeight-height));
    blocks=[...document.querySelectorAll('.titulo,.pausa-orbitas,.ship-pad')].map(element=>element.getBoundingClientRect()).filter(rect=>rect.width&&rect.height);
    publish();
  }
  function boundary(){
    let hit=false;
    const hull=shape(),padX=(hull.width-width)/2,padY=(hull.height-height)/2;
    const left=padX,top=padY,right=Math.max(left,innerWidth-width-padX),bottom=Math.max(top,innerHeight-height-padY);
    if(x<left){x=left;if(vx<0){vx=-vx*.8;hit=true;}}
    if(x>right){x=right;if(vx>0){vx=-vx*.8;hit=true;}}
    if(y<top){y=top;if(vy<0){vy=-vy*.8;hit=true;}}
    if(y>bottom){y=bottom;if(vy>0){vy=-vy*.8;hit=true;}}
    if(hit){hue=(hue+83)%360;hits++;}
    for(const block of blocks){
      const hull=shape();
      if(hull.x+hull.width<=block.left||hull.x>=block.right||hull.y+hull.height<=block.top||hull.y>=block.bottom)continue;
      const exits=[{d:Math.abs(hull.x+hull.width-block.left),axis:'x',p:block.left-width-padX,sign:-1},{d:Math.abs(block.right-hull.x),axis:'x',p:block.right+padX,sign:1},{d:Math.abs(hull.y+hull.height-block.top),axis:'y',p:block.top-height-padY,sign:-1},{d:Math.abs(block.bottom-hull.y),axis:'y',p:block.bottom+padY,sign:1}].filter(exit=>exit.axis==='x'?exit.p>=left&&exit.p<=right:exit.p>=top&&exit.p<=bottom).sort((a,b)=>a.d-b.d);
      const exit=exits[0];if(!exit)continue;
      if(exit.axis==='x'){x=exit.p;vx=exit.sign*Math.abs(vx)*.65;}else{y=exit.p;vy=exit.sign*Math.abs(vy)*.65;}
    }
  }
  function tick(now){
    frame=0;if(!available())return;
    const dt=Math.min(.04,(now-(last||now))/1000);last=now;
    let ax=0,ay=0;for(const key of keys){const direction=directions[key];if(direction){ax+=direction[0];ay+=direction[1];}}
    const magnitude=Math.hypot(ax,ay)||1;
    if(ax||ay){vx+=ax/magnitude*680*dt;vy+=ay/magnitude*680*dt;}else{const decay=Math.exp(-6.5*dt);vx*=decay;vy*=decay;}
    const speed=Math.hypot(vx,vy);if(speed>260){vx*=260/speed;vy*=260/speed;}
    if(speed>8)heading=Math.atan2(vy,vx);
    const turn=Math.atan2(Math.sin(heading-angle),Math.cos(heading-angle));
    angle+=turn*(reduced.matches?1:1-Math.exp(-dt*9));
    x+=vx*dt;y+=vy*dt;boundary();publish();
    if(keys.size||Math.hypot(vx,vy)>1||Math.abs(turn)>.003)frame=requestAnimationFrame(tick);else{vx=vy=0;last=0;publish();}
  }
  function wake(){if(available()&&!frame){last=0;frame=requestAnimationFrame(tick);}}
  function stop(){cancelAnimationFrame(frame);frame=0;last=0;keys.clear();vx=vy=0;publish();}
  function keyOf(event){return event.key.length===1?event.key.toLowerCase():event.key;}
  document.addEventListener('keydown',event=>{
    const key=keyOf(event);
    if(!directions[key]||!available()||event.ctrlKey||event.metaKey||event.altKey||event.defaultPrevented||event.target.closest('input,textarea,select,[contenteditable=true],iframe'))return;
    event.preventDefault();keys.add(key);wake();
  });
  document.addEventListener('keyup',event=>{keys.delete(keyOf(event));});
  document.querySelectorAll('[data-ship-key]').forEach(button=>{
    button.addEventListener('pointerdown',event=>{if(!available())return;event.preventDefault();button.setPointerCapture(event.pointerId);keys.add(button.dataset.shipKey);wake();});
    for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,()=>keys.delete(button.dataset.shipKey));
  });
  window.addEventListener('jk:launch',()=>{launched=true;node.setAttribute('aria-label','Reloj nave · mover con flechas o WASD');measure();});
  window.addEventListener('jk:rotation',event=>node.classList.toggle('clock-glitch',Number.parseFloat(event.detail?.seconds)<=.5));
  window.addEventListener('jk:app-focus',event=>{appOpen=Boolean(event.detail?.open);if(appOpen)stop();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('blur',stop);
  window.addEventListener('resize',()=>{stop();measure();});
  window.addEventListener('pagehide',()=>{suspended=true;stop();});
  window.addEventListener('pageshow',()=>{suspended=false;measure();});
  document.fonts?.ready.then(measure);
  measure();
  window.JKClockShip={get available(){return available();},snapshot:()=>({launched,active:available(),x,y,width,height,vx,vy,hue,hits,angle,heading,hull:shape()})};
})();
