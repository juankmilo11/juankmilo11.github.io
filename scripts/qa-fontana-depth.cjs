const assert=require('node:assert/strict'),fs=require('node:fs'),{chromium}=require('playwright');
const base=process.env.JK_QA_URL||'http://127.0.0.1:4173/',out=process.env.PARK_QA_DIR||'/workspace/research/fontana-depth';
(async()=>{
 fs.mkdirSync(out,{recursive:true});
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']});
 try{
  for(const mobile of[false,true]){
   const c=await browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},deviceScaleFactor:.6,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
   await c.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());
   const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);
   await p.waitForFunction(()=>JKExperience.snapshot().entered);
   await p.mouse.move(100,150);await p.waitForTimeout(150);
   if(mobile){await p.touchscreen.tap(20,600);assert.equal(await p.locator('.cursor-dot').isVisible(),false);}
   else{
    const cursor=await p.locator('.cursor-dot').evaluate(e=>{const s=getComputedStyle(e);return{w:s.width,h:s.height,background:s.backgroundImage,pointer:s.pointerEvents}});
    assert.equal(cursor.w,'12px');assert.equal(cursor.h,'21px');assert.ok(cursor.background.includes('road-fighter-cursor.svg'));assert.equal(cursor.pointer,'none');
    assert.equal(await p.locator('body.road-cursor-active').count(),1);await p.screenshot({path:out+'/yellow-cursor.png'});
    await p.evaluate(()=>window.dispatchEvent(new Event('blur')));assert.equal(await p.locator('.cursor-dot').isVisible(),false);
   }
   await p.clock.install();await p.clock.fastForward(80000);
   assert.equal(await p.locator('.pixel-road-car').count(),0);assert.equal(await p.evaluate(()=>JKRoadTraffic.snapshot().enabled),false);assert.equal(await p.evaluate(()=>JKRoadTraffic.snapshot().runs),0);assert.deepEqual(errors,[]);
   await c.close();console.log('PASS yellow cursor / no ambient Road Fighter cars:',mobile?'mobile':'desktop');
  }
  // Exercise the actual water GLSL on Cloud's software GPU. This test-only route
  // bypasses software selection/frame budgeting at a small viewport; it is not
  // a performance claim about hardware, and changes no production feature flag.
  const c=await browser.newContext({viewport:{width:640,height:354},deviceScaleFactor:.6});
  await c.route('**/shared/orb-surfaces.js*',r=>r.abort());
  await c.route('**/shared/depth-wallpaper.js*',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(require('node:path').resolve(__dirname,'../shared/depth-wallpaper.js'),'utf8').replace("if(/swiftshader|llvmpipe|software rasterizer/i.test(gpu))",'if(false)').replace('if(slowFrames>=10)','if(false)')}));
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!m.text().includes('net::ERR_FAILED'))errors.push(m.text())});
  await p.goto(base);await p.waitForFunction(()=>JKExperience.snapshot().entered&&JKDepthWallpaper.status==='ready'&&JKDepthWallpaper.park?.layers===31,null,{timeout:90000});
  await p.mouse.move(80,200);await p.mouse.move(160,180,{steps:3});await p.waitForFunction(()=>JKDepthWallpaper.water.renderCount>0,null,{timeout:30000});
  await p.screenshot({path:out+'/warm-shader.png'});assert.deepEqual(errors,[]);
  const state=await p.evaluate(()=>({park:JKDepthWallpaper.park,water:JKDepthWallpaper.water,draws:JKDepthWallpaper.drawCalls}));fs.writeFileSync(out+'/depth-browser-results.json',JSON.stringify({cursor:true,noTraffic:true,coarseTouch:true,warmShader:state,errors},null,2));
  await c.close();console.log('PASS reconstructed architecture and warm light/refraction GLSL, no console errors.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
