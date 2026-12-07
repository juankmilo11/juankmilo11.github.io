// Read-only navigation checks against a local or preview build.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE_PATH||'playwright');
const assert=require('node:assert/strict');
const url=process.env.PACA_DEPLOYMENT_URL||'http://127.0.0.1:4250/pages/paula/';
(async()=>{
 const browser=await chromium.launch({...(process.env.PACA_BROWSER_EXECUTABLE?{executablePath:process.env.PACA_BROWSER_EXECUTABLE}:{channel:process.env.PACA_BROWSER_CHANNEL||'msedge'}),headless:true});
 try{
  for(const width of [320,390,768,1440]){
   const page=await browser.newPage({viewport:{width,height:844}}),errors=[];
   page.on('pageerror',error=>errors.push(error.message));
   await page.goto(url);await page.locator('#paca-intro').waitFor({state:'detached'});
   assert.equal(await page.locator('#inicio').evaluate(el=>el.getBoundingClientRect().top),0,'Hero starts at the top edge');
   assert.ok(await page.evaluate(()=>document.querySelector('.hero-copy>.eyebrow').getBoundingClientRect().top>document.querySelector('.masthead').getBoundingClientRect().bottom),'Hero copy clears the menu');
   assert.ok(await page.locator('.floating-book').evaluate(el=>getComputedStyle(el).visibility==='hidden'));
   await page.evaluate(()=>scrollTo({top:36,behavior:'instant'}));
   await page.waitForFunction(()=>{const value=+document.querySelector('.masthead').style.getPropertyValue('--masthead-opacity');return value>0&&value<1;});
   await page.evaluate(()=>scrollTo({top:400,behavior:'instant'}));
   await page.waitForFunction(()=>document.querySelector('.masthead').classList.contains('is-scroll-hidden'));
   await page.evaluate(()=>scrollTo({top:360,behavior:'instant'}));
   await page.waitForFunction(()=>{const value=+document.querySelector('.masthead').style.getPropertyValue('--masthead-opacity');return value>0&&value<1;});
   await page.evaluate(()=>scrollTo({top:180,behavior:'instant'}));
   await page.waitForFunction(()=>document.querySelector('.masthead').style.getPropertyValue('--masthead-opacity')==='1');
   await page.evaluate(()=>scrollTo({top:document.querySelector('#catalogo').offsetTop+1,behavior:'instant'}));
   await page.waitForFunction(()=>document.querySelector('#catalogo').dataset.galleryState==='ready');
   await page.waitForFunction(()=>!document.querySelector('.floating-book').classList.contains('is-hidden'));
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.floating-book')).opacity==='1');
   assert.equal(await page.locator('.floating-book').getAttribute('tabindex'),null);
   const geometry=await page.evaluate(()=>({filters:document.querySelector('.catalog-controls').getBoundingClientRect().toJSON(),stage:document.querySelector('.catalog-stream').getBoundingClientRect().toJSON(),overflow:document.documentElement.scrollWidth>innerWidth+1}));
   assert.equal(geometry.overflow,false,'No horizontal page overflow');
   if(width>900)assert.ok(geometry.filters.right<geometry.stage.left,'Desktop filters sit beside the photos');
   else assert.ok(geometry.filters.bottom<=geometry.stage.top,'Mobile filters sit above the photos');
   await page.locator('.masthead nav a[href="#servicios"]').focus();
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.masthead')).opacity==='1');
   await page.locator('.masthead nav a[href="#servicios"]').press('Enter');
   await page.locator('#servicios .service.is-active').scrollIntoViewIfNeeded();
   await page.locator('.floating-book').click();await page.locator('#booking-dialog').waitFor();
   await page.locator('#booking-window-close').click();
   await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
   await page.waitForFunction(()=>document.querySelector('.floating-book').classList.contains('is-hidden'));
   // Exit remains visible while opacity/transform animate, then leaves hit testing and tab order.
   assert.ok(await page.locator('.floating-book').evaluate(el=>getComputedStyle(el).transitionProperty.includes('opacity')));
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.floating-book')).visibility==='hidden');
   assert.equal(await page.locator('.floating-book').getAttribute('tabindex'),'-1');
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.equal(await page.locator('.masthead').evaluate(el=>getComputedStyle(el).transitionDuration),'0s');
   assert.deepEqual(errors,[]);await page.close();console.log('OK navigation '+width+'px');
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
