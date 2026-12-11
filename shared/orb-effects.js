/* Three orbiting electrons and bounded collision sparks; no extra WebGL context. */
(() => {
  'use strict';
  const canvas = document.createElement('canvas');
  canvas.className = 'orb-effects-canvas'; canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const context = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sparks = [], targets = new Map();
  const MAX_SPARKS = 120;
  let frame = 0, last = 0, time = 0, appOpen = false, suspended = false;
  let width = innerWidth, height = innerHeight, collisions = 0;
  let hover=null;
  const assemblies=[];
  const ORBIT_PLANES=[{tilt:1.10,roll:.08,phase:.3},{tilt:1.04,roll:1.13,phase:2.45},{tilt:1.18,roll:-1.03,phase:4.55}];
  const MAX_ASSEMBLIES=2;
  let orbitalStats={visibleElectrons:0,hiddenElectrons:0,frontSegments:0,backSegments:0,occludedSegments:0};
  function resize() {
    width = innerWidth; height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(800000 / (width * height)));
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0); wake();
  }
  function available() {return !document.hidden && !appOpen && !suspended;}
  function wake() {if (!frame && available() && (sparks.length || assemblies.length)) {last = 0; frame = requestAnimationFrame(tick);}}
  function stop() {cancelAnimationFrame(frame); frame = 0; last = 0;}
  function burst({x, y, hue, speed = 120}) {
    const count = reduced.matches ? 3 : 12;
    for (let i = 0; i < count; i++) {
      if (sparks.length >= MAX_SPARKS) sparks.shift();
      const angle = i / count * Math.PI * 2 + Math.random() * .35;
      const velocity = Math.min(130, 25 + speed * .12) * (.6 + Math.random() * .4);
      sparks.push({x,y,vx:Math.cos(angle)*velocity,vy:Math.sin(angle)*velocity,age:0,life:reduced.matches?.18:.65,hue:(hue+i*4)%360});
    }
    wake();
  }
  function pointOnOrbit(assembly,plane,phase,result={}){
    const radius=assembly.r*(1.29+assembly.energy*.065);
    const tilt=plane.tilt+assembly.tiltY*.10;
    const roll=plane.roll+Math.sin(time*.11+plane.phase)*.055+assembly.tiltX*.12;
    const circleX=Math.cos(phase)*radius,circleY=Math.sin(phase)*radius*Math.cos(tilt);
    const z=Math.sin(phase)*radius*Math.sin(tilt);
    const perspective=1+z/(assembly.r*6);
    const dx=(circleX*Math.cos(roll)-circleY*Math.sin(roll))*perspective;
    const dy=(circleX*Math.sin(roll)+circleY*Math.cos(roll))*perspective;
    const distance=Math.hypot(dx,dy);
    result.x=assembly.x+dx;result.y=assembly.y+dy;result.z=z;result.distance=distance;result.hidden=z<0&&distance<assembly.r*1.015;return result;
  }
  function drawAssembly(assembly,dt){
    const physical=targets.get(assembly.id)||assembly.fallback;
    const body=window.JKOrbSurfaces?.getDisplayedBody?.(assembly.id)||physical;
    if(physical.held){assembly.target=1;assembly.linger=1.4;}else if(!hover||hover.id!==assembly.id){assembly.linger=Math.max(0,(assembly.linger||0)-dt);assembly.target=assembly.linger>0?1:0;}
    if(physical.broken){assembly.target=0;assembly.fade=0;if(hover?.id===assembly.id)hover=null;return;}
    if(!Number.isFinite(body.r)||body.r<2){assembly.fade=0;return;}
    const speed=Math.hypot(body.x-assembly.lastX,body.y-assembly.lastY)/Math.max(.008,dt);
    const dx=body.x-assembly.lastX,dy=body.y-assembly.lastY;
    const follow=1-Math.exp(-dt*8);
    assembly.energy+=(Math.min(1,speed/650)-assembly.energy)*follow;
    assembly.tiltX+=((reduced.matches?0:Math.max(-1,Math.min(1,dx/Math.max(1,assembly.r*.15))))-assembly.tiltX)*follow;
    assembly.tiltY+=((reduced.matches?0:Math.max(-1,Math.min(1,dy/Math.max(1,assembly.r*.15))))-assembly.tiltY)*follow;
    assembly.lastX=assembly.x=body.x;assembly.lastY=assembly.y=body.y;assembly.r=body.r;
    const delta=((body.hue-assembly.hue+540)%360)-180;
    assembly.hue=(assembly.hue+delta*follow+360)%360;
    assembly.phase+=dt*(reduced.matches?.16:1.65+assembly.energy*.65);
    assembly.fade+=(assembly.target-assembly.fade)*(1-Math.exp(-dt*9));
    for(let index=0;index<ORBIT_PLANES.length;index++){
      const plane=ORBIT_PLANES[index];
      const phase=assembly.phase*(index===1?-.94:1+index*.045)+plane.phase;
      const point=pointOnOrbit(assembly,plane,phase);
      if(point.hidden){orbitalStats.hiddenElectrons++;continue;}
      orbitalStats.visibleElectrons++;
      const alpha=assembly.fade*(point.z>=0?.95:.5);
      const particleHue=(time*100+index*120)%360;
      context.globalAlpha=alpha*(reduced.matches?1:.7+.3*Math.sin(time*7+index)**2);context.strokeStyle=`hsl(${particleHue} 100% 80%)`;context.lineWidth=1.15;
      context.shadowColor=`hsl(${particleHue} 100% 65%)`;context.shadowBlur=reduced.matches?4:8;
      const r=2.1+Math.max(0,point.z/assembly.r)*.65;
      const fill=context.createRadialGradient(point.x-r*.3,point.y-r*.4,.1,point.x,point.y,r);
      fill.addColorStop(0,'#fffef0');fill.addColorStop(.3,`hsl(${particleHue} 100% 83%)`);fill.addColorStop(1,`hsl(${particleHue} 95% 45%)`);
      context.fillStyle=fill;context.beginPath();context.arc(point.x,point.y,r,0,Math.PI*2);context.fill();
    }
    context.shadowBlur=0;

  }
  function tick(now) {
    frame=0;if(!available())return;
    const dt=Math.min(.04,(now-(last||now-16))/1000);last=now;time+=dt;
    context.clearRect(0,0,width,height);
    orbitalStats={visibleElectrons:0,hiddenElectrons:0,frontSegments:0,backSegments:0,occludedSegments:0};
    for(let i=assemblies.length-1;i>=0;i--){
      const assembly=assemblies[i];drawAssembly(assembly,dt);
      if(!assembly.target&&assembly.fade<.01)assemblies.splice(i,1);
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]; p.age += dt;
      if (p.age >= p.life) {sparks.splice(i,1); continue;}
      p.x += p.vx*dt; p.y += p.vy*dt;p.hue=(p.hue+dt*90)%360;
      context.globalAlpha = (1-p.age/p.life)**2;
      context.strokeStyle = `hsl(${p.hue} 100% 72%)`; context.lineWidth = 2;
      context.shadowColor = `hsl(${p.hue} 100% 55%)`; context.shadowBlur = 8;
      context.beginPath(); context.moveTo(p.x,p.y); context.lineTo(p.x-p.vx*.035,p.y-p.vy*.035); context.stroke();
    }
    context.shadowBlur = 0;
    context.globalAlpha=1;
    if (!frame&&(sparks.length || assemblies.length)) frame=requestAnimationFrame(tick);
  }
  window.addEventListener('jk:orb-collision',event=>{collisions++;burst(event.detail);});
  window.addEventListener('jk:orb-hover',event=>{
    const detail=event.detail;
    if(detail.active){
      hover=detail;assemblies.forEach(assembly=>assembly.target=0);
      let assembly=assemblies.find(item=>item.id===detail.id);
      if(!assembly){
        if(assemblies.length>=MAX_ASSEMBLIES){assemblies.sort((a,b)=>a.fade-b.fade);assemblies.shift();}
        assembly={id:detail.id,fallback:detail,x:detail.x,y:detail.y,r:detail.r,hue:detail.hue,lastX:detail.x,lastY:detail.y,tiltX:0,tiltY:0,energy:0,phase:0,fade:0,target:1,linger:1.4};
        assemblies.push(assembly);
      }else{assembly.target=1;assembly.linger=1.4;}
    }else{
      if(hover?.id===detail.id)hover=null;
      const assembly=assemblies.find(item=>item.id===detail.id);if(assembly){const body=targets.get(assembly.id);assembly.target=1;assembly.linger=1.1;}
    }
    wake();
  });
  window.addEventListener('jk:orb-damage',event=>burst({...event.detail,speed:180}));
  window.addEventListener('jk:orbs-painted',event=>{targets.clear();for(const body of event.detail.bodies)targets.set(body.id,body);});
  window.addEventListener('jk:app-focus',event=>{appOpen=Boolean(event.detail.open);if(appOpen){hover=null;assemblies.forEach(a=>{a.target=0;a.linger=0;});stop();}else wake();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){hover=null;assemblies.forEach(a=>{a.target=0;a.linger=0;});stop();}else wake();});
  window.addEventListener('pagehide',()=>{suspended=true;stop();});
  window.addEventListener('pageshow',()=>{suspended=false;wake();});
  window.addEventListener('resize',resize);
  resize();
  window.JKOrbEffects={snapshot:()=>{
    const current=assemblies.find(a=>a.target)||assemblies[0];
    return {sparks:sparks.length,shards:0,maxSparks:MAX_SPARKS,collisions,hovering:hover?.id||null,orbitParticles:assemblies.filter(a=>a.fade>.01).length*3,orbitalPlanes:3,maxOrbitParticles:MAX_ASSEMBLIES*3,orbitOcclusion:true,orbitTrajectories:false,orbitRgbHue:(time*100)%360,...orbitalStats,orbitEnergy:current?.energy||0,orbitCenter:current?{x:current.x,y:current.y,r:current.r,hue:current.hue}:null,orbitAssemblies:assemblies.length,maxOrbitAssemblies:MAX_ASSEMBLIES,active:Boolean(frame)};
  }};
})();
