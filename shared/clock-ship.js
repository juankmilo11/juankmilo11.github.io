/* A gated chrome clock that unfolds into a finned cruiser. */
(() => {
  'use strict';
  const node=document.querySelector('#reloj'),controls=window.JKShipControls;
  if(!node||!controls)return;
  const hardware=document.createElement('span');
  hardware.className='clock-hardware';hardware.setAttribute('aria-hidden','true');
  hardware.innerHTML='<i class="clock-fastener fastener-nw"></i><i class="clock-fastener fastener-ne"></i><i class="clock-fastener fastener-sw"></i><i class="clock-fastener fastener-se"></i><i class="clock-case-rail rail-upper"></i><i class="clock-case-rail rail-lower"></i><i class="clock-case-joint joint-left"></i><i class="clock-case-joint joint-right"></i>';
  node.prepend(hardware);
  const ship=node.querySelector('.cadillac-ship');
  if(ship){
    const linkage=document.createElementNS('http://www.w3.org/2000/svg','g');
    linkage.classList.add('cruiser-linkage');
    linkage.innerHTML='<path class="linkage-upper" d="M34 44L39 29 58 24M43 43L52 29"/><path class="linkage-lower" d="M34 56L39 71 58 76M43 57L52 71"/><circle cx="39" cy="29" r="2"/><circle cx="39" cy="71" r="2"/>';
    ship.insertBefore(linkage,ship.firstElementChild?.nextElementSibling||null);
  }
  const pad=document.querySelector('.ship-joystick');
  const coarse=matchMedia('(pointer:coarse)'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  const keys=new Set(),directions={ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0],ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1]};
  const joy={x:0,y:0,dx:0,dy:0,inputX:0,inputY:0,pointer:null,initialized:false};
  let launched=false,armed=false,appOpen=false,suspended=false,frame=0,last=0,hue=195,hits=0;
  let x=0,y=0,vx=0,vy=0,width=0,height=0,angle=0,heading=0,blocks=[];
  let returnFlight=null;
  let deploy=0,target=0,from=0,transformTime=0,idle=0;
  let turbo=0,turboUntil=0,lastDirection='',lastPress=-Infinity,joyDirection='';
  const OPEN_SECONDS=1.55,CLOSE_SECONDS=1.45;
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  function segment(start,end){const t=clamp((deploy-start)/(end-start),0,1);return t*t*(3-2*t);}
  function sequence(){return {case:segment(.015,.34),hull:segment(.12,.79),fins:segment(.34,.96),cockpit:segment(.46,.92),ignition:segment(.81,1)};}
  function surface(){return launched&&!appOpen&&!document.hidden&&!suspended;}
  function available(){return surface()&&armed&&(!coarse.matches||target===1);}
  function shape(){
    const phases=sequence();
    const length=width,breadth=height+Math.max(deploy,phases.fins)*5,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle));
    const w=Math.max(width*.82,length*c+breadth*s),h=Math.max(height*.65,length*s+breadth*c);
    return {x:x+(width-w)/2,y:y+(height-h)/2,width:w,height:h,radius:Math.min(height/4,w/2,h/2)};
  }
  function publishJoy(){
    if(!pad)return;
    const visible=surface()&&armed&&coarse.matches&&target===1&&deploy>.04;
    document.body.classList.toggle('ship-touch-pilot',visible);
    pad.hidden=!visible;
    pad.style.left=`${joy.x}px`;pad.style.top=`${joy.y}px`;
    pad.style.setProperty('--joy-dx',`${joy.dx}px`);pad.style.setProperty('--joy-dy',`${joy.dy}px`);
    pad.classList.toggle('joy-held',joy.pointer!==null);
    window.dispatchEvent(new CustomEvent('jk:joystick-move',{detail:{visible,x:joy.x-28,y:joy.y-28,width:56,height:56,radius:28}}));
  }
  function publish(){
    node.style.left=`${x.toFixed(2)}px`;node.style.top=`${y.toFixed(2)}px`;node.style.right='auto';
    node.style.setProperty('--ship-hue',hue);node.style.setProperty('--ship-angle',`${angle}rad`);
    node.style.setProperty('--thrust-angle',`${heading-angle}rad`);node.style.setProperty('--deploy',deploy.toFixed(4));
    for(const [part,value]of Object.entries(sequence()))node.style.setProperty(`--deploy-${part}`,value.toFixed(4));
    node.dataset.mode=controls.phase(deploy,target);node.dataset.armed=String(armed);
    node.classList.toggle('ship-moving',target===1&&Math.hypot(vx,vy)>12);
    node.classList.toggle('ship-turbo',target===1&&turbo>0);
    node.setAttribute('aria-pressed',String(target===1));
    window.dispatchEvent(new CustomEvent('jk:ship-move',{detail:{...shape(),vx,vy,flightActive:(armed||Boolean(returnFlight))&&target===1&&deploy>.04}}));
    publishJoy();
  }
  function measure(){
    width=node.offsetWidth;height=node.offsetHeight;
    if(!launched){x=innerWidth-width-(innerWidth<600?16:26);y=innerWidth<600?18:23;}
    blocks=[...document.querySelectorAll('.titulo,.pausa-orbitas')].map(e=>e.getBoundingClientRect()).filter(r=>r.width&&r.height);
    if(!joy.initialized){joy.x=innerWidth*.82;joy.y=innerHeight*.76;joy.initialized=true;}
    joy.x=clamp(joy.x,28,innerWidth-28);joy.y=clamp(joy.y,28,innerHeight-28);
    boundary();publish();
  }
  function boundary(){
    const hull=shape(),padX=(hull.width-width)/2,padY=(hull.height-height)/2;
    const left=padX,top=padY,right=Math.max(left,innerWidth-width-padX),bottom=Math.max(top,innerHeight-height-padY);
    let hit=false;
    if(x<left){x=left;if(vx<0){vx=-vx*.8;hit=true;}}
    if(x>right){x=right;if(vx>0){vx=-vx*.8;hit=true;}}
    if(y<top){y=top;if(vy<0){vy=-vy*.8;hit=true;}}
    if(y>bottom){y=bottom;if(vy>0){vy=-vy*.8;hit=true;}}
    if(hit){hue=(hue+83)%360;hits++;}
    for(const block of blocks){
      const box=shape();
      if(box.x+box.width<=block.left||box.x>=block.right||box.y+box.height<=block.top||box.y>=block.bottom)continue;
      const exits=[{d:Math.abs(box.x+box.width-block.left),axis:'x',p:block.left-width-padX,sign:-1},{d:Math.abs(block.right-box.x),axis:'x',p:block.right+padX,sign:1},{d:Math.abs(box.y+box.height-block.top),axis:'y',p:block.top-height-padY,sign:-1},{d:Math.abs(block.bottom-box.y),axis:'y',p:block.bottom+padY,sign:1}].filter(e=>e.axis==='x'?e.p>=left&&e.p<=right:e.p>=top&&e.p<=bottom).sort((a,b)=>a.d-b.d);
      const exit=exits[0];if(!exit)continue;
      if(exit.axis==='x'){x=exit.p;vx=exit.sign*Math.abs(vx)*.65;}else{y=exit.p;vy=exit.sign*Math.abs(vy)*.65;}
    }
  }
  function setTarget(next){
    if(next===target)return;
    target=next;from=deploy;transformTime=0;idle=0;
    if(!next)releaseJoystick();
    wake();
  }
  function requestFlight(){if(!armed||!surface())return false;returnFlight=null;node.classList.remove('ship-returning');setTarget(1);idle=0;wake();return true;}
  function directionalPress(dx,dy){
    const direction=`${dx},${dy}`,now=performance.now();
    if(direction===lastDirection&&now-lastPress<=320){turbo=.85;turboUntil=now+850;lastDirection='';lastPress=-Infinity;}
    else{lastDirection=direction;lastPress=now;}
  }
  function tick(now){
    frame=0;if(!surface())return;
    const elapsed=Math.min(.25,(now-(last||now))/1000),dt=Math.min(.04,elapsed);last=now;
    turbo=Math.max(0,(turboUntil-now)/1000);
    if(deploy!==target){
      transformTime+=elapsed;const t=Math.min(1,transformTime/(reduced.matches?.16:target?OPEN_SECONDS:CLOSE_SECONDS));
      const ease=t*t*t*(10+t*(-15+t*6));deploy=from+(target-from)*ease;
      if(t===1)deploy=target;
    }
    if(returnFlight){
      const f=returnFlight;f.elapsed+=elapsed;
      const t=clamp(f.elapsed/f.duration,0,1),ease=t*t*t*(10+t*(-15+t*6));
      const home={x:innerWidth-width-(innerWidth<600?16:26),y:innerWidth<600?18:23};
      const dx=home.x-f.x,dy=home.y-f.y,distance=Math.hypot(dx,dy)||1;
      const c1={x:clamp(f.x+f.launchX,0,innerWidth-width),y:clamp(f.y+f.launchY,0,innerHeight-height)};
      const c2={x:home.x-Math.min(180,distance*.4),y:home.y+Math.min(48,distance*.08)};
      const u=1-ease;
      const nx=u*u*u*f.x+3*u*u*ease*c1.x+3*u*ease*ease*c2.x+ease**3*home.x;
      const ny=u*u*u*f.y+3*u*u*ease*c1.y+3*u*ease*ease*c2.y+ease**3*home.y;
      node.classList.add('ship-returning');
      vx=elapsed?(nx-x)/elapsed:0;vy=elapsed?(ny-y)/elapsed:0;x=nx;y=ny;
      if(Math.hypot(vx,vy)>2)heading=Math.atan2(vy,vx);
      const dock=clamp((t-.66)/.34,0,1);
      // Unwrap before easing toward the dock: multiplying a wrapped angle
      // directly can cause an abrupt turn at the -PI/PI boundary.
      heading=angle+Math.atan2(Math.sin(heading-angle),Math.cos(heading-angle));
      heading+=(Math.atan2(Math.sin(-heading),Math.cos(-heading)))*(dock*dock*(3-2*dock));
      const turn=Math.atan2(Math.sin(heading-angle),Math.cos(heading-angle));
      angle+=turn*(reduced.matches?1:1-Math.exp(-dt*8));
      // The return is kinematic and never bounces away from the docking point.
      if(t===1){x=home.x;y=home.y;vx=vy=angle=heading=0;returnFlight=null;node.classList.remove('ship-returning');setTarget(0);}
      publish();if(!frame)frame=requestAnimationFrame(tick);return;
    }
    let ax=0,ay=0;
    if(armed&&target===1){
      for(const key of keys){const direction=directions[key];if(direction){ax+=direction[0];ay+=direction[1];}}
      ax+=joy.inputX;ay+=joy.inputY;
    }
    const magnitude=Math.hypot(ax,ay),normal=Math.max(1,magnitude);
    const boost=turbo>0?clamp(Math.min((.85-turbo)/.1,turbo/.2),0,1):0;
    if(magnitude>.01){const acceleration=680+boost*400;vx+=ax/normal*acceleration*dt*deploy;vy+=ay/normal*acceleration*dt*deploy;idle=0;}
    else{const decay=Math.exp(-6.5*dt);vx*=decay;vy*=decay;if(Math.hypot(vx,vy)<8&&deploy===target)idle+=dt;}
    const speed=Math.hypot(vx,vy),limit=260+boost*85;
    if(speed>limit){vx*=limit/speed;vy*=limit/speed;}
    if(speed>8&&target)heading=Math.atan2(vy,vx);
    if(!target)heading=0;
    const turn=Math.atan2(Math.sin(heading-angle),Math.cos(heading-angle));
    angle+=turn*(reduced.matches?1:1-Math.exp(-dt*9));
    x+=vx*dt;y+=vy*dt;boundary();
    if(target&&idle>=3.25)setTarget(0);
    if(!target&&deploy===0&&speed<1&&Math.abs(angle)<.003){angle=0;vx=vy=0;}
    publish();
    if(target||deploy!==target||Math.hypot(vx,vy)>1||Math.abs(turn)>.003){if(!frame)frame=requestAnimationFrame(tick);}
    else last=0;
  }
  function wake(){if(surface()&&!frame){last=0;frame=requestAnimationFrame(tick);}}
  function releaseJoystick(){
    const pointer=joy.pointer;joy.pointer=null;joy.dx=joy.dy=joy.inputX=joy.inputY=0;joyDirection='';
    if(pointer!==null&&pad?.hasPointerCapture(pointer))pad.releasePointerCapture(pointer);
    publishJoy();
  }
  function stop(){cancelAnimationFrame(frame);frame=0;last=0;turbo=turboUntil=0;lastDirection='';lastPress=-Infinity;keys.clear();releaseJoystick();vx=vy=0;publish();}
  function keyOf(e){return e.key.length===1?e.key.toLowerCase():e.key;}
  document.addEventListener('keydown',e=>{
    const key=keyOf(e);
    if(!directions[key]||!available()||e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||e.target.closest('input,textarea,select,[contenteditable=true],iframe'))return;
    e.preventDefault();requestFlight();if(!e.repeat&&!keys.has(key))directionalPress(...directions[key]);keys.add(key);wake();
  });
  document.addEventListener('keyup',e=>keys.delete(keyOf(e)));
  node.addEventListener('click',requestFlight);
  pad?.addEventListener('pointerdown',e=>{
    if(!available()||e.button!==0||joy.pointer!==null)return;
    e.preventDefault();joy.pointer=e.pointerId;pad.setPointerCapture(e.pointerId);publishJoy();
  });
  document.addEventListener('pointerdown',e=>{
    if(!pad||!coarse.matches||!available()||target!==1||e.button!==0||joy.pointer!==null||e.target.closest('button,a,input,textarea,select,iframe,.ventana,.titulo,[role=dialog]'))return;
    // Empty space is a new local origin; existing controls keep their gestures.
    joy.x=clamp(e.clientX,28,innerWidth-28);joy.y=clamp(e.clientY,28,innerHeight-28);
    joy.dx=joy.dy=joy.inputX=joy.inputY=0;joy.pointer=e.pointerId;
    pad.setPointerCapture(e.pointerId);publishJoy();
  });
  pad?.addEventListener('pointermove',e=>{
    if(joy.pointer!==e.pointerId)return;
    let dx=e.clientX-joy.x,dy=e.clientY-joy.y,distance=Math.hypot(dx,dy);
    // Beyond the leash the base follows the finger; short gestures stay anchored.
    if(distance>48){joy.x=clamp(e.clientX-dx/distance*48,28,innerWidth-28);joy.y=clamp(e.clientY-dy/distance*48,28,innerHeight-28);dx=e.clientX-joy.x;dy=e.clientY-joy.y;distance=Math.hypot(dx,dy);}
    const input=controls.joystick(dx,dy);joy.inputX=input.x;joy.inputY=input.y;
    const direction=input.power>.35?(Math.abs(dx)>Math.abs(dy)?`${Math.sign(dx)},0`:`0,${Math.sign(dy)}`):'';
    if(direction&&direction!==joyDirection)directionalPress(...direction.split(',').map(Number));
    joyDirection=direction;
    const reach=Math.min(22,distance);joy.dx=distance?dx/distance*reach:0;joy.dy=distance?dy/distance*reach:0;
    publishJoy();wake();
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture'])pad?.addEventListener(type,releaseJoystick);
  window.addEventListener('jk:rotation',e=>{
    armed=controls.unlocked(Number.parseFloat(e.detail?.seconds));node.classList.toggle('clock-glitch',armed);
    node.title=armed?(coarse.matches?'Toca para transformar · arrastra el joystick':'Pilota con WASD o flechas'):'Yin Yang al máximo para activar la nave';
    node.setAttribute('aria-label',armed?'Reloj nave disponible · activar y pilotar':'Reloj · nave bloqueada hasta máxima velocidad del Yin Yang');
    if(!armed){turbo=turboUntil=0;lastDirection='';keys.clear();releaseJoystick();setTarget(0);}publish();
  });
  window.addEventListener('jk:orb-command',event=>{
    if(event.detail?.action!=='home'||!launched)return;
    keys.clear();releaseJoystick();turbo=turboUntil=0;
    const homeX=innerWidth-width-(innerWidth<600?16:26),homeY=innerWidth<600?18:23;
    const distance=Math.hypot(x-homeX,y-homeY);
    if(distance<2){returnFlight=null;vx=vy=0;setTarget(0);return;}
    const speed=Math.hypot(vx,vy),launch=Math.min(180,distance*.35);
    returnFlight={x,y,launchX:speed>15?vx/speed*launch:Math.min(100,distance*.25),launchY:speed>15?vy/speed*launch:Math.min(90,distance*.25),elapsed:0,duration:reduced.matches?.16:clamp(1.8+distance/650,1.8,3.5)};
    setTarget(1);wake();
  });
  window.addEventListener('jk:launch',()=>{launched=true;measure();});
  window.addEventListener('jk:app-focus',e=>{appOpen=Boolean(e.detail?.open);if(appOpen)stop();else{publish();if(returnFlight||target||deploy!==target)wake();}});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(returnFlight||target||deploy!==target)wake();});
  window.addEventListener('blur',stop);
  window.addEventListener('focus',()=>{if(returnFlight||target||deploy!==target)wake();});
  window.addEventListener('resize',()=>{stop();measure();if(returnFlight||target||deploy!==target)wake();});
  window.addEventListener('pagehide',()=>{suspended=true;stop();});
  window.addEventListener('pageshow',()=>{suspended=false;measure();if(returnFlight||target||deploy!==target)wake();});
  document.fonts?.ready.then(measure);measure();
  window.JKClockShip={get available(){return available();},snapshot:()=>({launched,armed,active:available(),mode:controls.phase(deploy,target),deploy,sequence:sequence(),openSeconds:OPEN_SECONDS,closeSeconds:CLOSE_SECONDS,returning:Boolean(returnFlight),idle,turbo,x,y,width,height,vx,vy,hue,hits,angle,heading,hull:shape(),joystick:{visible:pad?!pad.hidden:false,x:joy.x,y:joy.y,inputX:joy.inputX,inputY:joy.inputY,held:joy.pointer!==null}})};
})();
