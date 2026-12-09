const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const visual=process.argv.includes('--visual'),base=process.env.JK_QA_URL||'http://127.0.0.1:3000';
const state=p=>p.evaluate(()=>({orbs:JKZeroGravity.snapshot(),ship:JKClockShip.snapshot()}));
const speed=b=>Math.hypot(b.vx,b.vy);
async function ready(p){await p.waitForFunction(()=>window.JKExperience?.snapshot().entered,null,{timeout:20000});await p.evaluate(()=>JKOrbLife.damageAfterBounce=d=>d);}
async function isolate(c){await c.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());await c.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());}
async function core(p){await p.locator('.escenario').focus();await p.keyboard.press('Enter');}
async function emptyPoint(p){return p.evaluate(()=>{for(let y=260;y<innerHeight-80;y+=40)for(let x=50;x<innerWidth-50;x+=40){const n=document.elementFromPoint(x,y);if(n&&!n.closest('button,a,input,textarea,select,iframe,.ventana,.titulo,[role=dialog]'))return{x,y};}throw Error('No empty background');});}
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:visual?960:1280,height:visual?700:900}});if(!visual)await isolate(context);
  const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await ready(p);
  if(visual){
   console.log('Visual: entered');
   await p.waitForFunction(()=>window.JKOrbSurfaces?.status==='ready'&&JKDepthWallpaper.status==='ready',null,{timeout:30000});
   console.log('Visual: both GPU scenes ready');
   const orb=p.locator('.enlace-paca');await orb.hover();
   await p.waitForFunction(()=>JKOrbSurfaces.snapshot().auraLevels[2]>.45&&JKOrbSurfaces.snapshot().shellLights[2]>2.5);
   assert.ok((await p.evaluate(()=>JKOrbSurfaces.snapshot())).neonLevels[2]>4);
   console.log('Visual: shell, text and aura lit');
   await p.screenshot({path:'/tmp/jk-whole-sphere-aura.png',timeout:15000});
   const point=await emptyPoint(p);await p.mouse.move(point.x,point.y);await p.waitForTimeout(400);
   const count=await p.evaluate(()=>JKDepthWallpaper.water.tapRipples);
   await p.mouse.click(point.x,point.y);
   await p.waitForFunction(count=>JKDepthWallpaper.water.tapRipples>count,count,{timeout:10000});
   await p.waitForTimeout(180);const again=await p.evaluate(()=>JKDepthWallpaper.water.tapRipples);
   await p.mouse.click(point.x,point.y);
   await p.waitForFunction(count=>JKDepthWallpaper.water.tapRipples>count,again,{timeout:10000});
   await orb.click();const before=await p.evaluate(()=>JKDepthWallpaper.water.tapRipples);await p.waitForTimeout(180);assert.equal(await p.evaluate(()=>JKDepthWallpaper.water.tapRipples),before);
   assert.deepEqual(errors,[]);console.log('PASS real GPU whole-shell light, stronger lettering, attached aura and repeated stationary background-click waves');return;
  }
  assert.equal((await state(p)).orbs.motion,'resting');
  await core(p);await p.waitForFunction(()=>JKZeroGravity.snapshot().bodies.every(b=>Math.hypot(b.vx,b.vy)>12),null,{timeout:20000});const slow=(await state(p)).orbs;
  assert.equal(slow.marchLevel,1);assert.ok(slow.bodies.every(b=>speed(b)>5));
  await p.waitForTimeout(430);await core(p);await p.waitForFunction(min=>JKZeroGravity.snapshot().bodies.reduce((sum,b)=>sum+Math.hypot(b.vx,b.vy),0)>min,slow.bodies.reduce((a,b)=>a+speed(b),0)*1.6,{timeout:20000});const fast=(await state(p)).orbs;
  assert.equal(fast.marchLevel,2);
  assert.ok(fast.bodies.reduce((a,b)=>a+speed(b),0)>slow.bodies.reduce((a,b)=>a+speed(b),0)*1.5);
  await p.waitForTimeout(430);await core(p);assert.equal((await state(p)).orbs.motion,'braking');
  await p.waitForFunction(()=>JKZeroGravity.snapshot().motion==='resting');
  const stopped=(await state(p)).orbs;assert.ok(stopped.bodies.every(b=>speed(b)<.01));
  assert.ok(stopped.bodies.some(b=>Math.hypot(b.x-b.homeX,b.y-b.homeY)>20));console.log('PASS complete gradual march cycle');
  const titleBox=await p.locator('.title-trigger').boundingBox();await p.mouse.move(titleBox.x+titleBox.width/2,titleBox.y+titleBox.height/2);await p.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.title-trigger'),'::after').opacity)>.8);
  assert.ok(Number(await p.locator('.title-trigger').evaluate(n=>getComputedStyle(n,'::after').opacity))>.8);
  assert.equal(await p.locator('.titulo').evaluate(n=>getComputedStyle(n).outlineStyle),'none');
  await p.screenshot({path:'/tmp/jk-prismatic-tag-aura.png'});
  await p.locator('.pausa-orbitas').hover();await p.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.pausa-orbitas'),'::before').opacity)>.95);
  assert.ok(Number(await p.locator('.pausa-orbitas').evaluate(n=>getComputedStyle(n,'::before').opacity))>.95);
  await p.locator('#reloj').click();await p.waitForFunction(()=>JKClockShip.snapshot().deploy===1);
  const clockWidth=(await state(p)).ship.width;
  assert.ok(Math.abs((await p.locator('.cadillac-ship').boundingBox()).width-clockWidth)<1);
  await p.keyboard.down('ArrowDown');await p.waitForFunction(()=>Math.abs(JKClockShip.snapshot().angle)>1,null,{timeout:10000});await p.keyboard.up('ArrowDown');
  assert.ok(Math.abs((await state(p)).ship.angle)>1);
  const digits=await p.locator('.clock-digits').evaluate(n=>{const m=new DOMMatrix(getComputedStyle(n).transform);return{b:m.b,c:m.c};});
  assert.ok(Math.abs(digits.b)<.001&&Math.abs(digits.c)<.001,'digits inherit the hull angle without counterrotation');
  await p.keyboard.press('a');await p.waitForTimeout(110);await p.keyboard.down('a');await p.waitForTimeout(180);
  assert.ok((await state(p)).ship.turbo>.4);assert.equal(await p.locator('#reloj').evaluate(n=>n.classList.contains('ship-turbo')),true);
  assert.equal(await p.locator('.ship-thruster').evaluate(n=>getComputedStyle(n,'::before').width),'50px');
  await p.keyboard.up('a');await p.waitForFunction(()=>JKClockShip.snapshot().turbo===0);
  console.log('PASS gentle/fast/stop march, word-shaped hover aura, compact rotating clock and double-direction turbo');
  await context.close();
  const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'});await isolate(mobile);
  const m=await mobile.newPage();m.on('pageerror',e=>errors.push(e.message));await m.goto(base);await ready(m);
  for(let i=0;i<3;i++){await m.locator('.escenario').tap();await m.waitForTimeout(430);}
  await m.locator('#reloj').tap();await m.waitForFunction(()=>JKClockShip.snapshot().deploy===1);
  const point=await emptyPoint(m),touch=await mobile.newCDPSession(m);
  await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{id:1,...point,radiusX:4,radiusY:4,force:1}]});
  let joy=(await state(m)).ship.joystick;assert.ok(Math.hypot(joy.x-point.x,joy.y-point.y)<1);assert.equal(joy.held,true);
  await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:point.x+4,y:point.y+2,radiusX:4,radiusY:4,force:1}]});
  joy=(await state(m)).ship.joystick;assert.equal(joy.inputX,0);assert.equal(joy.inputY,0);
  await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:1,x:point.x+34,y:point.y,radiusX:4,radiusY:4,force:1}]});
  assert.ok((await state(m)).ship.joystick.inputX>.9);
  await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.equal((await state(m)).ship.joystick.held,false);
  const second=await emptyPoint(m);await m.touchscreen.tap(second.x,second.y);
  joy=(await state(m)).ship.joystick;assert.ok(Math.hypot(joy.x-second.x,joy.y-second.y)<1);assert.equal(joy.inputX,0);
  assert.equal((await state(m)).ship.width,82);assert.deepEqual(errors,[]);
  console.log('PASS native mobile background teleport, captured touch steering, deadzone and clean release');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
