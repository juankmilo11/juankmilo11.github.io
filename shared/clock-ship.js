/* One lightweight DOM ship, sharing the clock's existing collision surface. */
(() => {
  'use strict';
  const node = document.querySelector('#reloj');
  if (!node) return;
  const keys = new Set();
  const directions = {ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0],ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1]};
  let launched=false, appOpen=false, suspended=false, frame=0, last=0, hue=195, hits=0;
  let x=0,y=0,vx=0,vy=0,width=0,height=0,blocks=[];
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  function available(){return launched&&!appOpen&&!document.hidden&&!suspended;}
  function publish(){
    node.style.left=`${x.toFixed(2)}px`;node.style.top=`${y.toFixed(2)}px`;node.style.right='auto';
    node.style.setProperty('--ship-hue',hue);
    node.classList.toggle('ship-moving',Math.hypot(vx,vy)>12);
    window.dispatchEvent(new CustomEvent('jk:ship-move',{detail:{x,y,width,height,radius:13,vx,vy}}));
  }
  function measure(){
    const rect=node.getBoundingClientRect();width=rect.width;height=rect.height;
    if(!launched){x=innerWidth-width-(innerWidth<600?16:26);y=innerWidth<600?18:23;}
    x=clamp(x,0,Math.max(0,innerWidth-width));y=clamp(y,0,Math.max(0,innerHeight-height));
    blocks=[...document.querySelectorAll('.titulo,.pausa-orbitas,.ship-pad')].map(element=>element.getBoundingClientRect()).filter(rect=>rect.width&&rect.height);
    publish();
  }
  function boundary(){
    let hit=false;
    const right=Math.max(0,innerWidth-width),bottom=Math.max(0,innerHeight-height);
    if(x<0){x=0;if(vx<0){vx=-vx*.8;hit=true;}}
    if(x>right){x=right;if(vx>0){vx=-vx*.8;hit=true;}}
    if(y<0){y=0;if(vy<0){vy=-vy*.8;hit=true;}}
    if(y>bottom){y=bottom;if(vy>0){vy=-vy*.8;hit=true;}}
    if(hit){hue=(hue+83)%360;hits++;}
    for(const block of blocks){
      if(x+width<=block.left||x>=block.right||y+height<=block.top||y>=block.bottom)continue;
      const exits=[{d:Math.abs(x+width-block.left),axis:'x',p:block.left-width,sign:-1},{d:Math.abs(block.right-x),axis:'x',p:block.right,sign:1},{d:Math.abs(y+height-block.top),axis:'y',p:block.top-height,sign:-1},{d:Math.abs(block.bottom-y),axis:'y',p:block.bottom,sign:1}].filter(exit=>exit.axis==='x'?exit.p>=0&&exit.p<=right:exit.p>=0&&exit.p<=bottom).sort((a,b)=>a.d-b.d);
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
    x+=vx*dt;y+=vy*dt;boundary();publish();
    if(keys.size||Math.hypot(vx,vy)>1)frame=requestAnimationFrame(tick);else{vx=vy=0;last=0;publish();}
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
  window.addEventListener('jk:app-focus',event=>{appOpen=Boolean(event.detail?.open);if(appOpen)stop();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('blur',stop);
  window.addEventListener('resize',()=>{stop();measure();});
  window.addEventListener('pagehide',()=>{suspended=true;stop();});
  window.addEventListener('pageshow',()=>{suspended=false;measure();});
  document.fonts?.ready.then(measure);
  measure();
  window.JKClockShip={get available(){return available();},snapshot:()=>({launched,active:available(),x,y,width,height,vx,vy,hue,hits})};
})();
