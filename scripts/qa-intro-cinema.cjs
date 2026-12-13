const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const visual=process.argv.includes('--visual');
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  for(const reduced of (visual?[false]:[false,true])){
   const context=await browser.newContext({viewport:{width:1280,height:900},reducedMotion:reduced?'reduce':'no-preference'});
   if(visual)await context.addInitScript(()=>{
    // Software WebGL may compile longer than the intro itself. Hold only the
    // resource-ready signal until initial assertions finish; the real renderers
    // and every focus animation run unchanged once that signal is released.
    const dispatch=window.dispatchEvent.bind(window);let released=false,pending=null;
    window.dispatchEvent=event=>{if(event.type==='jk:ready'&&!released){pending=event;return true;}return dispatch(event);};
    window.__releaseCinemaReady=()=>{released=true;if(pending)dispatch(pending);};
   });
   if(!visual){await context.route(/\/shared\/(?:orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());await context.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());}
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(process.env.JK_QA_URL||'http://127.0.0.1:3000',{waitUntil:'domcontentloaded'});
   assert.equal(await page.locator('.cinema-slice').count(),20);
   assert.equal(await page.locator('.intro-orbit,.intro-traffic,.intro-mark').count(),0);
   assert.equal(await page.locator('.jk-intro').isVisible(),true);
   assert.equal(await page.locator('.pagina').evaluate(n=>n.inert),true);
   const state=await page.evaluate(()=>JKExperience.snapshot());assert.equal(state.style,'pixel-xp-3d');assert.equal(state.lettering,'8-bit-graffiti');assert.equal(await page.locator('.cinema-depth-pixel').count(),14);assert.equal(state.closingMilliseconds,reduced?180:2000);assert.equal(state.optics,'cached-opacity-crossfade');
   if(!reduced){
    assert.equal(await page.locator('.optical-slice').count(),3,'the blurred endpoint only needs three static depth samples');
    assert.equal(await page.locator('.cinema-optical-copy').evaluate(n=>n.getAnimations()[0].effect.getKeyframes().every(frame=>!('filter' in frame)&&!('backdropFilter' in frame))),true,'intro focus changes opacity only');
   }
   const camera=await page.locator('.cinema-camera').evaluate(n=>getComputedStyle(n).perspective);assert.equal(camera,'1150px');
   if(reduced)assert.equal(await page.locator('.cinema-monogram').evaluate(n=>getComputedStyle(n).animationName),'none');
   if(!visual)await page.waitForTimeout(1700);
   assert.equal(await page.locator('.jk-intro').isVisible(),true,'the cinematic loading gate should retain the minimum startup');
   if(!reduced&&!visual)await page.waitForTimeout(2000);
   if(!reduced){
    if(visual)await page.evaluate(()=>window.__releaseCinemaReady());
    await page.waitForFunction(()=>document.querySelector('.jk-intro').classList.contains('intro-leaving'));
    assert.equal(await page.locator('.desktop-focus-veil').count(),1,'blur underlay must precede the intro fade');
    assert.equal(await page.locator('.cinema-optical-copy').evaluate(n=>getComputedStyle(n).animationName),'none','closing must not restart the opening CSS focus animation');
    const before=await page.locator('.cinema-optical-copy').evaluate(n=>Number(getComputedStyle(n).opacity));
    await page.waitForTimeout(600);
    const during=await page.locator('.cinema-optical-copy').evaluate(n=>Number(getComputedStyle(n).opacity));
    assert.ok(during>before&&during<.9,'outro blur must build gradually, without a one-frame snap');
    assert.equal(await page.locator('.cinema-optical-copy').evaluate(n=>n.getAnimations()[0].effect.getKeyframes().every(frame=>!('filter' in frame)&&!('backdropFilter' in frame))),true,'closing focus changes opacity only');
    await page.waitForFunction(()=>document.querySelector('.jk-intro').hidden);
    assert.equal(await page.locator('.pagina').evaluate(n=>n.inert),true,'keep the animated desktop still during focus');
    if(visual){const frames=await page.evaluate(()=>JKOrbSurfaces.snapshot().framesRendered);await page.waitForTimeout(250);assert.equal(await page.evaluate(()=>JKOrbSurfaces.snapshot().framesRendered),frames,'do not animate the 3D underlay during the optical crossfade');}
    assert.equal(await page.locator('.desktop-focus-veil').evaluate(n=>getComputedStyle(n).backdropFilter),'blur(14px)');
    assert.equal(await page.locator('.desktop-focus-veil').evaluate(n=>n.getAnimations()[0].effect.getKeyframes().every(frame=>!('filter' in frame)&&!('backdropFilter' in frame))),true);
   }
   await page.waitForFunction(()=>JKExperience.snapshot().entered,null,{timeout:15000});
   assert.equal(await page.locator('.jk-intro').isVisible(),false);assert.equal(await page.locator('.pagina').evaluate(n=>n.inert),false);
   assert.equal(await page.locator('.cinema-camera canvas').count(),0,'the opening must not allocate another WebGL context');
   assert.deepEqual(errors,[]);
   console.log(`PASS pixel graffiti, finite 3D layers, launch gate and ${reduced?'reduced':'standard'} reveal`);
   await context.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
