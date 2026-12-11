const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  await context.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());await context.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());
  const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(process.env.JK_QA_URL||'http://127.0.0.1:3000');await p.waitForFunction(()=>JKExperience.snapshot().entered);
  await p.waitForSelector('.pixel-runner',{timeout:23000});
  const paths=await p.evaluate(()=>{
   const cube=document.querySelector('.pixel-runner'),hop=cube.querySelector('.runner-hop');
   const tracks=document.getAnimations().filter(a=>cube.contains(a.effect.target));tracks.forEach(a=>a.pause());
   const cruise=tracks.find(a=>a.effect.target===cube),duration=cruise.effect.getTiming().duration;
   const samples=[];
   for(let t=0;t<=duration;t+=1000/60){
    tracks.forEach(a=>a.currentTime=t);
    samples.push({t,x:new DOMMatrixReadOnly(getComputedStyle(cube).transform).m41,y:new DOMMatrixReadOnly(getComputedStyle(hop).transform).m42});
   }
   tracks.forEach(a=>a.currentTime=duration*.5);
   return {duration,samples,tracks:tracks.length,count:document.querySelectorAll('.pixel-runner').length,motion:JKPixelRunner.snapshot().motion};
  });
  assert.equal(paths.count,1);assert.equal(paths.tracks,3);assert.equal(paths.motion,'linear-cruise-ballistic-hops');
  const first=paths.samples[0],last=paths.samples.at(-1),velocity=(last.x-first.x)/(last.t-first.t);
  assert.ok(paths.samples.every(s=>Math.abs(s.x-first.x-velocity*s.t)<.05),'X must stay linear through every take-off/apex/landing');
  assert.ok(Math.min(...paths.samples.map(s=>s.y))<-20);
  assert.ok(paths.samples.every(s=>s.y<=.01),'the cube must not drop through its floor');
  assert.ok(paths.samples.slice(1).every((s,i)=>Math.abs(s.y-paths.samples[i].y)<8),'individual 60 Hz steps must stay continuous');
  console.log('PASS mobile cube: uniform horizontal speed, smooth ballistic arcs, fixed floor and three bounded compositor tracks');
  await p.waitForSelector('.pixel-road-car',{timeout:26000});
  const road=await p.evaluate(()=>{
   const car=document.querySelector('.pixel-road-car'),a=document.getAnimations().find(a=>a.effect.target===car);a.pause();
   const duration=a.effect.getTiming().duration,samples=[];
   for(const t of [.1,.3,.5,.7,.9]){a.currentTime=duration*t;const r=car.getBoundingClientRect();samples.push({t,x:r.x,y:r.y});}
   a.currentTime=duration*.5;
   return {samples,count:document.querySelectorAll('.pixel-road-car').length,direction:car.dataset.direction,pointerEvents:getComputedStyle(car).pointerEvents};
  });
  assert.equal(road.count,1);assert.equal(road.pointerEvents,'none');
  assert.ok(road.samples.every(s=>Math.abs(s.x-road.samples[0].x)<.01));
  const vertical=(road.samples[4].y-road.samples[0].y)/.8;
  assert.equal(Math.sign(vertical),road.direction==='down'?1:-1);
  assert.ok(road.samples.every(s=>Math.abs(s.y-road.samples[0].y-vertical*(s.t-.1))<.05));
  console.log('PASS occasional NES-style car: vertical constant-speed crossing, random lane/direction and no input interception');
  await p.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:true}})));
  assert.equal(await p.evaluate(()=>document.getAnimations().filter(a=>document.querySelector('.pixel-runner').contains(a.effect.target)).every(a=>a.playState==='paused')),true);
  await p.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:false}})));
  await p.evaluate(()=>{for(const selector of ['.pixel-runner','.pixel-road-car'])document.getAnimations().find(a=>a.effect.target===document.querySelector(selector)).finish();});
  await p.waitForFunction(()=>JKPixelRunner.snapshot().activeTracks===0&&!JKRoadTraffic.snapshot().active&&document.querySelectorAll('.pixel-runner,.pixel-road-car').length===0);
  assert.deepEqual(errors,[]);console.log('PASS group pause/resume and cleanup after a complete crossing');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
