const assert=require('node:assert/strict');
const{chromium}=require('playwright');
const base=process.env.JK_QA_URL||'http://127.0.0.1:3000';
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const c=await b.newContext({viewport:{width:1900,height:936}}),gifs=[],errors=[];
  await c.route(/\/vendor\/three\.module\.js/,r=>r.abort());
  const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/\/gif\d+\.gif/.test(r.url()))gifs.push(r.url());});
  await p.goto(base,{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>JKExperience.snapshot().entered);
  await p.waitForFunction(()=>JKDepthWallpaper.water.media?.format==='mp4'&&JKDepthWallpaper.water.media.readyState>=2&&!JKDepthWallpaper.water.media.paused);
  assert.deepEqual(gifs,[],'the full GIF must not decode beneath video');
  assert.equal(await p.locator('.depth-background-video').count(),1);
  assert.equal(await p.locator('#jk-background-water').count(),0,'no full-screen turbulence filter');
  assert.equal(await p.locator('.fondo-pantalla').evaluate(n=>getComputedStyle(n).backgroundImage),'none');
  for(let i=0;i<14;i++)await p.mouse.move(300+i*70,500+Math.sin(i)*100);
  await p.waitForFunction(()=>JKDepthWallpaper.water.activeRipples>0&&JKDepthWallpaper.water.fallbackCopies>0);
  const water=await p.evaluate(()=>JKDepthWallpaper.water);
  assert.equal(water.backend,'canvas');assert.equal(water.radiusScale,.5);assert.equal(water.maxRadius,148.5);assert.ok(water.fallbackPixels<=550000);assert.ok(water.fallbackCopies<=4);assert.ok(water.sourceCopies<=1);
  await p.screenshot({path:'/tmp/jk-native-background-water.png'});
  await p.waitForFunction(()=>JKDepthWallpaper.water.activeRipples===0,null,{timeout:8000});
  const count=await p.evaluate(()=>JKDepthWallpaper.water.renderCount);await p.waitForTimeout(350);assert.equal(await p.evaluate(()=>JKDepthWallpaper.water.renderCount),count,'water loop sleeps when ripples finish');
  await p.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:true}})));
  assert.equal(await p.locator('.depth-background-video').evaluate(n=>n.paused),true);
  await p.evaluate(()=>dispatchEvent(new CustomEvent('jk:app-focus',{detail:{open:false}})));
  await p.waitForFunction(()=>!document.querySelector('.depth-background-video').paused);
  await p.locator('.boton_color').focus();await p.keyboard.press('Enter');
  assert.equal(await p.locator('.depth-background-video').evaluate(n=>n.getAttribute('src')),null);
  assert.equal(await p.evaluate(()=>JKDepthWallpaper.water.media),null);
  assert.deepEqual(errors,[]);console.log('PASS native video only: no GIF downloads, bounded local refraction, one source-frame copy, idle sleep and decoder pause/release');
  await c.close();
  const gpu=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});
  const gp=await gpu.newPage();gp.on('pageerror',e=>errors.push(e.message));await gp.goto(base,{waitUntil:'domcontentloaded'});
  await gp.waitForFunction(()=>JKDepthWallpaper.status==='ready',null,{timeout:30000});
  assert.equal(await gp.locator('.depth-background-video').evaluate(n=>n.getAttribute('src')),null,'WebGL must release the backup decoder');
  assert.equal(await gp.evaluate(()=>JKDepthWallpaper.water.media),null);assert.deepEqual(errors,[]);
  console.log('PASS healthy 3D keeps the original scene and releases backup media');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
