/* Finite collision sparks only. Bubbles have no cords or hover particles. */
(() => {
  'use strict';
  const canvas = document.createElement('canvas');
  canvas.className = 'orb-effects-canvas'; canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  const context = canvas.getContext('2d');
  if (!context) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const sparks = [], pops = [], lasers=[];
  const MAX_POPS = 5, MAX_SPARKS = 120, MAX_LASERS=120;
  let frame = 0, last = 0, appOpen = false, suspended = false;
  let width = innerWidth, height = innerHeight, collisions = 0, popCount = 0, laserBursts=0;
  function resize() {
    width = innerWidth; height = innerHeight;
    const ratio = Math.min(devicePixelRatio || 1, 1.25, Math.sqrt(800000 / (width * height)));
    canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0); wake();
  }
  function available() { return !document.hidden && !appOpen && !suspended; }
  function wake() { if (!frame && available() && (sparks.length || pops.length || lasers.length)) { last = 0; frame = requestAnimationFrame(tick); } }
  function stop() { cancelAnimationFrame(frame); frame = 0; last = 0; }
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
  function pop(detail){
    const {x,y,r,hue}=detail;popCount++;laserBursts++;
    const rays=reduced.matches?6:24;
    for(let i=0;i<rays;i++){
      if(lasers.length>=MAX_LASERS)lasers.shift();
      const angle=i/rays*Math.PI*2+(Math.random()-.5)*.06,speed=reduced.matches?0:280+Math.random()*240;
      lasers.push({x,y,dx:Math.cos(angle),dy:Math.sin(angle),speed,length:reduced.matches?8:9+Math.random()*12,age:0,life:reduced.matches?.16:.48+Math.random()*.3,hue:(hue+i*7)%360});
    }
    if(pops.length>=MAX_POPS)pops.shift();
    const count=reduced.matches?4:14;
    pops.push({x,y,r,hue,age:0,life:reduced.matches?.28:.88,shards:Array.from({length:count},(_,i)=>{
      const a=i/count*Math.PI*2+(Math.random()-.5)*.2,speed=85+Math.random()*110;
      return {x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,angle:a,spin:(Math.random()-.5)*12,size:Math.max(2,Math.min(7,r*.12))*(.6+Math.random()*.65)};
    })});
    burst({...detail,speed:650});wake();
  }
  function drawPops(dt){
    for(let i=pops.length-1;i>=0;i--){
      const p=pops[i];p.age+=dt;
      if(p.age>=p.life){pops.splice(i,1);continue;}
      const t=p.age/p.life,ease=1-(1-t)**3;
      context.save();context.globalCompositeOperation='lighter';
      const radius=Math.max(1,p.r*(.4+ease*1.65));
      if(t<.4){
        const glow=context.createRadialGradient(p.x,p.y,0,p.x,p.y,radius);
        glow.addColorStop(0,`hsla(${p.hue} 100% 98% / ${(1-t/.4)*.72})`);
        glow.addColorStop(.22,`hsla(${p.hue} 100% 66% / ${(1-t/.4)*.4})`);glow.addColorStop(1,'transparent');
        context.globalAlpha=1;context.fillStyle=glow;context.fillRect(p.x-radius,p.y-radius,radius*2,radius*2);
      }
      context.globalAlpha=(1-t)**2;context.lineWidth=2.5*(1-t)+.3;
      context.strokeStyle=`hsl(${p.hue} 100% 87%)`;
      context.beginPath();context.ellipse(p.x,p.y,radius,radius*.82,-.24,0,Math.PI*2);context.stroke();
      context.globalAlpha=(1-t)**3*.75;context.strokeStyle='#edfbff';context.lineWidth=1;
      context.beginPath();context.ellipse(p.x,p.y,radius*.82,radius*.96,.4,0,Math.PI*2);context.stroke();context.restore();
      context.save();
      for(const s of p.shards){
        s.x+=s.vx*dt;s.vy+=150*dt;s.y+=s.vy*dt;s.angle+=s.spin*dt;
        context.save();context.translate(s.x,s.y);context.rotate(s.angle);context.scale(1,Math.cos(s.angle*1.3)*.7);
        context.globalAlpha=(1-t)**1.2;context.fillStyle=`hsl(${(p.hue+s.spin*4+360)%360} 100% 73%)`;
        context.strokeStyle='#eaffff';context.lineWidth=.6;
        context.beginPath();context.moveTo(-s.size,-s.size*.4);context.quadraticCurveTo(0,-s.size,s.size,s.size*.35);context.lineTo(s.size*.1,s.size*.75);context.closePath();context.fill();context.stroke();context.restore();
      }
      context.restore();
    }
  }
  function tick(now) {
    frame = 0; if (!available()) return;
    const dt = Math.min(.04, (now - (last || now - 16)) / 1000); last = now;
    context.clearRect(0, 0, width, height);
    drawPops(dt);
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i]; p.age += dt;
      if (p.age >= p.life) { sparks.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.hue = (p.hue + dt * 90) % 360;
      context.globalAlpha = (1 - p.age / p.life) ** 2;
      context.strokeStyle = `hsl(${p.hue} 100% 72%)`; context.lineWidth = 2;
      context.shadowColor = `hsl(${p.hue} 100% 55%)`; context.shadowBlur = 8;
      context.beginPath(); context.moveTo(p.x, p.y); context.lineTo(p.x - p.vx * .035, p.y - p.vy * .035); context.stroke();
    }
    context.save();context.globalCompositeOperation='lighter';
    for(let i=lasers.length-1;i>=0;i--){
      const ray=lasers[i];ray.age+=dt;if(ray.age>=ray.life){lasers.splice(i,1);continue;}
      ray.x+=ray.dx*ray.speed*dt;ray.y+=ray.dy*ray.speed*dt;
      context.globalAlpha=(1-ray.age/ray.life)**1.5;
      context.shadowColor=`hsl(${ray.hue} 100% 65%)`;context.shadowBlur=10;
      context.strokeStyle=`hsl(${ray.hue} 100% 70%)`;context.lineWidth=2.1;
      context.beginPath();context.moveTo(ray.x,ray.y);context.lineTo(ray.x-ray.dx*ray.length,ray.y-ray.dy*ray.length);context.stroke();
      context.shadowBlur=0;context.strokeStyle='#f4ffff';context.lineWidth=.7;context.stroke();
    }
    context.restore();
    context.shadowBlur = 0; context.globalAlpha = 1;
    if (sparks.length || pops.length || lasers.length) frame = requestAnimationFrame(tick);
    else context.clearRect(0, 0, width, height);
  }
  window.addEventListener('jk:orb-collision', event => { collisions++; burst(event.detail); });
  window.addEventListener('jk:orb-damage', event => pop(event.detail));
  window.addEventListener('jk:app-focus', event => { appOpen = Boolean(event.detail.open); if (appOpen) stop(); else wake(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else wake(); });
  window.addEventListener('pagehide', () => { suspended = true; stop(); });
  window.addEventListener('pageshow', () => { suspended = false; wake(); });
  window.addEventListener('resize', resize);
  resize();
  window.JKOrbEffects = {snapshot: () => ({lasers:lasers.length,laserBursts,maxLasers:MAX_LASERS,sparks:sparks.length, pops:pops.length, popCount, maxPops:MAX_POPS, shards:pops.reduce((n,p)=>n+p.shards.length,0), maxSparks:MAX_SPARKS, collisions,
    strings:0, stringSegments:0, stringMoving:false, stringBodies:[], hovering:null, orbitParticles:0, orbitalPlanes:0, orbitAssemblies:0, active:Boolean(frame)})};
})();
