const assert=require('node:assert/strict');
const path=require('node:path');
const {chromium}=require('playwright');
const base=process.env.JK_QA_URL||'http://127.0.0.1:3000';
const state=p=>p.evaluate(()=>JKClockShip.snapshot());
async function ready(p){await p.waitForFunction(()=>window.JKExperience?.snapshot().entered,null,{timeout:25000});await p.addStyleTag({path:path.resolve(__dirname,'../shared/clock-cinema.css')});}
async function unlock(p,touch=false){for(let i=0;i<3;i++){if(touch)await p.locator('.escenario').tap();else{await p.locator('.escenario').focus();await p.keyboard.press('Enter');}await p.waitForTimeout(430);}}
async function isolated(context){await context.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());await context.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());}
async function cropClock(p,name){const s=await state(p),x=Math.max(0,s.hull.x-10),y=Math.max(0,s.hull.y-10);await p.screenshot({path:name,clip:{x,y,width:Math.min(1280-x,s.hull.width+20),height:Math.min(900-y,s.hull.height+20)}});}
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:1280,height:900}});await isolated(context);
  const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await ready(p);
  assert.equal((await state(p)).mode,'clock');assert.equal(await p.locator('#reloj').evaluate(n=>getComputedStyle(n).borderRadius),'13px');
  assert.equal(await p.locator('.clock-fastener').count(),4);assert.equal(await p.locator('.cruiser-linkage').count(),1);
  await cropClock(p,'/tmp/jk-cinema-clock.png');
  await unlock(p);const start=Date.now();await p.locator('#reloj').click();
  await p.waitForTimeout(720);const middle=await state(p);
  assert.equal(middle.mode,'deploying');assert.ok(middle.sequence.case>middle.sequence.hull);assert.ok(middle.sequence.hull>=middle.sequence.fins);assert.equal(middle.sequence.ignition,0);
  await cropClock(p,'/tmp/jk-cinema-deploy-mid.png');
  await p.waitForFunction(()=>JKClockShip.snapshot().deploy===1);const duration=Date.now()-start;
  assert.ok(duration>=1450&&duration<3500,`normal deployment should take about 1.55 s, took ${duration} ms`);
  const full=await state(p);for(const phase of Object.values(full.sequence))assert.equal(phase,1);
  assert.ok(full.hull.x>=-.01&&full.hull.y>=-.01&&full.hull.x+full.hull.width<=1280+.01&&full.hull.y+full.hull.height<=900+.01);
  await cropClock(p,'/tmp/jk-cinema-cruiser.png');
  await p.waitForTimeout(2000);assert.equal((await state(p)).mode,'flight','assembly must not consume the idle grace period');
  await p.locator('.escenario').focus();const foldStart=Date.now();await p.keyboard.press('Enter');
  assert.equal((await state(p)).armed,false);await p.waitForTimeout(500);assert.equal((await state(p)).mode,'folding');
  await p.waitForFunction(()=>JKClockShip.snapshot().mode==='clock');assert.ok(Date.now()-foldStart>=1350);
  console.log('PASS refined rectangular clock and sequenced 1.55 s deployment / 1.45 s reverse assembly');
  assert.deepEqual(errors,[]);
  const mobileContext=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});await isolated(mobileContext);
  const m=await mobileContext.newPage();m.on('pageerror',e=>errors.push(e.message));await m.goto(base);await ready(m);
  await unlock(m,true);const quick=Date.now();await m.locator('#reloj').tap();await m.waitForFunction(()=>JKClockShip.snapshot().deploy===1);
  assert.ok(Date.now()-quick<900);assert.equal((await state(m)).joystick.visible,true);
  await m.locator('.escenario').tap();await m.waitForFunction(()=>JKClockShip.snapshot().mode==='clock');assert.equal((await state(m)).joystick.visible,false);
  assert.deepEqual(errors,[]);
  console.log('PASS native mobile touch gating and fast reduced-motion assembly preserve joystick behavior');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
