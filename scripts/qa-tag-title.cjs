const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=process.env.JK_QA_URL||'http://127.0.0.1:3000';
const speed=p=>p.evaluate(()=>parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--rotation-speed'))||30);
const state=p=>p.evaluate(()=>JKZeroGravity.snapshot());
async function ready(p){await p.waitForFunction(()=>JKExperience?.snapshot().entered&&JKTagTitle?.status!=='loading',null,{timeout:25000});await p.evaluate(()=>JKOrbLife.damageAfterBounce=d=>d);}
async function rest(p){await p.waitForFunction(()=>JKZeroGravity.snapshot().motion==='resting',null,{timeout:6000});}
async function block(context){await context.route(/\/shared\/(orb-surfaces|depth-wallpaper)\.js/,r=>r.abort());await context.route(/\/img\/fondos\/gif\d+\.gif/,r=>r.abort());}
(async()=>{
 const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 try{
  const context=await browser.newContext({viewport:{width:1280,height:900}});await block(context);
  const p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.goto(base);
  await p.locator('.title-trigger').evaluate(n=>n.click());assert.equal(await speed(p),30,'the tag respects the same startup gate as the core');
  await ready(p);assert.equal(await p.evaluate(()=>JKTagTitle.status),'ready');
  assert.equal(await p.locator('h1.title-tagged').count(),1);assert.equal(await p.locator('.title-letter').count(),6);
  assert.equal((await p.locator('h1').textContent()).replace(/\s+/g,''),'JUANKA');
  const mask=await p.locator('.title-trigger').evaluate(n=>getComputedStyle(n,'::before').maskImage);assert.ok(mask.includes('juanka-tag.png'));
  await p.waitForFunction(()=>!document.querySelector('.titulo').classList.contains('titulo-glitch'));
  await p.screenshot({path:'/tmp/jk-final-tag-layout.png'});
  const tag=p.getByRole('button',{name:/^JUANKA/});
  await tag.click();assert.equal(await speed(p),7);assert.equal((await state(p)).marchLevel,1);await p.waitForTimeout(430);
  await p.locator('.boton_color').focus();await p.keyboard.press('Enter');assert.equal(await p.locator('.boton_color').getAttribute('aria-pressed'),'true');
  await tag.click();assert.equal(await speed(p),2);assert.equal(await p.locator('.boton_color').getAttribute('aria-pressed'),'false');assert.equal((await state(p)).marchLevel,2);await p.waitForTimeout(430);
  await tag.click();assert.equal(await speed(p),.5);
  assert.equal((await state(p)).motion,'braking');await rest(p);
  assert.equal(await p.evaluate(()=>JKClockShip.snapshot().armed),true);
  await tag.focus();await p.keyboard.press('Enter');assert.equal(await speed(p),30);await p.waitForTimeout(430);
  await p.keyboard.press('Space');assert.equal(await speed(p),7);await p.waitForTimeout(430);
  console.log('PASS tag mouse click, three-stage cycle, Enter and Space share the complete Yin Yang action');
  await p.keyboard.press('Tab');
  for(const selector of ['.enlace-paca','.boton_color','.red-instagram','.escenario']){
    await p.locator(selector).focus();
    const marker=await p.locator(selector).evaluate(n=>{const s=getComputedStyle(n,'::after');return{display:s.display,content:s.content,clip:s.clipPath,width:parseFloat(s.width),height:parseFloat(s.height),opacity:parseFloat(s.opacity)}});
    assert.ok(marker.display==='none'||marker.content==='none'||marker.opacity===0||marker.clip==='none'||marker.width>12||marker.height>8,'keyboard focus must not expose the old tiny downward chevron');
  }
  assert.ok((await p.locator('.pausa-orbitas').boundingBox()).width<=44.1);
  console.log('PASS removed focus chevrons and smaller desktop reconstruction control');

  const mobileContext=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,reducedMotion:'reduce'});await block(mobileContext);
  const mobile=await mobileContext.newPage();mobile.on('pageerror',e=>errors.push(e.message));await mobile.goto(base);await ready(mobile);
  await mobile.waitForFunction(()=>!document.querySelector('.titulo').classList.contains('titulo-glitch'));
  await mobile.screenshot({path:'/tmp/jk-final-tag-mobile.png'});
  const mobileTag=mobile.locator('.title-trigger');await mobileTag.tap();await mobile.waitForTimeout(70);await mobileTag.tap();
  assert.equal(await speed(mobile),2);await rest(mobile);
  assert.ok((await mobile.locator('.pausa-orbitas').boundingBox()).width<=40.1);
  assert.equal(await mobile.locator('.cursor-dot').isVisible(),false);
  console.log('PASS native touch tag cycling and smaller mobile control');

  const failedContext=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});await block(failedContext);
  await failedContext.route(/\/shared\/assets\/juanka-tag\.png/,r=>r.abort());
  const fallback=await failedContext.newPage();fallback.on('pageerror',e=>errors.push(e.message));await fallback.goto(base);await ready(fallback);
  assert.equal(await fallback.evaluate(()=>JKTagTitle.status),'fallback');assert.equal(await fallback.locator('.titulo.title-tagged').count(),0);
  assert.ok(await fallback.locator('.title-letter').first().evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>0));
  await fallback.locator('.title-trigger').click();assert.equal(await speed(fallback),7);
  console.log('PASS failed tag art keeps visible local lettering and its full control behavior');
  assert.deepEqual(errors,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
