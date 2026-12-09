const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.JK_QA_URL||'http://127.0.0.1:3000',visual=process.argv.includes('--visual');
const ship=p=>p.evaluate(()=>JKClockShip.snapshot());
async function ready(p){await p.waitForFunction(()=>JKExperience?.snapshot().entered,null,{timeout:25000});await p.evaluate(()=>JKOrbLife.damageAfterBounce=d=>d);}
async function unlock(p,touch=false){for(let i=0;i<3;i++){if(touch)await p.locator('.escenario').tap();else{await p.locator('.escenario').focus();await p.keyboard.press('Enter');}await p.waitForTimeout(430);}}
async function block(context){await context.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());await context.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());}
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:visual?'reduce':'no-preference'});if(!visual)await block(context);
  const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await ready(p);
  if(visual){
    await p.waitForFunction(()=>JKOrbSurfaces.snapshot().framesRendered>0,null,{timeout:30000});
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.waitForFunction(()=>new Set(JKOrbSurfaces.snapshot().neonLevels.slice(0,6).map(n=>n.toFixed(1))).size>=3,null,{timeout:15000});
    const phases=await p.evaluate(()=>JKOrbSurfaces.snapshot().neonPhases);assert.equal(new Set(phases).size,7);
    const point=await p.locator('.enlace-paca').boundingBox();await p.mouse.move(point.x+point.width/2,point.y+point.height/2);
    await p.waitForFunction(()=>JKOrbSurfaces.snapshot().hoverLevels[2]>.6,null,{timeout:15000});
    assert.equal(await p.evaluate(()=>JKOrbEffects.snapshot().orbitParticles),3);
    await p.screenshot({path:'/tmp/jk-aerosol-hover.png'});
    await p.emulateMedia({reducedMotion:'reduce'});await unlock(p);await p.locator('#reloj').click();
    await p.waitForFunction(()=>JKClockShip.snapshot().deploy===1,null,{timeout:15000});
    await p.screenshot({path:'/tmp/jk-cadillac-visual.png'});
    console.log('PASS real WebGL staggered neon, lit hover, smaller kanji and chrome cruiser design');
  }else{
    await p.waitForTimeout(2500);
    assert.equal(await p.evaluate(()=>document.fonts.check('24px "JK Spray"')),true);
    const lettering=await p.evaluate(()=>({status:window.JKTagTitle?.status,tagged:document.querySelector('.titulo').classList.contains('title-tagged'),font:getComputedStyle(document.querySelector('.titulo')).fontFamily}));
    if(lettering.status==='ready')assert.equal(lettering.tagged,true);else assert.ok(lettering.font.includes('JK Spray'));
    assert.equal(await p.locator('#reloj').evaluate(n=>getComputedStyle(n).borderRadius),'13px');
    const locked=await ship(p);await p.keyboard.down('a');await p.waitForTimeout(200);await p.keyboard.up('a');
    assert.equal((await ship(p)).x,locked.x);assert.equal((await ship(p)).mode,'clock');
    await p.screenshot({path:'/tmp/jk-spray-clock.png'});
    await unlock(p);assert.equal((await ship(p)).armed,true);
    await p.keyboard.down('a');await p.waitForTimeout(150);
    const middle=await ship(p);assert.equal(middle.mode,'deploying');assert.ok(middle.deploy>0&&middle.deploy<1);
    await p.waitForFunction(()=>JKClockShip.snapshot().deploy===1);
    await p.waitForTimeout(200);await p.screenshot({path:'/tmp/jk-cadillac-flight.png'});await p.keyboard.up('a');
    assert.ok((await ship(p)).x<locked.x-20);
    await p.evaluate(()=>dispatchEvent(new Event('blur')));
    await p.waitForTimeout(120);assert.equal((await ship(p)).mode,'flight');
    await p.evaluate(()=>dispatchEvent(new Event('focus')));
    await p.waitForFunction(()=>JKClockShip.snapshot().mode==='clock',null,{timeout:7500});
    assert.equal((await ship(p)).angle,0);assert.equal((await ship(p)).vx,0);
    console.log('PASS tag lettering, locked rectangular clock, slower unfolding cruiser and automatic idle folding');
    await p.keyboard.down('d');await p.waitForFunction(()=>JKClockShip.snapshot().deploy===1);await p.keyboard.up('d');
    await p.locator('.escenario').focus();await p.keyboard.press('Enter');
    assert.equal((await ship(p)).armed,false);
    await p.waitForFunction(()=>JKClockShip.snapshot().mode==='clock',null,{timeout:4000});
    const off=await ship(p);await p.keyboard.down('d');await p.waitForTimeout(200);await p.keyboard.up('d');assert.equal((await ship(p)).x,off.x);
    console.log('PASS leaving maximum speed safely folds and locks the rocket again');
    const box=await p.locator('.enlace-paca').boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
    await p.waitForFunction(()=>JKOrbEffects.snapshot().hovering==='enlace enlace-paca'&&JKOrbEffects.snapshot().orbitParticles===3);
    assert.equal((await p.evaluate(()=>JKOrbEffects.snapshot())).orbitParticles,3);
    await p.mouse.move(2,500);await p.waitForFunction(()=>JKOrbEffects.snapshot().hovering===null&&JKOrbEffects.snapshot().orbitParticles===0);
    console.log('PASS hover bulb and orbital motes stop cleanly when the pointer leaves');

    const mContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});await block(mContext);
    const m=await mContext.newPage();m.on('pageerror',e=>errors.push(e.message));await m.goto(base);await ready(m);
    await m.locator('#reloj').tap();assert.equal((await ship(m)).mode,'clock');assert.equal((await ship(m)).joystick.visible,false);
    await unlock(m,true);assert.equal((await ship(m)).mode,'clock');
    await m.locator('#reloj').tap();await m.waitForFunction(()=>JKClockShip.snapshot().deploy===1);
    const start=await ship(m),b=await m.locator('.ship-joystick').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
    const touch=await mContext.newCDPSession(m);
    const points=(x,y)=>[{id:1,x,y,radiusX:4,radiusY:4,force:1}];
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points(x,y)});
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(x+4,y+3)});await m.waitForTimeout(220);
    const still=await ship(m);assert.equal(still.joystick.inputX,0);assert.equal(still.joystick.inputY,0);assert.ok(Math.hypot(still.x-start.x,still.y-start.y)<.1);
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:points(x-130,y-60)});await m.waitForTimeout(400);
    const moving=await ship(m);assert.ok(Math.abs(moving.joystick.x-start.joystick.x)>40);assert.ok(Math.hypot(moving.x-start.x,moving.y-start.y)>10);
    await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});assert.equal((await ship(m)).joystick.held,false);assert.equal((await ship(m)).joystick.inputX,0);
    await m.waitForFunction(()=>JKClockShip.snapshot().mode==='clock',null,{timeout:7500});assert.equal((await ship(m)).joystick.visible,false);
    console.log('PASS native mobile tap activation, joystick deadzone, free relocation, cancellation and idle return');

    const v=await context.newPage();await v.clock.install();await v.setContent('<body></body>');
    await v.addScriptTag({path:require('node:path').resolve('shared/pixel-visitors.js')});
    await v.evaluate(()=>dispatchEvent(new CustomEvent('jk:launch')));
    const delay=await v.evaluate(()=>JKPixelVisitors.snapshot().nextIn);assert.ok(delay>=20000&&delay<=34000);
    await v.clock.fastForward(35000);await v.waitForFunction(()=>JKPixelVisitors.snapshot().active);
    assert.equal(await v.locator('.pixel-visitor').count(),1);assert.ok(await v.locator('.pixel-visitor rect').count()>20);
    await v.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:true}})));assert.equal(await v.evaluate(()=>JKPixelVisitors.snapshot().paused),true);
    await v.clock.fastForward(120000);assert.equal(await v.evaluate(()=>JKPixelVisitors.snapshot().runs),1);
    await v.evaluate(()=>{dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:false}}));document.querySelector('.pixel-visitor').getAnimations()[0].finish();});
    await v.waitForFunction(()=>!JKPixelVisitors.snapshot().active);
    const next=await v.evaluate(()=>JKPixelVisitors.snapshot().nextIn);assert.ok(next>=55000&&next<=90000);
    console.log('PASS bounded rare pixel visitors, long intervals and application suspension');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
