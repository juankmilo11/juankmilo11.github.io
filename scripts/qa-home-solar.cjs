// Native-input checks for the calm desktop, responsive satellite paths and short intro.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const life=require('../shared/orb-life.js');
const base=process.env.JK_QA_URL||'http://127.0.0.1:4173';
const visual=process.argv.includes('--visual');
const introOnly=process.argv.includes('--intro-only');
async function drag(page,context,body,touch){
 const end={x:body.x-45,y:body.y+35};
 if(touch){
  const cdp=await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:body.x,y:body.y}]});
  for(let i=1;i<=8;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:body.x+(end.x-body.x)*i/8,y:body.y+(end.y-body.y)*i/8}]});await page.waitForTimeout(16);}
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();
 }else{await page.mouse.move(body.x,body.y);await page.mouse.down();await page.mouse.move(end.x,end.y,{steps:8});await page.mouse.up();}
}
function assertOrbit(s){
 assert.equal(s.motion,'orbiting');assert.equal(s.bodies.length,s.orbitLayout.count+1);
 s.bodies.forEach((b,i)=>{
  const p=life.orbitPoint(s.orbitLayout,i,s.orbitPhase);
  assert.ok(Math.hypot(b.x-p.x,b.y-p.y)<.8,`${b.id} should follow its shared orbital phase`);
  assert.ok(b.x-b.r>=-.01&&b.x+b.r<=s.bounds.width+.01);
  assert.ok(b.y-b.r>=-.01&&b.y+b.r<=s.bounds.bottom+.01);
 });
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const cases=visual?[[1440,900,false],[390,844,false]]:[[1440,900,false],[390,844,false],[844,390,false],[320,568,false],[390,844,true]];
  for(const [width,height,reduced]of cases){
   const touch=width<1000;
   const context=await browser.newContext({viewport:{width,height},isMobile:touch,hasTouch:touch,reducedMotion:(reduced||visual)?'reduce':'no-preference'});
   if(!visual)await context.route(/\/shared\/(?:depth-wallpaper|orb-surfaces)\.js(?:\?|$)/,r=>r.abort());
   await context.route(/\/pages\/paula\/index\.html/,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>PACA · QA frame</title><p>Host window test</p>'}));
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(base,{waitUntil:'domcontentloaded'});
   const intro=await page.evaluate(()=>JKExperience.snapshot());
   assert.equal(intro.style,'juanka-graffiti-3d');assert.ok(intro.totalMilliseconds<=4350,'intro must take less than half the previous 8.7 seconds');
   assert.equal(await page.locator('.tag-intro-face').getAttribute('src').then(s=>s.endsWith('/shared/assets/juanka-tag.png')),true);
   assert.equal(await page.locator('.tag-intro-layer').count(),width<=600?8:12);
   assert.equal(await page.locator('#reloj,.ship-joystick').count(),0);
   assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>/clock-ship\.js|ship-controls\.js|clock-cinema\.css/.test(r.name))),false);
   const organizerSize=await page.locator('.pausa-orbitas').evaluate(n=>({width:n.getBoundingClientRect().width,icon:n.querySelector('.launch-bezel').getBoundingClientRect().width}));
   assert.equal(organizerSize.icon,width<=600?15:16);assert.ok(organizerSize.width>=(touch?44:27));
   if(visual){await page.waitForTimeout(900);await page.screenshot({path:`/tmp/juanka-metal-intro-${width}.png`});}
   await page.waitForFunction(()=>JKExperience.snapshot().interactive,null,{timeout:15000});
   const entered=await page.evaluate(()=>JKExperience.snapshot().enteredMilliseconds);
   if(!visual)assert.ok(entered<4350,`intro took ${entered}ms`);
   assert.equal(await page.locator('.pagina').evaluate(n=>n.inert),false);
   assert.equal(await page.locator('.desktop-focus-veil,.cinema-optical-copy').count(),0);
   if(visual){
    await page.waitForFunction(()=>window.JKOrbSurfaces?.snapshot().framesRendered>0,null,{timeout:30000});
    await page.screenshot({path:`/tmp/juanka-solar-final-${width}.png`});
    assert.deepEqual(errors,[]);console.log(`PASS real 3D surfaces and solar light ${width}x${height}`);await context.close();continue;
   }
   if(introOnly){assert.deepEqual(errors,[]);console.log(`PASS original JUANKA graffiti intro ${width}x${height}, reduced=${reduced}, ${Math.round(entered)}ms`);await context.close();continue;}
   assert.equal(await page.locator('.balloon-details,.pixel-runner').count(),0);
   assert.equal(await page.evaluate(()=>performance.getEntriesByType('resource').some(r=>/balloon-(?:details|strings)\.js|pixel-runner\.js/.test(r.name))),false);
   assert.equal((await page.evaluate(()=>JKOrbEffects.snapshot())).strings,0);
   if(reduced){
    const before=await page.evaluate(()=>JKZeroGravity.snapshot());await page.waitForTimeout(200);
    assert.deepEqual((await page.evaluate(()=>JKZeroGravity.snapshot())).bodies,before.bodies);
    assert.equal(await page.locator('.solar-rays').evaluate(n=>getComputedStyle(n).animationName),'none');
   }else{
    const before=await page.evaluate(()=>JKZeroGravity.snapshot());assertOrbit(before);
    await page.waitForTimeout(700);const after=await page.evaluate(()=>JKZeroGravity.snapshot());assertOrbit(after);
    assert.ok(after.orbitPhase>before.orbitPhase);
    assert.equal(after.bodies.at(-1).x,before.bodies.at(-1).x);assert.equal(after.bodies.at(-1).y,before.bodies.at(-1).y);
    assert.ok(after.bodies.every(b=>Math.hypot(b.vx,b.vy)<35),'automatic orbits should remain slow');
    assert.equal(await page.locator('.solar-light > i').count(),5);
    const bubble=after.bodies.find(b=>b.id.includes('enlace-paca'));
    await page.mouse.move(bubble.x,bubble.y);await page.waitForTimeout(150);
    assert.equal((await page.evaluate(()=>JKOrbEffects.snapshot())).orbitParticles,0);
    assert.equal(await page.locator('.cursor-dot').evaluate(n=>getComputedStyle(n).width),'14px');
    await drag(page,context,bubble,touch);
    assert.equal((await page.evaluate(()=>JKZeroGravity.snapshot())).motion,'free');
   }
   const organizer=page.locator('.pausa-orbitas');if(touch)await organizer.tap();else await organizer.click();
   await page.waitForFunction(reduced=>JKZeroGravity.snapshot().motion===(reduced?'resting':'orbiting'),reduced,{timeout:10000});
   if(!reduced){
    assertOrbit(await page.evaluate(()=>JKZeroGravity.snapshot()));
    // Keyboard activation catches the moving bubble without a pointer race.
    await page.locator('.enlace-paca').focus();await page.keyboard.press('Enter');await page.locator('.ventana').waitFor();
    const stopped=await page.evaluate(()=>JKZeroGravity.snapshot().orbitPhase);await page.waitForTimeout(150);
    assert.equal(await page.evaluate(()=>JKZeroGravity.snapshot().orbitPhase),stopped);
    assert.equal(await page.locator('.solar-rays').evaluate(n=>getComputedStyle(n).animationPlayState),'paused');
    await page.locator('.cerrar-ventana').click();
    await page.waitForFunction(phase=>JKZeroGravity.snapshot().orbitPhase>phase,stopped,{timeout:4000});
    if(visual){await page.waitForFunction(()=>JKOrbSurfaces.snapshot().framesRendered>0,{},{timeout:30000});await page.screenshot({path:`/tmp/juanka-solar-final-${width}.png`});}
   }
   assert.deepEqual(errors,[]);console.log(`PASS clean bubbles, short original JUANKA graffiti intro (${Math.round(entered)}ms), native drag/reset, orbit and pause ${width}x${height}, reduced=${reduced}, visual=${visual}`);
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
