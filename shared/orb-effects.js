/* Bounded 2D light motes and glass fragments; no additional WebGL context. */
(() => {
  'use strict';
  const rules = window.JKOrbLife;
  if (!rules) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'orb-effects-canvas'; canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const context = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sparks = [], shards = [], targets = new Map();
  const MAX_SPARKS = 120, SHARDS_PER_ORB = 12;
  let frame = 0, last = 0, time = 0, world = 'road', appOpen = false, suspended = false;
  let width = innerWidth, height = innerHeight, collisions = 0;
  let hover=null,orbitAnchor=null,orbitFade=0,lastEmission=-1;
  function resize() {
    width = innerWidth; height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(800000 / (width * height)));
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0); wake();
  }
  function available() {return !document.hidden && !appOpen && !suspended;}
  function wake() {if (!frame && available() && (sparks.length || shards.length || hover || orbitFade>.01)) {last = 0; frame = requestAnimationFrame(tick);}}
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
  function tick(now) {
    frame = 0; if (!available()) return;
    const dt = Math.min(.04, (now - (last || now - 16)) / 1000); last = now; time += dt;
    context.clearRect(0,0,width,height);
    orbitFade+=(hover?1-orbitFade:-orbitFade)*(1-Math.exp(-dt*9));
    if(hover&&time-lastEmission>.6){const b=targets.get(hover.id)||hover;if(!b.broken){burst({...b,speed:35});lastEmission=time;}else hover=null;}
    if(orbitFade>.01&&orbitAnchor){
      const b=targets.get(orbitAnchor.id)||orbitAnchor;
      for(let i=0;i<3;i++){
        const a=time*(reduced.matches?.4:2.2)+i*Math.PI*2/3,r=b.r*1.04;
        const px=b.x+Math.cos(a)*r,py=b.y+Math.sin(a)*r*.67;
        context.globalAlpha=orbitFade*(.5+.5*(Math.sin(a)+1)/2);
        context.strokeStyle=`hsl(${(b.hue+i*55)%360} 100% 78%)`;context.shadowColor=context.strokeStyle;context.shadowBlur=9;context.lineWidth=1.2;
        context.beginPath();context.moveTo(b.x+Math.cos(a-.16)*r,b.y+Math.sin(a-.16)*r*.67);context.lineTo(px,py);context.stroke();
        context.fillStyle='#eaffff';context.beginPath();context.arc(px,py,2,0,Math.PI*2);context.fill();
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]; p.age += dt;
      if (p.age >= p.life) {sparks.splice(i,1); continue;}
      p.x += p.vx*dt; p.y += p.vy*dt;
      context.globalAlpha = (1-p.age/p.life)**2;
      context.strokeStyle = `hsl(${p.hue} 100% 72%)`; context.lineWidth = 2;
      context.shadowColor = `hsl(${p.hue} 100% 55%)`; context.shadowBlur = 8;
      context.beginPath(); context.moveTo(p.x,p.y); context.lineTo(p.x-p.vx*.035,p.y-p.vy*.035); context.stroke();
    }
    context.shadowBlur = 0;
    for (let i = shards.length - 1; i >= 0; i--) {
      const p = shards[i];
      if (p.recall != null) {
        p.recall += dt; const t = Math.min(1,p.recall/.85), ease = t*t*(3-2*t);
        const target = targets.get(p.id) || p;
        p.x = p.startX + (target.x-p.startX)*ease; p.y = p.startY + (target.y-p.startY)*ease;
        p.angle += p.spin*dt; p.alpha = 1-t;
        if (t === 1) {shards.splice(i,1); continue;}
      } else rules.stepShard(p,dt,world,width,height,time);
      context.save(); context.translate(p.x,p.y); context.rotate(p.angle);
      const size=p.size*(p.recall==null?1:1-p.recall/.95);
      context.globalAlpha = .65*p.alpha;
      const fill=context.createLinearGradient(-size,-size,size,size);
      fill.addColorStop(0,'#efffff'); fill.addColorStop(.3,`hsl(${p.hue} 100% 72% / .7)`); fill.addColorStop(1,`hsl(${p.hue} 95% 24% / .2)`);
      context.fillStyle=fill;context.strokeStyle=`hsl(${p.hue} 100% 88% / .7)`;context.lineWidth=.8;
      context.beginPath();context.moveTo(-size*.65,-size*.2);context.lineTo(size*.15,-size*.6);context.lineTo(size*.7,size*.35);context.lineTo(-size*.3,size*.55);context.closePath();context.fill();context.stroke();context.restore();
    }
    context.globalAlpha=1;
    // Landed fragments keep a gentle floor current, with a fixed bounded pool.
    if (!frame&&(sparks.length || shards.length || hover || orbitFade>.01)) frame=requestAnimationFrame(tick);
  }
  window.addEventListener('jk:orb-collision',event=>{collisions++;burst(event.detail);});
  window.addEventListener('jk:orb-hover',event=>{
    if(event.detail.active){hover=event.detail;orbitAnchor=hover;lastEmission=-1;}
    else if(hover?.id===event.detail.id)hover=null;
    wake();
  });
  window.addEventListener('jk:orb-damage',event=>{
    const body=event.detail; burst({...body,speed:240});
    if (body.damage!==2 || shards.some(p=>p.id===body.id)) return;
    for(let i=0;i<SHARDS_PER_ORB;i++){
      const angle=i/SHARDS_PER_ORB*Math.PI*2;
      shards.push({id:body.id,x:body.x+Math.cos(angle)*body.r*.45,y:body.y+Math.sin(angle)*body.r*.45,vx:body.vx*.2+Math.cos(angle)*45,vy:35+Math.sin(angle)*35,size:body.r*(.21+Math.random()*.12),hue:body.hue,angle,spin:(Math.random()-.5)*4,landed:false,alpha:1,recall:null});
    }
    wake();
  });
  window.addEventListener('jk:orbs-painted',event=>{for(const body of event.detail.bodies)targets.set(body.id,body);});
  window.addEventListener('jk:orb-command',event=>{if(event.detail.action==='home'){shards.forEach(p=>{p.recall=0;p.startX=p.x;p.startY=p.y;});wake();}});
  window.addEventListener('jk:wallpaper',event=>{world=['road','galaxy'][event.detail.index]||'road';});
  window.addEventListener('jk:wallpaper-color',()=>{world='road';});
  window.addEventListener('jk:app-focus',event=>{appOpen=Boolean(event.detail.open);if(appOpen){hover=null;stop();}else wake();});
  document.addEventListener('visibilitychange',()=>document.hidden?stop():wake());
  window.addEventListener('pagehide',()=>{suspended=true;stop();});
  window.addEventListener('pageshow',()=>{suspended=false;wake();});
  window.addEventListener('resize',resize);
  resize();
  window.JKOrbEffects={snapshot:()=>({sparks:sparks.length,shards:shards.length,landed:shards.filter(p=>p.landed).length,recalling:shards.filter(p=>p.recall!=null).length,maxSparks:MAX_SPARKS,maxShards:SHARDS_PER_ORB*7,collisions,hovering:hover?.id||null,orbitParticles:orbitFade>.01?3:0,active:Boolean(frame)})};
})();
