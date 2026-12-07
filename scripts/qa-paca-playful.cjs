// Browser checks for timed interactions, compact service cards and two-sided portrait.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const url=process.env.PACA_DEPLOYMENT_URL||'http://127.0.0.1:4250/pages/paula/';
const output=path.resolve('dist/qa-playful');fs.mkdirSync(output,{recursive:true});
(async()=>{
 const browser=await chromium.launch({...(process.env.PACA_BROWSER_EXECUTABLE?{executablePath:process.env.PACA_BROWSER_EXECUTABLE}:{channel:process.env.PACA_BROWSER_CHANNEL||'msedge'}),headless:true});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}}),errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url);await page.locator('#paca-intro').waitFor({state:'detached'});
  const heroKey=()=>page.locator('[data-hero][aria-pressed=true]').getAttribute('data-hero');
  // Observe a complete automatic cycle, independent of loader timing.
  const initial=await heroKey(),sequence=['nails','tattoo','pmu'];
  for(let step=1;step<=3;step++){
   const expected=sequence[(sequence.indexOf(initial)+step)%3];
   await page.waitForFunction(key=>document.querySelector('[data-hero][aria-pressed=true]').dataset.hero===key,expected,{timeout:5000});
  }
  await page.locator('.hero-tabs .motion-toggle').click();const held=await heroKey();
  await page.waitForTimeout(3200);assert.equal(await heroKey(),held,'Global pause stops hero autoplay');
  await page.locator('.catalog-stream').scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector('#catalogo').dataset.galleryState==='ready');
  const stage=page.locator('.catalog-stream');await stage.focus();await stage.press('Home');
  await page.locator('.catalog-controls .motion-toggle').click();
  await page.waitForFunction(()=>document.querySelector('.catalog-stream').dataset.index==='1',null,{timeout:5500});
  await stage.press('ArrowRight');const manual=await stage.getAttribute('data-index');
  await page.waitForTimeout(3100);assert.equal(await stage.getAttribute('data-index'),manual,'Manual navigation resets four-second timer');
  await page.waitForFunction(before=>document.querySelector('.catalog-stream').dataset.index!==before,manual,{timeout:2200});
  await page.locator('[data-filter="all"]').click();const filtered=await stage.getAttribute('data-index');
  await page.waitForTimeout(3100);assert.equal(await stage.getAttribute('data-index'),filtered,'A filter click resets the timer');
  await page.waitForFunction(before=>document.querySelector('.catalog-stream').dataset.index!==before,filtered,{timeout:2200});
  await page.locator('.catalog-controls .motion-toggle').click();
  assert.ok(await page.locator('.catalog-atmosphere img.is-current').evaluate(img=>img.naturalWidth>0));
  assert.equal(await page.locator('.catalog-atmosphere img.is-current').getAttribute('src'),await page.evaluate(()=>window.PacaCatalog.entries[+document.querySelector('.catalog-stream').dataset.index].src));
  await page.screenshot({path:path.join(output,'catalog-mobile.png')});
  // Offline fixture matches the public estimate schema and creates no appointments.
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('paca:availability',{detail:{config:{estimates:{nails:{minMinutes:45,maxMinutes:150,minPrice:30,maxPrice:90}}}}})));
  await page.emulateMedia({reducedMotion:'reduce'});
  for(const width of [320,390,768,1440]){
   await page.setViewportSize({width,height:844});
   for(const language of ['en','es']){
    await page.evaluate(lang=>window.PacaI18n.setLanguage(lang),language);
    for(let index=0;index<4;index++){
     await page.locator('.poster-dots button').nth(index).click();
     const metrics=await page.locator('.service.is-active').evaluate(el=>({height:el.offsetHeight,overflow:el.scrollHeight>el.offsetHeight+1,button:el.querySelector('[data-book]').getBoundingClientRect().toJSON(),box:el.getBoundingClientRect().toJSON()}));
     assert.equal(metrics.overflow,false,'Service content remains within its card');
     assert.ok(metrics.button.bottom<=metrics.box.bottom+1&&metrics.button.right<=metrics.box.right+1);
     if(width<=390)assert.ok(metrics.height<=600,'Mobile poster remains compact');
    }
   }
   await page.locator('.service.is-active').scrollIntoViewIfNeeded();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.screenshot({path:path.join(output,`services-${width}.png`)});
  }
  await page.evaluate(()=>window.PacaI18n.setLanguage('en'));
  await page.locator('.portrait-coin').scrollIntoViewIfNeeded();
  const coin=page.locator('.portrait-coin');await coin.focus();await coin.press('Enter');
  assert.equal(await coin.getAttribute('aria-pressed'),'true');
  assert.ok(await coin.locator('.portrait-back img').evaluate(img=>img.complete&&img.naturalWidth===640));
  await page.screenshot({path:path.join(output,'avatar-desktop.png')});
  await coin.press('Space');assert.equal(await coin.getAttribute('aria-pressed'),'false');
  const coinBox=await coin.boundingBox();await page.mouse.click(coinBox.x+coinBox.width/2,coinBox.y+coinBox.height/2);assert.equal(await coin.getAttribute('aria-pressed'),'true');
  await page.emulateMedia({reducedMotion:'no-preference'});
  // Restore automatic motion via any section's shared control.
  await page.locator('.paca-story').scrollIntoViewIfNeeded();await page.locator('.paca-story-copy .motion-toggle').click();
  assert.equal(await page.evaluate(()=>window.PacaMotion.paused),false,'Story control resumes automatic motion');
  const image=page.locator('.paca-story-image');
  await page.waitForFunction(()=>!!document.querySelector('.paca-story-image').dataset.entry,null,{timeout:5000});
  const first=await image.getAttribute('data-entry');
  await page.waitForFunction(before=>document.querySelector('.paca-story-image').dataset.entry!==before,first,{timeout:8000});
  assert.equal(await page.evaluate(()=>window.PacaCatalog.allEntries.length),35);
  const box=await image.boundingBox();await page.mouse.move(box.x+box.width*.85,box.y+box.height*.7);await page.waitForTimeout(400);
  assert.notEqual(await page.locator('.story-picture').evaluate(el=>getComputedStyle(el).transform),'none');
  assert.ok(await page.locator('.paula-signature').evaluate(img=>img.complete&&img.naturalWidth>0));
  assert.ok(await page.locator('.cursor-blossom').evaluate(el=>getComputedStyle(el).pointerEvents==='none'&&el.classList.contains('is-visible')));
  await page.screenshot({path:path.join(output,'story-desktop.png')});
  await page.locator('.faq').scrollIntoViewIfNeeded();assert.equal(await page.locator('.faq-stars path').count(),6);
  await page.screenshot({path:path.join(output,'faq-desktop.png')});
  await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});
  assert.equal(await page.locator('[data-motion-running=true]').count(),0);
  await page.evaluate(()=>{delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));});
  assert.equal(await page.locator('.portrait-coin,.catalog-atmosphere,.cursor-blossom,.motion-toggle,.story-picture').count(),0);
  await page.evaluate(()=>dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
  assert.equal(await page.locator('.portrait-coin').count(),1);assert.equal(await page.locator('.cursor-blossom').count(),1);assert.equal(await page.locator('.motion-toggle').count(),3);
  assert.deepEqual(errors,[]);console.log('OK: ordered hero autoplay; gallery autoplay/reset/pause; 320/390/768/1440 EN/ES services; accessible cartoon coin; random story/tilt/signature; subtle FAQ/cursor; hidden-tab and lifecycle cleanup.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
