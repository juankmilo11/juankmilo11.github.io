const {chromium}=require('playwright'),assert=require('node:assert/strict');
const out=process.env.JK_QA_OUT||'/tmp',base=process.env.JK_QA_URL||'http://127.0.0.1:4173/';
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});try{
 for(const[w,h,reduced]of[[1000,700,false],[390,844,false],[390,844,true]]){
  const c=await browser.newContext({viewport:{width:w,height:h},isMobile:w<600,hasTouch:w<600,reducedMotion:reduced?'reduce':'no-preference'});
  await c.route('**/shared/orb-surfaces.js*',r=>r.abort());const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base,{waitUntil:'domcontentloaded'});
  const intro=await p.evaluate(()=>({hole:{r:getComputedStyle(document.querySelector('.night-iris-hole')).r,duration:getComputedStyle(document.querySelector('.night-iris-hole')).animationDuration,delay:getComputedStyle(document.querySelector('.night-iris-hole')).animationDelay},s:JKExperience.snapshot(),black:document.querySelector('.intro-iris-backdrop rect[mask]').getAttribute('fill')}));
  assert.equal(intro.black,'#000');if(!reduced){assert.equal(parseFloat(intro.hole.r),0);assert.equal(intro.hole.delay,'2s');assert.equal(intro.hole.duration,'9s');assert.equal(intro.s.blackHoldMilliseconds,2000);assert.equal(intro.s.openingMilliseconds,9000);await p.screenshot({path:out+`/black-${w}.png`});await p.waitForTimeout(5500);await p.screenshot({path:out+`/iris-${w}.png`});}
  await p.waitForFunction(()=>JKExperience.snapshot().entered,null,{timeout:60000});
  if(!reduced){assert.equal(await p.locator('.arrival-particles').count(),1);assert.ok(await p.locator('.titulo').evaluate(n=>parseFloat(n.style.opacity)<1));}
  await p.waitForFunction(()=>JKZeroGravity.snapshot().interactive,null,{timeout:60000});assert.equal(await p.locator('.arrival-particles,.intro-particles').count(),0);assert.equal(await p.locator('.titulo').evaluate(n=>n.style.opacity),'1');
  assert.equal(await p.locator('.intro-progress span').count(),0);assert.deepEqual(errors,[]);console.log(`PASS intro ${w}x${h}: black hold, slow iris, particle arrivals, reduced=${reduced}`);await c.close();
 }
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
