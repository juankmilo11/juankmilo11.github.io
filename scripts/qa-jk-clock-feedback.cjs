const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.JK_QA_URL||'http://127.0.0.1:3000';
async function ready(p){await p.goto(base);await p.waitForFunction(()=>JKExperience.snapshot().entered);await p.evaluate(()=>JKOrbLife.damageAfterBounce=()=>0);}
async function block(context){await context.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());await context.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());}
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const c=await b.newContext({viewport:{width:1280,height:900}});await block(c);
  const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await ready(p);
  const clock=p.locator('#reloj'),r=await clock.boundingBox();assert.equal(r.width,56);assert.equal(r.height,26);
  const hull=await p.evaluate(()=>JKClockShip.snapshot());assert.equal(hull.width,56);assert.equal(hull.height,26);
  await clock.hover();await p.waitForFunction(()=>document.querySelector('#reloj').classList.contains('clock-lit'));
  assert.ok((await clock.evaluate(n=>getComputedStyle(n).filter)).includes('drop-shadow'));
  await p.mouse.move(5,500);await p.waitForFunction(()=>!document.querySelector('#reloj').classList.contains('clock-lit'));
  const normal=await p.locator('.clock-digits').evaluate(n=>getComputedStyle(n).color),hits=await p.evaluate(()=>JKOrbFeedback.snapshot().clockImpacts);
  await p.emulateMedia({reducedMotion:'reduce'});await p.waitForFunction(()=>JKZeroGravity.snapshot().paused);
  const orb=p.locator('.boton_color'),box=await orb.boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();
  await p.mouse.move(r.x-100,r.y+45,{steps:12});await p.waitForTimeout(180);await p.mouse.up();
  await p.emulateMedia({reducedMotion:'no-preference'});await p.waitForFunction(()=>!JKZeroGravity.snapshot().paused);
  await orb.focus();await p.keyboard.press('Shift+ArrowRight');await p.keyboard.press('Shift+ArrowRight');
  await p.waitForFunction(hits=>JKOrbFeedback.snapshot().clockImpacts>hits,hits,{timeout:6000});
  assert.ok(await clock.evaluate(n=>n.getAnimations().some(a=>a.effect.getKeyframes().some(f=>f.boxShadow))));
  await p.waitForTimeout(900);assert.equal(await p.locator('.clock-digits').evaluate(n=>getComputedStyle(n).color),normal);
  await p.screenshot({path:'/tmp/jk-small-clock.png'});
  for(let i=0;i<3;i++){await p.locator('.escenario').focus();await p.keyboard.press('Enter');await p.waitForTimeout(430);}
  await p.keyboard.down('a');await p.waitForFunction(()=>JKClockShip.snapshot().deploy===1,{},{timeout:7000});await p.keyboard.up('a');
  assert.equal(await p.locator('.cadillac-ship').evaluate(n=>getComputedStyle(n).width),'56px');
  console.log('PASS half-size clock and cruiser, desktop aura, real sphere-impact flash and return to normal');
  await c.close();
  const mobile=await b.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});await block(mobile);
  const m=await mobile.newPage();m.on('pageerror',e=>errors.push(e.message));await ready(m);
  const mr=await m.locator('#reloj').boundingBox();assert.equal(mr.width,41);assert.equal(mr.height,22);
  const touch=await mobile.newCDPSession(m);
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:195,y:140}]});
  await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:mr.x+mr.width/2,y:mr.y+mr.height/2}]});
  await m.waitForFunction(()=>document.querySelector('#reloj').classList.contains('clock-lit'));
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  await m.waitForFunction(()=>!document.querySelector('#reloj').classList.contains('clock-lit'));
  assert.deepEqual(errors,[]);console.log('PASS mobile clock dimensions and cross-screen finger hover');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
