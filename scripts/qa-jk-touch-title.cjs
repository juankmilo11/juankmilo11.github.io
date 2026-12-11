const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  try{
    const context=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    await context.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());
    await context.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());
    const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    await p.goto(process.env.JK_QA_URL||'http://127.0.0.1:3000');
    await p.waitForFunction(()=>JKExperience.snapshot().entered);
    await p.evaluate(()=>JKOrbLife.damageAfterBounce=()=>0);
    const title=p.locator('.title-trigger'),r=await title.boundingBox(),point={x:r.x+r.width/2,y:r.y+r.height/2};
    const touch=await context.newCDPSession(p);
    const speed=()=>p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--rotation-speed'));
    const before=await speed();
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await p.waitForFunction(()=>document.querySelector('.title-trigger').classList.contains('ink-held'));
    await p.waitForFunction(()=>Number(getComputedStyle(document.querySelector('.title-trigger'),'::after').opacity)>.8);
    assert.equal(await title.evaluate(n=>getComputedStyle(n,'::before').animationName),'ink-prism');
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:point.x+9,y:point.y-3}]});
    assert.notEqual(await title.evaluate(n=>n.style.getPropertyValue('--ink-tilt-y')),'0deg');
    await p.screenshot({path:'/tmp/jk-title-touch.png'});
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await p.waitForFunction(()=>!document.querySelector('.title-trigger').classList.contains('ink-held'));
    assert.equal(await speed(),before,'releasing a hold must not change the Yin Yang');
    await title.tap();
    assert.notEqual(await speed(),before,'a new short tap still activates the normal title action');
    const tapped=await speed();
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
    await p.waitForFunction(()=>document.querySelector('.title-trigger').classList.contains('ink-held'));
    await touch.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
    await p.waitForFunction(()=>!document.querySelector('.title-trigger').classList.contains('ink-held'));
    assert.equal(await speed(),tapped);
    assert.deepEqual(errors,[]);
    console.log('PASS native touch hold: desktop prism/aura, finger tracking, clean release/cancel and unchanged short-tap action');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
