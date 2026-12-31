(function () {
  'use strict';
  const physics = window.JKOrbPhysics;
  const life = window.JKOrbLife;
  if (!physics || !life) return;
  const nodes = [document.querySelector('.boton_color'), ...document.querySelectorAll('.enlace'), document.querySelector('.red-instagram'), document.querySelector('.escenario')].filter(node=>node&&!node.hidden);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const organizeButton = document.querySelector('.pausa-orbitas');
  const bodies = [];
  const grabs = new Map();
  const spinLocks=new Set();
  const blockedClicks = new WeakMap();
  const hues = [49, 215, 332, 145, 30, 32, 309, 200];
  let bounds, frame = 0, last = 0, ready = false, launched=false, interactive=false, appOpen = false, suspended = false;
  let paintVersion=0,pendingUnlock=0,announcePending=false,orbitAge=0;
  let obstacles = [];
  const contactAnimations = new Map();
  const contactTimes = new Map();
  let paused = reduced.matches;
  let motion = 'resting', brakeElapsed = 0;
  let marchLevel = 0, marchStep = 0;
  const damageQueue = new Map(), collisionTimes = new Map();
  const BRAKE_SECONDS = 2.1;
  const THROW_GAIN = .62;
  let world = 'road', fieldTime = 0;
  let orbitLayout, orbitPhase = 0, orbitRequested = true;
  const ORBIT_RATE = Math.PI * 2 / 84;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function setMotion(next) {
    motion = next;
    for (const state of ['braking', 'returning', 'emerging', 'resting', 'orbiting']) document.body.classList.toggle(`orbits-${state}`, state === next);
  }

  function measure() {
    const width = document.documentElement.clientWidth;
    const height = window.innerHeight;
    return { width, height, top: 0, bottom: height };
  }
  function readObstacles() {
    const next = [];
    const title = document.querySelector('.titulo');
    // Letter cells have stable layout boxes, while their glitch may move a few
    // visual pixels. The empty width of the heading is never a collision wall.
    title?.querySelectorAll('.title-letter').forEach((letter, index) => {
      const size = parseFloat(getComputedStyle(title).fontSize);
      const tagged=title.classList.contains('title-tagged'),height=tagged?letter.offsetHeight:size;
      next.push({ id: `title-${index}`, x: title.offsetLeft + letter.offsetLeft + 1, y: title.offsetTop + letter.offsetTop + height * .12,
        width: Math.max(1, letter.offsetWidth - 2), height: height * (tagged?.76:.83), radius: 3, node: letter });
    });
    for (const [id, selector] of [['pause', '.pausa-orbitas']]) {
      const node = document.querySelector(selector);
      if (!node) continue;
      const rect = node.getBoundingClientRect();
      if(node.hidden)continue;
      if (!rect.width || !rect.height) continue;
      next.push({ id, x: rect.left, y: rect.top, width: rect.width, height: rect.height, radius: parseFloat(getComputedStyle(node).borderRadius) || 0, node });
    }
    obstacles = next;
  }
  function physicalOptions() { return { ...bounds, obstacles }; }
  function inScreenSpace(items,action){
    const radii=items.map(b=>b.r);
    try{items.forEach(b=>b.r=Math.max(1,life.projectedRadius(b,bounds.height)));return action();}
    finally{items.forEach((b,i)=>b.r=radii[i]);}
  }
  function projectVisible(body){return inScreenSpace([body],()=>physics.projectBody(body,physicalOptions()));}
  function liveBodies() { return bodies.filter(body => !body.broken); }
  function orbitHomes(phase = orbitPhase) {
    const headerBottom = Math.max(0, ...obstacles.filter(o => (o.id === 'clock' || o.id.startsWith('title-')) && o.y < bounds.height * .3).map(o => o.y + o.height));
    const footerTop = obstacles.find(o => o.id === 'pause')?.y ?? bounds.height - 58;
    orbitLayout = life.orbitLayout(bodies.slice(0, nodes.length).map(b => b.r), bounds.width, bounds.height, headerBottom, footerTop);
    orbitLayout.phase=phase;
    bodies.slice(0, nodes.length).forEach((body, index) => {
      const point = life.orbitPoint(orbitLayout, index, phase);
      body.homeX = body.baseHomeX = point.x; body.homeY = body.baseHomeY = point.y;
    });
  }
  function startOrbit() {
    orbitRequested = false;
    orbitAge=0;setMotion('orbiting');announcePending=true;
  }
  function lockInputs(){interactive=false;pendingUnlock=0;nodes.forEach(node=>{node.inert=true;});window.dispatchEvent(new CustomEvent('jk:orbs-lock'));}
  function unlockInputs(){if(!pendingUnlock||!['orbiting','resting'].includes(motion)||window.JKOrbSurfaces?.snapshot().appearance?.some(a=>a.progress<1))return;pendingUnlock=0;interactive=true;nodes.forEach(node=>{node.inert=false;});window.dispatchEvent(new CustomEvent('jk:orbits-ready'));}
  window.addEventListener('jk:orbs-frame',event=>{if(event.detail?.version>=pendingUnlock)unlockInputs();});
  window.addEventListener('jk:orb-surfaces-fallback',()=>{if(pendingUnlock)requestAnimationFrame(unlockInputs);});
  function beginEmergence(){
    launched=true;lockInputs();orbitPhase=0;orbitHomes();
    bodies.forEach((body,index)=>{body.x=orbitLayout.x;body.y=orbitLayout.y;body.vx=body.vy=0;body.reform=index===nodes.length-1?1:0;body.depth=index===nodes.length-1?2:-160;body.flight={x:body.x,y:body.y,elapsed:0,duration:16.5,delay:0};});
    setMotion('emerging');
    if(reduced.matches)finishTransition();paint();sync();
  }
  function finishTransition(){bodies.forEach((body,index)=>{const p=life.orbitPoint(orbitLayout,index,orbitPhase);body.x=p.x;body.y=p.y;body.vx=body.vy=0;body.reform=1;body.depth=p.depth;body.flight=null;});startOrbit();}
  function resize(initial = false) {
    const previous = bounds;
    bounds = measure();
    readObstacles();
    // Seed every control before the shared orbit layout is measured.
    // The number of applications can grow without an undefined seed.
    nodes.forEach((node, index) => {
      const heavy = node.classList.contains('escenario');
      const small = node.matches('.boton_color, .red-instagram');
      const r=life.controlRadius(heavy?'core':small?'small':'app',bounds.width,bounds.height);
      const seedAngle=-Math.PI/2+index/Math.max(1,nodes.length-1)*Math.PI*2;
      const seed=heavy?[.5,.42]:[.5+Math.cos(seedAngle)*.32,.5+Math.sin(seedAngle)*.32];
      const homeX = r + seed[0] * (bounds.width - 2 * r);
      const homeY = bounds.top + r + seed[1] * (bounds.bottom - bounds.top - 2 * r);
      node.style.setProperty('--orb-size', `${r * 2}px`);
      if (initial) {
        const body = physics.createBody({ id: node.className, x: homeX, y: homeY, r, mass: heavy ? 40 : 1, vx: 0, vy: 0 });
        body.homeX = homeX; body.homeY = homeY;
        body.baseHomeX = homeX; body.baseHomeY = homeY;
        body.node = node; body.hue = heavy ? 200 : node.classList.contains('red-instagram') ? 309 : node.classList.contains('enlace-paca') ? 332 : node.classList.contains('enlace-fct') ? 145 : node.classList.contains('enlace-unwind') ? 110 : node.classList.contains('enlace-divina') ? 43 : node.classList.contains('enlace-admin') ? 30 : (hues[index] ?? index*137.5%360); body.wallHits = 0; body.obstacleHits = 0;
        body.damage = 0; body.broken = false; body.reform = 1;
        node.dataset.orbId=body.id;
        node.style.setProperty('--neon-offset',String(index*.137));
        body.generation=0;body.functional=true;body.sourceId=body.id;
        bodies.push(body);
        node.style.setProperty('--orb-hue', body.hue);
        installInput(body);
      } else {
        const body = bodies[index];
        const atHome = Math.hypot(body.x - body.homeX, body.y - body.homeY) < .1;
        body.wasAtHome = atHome;
        body.x *= bounds.width / previous.width;
        body.y = bounds.top + (body.y - previous.top) * (bounds.bottom - bounds.top) / (previous.bottom - previous.top);
        body.r = r;body.depth=(body.depth||0)*bounds.height/previous.height;if(body.flight)body.flight.depth=(body.flight.depth||0)*bounds.height/previous.height;
        body.homeX = homeX; body.homeY = homeY;
        body.baseHomeX = homeX; body.baseHomeY = homeY;
      }
    });
    if(!initial)for(const child of bodies.slice(nodes.length)){
      const root=bodies.find(b=>b.id===child.sourceId);child.x*=bounds.width/previous.width;child.y*=bounds.height/previous.height;child.depth=(child.depth||0)*bounds.height/previous.height;
      child.r=root.r*.72**child.generation;child.homeX=child.x;child.homeY=child.y;
    }
    orbitHomes(orbitPhase);
    // Resolve tight responsive layouts once, rather than letting a final
    // collision displace spheres immediately after they have arrived home.
    const slots = bodies.slice(0,nodes.length).map(body => physics.createBody({ x: body.homeX, y: body.homeY, r: body.r, mass: body.mass }));
    physics.step(slots, 1 / 60, physicalOptions());
    bodies.slice(0,nodes.length).forEach((body, index) => {
      body.homeX = slots[index].x; body.homeY = slots[index].y;
      if (initial || body.wasAtHome || (motion === 'orbiting'&&!body.detached)) { body.x = body.homeX; body.y = body.homeY; }
      if(motion==='orbiting'&&!body.detached)body.depth=life.orbitPoint(orbitLayout,index,orbitPhase).depth;
      delete body.wasAtHome;
      if(body.flight){body.flight.x*=bounds.width/previous.width;body.flight.y*=bounds.height/previous.height;}
    });
    if(!launched){bodies.forEach((body,index)=>{body.x=orbitLayout.x;body.y=orbitLayout.y;body.reform=index===nodes.length-1?1:0;body.depth=index===nodes.length-1?2:-160;});}
    else if(!['emerging','returning','orbiting'].includes(motion)){const live=liveBodies();inScreenSpace(live,()=>physics.step(live,1/60,physicalOptions()));}
    paint();
  }

  function paint() {
    for (const body of bodies) {
      const shown=window.JKOrbSurfaces?.status==='ready'?window.JKOrbSurfaces.getDisplayedBody(body.id):null;
      const px=shown?.x??body.x,py=shown?.y??body.y;
      body.node.style.setProperty('--orb-x', `${(px - body.r).toFixed(2)}px`);
      body.node.style.setProperty('--orb-y', `${(py - body.r).toFixed(2)}px`);
      body.node.style.setProperty('--reform', body.reform);
      const projection=life.perspectiveScale(bounds.height,body.depth||0);body.node.style.setProperty('--orb-projection',projection);body.node.style.setProperty('--orb-visible-scale',shown?shown.r/body.r:projection*body.reform*body.reform*(3-2*body.reform));body.node.style.zIndex=String(2000+Math.round(shown?.depth??body.depth??0));
      body.node.style.setProperty('--orb-size', `${body.r*2}px`);
    }
    paintVersion++;if(announcePending){announcePending=false;pendingUnlock=paintVersion;}
    window.dispatchEvent(new CustomEvent('jk:orbs-painted', { detail: {
      motion,version:paintVersion,bodies: bodies.map(({id,x,y,r,mass,vx,vy,hue,held,damage,broken,reform,depth,generation,functional,sourceId,detached}) => ({id,x,y,r,mass,vx,vy,hue,held,damage,broken,reform,depth,generation,functional,sourceId,detached})),
      rotationSeconds: parseFloat(document.documentElement.style.getPropertyValue('--rotation-speed')) || 30
    } }));
    if(pendingUnlock&&window.JKOrbSurfaces?.status!=='ready')requestAnimationFrame(()=>requestAnimationFrame(unlockInputs));
  }
  function wall(body, contact) {
    if(contact)window.dispatchEvent(new CustomEvent('jk:orb-impact',{detail:{id:body.id,hue:body.hue,normal:{x:contact.axis==='x'?(contact.side==='min'?1:-1):0,y:contact.axis==='y'?(contact.side==='min'?1:-1):0}}}));
    if (!body.id.includes('red-instagram')) body.hue = (body.hue + 75 + Math.random() * 100) % 360;
    body.wallHits++;
    body.node.style.setProperty('--orb-hue', body.hue.toFixed(1));
    const damage = life.damageAfterBounce(0);
    if (damage !== body.damage) damageQueue.set(body, damage);
  }
  function flushDamage() {
    for (const [body] of damageQueue) {
      if(body.broken)continue;
      body.savedTabIndex=body.node.getAttribute('tabindex');
      body.damage=1;body.broken=true;body.flight=null;
      release(body,null,true);
      body.node.inert=true;body.node.setAttribute('aria-hidden','true');body.node.setAttribute('tabindex','-1');body.node.classList.add('orb-broken');
      const children=life.splitChildren(body);
      children.forEach((part,index)=>{
        const node=body.node.cloneNode(true);node.classList.remove('orb-broken','orb-cracked','orb-held','orb-pointer','orb-lit','orb-feedback-pressed');
        node.classList.add('orb-child');node.dataset.generation=part.generation;node.removeAttribute('id');
        node.inert=!part.functional;node.removeAttribute('aria-hidden');
        if(!part.functional){node.classList.add('orb-decorative');node.setAttribute('aria-hidden','true');node.setAttribute('tabindex','-1');}
        else{node.setAttribute('tabindex','0');node.setAttribute('aria-label',(body.node.getAttribute('aria-label')||body.node.textContent.trim())+' · burbuja dividida');}
        document.body.append(node);
        const child=physics.createBody({...part,id:body.id+'~'+index});
        Object.assign(child,{...part,id:body.id+'~'+index,sourceId:body.sourceId,parentId:body.id,node,hue:body.hue,damage:0,broken:false,reform:reduced.matches?1:.08,wallHits:0,obstacleHits:0,marching:body.marching,
          homeX:part.x,homeY:part.y,baseHomeX:part.x,baseHomeY:part.y});
        node.dataset.orbId=child.id;node.style.setProperty('--orb-hue',child.hue);node.style.setProperty('--orb-size',child.r*2+'px');
        child.depth=body.depth||0;child.detached=true;
        const projection=life.perspectiveScale(bounds.height,child.depth);child.x=body.x+(child.x-body.x)*projection;child.y=body.y+(child.y-body.y)*projection;
        bodies.push(child);projectVisible(child);
        if(part.functional){installInput(child);window.dispatchEvent(new CustomEvent('jk:orb-created',{detail:{node}}));node.addEventListener('click',event=>{if(event.defaultPrevented)return;if(!node.classList.contains('red-instagram')){event.preventDefault();window.dispatchEvent(new CustomEvent('jk:orb-activate',{detail:{sourceId:child.sourceId}}));}});}
      });
      window.dispatchEvent(new CustomEvent('jk:orb-damage',{detail:{id:body.id,x:body.x,y:body.y,r:body.r,hue:body.hue,damage:1,generation:body.generation,split:children.length>0}}));
      body.vx=body.vy=0;
      if(document.activeElement===body.node)organizeButton?.focus({preventScroll:true});
    }
    damageQueue.clear();
  }
  function pairContact(a, b, contact) {
    const key = [a.id,b.id].sort().join('|'), now = performance.now();
    if (now - (collisionTimes.get(key) ?? -Infinity) < 140) return;
    collisionTimes.set(key,now);
    window.dispatchEvent(new CustomEvent('jk:orb-collision',{detail:{x:a.x+contact.x*a.r,y:a.y+contact.y*a.r,hue:a.hue,speed:contact.speed}}));
    for (const [body,sign] of [[a,-1],[b,1]]) window.dispatchEvent(new CustomEvent('jk:orb-impact',{detail:{id:body.id,hue:body.hue,normal:{x:contact.x*sign,y:contact.y*sign}}}));
  }
  function obstacleContact(body, obstacle, normal) {
    body.obstacleHits++;
    const now = performance.now();
    // One roll per incoming ship impact, never per solver iteration or glow.
    const damageKey='ship-damage:'+body.id;
    if(obstacle.id==='clock'&&obstacle.flightActive&&now-(contactTimes.get(damageKey)??-Infinity)>250){
      contactTimes.set(damageKey,now);
      const damage=life.damageAfterShipImpact(0);
      if(damage)damageQueue.set(body,damage);
    }
    const impactKey=body.id+'|'+obstacle.id;
    if (now - (contactTimes.get(impactKey) || -Infinity) < 90) return;
    contactTimes.set(impactKey, now);
    window.dispatchEvent(new CustomEvent('jk:orb-impact', { detail: { id: body.id, hue: body.hue, normal, obstacleId: obstacle.id } }));
    if (document.hidden || obstacle.id === 'clock') return;
    const node = obstacle.node;
    contactAnimations.get(node)?.cancel();
    const style = getComputedStyle(node);
    const base = { color: style.color, borderColor: style.borderColor, filter: 'brightness(1)' };
    const accent = `hsl(${body.hue.toFixed(1)} 92% 78%)`;
    const animation = node.animate([
      base,
      { color: accent, borderColor: accent, filter: 'brightness(1.12)', offset: .22 },
      { color: accent, borderColor: accent, filter: 'brightness(1.06)', offset: .45 },
      base
    ], { duration: reduced.matches ? 260 : 780, easing: 'cubic-bezier(.2,.65,.3,1)' });
    contactAnimations.set(node, animation);
    animation.finished.catch(() => {}).finally(() => { if (contactAnimations.get(node) === animation) contactAnimations.delete(node); });
  }
  function active() { return ready && launched && (!paused || motion === 'returning' || motion==='emerging') && !document.hidden && !appOpen && !suspended; }
  function flightFor(body, index, duration = 2.35) {
    return { x: body.x, y: body.y, depth:body.depth||0,reform:body.reform??1, elapsed: 0, duration: reduced.matches ? .16 : duration, delay: reduced.matches ? 0 : index * .035, bend: reduced.matches ? 0 : (index % 2 ? -1 : 1) * Math.min(75, Math.hypot(body.homeX - body.x, body.homeY - body.y) * .18) };
  }
  function brake() {
    orbitRequested = false;
    marchLevel = 0;
    cancelGrabs();
    bodies.forEach(body => { body.flight = null; });
    brakeElapsed = 0;
    setMotion('braking');
    if (paused || reduced.matches) {
      bodies.forEach(body => { body.vx = body.vy = 0; });
      setMotion('resting');
    }
    window.dispatchEvent(new CustomEvent('jk:orb-command', { detail: { action: 'brake' } }));
    sync();
  }
  function returnHome() {
    if(!ready||!interactive)return;lockInputs();
    orbitRequested = true;
    marchLevel = marchStep = 0;
    cancelGrabs();
    for(const body of spinLocks)body.held=false;spinLocks.clear();
    for(let i=bodies.length-1;i>=nodes.length;i--){bodies[i].node.remove();bodies.splice(i,1);}
    collisionTimes.clear();
    for (const body of bodies) {
      body.detached=false;
      if (body.damage) {
        body.reform = body.broken && !reduced.matches ? 0 : 1;
        body.damage = 0; body.broken = false;
        body.node.classList.remove('orb-broken','orb-cracked'); body.node.inert = false;
        body.node.removeAttribute('aria-hidden');
        if (body.savedTabIndex == null) body.node.removeAttribute('tabindex');
        else body.node.setAttribute('tabindex', body.savedTabIndex);
      }
    }
    damageQueue.clear();
    readObstacles();
    orbitHomes();
    const slots = bodies.map(body => physics.createBody({x:body.baseHomeX,y:body.baseHomeY,r:body.r,mass:body.mass}));
    physics.step(slots,1/60,physicalOptions());
    bodies.forEach((body,index)=>{body.homeX=slots[index].x;body.homeY=slots[index].y;});
    bodies.forEach((body,index)=>{body.flight={...flightFor(body,index,9.5),delay:0};body.vx=body.vy=0;});
    setMotion('returning');
    if(reduced.matches){finishTransition();paint();}
    window.dispatchEvent(new CustomEvent('jk:orb-command', { detail: { action: 'home' } }));
    sync();
  }
  function wake(body, disengage = true) {
    if (body.broken) return;
    if (disengage) {
      orbitRequested = false;
      if(motion==='orbiting')body.detached=true;
    }
    body.marching = false;
    body.flight = null;
    if (motion !== 'returning' && motion !== 'orbiting') setMotion('free');
    if (!frame && active()) frame = requestAnimationFrame(tick);
  }
  function march() {
    marchStep = (marchStep + 1) % 3;
    if (!marchStep) { brake(); return; }
    cancelGrabs();
    marchLevel = marchStep;
    for (const body of liveBodies()) { body.flight = null; body.marching = true; }
    if (!paused && motion !== 'orbiting') setMotion('free');
    window.dispatchEvent(new CustomEvent('jk:orb-command', { detail: { action: 'march', level: marchLevel } }));
    sync();
  }
  function advanceMotion(dt) {
    if (motion === 'braking') {
      const before = Math.max(0, 1 - brakeElapsed / BRAKE_SECONDS);
      brakeElapsed += dt;
      const after = Math.max(0, 1 - brakeElapsed / BRAKE_SECONDS);
      const factor = before > 0 ? (after / before) ** 2.5 : 0;
      bodies.forEach(body => { if (!body.held) { body.vx *= factor; body.vy *= factor; } });
      if (!after) setMotion('resting');
    }
    const returning=[];
    if(!['emerging','returning'].includes(motion))return returning;
    for(const[index,body]of bodies.entries()){
      const flight=body.flight;if(!flight)continue;
      flight.elapsed+=dt;const t=clamp((flight.elapsed-flight.delay)/flight.duration,0,1);
      const pose=motion==='emerging'?life.arrivalPose(orbitLayout,index,t):life.returnPose(orbitLayout,index,flight,t);
      body.vx=dt?(pose.x-body.x)/dt:0;body.vy=dt?(pose.y-body.y)/dt:0;
      Object.assign(body,pose);body.held=true;returning.push(body);
      if(t===1){body.flight=null;body.vx=body.vy=0;}
    }
    return returning;
  }
  function tick(now) {
    frame = 0;
    if (!active()) return;
    const elapsed = Math.max(0, (now - (last || now)) / 1000);
    const dt = Math.min(elapsed, .04);
    last = now;
    fieldTime += dt;
    if (motion === 'free' && !paused) for (const body of bodies) {
      if (body.held || body.flight || body.broken) continue;
      const weight = 1 / Math.sqrt(body.mass);
      const flow = life.field(world,body.x,body.y,bounds.width,bounds.height,fieldTime);
      if (marchLevel && body.marching) {
        const speed = Math.hypot(body.vx,body.vy);
        // The road releases a shared current; the galaxy releases an orbit.
        // Afterwards collisions retain their heading instead of fighting a wall.
        const seed = world === 'galaxy' && Math.hypot(flow.x,flow.y) > .1 ? flow : { x: .18, y: 1 };
        const length = speed > .1 ? speed : Math.hypot(seed.x,seed.y) || 1;
        const direction = speed > .1 ? { x:body.vx, y:body.vy } : seed;
        const cruise = marchLevel === 1 ? 25 : 62;
        const follow = 1 - Math.exp(-dt * (body.mass > 1 ? .9 : 1.8));
        body.vx += (direction.x / length * cruise - body.vx) * follow;
        body.vy += (direction.y / length * cruise - body.vy) * follow;
      } else if (Math.hypot(body.vx,body.vy) < .5) continue;
      body.vx += flow.x * weight * dt; body.vy += flow.y * weight * dt;
    }
    for (const [body, grab] of grabs) moveHeld(body, grab, now);
    // Gesture transitions keep their duration even when rendering loses frames;
    // free-body simulation retains its bounded collision workload.
    const returning = advanceMotion(Math.min(elapsed, 2));
    if (motion === 'orbiting') {
      // A shared phase keeps satellites spaced; kinematic paths are released
      // after this step so native drag input remains available.
      const orbitDt=Math.min(elapsed,1);orbitAge+=orbitDt;orbitPhase = (orbitPhase + (grabs.size||spinLocks.size?0:orbitDt) * ORBIT_RATE * Math.min(1,orbitAge/1.2) * (marchLevel === 2 ? 2 : 1)) % (Math.PI * 2);
      bodies.slice(0, nodes.length).forEach((body, index) => {
        if (body.held || body.broken || body.detached) return;
        const point = life.orbitPoint(orbitLayout, index, orbitPhase);
        body.vx = orbitDt ? (point.x - body.x) / orbitDt : 0; body.vy = orbitDt ? (point.y - body.y) / orbitDt : 0;
        body.depth=point.depth;
        body.x = point.x; body.y = point.y; body.held = true; returning.push(body);
      });
    }
    if(!['emerging','returning'].includes(motion)&&(motion!=='orbiting'||bodies.some(b=>b.detached))){const live=liveBodies();inScreenSpace(live,()=>physics.step(live,dt,{...physicalOptions(),onWall:wall,onObstacle:obstacleContact,onCollision:pairContact}));}
    flushDamage();
    if(!['emerging','returning'].includes(motion))bodies.forEach(body=>{body.reform=Math.min(1,body.reform+dt/(body.generation?.35:1.05));});
    for (const body of returning) body.held = false;
    if (['returning','emerging'].includes(motion) && !bodies.some(body => body.flight)) {
      bodies.forEach(body=>{body.reform=1;});
      if (orbitRequested) startOrbit();
      else setMotion(bodies.some(body => body.held || Math.hypot(body.vx, body.vy) > .1) ? 'free' : 'resting');
    }
    if (motion === 'free' && !liveBodies().some(body=>(marchLevel&&body.marching)||body.held||body.reform<1||Math.hypot(body.vx,body.vy)>.1)) setMotion('resting');
    paint();
    if (active() && motion !== 'resting') frame = requestAnimationFrame(tick);
  }
  function sync() {
    document.querySelector('.escenario')?.classList.toggle('solar-paused', !ready || paused || document.hidden || appOpen || suspended);
    cancelAnimationFrame(frame); frame = 0; last = 0;
    if (active() && motion !== 'resting') frame = requestAnimationFrame(tick);
  }
  function moveHeld(body, grab, now) {
    const previousX = body.x, previousY = body.y;
    const dt = Math.max(.008, Math.min(.05, (now - grab.lastFrame) / 1000));
    if (!grab.moved) { body.vx = body.vy = 0; grab.lastFrame = now; return; }
    // The 40× mass core follows with deliberate resistance, rather than snapping.
    const follow = body.mass > 1 ? 1 - Math.exp(-dt * 12) : 1;
    const screenRadius=life.projectedRadius(body,bounds.height);
    body.x = clamp(body.x + (grab.x - body.x) * follow, screenRadius, bounds.width - screenRadius);
    body.y = clamp(body.y + (grab.y - body.y) * follow, bounds.top + screenRadius, bounds.bottom - screenRadius);
    body.vx = (body.x - previousX) / dt;
    body.vy = (body.y - previousY) / dt;
    projectVisible(body);
    if(motion==='orbiting'&&body.detached)for(let pass=0;pass<3;pass++)for(const other of bodies){
      if(other===body||other.detached||other.broken)continue;
      const min=life.projectedRadius(body,bounds.height)+life.projectedRadius(other,bounds.height),dx=body.x-other.x,dy=body.y-other.y,d=Math.hypot(dx,dy);
      if(d<min){const nx=d?dx/d:1,ny=d?dy/d:0;body.x=other.x+nx*(min+.5);body.y=other.y+ny*(min+.5);projectVisible(body);}
    }
    grab.lastFrame = now;
  }
  function release(body, event, cancel = false) {
    const grab = grabs.get(body);
    if (!grab || (event && event.pointerId !== grab.pointerId)) return;
    grabs.delete(body);
    body.held = false;
    body.node.classList.remove('orb-held');
    if (cancel || paused) body.vx = body.vy = 0;
    else if (!grab.moved) {
      // A quick core tap is a command, not a catch. Retain its own momentum
      // so the Yin Yang decelerates with the other six spheres.
      const coreTap = body.node.classList.contains('escenario') && event && event.timeStamp - grab.startedAt < 360;
      body.vx = coreTap ? grab.vx : 0;
      body.vy = coreTap ? grab.vy : 0;
    }
    else if (body.mass > 1) {
      body.vx *= .22; body.vy *= .22;
    } else {
      // Average the last 100 ms of pointer samples: fast throws stay fast and a
      // short hold before release catches/stops the sphere without stale impulse.
      const samples = grab.samples;
      const tail = samples[samples.length - 1];
      const head = samples.find(sample => tail.t - sample.t <= 100 && sample !== tail) || samples[samples.length - 2] || tail;
      const duration = (tail.t - head.t) / 1000;
      const fresh = (event?.timeStamp ?? performance.now()) - tail.t < 160;
      body.vx = duration > .004 && fresh ? (tail.x - head.x) / duration : 0;
      body.vy = duration > .004 && fresh ? (tail.y - head.y) / duration : 0;
      body.vx *= THROW_GAIN; body.vy *= THROW_GAIN;
    }
    if (grab.moved) blockedClicks.set(body.node, performance.now() + 400);
    if (body.node.hasPointerCapture(grab.pointerId)) body.node.releasePointerCapture(grab.pointerId);
    projectVisible(body);
    paint();
  }
  function installInput(body) {
    const node = body.node;
    node.addEventListener('dragstart', event => event.preventDefault());
    node.addEventListener('pointerdown', event => {
      if (!ready || !interactive || body.broken || event.button !== 0 || node.disabled || grabs.has(body)) return;
      // Keep native focus/click behavior for taps and keyboard activation.
      node.focus({ preventScroll: true });
      node.classList.add('orb-pointer');
      blockedClicks.delete(node);
      const now = performance.now();
      wake(body, false);
      grabs.set(body, { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, offsetX: body.x - event.clientX, offsetY: body.y - event.clientY, x: body.x, y: body.y, vx: body.vx, vy: body.vy, startedAt: event.timeStamp, lastFrame: now, moved: false, samples: [{x: event.clientX, y: event.clientY, t: event.timeStamp}] });
      body.held = true; body.vx = body.vy = 0;
      node.classList.add('orb-held');
      node.setPointerCapture(event.pointerId);
    });
    node.addEventListener('pointermove', event => {
      const grab = grabs.get(body);
      if (!grab || grab.pointerId !== event.pointerId) return;
      if (!grab.moved && Math.hypot(event.clientX - grab.startX, event.clientY - grab.startY) > 5) {
        grab.moved = true;
        wake(body);
        // Consume only the five-pixel threshold, even when a slow input frame
        // delivers a large first movement. Never lose that whole movement.
        const dx = event.clientX - grab.startX, dy = event.clientY - grab.startY;
        const distance = Math.hypot(dx, dy);
        grab.offsetX -= dx / distance * 5; grab.offsetY -= dy / distance * 5;
      }
      grab.x = event.clientX + grab.offsetX; grab.y = event.clientY + grab.offsetY;
      const now = performance.now();
      // Native timestamps and coalesced samples retain the user's actual gesture
      // timing even if a slow frame delayed delivery to the main thread.
      const samples = event.getCoalescedEvents?.() || [];
      for (const sample of samples.length ? samples : [event]) grab.samples.push({ x: sample.clientX, y: sample.clientY, t: sample.timeStamp });
      grab.samples = grab.samples.slice(-32);
      if (paused) { moveHeld(body, grab, now); paint(); }
    });
    node.addEventListener('pointerup', event => release(body, event));
    node.addEventListener('pointercancel', event => release(body, event, true));
    node.addEventListener('lostpointercapture', event => release(body, event, true));
    node.addEventListener('click', event => {
      if (!interactive || body.broken) {event.preventDefault(); event.stopImmediatePropagation(); return;}
      if (event.detail !== 0 && performance.now() < (blockedClicks.get(node) || 0)) {
        event.preventDefault(); event.stopImmediatePropagation(); blockedClicks.delete(node);
      }
    }, true);
    if (node.classList.contains('escenario')) node.addEventListener('click', event => {
      if (!ready || !interactive || event.defaultPrevented) return;
      march();
    }, true);
    node.addEventListener('keydown', event => {
      node.classList.remove('orb-pointer');
      const vector = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }[event.key];
      if (!ready || !interactive || body.broken || !vector) return;
      event.preventDefault();
      wake(body);
      if (paused) { body.x += vector[0] * 12; body.y += vector[1] * 12; projectVisible(body); paint(); }
      else { body.vx += vector[0] * 100 / Math.sqrt(body.mass); body.vy += vector[1] * 100 / Math.sqrt(body.mass); }
    });
  }
  function cancelGrabs() { for (const body of [...grabs.keys()]) release(body, null, true); }
  window.addEventListener('jk:orb-spin-lock',event=>{
    const body=bodies.find(b=>b.id===event.detail?.id);if(!body||!interactive)return;
    if(event.detail.active){release(body,null,true);wake(body,false);spinLocks.add(body);body.held=true;body.vx=body.vy=0;}
    else{spinLocks.delete(body);body.held=false;body.vx=body.vy=0;}
    paint();sync();
  });
  organizeButton?.addEventListener('click', () => { if (ready) { returnHome(); } });
  document.addEventListener('keydown', event => { if (event.key === 'Tab') bodies.forEach(body => body.node.classList.remove('orb-pointer')); });
  reduced.addEventListener('change', () => {
    paused = reduced.matches; cancelGrabs();
    if (reduced.matches) {
      if (['returning','emerging'].includes(motion)){finishTransition();paint();}
      if (motion === 'braking') { bodies.forEach(body => { body.vx = body.vy = 0; }); setMotion('resting'); }
    }
    sync();
  });
  window.addEventListener('jk:ready',()=>{ready=true;});
  window.addEventListener('jk:launch',()=>{if(ready&&!launched)beginEmergence();});
  window.addEventListener('jk:app-focus', event => { appOpen = event.detail.open; if (appOpen) cancelGrabs(); sync(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelGrabs(); contactAnimations.forEach(animation => animation.cancel()); contactAnimations.clear(); } sync(); });
  window.addEventListener('blur', cancelGrabs);
  window.addEventListener('resize', () => { cancelGrabs(); resize(); });
  window.addEventListener('pagehide', () => { suspended = true; cancelGrabs(); sync(); });
  window.addEventListener('pageshow', () => { suspended = false; sync(); });
  resize(true); setMotion('resting'); sync();
  window.addEventListener('jk:rotation', paint);
  window.addEventListener('jk:wallpaper', event => { world = ['road', 'galaxy'][event.detail?.index] || 'road'; });
  window.addEventListener('jk:wallpaper-color', () => { world = 'road'; });
  if (window.ResizeObserver) {
    let pendingLayout = 0;
    const observer = new ResizeObserver(() => {
      if (pendingLayout) return;
      pendingLayout = requestAnimationFrame(() => { pendingLayout = 0; cancelGrabs(); resize(); });
    });
    document.querySelectorAll('.titulo, .pausa-orbitas').forEach(node => observer.observe(node));
  }
  document.fonts?.ready.then(() => resize());
  // Read-only diagnostics also help validate mobile layouts and elastic motion.
  window.JKZeroGravity = { snapshot: () => ({ paused, motion, interactive, launched, pendingUnlock, paintVersion, marchLevel, marchStep, world, orbitPhase, orbitPeriod:84, orbitLayout:{...orbitLayout}, fractureChance:life.fractureChance, shipFractureChance:life.shipFractureChance, active: active(), bounds: { ...bounds }, obstacles: obstacles.map(({id,x,y,width,height,radius,flightActive}) => ({id,x,y,width,height,radius,flightActive})), bodies: bodies.map(({id,x,y,r,mass,vx,vy,hue,wallHits,obstacleHits,held,homeX,homeY,damage,broken,reform,depth,generation,functional,sourceId,parentId,detached}) => ({id,x,y,r,mass,vx,vy,hue,wallHits,obstacleHits,held,homeX,homeY,damage,broken,reform,depth,generation,functional,sourceId,parentId,detached})) }) };
}());
