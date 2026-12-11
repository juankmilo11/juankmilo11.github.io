const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const visual=process.argv.includes('--visual');
(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:visual?'reduce':'no-preference'});
    if(!visual){await context.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());await context.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());}
    const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(process.env.JK_QA_URL||'http://127.0.0.1:3000');
    await p.waitForFunction(()=>JKExperience.snapshot().entered);
    await p.evaluate(()=>JKOrbLife.damageAfterBounce=()=>0);
    if(visual)await p.waitForFunction(()=>JKOrbSurfaces.status==='ready');
    const touch=await context.newCDPSession(p),point=async selector=>{
      const r=await p.locator(selector).boundingBox();return{x:r.x+r.width/2,y:r.y+r.height/2};
    };
    const send=(type,at)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:at?[at]:[]});
    const original=await p.evaluate(()=>JKZeroGravity.snapshot());
    const speed=await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--rotation-speed'));
    const background={x:195,y:140};
    await send('touchStart',background);
    await send('touchMove',await point('.title-trigger'));
    await p.waitForFunction(()=>document.querySelector('.title-trigger').classList.contains('ink-held'));
    await send('touchMove',background);
    await p.waitForFunction(()=>!document.querySelector('.title-trigger').classList.contains('ink-held'));
    for(const selector of ['.enlace-paca','.enlace-fct','.escenario']){
      await send('touchMove',await point(selector));
      await p.waitForFunction(selector=>document.querySelector(selector).classList.contains('orb-lit'),selector);
      await p.waitForFunction(selector=>JKOrbEffects.snapshot().hovering===document.querySelector(selector).dataset.orbId,selector);
      if(visual&&selector==='.enlace-paca'){
        await p.waitForFunction(()=>JKOrbSurfaces.snapshot().hoverLevels[2]>.9);
        const gl=await p.evaluate(()=>JKOrbSurfaces.snapshot());assert.ok(gl.shellLights[2]>3&&gl.auraLevels[2]>.5);
      }
      await send('touchMove',background);
      await p.waitForFunction(selector=>!document.querySelector(selector).classList.contains('orb-lit'),selector);
    }
    await send('touchEnd');
    assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--rotation-speed')),speed);
    assert.equal(await p.locator('.ventana').count(),0,'crossing app spheres must not open them');
    const after=await p.evaluate(()=>JKZeroGravity.snapshot());
    original.bodies.forEach((b,i)=>{assert.equal(after.bodies[i].x,b.x);assert.equal(after.bodies[i].y,b.y);});
    console.log('PASS background-origin touch sweep lights title and successive spheres without activating or moving them');

    const start=await point('.enlace-paca');
    await send('touchStart',start);
    await p.waitForFunction(()=>document.querySelector('.enlace-paca').classList.contains('orb-lit'));
    for(let i=1;i<=6;i++)await send('touchMove',{x:start.x-i*8,y:start.y+i*8});
    await p.waitForFunction(()=>{
      const body=JKZeroGravity.snapshot().bodies.find(b=>b.id==='enlace enlace-paca'),fx=JKOrbEffects.snapshot();
      const shown=window.JKOrbSurfaces?.getDisplayedBody(body.id)||body;
      return body.held&&fx.orbitCenter&&Math.hypot(fx.orbitCenter.x-shown.x,fx.orbitCenter.y-shown.y)<3;
    });
    assert.equal(await p.locator('.enlace-paca').evaluate(n=>n.classList.contains('orb-lit')),true);
    await p.screenshot({path:visual?'/tmp/jk-touch-sweep-3d.png':'/tmp/jk-touch-sweep.png'});
    await send('touchCancel');
    await p.waitForFunction(()=>JKOrbFeedback.snapshot().touchPointers===0&&!document.querySelector('.enlace-paca').classList.contains('orb-lit'));
    await p.waitForFunction(()=>JKOrbEffects.snapshot().orbitParticles===0,null,{timeout:8000});
    assert.equal(await p.locator('.ventana').count(),0);
    assert.equal(await p.evaluate(()=>JKOrbFeedback.snapshot().touchFramePending),false);
    console.log('PASS dragged sphere keeps its bulb/aura and attached electrons, then clears after cancellation');
    // The desktop owns drag gestures; embedded applications retain native scrolling.
    await p.route('**/pages/paula/index.html',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div style="height:4000px;background:linear-gradient(#eed,#667)">Scroll test</div>'}));
    await p.locator('.enlace-paca').focus();await p.keyboard.press('Enter');
    const iframe=p.locator('.ventana iframe');await iframe.waitFor();
    const frame=await (await iframe.elementHandle()).contentFrame();await frame.waitForLoadState();
    const r=await iframe.boundingBox(),from={x:r.x+r.width/2,y:r.y+r.height*.75};
    await send('touchStart',from);
    for(let i=1;i<=8;i++)await send('touchMove',{x:from.x,y:from.y-i*20});
    await send('touchEnd');
    await frame.waitForFunction(()=>scrollY>50);
    assert.deepEqual(errors,[]);console.log('PASS native scrolling remains available inside embedded applications');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
