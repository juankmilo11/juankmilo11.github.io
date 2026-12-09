const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:1100,height:800}}),p=await context.newPage(),errors=[];
  p.on('pageerror',error=>errors.push(error.message));
  await p.setContent('<body style="margin:0;background:#071222"><button id="orb" style="position:fixed;left:435px;top:285px;width:130px;height:130px;border:0;border-radius:50%;background:radial-gradient(circle at 30% 20%,#e0faff99,#7d46b259 38%,#101d3b77);color:#edb8ff;font:bold 23px sans-serif">PACA</button></body>');
  await p.addStyleTag({content:'.orb-effects-canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none}'});
  await p.addScriptTag({path:path.resolve('shared/orb-life.js')});
  await p.addScriptTag({path:path.resolve('shared/orb-effects.js')});
  await p.evaluate(()=>{
   window.atomicBody={id:'test',x:500,y:350,r:65,hue:315,broken:false};
   dispatchEvent(new CustomEvent('jk:orbs-painted',{detail:{bodies:[atomicBody]}}));
   dispatchEvent(new CustomEvent('jk:orb-hover',{detail:{...atomicBody,active:true}}));
  });
  await p.waitForFunction(()=>JKOrbEffects.snapshot().orbitParticles===3&&JKOrbEffects.snapshot().occludedSegments>0);
  const first=await p.evaluate(()=>JKOrbEffects.snapshot());
  assert.equal(first.orbitalPlanes,3);assert.equal(first.orbitOcclusion,true);
  assert.ok(first.frontSegments>0&&first.backSegments>0);assert.ok(first.visibleElectrons+first.hiddenElectrons===3);
  assert.equal(first.maxOrbitParticles,6);assert.ok(first.sparks<=first.maxSparks);
  await p.waitForTimeout(350);await p.screenshot({path:'/tmp/jk-atomic-orbits.png'});
  console.log('PASS three tilted 3D orbital planes, back-side occlusion and bounded luminous particles');
  for(let i=0;i<14;i++){
   await p.evaluate(i=>{atomicBody.x=500+i*8;atomicBody.y=350+i*2;atomicBody.hue=35;dispatchEvent(new CustomEvent('jk:orbs-painted',{detail:{bodies:[{...atomicBody}]}}));},i);
   await p.waitForTimeout(16);
  }
  const moved=await p.evaluate(()=>JKOrbEffects.snapshot());
  assert.ok(moved.orbitEnergy>.1);assert.equal(moved.orbitCenter.x,604);assert.equal(moved.orbitCenter.y,376);
  await p.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:true}})));
  const paused=await p.evaluate(()=>JKOrbEffects.snapshot());await p.waitForTimeout(120);
  assert.equal(paused.active,false);assert.deepEqual((await p.evaluate(()=>JKOrbEffects.snapshot())).orbitCenter,paused.orbitCenter);
  await p.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:false}})));
  await p.waitForFunction(()=>JKOrbEffects.snapshot().orbitParticles===0&&!JKOrbEffects.snapshot().active);
  console.log('PASS orbital response follows live sphere motion and pauses/fades cleanly around applications');
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.evaluate(()=>dispatchEvent(new CustomEvent('jk:orb-hover',{detail:{...atomicBody,active:true}})));
  await p.waitForFunction(()=>JKOrbEffects.snapshot().orbitParticles===3);
  await p.evaluate(()=>{atomicBody.broken=true;dispatchEvent(new CustomEvent('jk:orbs-painted',{detail:{bodies:[{...atomicBody}]}}));});
  await p.waitForFunction(()=>JKOrbEffects.snapshot().orbitParticles===0&&!JKOrbEffects.snapshot().hovering);
  console.log('PASS reduced-motion hover preserves structure and destroyed spheres clear their orbits');

  const v=await context.newPage();v.on('pageerror',error=>errors.push(error.message));
  await v.clock.install();await v.setContent('<body></body>');
  await v.evaluate(()=>{Math.random=()=>.75;});
  await v.addScriptTag({path:path.resolve('shared/pixel-visitors.js')});
  await v.evaluate(()=>dispatchEvent(new CustomEvent('jk:launch')));
  const firstDelay=await v.evaluate(()=>JKPixelVisitors.snapshot().nextIn);assert.ok(firstDelay>=20000&&firstDelay<=34000);
  for(let i=0;i<7;i++){
   const delay=await v.evaluate(()=>JKPixelVisitors.snapshot().nextIn);await v.clock.fastForward(delay+5);
   await v.waitForFunction(()=>JKPixelVisitors.snapshot().active);
   assert.equal(await v.locator('.pixel-visitor').count(),1);
   await v.evaluate(()=>document.querySelector('.pixel-visitor').getAnimations()[0].finish());
   await v.waitForFunction(()=>!JKPixelVisitors.snapshot().active);
   const next=await v.evaluate(()=>JKPixelVisitors.snapshot().nextIn);assert.ok(next>=55000&&next<=90000);
  }
  const visitors=await v.evaluate(()=>JKPixelVisitors.snapshot()),history=visitors.history;
  assert.equal(new Set(history.map(route=>route.direction)).size,2);
  assert.ok(history.some((route,i)=>i&&route.direction===history[i-1].direction),'direction must not alternate rigidly');
  assert.ok(new Set(history.map(route=>route.startY)).size>1);
  assert.ok(history.every(route=>route.startY>=96&&route.startY<=656&&route.endY>=80&&route.endY<=704));
  console.log('PASS slightly faster rare visitors vary both directions and entry/exit heights, without rigid alternation');
  const delay=await v.evaluate(()=>JKPixelVisitors.snapshot().nextIn);await v.clock.fastForward(delay+5);await v.waitForFunction(()=>JKPixelVisitors.snapshot().active);
  await v.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:true}})));
  assert.equal(await v.evaluate(()=>JKPixelVisitors.snapshot().paused),true);
  const runs=await v.evaluate(()=>JKPixelVisitors.snapshot().runs);await v.clock.fastForward(180000);assert.equal(await v.evaluate(()=>JKPixelVisitors.snapshot().runs),runs);
  assert.deepEqual(errors,[]);
  console.log('PASS visitor pool remains one and application suspension creates no queued flybys');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
