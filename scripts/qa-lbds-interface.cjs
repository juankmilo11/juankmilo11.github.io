// Read-only UI QA. No production accounts or customer records are created.
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.LBDS_QA_URL||'http://127.0.0.1:4173/pages/sura/';
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{for(const [width,height]of[[1440,900],[390,844],[844,390]]){
  const c=await b.newContext({viewport:{width,height},isMobile:width<900,hasTouch:width<900,serviceWorkers:'block',ignoreHTTPSErrors:process.env.LBDS_QA_HTTPS==='1'}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.waitForTimeout(1600);
  assert.match(await p.locator('h1').innerText(),/CIUDAD\s+SALUD/);assert.equal(await p.locator('#intro h1 img').count(),0);
  assert.equal((await p.locator('#intro-enter').innerText()).trim(),'Comenzar');
  assert.equal(await p.getByText('Una aventura de LBDSeguros',{exact:false}).count(),0);
  await p.screenshot({path:`/tmp/lbds-refined-title-${width}.png`});
  await p.locator('#intro-enter').click();await p.locator('#intro').waitFor({state:'hidden'});
  const hud=await p.locator('.game-hud').boundingBox();assert.ok(hud.height<=56&&hud.width<width-10);if(width>900)assert.ok(hud.width<width*.6);
  assert.equal(await p.locator('#quest-pin').isVisible(),false);await p.locator('#missions-toggle').click();assert.equal(await p.locator('#quest-pin').isVisible(),true);assert.equal(await p.locator('#missions-toggle').getAttribute('aria-expanded'),'true');await p.locator('#missions-toggle').click();
  await p.locator('.game-hud [data-open=controls]').click();assert.equal(await p.locator('#panel-title').innerText(),'Instrucciones');assert.ok(!(await p.locator('#panel-body').innerText()).includes('A táctil'));await p.locator('#panel-close').click();
  await p.locator('.game-hud [data-open=emergency]').click();assert.match(await p.locator('#panel-body').innerText(),/123/);await p.locator('#panel-close').click();
  const initial=await p.evaluate(()=>LBDSCity.snapshot());assert.deepEqual(initial.world,{width:1440,height:1080});assert.equal(initial.missionTargets.length,10);assert.ok(new Set(initial.villagers.map(v=>v.look)).size>=8);
  await p.locator('#zoom-out').click();const wide=await p.evaluate(()=>LBDSCity.snapshot());assert.ok(wide.camera.w>initial.camera.w);await p.locator('#zoom-in').click();assert.equal(await p.evaluate(()=>LBDSCity.zoom),1);
  await p.locator('#city').hover();await p.mouse.wheel(0,-90);await p.waitForFunction(()=>LBDSCity.zoom>1);await p.locator('#zoom-reset').click();
  if(width<900){const touch=await c.newCDPSession(p),y=height*.45;await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:width*.4,y},{x:width*.6,y}]});await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:width*.4-30,y},{x:width*.6+30,y}]});await p.waitForFunction(()=>LBDSCity.zoom>1);await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await p.locator('#zoom-reset').click();await p.waitForTimeout(450);}
  // Real canvas click after zoom: route to a visible door, not screen constants.
  const {buildings}=await p.evaluate(async()=>({buildings:(await import(new URL('data.js',location.href).href)).buildings}));
  const target=buildings.find(v=>v.id===(height<500?'gym':'clinic')),door={x:target.x+target.w/2,y:target.y+target.h+18};
  const state=await p.evaluate(()=>LBDSCity.snapshot()),rect=await p.locator('#city').boundingBox();
  const sx=(door.x-state.camera.x)*rect.width/state.camera.w,sy=(door.y-state.camera.y)*rect.height/state.camera.h;
  await p.locator('#city').click({position:{x:sx,y:sy}});await p.waitForFunction(()=>['clinic','gym'].includes(LBDSCity.snapshot().room),null,{timeout:15000});await p.locator('#room-exit').click();
  assert.equal(await p.locator('#minimap').isVisible(),true);assert.equal(await p.locator('#touch-action').innerText(),'E');
  await p.locator('#places-toggle').click();await p.locator('[data-travel=town]').click();await p.locator('#room-talk').click();await p.locator('[data-journey=affiliation]').click();await p.locator('#save-journey').click();await p.locator('#panel-close').click();await p.locator('#room-exit').click();
  assert.ok(!(await p.evaluate(()=>LBDSCity.snapshot().missionTargets)).includes('town'));
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await p.waitForTimeout(650); // Let the room-to-world fade finish before the visual capture.
  await p.screenshot({path:`/tmp/lbds-refined-world-${width}.png`});assert.deepEqual(errors,[]);
  console.log(`PASS ${width}: compact HUD, book missions, E action, zoom, canvas navigation, markers and varied villagers`);await c.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
